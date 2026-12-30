import { CdkDrag, CdkDragDrop, CdkDropList, CdkDropListGroup } from '@angular/cdk/drag-drop';
import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, ViewEncapsulation, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { Card } from 'primeng/card';
import { InputText } from 'primeng/inputtext';
import { ProgressBar } from 'primeng/progressbar';
import { TooltipModule } from 'primeng/tooltip';
import { apiErrorMessage } from '../../core/api-error';
import { CatalogApi } from '../../core/catalog.api';
import { competenceLabel, today } from '../../core/competence-rules';
import { formatPercent, variationPercent } from '../../core/comparison-rules';
import { DueInfo, dueInfo } from '../../core/due-rules';
import { MonthsApi } from '../../core/months.api';
import { Catalog, Income, MonthBill, MonthDetail, MonthSummary, UserBill } from '../../core/models';
import { statusColor, statusLabel } from '../../core/status-rules';
import { UserBillsApi } from '../../core/user-bills.api';
import { Alert } from '../../shared/alert';
import { ConfirmModal } from '../../shared/confirm-modal';
import { EmptyState } from '../../shared/empty-state';
import { Field } from '../../shared/field';
import { Icon } from '../../shared/icon';
import { PageBar } from '../../shared/page-bar';
import { Select, SelectOption } from '../../shared/select';
import { Tag, TagColor } from '../../shared/tag';
import { ToastService } from '../../shared/toast';
import { TemplatesDrawer } from '../bills/templates-drawer';
import { AddBillDrawer } from './add-bill-drawer';
import { BillPaymentsDrawer } from './bill-payments-drawer';
import { IncomeDrawer } from './income-drawer';
import { IncomesDrawer } from './incomes-drawer';
import { OpenMonthDrawer } from './open-month-drawer';

type ColumnKey = 'pending' | 'partial' | 'paid';

interface BoardCard {
  bill: MonthBill;
  due: DueInfo;
  tagColor: TagColor;
  tagText: string;
  variation: string | null;
  variationUp: boolean;
}

interface BoardColumn {
  key: ColumnKey;
  title: string;
  hint: string;
  amountLabel: string;
  amount: number;
  cards: BoardCard[];
}

const ALL_CATEGORIES = -1;

const COLUMNS: { key: ColumnKey; title: string; hint: string; amountLabel: string }[] = [
  { key: 'pending', title: 'A pagar', hint: 'Solte para desfazer os pagamentos', amountLabel: 'falta' },
  { key: 'partial', title: 'Parcial', hint: 'Solte para pagar uma parte', amountLabel: 'falta' },
  { key: 'paid', title: 'Pagas', hint: 'Solte para marcar como paga', amountLabel: 'pago' }
];

function columnOf(bill: MonthBill): ColumnKey {
  return bill.status === 'Pending' ? 'pending' : bill.status === 'Partial' ? 'partial' : 'paid';
}

