import { CurrencyPipe } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import type { EChartsCoreOption } from 'echarts/core';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '../../core/api-error';
import { average, commitmentLevel, commitmentPercent, monthShort, nextCompetences, share, variation } from '../../core/charts-rules';
import { competenceLabel, today } from '../../core/competence-rules';
import { CategoryReportLine, MonthSummary } from '../../core/models';
import { MonthsApi } from '../../core/months.api';
import { Alert } from '../../shared/alert';
import { Chart, chartColors } from '../../shared/chart';
import { EmptyState } from '../../shared/empty-state';
import { PageBar } from '../../shared/page-bar';
import { SectionCard } from '../../shared/section-card';
import { Select, SelectOption } from '../../shared/select';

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

function percentText(value: number, digits = 0): string {
  return `${value.toFixed(digits).replace('.', ',')}%`;
}

@Component({
  selector: 'app-charts-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CurrencyPipe, MatCardModule, MatProgressBarModule, MatTooltipModule, Alert, Chart, EmptyState, PageBar, SectionCard, Select],
  styles: `
    .hero {
      display: grid;
      grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
      gap: 24px;
      margin-bottom: 12px;
      padding: 16px 20px;
    }

    .hero-title {
      font-size: 13px;
      color: var(--mat-sys-on-surface-variant);
    }

    .hero-percent {
      display: flex;
      align-items: baseline;
      gap: 12px;
      margin: 2px 0 8px;
    }

    .hero-percent strong {
      font-size: 52px;
      font-weight: 700;
      letter-spacing: -2px;
      line-height: 1;
    }

    .hero-percent span {
      font-size: 14px;
      color: var(--mat-sys-on-surface-variant);
    }

    .bar {
      display: block;
      height: 10px;
      border-radius: 5px;
      background: var(--mat-sys-surface-container-highest);
      overflow: hidden;
    }

    .bar i {
      display: block;
      height: 100%;
      border-radius: 5px;
    }

    .good {
      color: light-dark(#15803d, #4ade80);
    }

    .warn {
      color: light-dark(#b45309, #fbbf24);
    }

    .high {
      color: var(--mat-sys-error);
    }

    i.good {
      background: light-dark(#15803d, #4ade80);
    }

    i.warn {
      background: light-dark(#d97706, #fbbf24);
    }

    i.high {
      background: var(--mat-sys-error);
    }

    .hero-line {
      margin-top: 8px;
      font-size: 13px;
    }

    .facts {
      display: grid;
      align-content: center;
      gap: 10px;
      padding-left: 24px;
      border-left: 1px solid var(--mat-sys-outline-variant);
    }

    .fact .label,
    .kpi .label {
      font-size: 12px;
      color: var(--mat-sys-on-surface-variant);
    }

    .fact .value {
      font-size: 15px;
      font-weight: 600;
    }

    .kpis {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 10px;
      margin-bottom: 12px;
    }

    .kpi {
      justify-content: center;
      min-height: 78px;
      padding: 10px 14px;
    }

    .kpi .value {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: 20px;
      font-weight: 650;
      letter-spacing: -0.3px;
      line-height: 1.3;
    }

    .kpi .hint,
    .hint {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: 11.5px;
      color: var(--mat-sys-on-surface-variant);
    }

    .grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }

    .wide {
      grid-column: 1 / -1;
    }

    .picker {
      width: 170px;
    }

    .negative {
      color: var(--mat-sys-error);
    }

    .positive {
      color: light-dark(#15803d, #4ade80);
    }

    .muted {
      margin: 0;
      padding: 16px 0;
      color: var(--mat-sys-on-surface-variant);
    }

    @media (max-width: 1100px) {
      .kpis {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 900px) {
      .hero,
      .grid {
        grid-template-columns: minmax(0, 1fr);
      }

      .facts {
        padding-left: 0;
        border-left: 0;
      }
    }
  `,
  template: `
    <app-page-bar heading="Gráficos" subtitle="Comprometimento da renda e comparativos">
      @if (points().length > 0) {
        <app-select class="picker" [compact]="true" label="Mês em foco" [options]="monthOptions()" [value]="selected()" (valueChange)="selectMonth($event)" />
      }
    </app-page-bar>

    @if (error(); as message) {
      <app-alert kind="error">{{ message }}</app-alert>
    }

    @if (loading()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    } @else if (focus(); as current) {
      <mat-card appearance="outlined" class="hero">
        <div>
          <div class="hero-title">Comprometimento da renda em {{ selectedLabel() }}</div>
          @if (commitment(); as value) {
            <div class="hero-percent">
              <strong [class]="level()">{{ percent(value) }}</strong>
              <span>da renda prevista vai para contas</span>
            </div>
            <span class="bar" role="progressbar" aria-label="Comprometimento da renda" aria-valuemin="0" aria-valuemax="100" [attr.aria-valuenow]="barWidth()"><i [class]="level()" [style.width.%]="barWidth()"></i></span>
            <div class="hero-line">
              Receber <strong>{{ current.totals.incomePlanned | currency: 'BRL' }}</strong> · Contas <strong>{{ current.totals.planned | currency: 'BRL' }}</strong> ·
              @if (current.totals.incomePlanned - current.totals.planned >= 0) {
                Sobra <strong class="positive">{{ current.totals.incomePlanned - current.totals.planned | currency: 'BRL' }}</strong>
              } @else {
                Falta <strong class="negative">{{ current.totals.planned - current.totals.incomePlanned | currency: 'BRL' }}</strong>
              }
            </div>
          } @else {
            <div class="hero-percent"><strong>-</strong><span>Sem receitas previstas neste mês</span></div>
            <div class="hero-line">Cadastre as receitas do mês para ver o comprometimento.</div>
          }
        </div>
        <div class="facts">
          <div class="fact">
            <div class="label">Em relação ao mês anterior</div>
            <div class="value">{{ previousText() }}</div>
          </div>
          <div class="fact">
            <div class="label">Mês de maior custo</div>
            <div class="value">{{ peakText() }}</div>
          </div>
          <div class="fact">
            <div class="label">Comprometimento médio</div>
            <div class="value">{{ averageText() }}</div>
          </div>
        </div>
      </mat-card>

      <div class="kpis">
        <mat-card appearance="outlined" class="kpi">
          <div class="label">Despesas previstas</div>
          <div class="value">{{ current.totals.planned | currency: 'BRL' }}</div>
          <div class="hint">Média dos últimos {{ averageSize() }} meses: {{ expenseAverage() | currency: 'BRL' }}</div>
        </mat-card>
        <mat-card appearance="outlined" class="kpi">
          <div class="label">Variação das despesas</div>
          @if (expenseVariation(); as change) {
            <div class="value" [class.negative]="change.value > 0" [class.positive]="change.value < 0">{{ change.text }}</div>
            <div class="hint">Comparado a {{ previousLabel() }}</div>
          } @else {
            <div class="value">-</div>
            <div class="hint">Sem mês anterior para comparar</div>
          }
        </mat-card>
        <mat-card appearance="outlined" class="kpi" [matTooltip]="topCategory()?.name ?? ''">
          <div class="label">Maior categoria</div>
          <div class="value">{{ topCategory()?.name ?? '-' }}</div>
          <div class="hint">{{ topCategory() ? topCategory()!.hint : 'Sem despesas neste mês' }}</div>
        </mat-card>
        <mat-card appearance="outlined" class="kpi">
          <div class="label">Balanço esperado</div>
          <div class="value" [class.negative]="current.totals.incomePlanned - current.totals.planned < 0">{{ current.totals.incomePlanned - current.totals.planned | currency: 'BRL' }}</div>
          <div class="hint">Receitas - despesas previstas</div>
        </mat-card>
      </div>

      <div class="grid">
        <app-section-card heading="Quanto cada categoria representa das despesas">
          @if (categories().length === 0) {
            <p class="muted">Sem despesas neste mês.</p>
          } @else {
            <app-chart [option]="shareOption()" [height]="300" />
          }
        </app-section-card>

        <app-section-card heading="Quanto cada categoria pesa na renda">
          @if (categories().length === 0) {
            <p class="muted">Sem despesas neste mês.</p>
          } @else {
            <app-chart [option]="incomeShareOption()" [height]="300" />
          }
        </app-section-card>

        <app-section-card class="wide" heading="Comprometimento da renda por mês">
          <app-chart [option]="commitmentOption()" [height]="280" />
          <p class="hint muted">Em vermelho, o mês de maior custo. Barras claras: projeção dos próximos meses pela média dos últimos 3. A linha tracejada marca 100% da renda.</p>
        </app-section-card>

        <app-section-card class="wide" heading="Categorias: mês em foco x média dos meses anteriores">
          @if (compareRows().length === 0) {
            <p class="muted">É preciso ao menos um mês anterior para comparar.</p>
          } @else {
            <app-chart [option]="compareOption()" [height]="compareHeight()" />
            <p class="hint muted">{{ compareNote() }}</p>
          }
        </app-section-card>

        <app-section-card heading="Receitas x despesas por mês">
          <app-chart [option]="flowOption()" [height]="280" />
        </app-section-card>

        <app-section-card heading="Balanço esperado e projeção">
          <app-chart [option]="balanceOption()" [height]="280" />
          <p class="hint muted">Meses futuros usam a média de receitas e despesas dos últimos 3 meses.</p>
        </app-section-card>

        <app-section-card class="wide" heading="Categorias ao longo dos meses">
          <app-chart [option]="stackedOption()" [height]="300" />
        </app-section-card>
      </div>
    } @else {
      <app-empty-state>Abra um mês em Controle mensal para ver os gráficos.</app-empty-state>
    }
  `
})
export class ChartsPage implements OnInit {
  private readonly monthsApi = inject(MonthsApi);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly months = signal<MonthSummary[]>([]);
  protected readonly selected = signal<string | null>(null);
  protected readonly categories = signal<CategoryReportLine[]>([]);
  protected readonly history = signal<{ competence: string; lines: CategoryReportLine[] }[]>([]);

