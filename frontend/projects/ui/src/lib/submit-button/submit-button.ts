import { Component, computed, input } from '@angular/core';
import { FieldTree } from '@angular/forms/signals';

import { Button } from '../button/button';

let nextId = 0;

/**
 * Sends the form around it. It stays disabled until every field is valid, and says what is
 * still needed, so nobody has to guess why it doesn't work yet.
 */
@Component({
  selector: 'da-submit-button',
  imports: [Button],
  // Each label has its own element. Translation tools rewrite the text inside an element, and
  // Angular can still remove the element itself, but not text that was replaced.
  template: `
    <button
      type="submit"
      daButton
      [disabled]="submitting() || missing() !== null"
      [attr.aria-describedby]="missing() === null ? null : hintId"
    >
      @if (submitting()) {
        <span>{{ busyLabel() }}</span>
      } @else {
        <span>{{ label() }}</span>
      }
    </button>
    @if (missing(); as message) {
      <p class="field-hint" [id]="hintId">{{ message }}</p>
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--space-2);
      justify-items: start;
    }
  `,
})
export class SubmitButton {
  readonly form = input.required<FieldTree<unknown>>();
  readonly label = input.required<string>();
  /** Shown while the form is being sent. */
  readonly busyLabel = input.required<string>();

  protected readonly hintId = `da-submit-hint-${String(nextId++)}`;
  protected readonly submitting = computed(() => this.form()().submitting());
  /** The first thing that is still needed, or null when the form is ready. */
  protected readonly missing = computed(() => {
    const state = this.form()();
    return state.invalid() ? (state.errorSummary()[0]?.message ?? '') : null;
  });
}
