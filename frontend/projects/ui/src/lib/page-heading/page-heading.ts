import { afterNextRender, Directive, ElementRef, inject } from '@angular/core';
import { Router } from '@angular/router';

/**
 * Moves focus to the heading after navigating inside the app, so that screen readers
 * announce the new page. The first page load keeps the browser's own behavior.
 */
@Directive({
  selector: 'h1[daPageHeading]',
  host: { tabindex: '-1' },
})
export class PageHeading {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly router = inject(Router);

  constructor() {
    afterNextRender(() => {
      if (this.router.lastSuccessfulNavigation()?.previousNavigation) {
        this.element.nativeElement.focus({ preventScroll: true });
      }
    });
  }
}
