import { Outcome } from '../disputes/dispute-models';

export const OUTCOME_LABELS: Record<Outcome, string> = {
  accept: $localize`Accept the claim`,
  request_information: $localize`Ask for more information`,
  reject: $localize`Reject the claim`,
};
