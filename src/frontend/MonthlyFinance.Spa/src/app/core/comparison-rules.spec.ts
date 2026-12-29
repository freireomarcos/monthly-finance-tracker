import { describe, expect, it } from 'vitest';
import { formatPercent, sharePercent, variationPercent } from './comparison-rules';

describe('comparison-rules', () => {
  it('computes variation against the previous month', () => {
    expect(variationPercent(155.74, 151)).toBeCloseTo(3.139, 3);
    expect(variationPercent(100, 200)).toBe(-50);
  });

  it('has no variation without a usable previous value', () => {
    expect(variationPercent(100, null)).toBeNull();
    expect(variationPercent(100, 0)).toBeNull();
  });

  it('computes the share of the income total', () => {
    expect(sharePercent(180, 18000)).toBe(1);
    expect(sharePercent(180, 0)).toBeNull();
  });

  it('formats percentages in pt-BR with optional sign', () => {
    expect(formatPercent(3.139, true)).toBe('+3,1%');
    expect(formatPercent(-50, true)).toBe('-50,0%');
    expect(formatPercent(0.01, true)).toBe('0,0%');
    expect(formatPercent(1)).toBe('1,0%');
  });
});
