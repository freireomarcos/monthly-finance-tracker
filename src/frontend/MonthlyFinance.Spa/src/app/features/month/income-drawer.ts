import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '../../core/api-error';
import { MonthsApi } from '../../core/months.api';
import { amountText, parseAmount } from '../../core/money-rules';
import { Income } from '../../core/models';
import { Alert } from '../../shared/alert';
import { MoneyMask } from '../../shared/money-mask';
import { Drawer } from '../../shared/drawer';
import { ToastService } from '../../shared/toast';
import { ButtonModule } from 'primeng/button';
import { Field } from '../../shared/field';
import { InputText } from 'primeng/inputtext';

@Component({
  selector: 'app-income-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [InputText, Field, ButtonModule, Alert, Drawer, MoneyMask],
  styles: `
    .footer-spacer {
      flex: 1;
    }
  `,
  template: `
    <app-drawer [heading]="income() ? 'Editar receita' : 'Nova receita'" [narrow]="true" (closed)="closed.emit()">
      @if (error(); as message) {
        <app-alert kind="error">{{ message }}</app-alert>
      }
      <app-field label="Descrição *"><input pInputText type="text" maxlength="200" [value]="description()" (input)="description.set($any($event.target).value)" /></app-field>
      <app-field label="Valor (R$) *"><input pInputText type="text" inputmode="decimal" appMoney [value]="amount()" (input)="amount.set($any($event.target).value)" /></app-field>
      <ng-container drawer-footer>
        @if (income()) {
          <button pButton variant="text" severity="secondary" class="btn-danger" type="button" [disabled]="busy()" (click)="remove()">Excluir</button>
          <span class="footer-spacer"></span>
        }
        <button pButton variant="outlined" severity="secondary" type="button" (click)="closed.emit()">Cancelar</button>
        <button pButton type="button" [disabled]="busy() || !valid()" (click)="save()">Salvar</button>
      </ng-container>
    </app-drawer>
  `
})
export class IncomeDrawer implements OnInit {
  private readonly api = inject(MonthsApi);
  private readonly toast = inject(ToastService);

  readonly competence = input.required<string>();
  readonly income = input<Income | null>(null);
  readonly saved = output<void>();
  readonly closed = output<void>();

  protected readonly description = signal('');
  protected readonly amount = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly valid = computed(() => this.description().trim().length > 0 && parseAmount(this.amount()) > 0);

  ngOnInit(): void {
    this.description.set(this.income()?.description ?? '');
    this.amount.set(amountText(this.income()?.amount ?? 0));
  }

  protected async remove(): Promise<void> {
    const income = this.income();
    if (!income) {
      return;
    }

    this.busy.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(this.api.removeIncome(income.id));
      this.toast.show('Receita excluída.');
      this.saved.emit();
    } catch (failure) {
      this.error.set(apiErrorMessage(failure));
    } finally {
      this.busy.set(false);
    }
  }

  protected async save(): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    const description = this.description().trim();
    const amount = parseAmount(this.amount());

    try {
      const income = this.income();
      if (income) {
        await firstValueFrom(this.api.updateIncome(income.id, description, amount));
      } else {
        await firstValueFrom(this.api.addIncome(this.competence(), description, amount));
      }
      this.toast.show('Receita salva.');
      this.saved.emit();
    } catch (failure) {
      this.error.set(apiErrorMessage(failure));
    } finally {
      this.busy.set(false);
    }
  }
}
