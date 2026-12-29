import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { AuthService } from './auth.service';
import { ConfigService } from './config.service';

function withToken(request: HttpRequest<unknown>, token: string): HttpRequest<unknown> {
  return request.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
}

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const config = inject(ConfigService);

  const isApi = request.url.startsWith(config.apiBaseUrl);
  const isAuthEndpoint = request.url.includes('/api/auth/');
  if (!isApi || isAuthEndpoint) {
    return next(request);
  }

  return from(auth.validToken()).pipe(
    switchMap((token) => next(token ? withToken(request, token) : request)),
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401) {
        return throwError(() => error);
      }

      return from(auth.refresh()).pipe(
        switchMap((renewed) => {
          const token = auth.token();
          if (!renewed || !token) {
            auth.expire();
            return throwError(() => error);
          }

          return next(withToken(request, token));
        })
      );
    })
  );
};
