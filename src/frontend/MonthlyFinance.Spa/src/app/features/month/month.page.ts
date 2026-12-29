import { CurrencyPipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '../../core/api-error';
import { CatalogApi } from '../../core/catalog.api';
import { competenceLabel, formatDay } from '../../core/competence-rules';
import { MonthsApi } from '../../core/months.api';
import { progressLevel } from '../../core/progress-rules';
import { BillStatus, Catalog, Income, MonthBill, MonthDetail, MonthSummary, UserBill } from '../../core/models';
import { statusLabel } from '../../core/status-rules';
import { UserBillsApi } from '../../core/user-bills.api';
import { Alert } from '../../shared/alert';
import { ConfirmModal } from '../../shared/confirm-modal';
import { EmptyState } from '../../shared/empty-state';
import { PageBar } from '../../shared/page-bar';
import { ToastService } from '../../shared/toast';
import { TemplatesDrawer } from '../bills/templates-drawer';
import { AddBillDrawer } from './add-bill-drawer';
import { BillPaymentsDrawer } from './bill-payments-drawer';
import { IncomeDrawer } from './income-drawer';
import { IncomesDrawer } from './incomes-drawer';
import { OpenMonthDrawer } from './open-month-drawer';

interface ListRow {
  id: string;
  name: string;
  category: string;
  userNotes: string | null;
  dueDate: string | null;
  planned: number;
  paid: number;
  due: number;
  status: string;
  bill: MonthBill;
}

interface CategorySummary {
  id: number;
  name: string;
  planned: number;
  paid: number;
  due: number;
  percent: number;
}

interface StatusPill {
  value: string;
  label: string;
  count: number;
}

const OPEN_STATUSES: BillStatus[] = ['Pending', 'Partial'];
const DONE_STATUSES: BillStatus[] = ['Paid', 'PaidWithInterest'];

@Component({
  selector: 'app-month-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CurrencyPipe, MatButtonModule, MatButtonToggleModule, MatCardModule, MatIconModule, MatSortModule, MatTableModule, MatTooltipModule, Alert, ConfirmModal, EmptyState, PageBar, TemplatesDrawer, AddBillDrawer, BillPaymentsDrawer, IncomeDrawer, IncomesDrawer, OpenMonthDrawer],
  styles: `
    .month-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 12px;
      border-radius: 16px;
      background: var(--mat-sys-secondary-container);
      color: var(--mat-sys-on-secondary-container);
      font-size: 15px;
      font-weight: 650;
      white-space: nowrap;
    }

    .month-badge small {
      font-size: 11px;
      font-weight: 500;
      opacity: 0.8;
    }

    .month-badge.readonly {
      background: var(--mat-sys-surface-container-high);
      color: var(--mat-sys-on-surface-variant);
    }

    .overview {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 10px;
      margin-bottom: 12px;
    }

    .kpi {
      position: relative;
      justify-content: center;
      min-height: 78px;
      padding: 10px 14px;
    }

    .kpi.dark {
      border: 0;
      background: color-mix(in srgb, var(--mat-sys-primary) 72%, black);
      color: #ffffff;
    }

    .kpi.clickable {
      cursor: pointer;
    }

    .label {
      font-size: 12px;
      color: var(--mat-sys-on-surface-variant);
    }

    .value {
      font-size: 20px;
      font-weight: 650;
      letter-spacing: -0.3px;
      line-height: 1.3;
    }

    .hint {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: 11.5px;
      color: var(--mat-sys-on-surface-variant);
    }

    .dark .label,
    .dark .hint {
      color: color-mix(in srgb, #ffffff 76%, transparent);
    }

    .mini {
      --mat-icon-button-state-layer-size: 28px;
      --mat-icon-button-icon-size: 16px;
      width: 28px;
      height: 28px;
      padding: 0;
    }

    .corner-actions {
      position: absolute;
      top: 6px;
      right: 6px;
      display: flex;
    }

    .negative {
      color: var(--mat-sys-error);
    }

    .dark .negative {
      color: #ffc8a4;
    }

    .positive {
      color: light-dark(#15803d, #4ade80);
    }

    .warning {
      color: light-dark(#92400e, #fbbf24);
    }

    .progress {
      display: block;
      flex: 1;
      height: 6px;
      min-width: 60px;
      margin-top: 6px;
      border-radius: 3px;
      background: var(--mat-sys-surface-container-highest);
      overflow: hidden;
    }

    .progress i {
      display: block;
      height: 100%;
      background: var(--mat-sys-tertiary);
    }

    .progress i.low {
      background: var(--mat-sys-error);
    }

    .progress i.medium {
      background: light-dark(#d97706, #fbbf24);
    }

    .progress i.high {
      background: light-dark(#15803d, #4ade80);
    }

    .value.low {
      color: var(--mat-sys-error);
    }

    .value.medium {
      color: light-dark(#b45309, #fbbf24);
    }

    .value.high {
      color: light-dark(#15803d, #4ade80);
    }

    .muted {
      color: var(--mat-sys-on-surface-variant);
      font-size: 12px;
    }

    .content {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 270px;
      gap: 12px;
      align-items: start;
    }

    .list-head {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 16px 6px;
    }

    .list-head h2 {
      margin: 0;
      font-size: 17px;
      font-weight: 650;
    }

    .spacer {
      flex: 1;
    }

    .filters {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      padding: 4px 16px 10px;
    }

    .search {
      height: 32px;
      min-width: 160px;
      flex: 0 1 240px;
      padding: 0 10px;
      border: 1px solid var(--mat-sys-outline-variant);
      border-radius: 6px;
      background: var(--mat-sys-surface);
      color: var(--mat-sys-on-surface);
      font: inherit;
      font-size: 13px;
    }

    .table-scroll {
      overflow-x: auto;
    }

    table {
      width: 100%;
      min-width: 1160px;
      table-layout: fixed;
    }

    .mat-column-name {
      width: 280px;
    }

    .mat-column-dueDate {
      width: 100px;
    }

    .mat-column-planned,
    .mat-column-paid,
    .mat-column-due {
      width: 112px;
    }

    .mat-column-status {
      width: 130px;
    }

    .mat-column-actions {
      width: 124px;
    }

    .status {
      font-size: 13px;
      font-weight: 500;
      white-space: nowrap;
    }

    .status.s-Pending {
      color: var(--mat-sys-error);
    }

    .status.s-Partial {
      color: light-dark(#b45309, #fbbf24);
    }

    .status.s-Paid {
      color: light-dark(#15803d, #4ade80);
    }

    .status.s-PaidWithInterest {
      color: var(--mat-sys-primary);
    }

    th.mat-mdc-header-cell,
    td.mat-mdc-cell,
    td.mat-mdc-footer-cell {
      padding: 0 12px;
      box-sizing: border-box;
    }

    th.center,
    td.center {
      text-align: center;
    }

    th ::ng-deep .mat-sort-header-container {
      display: inline-flex;
      position: relative;
    }

    th ::ng-deep .mat-sort-header-arrow {
      position: absolute;
      left: 100%;
      margin-left: 2px;
    }

    .actions-cell {
      white-space: nowrap;
      text-align: right;
    }

    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }

    .notes-cell {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: var(--mat-sys-on-surface-variant);
    }

    .account {
      font-weight: 500;
    }

    .category {
      display: block;
      font-size: 11.5px;
      color: var(--mat-sys-on-surface-variant);
    }

    tr.item-row {
      cursor: pointer;
    }

    tr.item-row:hover {
      background: var(--mat-sys-surface-container-low);
    }

    .footer-cell {
      font-weight: 600;
      background: var(--mat-sys-surface-container-low);
    }

    .empty {
      margin: 0;
      padding: 16px;
      color: var(--mat-sys-on-surface-variant);
    }

    .foot-note {
      margin: 0;
      padding: 8px 16px 10px;
    }

    .side {
      padding: 10px 0 4px;
    }

    .side-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0 16px 4px;
    }

    .side-head h2 {
      margin: 0;
      font-size: 17px;
      font-weight: 650;
    }

    .side-item {
      display: grid;
      gap: 4px;
      width: 100%;
      padding: 7px 16px;
      border: 0;
      border-left: 3px solid transparent;
      background: none;
      color: inherit;
      font: inherit;
      text-align: left;
      cursor: pointer;
    }

    .side-item:hover {
      background: var(--mat-sys-surface-container-low);
    }

    .side-item.active {
      border-left-color: var(--mat-sys-primary);
      background: var(--mat-sys-secondary-container);
      color: var(--mat-sys-on-secondary-container);
    }

    .side-line {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 8px;
      font-size: 13px;
    }

    .side-line strong {
      font-weight: 500;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .side-total {
      display: flex;
      justify-content: space-between;
      margin-top: 6px;
      padding: 10px 16px 6px;
      border-top: 1px solid var(--mat-sys-outline-variant);
      font-size: 13px;
    }

    @media (max-width: 1100px) {
      .overview {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 900px) {
      .content {
        grid-template-columns: minmax(0, 1fr);
      }

      .side {
        order: 2;
      }
    }
  `,
  template: `
    <app-page-bar heading="Controle mensal">
      @if (selected()) {
        <span bar-badge class="month-badge" [class.readonly]="!detail()?.isEditable">
          <mat-icon svgIcon="calendar" />{{ subtitle() }}
          <small>{{ detail()?.isEditable ? 'em edição' : 'somente leitura' }}</small>
        </span>
      }
      @if (months().length > 0) {
        <button matIconButton type="button" matTooltip="Mês anterior" aria-label="Mês anterior" [disabled]="!hasOlder()" (click)="go(1)"><mat-icon svgIcon="chevron-left" /></button>
        <button matIconButton type="button" matTooltip="Próximo mês" aria-label="Próximo mês" [disabled]="!hasNewer()" (click)="go(-1)"><mat-icon svgIcon="chevron" /></button>
        <button matButton="outlined" type="button" [disabled]="!isLatest()" (click)="openMonthOpen.set(true)">Virar mês</button>
      }
    </app-page-bar>

    @if (error(); as message) {
      <app-alert kind="error">{{ message }}</app-alert>
    }

    @if (loaded() && months().length === 0) {
      @if (userBills().length === 0) {
        <app-empty-state>
          Você ainda não escolheu as suas contas
          <button empty-action matButton="filled" type="button" (click)="onboardingOpen.set(true)">Escolher contas</button>
        </app-empty-state>
      } @else {
        <app-empty-state>
          Nenhum mês aberto
          <button empty-action matButton="filled" type="button" (click)="openFirstMonth()">Abrir o mês atual</button>
        </app-empty-state>
      }
    }

    @if (detail(); as month) {
      @if (!month.isEditable) {
        <app-alert kind="info">Mês anterior: somente leitura. Para registrar pagamentos, volte ao mês atual.</app-alert>
      }

      <section class="overview" aria-label="Resumo financeiro">
        <mat-card appearance="outlined" class="kpi dark" tabindex="0" matTooltip="Receitas previstas menos despesas previstas. É um número fixo: não muda com pagamentos nem recebimentos, só se você editar uma receita ou o valor previsto de uma conta.">
          <div class="label">Balanço esperado do mês</div>
          <div class="value" [class.negative]="expectedBalance() < 0">{{ expectedBalance() | currency: 'BRL' }}</div>
          <div class="hint">Receber - Contas, valores previstos</div>
        </mat-card>

        <mat-card appearance="outlined" class="kpi dark" tabindex="0" matTooltip="O que de fato aconteceu até agora: o que você já recebeu menos o que já pagou, incluindo juros e acréscimos. Não considera saldo inicial.">
          <div class="label">Realizado até agora</div>
          <div class="value" [class.negative]="realizedFlow() < 0">{{ realizedFlow() | currency: 'BRL' }}</div>
          <div class="hint">Recebido - Pago</div>
        </mat-card>

        <mat-card appearance="outlined" class="kpi clickable" role="button" tabindex="0" [matTooltip]="incomeNames()" (click)="incomesOpen.set(true)" (keydown.enter)="incomesOpen.set(true)">
          <div class="label">Receitas previstas</div>
          <div class="value">{{ month.totals.incomePlanned | currency: 'BRL' }}</div>
          <div class="hint">Recebido {{ month.totals.incomeReceived | currency: 'BRL' }} · {{ month.incomes.length }} receita(s)</div>
          <span class="corner-actions">
            <button matIconButton type="button" class="mini" [matTooltip]="month.isEditable ? 'Ver e editar receitas' : 'Ver receitas'" aria-label="Ver e editar receitas" (click)="incomesOpen.set(true); $event.stopPropagation()"><mat-icon svgIcon="edit" /></button>
            @if (month.isEditable) {
              <button matIconButton type="button" class="mini" matTooltip="Adicionar receita" aria-label="Adicionar receita" (click)="incomeEditing.set('new'); $event.stopPropagation()"><mat-icon svgIcon="plus" /></button>
            }
          </span>
        </mat-card>

        <mat-card appearance="outlined" class="kpi">
          <div class="label">Despesas previstas</div>
          <div class="value">{{ month.totals.planned | currency: 'BRL' }}</div>
          <div class="hint">{{ month.bills.length }} conta(s) no mês</div>
        </mat-card>

        <mat-card appearance="outlined" class="kpi">
          <div class="label">Total pago</div>
          <div class="value positive">{{ month.totals.paid | currency: 'BRL' }}</div>
          <div class="hint">Despesas liquidadas até agora</div>
        </mat-card>

        <mat-card appearance="outlined" class="kpi">
          <div class="label">Ainda a pagar</div>
          <div class="value warning">{{ month.totals.due | currency: 'BRL' }}</div>
          <div class="hint">{{ openCount() }} conta(s) em aberto</div>
        </mat-card>

        <mat-card appearance="outlined" class="kpi" tabindex="0" matTooltip="Soma, conta a conta, do que foi pago acima do previsto: juros, multa ou valor a mais. O sistema não diferencia a origem. Pagar menos não gera acréscimo, e o acréscimo de uma conta não abate o saldo de outra.">
          <div class="label">Acréscimos pagos</div>
          <div class="value">{{ month.totals.surplus | currency: 'BRL' }}</div>
          <div class="hint">Juros e valores acima do previsto</div>
        </mat-card>

        <mat-card appearance="outlined" class="kpi">
          <div class="label">Contas quitadas</div>
          <div class="value" [class]="'value ' + coverageLevel()">{{ doneCount() }} de {{ month.bills.length }} ({{ coverage() }}%)</div>
          <span class="progress" role="progressbar" aria-label="Contas quitadas" aria-valuemin="0" aria-valuemax="100" [attr.aria-valuenow]="coverage()"><i [class]="coverageLevel()" [style.width.%]="coverage()"></i></span>
        </mat-card>
      </section>

      <div class="content">
        <mat-card appearance="outlined">
          <div class="list-head">
            <h2>{{ listTitle() }}</h2>
            <span class="muted">{{ rows().length }} conta(s)</span>
            <span class="spacer"></span>
            @if (month.isEditable) {
              <button matIconButton type="button" class="mini" matTooltip="Adicionar conta ao mês" aria-label="Adicionar conta ao mês" (click)="addBillOpen.set(true)"><mat-icon svgIcon="plus" /></button>
            }
          </div>
          <div class="filters">
            <input class="search" type="search" placeholder="Buscar conta" aria-label="Buscar conta" [value]="search()" (input)="search.set($any($event.target).value)" />
            <mat-button-toggle-group aria-label="Situação" hideSingleSelectionIndicator hideMultipleSelectionIndicator multiple [value]="selectedPills()" (change)="changeStatuses($event.value)">
              @for (pill of pills(); track pill.value) {
                <mat-button-toggle [value]="pill.value">{{ pill.label }} ({{ pill.count }})</mat-button-toggle>
              }
            </mat-button-toggle-group>
          </div>

          <div class="table-scroll">
            <table mat-table matSort [dataSource]="rows()" [matSortActive]="sort().active" [matSortDirection]="sort().direction" (matSortChange)="sort.set($event)">
              <ng-container matColumnDef="name">
                <th mat-header-cell *matHeaderCellDef mat-sort-header="name">Conta</th>
                <td mat-cell *matCellDef="let row">
                  <span class="account">{{ row.name }}</span>
                  <span class="category">{{ row.category }}</span>
                </td>
                <td mat-footer-cell *matFooterCellDef class="footer-cell">Total do filtro</td>
              </ng-container>
              <ng-container matColumnDef="dueDate">
                <th mat-header-cell *matHeaderCellDef mat-sort-header="dueDate" class="center">Vencimento</th>
                <td mat-cell *matCellDef="let row" class="center">{{ shortDay(row.dueDate) }}</td>
                <td mat-footer-cell *matFooterCellDef class="footer-cell"></td>
              </ng-container>
              <ng-container matColumnDef="planned">
                <th mat-header-cell *matHeaderCellDef mat-sort-header="planned" class="center">Previsto</th>
                <td mat-cell *matCellDef="let row" class="center">{{ row.planned | currency: 'BRL' }}</td>
                <td mat-footer-cell *matFooterCellDef class="footer-cell center">{{ totals().planned | currency: 'BRL' }}</td>
              </ng-container>
              <ng-container matColumnDef="paid">
                <th mat-header-cell *matHeaderCellDef mat-sort-header="paid" class="center">Pago</th>
                <td mat-cell *matCellDef="let row" class="center">{{ row.paid | currency: 'BRL' }}</td>
                <td mat-footer-cell *matFooterCellDef class="footer-cell center">{{ totals().paid | currency: 'BRL' }}</td>
              </ng-container>
              <ng-container matColumnDef="due">
                <th mat-header-cell *matHeaderCellDef mat-sort-header="due" class="center">A pagar</th>
                <td mat-cell *matCellDef="let row" class="center"><strong>{{ row.due | currency: 'BRL' }}</strong></td>
                <td mat-footer-cell *matFooterCellDef class="footer-cell center">{{ totals().due | currency: 'BRL' }}</td>
              </ng-container>
              <ng-container matColumnDef="status">
                <th mat-header-cell *matHeaderCellDef mat-sort-header="status" class="center">Situação</th>
                <td mat-cell *matCellDef="let row" class="center"><span class="status" [class]="'status s-' + row.bill.status">{{ row.status }}</span></td>
                <td mat-footer-cell *matFooterCellDef class="footer-cell"></td>
              </ng-container>
              <ng-container matColumnDef="notes">
                <th mat-header-cell *matHeaderCellDef class="center">Observação</th>
                <td mat-cell *matCellDef="let row" class="center notes-cell" [attr.title]="row.userNotes">{{ row.userNotes }}</td>
                <td mat-footer-cell *matFooterCellDef class="footer-cell"></td>
              </ng-container>
              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef class="actions-head"><span class="sr-only">Ações</span></th>
                <td mat-cell *matCellDef="let row" class="actions-cell">
                  <button matIconButton type="button" class="mini" matTooltip="Editar valor previsto" aria-label="Editar valor previsto" (click)="openDrawer(row.bill.id, 'planned'); $event.stopPropagation()"><mat-icon svgIcon="edit" /></button>
                  <button matIconButton type="button" class="mini" matTooltip="Marcar como pago" aria-label="Marcar como pago" (click)="openDrawer(row.bill.id, 'payment'); $event.stopPropagation()"><mat-icon svgIcon="check" /></button>
                  <button matIconButton type="button" class="mini" [matTooltip]="row.bill.payments.length > 0 ? 'Desfaça os pagamentos para remover do mês' : 'Remover do mês'" aria-label="Remover do mês" [disabled]="row.bill.payments.length > 0" (click)="billRemoving.set(row.bill); $event.stopPropagation()"><mat-icon svgIcon="trash" /></button>
                </td>
                <td mat-footer-cell *matFooterCellDef class="footer-cell"></td>
              </ng-container>
              <tr mat-header-row *matHeaderRowDef="columns()"></tr>
              <tr mat-row class="item-row" *matRowDef="let row; columns: columns()" (click)="openDrawer(row.bill.id, null)"></tr>
              <tr mat-footer-row *matFooterRowDef="columns()"></tr>
            </table>
          </div>
          @if (rows().length === 0) {
            <p class="empty">Nenhuma conta encontrada.</p>
          }
          <p class="muted foot-note">Os indicadores acima sempre consideram o mês inteiro, independentemente dos filtros.</p>
        </mat-card>

        <mat-card appearance="outlined" class="side">
          <div class="side-head">
            <h2>Por categoria</h2>
            <button matButton="text" type="button" [disabled]="category() === null" (click)="category.set(null)">Todas</button>
          </div>
          <div class="muted side-head">Em aberto por categoria · pago / previsto</div>
          @for (entry of categories(); track entry.id) {
            <button type="button" class="side-item" [class.active]="entry.id === category()" [attr.aria-pressed]="entry.id === category()" (click)="selectCategory(entry.id)">
              <span class="side-line">
                <strong>{{ entry.name }}</strong>
                <span>{{ entry.due | currency: 'BRL' }}</span>
              </span>
              <span class="progress"><i [style.width.%]="entry.percent"></i></span>
              <span class="muted">{{ entry.paid | currency: 'BRL' }} / {{ entry.planned | currency: 'BRL' }}</span>
            </button>
          }
          <div class="side-total">
            <span class="muted">A pagar no mês</span>
            <strong>{{ month.totals.due | currency: 'BRL' }}</strong>
          </div>
        </mat-card>
      </div>
    }

    @if (billOpen(); as id) {
      @if (openBill(); as bill) {
        <app-bill-payments-drawer [bill]="bill" [editable]="detail()?.isEditable ?? false" [focus]="billFocus()" [incomePlanned]="detail()?.totals?.incomePlanned ?? 0" [paymentMethods]="catalog()?.paymentMethods ?? []" (changed)="reload()" (closed)="billOpen.set(null)" />
      }
    }

    @if (billRemoving(); as removing) {
      <app-confirm-modal heading="Remover do mês" [message]="'A conta ' + removing.name + ' sai apenas deste mês e continua no seu cadastro.'" confirmText="Remover" (cancelled)="billRemoving.set(null)" (confirmed)="removeBill(removing)" />
    }

    @if (incomesOpen() && detail(); as month) {
      <app-incomes-drawer [incomes]="month.incomes" [editable]="month.isEditable" (add)="addIncome()" (edit)="editIncome($event)" (toggleReceived)="toggleIncomeReceived($event)" (remove)="removeIncome($event)" (closed)="incomesOpen.set(false)" />
    }

    @if (incomeEditing(); as target) {
      <app-income-drawer [competence]="selected() ?? ''" [income]="target === 'new' ? null : target" (saved)="incomeSaved()" (closed)="incomeEditing.set(null)" />
    }

    @if (addBillOpen()) {
      <app-add-bill-drawer [competence]="selected() ?? ''" [available]="availableBills()" (saved)="addBillSaved()" (closed)="addBillOpen.set(false)" />
    }

    @if (openMonthOpen() && latest(); as current) {
      <app-open-month-drawer [latest]="current" (opened)="monthOpened($event)" (closed)="openMonthOpen.set(false)" />
    }

    @if (onboardingOpen() && catalog(); as data) {
      <app-templates-drawer [onboarding]="true" [categories]="data.categories" [templates]="data.templates" (saved)="onboardingSaved()" (closed)="onboardingOpen.set(false)" />
    }
  `
})
export class MonthPage implements OnInit {
  private readonly monthsApi = inject(MonthsApi);
  private readonly userBillsApi = inject(UserBillsApi);
  private readonly catalogApi = inject(CatalogApi);
  private readonly toast = inject(ToastService);

  private readonly baseColumns = ['name', 'dueDate', 'planned', 'paid', 'due', 'status', 'notes'];
  protected readonly columns = computed(() => (this.detail()?.isEditable ? [...this.baseColumns, 'actions'] : this.baseColumns));

  protected readonly months = signal<MonthSummary[]>([]);
  protected readonly selected = signal<string | null>(null);
  protected readonly detail = signal<MonthDetail | null>(null);
  protected readonly userBills = signal<UserBill[]>([]);
  protected readonly catalog = signal<Catalog | null>(null);
  protected readonly loaded = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly billOpen = signal<string | null>(null);
  protected readonly billFocus = signal<'payment' | 'planned' | null>(null);
  protected readonly billRemoving = signal<MonthBill | null>(null);
  protected readonly incomeEditing = signal<Income | 'new' | null>(null);
  protected readonly incomesOpen = signal(false);
  protected readonly addBillOpen = signal(false);
  protected readonly openMonthOpen = signal(false);
  protected readonly onboardingOpen = signal(false);

  protected readonly statuses = signal<string[]>([]);
  protected readonly selectedPills = computed(() => (this.statuses().length === 0 ? ['all'] : this.statuses()));
  protected readonly category = signal<number | null>(null);
  protected readonly search = signal('');
  protected readonly sort = signal<Sort>({ active: '', direction: '' });

  protected readonly latest = computed(() => this.months()[0]?.competence ?? null);
  protected readonly isLatest = computed(() => this.selected() !== null && this.selected() === this.latest());
  protected readonly index = computed(() => this.months().findIndex((month) => month.competence === this.selected()));
  protected readonly hasOlder = computed(() => this.index() >= 0 && this.index() < this.months().length - 1);
  protected readonly hasNewer = computed(() => this.index() > 0);
  protected readonly subtitle = computed(() => (this.selected() ? competenceLabel(this.selected()!) : ''));
  protected readonly openBill = computed(() => this.detail()?.bills.find((bill) => bill.id === this.billOpen()) ?? null);

  protected readonly availableBills = computed(() => {
    const inMonth = new Set(this.detail()?.bills.map((bill) => bill.userBillId) ?? []);
    return this.userBills().filter((bill) => bill.isActive && !inMonth.has(bill.id));
  });

  protected readonly incomeNames = computed(() => {
    const incomes = this.detail()?.incomes ?? [];
    return incomes.length === 0 ? 'Nenhuma receita no mês' : incomes.map((income) => income.description).join(', ');
  });

  protected readonly expectedBalance = computed(() => {
    const totals = this.detail()?.totals;
    return totals ? totals.incomePlanned - totals.planned : 0;
  });

  protected readonly realizedFlow = computed(() => {
    const totals = this.detail()?.totals;
    return totals ? totals.incomeReceived - totals.paid : 0;
  });

  protected readonly openCount = computed(() => (this.detail()?.bills ?? []).filter((bill) => OPEN_STATUSES.includes(bill.status)).length);
  protected readonly doneCount = computed(() => (this.detail()?.bills ?? []).filter((bill) => DONE_STATUSES.includes(bill.status)).length);

  protected readonly coverage = computed(() => {
    const total = this.detail()?.bills.length ?? 0;
    return total === 0 ? 0 : Math.round((this.doneCount() / total) * 100);
  });

  protected readonly coverageLevel = computed(() => progressLevel(this.coverage()));

  protected readonly categories = computed<CategorySummary[]>(() => {
    const groups = new Map<number, CategorySummary>();
    for (const bill of this.detail()?.bills ?? []) {
      const group = groups.get(bill.billCategoryId) ?? { id: bill.billCategoryId, name: bill.billCategoryName, planned: 0, paid: 0, due: 0, percent: 0 };
      group.planned += bill.plannedAmount;
      group.paid += bill.paidAmount;
      group.due += bill.balance;
      groups.set(bill.billCategoryId, group);
    }

    return [...groups.values()]
      .map((group) => ({ ...group, percent: group.planned > 0 ? Math.min(100, ((group.planned - group.due) / group.planned) * 100) : 0 }))
      .sort((a, b) => b.due - a.due || a.name.localeCompare(b.name, 'pt-BR'));
  });

  private readonly categoryRanks = computed(() => {
    const totals = new Map<number, { planned: number; name: string }>();
    for (const bill of this.detail()?.bills ?? []) {
      const total = totals.get(bill.billCategoryId) ?? { planned: 0, name: bill.billCategoryName };
      total.planned += bill.plannedAmount;
      totals.set(bill.billCategoryId, total);
    }

    const ordered = [...totals.entries()].sort((x, y) => y[1].planned - x[1].planned || x[1].name.localeCompare(y[1].name, 'pt-BR'));
    return new Map(ordered.map(([id], index) => [id, index]));
  });

  protected readonly pills = computed<StatusPill[]>(() => {
    const bills = this.categoryBills();
    const statuses: BillStatus[] = ['Pending', 'Partial', 'Paid', 'PaidWithInterest'];
    return [
      { value: 'all', label: 'Todas', count: bills.length },
      ...statuses.map((status) => ({ value: status, label: statusLabel(status), count: bills.filter((bill) => bill.status === status).length }))
    ];
  });

  protected readonly listTitle = computed(() => this.categories().find((entry) => entry.id === this.category())?.name ?? 'Despesas do mês');

  protected readonly rows = computed<ListRow[]>(() => {
    const term = this.search().trim().toLowerCase();
    const statuses = this.statuses();
    const result = this.categoryBills()
      .filter((bill) => this.matchesBill(bill, statuses) && (term.length === 0 || `${bill.name} ${bill.billCategoryName}`.toLowerCase().includes(term)))
      .map((bill) => this.billRow(bill));

    return this.sorted(result);
  });

  protected readonly totals = computed(() => {
    const rows = this.rows();
    return {
      planned: rows.reduce((total, row) => total + row.planned, 0),
      paid: rows.reduce((total, row) => total + row.paid, 0),
      due: rows.reduce((total, row) => total + row.due, 0)
    };
  });

  private readonly categoryBills = computed(() => {
    const category = this.category();
    return (this.detail()?.bills ?? []).filter((bill) => category === null || bill.billCategoryId === category);
  });

  async ngOnInit(): Promise<void> {
    try {
      this.catalog.set(await firstValueFrom(this.catalogApi.catalog()));
      await this.loadMonths();
    } catch (failure) {
      this.error.set(apiErrorMessage(failure, 'Não foi possível carregar o mês.'));
    } finally {
      this.loaded.set(true);
    }
  }

  protected changeStatuses(values: string[]): void {
    const wasAll = this.statuses().length === 0;
    if (!wasAll && values.includes('all')) {
      this.statuses.set([]);
      return;
    }

    this.statuses.set(values.filter((value) => value !== 'all'));
  }

  protected selectCategory(id: number): void {
    this.category.set(id);
    this.statuses.set([]);
  }

  protected shortDay(date: string | null): string {
    return date ? formatDay(date).slice(0, 5) : '-';
  }

  protected addIncome(): void {
    this.incomesOpen.set(false);
    this.incomeEditing.set('new');
  }

  protected async toggleIncomeReceived(income: Income): Promise<void> {
    try {
      await firstValueFrom(this.monthsApi.setIncomeReceived(income.id, !income.isReceived));
      this.toast.show(income.isReceived ? 'Receita marcada como prevista.' : 'Receita marcada como recebida.');
      await this.reload();
    } catch (failure) {
      this.error.set(apiErrorMessage(failure));
    }
  }

  protected editIncome(income: Income): void {
    this.incomesOpen.set(false);
    this.incomeEditing.set(income);
  }

  protected async removeIncome(income: Income): Promise<void> {
    try {
      await firstValueFrom(this.monthsApi.removeIncome(income.id));
      this.toast.show('Receita excluída.');
      await this.reload();
    } catch (failure) {
      this.error.set(apiErrorMessage(failure));
    }
  }

  protected async go(step: number): Promise<void> {
    const target = this.months()[this.index() + step];
    if (target) {
      await this.select(target.competence);
    }
  }

  protected openDrawer(id: string, focus: 'payment' | 'planned' | null): void {
    this.billFocus.set(focus);
    this.billOpen.set(id);
  }

  protected async removeBill(bill: MonthBill): Promise<void> {
    this.billRemoving.set(null);
    try {
      await firstValueFrom(this.monthsApi.removeBill(bill.id));
      this.toast.show('Conta removida do mês.');
      await this.reload();
    } catch (failure) {
      this.error.set(apiErrorMessage(failure));
    }
  }

  protected async reload(): Promise<void> {
    await this.loadMonths(this.selected());
  }

  protected async incomeSaved(): Promise<void> {
    this.incomeEditing.set(null);
    await this.reload();
  }

  protected async addBillSaved(): Promise<void> {
    this.addBillOpen.set(false);
    await this.reload();
  }

  protected async monthOpened(competence: string): Promise<void> {
    this.openMonthOpen.set(false);
    await this.loadMonths(competence);
  }

  protected async onboardingSaved(): Promise<void> {
    this.onboardingOpen.set(false);
    await this.openFirstMonth();
  }

  protected async openFirstMonth(): Promise<void> {
    try {
      const competence = await firstValueFrom(this.monthsApi.open());
      await this.loadMonths(competence);
    } catch (failure) {
      this.error.set(apiErrorMessage(failure));
    }
  }

  private matchesBill(bill: MonthBill, statuses: string[]): boolean {
    return statuses.length === 0 || statuses.includes(bill.status);
  }

  private billRow(bill: MonthBill): ListRow {
    return {
      id: bill.id,
      name: bill.name,
      category: bill.billCategoryName,
      userNotes: bill.userBillNotes,
      dueDate: bill.dueDate,
      planned: bill.plannedAmount,
      paid: bill.paidAmount,
      due: bill.balance,
      status: statusLabel(bill.status),
      bill
    };
  }

  private sorted(rows: ListRow[]): ListRow[] {
    const { active, direction } = this.sort();
    const factor = direction === 'desc' ? -1 : 1;
    const ranks = this.categoryRanks();
    return [...rows].sort((a, b) => {
      if (active === '' || direction === '') {
        return ranks.get(a.bill.billCategoryId)! - ranks.get(b.bill.billCategoryId)! || b.due - a.due || a.name.localeCompare(b.name, 'pt-BR');
      }

      return factor * this.compare(a, b, active);
    });
  }

  private compare(a: ListRow, b: ListRow, key: string): number {
    switch (key) {
      case 'name':
        return a.name.localeCompare(b.name, 'pt-BR');
      case 'dueDate':
        return (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999');
      case 'planned':
        return a.planned - b.planned;
      case 'paid':
        return a.paid - b.paid;
      case 'due':
        return a.due - b.due;
      case 'status':
        return a.status.localeCompare(b.status, 'pt-BR');
      default:
        return 0;
    }
  }

  private async select(competence: string): Promise<void> {
    if (competence !== this.selected()) {
      this.category.set(null);
      this.search.set('');
    }

    this.selected.set(competence);
    this.detail.set(await firstValueFrom(this.monthsApi.get(competence)));
  }

  private async loadMonths(preferred: string | null = null): Promise<void> {
    const [months, userBills] = await Promise.all([firstValueFrom(this.monthsApi.list()), firstValueFrom(this.userBillsApi.list())]);
    this.months.set(months);
    this.userBills.set(userBills);
    this.error.set(null);

    const target = months.find((month) => month.competence === preferred)?.competence ?? months[0]?.competence ?? null;
    if (target) {
      await this.select(target);
    } else {
      this.selected.set(null);
      this.detail.set(null);
    }
  }
}
