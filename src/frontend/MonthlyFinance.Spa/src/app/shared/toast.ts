import { ChangeDetectionStrategy, Component, Injectable, inject } from '@angular/core';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { Toast } from 'primeng/toast';

const DEFAULT_DURATION_MS = 2500;
const ERROR_DURATION_MS = 6000;
const ACTION_DURATION_MS = 10000;

@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly messages = inject(MessageService);

  show(message: string): void {
    this.messages.add({ severity: 'success', summary: message, life: DEFAULT_DURATION_MS });
  }

  showWithAction(message: string, label: string, run: () => void): void {
    this.messages.add({ severity: 'info', summary: message, life: ACTION_DURATION_MS, data: { label, run } });
  }

  showError(message: string): void {
    this.messages.add({ severity: 'error', summary: message, life: ERROR_DURATION_MS });
  }
}

@Component({
  selector: 'app-toast-host',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Toast, ButtonModule],
  template: `
    <p-toast position="bottom-center">
      <ng-template let-message #message>
        <div class="toast-line">
          <span>{{ message.summary }}</span>
          @if (message.data?.label) {
            <button pButton variant="text" size="small" type="button" (click)="act(message.data.run)">{{ message.data.label }}</button>
          }
        </div>
      </ng-template>
    </p-toast>
  `,
  styles: `
    .toast-line {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex: 1;
    }
  `
})
export class ToastHost {
  private readonly messages = inject(MessageService);

  protected act(run: () => void): void {
    run();
    this.messages.clear();
  }
}
