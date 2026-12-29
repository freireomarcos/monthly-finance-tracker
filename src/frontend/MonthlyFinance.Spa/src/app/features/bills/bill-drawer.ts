import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatIconModule } from '@angular/material/icon';
import { MAT_DATE_FORMATS } from '@angular/material/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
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

const DAY_ONLY_FORMATS = {
  parse: { dateInput: null },
  display: {
    dateInput: { day: '2-digit' },
    monthYearLabel: { year: 'numeric', month: 'short' },
    dateA11yLabel: { year: 'numeric', month: 'long', day: 'numeric' },
    monthYearA11yLabel: { year: 'numeric', month: 'long' }
  }
};

@Component({
  selector: 'app-bill-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatCheckboxModule, MatDatepickerModule, MatIconModule, MatFormFieldModule, MatInputModule, MatSlideToggleModule, Alert, Drawer, Select, MoneyMask],
  providers: [{ provide: MAT_DATE_FORMATS, useValue: DAY_ONLY_FORMATS }],
  styles: `
    .pair {
      display: grid;
      grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
      gap: 0 12px;
      align-items: start;
    }

    .pair ::ng-deep .mat-mdc-form-field-infix {
      width: auto;
      min-width: 0;
    }

    .suffixes {
      display: inline-flex;
      align-items: center;
      white-space: nowrap;
    }

    .clear {
      --mat-icon-button-state-layer-size: 28px;
      --mat-icon-button-icon-size: 16px;
      width: 28px;
      height: 28px;
      padding: 0;
    }
  `,
  template: `
    <app-drawer [heading]="bill() ? 'Editar conta' : 'Nova conta'" [compact]="true" (closed)="closed.emit()">
      @if (error(); as message) {
        <app-alert kind="error">{{ message }}</app-alert>
      }
      <p class="drawer-ajuda">A conta fica no seu cadastro e entra em cada mês novo. O valor padrão só vale para contas novas.</p>
      <div class="pair">
        <mat-form-field>
          <mat-label>Nome da conta *</mat-label>
          <input matInput type="text" maxlength="100" [value]="name()" (input)="name.set($any($event.target).value)" />
        </mat-form-field>
        <mat-form-field>
          <mat-label>Vencimento</mat-label>
          <input matInput readonly placeholder="Dia do mês" [matDatepicker]="duePicker" [value]="dueDate()" (dateChange)="dueDay.set($event.value ? $event.value.getDate() : null)" (click)="duePicker.open()" />
          <span matIconSuffix class="suffixes">
            @if (dueDay() !== null) {
              <button matIconButton type="button" class="clear" aria-label="Remover vencimento" (click)="dueDay.set(null)"><mat-icon svgIcon="x" /></button>
            }
            <mat-datepicker-toggle [for]="duePicker" />
          </span>
          <mat-datepicker #duePicker [startAt]="monthStart" />
        </mat-form-field>
      </div>
      <div class="pair">
        <app-select label="Categoria *" [options]="categoryOptions()" [value]="categoryId()" (valueChange)="categoryId.set($event)" />
        <mat-form-field>
          <mat-label>Valor padrão (R$)</mat-label>
          <input matInput type="text" inputmode="decimal" appMoney placeholder="0,00" [value]="amount()" (input)="amount.set($any($event.target).value)" />
        </mat-form-field>
      </div>
      <mat-form-field>
        <mat-label>Observação</mat-label>
        <input matInput type="text" maxlength="500" [value]="notes()" (input)="notes.set($any($event.target).value)" />
      </mat-form-field>
      @if (!bill() && canJoinMonth()) {
        <mat-checkbox [checked]="includeInMonth()" (change)="includeInMonth.set($event.checked)">Incluir também no mês atual</mat-checkbox>
      }
      @if (bill()) {
        <mat-slide-toggle hideIcon [checked]="active()" (change)="active.set($event.checked)">Conta ativa</mat-slide-toggle>
      }
      <ng-container drawer-footer>
        <button matButton="outlined" type="button" (click)="closed.emit()">Cancelar</button>
        <button matButton="filled" type="button" [disabled]="busy() || !valid()" (click)="save()">Salvar</button>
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
  protected readonly monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  protected readonly dueDate = computed(() => {
    const day = this.dueDay();
    return day === null ? null : new Date(this.monthStart.getFullYear(), this.monthStart.getMonth(), day);
  });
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
    this.active.set(bill?.isActive ?? true);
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
      dueDay: this.dueDay()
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
