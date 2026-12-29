import { Directive, ElementRef, inject } from '@angular/core';
import { maskMoney } from '../core/money-rules';

@Directive({
  selector: 'input[appMoney]',
  host: { '(input)': 'format()' }
})
export class MoneyMask {
  private readonly element = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  private formatting = false;

  protected format(): void {
    if (this.formatting) {
      return;
    }

    const masked = maskMoney(this.element.value);
    if (masked === this.element.value) {
      return;
    }

    this.element.value = masked;
    this.element.setSelectionRange(masked.length, masked.length);
    this.formatting = true;
    this.element.dispatchEvent(new Event('input', { bubbles: true }));
    this.formatting = false;
  }
}
