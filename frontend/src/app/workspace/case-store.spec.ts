import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { createCase } from './case-fixture';
import { CaseStore } from './case-store';

describe('CaseStore', () => {
  let store: CaseStore;
  let http: HttpTestingController;

  /** Lets effects, requests and their promises settle. */
  async function settle(): Promise<void> {
    TestBed.tick();
    await Promise.resolve();
    TestBed.tick();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [CaseStore, provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(CaseStore);
    http = TestBed.inject(HttpTestingController);
    store.open('case-1');
    await settle();
  });

  afterEach(() => {
    http.verify();
  });

  it('keeps showing the case when a refresh fails', async () => {
    http.expectOne('/api/cases/case-1').flush(createCase());
    await settle();

    const result = store.refresh();
    http.expectOne('/api/cases/case-1').error(new ProgressEvent('error'));

    expect(await result).toContain("can't reach the server");
    expect(store.case()?.reference).toBe('RS-TEST22');
  });

  it('loads the latest case when someone else changed it first', async () => {
    http.expectOne('/api/cases/case-1').flush(createCase());
    await settle();

    const result = store.decide({ outcome: 'accept', reply: 'Hello', caseVersion: 3 });
    http
      .expectOne('/api/cases/case-1/decisions')
      .flush({ code: 'conflict', message: 'Changed.' }, { status: 409, statusText: 'Conflict' });
    expect(await result).toBe('Changed.');
    await settle();

    http.expectOne('/api/cases/case-1').flush(createCase({ version: 4 }));
    await settle();
    expect(store.case()?.version).toBe(4);
  });
});
