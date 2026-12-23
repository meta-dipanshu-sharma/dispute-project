import { preferredLanguage, prepareLanguage } from './language';

async function start(): Promise<void> {
  const localeId = await prepareLanguage(preferredLanguage());
  // Texts are translated when their module loads, so the app has to load after the language.
  const { startApp } = await import('./bootstrap');
  await startApp(localeId);
}

start().catch((error: unknown) => {
  console.error(error);
});
