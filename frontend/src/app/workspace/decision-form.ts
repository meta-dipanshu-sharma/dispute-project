import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { form, FormField, FormRoot, minLength, required, validate } from '@angular/forms/signals';
import { Badge, Button, Control, ControlErrors, Notice, SubmitButton } from '@resolve/ui';

import { Outcome } from '../disputes/dispute-models';
import { CaseStore } from './case-store';
import { applyDraft, DecisionModel, Draft, startFrom, toDraft } from './decision-draft';
import { DraftComparison } from './draft-comparison';
import { OUTCOME_LABELS } from './outcome-labels';

const CHOICES: readonly { outcome: Outcome; effect: string }[] = [
  { outcome: 'accept', effect: $localize`Closes the case and reduces the invoice.` },
  { outcome: 'request_information', effect: $localize`Keeps the invoice paused for 14 more days.` },
  { outcome: 'reject', effect: $localize`Closes the case and makes the invoice payable again.` },
];

/** Where a person decides. The assistant's draft is only a starting point. */
@Component({
  selector: 'da-decision-form',
  imports: [
    Badge,
    Button,
    Control,
    ControlErrors,
    DraftComparison,
    FormField,
    FormRoot,
    Notice,
    SubmitButton,
  ],
  templateUrl: './decision-form.html',
  styleUrl: './decision-form.css',
})
export class DecisionForm {
  private readonly store = inject(CaseStore);

  protected readonly choices = CHOICES;
  protected readonly labels = OUTCOME_LABELS;

  protected readonly draft = computed(() => toDraft(this.store.case()?.analysis?.result), {
    equal: (a, b) => a.reply === b.reply && a.suggestedOutcome === b.suggestedOutcome,
  });
  private readonly model = linkedSignal<Draft, DecisionModel>({
    source: this.draft,
    computation: (draft, previous) => applyDraft(draft, previous?.value),
  });
  protected readonly newerDraftExists = computed(
    () => this.draft().reply !== '' && this.draft().reply !== this.model().basedOn,
  );

  /** The draft that this reply started from, once a person has changed it. */
  protected readonly changedDraft = computed(() => {
    const { basedOn, reply } = this.model();
    return basedOn !== '' && basedOn !== reply ? basedOn : null;
  });
  protected readonly showsChanges = signal(false);
  /** Kept outside the form, because a form with errors can't be sent again. */
  protected readonly sendError = signal<string | null>(null);

  protected readonly decisionForm = form(
    this.model,
    (path) => {
      required(path.outcome, { message: $localize`Choose a decision.` });
      required(path.reply, { message: $localize`Write a reply to the customer.` });
      minLength(path.reply, 20, { message: $localize`Use at least 20 characters.` });
      validate(path.reply, ({ value, valueOf }) => {
        const { reply, suggestedOutcome } = this.draft();
        const outcome = valueOf(path.outcome);
        const contradictsDecision =
          outcome !== '' && suggestedOutcome !== null && outcome !== suggestedOutcome;
        return contradictsDecision && value() === reply
          ? {
              kind: 'wrongDraft',
              message: $localize`This draft was written for "${OUTCOME_LABELS[suggestedOutcome]}:decision:". Change it to match your decision.`,
            }
          : null;
      });
    },
    {
      submission: {
        action: () => this.sendDecision(),
      },
    },
  );

  protected useNewerDraft(): void {
    this.model.set(startFrom(this.draft()));
  }

  private async sendDecision(): Promise<undefined> {
    const { outcome, reply } = this.model();
    const current = this.store.case();
    if (outcome === '' || !current) {
      return;
    }
    this.sendError.set(null);
    const error = await this.store.decide({ outcome, reply, caseVersion: current.version });
    this.sendError.set(error);
  }
}
