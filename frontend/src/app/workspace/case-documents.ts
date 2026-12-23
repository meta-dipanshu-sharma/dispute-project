import { DatePipe } from '@angular/common';
import { Component, inject, signal, viewChild } from '@angular/core';
import { FileSizePipe, Notice } from '@resolve/ui';

import { Party } from '../disputes/dispute-models';
import { DocumentUpload } from '../disputes/document-upload';
import { CaseStore } from './case-store';
import { DocumentSelection } from './document-selection';

const PARTIES: Record<Party, string> = {
  customer: $localize`Customer`,
  merchant: $localize`Merchant`,
};

@Component({
  selector: 'da-case-documents',
  imports: [DatePipe, DocumentUpload, FileSizePipe, Notice],
  template: `
    <section class="panel" aria-labelledby="documents-heading">
      <h2 id="documents-heading" i18n>Documents</h2>
      <ul>
        @for (document of store.case()?.documents; track document.id) {
          <li>
            <button
              type="button"
              class="name"
              (click)="documents.openDocument(document, $event.currentTarget)"
            >
              <span class="visually-hidden" i18n>Show </span>{{ document.filename }}
            </button>
            <span class="muted">
              {{ parties[document.uploadedBy] }}, {{ document.uploadedAt | date: 'short' }},
              {{ document.sizeBytes | fileSize }}
            </span>
          </li>
        } @empty {
          <li class="muted" i18n>No documents yet.</li>
        }
      </ul>
      @if (store.isOpen()) {
        <da-document-upload
          label="Add merchant documents"
          i18n-label
          [uploading]="uploading()"
          (upload)="uploadDocuments($event)"
        />
      }
      @if (uploadError(); as message) {
        <da-notice tone="negative">{{ message }}</da-notice>
      }
    </section>
  `,
  styles: `
    ul {
      display: grid;
      gap: var(--space-3);
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      display: grid;
      justify-items: start;
      overflow-wrap: anywhere;
    }

    .name {
      padding: 0;
      border: 0;
      background: none;
      color: var(--color-brand);
      font: inherit;
      text-align: start;
      text-decoration: underline;
      text-underline-offset: 0.2em;
      cursor: pointer;
    }
  `,
})
export class CaseDocuments {
  protected readonly store = inject(CaseStore);
  protected readonly documents = inject(DocumentSelection);
  protected readonly parties = PARTIES;
  private readonly documentUpload = viewChild(DocumentUpload);

  protected readonly uploading = signal(false);
  protected readonly uploadError = signal<string | null>(null);

  protected async uploadDocuments(files: readonly File[]): Promise<void> {
    this.uploading.set(true);
    const error = await this.store.addMerchantDocuments(files);
    this.uploadError.set(error);
    if (error === null) {
      this.documentUpload()?.clear();
    }
    this.uploading.set(false);
  }
}
