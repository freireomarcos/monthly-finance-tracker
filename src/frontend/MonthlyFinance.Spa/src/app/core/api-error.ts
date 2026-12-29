import { HttpErrorResponse } from '@angular/common/http';
import { ApiErrorBody } from './models';

export function apiErrorMessage(failure: unknown, fallback = 'Não foi possível concluir a operação.'): string {
  if (failure instanceof HttpErrorResponse) {
    const body = failure.error as ApiErrorBody | null;
    return body?.errors?.[0] ?? fallback;
  }

  return fallback;
}
