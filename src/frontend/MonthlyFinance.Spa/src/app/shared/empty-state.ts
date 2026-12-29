import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatCardModule } from '@angular/material/card';

@Component({
  selector: 'app-empty-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatCardModule],
  template: `
    <mat-card appearance="outlined">
      <mat-card-content>
        <p><ng-content /></p>
        <ng-content select="[empty-action]" />
      </mat-card-content>
    </mat-card>
  `,
  styles: `
    mat-card-content {
      display: grid;
      justify-items: center;
      gap: 8px;
      padding: 40px 16px;
      color: var(--mat-sys-on-surface-variant);
    }

    p {
      margin: 0;
    }
  `
})
export class EmptyState {}
