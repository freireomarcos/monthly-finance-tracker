import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Income } from '../../core/models';
import { Drawer } from '../../shared/drawer';
import { ButtonModule } from 'primeng/button';
import { Icon } from '../../shared/icon';
import { TooltipModule } from 'primeng/tooltip';

@Component({
  selector: 'app-incomes-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CurrencyPipe, ButtonModule, Icon, TooltipModule, Drawer],
  styles: `
    ul {
      display: grid;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      display: flex;
      align-items: center;
      gap: 8px;
      border-bottom: 1px solid var(--app-outline-variant);
    }

    .line {
      display: flex;
      flex: 1;
      align-items: center;
      gap: 12px;
      min-width: 0;
      padding: 10px 4px;
      border: 0;
      background: none;
      color: inherit;
      font: inherit;
      text-align: left;
      cursor: pointer;
    }

    .line:disabled {
      cursor: default;
    }

    .name {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .amount {
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
    }

    .remove {
      width: 28px;
      height: 28px;
      padding: 0;
    }

    .total {
      display: flex;
      justify-content: space-between;
      margin-top: 12px;
      font-size: 13px;
    }

    .muted {
      color: var(--app-on-surface-variant);
    }
  `,
  template: `
    <app-drawer heading="Receitas do mês" [narrow]="true" (closed)="closed.emit()">
      <ul>
        @for (income of incomes(); track income.id) {
          <li>
            <button type="button" class="line" [disabled]="!editable()" (click)="edit.emit(income)">
              <span class="name">{{ income.description }}</span>
              <span class="amount">{{ income.amount | currency: 'BRL' }}</span>
            </button>
            @if (editable()) {
              <button pButton variant="text" severity="secondary" appIconBtn type="button" class="remove" pTooltip="Editar receita" [attr.aria-label]="'Editar receita ' + income.description" (click)="edit.emit(income)"><app-icon name="edit" /></button>
              <button pButton variant="text" severity="secondary" appIconBtn type="button" class="remove" pTooltip="Remover receita" [attr.aria-label]="'Remover receita ' + income.description" (click)="remove.emit(income)"><app-icon name="trash" /></button>
            }
          </li>
        }
      </ul>
      <div class="total"><span class="muted">Total do mês</span><strong>{{ total() | currency: 'BRL' }}</strong></div>
      <ng-container drawer-footer>
        @if (editable()) {
          <button pButton type="button" (click)="add.emit()"><app-icon name="plus" />Nova receita</button>
        }
        <button pButton variant="outlined" severity="secondary" type="button" (click)="closed.emit()">Fechar</button>
      </ng-container>
    </app-drawer>
  `
})
export class IncomesDrawer {
  readonly incomes = input.required<Income[]>();
  readonly editable = input.required<boolean>();
  readonly add = output<void>();
  readonly edit = output<Income>();
  readonly remove = output<Income>();
  readonly closed = output<void>();

  protected total(): number {
    return this.incomes().reduce((total, income) => total + income.amount, 0);
  }
}
