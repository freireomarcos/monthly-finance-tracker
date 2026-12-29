import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AdminCatalogApi } from '../../core/admin-catalog.api';
import { apiErrorMessage } from '../../core/api-error';
import { amountText, parseAmount } from '../../core/money-rules';
import { BillCategory, BillTemplate, Card, OperationType, PaymentMethod } from '../../core/models';
import { Alert } from '../../shared/alert';
import { MoneyMask } from '../../shared/money-mask';
import { Drawer } from '../../shared/drawer';
import { Select, SelectOption } from '../../shared/select';
import { ToastService } from '../../shared/toast';
import { ButtonModule } from 'primeng/button';
import { Field } from '../../shared/field';
import { InputText } from 'primeng/inputtext';
import { ToggleSwitch } from 'primeng/toggleswitch';
import { FormsModule } from '@angular/forms';

export type DomainKind = 'category' | 'method' | 'card' | 'operationType' | 'template';
export type DomainItem = BillCategory | PaymentMethod | Card | OperationType | BillTemplate;

interface KindText {
  noun: string;
  feminine: boolean;
}

const TEXTS: Record<DomainKind, KindText> = {
  category: { noun: 'categoria', feminine: true },
  method: { noun: 'meio de pagamento', feminine: false },
  card: { noun: 'cartão', feminine: false },
  operationType: { noun: 'tipo de operação', feminine: false },
  template: { noun: 'conta sugerida', feminine: true }
};

@Component({
  selector: 'app-domain-item-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, ToggleSwitch, InputText, Field, ButtonModule, Alert, Drawer, Select, MoneyMask],
  template: `
    <app-drawer [heading]="heading()" [narrow]="true" (closed)="closed.emit()">
      @if (error(); as message) {
        <app-alert kind="error">{{ message }}</app-alert>
      }
      <app-field label="Nome *"><input pInputText type="text" maxlength="100" [value]="name()" (input)="name.set($any($event.target).value)" /></app-field>
      @if (kind() === 'category') {
        <app-field label="Ordem de exibição"><input pInputText type="text" inputmode="numeric" [value]="sortOrder()" (input)="sortOrder.set($any($event.target).value)" /></app-field>
      }
      @if (kind() === 'template') {
        <div class="row2">
          <app-select label="Categoria *" [options]="categoryOptions()" [value]="categoryId()" (valueChange)="categoryId.set($event)" />
          <app-field label="Valor padrão (R$)"><input pInputText type="text" inputmode="decimal" appMoney placeholder="0,00" [value]="amount()" (input)="amount.set($any($event.target).value)" /></app-field>
        </div>
        <p class="drawer-ajuda">Contas que os usuários já criaram a partir desta sugestão não mudam.</p>
      }
      @if (kind() === 'category') {
        <label class="switch-line"><p-toggleswitch [ngModel]="investment()" (ngModelChange)="investment.set($event)" /><span>Categoria de investimento</span></label>
        <p class="drawer-ajuda">Contas desta categoria são aportes: ficam fora do comprometimento da renda e somam no total investido.</p>
      }
      @if (item()) {
        <label class="switch-line"><p-toggleswitch  [ngModel]="active()" (ngModelChange)="active.set($event)" /><span>Ativo</span></label>
      }
      <ng-container drawer-footer>
        <button pButton variant="outlined" severity="secondary" type="button" (click)="closed.emit()">Cancelar</button>
        <button pButton type="button" [disabled]="busy() || !valid()" (click)="save()">Salvar</button>
      </ng-container>
    </app-drawer>
  `
})
export class DomainItemDrawer implements OnInit {
  private readonly api = inject(AdminCatalogApi);
  private readonly toast = inject(ToastService);

  readonly kind = input.required<DomainKind>();
  readonly item = input<DomainItem | null>(null);
  readonly categories = input<BillCategory[]>([]);
  readonly saved = output<void>();
  readonly closed = output<void>();

  protected readonly name = signal('');
  protected readonly sortOrder = signal('');
  protected readonly categoryId = signal<number | null>(null);
  protected readonly amount = signal('');
  protected readonly active = signal(true);
  protected readonly investment = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly heading = computed(() => {
    const text = TEXTS[this.kind()];
    if (this.item()) {
      return `Editar ${text.noun}`;
    }

    return `${text.feminine ? 'Nova' : 'Novo'} ${text.noun}`;
  });

  protected readonly categoryOptions = computed<SelectOption<number>[]>(() =>
    this.categories()
      .filter((category) => category.isActive || category.id === this.categoryId())
      .map((category) => ({ value: category.id, label: category.name }))
  );

  protected readonly valid = computed(() => {
    if (this.name().trim().length === 0) {
      return false;
    }

    if (this.kind() === 'category') {
      return Number.isInteger(Number(this.sortOrder()));
    }

    return this.kind() !== 'template' || (this.categoryId() !== null && parseAmount(this.amount()) >= 0);
  });

  ngOnInit(): void {
    const item = this.item();
    this.name.set(item?.name ?? '');
    this.active.set(item?.isActive ?? true);
    this.investment.set(item !== null && 'isInvestment' in item ? item.isInvestment : false);
    if (item && 'sortOrder' in item) {
      this.sortOrder.set(String(item.sortOrder));
    } else {
      this.sortOrder.set(String(this.categories().reduce((max, category) => Math.max(max, category.sortOrder), 0) + 1));
    }

    if (item && 'billCategoryId' in item) {
      this.categoryId.set(item.billCategoryId);
      this.amount.set(amountText(item.defaultAmount));
    }
  }

  protected async save(): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      await this.send();
      await this.sendActive();
      this.toast.show('Cadastro salvo.');
      this.saved.emit();
    } catch (failure) {
      this.error.set(apiErrorMessage(failure));
    } finally {
      this.busy.set(false);
    }
  }

  private async send(): Promise<void> {
    const item = this.item();
    const name = this.name().trim();
    switch (this.kind()) {
      case 'category':
        await firstValueFrom(item ? this.api.updateCategory(item.id, name, Number(this.sortOrder()), this.investment()) : this.api.createCategory(name, Number(this.sortOrder()), this.investment()));
        break;
      case 'method':
        await firstValueFrom(item ? this.api.updatePaymentMethod(item.id, name) : this.api.createPaymentMethod(name));
        break;
      case 'card':
        await firstValueFrom(item ? this.api.updateCard(item.id, name) : this.api.createCard(name));
        break;
      case 'operationType':
        await firstValueFrom(item ? this.api.updateOperationType(item.id, name) : this.api.createOperationType(name));
        break;
      case 'template':
        await firstValueFrom(
          item
            ? this.api.updateTemplate(item.id, name, this.categoryId() ?? 0, parseAmount(this.amount()))
            : this.api.createTemplate(name, this.categoryId() ?? 0, parseAmount(this.amount()))
        );
        break;
    }
  }

  private async sendActive(): Promise<void> {
    const item = this.item();
    if (!item || item.isActive === this.active()) {
      return;
    }

    const active = this.active();
    switch (this.kind()) {
      case 'category':
        await firstValueFrom(this.api.setCategoryActive(item.id, active));
        break;
      case 'method':
        await firstValueFrom(this.api.setPaymentMethodActive(item.id, active));
        break;
      case 'card':
        await firstValueFrom(this.api.setCardActive(item.id, active));
        break;
      case 'operationType':
        await firstValueFrom(this.api.setOperationTypeActive(item.id, active));
        break;
      case 'template':
        await firstValueFrom(this.api.setTemplateActive(item.id, active));
        break;
    }
  }
}