@Component({
  selector: 'app-month-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [
    CdkDrag,
    CdkDropList,
    CdkDropListGroup,
    CurrencyPipe,
    ButtonModule,
    Card,
    InputText,
    ProgressBar,
    TooltipModule,
    Icon,
    Alert,
    ConfirmModal,
    EmptyState,
    Field,
    PageBar,
    Select,
    Tag,
    TemplatesDrawer,
    AddBillDrawer,
    BillPaymentsDrawer,
    IncomeDrawer,
    IncomesDrawer,
    OpenMonthDrawer
  ],
  styles: `
    .mp-month-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 3px 10px;
      border-radius: 999px;
      background: var(--app-primary-container);
      color: var(--app-on-primary-container);
      font-size: 12.5px;
      font-weight: 600;
    }

    .mp-month-badge small {
      font-size: 11px;
      font-weight: 500;
      opacity: 0.8;
    }

    .mp-month-badge.readonly {
      background: var(--app-surface-container-high);
      color: var(--app-on-surface-variant);
    }

    .mp-summary {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 12px;
    }

    .mp-stat.p-card {
      position: relative;
    }

    .mp-stat .p-card-body {
      padding: 14px 18px;
    }

    .mp-stat.clickable {
      cursor: pointer;
    }

    .mp-stat.clickable:hover {
      border-color: var(--app-primary);
    }

    .mp-stat .label {
      font-size: 12.5px;
      color: var(--app-on-surface-variant);
    }

    .mp-stat .value {
      margin-top: 2px;
      font-size: 26px;
      font-weight: 650;
      letter-spacing: -0.5px;
      line-height: 1.2;
      font-variant-numeric: tabular-nums;
    }

    .mp-stat .hint {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: 12px;
      color: var(--app-on-surface-variant);
    }

    .mp-stat.result.p-card {
      background: var(--app-primary);
      border-color: var(--app-primary);
      color: var(--app-on-primary);
    }

    .mp-stat.result .label,
    .mp-stat.result .hint {
      color: inherit;
      opacity: 0.82;
    }

    .mp-stat.result.negative .value {
      color: #ffb4a8;
    }

    .mp-corner {
      position: absolute;
      top: 8px;
      right: 8px;
      display: flex;
    }

    .mp-progress {
      margin: 18px 0 4px;
    }

    .mp-progress .line {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 4px 16px;
      margin-bottom: 8px;
      font-size: 13.5px;
    }

    .mp-progress .p-progressbar {
      height: 10px;
    }

    .mp-toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px;
      margin: 20px 0 6px;
    }

    .mp-toolbar app-field.search {
      width: 300px;
    }

    .mp-toolbar app-select {
      width: 220px;
    }

    .mp-toolbar .p-inputtext,
    .mp-toolbar .p-select {
      box-sizing: border-box;
      height: 2.75rem;
    }

    .mp-toolbar .p-select .p-select-label {
      display: flex;
      align-items: center;
    }

    .mp-spacer {
      flex: 1;
    }

    .mp-board {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 14px;
      align-items: start;
    }

    .mp-col {
      display: grid;
      gap: 10px;
      min-height: 140px;
      padding: 12px;
      border: 2px solid transparent;
      border-radius: 12px;
      background: var(--app-surface-container-high);
      transition: background 0.12s, border-color 0.12s;
    }

    .mp-col.cdk-drop-list-receiving {
      border: 2px dashed color-mix(in srgb, var(--app-on-surface-variant) 55%, transparent);
    }

    .mp-col.cdk-drop-list-dragging {
      border: 2px solid var(--app-primary);
      background: var(--app-primary-container);
    }

    .mp-col.cdk-drop-list-dragging::after {
      content: attr(data-hint);
      padding: 4px;
      text-align: center;
      font-size: 13px;
      font-weight: 600;
      color: var(--app-on-primary-container);
    }

    .mp-col-head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
      margin: 2px 4px 0;
    }

    .mp-col-head h2 {
      margin: 0;
      font-size: 15px;
      font-weight: 600;
    }

    .mp-col-head span {
      font-size: 12.5px;
      color: var(--app-on-surface-variant);
      font-variant-numeric: tabular-nums;
    }

    .mp-card {
      display: grid;
      gap: 6px;
      padding: 10px 12px;
      border: 1px solid var(--app-outline-variant);
      border-radius: 10px;
      background: var(--app-surface);
      cursor: pointer;
    }

    .mp-card:hover,
    .mp-card:focus-visible {
      border-color: var(--app-primary);
      outline: none;
    }

    .mp-card.dragging-disabled {
      cursor: default;
    }

    .mp-card-row {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
    }

    .mp-card-row strong {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-weight: 600;
    }

    .mp-card-row .amount {
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }

    .mp-card-sub {
      font-size: 12.5px;
      color: var(--app-on-surface-variant);
    }

    .mp-var {
      margin-left: 6px;
      font-weight: 600;
    }

    .mp-var.up {
      color: var(--app-error);
    }

    .mp-var.down {
      color: light-dark(#15803d, #4ade80);
    }

    .mp-card-actions {
      display: flex;
      align-items: center;
      gap: 2px;
    }

    .mp-card-actions button[appIconBtn] {
      width: 1.75rem;
      height: 1.75rem;
    }

    .mp-empty {
      margin: 8px 0;
      text-align: center;
      font-size: 13px;
      color: var(--app-on-surface-variant);
    }

    .cdk-drag-preview {
      box-sizing: border-box;
      padding: 10px 12px;
      border: 1px solid var(--app-primary);
      border-radius: 10px;
      background: var(--app-surface);
      color: var(--app-on-surface);
      box-shadow: var(--app-level3);
    }

    .cdk-drag-placeholder {
      opacity: 0.3;
    }

    .cdk-drag-animating {
      transition: transform 220ms cubic-bezier(0, 0, 0.2, 1);
    }

    @media (max-width: 1100px) {
      .mp-board {
        grid-template-columns: minmax(0, 1fr);
      }

      .mp-summary {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 720px) {
      .mp-summary {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
  template: `
    <app-page-bar heading="Controle mensal">
      @if (selected()) {
        <span bar-badge class="mp-month-badge" [class.readonly]="!detail()?.isEditable">
          <app-icon name="calendar" />{{ subtitle() }}
          <small>{{ detail()?.isEditable ? 'em edição' : 'somente leitura' }}</small>
        </span>
      }
      @if (months().length > 0) {
        <button pButton variant="text" severity="secondary" appIconBtn type="button" pTooltip="Mês anterior" aria-label="Mês anterior" [disabled]="!hasOlder()" (click)="go(1)"><app-icon name="chevron-left" /></button>
        <button pButton variant="text" severity="secondary" appIconBtn type="button" pTooltip="Próximo mês" aria-label="Próximo mês" [disabled]="!hasNewer()" (click)="go(-1)"><app-icon name="chevron" /></button>
        <button pButton variant="outlined" type="button" [disabled]="exporting()" pTooltip="Baixa o resumo do mês em PDF" (click)="exportPdf()"><app-icon name="file" />Exportar PDF</button>
        <button pButton variant="outlined" type="button" [disabled]="!isLatest()" (click)="openMonthOpen.set(true)">Virar mês</button>
      }
    </app-page-bar>

    @if (error(); as message) {
      <app-alert kind="error">{{ message }}</app-alert>
    }

    @if (loaded() && months().length === 0) {
      @if (userBills().length === 0) {
        <app-empty-state>
          Você ainda não escolheu as suas contas
          <button empty-action pButton type="button" (click)="onboardingOpen.set(true)">Escolher contas</button>
        </app-empty-state>
      } @else {
        <app-empty-state>
          Nenhum mês aberto
          <button empty-action pButton type="button" (click)="openFirstMonth()">Abrir o mês atual</button>
        </app-empty-state>
      }
    }

    @if (detail(); as month) {
      @if (!month.isEditable) {
        <app-alert kind="info">Mês anterior: só é possível registrar pagamentos (parcial ou total) das contas em aberto.</app-alert>
      }

      <section class="mp-summary" aria-label="Resumo do mês">
        <p-card class="mp-stat clickable" role="button" tabindex="0" [pTooltip]="incomeNames()" (click)="incomesOpen.set(true)" (keydown.enter)="incomesOpen.set(true)">
          <div class="label">Receitas do mês</div>
          <div class="value">{{ month.totals.incomePlanned | currency: 'BRL' }}</div>
          <div class="hint">{{ month.incomes.length }} receita(s) no mês</div>
          <span class="mp-corner">
            <button pButton variant="text" severity="secondary" appIconBtn type="button" [pTooltip]="month.isEditable ? 'Ver e editar receitas' : 'Ver receitas'" aria-label="Ver e editar receitas" (click)="incomesOpen.set(true); $event.stopPropagation()"><app-icon name="edit" /></button>
            @if (month.isEditable) {
              <button pButton variant="text" severity="secondary" appIconBtn type="button" pTooltip="Adicionar receita" aria-label="Adicionar receita" (click)="incomeEditing.set('new'); $event.stopPropagation()"><app-icon name="plus" /></button>
            }
          </span>
        </p-card>

        <p-card class="mp-stat">
          <div class="label">Contas do mês</div>
          <div class="value">{{ month.totals.planned | currency: 'BRL' }}</div>
          <div class="hint">{{ doneCount() }} de {{ expenseCount() }} pagas</div>
        </p-card>

        <p-card class="mp-stat">
          <div class="label">Aportes do mês</div>
          <div class="value">{{ month.totals.investmentPlanned | currency: 'BRL' }}</div>
          <div class="hint">Aportado {{ month.totals.invested | currency: 'BRL' }}</div>
        </p-card>

        <p-card [class]="expectedBalance() < 0 ? 'mp-stat result negative' : 'mp-stat result'" pTooltip="Receitas do mês menos as contas e os aportes previstos. Fica negativo quando passam das receitas. Não muda com pagamentos, só se você editar uma receita ou um valor previsto.">
          <div class="label">Saldo do mês</div>
          <div class="value">{{ expectedBalance() | currency: 'BRL' }}</div>
          <div class="hint">Receitas menos contas e aportes</div>
        </p-card>
      </section>

      <section class="mp-progress" aria-label="Andamento dos pagamentos">
        <div class="line">
          <span><strong>{{ month.totals.paid | currency: 'BRL' }}</strong> pagos de {{ month.totals.planned | currency: 'BRL' }} ({{ paidPercent() }}%)</span>
          <span>
            @if (month.totals.surplus > 0) {
              Acréscimos pagos <strong>{{ month.totals.surplus | currency: 'BRL' }}</strong> ·
            }
            Falta pagar <strong>{{ month.totals.due | currency: 'BRL' }}</strong>
          </span>
        </div>
        <p-progress-bar [value]="paidPercent()" [showValue]="false" />
      </section>

      <div class="mp-toolbar">
        <app-field class="compact search" label="Buscar conta">
          <input pInputText type="search" [value]="search()" (input)="search.set($any($event.target).value)" />
        </app-field>
        <app-select [compact]="true" label="Categoria" [options]="categoryOptions()" [value]="categoryFilter()" (valueChange)="setCategory($event)" />
        <span class="mp-spacer"></span>
        @if (month.isEditable) {
          <button pButton variant="text" severity="secondary" appIconBtn type="button" aria-label="Como pagar" pTooltip="Como pagar: arraste o cartão para Pagas (valor total) ou Parcial (só uma parte), ou use o ícone de check do cartão. Para desfazer, arraste de volta para A pagar." tooltipPosition="left" tooltipStyleClass="hint-tip"><app-icon name="info" [size]="18" /></button>
          <button pButton variant="outlined" type="button" (click)="addBillOpen.set(true)"><app-icon name="plus" />Conta</button>
        }
      </div>

      <div class="mp-board" cdkDropListGroup>
        @for (column of columns(); track column.key) {
          <section class="mp-col" cdkDropList [cdkDropListData]="column.key" [cdkDropListSortingDisabled]="true" [attr.data-hint]="column.hint" [attr.aria-label]="column.title" (cdkDropListDropped)="dropped($event, column.key)">
            <header class="mp-col-head">
              <h2>{{ column.title }}</h2>
              <span>{{ column.cards.length }} · {{ column.amountLabel }} {{ column.amount | currency: 'BRL' }}</span>
            </header>
            @for (card of column.cards; track card.bill.id) {
              <article class="mp-card" [class.dragging-disabled]="!month.isEditable && column.key === 'paid'" cdkDrag [cdkDragData]="card.bill" [cdkDragDisabled]="!month.isEditable && column.key === 'paid'" tabindex="0" (cdkDragStarted)="dragging = true" (cdkDragEnded)="dragEnded()" (click)="cardClicked(card.bill.id)" (keydown.enter)="openDrawer(card.bill.id, null)">
                <div class="mp-card-row">
                  <strong [pTooltip]="card.bill.userBillNotes ?? ''">{{ card.bill.name }}</strong>
                  <span class="amount">{{ card.bill.plannedAmount | currency: 'BRL' }}</span>
                </div>
                <div class="mp-card-sub">
                  {{ card.bill.isInvestment ? 'Aporte' + (card.bill.institution ? ' · ' + card.bill.institution : '') : card.bill.billCategoryName }}{{ card.bill.isOneOff ? ' · Avulsa' : '' }}
                  @if (card.variation) {
                    <span class="mp-var" [class.up]="card.variationUp" [class.down]="!card.variationUp" pTooltip="Em relação ao mês anterior">{{ card.variation }}</span>
                  }
                  @if (card.bill.paidAmount > 0 && column.key !== 'paid') {
                    · pago {{ card.bill.paidAmount | currency: 'BRL' }}
                    @if (card.bill.balance > 0) {
                      · falta {{ card.bill.balance | currency: 'BRL' }}
                    }
                  }
                </div>
                <div class="mp-card-row">
                  <app-tag [color]="card.tagColor" [text]="card.tagText" />
                  @if (month.isEditable || column.key !== 'paid') {
                    <span class="mp-card-actions">
                      @if (month.isEditable) {
                        <button pButton variant="text" severity="secondary" appIconBtn type="button" pTooltip="Editar valor previsto" aria-label="Editar valor previsto" (click)="openDrawer(card.bill.id, 'planned'); $event.stopPropagation()"><app-icon name="edit" /></button>
                      }
                      @if (column.key !== 'paid') {
                        <button pButton variant="text" severity="secondary" appIconBtn type="button" pTooltip="Marcar como pago" aria-label="Marcar como pago" (click)="openDrawer(card.bill.id, 'payment'); $event.stopPropagation()"><app-icon name="check" /></button>
                      }
                      @if (month.isEditable) {
                        <button pButton variant="text" severity="secondary" appIconBtn type="button" [pTooltip]="card.bill.payments.length > 0 || card.bill.withdrawals.length > 0 ? 'Desfaça os pagamentos e resgates para remover do mês' : 'Remover do mês'" aria-label="Remover do mês" [disabled]="card.bill.payments.length > 0 || card.bill.withdrawals.length > 0" (click)="billRemoving.set(card.bill); $event.stopPropagation()"><app-icon name="trash" /></button>
                      }
                    </span>
                  }
                </div>
              </article>
            } @empty {
              <p class="mp-empty">Nenhuma conta aqui.</p>
            }
          </section>
        }
      </div>
    }

    @if (billOpen(); as id) {
      @if (openBill(); as bill) {
        <app-bill-payments-drawer [bill]="bill" [editable]="detail()?.isEditable ?? false" [focus]="billFocus()" [payMode]="payMode()" [incomePlanned]="detail()?.totals?.incomePlanned ?? 0" [paymentMethods]="catalog()?.paymentMethods ?? []" (changed)="reload()" (closed)="closeDrawer()" />
      }
    }

    @if (billRemoving(); as removing) {
      <app-confirm-modal heading="Remover do mês" [message]="'A conta ' + removing.name + ' sai apenas deste mês e continua no seu cadastro.'" confirmText="Remover" (cancelled)="billRemoving.set(null)" (confirmed)="removeBill(removing)" />
    }

    @if (billUndoing(); as undoing) {
      <app-confirm-modal heading="Desfazer pagamentos" [message]="'Os pagamentos de ' + undoing.name + ' serão removidos e a conta volta para A pagar. Isso não pode ser desfeito.'" confirmText="Desfazer pagamentos" (cancelled)="billUndoing.set(null)" (confirmed)="undoPayments(undoing)" />
    }

    @if (incomesOpen() && detail(); as month) {
      <app-incomes-drawer [incomes]="month.incomes" [editable]="month.isEditable" (add)="addIncome()" (edit)="editIncome($event)" (remove)="removeIncome($event)" (closed)="incomesOpen.set(false)" />
    }

    @if (incomeEditing(); as target) {
      <app-income-drawer [competence]="selected() ?? ''" [income]="target === 'new' ? null : target" (saved)="incomeSaved()" (closed)="incomeEditing.set(null)" />
    }

    @if (addBillOpen()) {
      <app-add-bill-drawer [competence]="selected() ?? ''" [available]="availableBills()" [categories]="catalog()?.categories ?? []" (saved)="addBillSaved()" (closed)="addBillOpen.set(false)" />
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

  protected dragging = false;

  protected readonly months = signal<MonthSummary[]>([]);
  protected readonly selected = signal<string | null>(null);
  protected readonly detail = signal<MonthDetail | null>(null);
  protected readonly userBills = signal<UserBill[]>([]);
  protected readonly catalog = signal<Catalog | null>(null);
  protected readonly loaded = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly billOpen = signal<string | null>(null);
  protected readonly billFocus = signal<'payment' | 'planned' | null>(null);
  protected readonly payMode = signal<'full' | 'empty'>('full');
  protected readonly billRemoving = signal<MonthBill | null>(null);
  protected readonly billUndoing = signal<MonthBill | null>(null);
  protected readonly incomeEditing = signal<Income | 'new' | null>(null);
  protected readonly incomesOpen = signal(false);
  protected readonly addBillOpen = signal(false);
  protected readonly openMonthOpen = signal(false);
  protected readonly onboardingOpen = signal(false);

  protected readonly exporting = signal(false);
  protected readonly category = signal<number | null>(null);
  protected readonly search = signal('');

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
    return totals ? totals.incomePlanned - totals.planned - totals.investmentPlanned : 0;
  });

  protected readonly expenseCount = computed(() => (this.detail()?.bills ?? []).filter((bill) => !bill.isInvestment).length);
  protected readonly doneCount = computed(() => (this.detail()?.bills ?? []).filter((bill) => !bill.isInvestment && columnOf(bill) === 'paid').length);

  protected readonly paidPercent = computed(() => {
    const totals = this.detail()?.totals;
    return totals && totals.planned > 0 ? Math.min(100, Math.round(((totals.planned - totals.due) / totals.planned) * 100)) : 0;
  });

  protected readonly categoryFilter = computed(() => this.category() ?? ALL_CATEGORIES);

  protected readonly categoryOptions = computed<SelectOption<number>[]>(() => {
    const seen = new Map<number, string>();
    for (const bill of this.detail()?.bills ?? []) {
      seen.set(bill.billCategoryId, bill.billCategoryName);
    }

    return [
      { value: ALL_CATEGORIES, label: 'Todas' },
      ...[...seen.entries()].sort((a, b) => a[1].localeCompare(b[1], 'pt-BR')).map(([value, label]) => ({ value, label }))
    ];
  });

  protected readonly columns = computed<BoardColumn[]>(() => {
    const term = this.search().trim().toLowerCase();
    const category = this.category();
    const day = today();
    const bills = (this.detail()?.bills ?? [])
      .filter((bill) => (category === null || bill.billCategoryId === category) && (term.length === 0 || `${bill.name} ${bill.billCategoryName}`.toLowerCase().includes(term)))
      .sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999') || a.name.localeCompare(b.name, 'pt-BR'));

    return COLUMNS.map((column) => {
      const cards = bills.filter((bill) => columnOf(bill) === column.key).map((bill) => this.toCard(bill, column.key, day));
      const amount = cards.reduce((total, card) => total + (column.key === 'paid' ? card.bill.paidAmount : card.bill.balance), 0);
      return { ...column, amount, cards };
    });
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

  protected setCategory(value: number | null): void {
    this.category.set(value === null || value === ALL_CATEGORIES ? null : value);
  }

  protected addIncome(): void {
    this.incomesOpen.set(false);
    this.incomeEditing.set('new');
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

  protected async exportPdf(): Promise<void> {
    const competence = this.selected();
    if (!competence) {
      return;
    }

    this.exporting.set(true);
    try {
      const response = await firstValueFrom(this.monthsApi.report(competence));
      const url = URL.createObjectURL(response.body as Blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = /filename="?([^";]+)"?/.exec(response.headers.get('Content-Disposition') ?? '')?.[1] ?? `resumo_${competence.slice(0, 7)}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
      this.toast.show('PDF gerado.');
    } catch {
      this.error.set('Não foi possível gerar o PDF do mês.');
    } finally {
      this.exporting.set(false);
    }
  }

  protected async go(step: number): Promise<void> {
    const target = this.months()[this.index() + step];
    if (target) {
      await this.select(target.competence);
    }
  }

  protected openDrawer(id: string, focus: 'payment' | 'planned' | null, mode: 'full' | 'empty' = 'full'): void {
    this.billFocus.set(focus);
    this.payMode.set(mode);
    this.billOpen.set(id);
  }

  protected closeDrawer(): void {
    this.billOpen.set(null);
    this.payMode.set('full');
  }

  protected cardClicked(id: string): void {
    if (!this.dragging) {
      this.openDrawer(id, null);
    }
  }

  protected dragEnded(): void {
    setTimeout(() => (this.dragging = false), 60);
  }

  protected dropped(event: CdkDragDrop<ColumnKey, ColumnKey, MonthBill>, target: ColumnKey): void {
    const bill = event.item.data;
    const from = columnOf(bill);
    if (from === target || (target === 'pending' && !this.detail()?.isEditable)) {
      return;
    }

    if (target === 'paid') {
      this.openDrawer(bill.id, 'payment');
    } else if (target === 'partial') {
      this.openDrawer(bill.id, from === 'pending' ? 'payment' : null, from === 'pending' ? 'empty' : 'full');
    } else if (bill.payments.length > 0) {
      this.billUndoing.set(bill);
    }
  }

  protected async undoPayments(bill: MonthBill): Promise<void> {
    this.billUndoing.set(null);
    try {
      for (const payment of bill.payments) {
        await firstValueFrom(this.monthsApi.removePayment(payment.id));
      }

      this.toast.show('Pagamentos desfeitos.');
      await this.reload();
    } catch (failure) {
      this.error.set(apiErrorMessage(failure));
      await this.reload();
    }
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

  private toCard(bill: MonthBill, column: ColumnKey, day: string): BoardCard {
    const due = dueInfo(bill.dueDate, day);
    const change = variationPercent(bill.plannedAmount, bill.previousPlannedAmount);
    const visible = change !== null && Math.round(change * 10) !== 0;
    let tagColor: TagColor = statusColor(bill.status);
    let tagText = bill.isInvestment && column === 'paid' ? 'Aportado' : statusLabel(bill.status);
    if (column === 'pending') {
      tagText = due.text;
      tagColor = due.kind === 'late' ? 'rose' : due.kind === 'today' || due.kind === 'soon' ? 'amber' : 'slate';
    }

    return { bill, due, tagColor, tagText, variation: visible ? formatPercent(change, true) : null, variationUp: (change ?? 0) > 0 };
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
