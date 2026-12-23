import { DOCUMENT } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { Language, saveLanguage } from '../language';

@Component({
  selector: 'da-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly document = inject(DOCUMENT);

  /** Each language is offered by its own name, so people can find theirs. */
  protected readonly otherLanguage: { code: Language; name: string } =
    this.document.documentElement.lang === 'de'
      ? { code: 'en', name: 'English' }
      : { code: 'de', name: 'Deutsch' };

  protected switchLanguage(): void {
    saveLanguage(this.otherLanguage.code);
    this.document.location.reload();
  }
}
