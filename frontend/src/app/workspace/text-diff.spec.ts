import { diffWords } from './text-diff';

describe('diffWords', () => {
  it('shows a replaced word between unchanged text', () => {
    expect(diffWords('We paused your invoice today.', 'We reduced your invoice today.')).toEqual([
      { kind: 'same', text: 'We ' },
      { kind: 'removed', text: 'paused' },
      { kind: 'added', text: 'reduced' },
      { kind: 'same', text: ' your invoice today.' },
    ]);
  });

  it.each([
    ['', ''],
    ['', 'Hello Mira'],
    ['Hello Mira', ''],
    ['a b c d', 'b x d a'],
    ['one two two three', 'two one two'],
    ['Same text', 'Same text'],
  ])('keeps both texts complete: "%s" and "%s"', (before, after) => {
    const parts = diffWords(before, after);
    const join = (hidden: string) =>
      parts
        .filter(({ kind }) => kind !== hidden)
        .map(({ text }) => text)
        .join('');

    expect(join('added')).toBe(before);
    expect(join('removed')).toBe(after);
  });
});
