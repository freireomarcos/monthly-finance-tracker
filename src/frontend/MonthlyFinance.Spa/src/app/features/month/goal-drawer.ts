import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { apiErrorMessage } from '../../core/api-error';
import { amountText, parseAmount } from '../../core/money-rules';
import { UsersApi } from '../../core/users.api';
import { Alert } from '../../shared/alert';
import { Drawer } from '../../shared/drawer';
import { Field } from '../../shared/field';
import { MoneyMask } from '../../shared/money-mask';
import { ToastService } from '../../shared/toast';

@Component({
  selector: 'app-goal-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [InputText, Field, ButtonModule, Alert, Drawer, MoneyMask],
  template: `
    <app-drawer heading="Meta de aporte" [narrow]="true" (closed)="closed.emit()">
      @if (error(); as message) {
        <app-alert kind="error">{{ message }}</app-alert>
      }
      <app-field label="Meta mensal (R$) *"><input pInputText type="text" inputmode="decimal" appMoney [value]="amount()" (input)="amount.set($any($event.target).value)" /></app-field>
      <p>A meta vale para todos os meses e só compara com o que foi aportado. Use 0 para não acompanhar meta.</p>
      <ng-container drawer-footer>
        <button pButton variant="outlined" severity="secondary" type="button" (click)="closed.emit()">Cancelar</button>
        <button pButton type="button" [disabled]="busy() || !valid()" (click)="save()">Salvar</button>
      </ng-container>
    </app-drawer>
  `
})
export class GoalDrawer implements OnInit {
  private readonly api = inject(UsersApi);
  private readonly toast = inject(ToastService);

  readonly goal = input.required<number>();
  readonly saved = output<number>();
  readonly closed = output<void>();

  protected readonly amount = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly valid = computed(() => {
    const value = this.amount().trim() === '' ? 0 : parseAmount(this.amount());
    return Number.isFinite(value) && value >= 0;
  });

  ngOnInit(): void {
    this.amount.set(amountText(this.goal()));
  }

  protected async save(): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      const value = this.amount().trim() === '' ? 0 : parseAmount(this.amount());
      const result = await firstValueFrom(this.api.setInvestmentGoal(value));
      this.toast.show('Meta salva.');
      this.saved.emit(result.monthlyGoal);
    } catch (failure) {
      this.error.set(apiErrorMessage(failure));
    } finally {
      this.busy.set(false);
    }
  }
}
