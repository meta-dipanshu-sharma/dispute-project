import { Component, computed, inject } from '@angular/core';
import { Badge, Button, Notice, Spinner, Tone } from '@resolve/ui';

import { Finding, FindingStatus, Requirement } from '../disputes/dispute-models';
import { CaseStore } from './case-store';
import { DocumentSelection } from './document-selection';
import { LiveCheck } from './live-check';
import { OUTCOME_LABELS } from './outcome-labels';

const REQUIREMENTS: Record<Requirement, string> = {
  return_receipt: $localize`Item was sent back`,
  return_delivery: $localize`Return was delivered`,
  refund_confirmation: $localize`Merchant confirmed the refund`,
};
const REQUIREMENT_ORDER = Object.keys(REQUIREMENTS) as Requirement[];

const STATUSES: Record<FindingStatus, { label: string; tone: Tone }> = {
  found: { label: $localize`Found`, tone: 'positive' },
  missing: { label: $localize`Missing`, tone: 'warning' },
  contradictory: { label: $localize`Contradictory`, tone: 'negative' },
};

interface Row {
  readonly requirement: Requirement;
  readonly state: 'waiting' | 'checking' | 'done';
  readonly finding: Finding | undefined;
}

/** Shows what the assistant finds in the documents while it reads them, with the sources. */
@Component({
  selector: 'da-evidence-check',
  imports: [Badge, Button, Notice, Spinner],
  templateUrl: './evidence-check.html',
  styleUrl: './evidence-check.css',
})
export class EvidenceCheck {
  protected readonly store = inject(CaseStore);
  protected readonly live = inject(LiveCheck);
  protected readonly documents = inject(DocumentSelection);

  protected readonly requirements = REQUIREMENTS;
  protected readonly statuses = STATUSES;
  protected readonly outcomes = OUTCOME_LABELS;

  private readonly analysis = computed(() => this.store.case()?.analysis ?? null);

  /** The saved result. A new check hides it, so old and new findings never mix. */
  protected readonly result = computed(() =>
    this.live.progress() ? null : (this.analysis()?.result ?? null),
  );
  protected readonly suggestion = computed(
    () => this.live.progress()?.suggestion ?? this.result()?.suggestion ?? null,
  );
  protected readonly engine = computed(() => {
    const engine = this.analysis()?.engine;
    if (!engine) {
      return null;
    }
    return engine.startsWith('demo')
      ? $localize`Demo rules, no AI model`
      : $localize`AI model: ${engine}:model:`;
  });

  protected readonly rows = computed<Row[]>(() => {
    const progress = this.live.progress();
    const findings = progress?.findings ?? this.result()?.findings;
    if (!findings) {
      return [];
    }
    return REQUIREMENT_ORDER.map((requirement) => {
      const finding = findings.find((candidate) => candidate.requirement === requirement);
      const checking = progress?.current === requirement;
      return { requirement, finding, state: finding ? 'done' : checking ? 'checking' : 'waiting' };
    });
  });

  /** One short message per step. Reading every word of the draft aloud would be too much. */
  protected readonly announcement = computed(() => {
    const progress = this.live.progress();
    if (!progress) {
      return this.result() ? $localize`The evidence check is complete.` : '';
    }
    if (progress.suggestion) {
      return $localize`Suggestion: ${OUTCOME_LABELS[progress.suggestion.outcome]}:suggestion:. Writing a draft reply.`;
    }
    const latest = progress.findings.at(-1);
    return latest
      ? `${REQUIREMENTS[latest.requirement]}: ${STATUSES[latest.status].label}.`
      : $localize`Checking the evidence.`;
  });
}
