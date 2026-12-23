import { LOCALE_ID } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';

import { App } from './app/app';
import { appConfig } from './app/app.config';

export async function startApp(localeId: string): Promise<void> {
  await bootstrapApplication(App, {
    providers: [...appConfig.providers, { provide: LOCALE_ID, useValue: localeId }],
  });
}
