import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PageHeading } from '@resolve/ui';

@Component({
  selector: 'da-not-found-page',
  imports: [PageHeading, RouterLink],
  template: `
    <h1 daPageHeading i18n>This page doesn't exist</h1>
    <p i18n>Check the address, or <a routerLink="/report">report a problem with an order</a>.</p>
  `,
})
export class NotFoundPage {}
