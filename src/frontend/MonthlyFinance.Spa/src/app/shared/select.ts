import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FloatLabel } from 'primeng/floatlabel';
import { Select as PrimeSelect } from 'primeng/select';

export interface SelectOption<T> {
  value: T;
  label: string;
  meta?: string;
  disabled?: boolean;
}

const SEARCH_THRESHOLD = 7;

@Component({
  selector: 'app-select',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class.compact]': 'compact()' },
  imports: [FormsModule, FloatLabel, PrimeSelect],
  styles: `
    app-select {
      display: block;
      margin-bottom: 18px;
    }

    app-select.compact {
      margin-bottom: 0;
    }

    app-select p-floatlabel {
      display: block;
    }

    app-select .p-select {
      width: 100%;
    }

    app-select .p-select-label {
      min-height: 1.5em;
    }

    .select-meta {
      margin-left: 8px;
      font-size: 12px;
      color: var(--app-on-surface-variant);
    }

    .select-meta::before {
      content: '·';
      margin-right: 6px;
    }

    app-select .select-hint {
      display: block;
      margin: 4px 2px 0;
      font-size: 11px;
      color: var(--app-on-surface-variant);
    }
  `,
  template: `
    <p-floatlabel variant="on">
      <p-select
        [inputId]="id() ?? undefined"
        [options]="options()"
        optionLabel="label"
        optionValue="value"
        optionDisabled="disabled"
        [ngModel]="value()"
        (ngModelChange)="value.set($event)"
        [filter]="showSearch()"
        filterBy="label"
        [placeholder]="label() ? blank : placeholder()"
        [disabled]="disabled()"
        [ariaLabel]="ariaLabel() ?? undefined"
        [class]="styleClass()"
        appendTo="body"
      >
        <ng-template #item let-option>
          {{ option.label }}
          @if (option.meta) {
            <small class="select-meta">{{ option.meta }}</small>
          }
        </ng-template>
      </p-select>
      @if (label()) {
        <label [attr.for]="id()">{{ label() }}</label>
      }
    </p-floatlabel>
    @if (hint()) {
      <small class="select-hint">{{ hint() }}</small>
    }
  `
})
export class Select<T> {
  readonly options = input<SelectOption<T>[]>([]);
  readonly value = model<T | null>(null);
  readonly label = input('');
  readonly hint = input('');
  readonly placeholder = input('Selecione...');
  readonly disabled = input(false);
  readonly searchable = input<boolean | undefined>(undefined);
  readonly compact = input(false);
  readonly id = input<string | null>(null);
  readonly ariaLabel = input<string | null>(null);
  readonly styleClass = input('');

  protected readonly blank = '\u00a0';
  protected readonly showSearch = computed(() => this.searchable() ?? this.options().length > SEARCH_THRESHOLD);
}
