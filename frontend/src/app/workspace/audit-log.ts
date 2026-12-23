import { DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';

import { Actor, AuditEvent } from '../disputes/dispute-models';

const ACTORS: Record<Actor, string> = {
  customer: $localize`Customer`,
  case_worker: $localize`Case worker`,
  assistant: $localize`Assistant`,
};

@Component({
  selector: 'da-audit-log',
  imports: [DatePipe],
  template: `
    <section class="panel" aria-labelledby="audit-heading">
      <h2 id="audit-heading" i18n>Audit log</h2>
      <ol>
        @for (event of events(); track event.id) {
          <li>
            <span class="muted">
              <strong>{{ actors[event.actor] }}</strong>,
              <time [attr.datetime]="event.at">{{ event.at | date: 'short' }}</time>
            </span>
            <span lang="en">{{ event.summary }}</span>
          </li>
        }
      </ol>
    </section>
  `,
  styles: `
    ol {
      display: grid;
      gap: var(--space-4);
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      display: grid;
      overflow-wrap: anywhere;
    }
  `,
})
export class AuditLog {
  readonly events = input.required<readonly AuditEvent[]>();

  protected readonly actors = ACTORS;
}
