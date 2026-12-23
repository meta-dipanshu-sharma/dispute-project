import { inject, LOCALE_ID, Pipe, PipeTransform } from '@angular/core';

/** Formats whole cents, as the API sends them. */
@Pipe({ name: 'euro' })
export class EuroPipe implements PipeTransform {
  private readonly format = new Intl.NumberFormat(inject(LOCALE_ID), {
    style: 'currency',
    currency: 'EUR',
  });

  transform(cents: number): string {
    return this.format.format(cents / 100);
  }
}
