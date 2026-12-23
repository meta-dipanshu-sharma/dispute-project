import { Component, computed, input } from '@angular/core';

import { diffWords } from './text-diff';

/** Shows the assistant's draft with the changes a person made to it. */
@Component({
  selector: 'da-draft-comparison',
  template: `
    <p>
      @for (part of parts(); track $index) {
        @switch (part.kind) {
          @case ('removed') {
            <del
              ><span class="visually-hidden" i18n>Removed: </span>{{ part.text
              }}<span class="visually-hidden">. </span></del
            >
          }
          @case ('added') {
            <ins
              ><span class="visually-hidden" i18n>Added: </span>{{ part.text
              }}<span class="visually-hidden">. </span></ins
            >
          }
          @default {
            <span>{{ part.text }}</span>
          }
        }
      }
    </p>
  `,
  styles: `
    p {
      overflow-wrap: anywhere;
      white-space: pre-line;
    }

    del {
      background: var(--color-negative-surface);
      color: var(--color-negative);
    }

    ins {
      background: var(--color-positive-surface);
      color: var(--color-positive);
      text-decoration-thickness: 2px;
      text-underline-offset: 0.2em;
    }
  `,
})
export class DraftComparison {
  readonly draft = input.required<string>();
  readonly reply = input.required<string>();

  protected readonly parts = computed(() => diffWords(this.draft(), this.reply()));
}
