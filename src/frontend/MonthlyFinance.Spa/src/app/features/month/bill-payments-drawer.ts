import { CurrencyPipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatTableModule } from '@angular/material/table';
import { ChangeDetectionStrategy, Component, ElementRef, OnInit, afterNextRender, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '../../core/api-error';
import { formatDay, fromIsoDate, toIsoDate, today } from '../../core/competence-rules';
import { MonthsApi } from '../../core/months.api';
import { formatPercent, sharePercent, variationPercent } from '../../core/comparison-rules';
import { amountText, parseAmount } from '../../core/money-rules';
import { MonthBill, PaymentMethod } from '../../core/models';
import { statusColor, statusLabel } from '../../core/status-rules';
import { Alert } from '../../shared/alert';
import { MoneyMask } from '../../shared/money-mask';
import { ConfirmModal } from '../../shared/confirm-modal';
import { Drawer } from '../../shared/drawer';
import { Select, SelectOption } from '../../shared/select';
import { Tag } from '../../shared/tag';
import { ToastService } from '../../shared/toast';

@Component({
  selector: 'app-bill-payments-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CurrencyPipe, MatButtonModule, MatDatepickerModule, MatFormFieldModule, MatIconModule, MatInputModule, MatTableModule, MatTooltipModule, Alert, ConfirmModal, Drawer, Select, Tag, MoneyMask],
  styles: `
    .summary {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 12px;
      margin: 0 0 16px;
    }

    .summary dt {
      font-size: 12px;
      color: var(--mat-sys-on-surface-variant);
    }

    .summary dd {
      margin: 2px 0 0;
      font-weight: 600;
    }

    .compare {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
      margin: 0 0 16px;
      padding: 10px 12px;
      border-radius: 8px;
      background: var(--mat-sys-surface-container-low);
    }

    .compare dt {
      font-size: 12px;
      color: var(--mat-sys-on-surface-variant);
    }

    .compare dd {
      margin: 2px 0 0;
      font-weight: 600;
    }

    .delta {
      margin-left: 6px;
      font-size: 12.5px;
      color: var(--mat-sys-on-surface-variant);
    }

    .delta.up {
      color: var(--mat-sys-error);
    }

    .delta.down {
      color: light-dark(#15803d, #4ade80);
    }

    .num {
      text-align: right;
    }

    .undo {
      --mat-icon-button-state-layer-size: 28px;
      --mat-icon-button-icon-size: 16px;
      width: 28px;
      height: 28px;
      padding: 0;
    }

    .actions {
      display: flex;
      gap: 8px;
      justify-content: flex-end;
    }

    table {
      width: 100%;
    }
  `,
  template: `
    <app-drawer [heading]="bill().name" [compact]="true" (closed)="closed.emit()">
      @if (error(); as message) {
        <app-alert kind="error">{{ message }}</app-alert>
      }
      @if (!editable()) {
        <app-alert kind="info">Mês anterior: somente leitura.</app-alert>
      }

      <dl class="summary">
        <div><dt>Previsto</dt><dd>{{ bill().plannedAmount | currency: 'BRL' }}</dd></div>
        <div><dt>Pago</dt><dd>{{ bill().paidAmount | currency: 'BRL' }}</dd></div>
        <div><dt>Saldo</dt><dd>{{ bill().balance | currency: 'BRL' }}</dd></div>
        <div><dt>Situação</dt><dd><app-tag [color]="color()" [text]="label()" /></dd></div>
      </dl>

      <dl class="compare" aria-label="Comparativo do previsto">
        <div>
          <dt>Mês anterior</dt>
          <dd>
            @if (bill().previousPlannedAmount === null) {
              Sem registro
            } @else {
              {{ bill().previousPlannedAmount | currency: 'BRL' }}
              @if (variation(); as change) {
                <span class="delta" [class.up]="change > 0" [class.down]="change < 0">{{ percent(change, true) }}</span>
              }
            }
          </dd>
        </div>
        <div>
          <dt>Peso nas receitas previstas</dt>
          <dd>{{ share() === null ? 'Sem receitas' : percent(share()!) }}</dd>
        </div>
      </dl>

      @if (editable()) {
        <hr class="drawer-section" />
        <h3 class="drawer-subtitle">Previsão deste mês</h3>
        <p class="drawer-ajuda">Vale só para este mês e é copiada para o próximo. Não altera o cadastro da conta.</p>
        <div class="row2">
          <mat-form-field>
            <mat-label>Valor previsto (R$)</mat-label>
            <input #plannedInput matInput type="text" inputmode="decimal" appMoney [value]="planned()" (input)="planned.set($any($event.target).value)" />
          </mat-form-field>
          <mat-form-field>
            <mat-label>Observação</mat-label>
            <input matInput type="text" maxlength="500" [value]="notes()" (input)="notes.set($any($event.target).value)" />
          </mat-form-field>
        </div>
        <div class="actions">
          <button matButton="filled" type="button" [disabled]="busy() || !dataValid() || !dataChanged()" (click)="saveData()">Salvar previsão</button>
        </div>
      }

      <hr class="drawer-section" />
      <h3 class="drawer-subtitle">Pagamentos</h3>
      @if (bill().payments.length === 0) {
        <p class="drawer-ajuda">Nenhum pagamento registrado.</p>
      } @else {
        <table mat-table [dataSource]="bill().payments">
          <ng-container matColumnDef="date">
            <th mat-header-cell *matHeaderCellDef>Data</th>
            <td mat-cell *matCellDef="let payment">{{ day(payment.paidAt) }}</td>
          </ng-container>
          <ng-container matColumnDef="method">
            <th mat-header-cell *matHeaderCellDef>Meio</th>
            <td mat-cell *matCellDef="let payment">{{ payment.paymentMethodName }}</td>
          </ng-container>
          <ng-container matColumnDef="amount">
            <th mat-header-cell *matHeaderCellDef class="num">Valor</th>
            <td mat-cell *matCellDef="let payment" class="num">{{ payment.amount | currency: 'BRL' }}</td>
          </ng-container>
          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef class="num">Desfazer</th>
            <td mat-cell *matCellDef="let payment" class="num">
              @if (editable()) {
                <button matIconButton type="button" class="undo" matTooltip="Desfazer este pagamento" aria-label="Desfazer este pagamento" [disabled]="busy()" (click)="removePayment(payment.id)"><mat-icon svgIcon="undo" /></button>
              }
            </td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="columns"></tr>
          <tr mat-row *matRowDef="let row; columns: columns"></tr>
        </table>
      }

      @if (editable()) {
        <h3 class="drawer-subtitle">Marcar como pago</h3>
        <p class="drawer-ajuda">A data pode ser fora do mês: a conta continua na competência dela.</p>
        <div class="row2">
          <mat-form-field>
            <mat-label>Valor (R$) *</mat-label>
            <input #paymentInput matInput type="text" inputmode="decimal" appMoney [value]="paymentAmount()" (input)="paymentAmount.set($any($event.target).value)" />
          </mat-form-field>
          <mat-form-field>
            <mat-label>Data *</mat-label>
            <input matInput placeholder="dd/mm/aaaa" [matDatepicker]="datePicker" [value]="paymentDateValue()" (dateChange)="paymentDate.set($event.value ? toIso($event.value) : '')" />
            <mat-datepicker-toggle matIconSuffix [for]="datePicker" />
            <mat-datepicker #datePicker />
          </mat-form-field>
        </div>
        <div class="row2">
          <app-select label="Meio de pagamento *" [options]="methodOptions()" [value]="methodId()" (valueChange)="methodId.set($event)" />
          <mat-form-field>
            <mat-label>Observação</mat-label>
            <input matInput type="text" maxlength="500" [value]="paymentNotes()" (input)="paymentNotes.set($any($event.target).value)" />
          </mat-form-field>
        </div>
        <div class="actions">
          <button matButton="filled" type="button" [disabled]="busy() || !paymentValid()" (click)="registerPayment()">Marcar como pago</button>
        </div>
      }
      @if (editable()) {
        <ng-container drawer-footer>
          <button matButton class="btn-danger drawer-footer-start" type="button" [disabled]="busy() || bill().payments.length > 0" (click)="confirmRemove.set(true)">Remover do mês</button>
          @if (bill().payments.length > 0) {
            <span class="drawer-ajuda">Para remover a conta do mês, desfaça antes os pagamentos.</span>
          }
        </ng-container>
      }
    </app-drawer>

    @if (confirmRemove()) {
      <app-confirm-modal heading="Remover do mês" message="A conta sai apenas deste mês e continua no seu cadastro." confirmText="Remover" (cancelled)="confirmRemove.set(false)" (confirmed)="removeBill()" />
    }
  `
})
export class BillPaymentsDrawer implements OnInit {
  private readonly api = inject(MonthsApi);
  private readonly toast = inject(ToastService);

  readonly bill = input.required<MonthBill>();
  readonly editable = input.required<boolean>();
  readonly incomePlanned = input.required<number>();
  readonly focus = input<'payment' | 'planned' | null>(null);
  readonly paymentMethods = input.required<PaymentMethod[]>();
  readonly changed = output<void>();
  readonly closed = output<void>();

  private readonly plannedInput = viewChild<ElementRef<HTMLInputElement>>('plannedInput');
  private readonly paymentInput = viewChild<ElementRef<HTMLInputElement>>('paymentInput');

  protected readonly columns = ['date', 'method', 'amount', 'actions'];
  protected readonly paymentAmount = signal('');
  protected readonly paymentDate = signal(today());
  protected readonly paymentDateValue = computed(() => fromIsoDate(this.paymentDate()));
  protected readonly methodId = signal<number | null>(1);
  protected readonly paymentNotes = signal('');
  protected readonly planned = signal('');
  protected readonly notes = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly confirmRemove = signal(false);

  protected readonly label = computed(() => statusLabel(this.bill().status));
  protected readonly color = computed(() => statusColor(this.bill().status));
  protected readonly methodOptions = computed<SelectOption<number>[]>(() => this.paymentMethods()
      .filter((method) => method.isActive)
      .map((method) => ({ value: method.id, label: method.name })));
  protected readonly paymentValid = computed(() => parseAmount(this.paymentAmount()) > 0 && this.paymentDate().length > 0 && this.methodId() !== null);
  protected readonly dataValid = computed(() => parseAmount(this.planned()) >= 0);
  private readonly shownPlanned = computed(() => {
    const typed = parseAmount(this.planned());
    return this.editable() && Number.isFinite(typed) ? typed : this.bill().plannedAmount;
  });
  protected readonly variation = computed(() => variationPercent(this.shownPlanned(), this.bill().previousPlannedAmount));
  protected readonly share = computed(() => sharePercent(this.shownPlanned(), this.incomePlanned()));
  protected readonly dataChanged = computed(() => parseAmount(this.planned()) !== this.bill().plannedAmount || (this.notes().trim() || null) !== (this.bill().notes ?? null));

  constructor() {
    afterNextRender(() => {
      const target = this.focus() === 'planned' ? this.plannedInput() : this.focus() === 'payment' ? this.paymentInput() : null;
      target?.nativeElement.focus();
    });
  }

  ngOnInit(): void {
    this.paymentAmount.set(amountText(this.bill().balance));
    this.planned.set(amountText(this.bill().plannedAmount));
    this.notes.set(this.bill().notes ?? '');
  }

  protected percent(value: number, signed = false): string {
    return formatPercent(value, signed);
  }

  protected toIso(date: Date): string {
    return toIsoDate(date);
  }

  protected day(date: string): string {
    return formatDay(date);
  }

  protected registerPayment(): Promise<void> {
    return this.run('Pagamento registrado.', () =>
      this.api.registerPayment(this.bill().id, {
        amount: parseAmount(this.paymentAmount()),
        paidAt: this.paymentDate(),
        paymentMethodId: this.methodId() ?? 0,
        notes: this.paymentNotes().trim() || null
      })
    );
  }

  protected removePayment(id: string): Promise<void> {
    return this.run('Pagamento excluído.', () => this.api.removePayment(id));
  }

  protected saveData(): Promise<void> {
    return this.run('Dados salvos.', () => this.api.updateBill(this.bill().id, parseAmount(this.planned()), this.notes().trim() || null));
  }

  protected async removeBill(): Promise<void> {
    this.confirmRemove.set(false);
    await this.run('Conta removida do mês.', () => this.api.removeBill(this.bill().id), true);
  }

  private async run(message: string, call: () => Observable<void>, closeAfter = false): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(call());
      this.toast.show(message);
      this.changed.emit();
      if (closeAfter) {
        this.closed.emit();
      }
    } catch (failure) {
      this.error.set(apiErrorMessage(failure));
    } finally {
      this.busy.set(false);
    }
  }
}
