import { describe, expect, it } from 'vitest';
import { average, commitmentLevel, commitmentPercent, investmentRate, monthShort, nextCompetences, openingDeltas, paidPercent, runningTotals, share, variation } from './charts-rules';

describe('charts-rules', () => {
  it('shortens the competence label', () => {
    expect(monthShort('2026-12-01')).toBe('dez/26');
    expect(monthShort('2027-01-01')).toBe('jan/27');
  });

  it('averages values and handles an empty list', () => {
    expect(average([10, 20, 30])).toBe(20);
    expect(average([])).toBe(0);
  });

  it('computes the percent variation and ignores a zero base', () => {
    expect(variation(110, 100)).toBe(10);
    expect(variation(50, 100)).toBe(-50);
    expect(variation(10, 0)).toBeNull();
  });

  it('lists the next competences across the year boundary', () => {
    expect(nextCompetences('2026-11-01', 3)).toEqual(['2026-12-01', '2027-01-01', '2027-02-01']);
  });

  it('computes the paid percent from planned and due', () => {
    expect(paidPercent(1000, 250)).toBe(75);
    expect(paidPercent(0, 0)).toBe(0);
    expect(paidPercent(100, 100)).toBe(0);
  });

  it('computes how much of the income is committed to bills', () => {
    expect(commitmentPercent(870, 1000)).toBe(87);
    expect(commitmentPercent(100, 0)).toBeNull();
  });

  it('classifies the commitment level', () => {
    expect(commitmentLevel(60)).toBe('good');
    expect(commitmentLevel(61)).toBe('warn');
    expect(commitmentLevel(80)).toBe('warn');
    expect(commitmentLevel(87)).toBe('high');
  });

  it('computes a share of a total and ignores an empty total', () => {
    expect(share(25, 100)).toBe(25);
    expect(share(5, 0)).toBe(0);
  });

  it('computes the investment rate over the income', () => {
    expect(investmentRate(500, 5000)).toBe(10);
    expect(investmentRate(500, 0)).toBeNull();
    expect(investmentRate(0, 5000)).toBe(0);
  });

  it('accumulates monthly deltas', () => {
    expect(runningTotals([100, 50, -30, 0])).toEqual([100, 150, 120, 120]);
    expect(runningTotals([])).toEqual([]);
  });

  it('openingDeltas places openings in their month and early ones in the first month', () => {
    const months = ['2027-01-01', '2027-02-01', '2027-03-01'];
    const openings = [
      { date: '2026-06-10', amount: 1000 },
      { date: '2027-02-15', amount: 250 }
    ];
    expect(openingDeltas(months, openings)).toEqual([1000, 250, 0]);
    expect(openingDeltas(months, [])).toEqual([0, 0, 0]);
  });
});
