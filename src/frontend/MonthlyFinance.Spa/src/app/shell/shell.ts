import { MatTooltipModule } from '@angular/material/tooltip';
import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatExpansionModule } from '@angular/material/expansion';
import { filter } from 'rxjs';
import { MANAGEMENT_SECTIONS } from '../features/management/management-sections';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSidenavModule } from '@angular/material/sidenav';
import { AuthService } from '../core/auth.service';
import { Roles } from '../core/roles';
import { ThemeService } from '../core/theme.service';
import { LoadingOverlay } from '../shared/loading';

export const SPA_VERSION = '1.0.0';

@Component({
  selector: 'app-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatTooltipModule, MatCardModule, MatIconModule, RouterOutlet, RouterLink, RouterLinkActive, MatButtonModule, MatListModule, MatSidenavModule, MatExpansionModule, LoadingOverlay],
  templateUrl: './shell.html',
  encapsulation: ViewEncapsulation.None,
  styles: `
    .shell {
      height: 100vh;
    }

    .shell mat-sidenav-content {
      box-sizing: border-box;
      padding: var(--page-pad-y) var(--page-pad-x);
      background: var(--mat-sys-background);
    }

    .shell-nav {
      --mat-sidenav-container-width: 288px;
      --mat-sidenav-container-background-color: var(--rail-bg);
      --mat-sidenav-container-divider-color: transparent;
      --mat-sidenav-container-shape: 0;
      --mat-sidenav-container-text-color: #c9d1de;
      --mat-list-list-item-label-text-color: #c9d1de;
      --mat-list-list-item-supporting-text-color: #7c8799;
      --mat-list-list-item-leading-icon-color: #9aa5b8;
      --mat-list-list-item-leading-icon-size: 18px;
      --mat-list-list-item-leading-icon-start-space: 12px;
      --mat-list-list-item-leading-icon-end-space: 12px;
      --mat-list-list-item-leading-avatar-size: 32px;
      --mat-list-list-item-hover-label-text-color: #ffffff;
      --mat-list-list-item-hover-state-layer-color: #ffffff;
      --mat-list-list-item-hover-state-layer-opacity: 0.06;
      --mat-list-list-item-focus-label-text-color: #ffffff;
      --mat-list-list-item-container-shape: 6px;
      --mat-list-active-indicator-color: rgba(255, 255, 255, 0.1);
      --mat-list-active-indicator-shape: 6px;
      --mat-list-list-item-one-line-container-height: 38px;
      --mat-expansion-container-background-color: transparent;
      --mat-expansion-container-text-color: #c9d1de;
      --mat-expansion-header-text-color: #c9d1de;
      --mat-expansion-header-indicator-color: #7c8799;
      --mat-expansion-header-text-size: 13px;
      --mat-expansion-header-text-weight: 500;
      --mat-expansion-header-collapsed-state-height: 38px;
      --mat-expansion-header-expanded-state-height: 38px;
      --mat-expansion-container-shape: 6px;
      --mat-expansion-header-hover-state-layer-color: rgba(255, 255, 255, 0.06);
      --mat-expansion-header-focus-state-layer-color: rgba(255, 255, 255, 0.06);
      --mat-button-text-label-text-color: #7c8799;
      --mat-icon-button-icon-color: #9aa5b8;
      --mat-icon-button-state-layer-color: #ffffff;
      --mat-icon-button-state-layer-size: 32px;
      --mat-icon-button-icon-size: 18px;
      border: 0;
      border-radius: 0;
    }

    .shell-nav .mat-drawer-inner-container {
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      height: 100%;
      overflow-x: hidden;
      padding: 14px 10px;
      gap: 2px;
    }

    .shell-nav .mat-drawer-inner-container > * {
      min-width: 0;
    }

    .shell-nav mat-icon {
      width: 18px;
      height: 18px;
      font-size: 18px;
    }

    .shell-brand {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 2px 8px 16px;
      white-space: nowrap;
      color: #ffffff;
      font-size: 13px;
      font-weight: 600;
      line-height: 1.25;
    }

    .shell-brand-mark {
      display: grid;
      place-items: center;
      width: 32px;
      height: 32px;
      border-radius: 6px;
      background: var(--mat-sys-primary);
      color: #ffffff;
      flex: none;
    }

    .shell-user {
      margin: 0 0 12px;
      --mat-card-filled-container-color: rgba(255, 255, 255, 0.06);
      --mat-card-filled-container-shape: 8px;
      --mat-card-filled-container-elevation: none;
      --mat-card-title-text-color: #ffffff;
      --mat-card-title-text-size: 13px;
      --mat-card-title-text-line-height: 18px;
      --mat-card-title-text-weight: 500;
      --mat-card-subtitle-text-color: #7c8799;
      --mat-card-subtitle-text-size: 10.5px;
      --mat-card-subtitle-text-line-height: 14px;
    }

    .shell-user .mat-mdc-card-header {
      padding: 8px;
      align-items: center;
      overflow: hidden;
    }

    .shell-user .mat-mdc-card-header-text {
      min-width: 0;
    }

    .shell-user .mat-mdc-card-avatar ~ .mat-mdc-card-header-text {
      margin-left: 0;
    }

    .shell-user .mat-mdc-card-avatar {
      margin: 0 10px 0 0;
      flex: none;
    }

    .shell-user .mat-mdc-card-title,
    .shell-user .mat-mdc-card-subtitle {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .shell-user .shell-avatar {
      display: grid;
      place-items: center;
      width: 34px;
      height: 34px;
      border-radius: 50%;
      background: var(--mat-sys-primary);
      color: #ffffff;
      font-size: 13px;
      font-weight: 600;
    }

    .shell-nav .mat-mdc-nav-list {
      padding: 0;
    }

    .shell-nav .mat-mdc-list-item {
      font-size: 13px;
      font-weight: 500;
    }

    .shell-nav .mat-mdc-list-item.mdc-list-item--activated {
      --mat-list-list-item-label-text-color: #ffffff;
      --mat-list-list-item-leading-icon-color: #ffffff;
    }

    .shell-groups {
      display: block;
    }

    .shell-groups .mat-expansion-panel {
      background: transparent;
      box-shadow: none;
      border-radius: 6px;
      margin: 0;
    }

    .shell-groups .mat-expansion-panel-header {
      padding: 0 12px;
      border-radius: 6px;
    }

    .shell-groups mat-panel-title {
      gap: 12px;
      align-items: center;
    }

    .shell-groups .mat-expansion-panel-body {
      margin: 2px 0 4px 21px;
      padding: 0 0 0 8px;
      border-left: 1px solid rgba(255, 255, 255, 0.1);
    }

    .shell-groups .mat-mdc-list-item {
      --mat-list-list-item-one-line-container-height: 34px;
      font-size: 12.5px;
      font-weight: 400;
    }

    .shell-footer {
      margin-top: auto;
      padding-top: 10px;
      display: grid;
      gap: 4px;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
    }

    .shell-actions {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .shell-actions .mat-mdc-icon-button {
      width: 32px;
      height: 32px;
      padding: 7px;
    }

    .shell-logout {
      --mat-button-text-container-height: 32px;
      --mat-button-text-label-text-color: #c9d1de;
      --mat-button-text-horizontal-padding: 10px;
      font-size: 13px;
    }

    .shell-logout mat-icon {
      margin-right: 6px;
    }

    .shell-version {
      padding: 2px 8px;
      font-size: 10.5px;
      color: #7c8799;
    }
  `
})
export class Shell {
  protected readonly auth = inject(AuthService);
  protected readonly theme = inject(ThemeService);

  protected readonly spaVersion = SPA_VERSION;
  protected readonly roles = Roles;
  protected readonly sections = MANAGEMENT_SECTIONS;
  private readonly router = inject(Router);
  protected readonly managementOpen = signal(location.pathname.includes('/management'));
  constructor() {
    this.router.events.pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd)).subscribe((event) => {
      if (event.urlAfterRedirects.startsWith('/management')) {
        this.managementOpen.set(true);
      }
    });
  }

  protected readonly initial = computed(() => (this.auth.user()?.name ?? '?').trim().charAt(0).toUpperCase() || '?');
}
