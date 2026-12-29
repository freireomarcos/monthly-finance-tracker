import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, input, output } from '@angular/core';
import { Dialog } from 'primeng/dialog';

@Component({
  selector: 'app-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [Dialog],
  template: `
    <p-dialog [visible]="true" [modal]="true" [header]="heading()" [closable]="false" [closeOnEscape]="true" [draggable]="false" [style]="panelStyle()" styleClass="app-modal" (onHide)="closed.emit()">
      <ng-content />
      <ng-template #footer>
        <div class="app-modal-footer"><ng-content select="[modal-footer]" /></div>
      </ng-template>
    </p-dialog>
  `,
  styles: `
    .app-modal .app-modal-footer {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
    }
  `
})
export class Modal {
  readonly heading = input.required<string>();
  readonly maxWidth = input<string | null>(null);
  readonly closed = output<void>();

  protected readonly panelStyle = computed(() => ({ width: '100%', maxWidth: this.maxWidth() ?? '560px' }));
}
