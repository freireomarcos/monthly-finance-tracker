import { describe, expect, it } from 'vitest';
import { dueInfo } from './due-rules';

describe('due-rules', () => {
  it('has no due info without a due date', () => {
    expect(dueInfo(null, '2027-01-10')).toEqual({ kind: 'none', text: 'Sem vencimento' });
  });

  it('flags overdue bills with the number of days', () => {
    expect(dueInfo('2027-01-07', '2027-01-10')).toEqual({ kind: 'late', text: 'Atrasada há 3 d' });
  });

  it('flags bills due today', () => {
    expect(dueInfo('2027-01-10', '2027-01-10').kind).toBe('today');
  });

  it('flags bills due within a week as soon', () => {
    expect(dueInfo('2027-01-11', '2027-01-10')).toEqual({ kind: 'soon', text: 'Em 1 dia' });
    expect(dueInfo('2027-01-17', '2027-01-10')).toEqual({ kind: 'soon', text: 'Em 7 dias' });
  });

  it('shows the day for bills due later', () => {
    expect(dueInfo('2027-01-25', '2027-01-10')).toEqual({ kind: 'later', text: 'Dia 25' });
  });

  it('handles month boundaries', () => {
    expect(dueInfo('2027-02-02', '2027-01-30').kind).toBe('soon');
    expect(dueInfo('2027-01-30', '2027-02-02')).toEqual({ kind: 'late', text: 'Atrasada há 3 d' });
  });
});
