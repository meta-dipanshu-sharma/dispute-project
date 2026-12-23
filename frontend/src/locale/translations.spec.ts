import german from './de.json';
import source from './source.json';

function placeholders(text: string): string[] {
  return [...new Set(text.match(/\{\$\w+\}/g))].sort();
}

describe('German translations', () => {
  const translated: Record<string, string> = german.translations;

  it('cover every text and nothing else', () => {
    expect(Object.keys(translated).sort()).toEqual(Object.keys(source.translations).sort());
  });

  it('keep every placeholder', () => {
    const different = Object.entries<string>(source.translations).filter(
      ([id, text]) => placeholders(translated[id]).join() !== placeholders(text).join(),
    );
    expect(different).toEqual([]);
  });
});
