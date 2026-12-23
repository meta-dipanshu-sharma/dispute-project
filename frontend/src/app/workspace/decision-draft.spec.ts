import { applyDraft, Draft, startFrom } from './decision-draft';

const FIRST: Draft = { reply: 'First draft', suggestedOutcome: 'request_information' };
const SECOND: Draft = { reply: 'Second draft', suggestedOutcome: 'accept' };

describe('applyDraft', () => {
  it('never chooses an outcome for the person', () => {
    expect(applyDraft(FIRST, undefined).outcome).toBe('');
  });

  it('replaces a draft nobody touched, and asks for the decision again', () => {
    const untouched = { ...startFrom(FIRST), outcome: 'request_information' as const };

    expect(applyDraft(SECOND, untouched)).toEqual(startFrom(SECOND));
  });

  it('keeps what a person wrote', () => {
    const edited = { ...startFrom(FIRST), reply: 'My own words' };

    expect(applyDraft(SECOND, edited)).toBe(edited);
  });
});
