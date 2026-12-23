export interface DiffPart {
  readonly kind: 'same' | 'removed' | 'added';
  readonly text: string;
}

/** Compares two texts word by word, and joins neighbouring words with the same fate. */
export function diffWords(before: string, after: string): DiffPart[] {
  const old = splitWords(before);
  const next = splitWords(after);

  // Most of the text is usually unchanged, so compare only what is between equal ends.
  let start = 0;
  while (start < old.length && start < next.length && old[start] === next[start]) {
    start++;
  }
  let end = 0;
  while (
    end < old.length - start &&
    end < next.length - start &&
    old[old.length - 1 - end] === next[next.length - 1 - end]
  ) {
    end++;
  }
  return joinNeighbours([
    ...old.slice(0, start).map(same),
    ...compare(old.slice(start, old.length - end), next.slice(start, next.length - end)),
    ...old.slice(old.length - end).map(same),
  ]);
}

function splitWords(text: string): string[] {
  return text.match(/\s+|\S+/g) ?? [];
}

function same(text: string): DiffPart {
  return { kind: 'same', text };
}

/** Keeps the longest list of words that both texts have in the same order. */
function compare(old: readonly string[], next: readonly string[]): DiffPart[] {
  // lengths[i][j] is the size of that list for old from i on and next from j on.
  const lengths = Array.from({ length: old.length + 1 }, () => new Uint16Array(next.length + 1));
  for (let i = old.length - 1; i >= 0; i--) {
    for (let j = next.length - 1; j >= 0; j--) {
      lengths[i][j] =
        old[i] === next[j]
          ? lengths[i + 1][j + 1] + 1
          : Math.max(lengths[i + 1][j], lengths[i][j + 1]);
    }
  }

  const parts: DiffPart[] = [];
  let i = 0;
  let j = 0;
  while (i < old.length || j < next.length) {
    if (i < old.length && j < next.length && old[i] === next[j]) {
      parts.push(same(old[i]));
      i++;
      j++;
    } else if (j === next.length || (i < old.length && lengths[i + 1][j] >= lengths[i][j + 1])) {
      parts.push({ kind: 'removed', text: old[i++] });
    } else {
      parts.push({ kind: 'added', text: next[j++] });
    }
  }
  return parts;
}

function joinNeighbours(parts: readonly DiffPart[]): DiffPart[] {
  const joined: DiffPart[] = [];
  for (const part of parts) {
    const last = joined.at(-1);
    if (last?.kind === part.kind) {
      joined[joined.length - 1] = { kind: part.kind, text: last.text + part.text };
    } else {
      joined.push(part);
    }
  }
  return joined;
}
