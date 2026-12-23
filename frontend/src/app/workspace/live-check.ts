import { computed, effect, inject, Service, signal, untracked } from '@angular/core';
import { Subscription } from 'rxjs';

import { describeError } from '../disputes/api-error';
import { CheckStep } from '../disputes/dispute-models';
import { WorkspaceApi } from '../disputes/workspace-api';
import { CaseStore } from './case-store';
import { advance, CheckProgress, NOTHING_CHECKED } from './check-progress';

type CheckState =
  | { readonly status: 'idle' | 'cancelled' }
  | { readonly status: 'running'; readonly progress: CheckProgress }
  | { readonly status: 'failed'; readonly message: string };

/**
 * Runs the evidence check of the case on screen and keeps its live progress.
 *
 * A case without a current check gets one as soon as it opens, and again after new files
 * arrive. Leaving the page cancels a running check.
 */
@Service({ autoProvided: false })
export class LiveCheck {
  private readonly api = inject(WorkspaceApi);
  private readonly store = inject(CaseStore);
  private readonly state = signal<CheckState>({ status: 'idle' });
  private request: Subscription | undefined;

  readonly progress = computed(() => {
    const state = this.state();
    return state.status === 'running' ? state.progress : null;
  });
  readonly failure = computed(() => {
    const state = this.state();
    return state.status === 'failed' ? state.message : null;
  });
  readonly cancelled = computed(() => this.state().status === 'cancelled');

  /** Changes when there is something new to check, or when a running check is out of date. */
  private readonly evidence = computed(
    () => {
      const current = this.store.case();
      return {
        key: current && `${current.id}/${String(current.version)}`,
        needsCheck: this.store.isOpen() && current?.analysis === null,
      };
    },
    { equal: (a, b) => a.key === b.key && a.needsCheck === b.needsCheck },
  );

  constructor() {
    effect((onCleanup) => {
      if (this.evidence().needsCheck) {
        untracked(() => this.start());
      }
      onCleanup(() => this.stop('idle'));
    });
  }

  start(): void {
    const caseId = this.store.case()?.id;
    if (caseId === undefined) {
      return;
    }
    this.request?.unsubscribe();
    this.state.set({ status: 'running', progress: NOTHING_CHECKED });
    this.request = this.api.checkEvidence(caseId).subscribe({
      next: (step) => this.receive(step),
      error: (error: unknown) => this.fail(describeError(error)),
      complete: () => {
        // The connection can end early without an error, for example when the server stops.
        if (this.progress()) {
          this.fail($localize`The evidence check stopped early. Try again.`);
        }
      },
    });
  }

  cancel(): void {
    this.stop('cancelled');
  }

  private stop(status: 'idle' | 'cancelled'): void {
    this.request?.unsubscribe();
    this.request = undefined;
    this.state.set({ status });
  }

  private receive(step: CheckStep): void {
    if (step.type === 'failed') {
      this.fail(step.message);
    } else if (step.type === 'finished') {
      this.request?.unsubscribe();
      void this.showSavedResult();
    } else {
      this.state.update((state) =>
        state.status === 'running' ? { ...state, progress: advance(state.progress, step) } : state,
      );
    }
  }

  /** Keeps the live view until the saved result is there, so nothing flickers. */
  private async showSavedResult(): Promise<void> {
    const request = this.request;
    const error = await this.store.refresh();
    if (this.request !== request) {
      return;
    }
    if (error === null) {
      this.stop('idle');
    } else {
      this.fail(error);
    }
  }

  private fail(message: string): void {
    this.request?.unsubscribe();
    this.state.set({ status: 'failed', message });
  }
}
