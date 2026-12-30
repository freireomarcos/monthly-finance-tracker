import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { Card } from 'primeng/card';
import { SelectButton } from 'primeng/selectbutton';
import { ProgressBar } from 'primeng/progressbar';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import type { EChartsCoreOption } from 'echarts/core';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '../../core/api-error';
import { HIGH_LIMIT, WARN_LIMIT, average, commitmentLevel, commitmentPercent, investmentRate, monthShort, nextCompetences, openingDeltas, runningTotals, share, variation } from '../../core/charts-rules';
import { competenceLabel } from '../../core/competence-rules';
import { CategoryReportLine, InvestmentSummary, MonthSummary } from '../../core/models';
import { InvestmentsApi } from '../../core/investments.api';
import { MonthsApi } from '../../core/months.api';
import { Alert } from '../../shared/alert';
import { Chart, categoryColor, chartColors } from '../../shared/chart';
import { Icon } from '../../shared/icon';
import { EmptyState } from '../../shared/empty-state';
import { PageBar } from '../../shared/page-bar';
import { SectionCard } from '../../shared/section-card';
import { Select, SelectOption } from '../../shared/select';
import { TooltipModule } from 'primeng/tooltip';

const MAX_MONTHS = 12;
const CATEGORY_MONTHS = 6;
const PROJECTION_MONTHS = 3;

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

function money(value: unknown): string {
  return brl.format(Number(value));
}

function compact(value: number): string {
  return money(value).replace(',00', '');
}

function expenseOnly(lines: CategoryReportLine[]): CategoryReportLine[] {
  return lines.filter((line) => !line.isInvestment);
}

function levelColor(percent: number | null, error: string): string {
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  if (percent === null) {
    return dark ? '#94A3B8' : '#64748B';
  }

  const level = commitmentLevel(percent);
  return level === 'good' ? (dark ? '#4ADE80' : '#15803D') : level === 'warn' ? (dark ? '#FBBF24' : '#D97706') : error;
}

function percentText(value: number, digits = 0): string {
  return `${value.toFixed(digits).replace('.', ',')}%`;
}

