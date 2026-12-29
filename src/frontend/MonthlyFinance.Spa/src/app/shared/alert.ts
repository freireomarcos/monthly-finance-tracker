import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Message } from 'primeng/message';

@Component({
  selector: 'app-alert',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Message],
  host: { '[class]': 'kind()', role: 'alert' },
  template: `<p-message [severity]="severity()" variant="outlined" size="small"><ng-content /></p-message>`,
  styles: `
    :host {
      display: block;
      margin: 8px 0 20px;
    }
  `
})
export class Alert {
  readonly kind = input<'error' | 'warn' | 'info'>('info');

  protected readonly severity = computed(() => (this.kind() === 'error' ? 'error' : this.kind() === 'warn' ? 'warn' : 'info'));
}
