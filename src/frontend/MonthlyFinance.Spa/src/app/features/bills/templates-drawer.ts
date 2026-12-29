import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '../../core/api-error';
import { parseAmount } from '../../core/money-rules';
import { BillCategory, BillTemplate } from '../../core/models';
import { UserBillsApi } from '../../core/user-bills.api';
import { Alert } from '../../shared/alert';
import { MoneyMask } from '../../shared/money-mask';
import { Drawer } from '../../shared/drawer';
import { Select, SelectOption } from '../../shared/select';
import { ToastService } from '../../shared/toast';

interface OwnBill {
  name: string;
  billCategoryId: number;
  defaultAmount: number;
}

@Component({
  selector: 'app-templates-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatCheckboxModule, MatFormFieldModule, MatInputModule, Alert, Drawer, Select, MoneyMask],
  styles: `
    .group {
      margin: 0 0 14px;
    }

    .group h3 {
      margin: 0 0 4px;
    }

    .picks {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0 12px;
    }

    .own {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 6px 0;
      border-bottom: 1px solid var(--mat-sys-outline-variant);
      font-size: 13px;
    }

    .own button {
      min-width: 0;
    }

    .row3 {
      display: grid;
      grid-template-columns: 2fr 1.4fr 1fr;
      gap: 0 12px;
    }
  `,
  template: `
    <app-drawer [heading]="onboarding() ? 'Escolha as contas que você paga todo mês' : 'Adicionar contas'" [wide]="true" (closed)="closed.emit()">
      @if (error(); as message) {
        <app-alert kind="error">{{ message }}</app-alert>
      }
      <p class="drawer-ajuda">Marque as sugestões que valem para você. Se faltar alguma, cadastre a sua mais abaixo. Depois você ajusta nomes e valores em Minhas contas.</p>

      @for (group of groups(); track group.category.id) {
        <section class="group">
          <h3 class="drawer-subtitle">{{ group.category.name }}</h3>
          <div class="picks">
            @for (template of group.templates; track template.id) {
              <mat-checkbox [checked]="selected().has(template.id)" (change)="toggle(template.id, $event.checked)">{{ template.name }}</mat-checkbox>
            }
          </div>
        </section>
      } @empty {
        <p class="drawer-ajuda">Todas as sugestões já foram adicionadas.</p>
      }

      <hr class="drawer-section" />
      <h3 class="drawer-subtitle">Contas próprias</h3>
      @for (own of ownBills(); track $index) {
        <div class="own">
          <span>{{ own.name }}</span>
          <button matButton="text" type="button" (click)="removeOwn($index)">Remover</button>
        </div>
      }
      <div class="row3">
        <mat-form-field>
          <mat-label>Nome</mat-label>
          <input matInput type="text" maxlength="100" [value]="ownName()" (input)="ownName.set($any($event.target).value)" />
        </mat-form-field>
        <app-select label="Categoria" [options]="categoryOptions()" [value]="ownCategory()" (valueChange)="ownCategory.set($event)" />
        <mat-form-field>
          <mat-label>Valor (R$)</mat-label>
          <input matInput type="text" inputmode="decimal" appMoney placeholder="0,00" [value]="ownAmount()" (input)="ownAmount.set($any($event.target).value)" />
        </mat-form-field>
      </div>
      <button matButton="outlined" type="button" [disabled]="!ownValid()" (click)="addOwn()">Adicionar à lista</button>

      @if (canJoinMonth()) {
        <hr class="drawer-section" />
        <mat-checkbox [checked]="includeInMonth()" (change)="includeInMonth.set($event.checked)">Incluir também no mês atual</mat-checkbox>
      }

      <ng-container drawer-footer>
        <span class="drawer-footer-start drawer-ajuda">{{ total() }} conta(s) selecionada(s)</span>
        <button matButton="outlined" type="button" (click)="closed.emit()">Cancelar</button>
        <button matButton="filled" type="button" [disabled]="busy() || total() === 0" (click)="save()">{{ onboarding() ? 'Começar a usar' : 'Adicionar' }}</button>
      </ng-container>
    </app-drawer>
  `
})
export class TemplatesDrawer {
  private readonly api = inject(UserBillsApi);
  private readonly toast = inject(ToastService);

  readonly categories = input.required<BillCategory[]>();
  readonly templates = input.required<BillTemplate[]>();
  readonly linkedTemplateIds = input<number[]>([]);
  readonly onboarding = input(false);
  readonly canJoinMonth = input(false);
  readonly saved = output<void>();
  readonly closed = output<void>();

  protected readonly selected = signal<Set<number>>(new Set());
  protected readonly ownBills = signal<OwnBill[]>([]);
  protected readonly ownName = signal('');
  protected readonly ownCategory = signal<number | null>(null);
  protected readonly ownAmount = signal('');
  protected readonly includeInMonth = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly categoryOptions = computed<SelectOption<number>[]>(() => this.categories()
      .filter((category) => category.isActive)
      .map((category) => ({ value: category.id, label: category.name })));
  protected readonly groups = computed(() =>
    this.categories()
      .map((category) => ({
        category,
        templates: this.templates().filter((template) => template.isActive && template.billCategoryId === category.id && !this.linkedTemplateIds().includes(template.id))
      }))
      .filter((group) => group.templates.length > 0)
  );
  protected readonly total = computed(() => this.selected().size + this.ownBills().length);
  protected readonly ownValid = computed(() => this.ownName().trim().length > 0 && this.ownCategory() !== null && parseAmount(this.ownAmount()) >= 0);

  protected toggle(id: number, checked: boolean): void {
    this.selected.update((current) => {
      const next = new Set(current);
      if (checked) {
        next.add(id);
      } else {
        next.delete(id);
      }

      return next;
    });
  }

  protected addOwn(): void {
    this.ownBills.update((list) => [...list, { name: this.ownName().trim(), billCategoryId: this.ownCategory() ?? 0, defaultAmount: parseAmount(this.ownAmount()) }]);
    this.ownName.set('');
    this.ownAmount.set('');
  }

  protected removeOwn(index: number): void {
    this.ownBills.update((list) => list.filter((_, position) => position !== index));
  }

  protected async save(): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    const includeInMonth = this.includeInMonth();

    try {
      const ids = [...this.selected()];
      if (ids.length > 0) {
        await firstValueFrom(this.api.addFromTemplates(ids, includeInMonth));
      }

      for (const own of this.ownBills()) {
        await firstValueFrom(this.api.create({ ...own, includeInCurrentMonth: includeInMonth }));
      }

      this.toast.show('Contas adicionadas.');
      this.saved.emit();
    } catch (failure) {
      this.error.set(apiErrorMessage(failure));
    } finally {
      this.busy.set(false);
    }
  }
}
