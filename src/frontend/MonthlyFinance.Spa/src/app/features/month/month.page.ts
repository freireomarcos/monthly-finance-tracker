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
import { balanceAfterGoal, goalPercent, goalShortfall, principalPaid, settledPercent, surplusPercent } from '../../core/settlement-rules';
import { UsersApi } from '../../core/users.api';
import { Catalog, Income, MonthBill, MonthDetail, MonthSummary, UserBill } from '../../core/models';
import { BOARD_COLUMNS, ColumnKey, columnOf, statusColor, statusLabel } from '../../core/status-rules';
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
import { GoalDrawer } from './goal-drawer';
import { IncomeDrawer } from './income-drawer';
import { IncomesDrawer } from './incomes-drawer';
import { OpenMonthDrawer } from './open-month-drawer';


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
    GoalDrawer,
    IncomeDrawer,
    IncomesDrawer,
    OpenMonthDrawer
  ],
  styleUrl: './month.page.scss',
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
          <div class="hint">{{ doneCount() }} de {{ expenseCount() }} quitadas · {{ donePercent() }}%</div>
        </p-card>

        <p-card class="mp-stat" [pTooltip]="'Previsto no mês: ' + (month.totals.investmentPlanned | currency: 'BRL')">
          <div class="label">Aportes do mês</div>
          <div class="value">{{ month.totals.invested | currency: 'BRL' }}</div>
          @if (goal() > 0) {
            <div class="mp-meter" role="progressbar" aria-label="Meta de aporte" aria-valuemin="0" aria-valuemax="100" [attr.aria-valuenow]="goalPct()"><span [style.width.%]="goalPct() > 100 ? 100 : goalPct()"></span></div>
            <div class="hint">{{ goalPct() }}% da meta de {{ goal() | currency: 'BRL' }}</div>
          } @else {
            <div class="hint">Sem meta de aporte</div>
          }
          <span class="mp-corner">
            <button pButton variant="text" severity="secondary" appIconBtn type="button" pTooltip="Definir meta de aporte" aria-label="Definir meta de aporte" (click)="goalOpen.set(true)"><app-icon name="edit" /></button>
          </span>
        </p-card>

        <p-card [class]="month.totals.projected < 0 ? 'mp-stat result negative' : 'mp-stat result'" pTooltip="Receitas do mês menos as contas, os aportes previstos e os acréscimos já pagos. Não inclui despesas que não estão cadastradas, então não é dinheiro livre.">
          <div class="label">Saldo projetado</div>
          <div class="value">{{ month.totals.projected | currency: 'BRL' }}</div>
          <div class="hint">
            @if (shortfall() > 0) {
              {{ afterGoal() | currency: 'BRL' }} após meta de aporte
            } @else {
              Receitas menos contas, aportes e acréscimos
            }
          </div>
        </p-card>
      </section>

      <section class="mp-progress" aria-label="Andamento dos pagamentos">
        <div class="line">
          <strong>{{ paidPercent() }}% do valor previsto liquidado</strong>
          <span class="metrics">
            <span>Pago <strong class="mp-ok">{{ month.totals.paid | currency: 'BRL' }}</strong></span>
            @if (month.totals.surplus > 0) {
              <span pTooltip="Valor pago acima do previsto (juros, multa ou reajuste)">Acréscimos <strong class="mp-cost">{{ month.totals.surplus | currency: 'BRL' }}</strong></span>
            }
            <span>Falta pagar <strong>{{ month.totals.due | currency: 'BRL' }}</strong></span>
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
            <header class="mp-col-head" [attr.data-hint]="column.hint">
              <h2>{{ column.title }}</h2>
              <span>{{ column.cards.length }} · {{ column.amountLabel }} {{ column.amount | currency: 'BRL' }}</span>
            </header>
            @for (card of column.cards; track card.bill.id) {
              <article class="mp-card" [class.dragging-disabled]="!month.isEditable && column.key === 'paid'" cdkDrag [cdkDragData]="card.bill" [cdkDragDisabled]="!month.isEditable && column.key === 'paid'" tabindex="0" (cdkDragStarted)="dragging = true" (cdkDragEnded)="dragEnded()" (click)="cardClicked(card.bill.id)" (keydown.enter)="openDrawer(card.bill.id, null)">
                <div class="mp-card-row">
                  <strong [pTooltip]="card.bill.userBillNotes ?? ''">{{ card.bill.name }}</strong>
                  <span class="amount" [class.settled]="column.key === 'paid'">{{ (column.key === 'paid' ? card.bill.paidAmount : card.bill.plannedAmount) | currency: 'BRL' }}</span>
                </div>
                <div class="mp-card-sub">
                  {{ card.bill.isInvestment ? 'Aporte' + (card.bill.institution ? ' · ' + card.bill.institution : '') : card.bill.billCategoryName }}{{ card.bill.isOneOff ? ' · Avulsa' : '' }}
                  @if (card.variation) {
                    <span class="mp-var" [class.up]="card.variationUp" [class.down]="!card.variationUp" pTooltip="Variação do valor previsto em relação ao mês anterior">{{ card.variation }} vs mês anterior</span>
                  }
                </div>
                @if (column.key === 'partial') {
                  <div class="mp-card-row small">
                    <span class="mp-ok">{{ card.bill.isInvestment ? 'Aportado' : 'Pago' }} <b>{{ card.bill.paidAmount | currency: 'BRL' }}</b></span>
                    <span class="mp-warn">Falta <b>{{ card.bill.balance | currency: 'BRL' }}</b></span>
                  </div>
                  <div class="mp-meter" role="progressbar" aria-label="Percentual quitado" aria-valuemin="0" aria-valuemax="100" [attr.aria-valuenow]="settled(card.bill)"><span [style.width.%]="settled(card.bill)"></span></div>
                  <div class="mp-card-sub">{{ percent(settled(card.bill)) }} quitado</div>
                } @else if (column.key === 'paid') {
                  @if (card.bill.surplus > 0) {
                    <div class="mp-card-row small">
                      <span>Previsto {{ card.bill.plannedAmount | currency: 'BRL' }}</span>
                      <span class="mp-cost"><b>+ {{ card.bill.surplus | currency: 'BRL' }}</b> ({{ percent(surplusPct(card.bill)) }})</span>
                    </div>
                    <div class="mp-card-sub">Quitado com acréscimo</div>
                  } @else {
                    <div class="mp-card-sub mp-ok">{{ card.bill.isInvestment ? '✓ Aportado' : '✓ Quitado integralmente' }}</div>
                  }
                }
                <div class="mp-card-row">
                  @if (column.key === 'pending') {
                    <app-tag [color]="card.tagColor" [text]="card.tagText" />
                  } @else {
                    <button class="mp-more" type="button" [attr.aria-expanded]="isExpanded(card.bill.id)" (click)="toggleDetails(card.bill.id); $event.stopPropagation()">{{ isExpanded(card.bill.id) ? 'Ocultar detalhes' : 'Detalhes' }}</button>
                  }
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
                @if (column.key !== 'pending' && isExpanded(card.bill.id)) {
                  <dl class="mp-details" (click)="$event.stopPropagation()">
                    <dt>Valor previsto</dt><dd>{{ card.bill.plannedAmount | currency: 'BRL' }}</dd>
                    <dt>Principal liquidado</dt><dd>{{ principal(card.bill) | currency: 'BRL' }}</dd>
                    <dt>{{ card.bill.isInvestment ? 'Aportado' : 'Total desembolsado' }}</dt><dd>{{ card.bill.paidAmount | currency: 'BRL' }}</dd>
                    @if (card.bill.surplus > 0) {
                      <dt>Acréscimo pago</dt><dd class="mp-cost">{{ card.bill.surplus | currency: 'BRL' }} ({{ percent(surplusPct(card.bill)) }})</dd>
                    }
                    @if (card.bill.balance > 0) {
                      <dt>Saldo pendente</dt><dd>{{ card.bill.balance | currency: 'BRL' }}</dd>
                    }
                  </dl>
                }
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

    @if (goalOpen()) {
      <app-goal-drawer [goal]="goal()" (saved)="goalSaved($event)" (closed)="goalOpen.set(false)" />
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
  private readonly usersApi = inject(UsersApi);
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

  protected readonly goal = signal(0);
  protected readonly goalOpen = signal(false);
  protected readonly expanded = signal<ReadonlySet<string>>(new Set());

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

  protected readonly goalPct = computed(() => goalPercent(this.detail()?.totals.invested ?? 0, this.goal()) ?? 0);
  protected readonly shortfall = computed(() => (this.goal() > 0 ? goalShortfall(this.goal(), this.detail()?.totals.investmentPlanned ?? 0) : 0));
  protected readonly afterGoal = computed(() => balanceAfterGoal(this.detail()?.totals.projected ?? 0, this.goal(), this.detail()?.totals.investmentPlanned ?? 0));

  protected readonly expenseCount = computed(() => (this.detail()?.bills ?? []).filter((bill) => !bill.isInvestment).length);
  protected readonly doneCount = computed(() => (this.detail()?.bills ?? []).filter((bill) => !bill.isInvestment && columnOf(bill) === 'paid').length);

  protected readonly donePercent = computed(() => (this.expenseCount() > 0 ? Math.round((this.doneCount() / this.expenseCount()) * 100) : 0));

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

    return BOARD_COLUMNS.map((column) => {
      const cards = bills.filter((bill) => columnOf(bill) === column.key).map((bill) => this.toCard(bill, column.key, day));
      const amount = cards.reduce((total, card) => total + (column.key === 'paid' ? card.bill.paidAmount : card.bill.balance), 0);
      return { ...column, amount, cards };
    });
  });

  async ngOnInit(): Promise<void> {
    try {
      const [catalog, goal] = await Promise.all([firstValueFrom(this.catalogApi.catalog()), firstValueFrom(this.usersApi.investmentGoal())]);
      this.catalog.set(catalog);
      this.goal.set(goal.monthlyGoal);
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

  protected goalSaved(value: number): void {
    this.goal.set(value);
    this.goalOpen.set(false);
  }

  protected isExpanded(id: string): boolean {
    return this.expanded().has(id);
  }

  protected toggleDetails(id: string): void {
    const next = new Set(this.expanded());
    if (!next.delete(id)) {
      next.add(id);
    }

    this.expanded.set(next);
  }

  protected settled(bill: MonthBill): number {
    return settledPercent(bill.plannedAmount, bill.paidAmount);
  }

  protected principal(bill: MonthBill): number {
    return principalPaid(bill.plannedAmount, bill.paidAmount);
  }

  protected surplusPct(bill: MonthBill): number {
    return surplusPercent(bill.plannedAmount, bill.paidAmount) ?? 0;
  }

  protected percent(value: number): string {
    return formatPercent(value);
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
