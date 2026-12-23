import { Component, computed, input, output, signal } from '@angular/core';
import { Button, FilePicker, findFileProblem } from '@resolve/ui';

/** Collects files and hands them over once they pass the basic checks. */
@Component({
  selector: 'da-document-upload',
  imports: [Button, FilePicker],
  template: `
    <da-file-picker [label]="label()" [disabled]="uploading()" [(value)]="files" />
    @if (files().length) {
      <button type="button" daButton [disabled]="uploading() || !ready()" (click)="uploadFiles()">
        @if (uploading()) {
          <span i18n>Uploading…</span>
        } @else {
          <span i18n>Upload</span>
        }
      </button>
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--space-3);
      justify-items: start;
    }
  `,
})
export class DocumentUpload {
  readonly label = input.required<string>();
  readonly uploading = input(false);
  readonly upload = output<readonly File[]>();

  protected readonly files = signal<File[]>([]);
  protected readonly ready = computed(() => findFileProblem(this.files()) === null);

  /** Empties the selection. The parent calls this after a successful upload. */
  clear(): void {
    this.files.set([]);
  }

  protected uploadFiles(): void {
    this.upload.emit(this.files());
  }
}
