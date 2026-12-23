import { computed, inject, linkedSignal, Service } from '@angular/core';

import { CaseDocument, Citation } from '../disputes/dispute-models';
import { CaseStore } from './case-store';

export interface SelectedDocument {
  readonly documentId: string;
  readonly page: number;
  /** The words to highlight, when a finding opened the document. */
  readonly quote: string | null;
}

/** Which document the viewer shows. `CasePage` provides it next to the case itself. */
@Service({ autoProvided: false })
export class DocumentSelection {
  private readonly store = inject(CaseStore);
  private readonly caseId = computed(() => this.store.case()?.id);
  private readonly selection = linkedSignal<string | undefined, SelectedDocument | null>({
    source: this.caseId,
    computation: () => null,
  });
  private trigger: HTMLElement | null = null;

  readonly selected = this.selection.asReadonly();
  readonly document = computed<CaseDocument | undefined>(() =>
    this.store.case()?.documents.find(({ id }) => id === this.selection()?.documentId),
  );

  openCitation({ documentId, page, quote }: Citation, trigger: EventTarget | null): void {
    this.open({ documentId, page, quote }, trigger);
  }

  openDocument({ id }: CaseDocument, trigger: EventTarget | null): void {
    this.open({ documentId: id, page: 1, quote: null }, trigger);
  }

  showPage(page: number): void {
    this.selection.update((selected) => selected && { ...selected, page });
  }

  /** Closes the viewer and returns the focus to the button that opened it. */
  close(): void {
    this.selection.set(null);
    this.trigger?.focus();
  }

  private open(selection: SelectedDocument, trigger: EventTarget | null): void {
    this.trigger = trigger instanceof HTMLElement ? trigger : null;
    this.selection.set(selection);
  }
}
