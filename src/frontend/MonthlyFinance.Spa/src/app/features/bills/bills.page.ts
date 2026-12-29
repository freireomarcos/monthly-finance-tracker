import { CurrencyPipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '../../core/api-error';
import { CatalogApi } from '../../core/catalog.api';
import { MonthsApi } from '../../core/months.api';
import { Catalog, UserBill } from '../../core/models';
import { UserBillsApi } from '../../core/user-bills.api';
import { Alert } from '../../shared/alert';
import { EmptyState } from '../../shared/empty-state';
import { PageBar } from '../../shared/page-bar';
import { Tag } from '../../shared/tag';
import { BillDrawer } from './bill-drawer';
import { TemplatesDrawer } from './templates-drawer';

@Component({
  selector: 'app-bills-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CurrencyPipe, MatButtonModule, MatCardModule, MatIconModule, MatTableModule, Alert, EmptyState, PageBar, Tag, BillDrawer, TemplatesDrawer],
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
    <app-page-bar heading="Minhas contas" subtitle="Cadastro das contas que se repetem todo mês">
      <button matButton="outlined" type="button" (click)="templatesOpen.set(true)"><mat-icon svgIcon="plus" />Adicionar de sugestões</button>
      <button matButton="filled" type="button" (click)="editing.set('new')"><mat-icon svgIcon="plus" />Nova conta</button>
    </app-page-bar>

    @if (error(); as message) {
      <app-alert kind="error">{{ message }}</app-alert>
    }

    @if (loaded() && bills().length === 0) {
      <app-empty-state>
        Nenhuma conta cadastrada
        <button empty-action matButton="filled" type="button" (click)="templatesOpen.set(true)">Escolher contas</button>
      </app-empty-state>
    } @else {
      <mat-card appearance="outlined">
        <table mat-table [dataSource]="bills()">
          <ng-container matColumnDef="name">
            <th mat-header-cell *matHeaderCellDef>Conta</th>
            <td mat-cell *matCellDef="let bill" [class.inactive]="!bill.isActive">{{ bill.name }}</td>
          </ng-container>
          <ng-container matColumnDef="category">
            <th mat-header-cell *matHeaderCellDef>Categoria</th>
            <td mat-cell *matCellDef="let bill">{{ categoryName(bill.billCategoryId) }}</td>
          </ng-container>
          <ng-container matColumnDef="dueDay">
            <th mat-header-cell *matHeaderCellDef>Vencimento</th>
            <td mat-cell *matCellDef="let bill">{{ bill.dueDay ? 'Dia ' + bill.dueDay : '-' }}</td>
          </ng-container>
          <ng-container matColumnDef="amount">
            <th mat-header-cell *matHeaderCellDef class="num">Valor padrão</th>
            <td mat-cell *matCellDef="let bill" class="num">{{ bill.defaultAmount | currency: 'BRL' }}</td>
          </ng-container>
          <ng-container matColumnDef="origin">
            <th mat-header-cell *matHeaderCellDef>Origem</th>
            <td mat-cell *matCellDef="let bill"><app-tag [color]="bill.billTemplateId ? 'steel' : 'slate'" [text]="bill.billTemplateId ? 'Template' : 'Própria'" /></td>
          </ng-container>
          <ng-container matColumnDef="status">
            <th mat-header-cell *matHeaderCellDef>Situação</th>
            <td mat-cell *matCellDef="let bill"><app-tag [color]="bill.isActive ? 'teal' : 'slate'" [text]="bill.isActive ? 'Ativa' : 'Inativa'" /></td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="columns"></tr>
          <tr mat-row class="item-row" *matRowDef="let row; columns: columns" (click)="editing.set(row)"></tr>
        </table>
      </mat-card>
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

  protected readonly columns = ['name', 'category', 'dueDay', 'amount', 'origin', 'status'];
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
