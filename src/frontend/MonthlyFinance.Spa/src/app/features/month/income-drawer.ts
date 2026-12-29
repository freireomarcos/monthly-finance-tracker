import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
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

@Component({
  selector: 'app-income-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatFormFieldModule, MatInputModule, MatSlideToggleModule, Alert, Drawer, MoneyMask],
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
      <mat-form-field>
        <mat-label>Descrição *</mat-label>
        <input matInput type="text" maxlength="200" [value]="description()" (input)="description.set($any($event.target).value)" />
      </mat-form-field>
      <mat-form-field>
        <mat-label>Valor (R$) *</mat-label>
        <input matInput type="text" inputmode="decimal" appMoney [value]="amount()" (input)="amount.set($any($event.target).value)" />
      </mat-form-field>
      @if (income()) {
        <mat-slide-toggle hideIcon [checked]="received()" (change)="received.set($event.checked)">Recebida</mat-slide-toggle>
      }
      <ng-container drawer-footer>
        @if (income()) {
          <button matButton class="btn-danger" type="button" [disabled]="busy()" (click)="remove()">Excluir</button>
          <span class="footer-spacer"></span>
        }
        <button matButton="outlined" type="button" (click)="closed.emit()">Cancelar</button>
        <button matButton="filled" type="button" [disabled]="busy() || !valid()" (click)="save()">Salvar</button>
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
  protected readonly received = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly valid = computed(() => this.description().trim().length > 0 && parseAmount(this.amount()) > 0);

  ngOnInit(): void {
    this.description.set(this.income()?.description ?? '');
    this.amount.set(amountText(this.income()?.amount ?? 0));
    this.received.set(this.income()?.isReceived ?? false);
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
        if (this.received() !== income.isReceived) {
          await firstValueFrom(this.api.setIncomeReceived(income.id, this.received()));
        }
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
