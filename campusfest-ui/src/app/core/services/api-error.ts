import { HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ApiError {
  message(error: unknown, fallback: string): string {
    if (!(error instanceof HttpErrorResponse)) {
      return error instanceof Error ? error.message : fallback;
    }

    if (error.status === 0) {
      return 'Unable to reach CampusFest. Check that the API is running at http://localhost:5050.';
    }
    if (error.status === 400) {
      return (
        this.problemMessage(error.error) ??
        'Please check the submitted information and try again.'
      );
    }
    if (error.status === 401) {
      return (
        this.problemMessage(error.error) ??
        'Your session has expired. Please sign in again.'
      );
    }
    if (error.status === 403) return 'You do not have permission to perform this action.';
    if (error.status === 404) return 'The requested item could not be found.';
    if (error.status === 409) {
      return (
        this.problemMessage(error.error) ??
        'This action conflicts with the current event state.'
      );
    }
    if (error.status >= 500) {
      return 'The server encountered an unexpected error. Please try again.';
    }
    return this.problemMessage(error.error) ?? fallback;
  }

  private problemMessage(body: unknown): string | null {
    if (typeof body === 'string' && body.trim()) return body;
    if (typeof body !== 'object' || body === null) return null;

    const problem = body as Record<string, unknown>;
    for (const key of ['message', 'detail', 'title']) {
      const value = problem[key];
      if (typeof value === 'string' && value.trim()) return value;
    }

    const errors = problem['errors'];
    if (typeof errors === 'object' && errors !== null) {
      const messages = Object.values(errors)
        .flatMap((value) => (Array.isArray(value) ? value : [value]))
        .filter((value): value is string => typeof value === 'string');
      if (messages.length) return messages.join(' ');
    }
    return null;
  }
}
