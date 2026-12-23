import { Component, computed, Directive, inject, input } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';

/** Errors stay hidden until someone leaves the field or tries to submit. */
export function hasVisibleErrors(state: { touched(): boolean; invalid(): boolean }): boolean {
  return state.touched() && state.invalid();
}

/** Shows the messages of one field. Its id must be the control's id plus "-error". */
@Component({
  selector: 'da-control-errors',
  template: `
    @if (visible()) {
      @for (error of field()().errors(); track error.kind) {
        <p><span aria-hidden="true">⚠ </span>{{ error.message }}</p>
      }
    }
  `,
  styles: `
    p {
      color: var(--color-negative);
      font-size: 0.9rem;
    }
  `,
})
export class ControlErrors {
  readonly field = input.required<FieldTree<unknown>>();

  protected readonly visible = computed(() => hasVisibleErrors(this.field()()));
}

/** Connects a native control to its hint and its visible errors for screen readers. */
@Directive({
  selector: 'input[daControl], textarea[daControl]',
  host: {
    class: 'control',
    '[attr.aria-invalid]': 'invalid()',
    '[attr.aria-describedby]': 'describedBy()',
  },
})
export class Control {
  /** The id of the hint, if the field has one. */
  readonly hint = input<string>();

  private readonly formField = inject<FormField<unknown>>(FormField);

  protected readonly invalid = computed(() => hasVisibleErrors(this.formField.state()));
  protected readonly describedBy = computed(() => {
    const ids = [this.hint(), this.invalid() ? `${this.formField.element.id}-error` : undefined];
    return ids.filter(Boolean).join(' ') || null;
  });
}
