import { ChangeDetectionStrategy, Component, HostListener, ViewEncapsulation, computed, input, output } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { Drawer as PrimeDrawer } from 'primeng/drawer';

const TOP_LAYERS = '.p-select-overlay, .p-autocomplete-overlay, .p-datepicker-panel, .p-menu-overlay, .p-popover, .p-dialog-mask';

@Component({
  selector: 'app-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [PrimeDrawer, ButtonModule],
  template: `
    <p-drawer
      [visible]="true"
      position="right"
      [modal]="true"
      [dismissible]="true"
      [closeOnEscape]="false"
      [showCloseIcon]="false"
      [blockScroll]="true"
      styleClass="app-drawer"
      [style]="panelStyle()"
      (onHide)="closed.emit()"
    >
      <ng-template #header>
        <div class="app-drawer-header">
          <h2>{{ heading() }}</h2>
          <ng-content select="[drawer-badge]" />
          <button pButton variant="outlined" severity="secondary" size="small" type="button" (click)="closed.emit()">Fechar</button>
        </div>
      </ng-template>
      <div class="app-drawer-body" [class]="bodyClass()">
        <ng-content />
      </div>
      <ng-template #footer>
        <div class="app-drawer-footer"><ng-content select="[drawer-footer]" /></div>
      </ng-template>
    </p-drawer>
  `,
  styles: `
    .app-drawer.p-drawer {
      max-width: 100vw;
    }

    .app-drawer .p-drawer-header {
      padding: 0;
      border-bottom: 1px solid var(--app-outline-variant);
    }

    .app-drawer .p-drawer-content {
      display: flex;
      flex-direction: column;
      min-height: 0;
      padding: 0;
      overflow: hidden;
    }

    .app-drawer .p-drawer-footer {
      padding: 0;
      border-top: 1px solid var(--app-outline-variant);
    }

    .app-drawer-header {
      display: flex;
      flex: 1;
      align-items: center;
      gap: 10px;
      padding: 12px 20px;
    }

    .app-drawer-header h2 {
      flex: 1;
      min-width: 0;
      margin: 0;
      font: var(--app-title-medium);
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
    }

    .app-drawer-footer:empty {
      display: none;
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
      color: var(--app-on-surface-variant);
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
      color: var(--app-on-surface-variant);
    }

    .app-drawer .drawer-subtitle {
      margin: 0 0 6px;
      font-size: 13px;
      font-weight: 600;
    }

    .app-drawer .drawer-section {
      border: 0;
      border-top: 1px solid var(--app-outline-variant);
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

  protected readonly panelStyle = computed(() => {
    const width = this.wide() ? 'min(1400px, 96vw)' : this.compact() ? 'min(580px, 100vw)' : this.narrow() ? 'min(440px, 100vw)' : 'min(720px, 100vw)';
    return { width };
  });

  @HostListener('document:keydown.escape', ['$event'])
  protected onEscape(event: Event): void {
    if (!document.querySelector(TOP_LAYERS) && !event.defaultPrevented) {
      this.closed.emit();
    }
  }
}
