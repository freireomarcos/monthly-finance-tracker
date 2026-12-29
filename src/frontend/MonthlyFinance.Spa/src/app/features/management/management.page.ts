import { CurrencyPipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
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
  imports: [CurrencyPipe, MatButtonModule, MatIconModule, MatTableModule, Alert, DomainItemDrawer, PageBar, SectionCard, Tag],
  styles: `
    table {
      width: 100%;
    }

    .num {
      text-align: right;
    }

    .inactive {
      color: var(--mat-sys-on-surface-variant);
    }

    tr.item-row {
      cursor: pointer;
    }

    tr.item-row:hover {
      background: var(--mat-sys-surface-container-low);
    }
  `,
  template: `
    <app-page-bar heading="Cadastros" [subtitle]="label()" />

    @if (error(); as message) {
      <app-alert kind="error">{{ message }}</app-alert>
    }

    @if (catalog() && view(); as current) {
      <app-section-card [heading]="label()" [count]="rows().length">
        <ng-container card-actions>
          <button matButton="outlined" type="button" (click)="edit(null)"><mat-icon svgIcon="plus" />{{ current.newLabel }}</button>
        </ng-container>
        <table mat-table [dataSource]="rows()">
          <ng-container matColumnDef="name">
            <th mat-header-cell *matHeaderCellDef>Nome</th>
            <td mat-cell *matCellDef="let row" [class.inactive]="!row.isActive">{{ row.name }}</td>
          </ng-container>
          <ng-container matColumnDef="order">
            <th mat-header-cell *matHeaderCellDef class="num">Ordem</th>
            <td mat-cell *matCellDef="let row" class="num">{{ row.sortOrder }}</td>
          </ng-container>
          <ng-container matColumnDef="category">
            <th mat-header-cell *matHeaderCellDef>Categoria</th>
            <td mat-cell *matCellDef="let row">{{ categoryName(row.categoryId) }}</td>
          </ng-container>
          <ng-container matColumnDef="amount">
            <th mat-header-cell *matHeaderCellDef class="num">Valor padrão</th>
            <td mat-cell *matCellDef="let row" class="num">{{ row.defaultAmount | currency: 'BRL' }}</td>
          </ng-container>
          <ng-container matColumnDef="status">
            <th mat-header-cell *matHeaderCellDef>Situação</th>
            <td mat-cell *matCellDef="let row"><app-tag [color]="row.isActive ? 'teal' : 'slate'" [text]="row.isActive ? 'Ativo' : 'Inativo'" /></td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="current.columns"></tr>
          <tr mat-row class="item-row" *matRowDef="let row; columns: current.columns" (click)="edit(row)"></tr>
        </table>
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
