import { describe, expect, it } from 'vitest';
import { balanceAfterGoal, goalPercent, goalShortfall, principalPaid, settledPercent, surplusPercent } from './settlement-rules';

describe('settlement-rules', () => {
  it('never counts interest as settled principal', () => {
    expect(principalPaid(100, 115)).toBe(100);
    expect(principalPaid(100, 40)).toBe(40);
    expect(settledPercent(100, 115)).toBe(100);
    expect(settledPercent(200, 50)).toBe(25);
  });

  it('computes the surplus percent over the planned amount', () => {
    expect(surplusPercent(200, 210)).toBe(5);
    expect(surplusPercent(100, 100)).toBeNull();
    expect(surplusPercent(100, 40)).toBeNull();
    expect(surplusPercent(0, 10)).toBeNull();
  });

  it('computes the goal progress and ignores a zero goal', () => {
    expect(goalPercent(500, 2000)).toBe(25);
    expect(goalPercent(2500, 2000)).toBe(125);
    expect(goalPercent(500, 0)).toBeNull();
  });

  it('subtracts only the contribution still missing to reach the goal', () => {
    expect(goalShortfall(2000, 500)).toBe(1500);
    expect(goalShortfall(2000, 2500)).toBe(0);
    expect(balanceAfterGoal(3000, 2000, 500)).toBe(1500);
    expect(balanceAfterGoal(3000, 2000, 2500)).toBe(3000);
  });
});
