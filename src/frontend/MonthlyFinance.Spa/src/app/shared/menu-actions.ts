import { MatTooltipModule } from '@angular/material/tooltip';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { Icon } from './icon';

@Component({
  selector: 'app-menu-actions',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatTooltipModule, MatButtonModule, MatMenuModule, Icon],
  template: `
    <button matIconButton type="button" matTooltip="Ações" [matMenuTriggerFor]="menu" [attr.aria-label]="label()" (click)="$event.stopPropagation()">
      <app-icon name="more" [size]="18" />
    </button>
    <mat-menu #menu="matMenu"><ng-content /></mat-menu>
  `
})
export class MenuActions {
  readonly label = input('Ações');
}
