import { NavigationError } from '@angular/router';

const RELOAD_FLAG = 'monthly-finance-chunk-reload';
const PATTERN = /dynamically imported module|Importing a module script failed|error loading dynamically imported module/i;

export function isStaleChunkError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? '');
  return PATTERN.test(message);
}

export function reloadOnStaleChunk(event: NavigationError): void {
  if (!isStaleChunkError(event.error)) {
    return;
  }

  try {
    if (sessionStorage.getItem(RELOAD_FLAG)) {
      return;
    }

    sessionStorage.setItem(RELOAD_FLAG, '1');
  } catch {
    return;
  }

  location.reload();
}

export function clearStaleChunkFlag(): void {
  try {
    sessionStorage.removeItem(RELOAD_FLAG);
  } catch {
    return;
  }
}
