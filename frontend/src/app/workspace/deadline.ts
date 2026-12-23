import { Component, computed, input } from '@angular/core';
import { Badge, Tone } from '@resolve/ui';

const DAY_IN_MS = 24 * 60 * 60 * 1000;
const SOON_IN_DAYS = 5;

export function describeDeadline(dueAt: string, now: Date): { label: string; tone: Tone } {
  const days = Math.ceil((Date.parse(dueAt) - now.getTime()) / DAY_IN_MS);
  if (days <= 0) {
    return { label: $localize`Overdue`, tone: 'negative' };
  }
  return {
    label: days === 1 ? $localize`1 day left` : $localize`${days}:days: days left`,
    tone: days <= SOON_IN_DAYS ? 'warning' : 'neutral',
  };
}

@Component({
  selector: 'da-deadline',
  imports: [Badge],
  template: `<da-badge [tone]="view().tone">{{ view().label }}</da-badge>`,
})
export class Deadline {
  readonly dueAt = input.required<string>();

  protected readonly view = computed(() => describeDeadline(this.dueAt(), new Date()));
}
