import { CheckStep, Finding, Requirement, Suggestion } from '../disputes/dispute-models';

/** Everything that is known so far about a running evidence check. */
export interface CheckProgress {
  readonly current: Requirement | null;
  readonly findings: readonly Finding[];
  readonly suggestion: Suggestion | null;
  readonly draft: string;
}

export const NOTHING_CHECKED: CheckProgress = {
  current: null,
  findings: [],
  suggestion: null,
  draft: '',
};

/** Adds one step from the server. A plain function, so every case is easy to test. */
export function advance(progress: CheckProgress, step: CheckStep): CheckProgress {
  switch (step.type) {
    case 'checking':
      return { ...progress, current: step.requirement };
    case 'finding':
      return { ...progress, current: null, findings: [...progress.findings, step.finding] };
    case 'suggestion':
      return { ...progress, suggestion: step.suggestion };
    case 'draft':
      return { ...progress, draft: progress.draft + step.text };
    case 'finished':
    case 'failed':
      return progress;
  }
}
