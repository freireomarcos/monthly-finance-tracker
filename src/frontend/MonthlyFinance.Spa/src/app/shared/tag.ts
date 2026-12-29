import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatChipsModule } from '@angular/material/chips';

export type TagColor = 'teal' | 'teal-2' | 'steel' | 'steel-2' | 'violet' | 'terracotta' | 'slate' | 'amber' | 'olive' | 'rose';

const FAMILY: Record<TagColor, string> = {
  teal: 'tertiary',
  'teal-2': 'tertiary',
  steel: 'secondary',
  'steel-2': 'primary',
  violet: 'primary',
  terracotta: 'warn',
  slate: 'neutral',
  amber: 'warn',
  olive: 'warn',
  rose: 'error'
};

@Component({
  selector: 'app-tag',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatChipsModule],
  template: `<mat-chip [class]="family()" disableRipple>{{ text() }}</mat-chip>`,
  styles: `
    mat-chip {
      --mat-chip-container-height: 22px;
      --mat-chip-container-shape-radius: 4px;
      --mat-chip-outline-width: 0;
      --mat-chip-label-text-size: 12px;
      --mat-chip-label-text-weight: 500;
    }

    mat-chip.secondary {
      --mat-chip-elevated-container-color: var(--mat-sys-secondary-container);
      --mat-chip-label-text-color: var(--mat-sys-on-secondary-container);
    }

    mat-chip.tertiary {
      --mat-chip-elevated-container-color: var(--mat-sys-tertiary-container);
      --mat-chip-label-text-color: var(--mat-sys-on-tertiary-container);
    }

    mat-chip.primary {
      --mat-chip-elevated-container-color: var(--mat-sys-primary-container);
      --mat-chip-label-text-color: var(--mat-sys-on-primary-container);
    }

    mat-chip.warn {
      --mat-chip-elevated-container-color: light-dark(#fef3c7, #3b2f0b);
      --mat-chip-label-text-color: light-dark(#92400e, #fbbf24);
    }

    mat-chip.error {
      --mat-chip-elevated-container-color: var(--mat-sys-error-container);
      --mat-chip-label-text-color: var(--mat-sys-on-error-container);
    }

    mat-chip.neutral {
      --mat-chip-elevated-container-color: var(--mat-sys-surface-container-high);
      --mat-chip-label-text-color: var(--mat-sys-on-surface-variant);
    }
  `
})
export class Tag {
  readonly color = input<TagColor>('slate');
  readonly text = input('');

  protected readonly family = computed(() => FAMILY[this.color()]);
}
