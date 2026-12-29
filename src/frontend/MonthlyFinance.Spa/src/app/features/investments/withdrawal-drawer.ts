import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { DatePicker } from 'primeng/datepicker';
import { InputText } from 'primeng/inputtext';
import { apiErrorMessage } from '../../core/api-error';
import { fromIsoDate, toIsoDate, today } from '../../core/competence-rules';
import { InvestmentLine, MonthBill } from '../../core/models';
import { MonthsApi } from '../../core/months.api';
import { parseAmount } from '../../core/money-rules';
import { Alert } from '../../shared/alert';
import { Drawer } from '../../shared/drawer';
import { Field } from '../../shared/field';
import { MoneyMask } from '../../shared/money-mask';
import { Select, SelectOption } from '../../shared/select';
import { ToastService } from '../../shared/toast';

@Component({
  selector: 'app-withdrawal-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, ButtonModule, DatePicker, InputText, Alert, Drawer, Field, MoneyMask, Select],
  template: `
    <app-drawer heading="Registrar resgate" [narrow]="true" (closed)="closed.emit()">
      @if (error(); as message) {
        <app-alert kind="error">{{ message }}</app-alert>
      }
      <p class="drawer-ajuda">Retirada de dinheiro de uma aplicação. Reduz o total investido e não muda o saldo do mês.</p>
      <app-select label="Aplicação *" [options]="options()" [value]="userBillId()" (valueChange)="userBillId.set($event)" [hint]="selectedHint()" />
      @if (userBillId() !== null && !monthBill()) {
        <app-alert kind="warn">Esta aplicação não está no mês atual. Adicione a conta ao mês no Controle mensal para registrar o resgate.</app-alert>
      }
      <div class="row2">
        <app-field label="Valor (R$) *"><input pInputText type="text" inputmode="decimal" appMoney [value]="amount()" (input)="amount.set($any($event.target).value)" /></app-field>
        <app-field label="Data *"><p-datepicker [ngModel]="dateValue()" (ngModelChange)="date.set($event ? toIso($event) : '')" dateFormat="dd/mm/yy" [showIcon]="true" placeholder="dd/mm/aaaa" appendTo="body" /></app-field>
      </div>
      <app-field label="Observação"><input pInputText type="text" maxlength="500" [value]="notes()" (input)="notes.set($any($event.target).value)" /></app-field>
      <ng-container drawer-footer>
        <button pButton variant="outlined" severity="secondary" type="button" (click)="closed.emit()">Cancelar</button>
        <button pButton type="button" [disabled]="busy() || !valid()" (click)="save()">Registrar resgate</button>
      </ng-container>
    </app-drawer>
  `
})
export class WithdrawalDrawer {
  private readonly api = inject(MonthsApi);
  private readonly toast = inject(ToastService);

  readonly lines = input.required<InvestmentLine[]>();
  readonly monthBills = input.required<MonthBill[]>();
  readonly saved = output<void>();
  readonly closed = output<void>();

  protected readonly userBillId = signal<string | null>(null);
  protected readonly amount = signal('');
  protected readonly date = signal(today());
  protected readonly dateValue = computed(() => fromIsoDate(this.date()));
  protected readonly notes = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly options = computed<SelectOption<string>[]>(() =>
    this.lines()
      .filter((line) => line.total > 0)
      .map((line) => ({ value: line.userBillId, label: line.name, meta: line.institution ?? undefined }))
  );
  protected readonly line = computed(() => this.lines().find((line) => line.userBillId === this.userBillId()) ?? null);
  protected readonly monthBill = computed(() => this.monthBills().find((bill) => bill.userBillId === this.userBillId()) ?? null);
  protected readonly selectedHint = computed(() => {
    const line = this.line();
    return line ? `Total investido: ${line.total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}` : '';
  });
  protected readonly valid = computed(() => this.monthBill() !== null && parseAmount(this.amount()) > 0 && this.date().length > 0);

  protected toIso(date: Date): string {
    return toIsoDate(date);
  }

  protected async save(): Promise<void> {
    const bill = this.monthBill();
    if (!bill) {
      return;
    }

    this.busy.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(this.api.registerWithdrawal(bill.id, { amount: parseAmount(this.amount()), date: this.date(), notes: this.notes().trim() || null }));
      this.toast.show('Resgate registrado.');
      this.saved.emit();
    } catch (failure) {
      this.error.set(apiErrorMessage(failure));
    } finally {
      this.busy.set(false);
    }
  }
}
