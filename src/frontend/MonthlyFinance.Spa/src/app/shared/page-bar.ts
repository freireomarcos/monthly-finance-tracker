import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { Icon } from './icon';

@Component({
  selector: 'app-page-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonModule, TooltipModule, RouterLink, Icon],
  template: `
    <div class="bar">
      @if (backLink()) {
        <a pButton variant="text" severity="secondary" size="small" class="btn-sm" [routerLink]="backLink()"><app-icon name="arrow-left" />{{ backLabel() }}</a>
      }
      <h1 [pTooltip]="heading()">{{ heading() }}</h1>
      <ng-content select="[bar-badge]" />
      @if (subtitle()) {
        <span class="subtitle">{{ subtitle() }}</span>
      }
      <span class="spacer"></span>
      <ng-content />
    </div>
  `,
  styles: `
    :host {
      display: block;
      position: sticky;
      top: calc(var(--page-pad-y) * -1);
      z-index: 2;
      margin: calc(var(--page-pad-y) * -1) calc(var(--page-pad-x) * -1) var(--page-pad-y);
    }

    .bar {
      display: flex;
      align-items: center;
      box-sizing: border-box;
      height: 56px;
      padding: 0 var(--page-pad-x);
      gap: 12px;
      background: var(--app-surface);
      border-bottom: 1px solid var(--app-outline-variant);
    }

    h1 {
      margin: 0;
      font: var(--app-title-large);
      font-weight: 500;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      min-width: 0;
    }

    .subtitle {
      color: var(--app-on-surface-variant);
      font: var(--app-body-medium);
      white-space: nowrap;
    }

    .spacer {
      flex: 1;
    }
  `
})
export class PageBar {
  readonly heading = input.required<string>();
  readonly subtitle = input('');
  readonly backLink = input('');
  readonly backLabel = input('');
}
