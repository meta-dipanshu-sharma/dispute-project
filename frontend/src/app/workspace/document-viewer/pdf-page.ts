import {
  afterRenderEffect,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  model,
  resource,
  signal,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { Button, Notice } from '@resolve/ui';
import { getDocument, GlobalWorkerOptions, PDFPageProxy, TextLayer } from 'pdfjs-dist';

import { findPiecesWithQuote } from '../text-search';

// Reading a PDF is slow, so the library does it outside the page's own thread.
GlobalWorkerOptions.workerSrc = 'pdfjs/pdf.worker.min.mjs';

/** Draws one page of a PDF, with real text on top for selecting, reading aloud and marking. */
@Component({
  selector: 'da-pdf-page',
  imports: [Button, Notice],
  templateUrl: './pdf-page.html',
  styleUrl: './pdf-page.css',
  // The PDF library creates the text elements, so scoped styles can't reach them.
  encapsulation: ViewEncapsulation.None,
})
export class PdfPage {
  readonly data = input.required<ArrayBuffer>();
  readonly page = model.required<number>();
  readonly quote = input<string | null>(null);

  private readonly sheet = viewChild.required<ElementRef<HTMLElement>>('sheet');
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly textLayer = viewChild.required<ElementRef<HTMLElement>>('textLayer');
  private readonly width = signal(0);

  protected readonly pdf = resource({
    params: () => this.data(),
    loader: async ({ params: data, abortSignal }) => {
      // The library takes over the memory it gets, so give it a copy.
      const task = getDocument({ data: data.slice(0) });
      abortSignal.addEventListener('abort', () => void task.destroy());
      return task.promise;
    },
  });
  protected readonly pageCount = computed(() =>
    this.pdf.hasValue() ? this.pdf.value().numPages : 0,
  );
  protected readonly drawingFailed = signal(false);
  protected readonly quoteStatus = signal<'found' | 'not-found' | null>(null);

  constructor() {
    const observer = new ResizeObserver(([entry]) => {
      this.width.set(Math.floor(entry.contentRect.width));
    });
    afterRenderEffect((onCleanup) => {
      const element = this.sheet().nativeElement;
      observer.observe(element);
      onCleanup(() => observer.unobserve(element));
    });

    afterRenderEffect((onCleanup) => {
      const width = this.width();
      if (!this.pdf.hasValue() || width === 0) {
        return;
      }
      const pdf = this.pdf.value();
      const number = Math.min(Math.max(this.page(), 1), pdf.numPages);
      const quote = this.quote();
      const drawing = new AbortController();
      onCleanup(() => drawing.abort());
      void pdf
        .getPage(number)
        .then((page) => this.draw(page, width, quote, drawing.signal))
        .then(
          () => this.drawingFailed.set(false),
          // Stopping a drawing on purpose is reported as an error too.
          () => this.drawingFailed.set(!drawing.signal.aborted),
        );
    });

    inject(DestroyRef).onDestroy(() => {
      observer.disconnect();
      if (this.pdf.hasValue()) {
        void this.pdf.value().loadingTask.destroy();
      }
    });
  }

  private async draw(
    page: PDFPageProxy,
    width: number,
    quote: string | null,
    signal: AbortSignal,
  ): Promise<void> {
    if (signal.aborted) {
      return;
    }
    const scale = width / page.getViewport({ scale: 1 }).width;
    const viewport = page.getViewport({ scale });
    const canvas = this.canvas().nativeElement;
    const density = window.devicePixelRatio || 1;
    canvas.width = Math.floor(viewport.width * density);
    canvas.height = Math.floor(viewport.height * density);

    const drawing = page.render({
      canvas,
      viewport,
      transform: [density, 0, 0, density, 0, 0],
    });
    signal.addEventListener('abort', () => drawing.cancel());
    await drawing.promise;

    const container = this.textLayer().nativeElement;
    container.replaceChildren();
    container.style.setProperty('--total-scale-factor', String(scale));
    const text = new TextLayer({
      textContentSource: await page.getTextContent(),
      container,
      viewport,
    });
    signal.addEventListener('abort', () => text.cancel());
    await text.render();

    this.markQuote(text, quote);
  }

  private markQuote(text: TextLayer, quote: string | null): void {
    if (quote === null) {
      this.quoteStatus.set(null);
      return;
    }
    const pieces = findPiecesWithQuote(text.textContentItemsStr, quote);
    for (const index of pieces) {
      text.textDivs[index]?.classList.add('pdf-quote');
    }
    this.quoteStatus.set(pieces.length > 0 ? 'found' : 'not-found');
    if (pieces.length > 0) {
      this.scrollTo(text.textDivs[pieces[0]]);
    }
  }

  /** Scrolls only inside the document. `scrollIntoView` would move the whole page too. */
  private scrollTo(element: HTMLElement): void {
    const sheet = this.sheet().nativeElement;
    const offset = element.getBoundingClientRect().top - sheet.getBoundingClientRect().top;
    sheet.scrollTop += offset - sheet.clientHeight / 3;
  }
}
