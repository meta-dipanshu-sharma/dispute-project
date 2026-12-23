import { TestBed } from '@angular/core/testing';
import { Observable, of, Subject, throwError } from 'rxjs';

import { CheckStep } from '../disputes/dispute-models';
import { WorkspaceApi } from '../disputes/workspace-api';
import { createCase } from './case-fixture';
import { CaseStore } from './case-store';
import { LiveCheck } from './live-check';
import { signal } from '@angular/core';

describe('LiveCheck', () => {
  const unchecked = createCase({ analysis: null });
  let steps: Subject<CheckStep>;
  let current: ReturnType<typeof signal<ReturnType<typeof createCase>>>;
  let checkEvidence: ReturnType<typeof vi.fn<(id: string) => Observable<CheckStep>>>;
  let refresh: ReturnType<typeof vi.fn<() => Promise<string | null>>>;

  function start(kase = unchecked): LiveCheck {
    current = signal(kase);
    TestBed.configureTestingModule({
      providers: [
        LiveCheck,
        { provide: WorkspaceApi, useValue: { checkEvidence } },
        { provide: CaseStore, useValue: { case: current, isOpen: signal(true), refresh } },
      ],
    });
    const live = TestBed.inject(LiveCheck);
    TestBed.tick();
    return live;
  }

  beforeEach(() => {
    steps = new Subject();
    checkEvidence = vi.fn(() => steps);
    refresh = vi.fn(() => Promise.resolve(null));
  });

  it('starts by itself only when a case has no current check', () => {
    start(createCase());
    expect(checkEvidence).not.toHaveBeenCalled();

    current.set(unchecked);
    TestBed.tick();
    expect(checkEvidence).toHaveBeenCalledExactlyOnceWith('case-1');
  });

  it('collects the steps and then shows the saved result', async () => {
    const live = start();
    steps.next({ type: 'checking', requirement: 'return_receipt' });
    expect(live.progress()?.current).toBe('return_receipt');
    steps.next({ type: 'draft', text: 'Hello ' });
    steps.next({ type: 'draft', text: 'Mira' });
    expect(live.progress()?.draft).toBe('Hello Mira');

    steps.next({ type: 'finished' });
    expect(live.progress()).not.toBeNull();
    await Promise.resolve();
    expect(refresh).toHaveBeenCalledOnce();
    await vi.waitFor(() => expect(live.progress()).toBeNull());
    expect(live.failure()).toBeNull();
  });

  it('closes the connection when a person cancels', () => {
    const live = start();
    live.cancel();

    expect(steps.observed).toBe(false);
    expect(live.cancelled()).toBe(true);
  });

  it('starts again when the evidence changes during a check', () => {
    start();
    const first = steps;
    steps = new Subject();
    current.set({ ...unchecked, version: 4 });
    TestBed.tick();

    expect(first.observed).toBe(false);
    expect(steps.observed).toBe(true);
  });

  it.each<[string, () => Observable<CheckStep>, string]>([
    ['the server reports a problem', () => of({ type: 'failed', message: 'Broken.' }), 'Broken.'],
    ['the connection ends early', () => of(), 'stopped early'],
    ['the request fails', () => throwError(() => new Error('x')), 'went wrong'],
  ])('says so when %s', async (_, answer, message) => {
    checkEvidence.mockImplementation(answer);
    const live = start();
    await Promise.resolve();

    expect(live.failure()).toContain(message);
    expect(live.progress()).toBeNull();
  });
});
