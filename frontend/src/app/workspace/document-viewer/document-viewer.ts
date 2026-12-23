import { httpResource } from '@angular/common/http';
import { Component, computed, effect, ElementRef, inject, viewChild } from '@angular/core';
import { Button, Notice } from '@resolve/ui';

import { describeError } from '../../disputes/api-error';
import { documentUrl } from '../../disputes/workspace-api';
import { CaseStore } from '../case-store';
import { DocumentSelection } from '../document-selection';
import { findQuote } from '../text-search';
import { PdfPage } from './pdf-page';

/** Shows one document next to the findings and highlights the quote behind a finding. */
@Component({
  selector: 'da-document-viewer',
  imports: [Button, Notice, PdfPage],
  templateUrl: './document-viewer.html',
  styleUrl: './document-viewer.css',
})
export class DocumentViewer {
  private readonly store = inject(CaseStore);
  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');

  protected readonly selection = inject(DocumentSelection);
  protected readonly document = this.selection.document;
  protected readonly url = computed(() => {
    const current = this.store.case();
    const document = this.document();
    return current && document ? documentUrl(current.id, document.id) : undefined;
  });
  protected readonly kind = computed(() => this.document()?.contentType);

  protected readonly pdf = httpResource.arrayBuffer(() =>
    this.kind() === 'application/pdf' ? this.url() : undefined,
  );
  protected readonly text = httpResource.text(() =>
    this.kind() === 'text/plain' ? this.url() : undefined,
  );
  protected readonly loadError = computed(() => {
    const error = this.pdf.error() ?? this.text.error();
    return error ? describeError(error) : null;
  });

  /** The text in three parts: before, inside and after the quote. */
  protected readonly textParts = computed(() => {
    const text = this.text.hasValue() ? this.text.value() : '';
    const range = findQuote(text, this.selection.selected()?.quote ?? '');
    return range
      ? {
          before: text.slice(0, range.start),
          quote: text.slice(range.start, range.end),
          after: text.slice(range.end),
        }
      : { before: text, quote: '', after: '' };
  });

  constructor() {
    // Moves people to the viewer. On a phone it is far away from the button they pressed.
    effect(() => {
      if (this.selection.document()) {
        this.heading().nativeElement.focus();
      }
    });
  }
}