@Component({
  selector: 'app-charts-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CurrencyPipe, FormsModule, ButtonModule, Card, ProgressBar, SelectButton, TooltipModule, Alert, Chart, EmptyState, Icon, PageBar, SectionCard, Select],
  styles: `
    .toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px 16px;
      margin: 4px 0 20px;
    }

    .toolbar app-select {
      width: 200px;
    }

    .stepper {
      display: flex;
      align-items: center;
      gap: 2px;
    }

    .toolbar .compare-note {
      font-size: 13px;
      color: var(--app-on-surface-variant);
    }

    .spacer {
      flex: 1;
    }

    .summary {
      margin-bottom: 20px;
    }

    .metrics {
      display: grid;
      grid-template-columns: minmax(0, 1.5fr) repeat(3, minmax(0, 1fr));
      gap: 0;
    }

    .metric {
      display: grid;
      align-content: start;
      gap: 2px;
      min-width: 0;
      padding: 0 20px;
      border-left: 1px solid var(--app-outline-variant);
    }

    .metric:first-child {
      padding-left: 0;
      border-left: 0;
    }

    .metric .label {
      font-size: 12.5px;
      color: var(--app-on-surface-variant);
    }

    .metric .value {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: 24px;
      font-weight: 650;
      letter-spacing: -0.4px;
      line-height: 1.25;
    }

    .metric .hint {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: 12px;
      color: var(--app-on-surface-variant);
    }

    .metric.main .value {
      font-size: 40px;
      letter-spacing: -1.2px;
      line-height: 1.1;
    }

    .bar {
      display: block;
      height: 8px;
      margin: 8px 0 4px;
      border-radius: 4px;
      background: var(--app-surface-container-highest);
      overflow: hidden;
    }

    .bar i {
      display: block;
      height: 100%;
      border-radius: 4px;
    }

    .good {
      color: light-dark(#15803d, #4ade80);
    }

    .warn {
      color: light-dark(#b45309, #fbbf24);
    }

    .high {
      color: var(--app-error);
    }

    i.good {
      background: light-dark(#15803d, #4ade80);
    }

    i.warn {
      background: light-dark(#d97706, #fbbf24);
    }

    i.high {
      background: var(--app-error);
    }

    .negative {
      color: var(--app-error);
    }

    .positive {
      color: light-dark(#15803d, #4ade80);
    }

    .insights {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 24px;
      margin-top: 16px;
      padding-top: 14px;
      border-top: 1px solid var(--app-outline-variant);
      font-size: 13px;
    }

    .insights span {
      color: var(--app-on-surface-variant);
    }

    .views {
      display: flex;
      margin-bottom: 16px;
    }

    .legend {
      display: flex;
      flex-wrap: wrap;
      gap: 6px 20px;
      margin: 0 0 8px;
      font-size: 12.5px;
      color: var(--app-on-surface-variant);
    }

    .legend span {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .dot {
      display: inline-block;
      width: 10px;
      height: 10px;
      border-radius: 50%;
    }

    .grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
    }

    .wide {
      grid-column: 1 / -1;
    }

    .about {
      margin: 0 0 8px;
      font-size: 12.5px;
      color: var(--app-on-surface-variant);
    }

    .muted {
      margin: 0;
      padding: 16px 0;
      color: var(--app-on-surface-variant);
    }

    @media (max-width: 1100px) {
      .metrics {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 20px 0;
      }

      .metric:nth-child(3) {
        padding-left: 0;
        border-left: 0;
      }
    }

    @media (max-width: 900px) {
      .grid {
        grid-template-columns: minmax(0, 1fr);
      }
    }

    @media (max-width: 560px) {
      .metrics {
        grid-template-columns: minmax(0, 1fr);
      }

      .metric {
        padding: 0;
        border-left: 0;
      }
    }
  `,
  template: `
    <app-page-bar heading="Gráficos" subtitle="Quanto da renda vai para as contas e como isso evolui" />

    @if (error(); as message) {
      <app-alert kind="error">{{ message }}</app-alert>
    }

    @if (loading()) {
      <p-progress-bar mode="indeterminate" [style]="{ height: '4px' }" aria-label="Carregando" />
    } @else if (focus(); as current) {
      <div class="toolbar">
        <span class="stepper">
          <button pButton variant="text" severity="secondary" appIconBtn type="button" pTooltip="Mês anterior" aria-label="Mês anterior" [disabled]="!canGoBack()" (click)="step(-1)"><app-icon name="chevron-left" /></button>
          <button pButton variant="text" severity="secondary" appIconBtn type="button" pTooltip="Próximo mês" aria-label="Próximo mês" [disabled]="!canGoForward()" (click)="step(1)"><app-icon name="chevron" /></button>
        </span>
        <app-select [compact]="true" label="Mês em foco" [options]="monthOptions()" [value]="selected()" (valueChange)="selectMonth($event)" />
        @if (previous()) {
          <span class="compare-note">Comparando com {{ previousFullLabel() }}</span>
        }
      </div>

      <p-card class="summary">
        <div class="metrics">
          <div class="metric main">
            <div class="label">Comprometimento da renda em {{ selectedLabel() }}</div>
            @if (commitment(); as value) {
              <div class="value" [class]="level()">{{ percent(value) }}</div>
              <span class="bar" role="progressbar" aria-label="Comprometimento da renda" aria-valuemin="0" aria-valuemax="100" [attr.aria-valuenow]="barWidth()"><i [class]="level()" [style.width.%]="barWidth()"></i></span>
              <div class="hint">{{ levelText() }}</div>
            } @else {
              <div class="value">-</div>
              <div class="hint">Cadastre as receitas do mês para calcular</div>
            }
          </div>

          <div class="metric">
            <div class="label">Saldo do mês</div>
            <div class="value" [class.negative]="balance() < 0" [class.positive]="balance() > 0">{{ balance() | currency: 'BRL' }}</div>
            <div class="hint">Receitas {{ current.totals.incomePlanned | currency: 'BRL' }} · Contas {{ current.totals.planned | currency: 'BRL' }} · Aportes {{ current.totals.investmentPlanned | currency: 'BRL' }}</div>
          </div>

          <div class="metric">
            <div class="label">Contas do mês</div>
            <div class="value">{{ current.totals.planned | currency: 'BRL' }}</div>
            @if (expenseVariation(); as change) {
              <div class="hint"><span [class.negative]="change.value > 0" [class.positive]="change.value < 0">{{ change.text }}</span> vs. {{ previousLabel() }}</div>
            } @else {
              <div class="hint">Sem mês anterior para comparar</div>
            }
          </div>

          <div class="metric" [pTooltip]="topCategory()?.name ?? ''">
            <div class="label">Maior categoria</div>
            <div class="value">{{ topCategory()?.name ?? '-' }}</div>
            <div class="hint">{{ topCategory() ? topCategory()!.hint : 'Sem despesas neste mês' }}</div>
          </div>
        </div>

        <div class="insights">
          <span>Comprometimento no mês anterior: <strong>{{ previousText() }}</strong></span>
          <span>Mês mais caro: <strong>{{ peakText() }}</strong></span>
          <span>Média: <strong>{{ averageText() }}</strong></span>
          <span>Aportes do mês: <strong>{{ investmentText() }}</strong></span>
        </div>
      </p-card>

      <div class="views">
        <p-selectbutton [options]="viewOptions" optionLabel="label" optionValue="value" [ngModel]="view()" (ngModelChange)="setView($event)" [allowEmpty]="false" aria-label="Visão dos gráficos" />
      </div>

      @switch (view()) {
        @case ('overview') {
          <div class="grid">
            <app-section-card class="wide" heading="Comprometimento da renda por mês">
              <p class="about">Parte da renda que vai para as contas em cada mês. Barras claras e tracejadas são a projeção pela média dos últimos 3 meses; a linha tracejada marca 100% da renda.</p>
              <div class="legend" aria-label="Faixas de comprometimento">
                <span><i class="dot good"></i>Até {{ warnLimit }}%: confortável</span>
                <span><i class="dot warn"></i>{{ warnLimit }}% a {{ highLimit }}%: atenção</span>
                <span><i class="dot high"></i>Acima de {{ highLimit }}%: alto</span>
              </div>
              <app-chart [option]="commitmentOption()" [height]="280" />
            </app-section-card>

            <app-section-card heading="Para onde vai a renda">
              <p class="about">Contas, aportes e o que sobra de cada mês. A linha é a receita: barra acima dela significa que o mês fechou no vermelho.</p>
              <app-chart [option]="allocationOption()" [height]="280" />
            </app-section-card>

            <app-section-card heading="Taxa de investimento">
              <p class="about">Parte da renda que vai para aportes em cada mês.</p>
              <app-chart [option]="investmentRateOption()" [height]="280" />
            </app-section-card>

            <app-section-card class="wide" heading="Saldo e projeção">
              <p class="about">Receitas menos contas e aportes. Meses futuros usam a média dos últimos 3 meses.</p>
              <app-chart [option]="balanceOption()" [height]="280" />
            </app-section-card>
          </div>
        }
        @case ('categories') {
          <div class="grid">
            <app-section-card heading="Peso de cada categoria nas contas">
              <p class="about">Como as contas de {{ selectedLabel() }} se dividem.</p>
              @if (categories().length === 0) {
                <p class="muted">Sem contas neste mês.</p>
              } @else {
                <app-chart [option]="shareOption()" [height]="300" />
              }
            </app-section-card>

            <app-section-card heading="Peso de cada categoria na renda">
              <p class="about">Quanto de cada R$ 100 recebidos vai para cada categoria.</p>
              @if (categories().length === 0) {
                <p class="muted">Sem contas neste mês.</p>
              } @else {
                <app-chart [option]="incomeShareOption()" [height]="300" />
              }
            </app-section-card>

            <app-section-card class="wide" heading="Categorias: mês em foco x média dos meses anteriores">
              @if (compareRows().length === 0) {
                <p class="muted">É preciso ao menos um mês anterior para comparar.</p>
              } @else {
                <p class="about">{{ compareNote() }}</p>
                <app-chart [option]="compareOption()" [height]="compareHeight()" />
              }
            </app-section-card>
          </div>
        }
        @case ('evolution') {
          <div class="grid">
            <app-section-card class="wide" heading="Categorias ao longo dos meses">
              <p class="about">Quanto cada categoria pesou nos últimos meses.</p>
              <app-chart [option]="stackedOption()" [height]="320" />
            </app-section-card>

            <app-section-card heading="Total investido acumulado">
              <p class="about">Aportes menos resgates, somados mês a mês.</p>
              <app-chart [option]="investedOption()" [height]="280" />
            </app-section-card>

            <app-section-card heading="Investido por instituição">
              <p class="about">Onde está o dinheiro investido hoje.</p>
              @if ((investments()?.byInstitution?.length ?? 0) === 0) {
                <p class="muted">Nenhum valor investido ainda.</p>
              } @else {
                <app-chart [option]="institutionOption()" [height]="280" />
              }
            </app-section-card>
          </div>
        }
      }
    } @else {
      <app-empty-state>Abra um mês em Controle mensal para ver os gráficos.</app-empty-state>
    }
  `
})
export class ChartsPage implements OnInit {
  private readonly monthsApi = inject(MonthsApi);
  private readonly investmentsApi = inject(InvestmentsApi);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly months = signal<MonthSummary[]>([]);
  protected readonly selected = signal<string | null>(null);
  protected readonly categories = signal<CategoryReportLine[]>([]);
  protected readonly history = signal<{ competence: string; lines: CategoryReportLine[] }[]>([]);
  protected readonly investments = signal<InvestmentSummary | null>(null);

