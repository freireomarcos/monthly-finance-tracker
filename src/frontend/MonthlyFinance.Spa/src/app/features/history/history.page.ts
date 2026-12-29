import { CurrencyPipe } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '../../core/api-error';
import { competenceLabel, formatDay } from '../../core/competence-rules';
import { MonthsApi } from '../../core/months.api';
import { CategoryReportLine, MonthDetail, MonthSummary } from '../../core/models';
import { Alert } from '../../shared/alert';
import { EmptyState } from '../../shared/empty-state';
import { PageBar } from '../../shared/page-bar';
import { SectionCard } from '../../shared/section-card';
import { Select, SelectOption } from '../../shared/select';

interface OperationRow {
  date: string;
  bill: string;
  method: string;
  amount: number;
}

@Component({
  selector: 'app-history-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CurrencyPipe, MatCardModule, MatTableModule, Alert, EmptyState, PageBar, SectionCard, Select],
  styles: `
    .stack {
      display: grid;
      gap: 16px;
    }

    table {
      width: 100%;
    }

    .num {
      text-align: right;
    }

    tr.month-row {
      cursor: pointer;
    }

    tr.month-row:hover {
      background: var(--mat-sys-surface-container-low);
    }

    .negative {
      color: var(--mat-sys-error);
    }

    .picker {
      width: 220px;
    }
  `,
  template: `
    <app-page-bar heading="Histórico" subtitle="Todos os meses, com valores e operações" />

    @if (error(); as message) {
      <app-alert kind="error">{{ message }}</app-alert>
    }

    @if (loaded() && months().length === 0) {
      <app-empty-state>Nenhum mês registrado ainda</app-empty-state>
    } @else if (months().length > 0) {
      <div class="stack">
        <app-section-card heading="Consolidado" [count]="months().length">
          <table mat-table [dataSource]="months()">
            <ng-container matColumnDef="month">
              <th mat-header-cell *matHeaderCellDef>Mês</th>
              <td mat-cell *matCellDef="let row">{{ label(row.competence) }}</td>
            </ng-container>
            <ng-container matColumnDef="income">
              <th mat-header-cell *matHeaderCellDef class="num">Receita</th>
              <td mat-cell *matCellDef="let row" class="num">{{ row.totals.incomePlanned | currency: 'BRL' }}</td>
            </ng-container>
            <ng-container matColumnDef="planned">
              <th mat-header-cell *matHeaderCellDef class="num">Despesa prevista</th>
              <td mat-cell *matCellDef="let row" class="num">{{ row.totals.planned | currency: 'BRL' }}</td>
            </ng-container>
            <ng-container matColumnDef="paid">
              <th mat-header-cell *matHeaderCellDef class="num">Pago</th>
              <td mat-cell *matCellDef="let row" class="num">{{ row.totals.paid | currency: 'BRL' }}</td>
            </ng-container>
            <ng-container matColumnDef="due">
              <th mat-header-cell *matHeaderCellDef class="num">A pagar</th>
              <td mat-cell *matCellDef="let row" class="num">{{ row.totals.due | currency: 'BRL' }}</td>
            </ng-container>
            <ng-container matColumnDef="surplus">
              <th mat-header-cell *matHeaderCellDef class="num">Acréscimos</th>
              <td mat-cell *matCellDef="let row" class="num">{{ row.totals.surplus | currency: 'BRL' }}</td>
            </ng-container>
            <ng-container matColumnDef="projected">
              <th mat-header-cell *matHeaderCellDef class="num">Saldo projetado</th>
              <td mat-cell *matCellDef="let row" class="num" [class.negative]="row.totals.projected < 0">{{ row.totals.projected | currency: 'BRL' }}</td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="monthColumns"></tr>
            <tr mat-row class="month-row" *matRowDef="let row; columns: monthColumns" (click)="select(row.competence)"></tr>
          </table>
        </app-section-card>

        <app-section-card heading="Resumo por categoria">
          <ng-container card-actions>
            <app-select class="picker" [compact]="true" label="Mês" [options]="monthOptions()" [value]="selected()" (valueChange)="select($event)" />
          </ng-container>
          <table mat-table [dataSource]="categories()">
            <ng-container matColumnDef="category">
              <th mat-header-cell *matHeaderCellDef>Categoria</th>
              <td mat-cell *matCellDef="let row">{{ row.billCategoryName }}</td>
            </ng-container>
            <ng-container matColumnDef="planned">
              <th mat-header-cell *matHeaderCellDef class="num">Previsto</th>
              <td mat-cell *matCellDef="let row" class="num">{{ row.planned | currency: 'BRL' }}</td>
            </ng-container>
            <ng-container matColumnDef="paid">
              <th mat-header-cell *matHeaderCellDef class="num">Pago</th>
              <td mat-cell *matCellDef="let row" class="num">{{ row.paid | currency: 'BRL' }}</td>
            </ng-container>
            <ng-container matColumnDef="due">
              <th mat-header-cell *matHeaderCellDef class="num">A pagar</th>
              <td mat-cell *matCellDef="let row" class="num">{{ row.due | currency: 'BRL' }}</td>
            </ng-container>
            <ng-container matColumnDef="surplus">
              <th mat-header-cell *matHeaderCellDef class="num">Acréscimos</th>
              <td mat-cell *matCellDef="let row" class="num">{{ row.surplus | currency: 'BRL' }}</td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="categoryColumns"></tr>
            <tr mat-row *matRowDef="let row; columns: categoryColumns"></tr>
          </table>
        </app-section-card>

        <app-section-card heading="Operações do mês" [count]="operations().length">
          @if (operations().length === 0) {
            <p>Nenhuma operação neste mês.</p>
          } @else {
            <table mat-table [dataSource]="operations()">
              <ng-container matColumnDef="date">
                <th mat-header-cell *matHeaderCellDef>Data</th>
                <td mat-cell *matCellDef="let row">{{ day(row.date) }}</td>
              </ng-container>
              <ng-container matColumnDef="bill">
                <th mat-header-cell *matHeaderCellDef>Conta</th>
                <td mat-cell *matCellDef="let row">{{ row.bill }}</td>
              </ng-container>
              <ng-container matColumnDef="method">
                <th mat-header-cell *matHeaderCellDef>Meio</th>
                <td mat-cell *matCellDef="let row">{{ row.method }}</td>
              </ng-container>
              <ng-container matColumnDef="amount">
                <th mat-header-cell *matHeaderCellDef class="num">Valor</th>
                <td mat-cell *matCellDef="let row" class="num">{{ row.amount | currency: 'BRL' }}</td>
              </ng-container>
              <tr mat-header-row *matHeaderRowDef="operationColumns"></tr>
              <tr mat-row *matRowDef="let row; columns: operationColumns"></tr>
            </table>
          }
        </app-section-card>
      </div>
    }
  `
})
export class HistoryPage implements OnInit {
  private readonly api = inject(MonthsApi);

