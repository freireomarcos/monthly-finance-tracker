import { describe, expect, it } from 'vitest';
import { amountText, maskMoney, parseAmount } from './money-rules';

describe('money-rules', () => {
  it('parses brazilian and plain decimals', () => {
    expect(parseAmount('1.234,56')).toBe(1234.56);
    expect(parseAmount('72,35')).toBe(72.35);
    expect(parseAmount('250')).toBe(250);
    expect(parseAmount('100.50')).toBe(100.5);
  });

  it('returns NaN for text that is not a number', () => {
    expect(parseAmount('abc')).toBeNaN();
    expect(parseAmount('')).toBe(0);
  });

  it('shows amounts with a decimal comma', () => {
    expect(amountText(72.35)).toBe('72,35');
    expect(amountText(20)).toBe('20,00');
    expect(amountText(1234.5)).toBe('1.234,50');
    expect(amountText(0)).toBe('');
  });

  it('masks typed digits as cents', () => {
    expect(maskMoney('')).toBe('');
    expect(maskMoney('abc')).toBe('');
    expect(maskMoney('0')).toBe('0,00');
    expect(maskMoney('5')).toBe('0,05');
    expect(maskMoney('123')).toBe('1,23');
    expect(maskMoney('1,234')).toBe('12,34');
    expect(maskMoney('123456789')).toBe('1.234.567,89');
    expect(parseAmount(maskMoney('123456789'))).toBe(1234567.89);
  });
});
