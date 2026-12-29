import { describe, expect, it } from 'vitest';
import { competenceKey, competenceLabel, formatDay, isEditable, nextCompetence } from './competence-rules';

describe('competence-rules', () => {
  it('labels the month in portuguese', () => {
    expect(competenceLabel('2027-03-01')).toBe('Março 2027');
  });

  it('moves to the next month across years', () => {
    expect(nextCompetence('2026-12-01')).toBe('2027-01-01');
    expect(nextCompetence('2027-01-01')).toBe('2027-02-01');
  });

  it('keeps only year and month for urls', () => {
    expect(competenceKey('2027-01-01')).toBe('2027-01');
  });

  it('is editable only for the latest month', () => {
    expect(isEditable('2027-01-01', '2027-01-01')).toBe(true);
    expect(isEditable('2026-12-01', '2027-01-01')).toBe(false);
    expect(isEditable('2027-01-01', null)).toBe(false);
  });

  it('formats a day as dd/MM/yyyy', () => {
    expect(formatDay('2027-01-05')).toBe('05/01/2027');
  });
});
