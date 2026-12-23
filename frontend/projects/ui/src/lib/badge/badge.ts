import { Component, input } from '@angular/core';

import { Tone } from '../tone';

@Component({
  selector: 'da-badge',
  template: `<ng-content />`,
  styles: `
    :host {
      display: inline-block;
      padding: 0.1rem 0.6rem;
      border-radius: 1rem;
      background: var(--color-surface-muted);
      font-size: 0.875rem;
      font-weight: 600;
      white-space: nowrap;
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
  host: { '[attr.data-tone]': 'tone()' },
})
export class Badge {
  readonly tone = input<Tone>('neutral');
}
