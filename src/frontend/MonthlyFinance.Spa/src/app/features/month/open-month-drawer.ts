import { MatButtonModule } from '@angular/material/button';
import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '../../core/api-error';
import { competenceLabel, nextCompetence } from '../../core/competence-rules';
import { MonthsApi } from '../../core/months.api';
import { Alert } from '../../shared/alert';
import { Drawer } from '../../shared/drawer';
import { ToastService } from '../../shared/toast';

@Component({
  selector: 'app-open-month-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, Alert, Drawer],
  template: `
    <app-drawer [heading]="'Virar para ' + target()" [narrow]="true" (closed)="closed.emit()">
      @if (error(); as message) {
        <app-alert kind="error">{{ message }}</app-alert>
      }
      <p class="drawer-ajuda">
        Cria {{ target() }} copiando a estrutura de {{ source() }}. {{ source() }} fica como está, somente leitura.
      </p>
      <app-alert kind="info">
        Copia: contas ativas (com o previsto atual) e receitas (como previstas).<br />
        Não copia: pagamentos, observações e contas inativas.
      </app-alert>
      <ng-container drawer-footer>
        <button matButton="outlined" type="button" (click)="closed.emit()">Cancelar</button>
        <button matButton="filled" type="button" [disabled]="busy()" (click)="confirm()">Criar mês</button>
      </ng-container>
    </app-drawer>
  `
})
export class OpenMonthDrawer {
  private readonly api = inject(MonthsApi);
  private readonly toast = inject(ToastService);

  readonly latest = input.required<string>();
  readonly opened = output<string>();
  readonly closed = output<void>();

  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected source(): string {
    return competenceLabel(this.latest());
  }

  protected target(): string {
    return competenceLabel(nextCompetence(this.latest()));
  }

  protected async confirm(): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      const competence = await firstValueFrom(this.api.open());
      this.toast.show('Mês criado.');
      this.opened.emit(competence);
    } catch (failure) {
      this.error.set(apiErrorMessage(failure));
    } finally {
      this.busy.set(false);
    }
  }
}
