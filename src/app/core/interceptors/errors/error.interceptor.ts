import {
  HttpErrorResponse,
  HttpInterceptorFn,
} from '@angular/common/http';
import { ErrorHandler, inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

interface ApiErrorPayload {
  statusCode?: number;
  message?: string | string[];
  error?: string;
  errors?: { message?: string }[];
}

/**
 * Encaminha todo erro HTTP ao GlobalErrorHandler, que centraliza o log e
 * decide se há uma mensagem de feedback a exibir ao usuário (apenas 4xx
 * com mensagem explícita do backend). O interceptor NÃO exibe snackbar
 * próprio — isso evitava o toast duplicado (handler + interceptor) e
 * garante que erros técnicos fiquem só nos logs.
 *
 * A única responsabilidade de UI aqui é redirecionar ao login em 401.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const errorHandler = inject(ErrorHandler);

  return next(req).pipe(
    catchError((error: unknown) => {
      errorHandler.handleError(error);

      if (error instanceof HttpErrorResponse && resolveStatusCode(error) === 401) {
        router.navigate(['/login']).then();
      }

      return throwError(() => error);
    }),
  );
};

function resolveStatusCode(error: HttpErrorResponse): number {
  if (error.status) {
    return error.status;
  }

  const payload = error.error;

  if (payload && typeof payload === 'object' && 'statusCode' in payload) {
    return Number((payload as ApiErrorPayload).statusCode) || 0;
  }

  return 0;
}

