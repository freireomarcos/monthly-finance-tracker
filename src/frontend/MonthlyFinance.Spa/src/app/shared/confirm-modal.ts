import { Alert } from '../shared/alert';
import { MatButtonModule } from '@angular/material/button';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Modal } from './modal';

@Component({
  selector: 'app-confirm-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Alert, MatButtonModule, Modal],
  template: `
    <app-modal [heading]="heading()" (closed)="cancelled.emit()">
      <app-alert kind="warn">{{ message() }}</app-alert>
      <ng-container modal-footer>
        <button matButton="outlined" type="button" (click)="cancelled.emit()">{{ cancelText() }}</button>
        <button matButton="filled" type="button" (click)="confirmed.emit()">{{ confirmText() }}</button>
      </ng-container>
    </app-modal>
  `
})
export class ConfirmModal {
  readonly heading = input('Confirmar ação');
  readonly message = input('');
  readonly confirmText = input('Confirmar');
  readonly cancelText = input('Cancelar');
  readonly confirmed = output<void>();
  readonly cancelled = output<void>();
}
