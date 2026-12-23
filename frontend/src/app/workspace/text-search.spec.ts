import { findPiecesWithQuote, findQuote } from './text-search';

describe('findQuote', () => {
  it('ignores case and white space', () => {
    const text = 'Order: ORD-1\nParcel   accepted\nfor return';
    const range = findQuote(text, 'parcel accepted for return');

    expect(range && text.slice(range.start, range.end)).toBe('Parcel   accepted\nfor return');
  });

  it.each(['', ' ', 'refund'])('finds nothing for "%s"', (quote) => {
    expect(findQuote('Parcel accepted', quote)).toBeNull();
  });
});

describe('findPiecesWithQuote', () => {
  it('finds a quote that spans several pieces', () => {
    const pieces = ['Order', ' ', 'Refund', ' ', 'approved', 'Thank you'];
    expect(findPiecesWithQuote(pieces, 'Refund approved')).toEqual([2, 4]);
  });
});
