const SHORT_MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

export function monthShort(competence: string): string {
  const [year, month] = competence.split('-');
  return `${SHORT_MONTHS[Number(month) - 1]}/${year.slice(2)}`;
}

export function average(values: number[]): number {
  return values.length === 0 ? 0 : values.reduce((total, value) => total + value, 0) / values.length;
}

export function variation(current: number, previous: number): number | null {
  if (previous === 0) {
    return null;
  }

  return ((current - previous) / previous) * 100;
}

export function nextCompetences(latest: string, count: number): string[] {
  const [year, month] = latest.split('-').map(Number);
  const result: string[] = [];
  for (let step = 1; step <= count; step++) {
    const index = month - 1 + step;
    const nextYear = year + Math.floor(index / 12);
    const nextMonth = (index % 12) + 1;
    result.push(`${nextYear}-${String(nextMonth).padStart(2, '0')}-01`);
  }

  return result;
}

export function paidPercent(planned: number, due: number): number {
  return planned <= 0 ? 0 : Math.round(Math.min(100, ((planned - due) / planned) * 100));
}

export type CommitmentLevel = 'good' | 'warn' | 'high';

export const WARN_LIMIT = 60;
export const HIGH_LIMIT = 80;

export function commitmentPercent(planned: number, incomePlanned: number): number | null {
  return incomePlanned > 0 ? (planned / incomePlanned) * 100 : null;
}

export function commitmentLevel(percent: number): CommitmentLevel {
  if (percent <= WARN_LIMIT) {
    return 'good';
  }

  return percent <= HIGH_LIMIT ? 'warn' : 'high';
}

export function share(part: number, total: number): number {
  return total > 0 ? (part / total) * 100 : 0;
}

export function investmentRate(investmentPlanned: number, incomePlanned: number): number | null {
  return incomePlanned > 0 ? (investmentPlanned / incomePlanned) * 100 : null;
}

export function openingDeltas(competences: string[], openings: { date: string; amount: number }[]): number[] {
  return competences.map((competence, index) => {
    const month = competence.slice(0, 7);
    return openings
      .filter((item) => {
        const itemMonth = item.date.slice(0, 7);
        return itemMonth === month || (index === 0 && itemMonth < month);
      })
      .reduce((sum, item) => sum + item.amount, 0);
  });
}

export function runningTotals(deltas: number[]): number[] {
  let total = 0;
  return deltas.map((delta) => (total += delta));
}
