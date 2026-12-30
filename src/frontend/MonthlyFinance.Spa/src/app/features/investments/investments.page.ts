import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { EChartsCoreOption } from 'echarts/core';
import { firstValueFrom } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { Card } from 'primeng/card';
import { ProgressBar } from 'primeng/progressbar';
import { TableModule } from 'primeng/table';
import { apiErrorMessage } from '../../core/api-error';
import { competenceLabel, formatDay } from '../../core/competence-rules';
import { InvestmentOpening, InvestmentSummary, MonthBill } from '../../core/models';
import { InvestmentsApi } from '../../core/investments.api';
import { MonthsApi } from '../../core/months.api';
import { Alert } from '../../shared/alert';
import { Chart } from '../../shared/chart';
import { ConfirmModal } from '../../shared/confirm-modal';
import { EmptyState } from '../../shared/empty-state';
import { Icon } from '../../shared/icon';
import { PageBar } from '../../shared/page-bar';
import { SectionCard } from '../../shared/section-card';
import { ToastService } from '../../shared/toast';
import { Tag } from '../../shared/tag';
import { OpeningDrawer } from './opening-drawer';
import { WithdrawalDrawer } from './withdrawal-drawer';

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

@Component({
  selector: 'app-investments-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CurrencyPipe, RouterLink, ButtonModule, Card, ProgressBar, TableModule, Alert, Chart, ConfirmModal, EmptyState, Icon, PageBar, SectionCard, Tag, OpeningDrawer, WithdrawalDrawer],
  styles: `
    .summary {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 12px;
      margin-bottom: 20px;
    }

    .stat .label {
      font-size: 12.5px;
      color: var(--app-on-surface-variant);
    }

    .stat .value {
      margin-top: 2px;
      font-size: 26px;
      font-weight: 650;
      letter-spacing: -0.5px;
      line-height: 1.2;
      font-variant-numeric: tabular-nums;
    }

    .stat .hint {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: 12px;
      color: var(--app-on-surface-variant);
    }

    .layout {
      display: grid;
      grid-template-columns: minmax(0, 2.2fr) minmax(0, 1fr);
      gap: 16px;
      align-items: start;
    }

    .stack {
      display: grid;
      gap: 16px;
      min-width: 0;
    }

    .openings {
      display: grid;
      gap: 2px;
    }

    .opening {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto auto;
      align-items: center;
      gap: 12px;
      padding: 6px 0;
      border-bottom: 1px solid var(--app-surface-container-high);
    }

    .opening:last-child {
      border-bottom: 0;
    }

    .opening .sub {
      font-size: 12px;
      color: var(--app-on-surface-variant);
    }

    .box-about {
      margin: 0 0 8px;
      font-size: 12.5px;
      color: var(--app-on-surface-variant);
    }

    .name {
      font-weight: 600;
    }

    .muted {
      color: var(--app-on-surface-variant);
    }

    .num {
      text-align: right;
      font-variant-numeric: tabular-nums;
    }

    .inactive .name,
    .inactive .num {
      color: var(--app-on-surface-variant);
    }

    .total {
      font-weight: 600;
    }

    @media (max-width: 1100px) {
      .summary {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .layout {
        grid-template-columns: minmax(0, 1fr);
      }
    }

    @media (max-width: 560px) {
      .summary {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
  template: `
    <app-page-bar heading="Investimentos" subtitle="Quanto você já investiu e onde">
      <button pButton variant="outlined" type="button" (click)="openingOpen.set(true)"><app-icon name="plus" />Saldo inicial</button>
      <button pButton variant="outlined" type="button" [disabled]="!canWithdraw()" (click)="withdrawalOpen.set(true)"><app-icon name="undo" />Registrar resgate</button>
    </app-page-bar>

    @if (error(); as message) {
      <app-alert kind="error">{{ message }}</app-alert>
    }

    @if (loading()) {
      <p-progress-bar mode="indeterminate" [style]="{ height: '4px' }" aria-label="Carregando" />
    } @else if (summary(); as data) {
      @if (data.investments.length === 0 && data.openings.length === 0) {
        <app-empty-state>
          Nenhum investimento lançado ainda. Pague uma conta da categoria Investimentos para registrar um aporte, ou use "Saldo inicial" para lançar o que você já tinha investido.
          <a empty-action pButton routerLink="/bills">Ir para Contas recorrentes</a>
        </app-empty-state>
      } @else {
        <section class="summary" aria-label="Resumo dos investimentos">
          <p-card class="stat">
            <div class="label">Total investido</div>
            <div class="value">{{ data.total | currency: 'BRL' }}</div>
            <div class="hint">@if (data.opening > 0) {Inicial {{ data.opening | currency: 'BRL' }} · }Aportado {{ data.contributed | currency: 'BRL' }} · Resgatado {{ data.withdrawn | currency: 'BRL' }}</div>
          </p-card>
          <p-card class="stat">
            <div class="label">Aportado em {{ monthLabel() }}</div>
            <div class="value">{{ data.contributedThisMonth | currency: 'BRL' }}</div>
            <div class="hint">{{ shareText() }}</div>
          </p-card>
          <p-card class="stat">
            <div class="label">Aportado em {{ yearLabel() }}</div>
            <div class="value">{{ data.contributedThisYear | currency: 'BRL' }}</div>
            <div class="hint">Soma dos meses do ano</div>
          </p-card>
          <p-card class="stat">
            <div class="label">Média mensal</div>
            <div class="value">{{ data.monthlyAverage | currency: 'BRL' }}</div>
            <div class="hint">Aportes dos últimos 12 meses</div>
          </p-card>
        </section>

        <div class="layout">
          <div class="stack">
            @if (data.investments.length > 0) {
            <app-section-card heading="Aplicações" [count]="data.investments.length">
              <p-table [value]="data.investments" [rowHover]="true">
                <ng-template #header>
                  <tr>
                    <th pSortableColumn="name">Aplicação <p-sorticon field="name" /></th>
                    <th pSortableColumn="institution">Instituição <p-sorticon field="institution" /></th>
                    <th>Taxa</th>
                    <th pSortableColumn="contributed" class="num">Aportado <p-sorticon field="contributed" /></th>
                    <th pSortableColumn="withdrawn" class="num">Resgatado <p-sorticon field="withdrawn" /></th>
                    <th pSortableColumn="total" class="num">Total investido <p-sorticon field="total" /></th>
                    <th>Último aporte</th>
                    <th>Situação</th>
                  </tr>
                </ng-template>
                <ng-template #body let-line>
                  <tr [class.inactive]="!line.isActive">
                    <td class="name">{{ line.name }}</td>
                    <td class="muted">{{ line.institution ?? '-' }}</td>
                    <td class="muted">{{ line.rateText ?? '-' }}</td>
                    <td class="num">{{ line.contributed | currency: 'BRL' }}</td>
                    <td class="num">{{ line.withdrawn | currency: 'BRL' }}</td>
                    <td class="num total">{{ line.total | currency: 'BRL' }}</td>
                    <td class="muted">{{ line.lastContribution ? day(line.lastContribution) : '-' }}</td>
                    <td><app-tag [color]="line.isActive ? 'teal' : 'slate'" [text]="line.isActive ? 'Ativa' : 'Inativa'" /></td>
                  </tr>
                </ng-template>
              </p-table>
            </app-section-card>
            }

            @if (data.openings.length > 0) {
              <app-section-card heading="Saldos iniciais" [count]="data.openings.length">
                <p class="box-about">Valores já investidos antes do app. Contam no total, mas não no previsto nem no saldo de nenhum mês.</p>
                <div class="openings">
                  @for (item of data.openings; track item.id) {
                    <div class="opening">
                      <div>
                        <div class="name">{{ item.name }}</div>
                        <div class="sub">{{ item.institution ?? 'Sem instituição' }}@if (item.rateText) { · {{ item.rateText }}} · {{ day(item.date) }}@if (item.notes) { · {{ item.notes }}}</div>
                      </div>
                      <span class="num total">{{ item.amount | currency: 'BRL' }}</span>
                      <button pButton variant="text" severity="secondary" type="button" size="small" [attr.aria-label]="'Remover saldo inicial de ' + item.name" (click)="openingRemoving.set(item)"><app-icon name="trash" /></button>
                    </div>
                  }
                </div>
              </app-section-card>
            }
          </div>

          <app-section-card heading="Por instituição">
            <p class="box-about">Onde está o dinheiro investido.</p>
            @if (data.byInstitution.length === 0) {
              <p class="muted">Nenhum valor investido ainda.</p>
            } @else {
              <app-chart [option]="institutionOption()" [height]="280" />
            }
          </app-section-card>
        </div>
      }
    }

    @if (openingOpen() && summary(); as data) {
      <app-opening-drawer (saved)="openingSaved()" (closed)="openingOpen.set(false)" />
    }

    @if (openingRemoving(); as removing) {
      <app-confirm-modal heading="Remover saldo inicial" [message]="'O saldo inicial de ' + removing.name + ' (' + brlText(removing.amount) + ') sai do total investido, dos gráficos e do PDF.'" confirmText="Remover" (cancelled)="openingRemoving.set(null)" (confirmed)="removeOpening(removing)" />
    }

    @if (withdrawalOpen() && summary(); as data) {
      <app-withdrawal-drawer [lines]="data.investments" [monthBills]="monthBills()" (saved)="withdrawalSaved()" (closed)="withdrawalOpen.set(false)" />
    }
  `
})
export class InvestmentsPage implements OnInit {
  private readonly api = inject(InvestmentsApi);
  private readonly months = inject(MonthsApi);
  private readonly toast = inject(ToastService);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly summary = signal<InvestmentSummary | null>(null);
  protected readonly monthBills = signal<MonthBill[]>([]);
  protected readonly withdrawalOpen = signal(false);
  protected readonly openingOpen = signal(false);
  protected readonly openingRemoving = signal<InvestmentOpening | null>(null);

  protected readonly monthLabel = computed(() => (this.summary()?.competence ? competenceLabel(this.summary()!.competence!) : 'mês atual'));
  protected readonly yearLabel = computed(() => this.summary()?.competence?.slice(0, 4) ?? 'ano');
  protected readonly canWithdraw = computed(() => (this.summary()?.total ?? 0) > 0 && this.monthBills().length > 0);
  protected readonly shareText = computed(() => {
    const share = this.summary()?.incomeSharePercent;
    return share === null || share === undefined ? 'Sem receitas no mês' : `${share.toFixed(1).replace('.', ',')}% da renda do mês`;
  });

  protected readonly institutionOption = computed<EChartsCoreOption>(() => {
    const items = this.summary()?.byInstitution ?? [];
    const total = items.reduce((sum, item) => sum + item.total, 0);
    return {
      tooltip: { trigger: 'item', formatter: (item: { name: string; value: number; percent: number }) => `${item.name}: ${brl.format(item.value)} (${item.percent.toFixed(1).replace('.', ',')}%)` },
      title: { text: brl.format(total).replace(',00', ''), subtext: 'total investido', left: 'center', top: '40%', textStyle: { fontSize: 17 } },
      series: [
        {
          type: 'pie',
          radius: ['50%', '72%'],
          center: ['50%', '50%'],
          itemStyle: { borderRadius: 4, borderColor: 'transparent', borderWidth: 2 },
          label: { show: true, formatter: (item: { name: string; percent: number }) => `${item.name}\n${item.percent.toFixed(0)}%`, fontSize: 12 },
          labelLine: { length: 10, length2: 8 },
          data: items.map((item) => ({ name: item.institution, value: item.total }))
        }
      ]
    };
  });

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  protected day(date: string): string {
    return formatDay(date);
  }

  protected brlText(value: number): string {
    return brl.format(value);
  }

  protected async openingSaved(): Promise<void> {
    this.openingOpen.set(false);
    await this.load();
  }

  protected async removeOpening(item: InvestmentOpening): Promise<void> {
    this.openingRemoving.set(null);
    try {
      await firstValueFrom(this.api.removeOpening(item.id));
      this.toast.show('Saldo inicial removido.');
      await this.load();
    } catch (failure) {
      this.error.set(apiErrorMessage(failure, 'Não foi possível remover o saldo inicial.'));
    }
  }

  protected async withdrawalSaved(): Promise<void> {
    this.withdrawalOpen.set(false);
    await this.load();
  }

  private async load(): Promise<void> {
    try {
      const [summary, list] = await Promise.all([firstValueFrom(this.api.summary()), firstValueFrom(this.months.list())]);
      this.summary.set(summary);
      const latest = list[0]?.competence;
      const detail = latest ? await firstValueFrom(this.months.get(latest)) : null;
      this.monthBills.set((detail?.bills ?? []).filter((bill) => bill.isInvestment));
      this.error.set(null);
    } catch (failure) {
      this.error.set(apiErrorMessage(failure, 'Não foi possível carregar os investimentos.'));
    } finally {
      this.loading.set(false);
    }
  }
}
