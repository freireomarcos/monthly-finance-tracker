import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { DatePicker } from 'primeng/datepicker';
import { InputText } from 'primeng/inputtext';
import { apiErrorMessage } from '../../core/api-error';
import { fromIsoDate, toIsoDate, today } from '../../core/competence-rules';
import { InvestmentsApi } from '../../core/investments.api';
import { parseAmount } from '../../core/money-rules';
import { Alert } from '../../shared/alert';
import { Drawer } from '../../shared/drawer';
import { Field } from '../../shared/field';
import { MoneyMask } from '../../shared/money-mask';
import { ToastService } from '../../shared/toast';

@Component({
  selector: 'app-opening-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, ButtonModule, DatePicker, InputText, Alert, Drawer, Field, MoneyMask],
  template: `
    <app-drawer heading="Lançar saldo inicial" [narrow]="true" (closed)="closed.emit()">
      @if (error(); as message) {
        <app-alert kind="error">{{ message }}</app-alert>
      }
      <p class="drawer-ajuda">Quanto você já tinha investido antes de usar o app, sem ligar a nenhuma conta. Entra no total investido, nos gráficos e no PDF, mas não muda o previsto nem o saldo de nenhum mês.</p>
      <app-field label="Nome *"><input pInputText type="text" maxlength="100" placeholder="Ex.: Poupança" [value]="name()" (input)="name.set($any($event.target).value)" /></app-field>
      <div class="row2">
        <app-field label="Instituição"><input pInputText type="text" maxlength="100" placeholder="Ex.: Caixa" [value]="institution()" (input)="institution.set($any($event.target).value)" /></app-field>
        <app-field label="Taxa"><input pInputText type="text" maxlength="50" placeholder="Ex.: 102% do CDI" [value]="rate()" (input)="rate.set($any($event.target).value)" /></app-field>
      </div>
      <div class="row2">
        <app-field label="Valor (R$) *"><input pInputText type="text" inputmode="decimal" appMoney [value]="amount()" (input)="amount.set($any($event.target).value)" /></app-field>
        <app-field label="Data do saldo *"><p-datepicker [ngModel]="dateValue()" (ngModelChange)="date.set($event ? toIso($event) : '')" dateFormat="dd/mm/yy" [showIcon]="true" placeholder="dd/mm/aaaa" appendTo="body" /></app-field>
      </div>
      <app-field label="Observação"><input pInputText type="text" maxlength="500" [value]="notes()" (input)="notes.set($any($event.target).value)" /></app-field>
      <ng-container drawer-footer>
        <button pButton variant="outlined" severity="secondary" type="button" (click)="closed.emit()">Cancelar</button>
        <button pButton type="button" [disabled]="busy() || !valid()" (click)="save()">Lançar saldo</button>
      </ng-container>
    </app-drawer>
  `
})
export class OpeningDrawer {
  private readonly api = inject(InvestmentsApi);
  private readonly toast = inject(ToastService);

  readonly saved = output<void>();
  readonly closed = output<void>();

  protected readonly name = signal('');
  protected readonly institution = signal('');
  protected readonly rate = signal('');
  protected readonly amount = signal('');
  protected readonly date = signal(today());
  protected readonly dateValue = computed(() => fromIsoDate(this.date()));
  protected readonly notes = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly valid = computed(() => this.name().trim().length > 0 && parseAmount(this.amount()) > 0 && this.date().length > 0);

  protected toIso(date: Date): string {
    return toIsoDate(date);
  }

  protected async save(): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(
        this.api.addOpening({
          name: this.name().trim(),
          institution: this.institution().trim() || null,
          rateText: this.rate().trim() || null,
          amount: parseAmount(this.amount()),
          date: this.date(),
          notes: this.notes().trim() || null
        })
      );
      this.toast.show('Saldo inicial lançado.');
      this.saved.emit();
    } catch (failure) {
      this.error.set(apiErrorMessage(failure));
    } finally {
      this.busy.set(false);
    }
  }
}
