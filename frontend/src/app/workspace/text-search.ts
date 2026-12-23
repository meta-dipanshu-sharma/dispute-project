export interface TextRange {
  readonly start: number;
  readonly end: number;
}

/**
 * Finds a quote in a document's text. It ignores case and all white space, because PDFs
 * split lines differently from the text that the assistant read.
 */
export function findQuote(text: string, quote: string): TextRange | null {
  const wanted = quote.replaceAll(/\s/g, '').toLowerCase();
  if (wanted === '') {
    return null;
  }
  const positions: number[] = [];
  let compact = '';
  for (let index = 0; index < text.length; index++) {
    const character = text.charAt(index);
    if (character.trim() !== '') {
      // A few letters get longer in lower case, so remember the position of every part.
      const lower = character.toLowerCase();
      compact += lower;
      positions.push(...Array.from(lower, () => index));
    }
  }
  const first = compact.indexOf(wanted);
  return first < 0
    ? null
    : { start: positions[first], end: positions[first + wanted.length - 1] + 1 };
}

/** Finds which pieces of text contain the quote. A PDF page consists of many pieces. */
export function findPiecesWithQuote(pieces: readonly string[], quote: string): number[] {
  const range = findQuote(pieces.join(''), quote);
  if (!range) {
    return [];
  }
  const found: number[] = [];
  let start = 0;
  for (const [index, piece] of pieces.entries()) {
    const end = start + piece.length;
    if (piece.trim() !== '' && start < range.end && end > range.start) {
      found.push(index);
    }
    start = end;
  }
  return found;
}
