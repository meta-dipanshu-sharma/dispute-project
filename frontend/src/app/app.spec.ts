import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { RouterTestingHarness } from '@angular/router/testing';

import { appConfig } from './app.config';

describe('routes', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [...appConfig.providers, provideHttpClientTesting()],
    });
  });

  it('opens the report page by default and names it in the title', async () => {
    const harness = await RouterTestingHarness.create('/');

    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain('Returned');
    expect(TestBed.inject(Title).getTitle()).toBe('Report a problem · Resolve');
  });

  it('explains an unknown address', async () => {
    const harness = await RouterTestingHarness.create('/nowhere');

    expect(harness.routeNativeElement?.textContent).toContain("This page doesn't exist");
  });
});
