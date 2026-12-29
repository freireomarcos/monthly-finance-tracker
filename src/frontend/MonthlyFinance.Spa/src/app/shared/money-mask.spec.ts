import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { parseAmount } from '../core/money-rules';
import { MoneyMask } from './money-mask';

@Component({
  selector: 'app-money-host',
  imports: [MoneyMask],
  template: `<input type="text" appMoney [value]="amount()" (input)="amount.set($any($event.target).value)" />`
})
class Host {
  readonly amount = signal('');
}

function type(input: HTMLInputElement, text: string): void {
  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('MoneyMask', () => {
  it('formats typed digits as cents and keeps the bound value in sync', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;

    type(input, '1');
    fixture.detectChanges();
    expect(input.value).toBe('0,01');
    expect(fixture.componentInstance.amount()).toBe('0,01');

    type(input, '0,012');
    fixture.detectChanges();
    expect(input.value).toBe('0,12');

    type(input, '1,2345');
    fixture.detectChanges();
    expect(input.value).toBe('123,45');
    expect(parseAmount(fixture.componentInstance.amount())).toBe(123.45);
  });

  it('formats a long number with thousands separators', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;

    type(input, '123456789');
    fixture.detectChanges();

    expect(input.value).toBe('1.234.567,89');
    expect(fixture.componentInstance.amount()).toBe('1.234.567,89');
  });
});