  protected readonly points = computed(() => [...this.months()].sort((a, b) => a.competence.localeCompare(b.competence)).slice(-MAX_MONTHS));
  protected readonly latest = computed(() => this.points().at(-1) ?? null);
  protected readonly focus = computed(() => this.points().find((point) => point.competence === this.selected()) ?? this.latest());
  protected readonly previous = computed(() => {
    const index = this.points().findIndex((point) => point.competence === this.focus()?.competence);
    return index > 0 ? this.points()[index - 1] : null;
  });

  protected readonly warnLimit = WARN_LIMIT;
  protected readonly highLimit = HIGH_LIMIT;
  protected readonly viewOptions = [
    { label: 'Visão geral', value: 'overview' },
    { label: 'Categorias', value: 'categories' },
    { label: 'Evolução', value: 'evolution' }
  ];
  protected readonly view = signal<'overview' | 'categories' | 'evolution'>('overview');
  protected readonly balance = computed(() => (this.focus() ? this.focus()!.totals.incomePlanned - this.focus()!.totals.planned - this.focus()!.totals.investmentPlanned : 0));
  protected readonly investmentText = computed(() => {
    const totals = this.focus()?.totals;
    if (!totals || totals.investmentPlanned <= 0) {
      return 'nenhum aporte previsto';
    }

    const rate = investmentRate(totals.investmentPlanned, totals.incomePlanned);
    return `${compact(totals.investmentPlanned)}${rate === null ? '' : ` (${percentText(rate, 1)} da renda)`}`;
  });
  protected readonly focusIndex = computed(() => this.points().findIndex((point) => point.competence === this.focus()?.competence));
  protected readonly canGoBack = computed(() => this.focusIndex() > 0);
  protected readonly canGoForward = computed(() => this.focusIndex() >= 0 && this.focusIndex() < this.points().length - 1);
  protected readonly previousFullLabel = computed(() => (this.previous() ? competenceLabel(this.previous()!.competence) : ''));
  protected readonly levelText = computed(() => {
    const level = this.level();
    return level === 'good' ? 'Dentro do confortável: até 60% da renda' : level === 'warn' ? 'Atenção: entre 60% e 80% da renda' : 'Alto: acima de 80% da renda';
  });

