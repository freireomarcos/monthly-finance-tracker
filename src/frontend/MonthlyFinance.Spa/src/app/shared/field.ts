import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FloatLabel } from 'primeng/floatlabel';

@Component({
  selector: 'app-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FloatLabel],
  template: `
    <p-floatlabel variant="on">
      <ng-content />
      <label>{{ label() }}</label>
    </p-floatlabel>
    @if (hint()) {
      <small class="field-hint">{{ hint() }}</small>
    }
  `,
  styles: `
    :host {
      display: block;
      margin-bottom: 18px;
    }

    :host(.compact) {
      margin-bottom: 0;
    }

    p-floatlabel {
      display: block;
    }

    :host ::ng-deep input,
    :host ::ng-deep textarea,
    :host ::ng-deep .p-select,
    :host ::ng-deep .p-datepicker,
    :host ::ng-deep .p-inputwrapper,
    :host ::ng-deep .p-autocomplete {
      width: 100%;
    }

    .field-hint {
      display: block;
      margin: 4px 2px 0;
      font-size: 11px;
      color: var(--app-on-surface-variant);
    }
  `
})
export class Field {
  readonly label = input('');
  readonly hint = input('');
}
