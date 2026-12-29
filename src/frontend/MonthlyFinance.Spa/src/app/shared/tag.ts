import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Tag as PrimeTag } from 'primeng/tag';

export type TagColor = 'teal' | 'teal-2' | 'steel' | 'steel-2' | 'violet' | 'terracotta' | 'slate' | 'amber' | 'olive' | 'rose';

type Severity = 'success' | 'info' | 'warn' | 'danger' | 'secondary' | 'contrast';

const SEVERITY: Record<TagColor, Severity> = {
  teal: 'success',
  'teal-2': 'success',
  steel: 'info',
  'steel-2': 'info',
  violet: 'contrast',
  terracotta: 'warn',
  slate: 'secondary',
  amber: 'warn',
  olive: 'warn',
  rose: 'danger'
};

@Component({
  selector: 'app-tag',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PrimeTag],
  template: `<p-tag [value]="text()" [severity]="severity()" />`
})
export class Tag {
  readonly color = input<TagColor>('slate');
  readonly text = input('');

  protected readonly severity = computed(() => SEVERITY[this.color()]);
}
