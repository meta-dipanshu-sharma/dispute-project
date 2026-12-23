import { registerLocaleData } from '@angular/common';
import { loadTranslations } from '@angular/localize';

export type Language = 'en' | 'de';

const STORAGE_KEY = 'resolve-language';

/** The person's own choice, or else the first language of their browser that we speak. */
export function preferredLanguage(): Language {
  const languages = [localStorage.getItem(STORAGE_KEY), ...navigator.languages];
  for (const language of languages) {
    const code = language?.slice(0, 2).toLowerCase();
    if (code === 'en' || code === 'de') {
      return code;
    }
  }
  return 'en';
}

export function saveLanguage(language: Language): void {
  localStorage.setItem(STORAGE_KEY, language);
}

/** Must finish before any code with texts is loaded. Returns the id for dates and numbers. */
export async function prepareLanguage(language: Language): Promise<string> {
  document.documentElement.lang = language;
  if (language === 'de') {
    const [translations, locale] = await Promise.all([
      import('./locale/de.json'),
      import('@angular/common/locales/de'),
    ]);
    loadTranslations(translations.default.translations);
    registerLocaleData(locale.default);
    return 'de';
  }
  const locale = await import('@angular/common/locales/en-GB');
  registerLocaleData(locale.default);
  return 'en-GB';
}
