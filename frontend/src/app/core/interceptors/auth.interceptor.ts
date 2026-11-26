import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.getToken();

  if (token) {
    req = req.clone({
      setHeaders: { Authorization: `Bearer ${token}` }
    });
  }

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      const isAuthRoute = req.url.includes('/auth/login')
        || req.url.includes('/auth/register')
        || req.url.includes('/auth/refresh-token')
        || req.url.includes('/auth/forgot-password')
        || req.url.includes('/auth/reset-password');

      if (err.status === 401 && !isAuthRoute && auth.getRefreshToken()) {
        return auth.refreshAccessToken().pipe(
          switchMap((accessToken) => next(req.clone({
            setHeaders: { Authorization: `Bearer ${accessToken}` }
          }))),
          catchError((refreshErr) => {
            auth.logout();
            return throwError(() => refreshErr);
          })
        );
      }
      return throwError(() => err);
    })
  );
};
