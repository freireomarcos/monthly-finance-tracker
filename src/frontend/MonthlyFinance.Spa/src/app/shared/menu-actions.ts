import { ChangeDetectionStrategy, Component, ViewEncapsulation, input } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { Popover } from 'primeng/popover';
import { TooltipModule } from 'primeng/tooltip';
import { Icon } from './icon';

@Component({
  selector: 'app-menu-actions',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [ButtonModule, Popover, TooltipModule, Icon],
  template: `
    <button pButton variant="text" severity="secondary" appIconBtn type="button" pTooltip="Ações" [attr.aria-label]="label()" (click)="$event.stopPropagation(); pop.toggle($event)">
      <app-icon name="more" [size]="18" />
    </button>
    <p-popover #pop>
      <div class="menu-actions" (click)="pop.hide()"><ng-content /></div>
    </p-popover>
  `,
  styles: `
    .menu-actions {
      display: grid;
      min-width: 160px;
      gap: 2px;
    }

    .menu-actions button {
      justify-content: flex-start;
      width: 100%;
    }
  `
})
export class MenuActions {
  readonly label = input('Ações');
}
