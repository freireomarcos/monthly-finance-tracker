import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { MatIconModule, MatIconRegistry } from '@angular/material/icon';
import { ICONS, MENU_ICONS } from './icons';

const SVG_OPEN = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">';

export function registerIcons(registry: MatIconRegistry, sanitizer: DomSanitizer): void {
  for (const [name, body] of Object.entries(ICONS)) {
    registry.addSvgIconLiteral(name, sanitizer.bypassSecurityTrustHtml(`${SVG_OPEN}${body}</svg>`));
  }

  for (const [name, body] of Object.entries(MENU_ICONS)) {
    registry.addSvgIconLiteralInNamespace('menu', name, sanitizer.bypassSecurityTrustHtml(`${SVG_OPEN}${body}</svg>`));
  }
}

@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [MatIconModule],
  template: `<mat-icon [svgIcon]="key()" [style.width.px]="size()" [style.height.px]="size()" [style.fontSize.px]="size()" aria-hidden="true" />`,
  styles: `
    app-icon {
      flex: none;
      display: inline-flex;
      align-items: center;
      vertical-align: middle;
      line-height: 0;
    }

    app-icon mat-icon {
      flex: none;
      overflow: visible;
    }

    app-icon mat-icon svg {
      width: 100%;
      height: 100%;
    }
  `
})
export class Icon {
  readonly name = input.required<string>();
  readonly size = input(16);
  readonly menu = input(false);

  protected readonly key = computed(() => (this.menu() ? `menu:${this.name()}` : this.name()));
}
