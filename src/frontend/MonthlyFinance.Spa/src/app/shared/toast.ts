import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

const DEFAULT_DURATION_MS = 2500;
const ERROR_DURATION_MS = 6000;
const ACTION_DURATION_MS = 10000;

@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly snackBar = inject(MatSnackBar);

  show(message: string): void {
    this.snackBar.open(message, undefined, { duration: DEFAULT_DURATION_MS });
  }

  showWithAction(message: string, label: string, run: () => void): void {
    this.snackBar.open(message, label, { duration: ACTION_DURATION_MS }).onAction().subscribe(run);
  }

  showError(message: string): void {
    this.snackBar.open(message, 'Fechar', { duration: ERROR_DURATION_MS, panelClass: 'toast-error' });
  }
}
