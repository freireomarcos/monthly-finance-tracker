import { MatTooltipModule } from '@angular/material/tooltip';
import { MatIconModule } from '@angular/material/icon';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatToolbarModule } from '@angular/material/toolbar';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-page-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatTooltipModule, MatIconModule, MatToolbarModule, MatButtonModule, RouterLink],
  template: `
    <mat-toolbar>
      @if (backLink()) {
        <a matButton="text" class="btn-sm" [routerLink]="backLink()"><mat-icon svgIcon="arrow-left" />{{ backLabel() }}</a>
      }
      <h1 [matTooltip]="heading()">{{ heading() }}</h1>
      <ng-content select="[bar-badge]" />
      @if (subtitle()) {
        <span class="subtitle">{{ subtitle() }}</span>
      }
      <span class="spacer"></span>
      <ng-content />
    </mat-toolbar>
  `,
  styles: `
    :host {
      display: block;
      position: sticky;
      top: calc(var(--page-pad-y) * -1);
      z-index: 2;
      margin: calc(var(--page-pad-y) * -1) calc(var(--page-pad-x) * -1) var(--page-pad-y);
    }

    mat-toolbar {
      height: 56px;
      padding: 0 var(--page-pad-x);
      gap: 12px;
      background: var(--mat-sys-surface);
      border-bottom: 1px solid var(--mat-sys-outline-variant);
    }

    h1 {
      margin: 0;
      font: var(--mat-sys-title-large);
      font-weight: 500;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      min-width: 0;
    }

    .subtitle {
      color: var(--mat-sys-on-surface-variant);
      font: var(--mat-sys-body-medium);
      white-space: nowrap;
    }

    .spacer {
      flex: 1;
    }

    a {
      --mat-button-text-label-text-color: var(--mat-sys-on-surface-variant);
    }
  `
})
export class PageBar {
  readonly heading = input.required<string>();
  readonly subtitle = input('');
  readonly backLink = input('');
  readonly backLabel = input('');
}
