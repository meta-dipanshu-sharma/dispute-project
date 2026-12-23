import { HttpEvent, HttpEventType } from '@angular/common/http';
import { concatMap, defer, OperatorFunction } from 'rxjs';

/**
 * Reads a response with one JSON value per line, and emits each value as soon as its
 * line is complete. Angular reports all the text so far, so this remembers what it has read.
 */
export function readJsonLines<T>(): OperatorFunction<HttpEvent<string>, T> {
  return (events) =>
    defer(() => {
      let position = 0;
      return events.pipe(
        concatMap((event) => {
          const text = readText(event);
          const end = text.lastIndexOf('\n') + 1;
          if (end <= position) {
            return [];
          }
          const lines = text.slice(position, end).split('\n');
          position = end;
          return lines.filter((line) => line !== '').map((line) => JSON.parse(line) as T);
        }),
      );
    });
}

function readText(event: HttpEvent<string>): string {
  switch (event.type) {
    case HttpEventType.DownloadProgress:
      return event.partialText ?? '';
    case HttpEventType.Response:
      return event.body ?? '';
    default:
      return '';
  }
}
