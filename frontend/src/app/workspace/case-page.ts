import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Notice, PageHeading } from '@resolve/ui';

import { CaseStatusBadge } from '../disputes/case-status-badge';
import { InvoiceStatus } from '../disputes/dispute-models';
import { EuroPipe } from '../disputes/euro-pipe';
import { AuditLog } from './audit-log';
import { CaseDocuments } from './case-documents';
import { CaseStore } from './case-store';
import { Deadline } from './deadline';
import { DecisionForm } from './decision-form';
import { DecisionHistory } from './decision-history';
import { DocumentSelection } from './document-selection';
import { DocumentViewer } from './document-viewer/document-viewer';
import { EvidenceCheck } from './evidence-check';
import { LiveCheck } from './live-check';

const INVOICE_LABELS: Record<InvoiceStatus, string> = {
  paused: $localize`Paused`,
  adjusted: $localize`Reduced`,
  payable: $localize`Payable`,
};

@Component({
  selector: 'da-case-page',
  imports: [
    AuditLog,
    CaseDocuments,
    CaseStatusBadge,
    DatePipe,
    Deadline,
    DecisionForm,
    DecisionHistory,
    DocumentViewer,
    EuroPipe,
    EvidenceCheck,
    Notice,
    PageHeading,
    RouterLink,
  ],
  providers: [CaseStore, DocumentSelection, LiveCheck],
  templateUrl: './case-page.html',
  styleUrl: './case-page.css',
})
export class CasePage {
  /** Comes from the address of the page. */
  readonly caseId = input.required<string>();

  protected readonly store = inject(CaseStore);
  protected readonly documents = inject(DocumentSelection);
  protected readonly invoiceLabel = computed(() => {
    const current = this.store.case();
    return current ? INVOICE_LABELS[current.invoiceStatus] : '';
  });

  constructor() {
    effect(() => this.store.open(this.caseId()));
  }
}
