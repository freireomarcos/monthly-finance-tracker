import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { Icon } from './icon';

@Component({
  selector: 'app-section-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatCardModule, Icon],
  template: `
    <mat-card appearance="outlined">
      @if (collapsible()) {
        <button type="button" class="toggle" [attr.aria-expanded]="expanded()" (click)="expanded.set(!expanded())">
          <span class="toggle-text">
            <span class="toggle-title">{{ heading() }}</span>
            @if (!expanded() && hint()) {
              <span class="hint">{{ hint() }}</span>
            }
          </span>
          <app-icon [name]="expanded() ? 'chevron-up' : 'chevron-down'" [size]="18" />
        </button>
      } @else {
        <mat-card-header>
          <mat-card-title>
            {{ heading() }}
            @if (count() !== null) {
              <span class="count">{{ count() }}</span>
            }
          </mat-card-title>
          <span class="spacer"></span>
          <ng-content select="[card-actions]" />
        </mat-card-header>
      }
      @if (!collapsible() || expanded()) {
        <mat-card-content><ng-content /></mat-card-content>
      }
    </mat-card>
  `,
  styles: `
    :host {
      display: block;
    }

    mat-card {
      --mat-card-title-text-size: 14px;
      --mat-card-title-text-weight: 600;
      --mat-card-title-text-line-height: 20px;
    }

    mat-card-header {
      align-items: center;
      padding: 10px 16px 0;
      min-height: 32px;
      --mat-icon-button-state-layer-size: 32px;
    }

    mat-card-content {
      padding: 6px 16px 12px;
    }

    .toggle {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      width: 100%;
      padding: 12px 16px;
      border: 0;
      background: none;
      color: inherit;
      font: inherit;
      text-align: left;
      cursor: pointer;
    }

    .toggle:hover {
      background: var(--mat-sys-surface-container-low);
    }

    .toggle-text {
      display: grid;
      gap: 2px;
    }

    .toggle-title {
      font-size: 14px;
      font-weight: 600;
      line-height: 20px;
    }

    .hint {
      font-size: 12px;
      color: var(--mat-sys-on-surface-variant);
    }

    .spacer {
      flex: 1;
    }

    .count {
      margin-left: 8px;
      padding: 1px 8px;
      border-radius: 10px;
      background: var(--mat-sys-surface-container-high);
      color: var(--mat-sys-on-surface-variant);
      font-size: 11px;
      font-weight: 500;
    }
  `
})
export class SectionCard {
  readonly heading = input.required<string>();
  readonly count = input<number | null>(null);
  readonly collapsible = input(false);
  readonly hint = input('');
  readonly expanded = model(true);
}
