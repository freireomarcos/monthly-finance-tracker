import { CurrencyPipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Income } from '../../core/models';
import { Drawer } from '../../shared/drawer';
import { Tag } from '../../shared/tag';

@Component({
  selector: 'app-incomes-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CurrencyPipe, MatButtonModule, MatIconModule, MatTooltipModule, Drawer, Tag],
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
      border-bottom: 1px solid var(--mat-sys-outline-variant);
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
      --mat-icon-button-state-layer-size: 28px;
      --mat-icon-button-icon-size: 16px;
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
      color: var(--mat-sys-on-surface-variant);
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
              <app-tag [color]="income.isReceived ? 'teal' : 'amber'" [text]="income.isReceived ? 'Recebida' : 'Prevista'" />
            </button>
            @if (editable()) {
              <button matIconButton type="button" class="remove" [matTooltip]="income.isReceived ? 'Marcar como prevista' : 'Marcar como recebida'" [attr.aria-label]="income.isReceived ? 'Marcar como prevista' : 'Marcar como recebida'" (click)="toggleReceived.emit(income)"><mat-icon [svgIcon]="income.isReceived ? 'undo' : 'check'" /></button>
              <button matIconButton type="button" class="remove" matTooltip="Editar receita" [attr.aria-label]="'Editar receita ' + income.description" (click)="edit.emit(income)"><mat-icon svgIcon="edit" /></button>
              <button matIconButton type="button" class="remove" matTooltip="Remover receita" [attr.aria-label]="'Remover receita ' + income.description" (click)="remove.emit(income)"><mat-icon svgIcon="trash" /></button>
            }
          </li>
        }
      </ul>
      <div class="total"><span class="muted">Total previsto</span><strong>{{ planned() | currency: 'BRL' }}</strong></div>
      <div class="total"><span class="muted">Total recebido</span><strong>{{ received() | currency: 'BRL' }}</strong></div>
      <ng-container drawer-footer>
        @if (editable()) {
          <button matButton="filled" type="button" (click)="add.emit()"><mat-icon svgIcon="plus" />Nova receita</button>
        }
        <button matButton="outlined" type="button" (click)="closed.emit()">Fechar</button>
      </ng-container>
    </app-drawer>
  `
})
export class IncomesDrawer {
  readonly incomes = input.required<Income[]>();
  readonly editable = input.required<boolean>();
  readonly add = output<void>();
  readonly edit = output<Income>();
  readonly toggleReceived = output<Income>();
  readonly remove = output<Income>();
  readonly closed = output<void>();

  protected planned(): number {
    return this.incomes().reduce((total, income) => total + income.amount, 0);
  }

  protected received(): number {
    return this.incomes().reduce((total, income) => total + (income.isReceived ? income.amount : 0), 0);
  }
}
