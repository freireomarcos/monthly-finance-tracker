import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { Card } from 'primeng/card';
import { Icon } from './icon';

@Component({
  selector: 'app-section-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Card, Icon],
  template: `
    <p-card>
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
        <div class="head">
          <span class="title">
            {{ heading() }}
            @if (count() !== null) {
              <span class="count">{{ count() }}</span>
            }
          </span>
          <span class="spacer"></span>
          <ng-content select="[card-actions]" />
        </div>
      }
      @if (!collapsible() || expanded()) {
        <div class="body"><ng-content /></div>
      }
    </p-card>
  `,
  styles: `
    :host {
      display: block;
    }

    .head {
      display: flex;
      align-items: center;
      padding: 0 0 4px;
      min-height: 32px;
    }

    .title {
      font-size: 14px;
      font-weight: 600;
      line-height: 20px;
    }

    .body {
      padding: 6px 0 0;
    }

    .toggle {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      width: 100%;
      padding: 0;
      border: 0;
      background: none;
      color: inherit;
      font: inherit;
      text-align: left;
      cursor: pointer;
    }

    .toggle:hover {
      background: var(--app-surface-container-low);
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
      color: var(--app-on-surface-variant);
    }

    .spacer {
      flex: 1;
    }

    .count {
      margin-left: 8px;
      padding: 1px 8px;
      border-radius: 10px;
      background: var(--app-surface-container-high);
      color: var(--app-on-surface-variant);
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