  protected readonly selectedLabel = computed(() => (this.focus() ? competenceLabel(this.focus()!.competence) : ''));
  protected readonly previousLabel = computed(() => monthShort(this.previous()?.competence ?? ''));

  protected readonly monthOptions = computed<SelectOption<string>[]>(() =>
    [...this.points()].reverse().map((point) => ({ value: point.competence, label: competenceLabel(point.competence) }))
  );

  protected readonly commitment = computed(() => {
    const totals = this.focus()?.totals;
    return totals ? commitmentPercent(totals.planned, totals.incomePlanned) : null;
  });

  protected readonly level = computed(() => commitmentLevel(this.commitment() ?? 0));
  protected readonly barWidth = computed(() => Math.min(100, Math.round(this.commitment() ?? 0)));

  private readonly recent = computed(() => this.points().slice(-3));
  protected readonly averageSize = computed(() => this.recent().length);
  protected readonly expenseAverage = computed(() => average(this.recent().map((point) => point.totals.planned)));

  protected readonly expenseVariation = computed(() => {
    const current = this.focus();
    const previous = this.previous();
    if (!current || !previous) {
      return null;
    }

    const change = variation(current.totals.planned, previous.totals.planned);
    if (change === null) {
      return null;
    }

    const sign = change > 0 ? '+' : '';
    return { value: change, text: `${sign}${change.toFixed(1).replace('.', ',')}%` };
  });

  protected readonly previousText = computed(() => {
    const previous = this.previous();
    const current = this.commitment();
    if (!previous || current === null) {
      return 'Sem mês anterior';
    }

    const before = commitmentPercent(previous.totals.planned, previous.totals.incomePlanned);
    if (before === null) {
      return `${monthShort(previous.competence)}: sem receitas`;
    }

    return `${percentText(before)} em ${monthShort(previous.competence)}`;
  });

  private readonly peak = computed(() => this.points().reduce<MonthSummary | null>((top, point) => (top === null || point.totals.planned > top.totals.planned ? point : top), null));

  protected readonly peakText = computed(() => {
    const top = this.peak();
    if (!top) {
      return '-';
    }

    const value = commitmentPercent(top.totals.planned, top.totals.incomePlanned);
    return `${monthShort(top.competence)}: ${compact(top.totals.planned)}${value === null ? '' : ` (${percentText(value)} da renda)`}`;
  });

  protected readonly averageText = computed(() => {
    const values = this.recent()
      .map((point) => commitmentPercent(point.totals.planned, point.totals.incomePlanned))
      .filter((value): value is number => value !== null);
    return values.length === 0 ? '-' : `${percentText(average(values))} nos últimos ${values.length} meses`;
  });

