import { HttpEvent, HttpEventType, HttpResponse } from '@angular/common/http';
import { from, toArray } from 'rxjs';

import { readJsonLines } from './json-lines';

function progress(partialText: string): HttpEvent<string> {
  return { type: HttpEventType.DownloadProgress, loaded: partialText.length, partialText };
}

describe('readJsonLines', () => {
  it('emits every line once, and waits for lines that are cut in half', () => {
    const received: unknown[] = [];

    from([
      { type: HttpEventType.Sent } as const,
      progress('{"step":1}\n{"st'),
      progress('{"step":1}\n{"step":2}\n'),
      new HttpResponse({ body: '{"step":1}\n{"step":2}\n{"step":3}\n' }),
    ])
      .pipe(readJsonLines(), toArray())
      .subscribe((steps) => received.push(...steps));

    expect(received).toEqual([{ step: 1 }, { step: 2 }, { step: 3 }]);
  });
});
