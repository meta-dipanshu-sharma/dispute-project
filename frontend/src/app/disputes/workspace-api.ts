import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';

import { toFormData } from './customer-api';
import { CaseDetail, CaseSummary, CheckStep, NewDecision } from './dispute-models';
import { readJsonLines } from './json-lines';

/** Requests a case worker can make. */
@Service()
export class WorkspaceApi {
  private readonly http = inject(HttpClient);

  /** Call this while a component is being created. */
  casesResource(): HttpResourceRef<CaseSummary[]> {
    return httpResource<CaseSummary[]>(() => '/api/cases', { defaultValue: [] });
  }

  /** Call this while a component is being created. No id means no request. */
  caseResource(caseId: () => string | undefined): HttpResourceRef<CaseDetail | undefined> {
    return httpResource<CaseDetail>(() => {
      const id = caseId();
      return id === undefined ? undefined : caseUrl(id);
    });
  }

  addMerchantDocuments(caseId: string, files: readonly File[]): Observable<CaseDetail> {
    return this.http.post<CaseDetail>(`${caseUrl(caseId)}/documents`, toFormData(files));
  }

  getCase(caseId: string): Observable<CaseDetail> {
    return this.http.get<CaseDetail>(caseUrl(caseId));
  }

  /** Emits each step as it arrives. Unsubscribing cancels the check on the server too. */
  checkEvidence(caseId: string): Observable<CheckStep> {
    return this.http
      .post(`${caseUrl(caseId)}/checks`, null, {
        observe: 'events',
        reportDownloadProgress: true,
        responseType: 'text',
      })
      .pipe(readJsonLines<CheckStep>());
  }

  decide(caseId: string, decision: NewDecision): Observable<CaseDetail> {
    return this.http.post<CaseDetail>(`${caseUrl(caseId)}/decisions`, decision);
  }
}

export function documentUrl(caseId: string, documentId: string): string {
  return `${caseUrl(caseId)}/documents/${encodeURIComponent(documentId)}/content`;
}

function caseUrl(caseId: string): string {
  return `/api/cases/${encodeURIComponent(caseId)}`;
}
