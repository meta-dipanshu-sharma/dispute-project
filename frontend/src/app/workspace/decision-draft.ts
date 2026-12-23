import { AnalysisResult, Outcome } from '../disputes/dispute-models';

/** What the assistant proposes. Empty when there is no finished evidence check. */
export interface Draft {
  readonly reply: string;
  readonly suggestedOutcome: Outcome | null;
}

export interface DecisionModel {
  /** Starts empty on purpose: a person has to choose, even when they agree. */
  outcome: Outcome | '';
  reply: string;
  /** The draft that `reply` started from, to see whether the person changed it. */
  basedOn: string;
}

export function toDraft(result: AnalysisResult | null | undefined): Draft {
  return {
    reply: result?.draftReply ?? '',
    suggestedOutcome: result?.suggestion.outcome ?? null,
  };
}

export function startFrom(draft: Draft): DecisionModel {
  return { outcome: '', reply: draft.reply, basedOn: draft.reply };
}

export function isEdited(model: DecisionModel): boolean {
  return model.reply !== model.basedOn;
}

/** A new draft replaces an untouched one, but never a person's own words. */
export function applyDraft(draft: Draft, current: DecisionModel | undefined): DecisionModel {
  return current && isEdited(current) ? current : startFrom(draft);
}
