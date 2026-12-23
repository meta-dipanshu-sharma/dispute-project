import { Directive, input } from '@angular/core';

export type ButtonVariant = 'primary' | 'quiet';

/** Styles a real button or link, so keyboard and screen reader support come for free. */
@Directive({
  selector: 'button[daButton], a[daButton], label[daButton]',
  host: { class: 'da-button', '[attr.data-variant]': 'variant()' },
})
export class Button {
  readonly variant = input<ButtonVariant>('primary');
}
