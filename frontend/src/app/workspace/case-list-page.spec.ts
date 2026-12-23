import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { createCase } from './case-fixture';
import { CaseListPage } from './case-list-page';

@Component({ template: 'One case' })
class CaseStub {}

describe('CaseListPage', () => {
  const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  async function open(): Promise<{ element: HTMLElement; type: (text: string) => void }> {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter(
          [
            { path: 'cases', component: CaseListPage },
            // Loading the code of the next page takes longer than the pause in typing.
            { path: 'cases/:id', loadComponent: () => pause(500).then(() => CaseStub) },
          ],
          withComponentInputBinding(),
        ),
      ],
    });
    const harness = await RouterTestingHarness.create('/cases');
    TestBed.inject(HttpTestingController).expectOne('/api/cases').flush([createCase()]);
    await harness.fixture.whenStable();
    const element = harness.routeNativeElement;
    if (!element) {
      throw new Error('The page did not open.');
    }
    return {
      element,
      type: (text) => {
        const input = element.querySelector<HTMLInputElement>('input[type="search"]');
        if (input) {
          input.value = text;
          input.dispatchEvent(new Event('input'));
        }
      },
    };
  }

  it('writes the search to the address after a pause', async () => {
    const { type } = await open();
    type('mira');
    await pause(400);

    expect(TestBed.inject(Router).url).toBe('/cases?search=mira');
  });

  it('opens a case that someone clicks right after typing', async () => {
    const { element, type } = await open();
    type('mira');
    await pause(100);
    element.querySelector<HTMLAnchorElement>('tbody a')?.click();
    await pause(700);

    expect(TestBed.inject(Router).url).toBe('/cases/case-1');
  });
});
