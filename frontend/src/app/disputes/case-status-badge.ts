import { Component, computed, input } from '@angular/core';
import { Badge, Tone } from '@resolve/ui';

import { CaseStatus } from './dispute-models';

const STATUSES: Record<CaseStatus, { label: string; tone: Tone }> = {
  in_review: { label: $localize`In review`, tone: 'neutral' },
  awaiting_information: { label: $localize`Waiting for information`, tone: 'warning' },
  accepted: { label: $localize`Accepted`, tone: 'positive' },
  rejected: { label: $localize`Rejected`, tone: 'negative' },
};

@Component({
  selector: 'da-case-status-badge',
  imports: [Badge],
  template: `<da-badge [tone]="view().tone">{{ view().label }}</da-badge>`,
})
export class CaseStatusBadge {
  readonly status = input.required<CaseStatus>();

  protected readonly view = computed(() => STATUSES[this.status()]);
}
