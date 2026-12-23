import { Component, computed, ElementRef, input, model, signal, viewChild } from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';

import { Button } from '../button/button';
import { ACCEPTED_FILES, findFileProblem, MAX_FILES } from './file-rules';
import { FileSizePipe } from './file-size-pipe';

let nextId = 0;

/** Lets people choose or drop files. Works alone or with `[formField]`. */
@Component({
  selector: 'da-file-picker',
  imports: [Button, FileSizePipe],
  templateUrl: './file-picker.html',
  styleUrl: './file-picker.css',
})
export class FilePicker implements FormValueControl<File[]> {
  readonly value = model<File[]>([]);
  readonly disabled = input(false);
  readonly label = input.required<string>();

  private readonly fileInput = viewChild.required<ElementRef<HTMLInputElement>>('fileInput');

  protected readonly id = `file-picker-${nextId++}`;
  protected readonly accept = ACCEPTED_FILES;
  protected readonly maxFiles = MAX_FILES;
  protected readonly dragging = signal(false);
  protected readonly problem = computed(() => findFileProblem(this.value()));
  protected readonly describedBy = computed(() =>
    this.problem() ? `${this.id}-hint ${this.id}-problem` : `${this.id}-hint`,
  );

  focus(options?: FocusOptions): void {
    this.fileInput().nativeElement.focus(options);
  }

  protected addChosenFiles(input: HTMLInputElement): void {
    this.add(input.files);
    // Lets people choose the same file again after removing it.
    input.value = '';
  }

  protected addDroppedFiles(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    if (!this.disabled()) {
      this.add(event.dataTransfer?.files);
    }
  }

  protected allowDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(true);
  }

  protected remove(file: File): void {
    this.value.update((files) => files.filter((other) => other !== file));
    this.focus();
  }

  private add(files: FileList | null | undefined): void {
    if (files?.length) {
      this.value.update((current) => [...current, ...files]);
    }
  }
}
