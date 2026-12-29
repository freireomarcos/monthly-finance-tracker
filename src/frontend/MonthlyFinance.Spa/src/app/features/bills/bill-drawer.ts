import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '../../core/api-error';
import { amountText, parseAmount } from '../../core/money-rules';
import { BillCategory, UserBill } from '../../core/models';
import { UserBillsApi } from '../../core/user-bills.api';
import { Alert } from '../../shared/alert';
import { MoneyMask } from '../../shared/money-mask';
import { Drawer } from '../../shared/drawer';
import { Select, SelectOption } from '../../shared/select';
import { ToastService } from '../../shared/toast';
import { ButtonModule } from 'primeng/button';
import { Field } from '../../shared/field';
import { InputText } from 'primeng/inputtext';
import { ToggleSwitch } from 'primeng/toggleswitch';
import { FormsModule } from '@angular/forms';
import { Checkbox } from 'primeng/checkbox';
import { DatePicker } from 'primeng/datepicker';

@Component({
  selector: 'app-bill-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Checkbox, FormsModule, ToggleSwitch, InputText, Field, ButtonModule, DatePicker, Alert, Drawer, Select, MoneyMask],
  styles: `
    .pair {
      display: grid;
      grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
      gap: 0 12px;
      align-items: start;
    }
  `,
  template: `
    <app-drawer [heading]="bill() ? 'Editar conta' : 'Nova conta'" [compact]="true" (closed)="closed.emit()">
      @if (error(); as message) {
        <app-alert kind="error">{{ message }}</app-alert>
      }
      <p class="drawer-ajuda">A conta fica no seu cadastro e entra em cada mês novo. O valor padrão só vale para contas novas.</p>
      <div class="pair">
        <app-field label="Nome da conta *"><input pInputText type="text" maxlength="100" [value]="name()" (input)="name.set($any($event.target).value)" /></app-field>
        <app-field label="Vencimento (dia do mês)"><p-datepicker [ngModel]="dueDate()" (ngModelChange)="setDueDate($event)" dateFormat="dd" [showIcon]="true" [showClear]="true" [readonlyInput]="true" placeholder="Opcional" appendTo="body" /></app-field>
      </div>
      <div class="pair">
        <app-select label="Categoria *" [options]="categoryOptions()" [value]="categoryId()" (valueChange)="categoryId.set($event)" />
        <app-field label="Valor padrão (R$)"><input pInputText type="text" inputmode="decimal" appMoney placeholder="0,00" [value]="amount()" (input)="amount.set($any($event.target).value)" /></app-field>
      </div>
      @if (isInvestment()) {
        <div class="pair">
          <app-field label="Instituição"><input pInputText type="text" maxlength="100" placeholder="Ex.: Pic Pay, C6" [value]="institution()" (input)="institution.set($any($event.target).value)" /></app-field>
          <app-field label="Taxa (texto livre)"><input pInputText type="text" maxlength="50" placeholder="Ex.: 110% do CDI" [value]="rateText()" (input)="rateText.set($any($event.target).value)" /></app-field>
        </div>
        <p class="drawer-ajuda">Conta de investimento: pagar é o aporte do mês. Não entra no comprometimento da renda.</p>
      }
      <app-field label="Observação"><input pInputText type="text" maxlength="500" [value]="notes()" (input)="notes.set($any($event.target).value)" /></app-field>
      @if (!bill() && canJoinMonth()) {
        <label class="check-line"><p-checkbox [ngModel]="includeInMonth()" (ngModelChange)="includeInMonth.set($event)" [binary]="true" /><span>Incluir também no mês atual</span></label>
      }
      @if (bill()) {
        <label class="switch-line"><p-toggleswitch  [ngModel]="active()" (ngModelChange)="active.set($event)" /><span>Conta ativa</span></label>
      }
      <ng-container drawer-footer>
        <button pButton variant="outlined" severity="secondary" type="button" (click)="closed.emit()">Cancelar</button>
        <button pButton type="button" [disabled]="busy() || !valid()" (click)="save()">Salvar</button>
      </ng-container>
    </app-drawer>
  `
})
export class BillDrawer implements OnInit {
  private readonly api = inject(UserBillsApi);
  private readonly toast = inject(ToastService);

  readonly bill = input<UserBill | null>(null);
  readonly categories = input.required<BillCategory[]>();
  readonly canJoinMonth = input(false);
  readonly saved = output<void>();
  readonly closed = output<void>();

  protected readonly name = signal('');
  protected readonly categoryId = signal<number | null>(null);
  protected readonly amount = signal('');
  protected readonly notes = signal('');
  protected readonly dueDay = signal<number | null>(null);
  protected readonly dueDate = computed(() => {
    const day = this.dueDay();
    const now = new Date();
    return day === null ? null : new Date(now.getFullYear(), now.getMonth(), day);
  });
  protected readonly institution = signal('');
  protected readonly rateText = signal('');
  protected readonly isInvestment = computed(() => this.categories().find((category) => category.id === this.categoryId())?.isInvestment ?? false);
  protected readonly includeInMonth = signal(false);
  protected readonly active = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly categoryOptions = computed<SelectOption<number>[]>(() => this.categories()
      .filter((category) => category.isActive || category.id === this.bill()?.billCategoryId)
      .map((category) => ({ value: category.id, label: category.name })));
  protected readonly valid = computed(() => this.name().trim().length > 0 && this.categoryId() !== null && parseAmount(this.amount()) >= 0);

  ngOnInit(): void {
    const bill = this.bill();
    this.name.set(bill?.name ?? '');
    this.categoryId.set(bill?.billCategoryId ?? null);
    this.amount.set(amountText(bill?.defaultAmount ?? 0));
    this.notes.set(bill?.notes ?? '');
    this.dueDay.set(bill?.dueDay ?? null);
    this.institution.set(bill?.institution ?? '');
    this.rateText.set(bill?.rateText ?? '');
    this.active.set(bill?.isActive ?? true);
  }

  protected setDueDate(date: Date | null): void {
    this.dueDay.set(date ? date.getDate() : null);
  }

  protected async save(): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    const request = {
      name: this.name().trim(),
      billCategoryId: this.categoryId() ?? 0,
      defaultAmount: parseAmount(this.amount()),
      includeInCurrentMonth: this.includeInMonth(),
      notes: this.notes().trim() || null,
      dueDay: this.dueDay(),
      institution: this.isInvestment() ? this.institution().trim() || null : null,
      rateText: this.isInvestment() ? this.rateText().trim() || null : null
    };

    try {
      const bill = this.bill();
      if (bill) {
        await firstValueFrom(this.api.update(bill.id, request));
        if (this.active() !== bill.isActive) {
          await firstValueFrom(this.api.setActive(bill.id, this.active()));
        }
      } else {
        await firstValueFrom(this.api.create(request));
      }

      this.toast.show('Conta salva.');
      this.saved.emit();
    } catch (failure) {
      this.error.set(apiErrorMessage(failure));
    } finally {
      this.busy.set(false);
    }
  }
}
