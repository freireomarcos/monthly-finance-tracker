import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Card } from 'primeng/card';

@Component({
  selector: 'app-empty-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Card],
  template: `
    <p-card>
      <div class="empty">
        <p><ng-content /></p>
        <ng-content select="[empty-action]" />
      </div>
    </p-card>
  `,
  styles: `
    .empty {
      display: grid;
      justify-items: center;
      gap: 8px;
      padding: 24px 0;
      color: var(--app-on-surface-variant);
    }

    p {
      margin: 0;
    }
  `
})
export class EmptyState {}
