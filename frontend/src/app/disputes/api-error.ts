import { HttpErrorResponse } from '@angular/common/http';

const FALLBACK = $localize`Something went wrong. Try again in a moment.`;

/** Turns any failure into a sentence for people. */
export function describeError(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) {
    return FALLBACK;
  }
  if (error.status === 0) {
    return $localize`We can't reach the server. Check your connection and try again.`;
  }
  return readMessage(error.error) ?? FALLBACK;
}

/** True when someone else changed the case first. */
export function isConflict(error: unknown): boolean {
  return error instanceof HttpErrorResponse && error.status === 409;
}

function readMessage(body: unknown): string | null {
  if (typeof body === 'string') {
    // Requests that stream text also get their errors as text.
    try {
      return readMessage(JSON.parse(body) as object);
    } catch {
      return null;
    }
  }
  if (typeof body === 'object' && body !== null && 'message' in body) {
    return typeof body.message === 'string' ? body.message : null;
  }
  return null;
}
