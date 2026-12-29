import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatCardModule } from '@angular/material/card';

@Component({
  selector: 'app-alert',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatCardModule],
  host: { '[class]': 'kind()', role: 'alert' },
  template: `
    <mat-card appearance="outlined">
      <mat-card-content><ng-content /></mat-card-content>
    </mat-card>
  `,
  styles: `
    :host {
      display: block;
      margin: 8px 0 20px;
    }

    :host(.error) mat-card {
      --mat-card-outlined-outline-color: var(--mat-sys-error);
      --mat-card-outlined-container-color: var(--mat-sys-error-container);
      color: var(--mat-sys-on-error-container);
    }

    :host(.warn) mat-card {
      --mat-card-outlined-outline-color: var(--mat-sys-tertiary);
      --mat-card-outlined-container-color: var(--mat-sys-tertiary-container);
      color: var(--mat-sys-on-tertiary-container);
    }

    :host(.info) mat-card {
      --mat-card-outlined-container-color: var(--mat-sys-secondary-container);
      color: var(--mat-sys-on-secondary-container);
    }

    mat-card-content {
      padding: 12px 16px;
      font: var(--mat-sys-body-medium);
    }
  `
})
export class Alert {
  readonly kind = input<'error' | 'warn' | 'info'>('info');
}
