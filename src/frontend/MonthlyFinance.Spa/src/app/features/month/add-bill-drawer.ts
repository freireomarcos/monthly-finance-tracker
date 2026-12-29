import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '../../core/api-error';
import { MonthsApi } from '../../core/months.api';
import { amountText, parseAmount } from '../../core/money-rules';
import { UserBill } from '../../core/models';
import { Alert } from '../../shared/alert';
import { MoneyMask } from '../../shared/money-mask';
import { Drawer } from '../../shared/drawer';
import { Select, SelectOption } from '../../shared/select';
import { ToastService } from '../../shared/toast';

@Component({
  selector: 'app-add-bill-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatFormFieldModule, MatInputModule, Alert, Drawer, Select, MoneyMask],
  template: `
    <app-drawer heading="Adicionar conta ao mês" [narrow]="true" (closed)="closed.emit()">
      @if (error(); as message) {
        <app-alert kind="error">{{ message }}</app-alert>
      }
      @if (available().length === 0) {
        <app-alert kind="info">Todas as contas ativas já estão neste mês. Cadastre outra em Minhas contas.</app-alert>
      } @else {
        <app-select label="Conta *" [options]="options()" [value]="billId()" (valueChange)="pick($event)" />
        <mat-form-field>
          <mat-label>Valor previsto (R$) *</mat-label>
          <input matInput type="text" inputmode="decimal" appMoney [value]="planned()" (input)="planned.set($any($event.target).value)" />
        </mat-form-field>
      }
      <ng-container drawer-footer>
        <button matButton="outlined" type="button" (click)="closed.emit()">Cancelar</button>
        <button matButton="filled" type="button" [disabled]="busy() || !valid()" (click)="save()">Adicionar</button>
      </ng-container>
    </app-drawer>
  `
})
export class AddBillDrawer {
  private readonly api = inject(MonthsApi);
  private readonly toast = inject(ToastService);

  readonly competence = input.required<string>();
  readonly available = input.required<UserBill[]>();
  readonly saved = output<void>();
  readonly closed = output<void>();

  protected readonly billId = signal<string | null>(null);
  protected readonly planned = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly options = computed<SelectOption<string>[]>(() => this.available().map((bill) => ({ value: bill.id, label: bill.name })));
  protected readonly valid = computed(() => this.billId() !== null && parseAmount(this.planned()) >= 0);

  protected pick(id: string | null): void {
    this.billId.set(id);
    this.planned.set(amountText(this.available().find((bill) => bill.id === id)?.defaultAmount ?? 0));
  }

  protected async save(): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(this.api.addBill(this.competence(), this.billId() ?? '', parseAmount(this.planned())));
      this.toast.show('Conta adicionada ao mês.');
      this.saved.emit();
    } catch (failure) {
      this.error.set(apiErrorMessage(failure));
    } finally {
      this.busy.set(false);
    }
  }
}
