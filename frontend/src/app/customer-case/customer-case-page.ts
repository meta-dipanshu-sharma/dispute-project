import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { FileSizePipe, Notice, PageHeading } from '@resolve/ui';

import { describeError } from '../disputes/api-error';
import { CaseStatusBadge } from '../disputes/case-status-badge';
import { CustomerApi } from '../disputes/customer-api';
import { CustomerDispute, InvoiceStatus, isOpen } from '../disputes/dispute-models';
import { DocumentUpload } from '../disputes/document-upload';
import { EuroPipe } from '../disputes/euro-pipe';

const INVOICE_MESSAGES: Record<InvoiceStatus, string> = {
  paused: $localize`Your invoice is paused. You don't need to pay the disputed amount while we check.`,
  adjusted: $localize`Your claim was accepted. We are reducing your invoice by the disputed amount.`,
  payable: $localize`Your invoice is payable again. Read our message below for the reasons.`,
};

@Component({
  selector: 'da-customer-case-page',
  imports: [
    CaseStatusBadge,
    DatePipe,
    DocumentUpload,
    EuroPipe,
    FileSizePipe,
    Notice,
    PageHeading,
    RouterLink,
  ],
  templateUrl: './customer-case-page.html',
  styleUrl: './customer-case-page.css',
})
export class CustomerCasePage {
  /** Comes from the address of the page. */
  readonly accessToken = input.required<string>();

  private readonly api = inject(CustomerApi);
  private readonly documentUpload = viewChild(DocumentUpload);

  protected readonly dispute = this.api.disputeResource(this.accessToken);
  protected readonly uploading = signal(false);
  protected readonly uploadMessage = signal('');
  protected readonly uploadError = signal<string | null>(null);
  protected readonly loadError = computed(() => {
    const error = this.dispute.error();
    return error ? describeError(error) : null;
  });

  protected canUpload(dispute: CustomerDispute): boolean {
    return isOpen(dispute.status);
  }

  protected dueLabel(dispute: CustomerDispute): string {
    return dispute.status === 'awaiting_information' ? $localize`Reply by` : $localize`Answer by`;
  }

  protected invoiceMessage(dispute: CustomerDispute): string {
    return INVOICE_MESSAGES[dispute.invoiceStatus];
  }

  protected async uploadDocuments(files: readonly File[]): Promise<void> {
    this.uploading.set(true);
    this.uploadError.set(null);
    this.uploadMessage.set('');
    try {
      const updated = await firstValueFrom(this.api.addDocuments(this.accessToken(), files));
      this.dispute.set(updated);
      this.documentUpload()?.clear();
      this.uploadMessage.set($localize`Thank you. We received your files.`);
    } catch (error) {
      this.uploadError.set(describeError(error));
    } finally {
      this.uploading.set(false);
    }
  }
}
