import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { ICONS, MENU_ICONS } from './icons';

const SVG_OPEN = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';

@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[style.width.px]': 'size()', '[style.height.px]': 'size()', 'aria-hidden': 'true' },
  template: `<span class="app-icon-svg" [innerHTML]="svg()"></span>`,
  styles: `
    app-icon {
      flex: none;
      display: inline-flex;
      align-items: center;
      vertical-align: middle;
      line-height: 0;
    }

    app-icon .app-icon-svg {
      display: block;
      width: 100%;
      height: 100%;
    }
  `
})
export class Icon {
  private readonly sanitizer = inject(DomSanitizer);

  readonly name = input.required<string>();
  readonly size = input(16);
  readonly menu = input(false);

  protected readonly svg = computed(() => {
    const body = (this.menu() ? MENU_ICONS : ICONS)[this.name()] ?? '';
    return this.sanitizer.bypassSecurityTrustHtml(`${SVG_OPEN}${body}</svg>`);
  });
}
