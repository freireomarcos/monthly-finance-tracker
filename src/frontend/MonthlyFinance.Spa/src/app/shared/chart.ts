import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import * as echarts from 'echarts/core';
import { BarChart, FunnelChart, LineChart, PieChart } from 'echarts/charts';
import { GridComponent, LegendComponent, MarkLineComponent, TitleComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import type { EChartsCoreOption } from 'echarts/core';
import { NgxEchartsDirective, provideEchartsCore } from 'ngx-echarts';
import { ThemeService } from '../core/theme.service';

echarts.use([BarChart, FunnelChart, LineChart, PieChart, GridComponent, LegendComponent, MarkLineComponent, TitleComponent, TooltipComponent, CanvasRenderer]);

export { echarts };

interface ChartColors {
  palette: string[];
  text: string;
  muted: string;
  line: string;
  surface: string;
  error: string;
}

function resolve(name: string, fallback: string): string {
  const probe = document.createElement('span');
  probe.style.color = `var(${name}, ${fallback})`;
  probe.style.display = 'none';
  document.body.appendChild(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value || fallback;
}

const CATEGORY_COLORS = ['#4E79A7', '#F28E2B', '#E15759', '#76B7B2', '#59A14F', '#EDC948', '#B07AA1', '#FF9DA7', '#9C755F', '#BAB0AC', '#86BCB6'];
const CATEGORY_COLORS_DARK = ['#7FA3C8', '#F8B070', '#EE8A8C', '#9BCFCB', '#7CBF74', '#F2D675', '#C79FBE', '#FFBDC3', '#BC9C88', '#CFC8C5', '#A9D2CE'];

/** Cor fixa por categoria (mesma regra do PDF): a mesma categoria tem sempre a mesma cor. */
export function categoryColor(categoryId: number): string {
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  const palette = dark ? CATEGORY_COLORS_DARK : CATEGORY_COLORS;
  return palette[(((categoryId - 1) % palette.length) + palette.length) % palette.length];
}

export function chartColors(): ChartColors {
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  return {
    palette: dark
      ? ['#4F6FA8', '#7FA1D8', '#2DD4BF', '#FBBF24', '#C4B5FD', '#FB7185', '#A5B4FC', '#94A3B8']
      : ['#2B416B', '#4F6FA8', '#0D9488', '#D97706', '#7C3AED', '#E11D48', '#6366F1', '#64748B'],
    text: resolve('--app-on-surface', dark ? '#E8ECF3' : '#111827'),
    muted: resolve('--app-on-surface-variant', dark ? '#AEB7C6' : '#4B5563'),
    line: resolve('--app-outline-variant', dark ? '#273244' : '#E2E6EC'),
    surface: resolve('--app-surface', dark ? '#131A24' : '#FFFFFF'),
    error: resolve('--app-error', dark ? '#FB7185' : '#E11D48')
  };
}

function asArray<T>(value: T | T[] | undefined): T[] {
  return value === undefined ? [] : Array.isArray(value) ? value : [value];
}

export function themed(option: EChartsCoreOption, colors: ChartColors): EChartsCoreOption {
  const source = option as Record<string, unknown>;
  const axis = (item: Record<string, unknown>) => ({
    ...item,
    axisLabel: { color: colors.muted, fontSize: 11, ...(item['axisLabel'] as object) },
    axisLine: { lineStyle: { color: colors.line }, ...(item['axisLine'] as object) },
    axisTick: { show: false },
    splitLine: { lineStyle: { color: colors.line, type: 'dashed' }, ...(item['splitLine'] as object) }
  });

  const result: Record<string, unknown> = {
    color: colors.palette,
    backgroundColor: 'transparent',
    animationDuration: 700,
    animationEasing: 'quadraticOut',
    animationDurationUpdate: 300,
    animationEasingUpdate: 'quadraticOut',
    textStyle: { fontFamily: 'Inter, system-ui, sans-serif', color: colors.muted },
    tooltip: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
      textStyle: { color: colors.text, fontSize: 12 },
      extraCssText: 'box-shadow: 0 4px 16px rgba(0,0,0,.12); border-radius: 8px;',
      ...(source['tooltip'] as object)
    },
    ...source
  };
  if (source['title']) {
    result['title'] = { ...(source['title'] as object), textStyle: { color: colors.text, fontFamily: 'Inter, system-ui, sans-serif', fontSize: 22, fontWeight: 600, ...((source['title'] as Record<string, unknown>)['textStyle'] as object) }, subtextStyle: { color: colors.muted, fontSize: 11, ...((source['title'] as Record<string, unknown>)['subtextStyle'] as object) } };
  }

  if (source['legend']) {
    result['legend'] = { textStyle: { color: colors.muted, fontSize: 12 }, icon: 'roundRect', itemWidth: 10, itemHeight: 10, ...(source['legend'] as object) };
  }

  if (source['series']) {
    result['series'] = asArray(source['series'] as Record<string, unknown>[]).map((item) => ({
      animationDelay: 0,
      animationDelayUpdate: 0,
      ...item,
      emphasis: { scale: false, focus: 'none', ...(item['emphasis'] as object) }
    }));
  }

  if (source['xAxis']) {
    result['xAxis'] = Array.isArray(source['xAxis']) ? asArray(source['xAxis'] as Record<string, unknown>[]).map(axis) : axis(source['xAxis'] as Record<string, unknown>);
  }

  if (source['yAxis']) {
    result['yAxis'] = Array.isArray(source['yAxis']) ? asArray(source['yAxis'] as Record<string, unknown>[]).map(axis) : axis(source['yAxis'] as Record<string, unknown>);
  }

  return result as EChartsCoreOption;
}

@Component({
  selector: 'app-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgxEchartsDirective],
  providers: [provideEchartsCore({ echarts })],
  template: `<div echarts [options]="merged()" [autoResize]="true" [style.height.px]="height()" (chartClick)="chartClick.emit($event)"></div>`,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
  `
})
export class Chart {
  private readonly theme = inject(ThemeService);

  readonly option = input.required<EChartsCoreOption>();
  readonly height = input(260);
  readonly chartClick = output<unknown>();

  protected readonly merged = computed(() => {
    this.theme.theme();
    return themed(this.option(), chartColors());
  });
}
