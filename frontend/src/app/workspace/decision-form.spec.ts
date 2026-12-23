import { signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CaseDetail } from '../disputes/dispute-models';
import { createCase } from './case-fixture';
import { CaseStore } from './case-store';
import { DecisionForm } from './decision-form';

describe('DecisionForm', () => {
  const decide = vi.fn<CaseStore['decide']>();
  let current: WritableSignal<CaseDetail>;
  let fixture: ComponentFixture<DecisionForm>;
  let element: HTMLElement;

  beforeEach(async () => {
    decide.mockReset().mockResolvedValue(null);
    current = signal(createCase());
    TestBed.configureTestingModule({
      providers: [{ provide: CaseStore, useValue: { case: current, decide } }],
    });
    fixture = TestBed.createComponent(DecisionForm);
    element = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  function reply(): HTMLTextAreaElement {
    const textarea = element.querySelector('textarea');
    if (!textarea) {
      throw new Error('The reply field is missing.');
    }
    return textarea;
  }

  async function choose(outcome: string): Promise<void> {
    element.querySelector<HTMLInputElement>(`input[value="${outcome}"]`)?.click();
    await fixture.whenStable();
  }

  async function write(text: string): Promise<void> {
    reply().value = text;
    reply().dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  function sendButton(): HTMLButtonElement {
    const button = element.querySelector<HTMLButtonElement>('button[type="submit"]');
    if (!button) {
      throw new Error('The send button is missing.');
    }
    return button;
  }

  async function send(): Promise<void> {
    sendButton().click();
    await fixture.whenStable();
  }

  it('needs a person to choose, even when a draft is ready', async () => {
    expect(sendButton().disabled).toBe(true);
    expect(element.textContent).toContain('Choose a decision.');

    await choose('request_information');
    expect(sendButton().disabled).toBe(false);
    await write('Too short');
    expect(sendButton().disabled).toBe(true);
  });

  it('sends the decision with the version the person saw', async () => {
    await choose('request_information');
    await send();

    expect(decide).toHaveBeenCalledWith({
      outcome: 'request_information',
      reply: createCase().analysis?.result.draftReply,
      caseVersion: 3,
    });
  });

  it("doesn't send a draft that says the opposite of the decision", async () => {
    await choose('reject');
    await send();
    expect(decide).not.toHaveBeenCalled();
    expect(sendButton().disabled).toBe(true);
    expect(element.textContent).toContain('Change it to match your decision.');

    await write('We looked at your case and can not accept the claim.');
    await send();
    expect(decide).toHaveBeenCalledOnce();
  });

  it('keeps edited text and offers the newer draft', async () => {
    await write('My own careful words for this customer.');
    const changed = createCase();
    current.set({
      ...changed,
      analysis: changed.analysis && {
        ...changed.analysis,
        result: {
          ...changed.analysis.result,
          draftReply: 'A newer draft with the refund confirmation.',
        },
      },
    });
    await fixture.whenStable();
    expect(reply().value).toContain('My own careful words');

    element.querySelector<HTMLButtonElement>('da-notice button')?.click();
    await fixture.whenStable();
    expect(reply().value).toContain('A newer draft');
  });

  it('shows why the server refused a decision, and can send it again', async () => {
    decide.mockResolvedValueOnce('This case changed since you opened it.');
    await choose('request_information');
    await send();
    expect(element.querySelector('[role="alert"]')?.textContent).toContain('This case changed');

    await send();
    expect(decide).toHaveBeenCalledTimes(2);
    expect(element.querySelector('[role="alert"]')).toBeNull();
  });

  it('shows one label at a time, even after a tool rewrote the text', async () => {
    let finish: (error: null) => void = () => undefined;
    decide.mockImplementation(() => new Promise((resolve) => (finish = resolve)));
    await choose('request_information');
    // Page translation moves each text into an element of its own.
    const label = sendButton().querySelector('span');
    const translated = document.createElement('b');
    translated.textContent = label?.textContent ?? '';
    label?.replaceChildren(translated);

    sendButton().click();
    fixture.detectChanges();
    expect(sendButton().textContent.trim()).toBe('Sending…');
    expect(sendButton().disabled).toBe(true);

    finish(null);
    await vi.waitFor(() => {
      expect(sendButton().textContent.trim()).toBe('Send reply and save decision');
    });
  });
});
