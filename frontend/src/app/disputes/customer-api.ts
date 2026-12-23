import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';

import { CustomerDispute, DemoOrder, NewDispute } from './dispute-models';

/** Requests a customer can make. The access token in the link stands in for a login. */
@Service()
export class CustomerApi {
  private readonly http = inject(HttpClient);

  /** Call this while a component is being created. */
  demoOrdersResource(): HttpResourceRef<DemoOrder[]> {
    return httpResource<DemoOrder[]>(() => '/api/demo/orders', { defaultValue: [] });
  }

  /** Call this while a component is being created. */
  disputeResource(accessToken: () => string): HttpResourceRef<CustomerDispute | undefined> {
    return httpResource<CustomerDispute>(() => disputeUrl(accessToken()));
  }

  openDispute(dispute: NewDispute): Observable<CustomerDispute> {
    const body = toFormData(dispute.files);
    body.set('orderNumber', dispute.orderNumber);
    body.set('email', dispute.email);
    body.set('description', dispute.description);
    body.set('claimedCents', String(dispute.claimedCents));
    body.set('returnedOn', dispute.returnedOn);
    return this.http.post<CustomerDispute>('/api/disputes', body);
  }

  addDocuments(accessToken: string, files: readonly File[]): Observable<CustomerDispute> {
    const url = `${disputeUrl(accessToken)}/documents`;
    return this.http.post<CustomerDispute>(url, toFormData(files));
  }
}

function disputeUrl(accessToken: string): string {
  return `/api/disputes/${encodeURIComponent(accessToken)}`;
}

export function toFormData(files: readonly File[]): FormData {
  const data = new FormData();
  for (const file of files) {
    data.append('files', file);
  }
  return data;
}
