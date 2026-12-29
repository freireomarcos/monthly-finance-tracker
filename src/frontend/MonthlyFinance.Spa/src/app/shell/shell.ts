import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { Avatar } from 'primeng/avatar';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { MANAGEMENT_SECTIONS } from '../features/management/management-sections';
import { AuthService } from '../core/auth.service';
import { Roles } from '../core/roles';
import { ThemeService } from '../core/theme.service';
import { Icon } from '../shared/icon';
import { LoadingOverlay } from '../shared/loading';

export const SPA_VERSION = '1.0.0';

@Component({
  selector: 'app-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Avatar, ButtonModule, TooltipModule, Icon, RouterOutlet, RouterLink, RouterLinkActive, LoadingOverlay],
  templateUrl: './shell.html',
  encapsulation: ViewEncapsulation.None,
  styles: `
    .shell {
      display: flex;
      height: 100vh;
    }

    .shell-content {
      flex: 1;
      min-width: 0;
      box-sizing: border-box;
      overflow-y: auto;
      padding: var(--page-pad-y) var(--page-pad-x);
      background: var(--app-background);
    }

    .shell-nav {
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      flex: none;
      gap: 2px;
      width: 288px;
      height: 100%;
      overflow-x: hidden;
      overflow-y: auto;
      padding: 14px 10px;
      background: var(--rail-bg);
      color: #c9d1de;
    }

    .shell-nav > * {
      min-width: 0;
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
      background: var(--app-primary);
      color: #ffffff;
      flex: none;
    }

    .shell-user {
      display: flex;
      align-items: center;
      gap: 10px;
      margin: 0 0 12px;
      padding: 8px;
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.06);
      overflow: hidden;
    }

    .shell-user .shell-avatar {
      flex: none;
      width: 34px;
      height: 34px;
      background: var(--app-primary);
      color: #ffffff;
      font-size: 13px;
      font-weight: 600;
    }

    .shell-user-text {
      display: grid;
      min-width: 0;
    }

    .shell-user-text strong {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: #ffffff;
      font-size: 13px;
      font-weight: 500;
      line-height: 18px;
    }

    .shell-user-text span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: #7c8799;
      font-size: 10.5px;
      line-height: 14px;
    }

    .shell-links,
    .shell-sub {
      display: grid;
      gap: 2px;
    }

    .shell-links a,
    .shell-sub a,
    .shell-group-head {
      display: flex;
      align-items: center;
      gap: 12px;
      box-sizing: border-box;
      width: 100%;
      min-height: 38px;
      padding: 0 12px;
      border: 0;
      border-radius: 6px;
      background: none;
      color: #c9d1de;
      font: inherit;
      font-size: 13px;
      font-weight: 500;
      text-align: left;
      text-decoration: none;
      cursor: pointer;
    }

    .shell-links a app-icon,
    .shell-group-head app-icon:first-child {
      color: #9aa5b8;
    }

    .shell-group-head span {
      flex: 1;
    }

    .shell-links a:hover,
    .shell-sub a:hover,
    .shell-group-head:hover {
      background: rgba(255, 255, 255, 0.06);
      color: #ffffff;
    }

    .shell-links a.active,
    .shell-sub a.active {
      background: rgba(255, 255, 255, 0.1);
      color: #ffffff;
    }

    .shell-links a.active app-icon {
      color: #ffffff;
    }

    .shell-sub {
      margin: 2px 0 4px 21px;
      padding-left: 8px;
      border-left: 1px solid rgba(255, 255, 255, 0.1);
    }

    .shell-sub a {
      min-height: 34px;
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

    .shell-logout,
    .shell-theme {
      --p-button-text-secondary-color: #c9d1de;
      --p-button-text-secondary-hover-background: rgba(255, 255, 255, 0.08);
      --p-button-text-secondary-active-background: rgba(255, 255, 255, 0.12);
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