  protected readonly monthColumns = ['month', 'income', 'planned', 'paid', 'due', 'surplus', 'projected'];
  protected readonly categoryColumns = ['category', 'planned', 'paid', 'due', 'surplus'];
  protected readonly operationColumns = ['date', 'bill', 'method', 'amount'];

  protected readonly months = signal<MonthSummary[]>([]);
  protected readonly selected = signal<string | null>(null);
  protected readonly categories = signal<CategoryReportLine[]>([]);
  protected readonly detail = signal<MonthDetail | null>(null);
  protected readonly loaded = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly monthOptions = computed<SelectOption<string>[]>(() => this.months().map((month) => ({ value: month.competence, label: competenceLabel(month.competence) })));
  protected readonly operations = computed<OperationRow[]>(() =>
    (this.detail()?.bills ?? [])
      .flatMap((bill) => bill.payments.map((payment) => ({ date: payment.paidAt, bill: bill.name, method: payment.paymentMethodName, amount: payment.amount })))
      .sort((a, b) => b.date.localeCompare(a.date))
  );

  async ngOnInit(): Promise<void> {
    try {
      const months = await firstValueFrom(this.api.list());
      this.months.set(months);
      if (months.length > 0) {
        await this.select(months[0].competence);
      }
    } catch (failure) {
      this.error.set(apiErrorMessage(failure, 'Não foi possível carregar o histórico.'));
    } finally {
      this.loaded.set(true);
    }
  }

  protected label(competence: string): string {
    return competenceLabel(competence);
  }

  protected day(date: string): string {
    return formatDay(date);
  }

  protected async select(competence: string | null): Promise<void> {
    if (!competence) {
      return;
    }

    this.selected.set(competence);
    try {
      const [categories, detail] = await Promise.all([firstValueFrom(this.api.categories(competence)), firstValueFrom(this.api.get(competence))]);
      this.categories.set(categories);
      this.detail.set(detail);
      this.error.set(null);
    } catch (failure) {
      this.error.set(apiErrorMessage(failure));
    }
  }
}
