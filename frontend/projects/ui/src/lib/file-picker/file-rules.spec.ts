import { findFileProblem, MAX_FILE_BYTES } from './file-rules';

const file = (name: string, size = 1) => new File([new Uint8Array(size)], name);

describe('findFileProblem', () => {
  it('accepts supported files', () => {
    expect(findFileProblem([file('a.pdf'), file('b.JPG')])).toBeNull();
  });

  it.each([
    ['an unsupported type', [file('a.exe')], "a.exe isn't"],
    ['an empty file', [file('a.pdf', 0)], 'empty'],
    ['a file that is too large', [file('a.pdf', MAX_FILE_BYTES + 1)], '5 MB'],
    ['too many files', Array.from({ length: 6 }, () => file('a.pdf')), 'up to 5'],
  ])('explains %s', (_case, files, message) => {
    expect(findFileProblem(files)).toContain(message);
  });
});
