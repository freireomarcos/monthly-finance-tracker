import { ChangeDetectionStrategy, Component, HostListener, ViewEncapsulation, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatSidenavModule } from '@angular/material/sidenav';

@Component({
  selector: 'app-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [MatSidenavModule, MatButtonModule],
  template: `
    <mat-sidenav-container class="app-drawer-host">
      <mat-sidenav
        class="app-drawer"
        [class.app-drawer-wide]="wide()"
        [class.app-drawer-narrow]="narrow()"
        [class.app-drawer-compact]="compact()"
        position="end"
        mode="over"
        opened
        autoFocus="dialog"
        [attr.aria-label]="heading()"
        (closedStart)="closed.emit()"
      >
        <header class="app-drawer-header">
          <h2>{{ heading() }}</h2>
          <ng-content select="[drawer-badge]" />
          <button matButton="outlined" type="button" class="btn-sm" (click)="closed.emit()">Fechar</button>
        </header>
        <div class="app-drawer-body" [class]="bodyClass()">
          <ng-content />
        </div>
        <footer class="app-drawer-footer"><ng-content select="[drawer-footer]" /></footer>
      </mat-sidenav>
    </mat-sidenav-container>
  `,
  styles: `
    .app-drawer-host.mat-drawer-container {
      position: fixed;
      inset: 0;
      z-index: 1000;
      background: transparent;
      --mat-sidenav-content-background-color: transparent;
      --mat-sidenav-content-text-color: inherit;
    }

    .app-drawer-host .mat-drawer-content {
      background: transparent;
    }

    .app-drawer.mat-drawer {
      --mat-sidenav-container-width: min(720px, 100vw);
      --mat-sidenav-container-background-color: var(--mat-sys-surface);
      --mat-sidenav-container-shape: 12px;
    }

    .app-drawer.app-drawer-wide {
      --mat-sidenav-container-width: min(1400px, 96vw);
    }

    .app-drawer.app-drawer-compact {
      --mat-sidenav-container-width: min(580px, 100vw);
    }

    .app-drawer.app-drawer-narrow {
      --mat-sidenav-container-width: min(440px, 100vw);
    }

    .app-drawer .mat-drawer-inner-container {
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .app-drawer-header {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 12px 20px;
      border-bottom: 1px solid var(--mat-sys-outline-variant);
    }

    .app-drawer-header h2 {
      flex: 1;
      min-width: 0;
      margin: 0;
      font: var(--mat-sys-title-medium);
      font-weight: 600;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .app-drawer-body {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      padding: 20px;
    }

    .app-drawer-body.drawer-body-flush {
      display: flex;
      flex-direction: column;
      padding: 0;
      overflow: hidden;
    }

    .app-drawer-footer {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 8px;
      padding: 12px 20px;
      border-top: 1px solid var(--mat-sys-outline-variant);
    }

    .app-drawer-footer .drawer-footer-start {
      margin-right: auto;
    }

    .app-drawer fieldset {
      min-width: 0;
      margin: 0;
      padding: 0;
      border: 0;
    }

    .app-drawer .drawer-context {
      margin: 0 0 12px;
      font-size: 12.5px;
      color: var(--mat-sys-on-surface-variant);
    }

    .app-drawer .row2 {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0 12px;
    }

    .app-drawer .drawer-ajuda {
      margin: 0 0 12px;
      font-size: 12.5px;
      line-height: 1.5;
      color: var(--mat-sys-on-surface-variant);
    }

    .app-drawer .drawer-subtitle {
      margin: 0 0 6px;
      font-size: 13px;
      font-weight: 600;
    }

    .app-drawer .drawer-section {
      border: 0;
      border-top: 1px solid var(--mat-sys-outline-variant);
      margin: 20px 0;
    }
  `
})
export class Drawer {
  readonly heading = input.required<string>();
  readonly wide = input(false);
  readonly narrow = input(false);
  readonly compact = input(false);
  readonly bodyClass = input('');
  readonly closed = output<void>();

  @HostListener('document:keydown.escape', ['$event'])
  protected onEscape(event: Event): void {
    const topLayer = document.querySelector('.mat-mdc-select-panel, .mat-mdc-autocomplete-panel, .mat-mdc-menu-panel, .mat-mdc-dialog-container, .mat-datepicker-popup, .mat-timepicker-panel');
    if (!topLayer && !event.defaultPrevented) {
      this.closed.emit();
    }
  }
}