  protected readonly topCategory = computed(() => {
    const lines = this.categories();
    const total = lines.reduce((sum, line) => sum + line.planned, 0);
    const income = this.focus()?.totals.incomePlanned ?? 0;
    const top = [...lines].sort((a, b) => b.planned - a.planned)[0];
    if (!top || top.planned <= 0) {
      return null;
    }

    return { name: top.billCategoryName, hint: `${percentText(share(top.planned, total))} das despesas · ${percentText(share(top.planned, income))} da renda` };
  });

  protected readonly shareOption = computed<EChartsCoreOption>(() => {
    const lines = this.categories().filter((line) => line.planned > 0);
    const total = lines.reduce((sum, line) => sum + line.planned, 0);
    return {
      tooltip: { trigger: 'item', formatter: (item: { name: string; value: number; percent: number }) => `${item.name}: ${money(item.value)} (${percentText(item.percent, 1)} das despesas)` },
      title: { text: compact(total), subtext: 'despesas previstas', left: 'center', top: '42%', textStyle: { fontSize: 17 } },
      series: [
        {
          type: 'pie',
          radius: ['46%', '70%'],
          center: ['50%', '50%'],
          avoidLabelOverlap: true,
          itemStyle: { borderRadius: 4, borderColor: 'transparent', borderWidth: 2 },
          label: { show: true, formatter: (item: { name: string; percent: number }) => `${item.name}\n${percentText(item.percent)}`, fontSize: 12 },
          labelLine: { length: 10, length2: 8 },
          data: lines.map((line) => ({ name: line.billCategoryName, value: line.planned, itemStyle: { color: categoryColor(line.billCategoryId) } }))
        }
      ]
    };
  });

