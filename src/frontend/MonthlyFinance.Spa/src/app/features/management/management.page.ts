import { CurrencyPipe } from '@angular/common';
import { TableModule } from 'primeng/table';
import { ChangeDetectionStrategy, Component, OnInit, computed, effect, inject, input, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '../../core/api-error';
import { CatalogApi } from '../../core/catalog.api';
import { Catalog } from '../../core/models';
import { Alert } from '../../shared/alert';
import { PageBar } from '../../shared/page-bar';
import { SectionCard } from '../../shared/section-card';
import { Tag } from '../../shared/tag';
import { DomainItem, DomainItemDrawer, DomainKind } from './domain-item-drawer';
import { MANAGEMENT_SECTIONS } from './management-sections';
import { ButtonModule } from 'primeng/button';
import { Icon } from '../../shared/icon';

interface Row {
  id: number;
  name: string;
  isActive: boolean;
  sortOrder: number;
  categoryId: number;
  defaultAmount: number;
  item: DomainItem;
}

interface SectionView {
  kind: DomainKind;
  newLabel: string;
  columns: string[];
}

const VIEWS: Record<string, SectionView> = {
  categories: { kind: 'category', newLabel: 'Nova categoria', columns: ['name', 'order', 'status'] },
  cards: { kind: 'card', newLabel: 'Novo cartão', columns: ['name', 'status'] },
  'operation-types': { kind: 'operationType', newLabel: 'Novo tipo de operação', columns: ['name', 'status'] },
  'payment-methods': { kind: 'method', newLabel: 'Novo meio', columns: ['name', 'status'] },
  templates: { kind: 'template', newLabel: 'Nova conta sugerida', columns: ['name', 'category', 'amount', 'status'] }
};

@Component({
  selector: 'app-management-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CurrencyPipe, ButtonModule, Icon, TableModule, Alert, DomainItemDrawer, PageBar, SectionCard, Tag],
  styles: `
    table {
      width: 100%;
    }

    .num {
      text-align: right;
    }

    .inactive {
      color: var(--app-on-surface-variant);
    }

    tr.item-row {
      cursor: pointer;
    }

    tr.item-row:hover {
      background: var(--app-surface-container-low);
    }
  `,
  template: `
    <app-page-bar heading="Administração" [subtitle]="label()" />

    @if (error(); as message) {
      <app-alert kind="error">{{ message }}</app-alert>
    }

    @if (catalog() && view(); as current) {
      <app-section-card [heading]="label()" [count]="rows().length">
        <ng-container card-actions>
          <button pButton variant="outlined" severity="secondary" type="button" (click)="edit(null)"><app-icon name="plus" />{{ current.newLabel }}</button>
        </ng-container>
        <p-table [value]="rows()">
          <ng-template #header>
            <tr>
              <th>Nome</th>
              @if (current.columns.includes('order')) {
                <th class="num">Ordem</th>
              }
              @if (current.columns.includes('category')) {
                <th>Categoria</th>
              }
              @if (current.columns.includes('amount')) {
                <th class="num">Valor padrão</th>
              }
              <th>Situação</th>
            </tr>
          </ng-template>
          <ng-template #body let-row>
            <tr class="item-row" (click)="edit(row)">
              <td [class.inactive]="!row.isActive">{{ row.name }}</td>
              @if (current.columns.includes('order')) {
                <td class="num">{{ row.sortOrder }}</td>
              }
              @if (current.columns.includes('category')) {
                <td>{{ categoryName(row.categoryId) }}</td>
              }
              @if (current.columns.includes('amount')) {
                <td class="num">{{ row.defaultAmount | currency: 'BRL' }}</td>
              }
              <td><app-tag [color]="row.isActive ? 'teal' : 'slate'" [text]="row.isActive ? 'Ativo' : 'Inativo'" /></td>
            </tr>
          </ng-template>
        </p-table>
      </app-section-card>
    }

    @if (editing(); as target) {
      <app-domain-item-drawer [kind]="target.kind" [item]="target.item" [categories]="catalog()?.categories ?? []" (saved)="saved()" (closed)="editing.set(null)" />
    }
  `
})
export class ManagementPage implements OnInit {
  private readonly catalogApi = inject(CatalogApi);

  readonly slug = input('categories');

  protected readonly catalog = signal<Catalog | null>(null);
  protected readonly editing = signal<{ kind: DomainKind; item: DomainItem | null } | null>(null);
  protected readonly error = signal<string | null>(null);

  protected readonly view = computed(() => VIEWS[this.slug()] ?? null);
  protected readonly label = computed(() => MANAGEMENT_SECTIONS.find((section) => section.slug === this.slug())?.label ?? 'Cadastros');

  protected readonly rows = computed<Row[]>(() => {
    const data = this.catalog();
    if (!data) {
      return [];
    }

    const empty = { sortOrder: 0, categoryId: 0, defaultAmount: 0 };
    switch (this.slug()) {
      case 'categories':
        return data.categories.map((item) => ({ ...empty, id: item.id, name: item.name, isActive: item.isActive, sortOrder: item.sortOrder, item }));
      case 'cards':
        return data.cards.map((item) => ({ ...empty, id: item.id, name: item.name, isActive: item.isActive, item }));
      case 'operation-types':
        return data.operationTypes.map((item) => ({ ...empty, id: item.id, name: item.name, isActive: item.isActive, item }));
      case 'payment-methods':
        return data.paymentMethods.map((item) => ({ ...empty, id: item.id, name: item.name, isActive: item.isActive, item }));
      case 'templates':
        return data.templates.map((item) => ({ ...empty, id: item.id, name: item.name, isActive: item.isActive, categoryId: item.billCategoryId, defaultAmount: item.defaultAmount, item }));
      default:
        return [];
    }
  });

  constructor() {
    effect(() => {
      this.slug();
      this.editing.set(null);
    });
  }

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  protected categoryName(id: number): string {
    return this.catalog()?.categories.find((category) => category.id === id)?.name ?? '';
  }

  protected edit(row: Row | null): void {
    const view = this.view();
    if (view) {
      this.editing.set({ kind: view.kind, item: row?.item ?? null });
    }
  }

  protected async saved(): Promise<void> {
    this.editing.set(null);
    await this.load();
  }

  private async load(): Promise<void> {
    try {
      this.catalog.set(await firstValueFrom(this.catalogApi.catalog()));
      this.error.set(null);
    } catch (failure) {
      this.error.set(apiErrorMessage(failure, 'Não foi possível carregar os cadastros.'));
    }
  }
}
