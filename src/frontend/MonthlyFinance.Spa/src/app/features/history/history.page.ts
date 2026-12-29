import { CurrencyPipe } from '@angular/common';
import { TableModule } from 'primeng/table';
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
  imports: [CurrencyPipe, TableModule, Alert, EmptyState, PageBar, SectionCard, Select],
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
      background: var(--app-surface-container-low);
    }

    .negative {
      color: var(--app-error);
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
          <p-table [value]="months()">
  <ng-template #header><tr><th>Mês</th><th class="num">Receita</th><th class="num">Despesa prevista</th><th class="num">Pago</th><th class="num">A pagar</th><th class="num">Acréscimos</th><th class="num">Aportes</th><th class="num">Saldo projetado</th></tr></ng-template>
  <ng-template #body let-row><tr class="month-row"  (click)="select(row.competence)"><td>{{ label(row.competence) }}</td><td class="num">{{ row.totals.incomePlanned | currency: 'BRL' }}</td><td class="num">{{ row.totals.planned | currency: 'BRL' }}</td><td class="num">{{ row.totals.paid | currency: 'BRL' }}</td><td class="num">{{ row.totals.due | currency: 'BRL' }}</td><td class="num">{{ row.totals.surplus | currency: 'BRL' }}</td><td class="num">{{ row.totals.investmentPlanned | currency: 'BRL' }}</td><td class="num" [class.negative]="row.totals.projected < 0">{{ row.totals.projected | currency: 'BRL' }}</td></tr></ng-template>
</p-table>
        </app-section-card>

        <app-section-card heading="Resumo por categoria">
          <ng-container card-actions>
            <app-select class="picker" [compact]="true" label="Mês" [options]="monthOptions()" [value]="selected()" (valueChange)="select($event)" />
          </ng-container>
          <p-table [value]="categories()">
  <ng-template #header><tr><th>Categoria</th><th class="num">Previsto</th><th class="num">Pago</th><th class="num">A pagar</th><th class="num">Acréscimos</th></tr></ng-template>
  <ng-template #body let-row><tr><td>{{ row.billCategoryName }}</td><td class="num">{{ row.planned | currency: 'BRL' }}</td><td class="num">{{ row.paid | currency: 'BRL' }}</td><td class="num">{{ row.due | currency: 'BRL' }}</td><td class="num">{{ row.surplus | currency: 'BRL' }}</td></tr></ng-template>
</p-table>
        </app-section-card>

        <app-section-card heading="Operações do mês" [count]="operations().length">
          @if (operations().length === 0) {
            <p>Nenhuma operação neste mês.</p>
          } @else {
            <p-table [value]="operations()">
  <ng-template #header><tr><th>Data</th><th>Conta</th><th>Meio</th><th class="num">Valor</th></tr></ng-template>
  <ng-template #body let-row><tr><td>{{ day(row.date) }}</td><td>{{ row.bill }}</td><td>{{ row.method }}</td><td class="num">{{ row.amount | currency: 'BRL' }}</td></tr></ng-template>
</p-table>
          }
        </app-section-card>
      </div>
    }
  `
})
export class HistoryPage implements OnInit {
  private readonly api = inject(MonthsApi);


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
