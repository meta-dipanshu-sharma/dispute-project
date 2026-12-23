import { DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';

import { CaseDecision } from '../disputes/dispute-models';
import { DraftComparison } from './draft-comparison';
import { OUTCOME_LABELS } from './outcome-labels';

@Component({
  selector: 'da-decision-history',
  imports: [DatePipe, DraftComparison],
  template: `
    <section class="panel" aria-labelledby="history-heading">
      <h2 id="history-heading" i18n>Replies sent</h2>
      @for (decision of decisions(); track decision.id) {
        <article>
          <h3>{{ labels[decision.outcome] }}</h3>
          <p class="muted">{{ decision.decidedAt | date: 'short' }}</p>
          <p class="reply" lang="en">{{ decision.reply }}</p>
          @if (decision.draftReply; as draft) {
            @if (draft === decision.reply) {
              <p class="muted" i18n>Sent as the assistant drafted it.</p>
            } @else {
              <details>
                <summary i18n>What the person changed in the draft</summary>
                <da-draft-comparison [draft]="draft" [reply]="decision.reply" />
              </details>
            }
          }
        </article>
      }
    </section>
  `,
  styles: `
    .reply {
      margin-block-start: var(--space-3);
      overflow-wrap: anywhere;
      white-space: pre-line;
    }

    article + article {
      padding-block-start: var(--space-4);
      border-block-start: 1px solid var(--color-line);
    }
  `,
})
export class DecisionHistory {
  readonly decisions = input.required<readonly CaseDecision[]>();

  protected readonly labels = OUTCOME_LABELS;
}
