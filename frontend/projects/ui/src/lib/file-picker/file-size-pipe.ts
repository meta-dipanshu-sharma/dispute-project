import { formatNumber } from '@angular/common';
import { inject, LOCALE_ID, Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'fileSize' })
export class FileSizePipe implements PipeTransform {
  private readonly locale = inject(LOCALE_ID);

  transform(bytes: number): string {
    const kilobytes = bytes / 1024;
    return kilobytes < 1024
      ? `${Math.max(1, Math.round(kilobytes))} KB`
      : `${formatNumber(kilobytes / 1024, this.locale, '1.1-1')} MB`;
  }
}