  protected readonly points = computed(() => [...this.months()].sort((a, b) => a.competence.localeCompare(b.competence)).slice(-MAX_MONTHS));
  protected readonly latest = computed(() => this.points().at(-1) ?? null);
  protected readonly focus = computed(() => this.points().find((point) => point.competence === this.selected()) ?? this.latest());
  protected readonly previous = computed(() => {
    const index = this.points().findIndex((point) => point.competence === this.focus()?.competence);
    return index > 0 ? this.points()[index - 1] : null;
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

  private readonly currentKey = `${today().slice(0, 7)}-01`;

  private readonly recent = computed(() => {
    const upToNow = this.points().filter((point) => point.competence <= this.currentKey);
    return (upToNow.length > 0 ? upToNow : this.points()).slice(-3);
  });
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

    const diff = current - before;
    const sign = diff > 0 ? '+' : '';
    return `${sign}${diff.toFixed(1).replace('.', ',')} pontos (${monthShort(previous.competence)}: ${percentText(before)})`;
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
          data: lines.map((line) => ({ name: line.billCategoryName, value: line.planned }))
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
      series: [{ type: 'bar', barMaxWidth: 18, label: { show: true, position: 'right', formatter: (item: { value: number }) => percentText(item.value), fontSize: 12 }, data: lines.map((line) => Number(share(line.planned, income).toFixed(1))) }]
    };
  });

  private readonly projection = computed(() => {
    const recent = this.recent();
    return { income: average(recent.map((point) => point.totals.incomePlanned)), planned: average(recent.map((point) => point.totals.planned)) };
  });

  protected readonly commitmentOption = computed<EChartsCoreOption>(() => {
    const points = this.points();
    const latest = this.latest();
    const colors = chartColors();
    const top = this.peak();
    const future = latest ? nextCompetences(latest.competence, PROJECTION_MONTHS) : [];
    const projection = this.projection();
    const projectedValue = commitmentPercent(projection.planned, projection.income);
    const labels = [...points.map((point) => monthShort(point.competence)), ...future.map(monthShort)];
    const real = [
      ...points.map((point) => {
        const value = commitmentPercent(point.totals.planned, point.totals.incomePlanned) ?? 0;
        return { value: Number(value.toFixed(1)), itemStyle: point.competence === top?.competence ? { color: colors.error } : {} };
      }),
      ...future.map(() => null)
    ];
    const projected = [...points.map(() => null), ...future.map(() => (projectedValue === null ? null : Number(projectedValue.toFixed(1))))];
    return {
      grid: { left: 48, right: 16, top: 44, bottom: 28 },
      legend: { top: 0, right: 0 },
      tooltip: { trigger: 'axis', formatter: (items: { dataIndex: number }[]) => {
        const index = items[0].dataIndex;
        if (index >= points.length) {
          return `${labels[index]} (projeção): ${projectedValue === null ? '-' : percentText(projectedValue, 1)}<br/>Média dos últimos 3 meses`;
        }

        const point = points[index];
        const value = commitmentPercent(point.totals.planned, point.totals.incomePlanned);
        return `${monthShort(point.competence)}: ${value === null ? 'sem receitas' : percentText(value, 1)}<br/>Contas ${money(point.totals.planned)} · Receber ${money(point.totals.incomePlanned)}`;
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
          itemStyle: { opacity: 0.4, borderColor: colors.palette[0], borderWidth: 1, borderType: 'dashed' },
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

  protected readonly flowOption = computed<EChartsCoreOption>(() => {
    const points = this.points();
    return {
      grid: { left: 64, right: 16, top: 40, bottom: 28 },
      legend: { top: 0, right: 0 },
      tooltip: { trigger: 'axis', valueFormatter: money },
      xAxis: { type: 'category', data: points.map((point) => monthShort(point.competence)) },
      yAxis: { type: 'value', axisLabel: { formatter: (value: number) => compact(value) } },
      series: [
        { name: 'Receitas previstas', type: 'bar', barMaxWidth: 28, data: points.map((point) => point.totals.incomePlanned) },
        { name: 'Despesas previstas', type: 'bar', barMaxWidth: 28, data: points.map((point) => point.totals.planned) },
        { name: 'Pago', type: 'bar', barMaxWidth: 28, data: points.map((point) => point.totals.paid) }
      ]
    };
  });

  protected readonly balanceOption = computed<EChartsCoreOption>(() => {
    const points = this.points();
    const latest = this.latest();
    const colors = chartColors();
    const future = latest ? nextCompetences(latest.competence, PROJECTION_MONTHS) : [];
    const projection = this.projection();
    const expected = (point: MonthSummary) => point.totals.incomePlanned - point.totals.planned;
    const projectedBalance = projection.income - projection.planned;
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
          name: 'Balanço esperado',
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
        this.history.set(recent.map((point, index) => ({ competence: point.competence, lines: lines[index] })));
        const focus = this.points().find((point) => point.competence === this.currentKey) ?? latest;
        this.selected.set(focus.competence);
        const known = this.history().find((month) => month.competence === focus.competence);
        this.categories.set(known ? known.lines : await firstValueFrom(this.monthsApi.categories(focus.competence)));
      }
    } catch (failure) {
      this.error.set(apiErrorMessage(failure, 'Não foi possível carregar os gráficos.'));
    } finally {
      this.loading.set(false);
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
      this.categories.set(await firstValueFrom(this.monthsApi.categories(competence)));
    } catch (failure) {
      this.error.set(apiErrorMessage(failure));
    }
  }
}
