import type { ApiErrorBody } from '@/types/clarity';

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors?: Record<string, string>;

  constructor(status: number, body: ApiErrorBody = {}) {
    super(body.message ?? defaultMessage(status));
    this.name = 'ApiError';
    this.status = status;
    this.code = body.code ?? `http_${status}`;
    this.fieldErrors = body.fieldErrors;
  }
}

export class NetworkError extends Error {
  constructor(cause?: unknown) {
    super('We could not reach the server. Check your connection and try again.');
    this.name = 'NetworkError';
    this.cause = cause;
  }
}

function defaultMessage(status: number): string {
  if (status === 401) return 'Your session has expired. Sign in again to continue.';
  if (status === 403) return 'You do not have access to this.';
  if (status === 404) return 'We could not find what you were looking for.';
  if (status === 422) return 'Some of the information was not accepted. Check the highlighted fields.';
  if (status >= 500) return 'Something went wrong on our side. Try again in a moment.';
  return 'The request did not complete.';
}

/** Turns any thrown value into a message that is safe to show to a person. */
export function toUserMessage(error: unknown): string {
  if (error instanceof ApiError || error instanceof NetworkError) return error.message;
  if (error instanceof DOMException && error.name === 'AbortError') return 'The request was cancelled.';
  return 'Something unexpected happened. Try again.';
}
