import { Component, input } from '@angular/core';

import { Tone } from '../tone';

/** A message box. Errors interrupt screen readers; other tones are not announced. */
@Component({
  selector: 'da-notice',
  template: `<ng-content />`,
  styles: `
    :host {
      display: block;
      padding: var(--space-3) var(--space-4);
      border-radius: var(--radius);
      background: var(--color-surface-muted);
    }

    :host([data-tone='positive']) {
      background: var(--color-positive-surface);
      color: var(--color-positive);
    }

    :host([data-tone='warning']) {
      background: var(--color-warning-surface);
      color: var(--color-warning);
    }

    :host([data-tone='negative']) {
      background: var(--color-negative-surface);
      color: var(--color-negative);
    }
  `,
  host: {
    '[attr.data-tone]': 'tone()',
    '[attr.role]': "tone() === 'negative' ? 'alert' : null",
  },
})
export class Notice {
  readonly tone = input<Tone>('neutral');
}
