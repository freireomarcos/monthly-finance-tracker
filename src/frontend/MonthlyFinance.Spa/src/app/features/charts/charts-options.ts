import type { EChartsCoreOption } from 'echarts/core';
import { average, commitmentLevel, commitmentPercent, investmentRate, monthShort, nextCompetences, openingDeltas, runningTotals, share } from '../../core/charts-rules';
import { CategoryReportLine, InvestmentSummary, MonthSummary } from '../../core/models';
import { categoryColor, chartColors } from '../../shared/chart';

export const MAX_MONTHS = 12;
export const PROJECTION_MONTHS = 3;

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export interface ChartsData {
  months: MonthSummary[];
  points: MonthSummary[];
  latest: MonthSummary | null;
  focus: MonthSummary | null;
  categories: CategoryReportLine[];
  history: { competence: string; lines: CategoryReportLine[] }[];
  investments: InvestmentSummary | null;
  recent: MonthSummary[];
}

export function money(value: unknown): string {
  return brl.format(Number(value));
}

export function compact(value: number): string {
  return money(value).replace(',00', '');
}

export function percentText(value: number, digits = 0): string {
  return `${value.toFixed(digits).replace('.', ',')}%`;
}

export function expenseOnly(lines: CategoryReportLine[]): CategoryReportLine[] {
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

function projectionOf(recent: MonthSummary[]) {
  return {
    income: average(recent.map((point) => point.totals.incomePlanned)),
    planned: average(recent.map((point) => point.totals.planned)),
    investment: average(recent.map((point) => point.totals.investmentPlanned))
  };
}

export function compareRows(data: ChartsData) {
  const focus = data.focus;
  const others = data.history.filter((month) => month.competence !== focus?.competence);
  if (!focus || others.length === 0) {
    return [];
  }

  const names = [...new Set([...data.categories.map((line) => line.billCategoryName), ...others.flatMap((month) => month.lines.map((line) => line.billCategoryName))])];
  return names
    .map((name) => {
      const current = data.categories.find((line) => line.billCategoryName === name)?.planned ?? 0;
      const mean = others.reduce((total, month) => total + (month.lines.find((line) => line.billCategoryName === name)?.planned ?? 0), 0) / others.length;
      return { name, current, mean };
    })
    .filter((row) => row.current > 0 || row.mean > 0)
    .sort((a, b) => a.current - b.current);
}

export function shareOption(data: ChartsData): EChartsCoreOption {
  const lines = data.categories.filter((line) => line.planned > 0);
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
}

export function incomeShareOption(data: ChartsData): EChartsCoreOption {
  const income = data.focus?.totals.incomePlanned ?? 0;
  const lines = data.categories.filter((line) => line.planned > 0).sort((a, b) => a.planned - b.planned);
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
}

export function commitmentOption(data: ChartsData): EChartsCoreOption {
  const points = data.points;
  const latest = data.latest;
  const colors = chartColors();
  const future = latest ? nextCompetences(latest.competence, PROJECTION_MONTHS) : [];
  const projection = projectionOf(data.recent);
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
}

export function compareOption(data: ChartsData): EChartsCoreOption {
  const rows = compareRows(data);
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
}

export function allocationOption(data: ChartsData): EChartsCoreOption {
  const points = data.points;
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
}

export function investmentRateOption(data: ChartsData): EChartsCoreOption {
  const points = data.points;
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
}

export function investedOption(data: ChartsData): EChartsCoreOption {
  const ordered = [...data.months].sort((a, b) => a.competence.localeCompare(b.competence));
  const openings = openingDeltas(ordered.map((month) => month.competence), data.investments?.openings ?? []);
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
}

export function institutionOption(data: ChartsData): EChartsCoreOption {
  const items = data.investments?.byInstitution ?? [];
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
}

export function balanceOption(data: ChartsData): EChartsCoreOption {
  const points = data.points;
  const latest = data.latest;
  const colors = chartColors();
  const future = latest ? nextCompetences(latest.competence, PROJECTION_MONTHS) : [];
  const projection = projectionOf(data.recent);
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
}

export function stackedOption(data: ChartsData): EChartsCoreOption {
  const history = data.history;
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
}