  protected readonly incomeShareOption = computed<EChartsCoreOption>(() => {
    const income = this.focus()?.totals.incomePlanned ?? 0;
    const lines = this.categories().filter((line) => line.planned > 0).sort((a, b) => a.planned - b.planned);
    return {
      grid: { left: 120, right: 56, top: 16, bottom: 24 },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (items: { name: string; dataIndex: number }[]) => {
        const line = lines[items[0].dataIndex];
        return `${line.billCategoryName}: ${money(line.planned)} (${percentText(share(line.planned, income), 1)} da renda)`;
      } },
      xAxis: { type: 'value', axisLabel: { formatter: (value: number) => `${value}%` } },
      yAxis: { type: 'category', data: lines.map((line) => line.billCategoryName) },
      series: [{ type: 'bar', barMaxWidth: 18, label: { show: true, position: 'right', formatter: (item: { value: number }) => percentText(item.value), fontSize: 12 }, data: lines.map((line) => ({ value: Number(share(line.planned, income).toFixed(1)), itemStyle: { color: categoryColor(line.billCategoryId) } })) }]
    };
  });

  private readonly projection = computed(() => {
    const recent = this.recent();
    return {
      income: average(recent.map((point) => point.totals.incomePlanned)),
      planned: average(recent.map((point) => point.totals.planned)),
      investment: average(recent.map((point) => point.totals.investmentPlanned))
    };
  });

  protected readonly commitmentOption = computed<EChartsCoreOption>(() => {
    const points = this.points();
    const latest = this.latest();
    const colors = chartColors();
    const future = latest ? nextCompetences(latest.competence, PROJECTION_MONTHS) : [];
    const projection = this.projection();
    const projectedValue = commitmentPercent(projection.planned, projection.income);
    const labels = [...points.map((point) => monthShort(point.competence)), ...future.map(monthShort)];
    const real = [
      ...points.map((point) => {
        const value = commitmentPercent(point.totals.planned, point.totals.incomePlanned) ?? 0;
        return { value: Number(value.toFixed(1)), itemStyle: { color: levelColor(commitmentPercent(point.totals.planned, point.totals.incomePlanned), colors.error) } };
      }),
      ...future.map(() => null)
    ];
    const projectedColor = levelColor(projectedValue, colors.error);
    const projected = [...points.map(() => null), ...future.map(() => (projectedValue === null ? null : { value: Number(projectedValue.toFixed(1)), itemStyle: { color: projectedColor, borderColor: projectedColor } }))];
    return {
      grid: { left: 48, right: 16, top: 44, bottom: 28 },
      legend: { show: false },
      tooltip: { trigger: 'axis', formatter: (items: { dataIndex: number }[]) => {
        const index = items[0].dataIndex;
        if (index >= points.length) {
          return `${labels[index]} (projeção): ${projectedValue === null ? '-' : percentText(projectedValue, 1)}<br/>Média dos últimos 3 meses`;
        }

        const point = points[index];
        const value = commitmentPercent(point.totals.planned, point.totals.incomePlanned);
        return `${monthShort(point.competence)}: ${value === null ? 'sem receitas' : percentText(value, 1)}<br/>Contas ${money(point.totals.planned)} · Receitas ${money(point.totals.incomePlanned)}`;
      } },
      xAxis: { type: 'category', data: labels },
      yAxis: { type: 'value', max: (value: { max: number }) => Math.max(110, Math.ceil((value.max * 1.15) / 10) * 10), axisLabel: { formatter: (value: number) => `${value}%` } },
      series: [
        {
          name: 'Real',
          type: 'bar',
          barMaxWidth: 40,
          barGap: '-100%',
          label: { show: true, position: 'top', formatter: (item: { value: number }) => percentText(item.value), fontSize: 11 },
          markLine: { silent: true, symbol: 'none', label: { show: false }, lineStyle: { color: colors.error, type: 'dashed' }, data: [{ yAxis: 100 }] },
          data: real
        },
        {
          name: 'Projeção',
          type: 'bar',
          barMaxWidth: 40,
          barGap: '-100%',
          itemStyle: { opacity: 0.4, borderWidth: 1, borderType: 'dashed' },
          label: { show: true, position: 'top', formatter: (item: { value: number }) => percentText(item.value), fontSize: 11 },
          data: projected
        }
      ]
    };
  });

  protected readonly compareRows = computed(() => {
    const focus = this.focus();
    const others = this.history().filter((month) => month.competence !== focus?.competence);
    if (!focus || others.length === 0) {
      return [];
    }

    const names = [...new Set([...this.categories().map((line) => line.billCategoryName), ...others.flatMap((month) => month.lines.map((line) => line.billCategoryName))])];
    return names
      .map((name) => {
        const current = this.categories().find((line) => line.billCategoryName === name)?.planned ?? 0;
        const mean = others.reduce((total, month) => total + (month.lines.find((line) => line.billCategoryName === name)?.planned ?? 0), 0) / others.length;
        return { name, current, mean };
      })
      .filter((row) => row.current > 0 || row.mean > 0)
      .sort((a, b) => a.current - b.current);
  });

  protected readonly compareHeight = computed(() => Math.max(260, 70 + this.compareRows().length * 56));

  protected readonly compareNote = computed(() => {
    const rows = this.compareRows();
    if (rows.length === 0) {
      return '';
    }

    const up = [...rows].sort((a, b) => b.current - b.mean - (a.current - a.mean))[0];
    const down = [...rows].sort((a, b) => a.current - a.mean - (b.current - b.mean))[0];
    const parts: string[] = [];
    if (up.current - up.mean > 0.5) {
      parts.push(`Maior aumento: ${up.name} (+${compact(up.current - up.mean)}${up.mean > 0 ? `, +${percentText(((up.current - up.mean) / up.mean) * 100)}` : ''})`);
    }

    if (down.mean - down.current > 0.5) {
      parts.push(`Maior redução: ${down.name} (-${compact(down.mean - down.current)})`);
    }

    return parts.length === 0 ? 'Sem variações relevantes em relação à média dos meses anteriores.' : parts.join(' · ');
  });

  protected readonly compareOption = computed<EChartsCoreOption>(() => {
    const rows = this.compareRows();
    return {
      grid: { left: 120, right: 72, top: 36, bottom: 24 },
      legend: { top: 0, right: 0 },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: money },
      xAxis: { type: 'value', axisLabel: { formatter: (value: number) => compact(value) } },
      yAxis: { type: 'category', data: rows.map((row) => row.name) },
      series: [
        { name: 'Mês em foco', type: 'bar', barMaxWidth: 16, label: { show: true, position: 'right', fontSize: 11, formatter: (item: { value: number }) => compact(item.value) }, data: rows.map((row) => row.current) },
        { name: 'Média dos meses anteriores', type: 'bar', barMaxWidth: 16, label: { show: true, position: 'right', fontSize: 11, formatter: (item: { value: number }) => compact(item.value) }, data: rows.map((row) => Number(row.mean.toFixed(2))) }
      ]
    };
  });

  protected readonly allocationOption = computed<EChartsCoreOption>(() => {
    const points = this.points();
    const colors = chartColors();
    return {
      grid: { left: 64, right: 16, top: 40, bottom: 28 },
      legend: { top: 0, right: 0 },
      tooltip: { trigger: 'axis', valueFormatter: money },
      xAxis: { type: 'category', data: points.map((point) => monthShort(point.competence)) },
      yAxis: { type: 'value', axisLabel: { formatter: (value: number) => compact(value) } },
      series: [
        { name: 'Contas', type: 'bar', stack: 'renda', barMaxWidth: 36, data: points.map((point) => point.totals.planned) },
        { name: 'Aportes', type: 'bar', stack: 'renda', barMaxWidth: 36, itemStyle: { color: colors.palette[2] }, data: points.map((point) => point.totals.investmentPlanned) },
        { name: 'Sobra', type: 'bar', stack: 'renda', barMaxWidth: 36, itemStyle: { color: colors.palette[1], opacity: 0.45 }, data: points.map((point) => Math.max(0, point.totals.incomePlanned - point.totals.planned - point.totals.investmentPlanned)) },
        { name: 'Receitas', type: 'line', symbolSize: 7, lineStyle: { width: 2, type: 'dashed' }, itemStyle: { color: colors.text }, data: points.map((point) => point.totals.incomePlanned) }
      ]
    };
  });

  protected readonly investmentRateOption = computed<EChartsCoreOption>(() => {
    const points = this.points();
    const colors = chartColors();
    return {
      grid: { left: 48, right: 16, top: 28, bottom: 28 },
      tooltip: { trigger: 'axis', formatter: (items: { dataIndex: number }[]) => {
        const point = points[items[0].dataIndex];
        const rate = investmentRate(point.totals.investmentPlanned, point.totals.incomePlanned);
        return `${monthShort(point.competence)}: ${rate === null ? 'sem receitas' : percentText(rate, 1)}<br/>Aportes ${money(point.totals.investmentPlanned)} · Receitas ${money(point.totals.incomePlanned)}`;
      } },
      xAxis: { type: 'category', data: points.map((point) => monthShort(point.competence)) },
      yAxis: { type: 'value', axisLabel: { formatter: (value: number) => `${value}%` } },
      series: [
        {
          name: 'Taxa de investimento',
          type: 'bar',
          barMaxWidth: 36,
          itemStyle: { color: colors.palette[2] },
          label: { show: true, position: 'top', fontSize: 11, formatter: (item: { value: number }) => (item.value > 0 ? percentText(item.value) : '') },
          data: points.map((point) => Number((investmentRate(point.totals.investmentPlanned, point.totals.incomePlanned) ?? 0).toFixed(1)))
        }
      ]
    };
  });

  protected readonly investedOption = computed<EChartsCoreOption>(() => {
    const ordered = [...this.months()].sort((a, b) => a.competence.localeCompare(b.competence));
    const openings = openingDeltas(ordered.map((month) => month.competence), this.investments()?.openings ?? []);
    const accumulated = runningTotals(ordered.map((month, index) => month.totals.invested - month.totals.withdrawn + openings[index]));
    const visible = ordered.slice(-MAX_MONTHS);
    const values = accumulated.slice(-MAX_MONTHS);
    const colors = chartColors();
    return {
      grid: { left: 64, right: 24, top: 28, bottom: 28 },
      tooltip: { trigger: 'axis', valueFormatter: money },
      xAxis: { type: 'category', boundaryGap: false, data: visible.map((month) => monthShort(month.competence)) },
      yAxis: { type: 'value', axisLabel: { formatter: (value: number) => compact(value) } },
      series: [
        {
          name: 'Total investido',
          type: 'line',
          symbolSize: 7,
          lineStyle: { width: 2.5 },
          itemStyle: { color: colors.palette[2] },
          areaStyle: { opacity: 0.14 },
          label: { show: true, position: 'top', fontSize: 11, formatter: (item: { dataIndex: number; value: number }) => (item.dataIndex === values.length - 1 ? compact(item.value) : '') },
          data: values
        }
      ]
    };
  });

  protected readonly institutionOption = computed<EChartsCoreOption>(() => {
    const items = this.investments()?.byInstitution ?? [];
    const total = items.reduce((sum, item) => sum + item.total, 0);
    return {
      tooltip: { trigger: 'item', formatter: (item: { name: string; value: number; percent: number }) => `${item.name}: ${money(item.value)} (${percentText(item.percent, 1)})` },
      title: { text: compact(total), subtext: 'total investido', left: 'center', top: '40%', textStyle: { fontSize: 17 } },
      series: [
        {
          type: 'pie',
          radius: ['46%', '70%'],
          center: ['50%', '50%'],
          itemStyle: { borderRadius: 4, borderColor: 'transparent', borderWidth: 2 },
          label: { show: true, formatter: (item: { name: string; percent: number }) => `${item.name}\n${percentText(item.percent)}`, fontSize: 12 },
          labelLine: { length: 10, length2: 8 },
          data: items.map((item) => ({ name: item.institution, value: item.total }))
        }
      ]
    };
  });

  protected readonly balanceOption = computed<EChartsCoreOption>(() => {
    const points = this.points();
    const latest = this.latest();
    const colors = chartColors();
    const future = latest ? nextCompetences(latest.competence, PROJECTION_MONTHS) : [];
    const projection = this.projection();
    const expected = (point: MonthSummary) => point.totals.incomePlanned - point.totals.planned - point.totals.investmentPlanned;
    const projectedBalance = projection.income - projection.planned - projection.investment;
    const labels = [...points.map((point) => monthShort(point.competence)), ...future.map(monthShort)];
    const actual: (number | null)[] = [...points.map(expected), ...future.map(() => null)];
    const projected: (number | null)[] = [...points.map(() => null), ...future.map(() => projectedBalance)];
    if (points.length > 0 && latest) {
      projected[points.length - 1] = expected(latest);
    }

    return {
      grid: { left: 64, right: 64, top: 44, bottom: 28 },
      legend: { top: 0, right: 0 },
      tooltip: { trigger: 'axis', valueFormatter: money },
      xAxis: { type: 'category', boundaryGap: false, data: labels },
      yAxis: { type: 'value', axisLabel: { formatter: (value: number) => compact(value) } },
      series: [
        {
          name: 'Saldo',
          type: 'line',
          smooth: false,
          symbolSize: 7,
          data: actual,
          areaStyle: { opacity: 0.12 },
          lineStyle: { width: 2.5 },
          label: { show: true, position: 'top', fontSize: 11, formatter: (item: { dataIndex: number; value: number }) => (item.dataIndex === points.length - 1 ? compact(item.value) : '') },
          markLine: { silent: true, symbol: 'none', label: { show: false }, lineStyle: { color: colors.error, type: 'dashed' }, data: [{ yAxis: 0 }] }
        },
        {
          name: 'Projeção',
          type: 'line',
          smooth: false,
          symbolSize: 6,
          data: projected,
          lineStyle: { width: 2, type: 'dashed' },
          itemStyle: { color: colors.palette[2] },
          label: { show: true, position: 'top', fontSize: 11, formatter: (item: { dataIndex: number; value: number }) => (item.dataIndex === labels.length - 1 ? compact(item.value) : '') }
        }
      ]
    };
  });

  protected readonly stackedOption = computed<EChartsCoreOption>(() => {
    const history = this.history();
    const names = [...new Set(history.flatMap((month) => month.lines.map((line) => line.billCategoryName)))];
    return {
      grid: { left: 64, right: 16, top: 40, bottom: 28 },
      legend: { top: 0, right: 0, type: 'scroll' },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: money },
      xAxis: { type: 'category', data: history.map((month) => monthShort(month.competence)) },
      yAxis: { type: 'value', axisLabel: { formatter: (value: number) => compact(value) } },
      series: names.map((name) => ({
        name,
        type: 'bar',
        stack: 'total',
        barMaxWidth: 36,
        itemStyle: { color: categoryColor(history.flatMap((month) => month.lines).find((line) => line.billCategoryName === name)?.billCategoryId ?? 0) },
        data: history.map((month) => month.lines.find((line) => line.billCategoryName === name)?.planned ?? 0)
      }))
    };
  });

  async ngOnInit(): Promise<void> {
    try {
      const months = await firstValueFrom(this.monthsApi.list());
      this.months.set(months);
      const latest = this.latest();
      if (latest) {
        const recent = this.points().slice(-CATEGORY_MONTHS);
        const lines = await Promise.all(recent.map((point) => firstValueFrom(this.monthsApi.categories(point.competence))));
        this.history.set(recent.map((point, index) => ({ competence: point.competence, lines: expenseOnly(lines[index]) })));
        this.investments.set(await firstValueFrom(this.investmentsApi.summary()).catch(() => null));
        this.selected.set(latest.competence);
        const known = this.history().find((month) => month.competence === latest.competence);
        this.categories.set(known ? known.lines : expenseOnly(await firstValueFrom(this.monthsApi.categories(latest.competence))));
      }
    } catch (failure) {
      this.error.set(apiErrorMessage(failure, 'Não foi possível carregar os gráficos.'));
    } finally {
      this.loading.set(false);
    }
  }

  protected setView(value: 'overview' | 'categories' | 'evolution'): void {
    this.view.set(value);
  }

  protected async step(delta: number): Promise<void> {
    const target = this.points()[this.focusIndex() + delta];
    if (target) {
      await this.selectMonth(target.competence);
    }
  }

  protected percent(value: number): string {
    return percentText(value);
  }

  protected async selectMonth(competence: string | null): Promise<void> {
    if (!competence) {
      return;
    }

    this.selected.set(competence);
    try {
      this.categories.set(expenseOnly(await firstValueFrom(this.monthsApi.categories(competence))));
    } catch (failure) {
      this.error.set(apiErrorMessage(failure));
    }
  }
}
