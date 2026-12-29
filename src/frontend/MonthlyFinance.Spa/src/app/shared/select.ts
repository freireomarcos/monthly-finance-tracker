import { ChangeDetectionStrategy, Component, computed, input, model, signal } from '@angular/core';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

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
  imports: [MatFormFieldModule, MatSelectModule, MatAutocompleteModule, MatInputModule],
  styles: `
    .select-meta {
      margin-left: 6px;
      font-size: 12px;
      color: var(--mat-sys-on-surface-variant);
    }

    mat-form-field.dropdown {
      --mat-form-field-container-vertical-padding: 8px;
    }
  `,
  template: `
    <mat-form-field [class]="styleClass()" [class.dropdown]="!showSearch()" [subscriptSizing]="compact() ? 'dynamic' : 'fixed'">
      @if (label()) {
        <mat-label>{{ label() }}</mat-label>
      }
      @if (showSearch()) {
        <input
          matInput
          [attr.id]="id()"
          [matAutocomplete]="auto"
          [placeholder]="placeholder()"
          [disabled]="disabled()"
          [attr.aria-label]="ariaLabel()"
          [value]="text()"
          (input)="onType($any($event.target).value)"
          (blur)="typing.set(false)"
        />
        <mat-autocomplete #auto="matAutocomplete" (optionSelected)="pick($event.option.value)">
          @for (option of filtered(); track option.value) {
            <mat-option [value]="option.value" [disabled]="option.disabled">
              {{ option.label }}
              @if (option.meta) {
                <small class="select-meta">{{ option.meta }}</small>
              }
            </mat-option>
          }
        </mat-autocomplete>
      } @else {
        <mat-select [attr.id]="id()" [value]="value()" [placeholder]="placeholder()" [disabled]="disabled()" [attr.aria-label]="ariaLabel()" (selectionChange)="pick($event.value)">
          @for (option of options(); track option.value) {
            <mat-option [value]="option.value" [disabled]="option.disabled">
              {{ option.label }}
              @if (option.meta) {
                <small class="select-meta">{{ option.meta }}</small>
              }
            </mat-option>
          }
        </mat-select>
      }
      @if (hint()) {
        <mat-hint>{{ hint() }}</mat-hint>
      }
    </mat-form-field>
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

  protected readonly typing = signal(false);
  protected readonly query = signal('');

  protected readonly showSearch = computed(() => this.searchable() ?? this.options().length > SEARCH_THRESHOLD);
  protected readonly selectedLabel = computed(() => this.options().find((option) => option.value === this.value())?.label ?? '');
  protected readonly text = computed(() => (this.typing() ? this.query() : this.selectedLabel()));
  protected readonly filtered = computed(() => {
    const term = this.typing() ? this.query().trim().toLowerCase() : '';
    return term ? this.options().filter((option) => option.label.toLowerCase().includes(term)) : this.options();
  });

  protected onType(text: string): void {
    this.query.set(text);
    this.typing.set(true);
  }

  protected pick(value: T): void {
    this.typing.set(false);
    this.value.set(value);
  }
}
