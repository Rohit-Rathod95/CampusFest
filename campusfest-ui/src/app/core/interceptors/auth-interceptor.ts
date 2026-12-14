import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { Auth } from '../services/auth';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const isBackendRequest =
    request.url === API_BASE_URL || request.url.startsWith(`${API_BASE_URL}/`);
  if (!isBackendRequest) return next(request);

  const auth = inject(Auth);
  const router = inject(Router);
  const token = auth.getToken();
  const outgoing =
    token && !request.headers.has('Authorization')
      ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
      : request;

  return next(outgoing).pipe(
    catchError((error: unknown) => {
      if (
        typeof error === 'object' &&
        error !== null &&
        'status' in error &&
        error.status === 401 &&
        !request.url.endsWith('/api/auth/login')
      ) {
        auth.logout();
        void router.navigate(['/login'], {
          queryParams: { returnUrl: router.url, sessionExpired: '1' },
        });
      }
      return throwError(() => error);
    }),
  );
};
