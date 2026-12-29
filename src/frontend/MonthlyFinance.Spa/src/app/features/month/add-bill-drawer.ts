import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '../../core/api-error';
import { MonthsApi } from '../../core/months.api';
import { amountText, parseAmount } from '../../core/money-rules';
import { BillCategory, UserBill } from '../../core/models';
import { Alert } from '../../shared/alert';
import { MoneyMask } from '../../shared/money-mask';
import { Drawer } from '../../shared/drawer';
import { Select, SelectOption } from '../../shared/select';
import { ToastService } from '../../shared/toast';
import { ButtonModule } from 'primeng/button';
import { Field } from '../../shared/field';
import { InputText } from 'primeng/inputtext';

@Component({
  selector: 'app-add-bill-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [InputText, Field, ButtonModule, Alert, Drawer, Select, MoneyMask],
  styles: `
    .mode {
      display: flex;
      gap: 8px;
      margin-bottom: 12px;
    }

    .pair {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
  `,
  template: `
    <app-drawer heading="Adicionar conta ao mês" [narrow]="true" (closed)="closed.emit()">
      @if (error(); as message) {
        <app-alert kind="error">{{ message }}</app-alert>
      }
      <div class="mode">
        <button pButton type="button" size="small" [variant]="oneOff() ? 'outlined' : undefined" (click)="oneOff.set(false)">Conta cadastrada</button>
        <button pButton type="button" size="small" [variant]="oneOff() ? undefined : 'outlined'" (click)="oneOff.set(true)">Avulsa (só este mês)</button>
      </div>
      @if (oneOff()) {
        <p class="drawer-ajuda">Vale só para este mês: não entra em Contas recorrentes e não é copiada para o próximo mês.</p>
        <app-field label="Nome *"><input pInputText type="text" maxlength="100" [value]="name()" (input)="name.set($any($event.target).value)" /></app-field>
        <app-select label="Categoria *" [options]="categoryOptions()" [value]="categoryId()" (valueChange)="categoryId.set($event)" />
        <div class="pair">
          <app-field label="Valor previsto (R$) *"><input pInputText type="text" inputmode="decimal" appMoney [value]="planned()" (input)="planned.set($any($event.target).value)" /></app-field>
          <app-field label="Dia do vencimento"><input pInputText type="number" min="1" max="31" [value]="dueDay()" (input)="dueDay.set($any($event.target).value)" /></app-field>
        </div>
        <app-field label="Observação"><input pInputText type="text" maxlength="500" [value]="notes()" (input)="notes.set($any($event.target).value)" /></app-field>
      } @else if (available().length === 0) {
        <app-alert kind="info">Todas as contas ativas já estão neste mês. Cadastre outra em Contas recorrentes ou use "Avulsa".</app-alert>
      } @else {
        <app-select label="Conta *" [options]="options()" [value]="billId()" (valueChange)="pick($event)" />
        <app-field label="Valor previsto (R$) *"><input pInputText type="text" inputmode="decimal" appMoney [value]="planned()" (input)="planned.set($any($event.target).value)" /></app-field>
      }
      <ng-container drawer-footer>
        <button pButton variant="outlined" severity="secondary" type="button" (click)="closed.emit()">Cancelar</button>
        <button pButton type="button" [disabled]="busy() || !valid()" (click)="save()">Adicionar</button>
      </ng-container>
    </app-drawer>
  `
})
export class AddBillDrawer {
  private readonly api = inject(MonthsApi);
  private readonly toast = inject(ToastService);

  readonly competence = input.required<string>();
  readonly available = input.required<UserBill[]>();
  readonly categories = input.required<BillCategory[]>();
  readonly saved = output<void>();
  readonly closed = output<void>();

  protected readonly oneOff = signal(false);
  protected readonly name = signal('');
  protected readonly categoryId = signal<number | null>(null);
  protected readonly dueDay = signal('');
  protected readonly notes = signal('');
  protected readonly billId = signal<string | null>(null);
  protected readonly planned = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly options = computed<SelectOption<string>[]>(() => this.available().map((bill) => ({ value: bill.id, label: bill.name })));
  protected readonly categoryOptions = computed<SelectOption<number>[]>(() => this.categories()
      .filter((category) => category.isActive && !category.isInvestment)
      .map((category) => ({ value: category.id, label: category.name })));
  protected readonly valid = computed(() => {
    if (parseAmount(this.planned()) < 0) {
      return false;
    }

    return this.oneOff() ? this.name().trim().length > 0 && this.categoryId() !== null : this.billId() !== null;
  });

  protected pick(id: string | null): void {
    this.billId.set(id);
    this.planned.set(amountText(this.available().find((bill) => bill.id === id)?.defaultAmount ?? 0));
  }

  protected async save(): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      if (this.oneOff()) {
        const day = Number.parseInt(this.dueDay(), 10);
        await firstValueFrom(this.api.addOneOffBill(this.competence(), {
          name: this.name().trim(),
          billCategoryId: this.categoryId() ?? 0,
          plannedAmount: parseAmount(this.planned()),
          dueDay: Number.isFinite(day) ? day : null,
          notes: this.notes().trim() || null
        }));
      } else {
        await firstValueFrom(this.api.addBill(this.competence(), this.billId() ?? '', parseAmount(this.planned())));
      }

      this.toast.show('Conta adicionada ao mês.');
      this.saved.emit();
    } catch (failure) {
      this.error.set(apiErrorMessage(failure));
    } finally {
      this.busy.set(false);
    }
  }
}
