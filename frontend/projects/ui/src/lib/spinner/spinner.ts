import { Component } from '@angular/core';

/** Decoration only. Say in words what is happening next to it. */
@Component({
  selector: 'da-spinner',
  template: '',
  styles: `
    :host {
      display: inline-block;
      flex: none;
      inline-size: 1.25rem;
      block-size: 1.25rem;
      border: 3px solid var(--color-line);
      border-block-start-color: var(--color-brand);
      border-radius: 50%;
    }

    @media (prefers-reduced-motion: no-preference) {
      :host {
        animation: spin 900ms linear infinite;
      }
    }

    @keyframes spin {
      to {
        rotate: 1turn;
      }
    }
  `,
  host: { 'aria-hidden': 'true' },
})
export class Spinner {}
