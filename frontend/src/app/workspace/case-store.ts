import { computed, inject, linkedSignal, Service, signal } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';

import { describeError, isConflict } from '../disputes/api-error';
import { CaseDetail, isOpen, NewDecision } from '../disputes/dispute-models';
import { WorkspaceApi } from '../disputes/workspace-api';

/**
 * The state of the one case on screen. `CasePage` provides it, so every visit to a case
 * starts fresh and the page's child components share the same instance.
 */
@Service({ autoProvided: false })
export class CaseStore {
  private readonly api = inject(WorkspaceApi);
  private readonly caseId = signal<string | undefined>(undefined);
  private readonly resource = this.api.caseResource(this.caseId);

  /**
   * The case as last loaded. A failed refresh keeps showing it instead of emptying the
   * page while someone is writing a reply.
   */
  readonly case = linkedSignal<
    { id: string | undefined; loaded: CaseDetail | undefined },
    CaseDetail | undefined
  >({
    source: () => ({
      id: this.caseId(),
      loaded: this.resource.hasValue() ? this.resource.value() : undefined,
    }),
    computation: ({ id, loaded }, previous) =>
      loaded ?? (previous?.source.id === id ? previous?.value : undefined),
  }).asReadonly();

  readonly loadError = computed(() => {
    const error = this.resource.error();
    return error ? describeError(error) : null;
  });
  readonly isOpen = computed(() => {
    const current = this.case();
    return current !== undefined && isOpen(current.status);
  });

  open(caseId: string): void {
    this.caseId.set(caseId);
  }

  addMerchantDocuments(files: readonly File[]): Promise<string | null> {
    return this.update((id) => this.api.addMerchantDocuments(id, files));
  }

  /** Loads the case again without showing a loading state. */
  refresh(): Promise<string | null> {
    return this.update((id) => this.api.getCase(id));
  }

  decide(decision: NewDecision): Promise<string | null> {
    return this.update((id) => this.api.decide(id, decision));
  }

  /** Sends a request and shows the case it returns. Resolves to an error message or null. */
  private async update(send: (id: string) => Observable<CaseDetail>): Promise<string | null> {
    const id = this.caseId();
    if (id === undefined) {
      return null;
    }
    try {
      this.resource.set(await firstValueFrom(send(id)));
      return null;
    } catch (error) {
      if (isConflict(error)) {
        this.resource.reload();
      }
      return describeError(error);
    }
  }
}
