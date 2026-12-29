import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Card } from 'primeng/card';
import { InputText } from 'primeng/inputtext';
import { SelectButton } from 'primeng/selectbutton';
import { TableModule } from 'primeng/table';
import { TooltipModule } from 'primeng/tooltip';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '../../core/api-error';
import { CatalogApi } from '../../core/catalog.api';
import { MonthsApi } from '../../core/months.api';
import { Catalog, UserBill } from '../../core/models';
import { UserBillsApi } from '../../core/user-bills.api';
import { Alert } from '../../shared/alert';
import { EmptyState } from '../../shared/empty-state';
import { Field } from '../../shared/field';
import { PageBar } from '../../shared/page-bar';
import { Select, SelectOption } from '../../shared/select';
import { Tag } from '../../shared/tag';
import { BillDrawer } from './bill-drawer';
import { TemplatesDrawer } from './templates-drawer';
import { ButtonModule } from 'primeng/button';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-bills-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CurrencyPipe, FormsModule, ButtonModule, TooltipModule, Card, InputText, SelectButton, TableModule, Icon, Alert, EmptyState, Field, PageBar, Select, Tag, BillDrawer, TemplatesDrawer],
  styles: `
    .toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px 16px;
      margin: 0 0 16px;
    }

    .toolbar app-field.search {
      width: 300px;
    }

    .toolbar app-select {
      width: 220px;
    }

    .toolbar .p-inputtext,
    .toolbar .p-select {
      box-sizing: border-box;
      height: 2.75rem;
    }

    .toolbar .p-select .p-select-label {
      display: flex;
      align-items: center;
    }

    .spacer {
      flex: 1;
    }

    .count {
      font-size: 13px;
      color: var(--app-on-surface-variant);
    }

    .name {
      display: grid;
      gap: 2px;
    }

    .name strong {
      font-weight: 600;
    }

    .name span {
      font-size: 12.5px;
      color: var(--app-on-surface-variant);
    }

    .num {
      text-align: right;
      font-variant-numeric: tabular-nums;
    }

    .amount {
      font-weight: 600;
    }

    .inactive .name strong,
    .inactive .amount {
      color: var(--app-on-surface-variant);
    }

    .empty-row {
      padding: 32px 0;
      text-align: center;
      color: var(--app-on-surface-variant);
    }

    tr.item-row {
      cursor: pointer;
    }
  `,
  template: `
    <app-page-bar heading="Minhas contas" subtitle="Cadastro das contas que se repetem todo mês">
      <button pButton variant="outlined" severity="secondary" type="button" (click)="templatesOpen.set(true)"><app-icon name="plus" />Adicionar de sugestões</button>
      <button pButton type="button" (click)="editing.set('new')"><app-icon name="plus" />Nova conta</button>
    </app-page-bar>

    @if (error(); as message) {
      <app-alert kind="error">{{ message }}</app-alert>
    }

    @if (loaded() && bills().length === 0) {
      <app-empty-state>
        Nenhuma conta cadastrada
        <button empty-action pButton type="button" (click)="templatesOpen.set(true)">Escolher contas</button>
      </app-empty-state>
    } @else {
      <div class="toolbar">
        <app-field class="compact search" label="Buscar conta">
          <input pInputText type="search" [value]="search()" (input)="search.set($any($event.target).value)" />
        </app-field>
        <app-select [compact]="true" label="Categoria" [options]="categoryOptions()" [value]="categoryFilter()" (valueChange)="setCategory($event)" />
        <p-selectbutton [options]="statusOptions" optionLabel="label" optionValue="value" [ngModel]="status()" (ngModelChange)="status.set($event)" [allowEmpty]="false" aria-label="Situação" />
        <span class="spacer"></span>
        <span class="count">{{ filtered().length }} de {{ bills().length }} contas</span>
      </div>

      <p-card class="card-flush">
        <p-table [value]="filtered()" [rowHover]="true" [paginator]="filtered().length > pageSize" [rows]="pageSize" [rowsPerPageOptions]="[10, 20, 50]" currentPageReportTemplate="{first}-{last} de {totalRecords}" [showCurrentPageReport]="true">
          <ng-template #header>
            <tr>
              <th pSortableColumn="name">Conta <p-sorticon field="name" /></th>
              <th pSortableColumn="dueDay">Vencimento <p-sorticon field="dueDay" /></th>
              <th pSortableColumn="defaultAmount" class="num">Valor padrão <p-sorticon field="defaultAmount" /></th>
              <th>Origem</th>
              <th>Situação</th>
              <th class="num"><span class="sr-only">Ações</span></th>
            </tr>
          </ng-template>
          <ng-template #body let-bill>
            <tr class="item-row" [class.inactive]="!bill.isActive" (click)="editing.set(bill)">
              <td>
                <div class="name">
                  <strong>{{ bill.name }}</strong>
                  <span>{{ categoryName(bill.billCategoryId) }}</span>
                </div>
              </td>
              <td>{{ bill.dueDay ? 'Dia ' + bill.dueDay : '-' }}</td>
              <td class="num amount">{{ bill.defaultAmount | currency: 'BRL' }}</td>
              <td><app-tag [color]="bill.billTemplateId ? 'steel' : 'slate'" [text]="bill.billTemplateId ? 'Sugestão' : 'Própria'" /></td>
              <td><app-tag [color]="bill.isActive ? 'teal' : 'slate'" [text]="bill.isActive ? 'Ativa' : 'Inativa'" /></td>
              <td class="num"><button pButton variant="text" severity="secondary" appIconBtn type="button" pTooltip="Editar conta" aria-label="Editar conta" (click)="editing.set(bill); $event.stopPropagation()"><app-icon name="edit" /></button></td>
            </tr>
          </ng-template>
          <ng-template #emptymessage>
            <tr><td colspan="6" class="empty-row">Nenhuma conta encontrada com esses filtros.</td></tr>
          </ng-template>
        </p-table>
      </p-card>
    }

    @if (editing(); as target) {
      <app-bill-drawer [bill]="target === 'new' ? null : target" [categories]="catalog()?.categories ?? []" [canJoinMonth]="hasMonth()" (saved)="saved()" (closed)="editing.set(null)" />
    }

    @if (templatesOpen() && catalog(); as data) {
      <app-templates-drawer [categories]="data.categories" [templates]="data.templates" [linkedTemplateIds]="linkedTemplateIds()" [canJoinMonth]="hasMonth()" (saved)="saved()" (closed)="templatesOpen.set(false)" />
    }
  `
})
export class BillsPage implements OnInit {
  private readonly bills$ = inject(UserBillsApi);
  private readonly catalogApi = inject(CatalogApi);
  private readonly months = inject(MonthsApi);

