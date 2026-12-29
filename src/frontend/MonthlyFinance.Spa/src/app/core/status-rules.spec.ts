import { describe, expect, it } from 'vitest';
import { balanceOf, statusLabel, statusOf, surplusOf } from './status-rules';

describe('status-rules', () => {
  it('derives the status from planned and paid', () => {
    expect(statusOf(100, 0)).toBe('Pending');
    expect(statusOf(100, 40)).toBe('Partial');
    expect(statusOf(100, 100)).toBe('Paid');
    expect(statusOf(100, 115.5)).toBe('PaidWithInterest');
  });

  it('never returns negative balance or surplus', () => {
    expect(balanceOf(100, 130)).toBe(0);
    expect(surplusOf(100, 130)).toBe(30);
    expect(balanceOf(100, 40)).toBe(60);
    expect(surplusOf(100, 40)).toBe(0);
  });

  it('avoids floating point noise', () => {
    expect(balanceOf(0.3, 0.1)).toBe(0.2);
  });

  it('labels every status in portuguese', () => {
    expect(statusLabel('PaidWithInterest')).toBe('Pago com juros');
  });
});