  protected readonly pageSize = 20;
  protected readonly statusOptions = [
    { label: 'Todas', value: 'all' },
    { label: 'Ativas', value: 'active' },
    { label: 'Inativas', value: 'inactive' }
  ];
  protected readonly search = signal('');
  protected readonly status = signal<'all' | 'active' | 'inactive'>('active');
  protected readonly category = signal<number | null>(null);
  protected readonly categoryFilter = computed(() => this.category() ?? -1);
  protected readonly categoryOptions = computed<SelectOption<number>[]>(() => [
    { value: -1, label: 'Todas' },
    ...(this.catalog()?.categories ?? []).map((category) => ({ value: category.id, label: category.name }))
  ]);
  protected readonly filtered = computed(() => {
    const term = this.search().trim().toLowerCase();
    const category = this.category();
    const status = this.status();
    return this.bills()
      .filter((bill) => (status === 'all' || bill.isActive === (status === 'active')) && (category === null || bill.billCategoryId === category) && (term.length === 0 || bill.name.toLowerCase().includes(term)))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  });
  protected readonly bills = signal<UserBill[]>([]);
  protected readonly catalog = signal<Catalog | null>(null);
  protected readonly hasMonth = signal(false);
  protected readonly loaded = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly editing = signal<UserBill | 'new' | null>(null);
  protected readonly templatesOpen = signal(false);

  protected readonly linkedTemplateIds = computed(() => this.bills().flatMap((bill) => (bill.billTemplateId === null ? [] : [bill.billTemplateId])));

  async ngOnInit(): Promise<void> {
    this.catalog.set(await firstValueFrom(this.catalogApi.catalog()));
    await this.load();
  }

  protected setCategory(value: number | null): void {
    this.category.set(value === null || value < 0 ? null : value);
  }

  protected categoryName(id: number): string {
    return this.catalog()?.categories.find((category) => category.id === id)?.name ?? '';
  }

  protected async saved(): Promise<void> {
    this.editing.set(null);
    this.templatesOpen.set(false);
    await this.load();
  }

  private async load(): Promise<void> {
    try {
      const [bills, months] = await Promise.all([firstValueFrom(this.bills$.list()), firstValueFrom(this.months.list())]);
      this.bills.set(bills);
      this.hasMonth.set(months.length > 0);
      this.error.set(null);
    } catch (failure) {
      this.error.set(apiErrorMessage(failure, 'Não foi possível carregar as contas.'));
    } finally {
      this.loaded.set(true);
    }
  }
}
