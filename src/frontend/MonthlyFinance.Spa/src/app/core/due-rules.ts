export type DueKind = 'late' | 'today' | 'soon' | 'later' | 'none';

export interface DueInfo {
  kind: DueKind;
  text: string;
}

const SOON_DAYS = 7;

function dayNumber(iso: string): number {
  const [year, month, day] = iso.split('-').map(Number);
  return Date.UTC(year, month - 1, day) / 86_400_000;
}

export function dueInfo(dueDate: string | null, today: string): DueInfo {
  if (!dueDate) {
    return { kind: 'none', text: 'Sem vencimento' };
  }

  const days = dayNumber(dueDate) - dayNumber(today);
  if (days < 0) {
    return { kind: 'late', text: `Atrasada há ${-days} d` };
  }

  if (days === 0) {
    return { kind: 'today', text: 'Vence hoje' };
  }

  if (days <= SOON_DAYS) {
    return { kind: 'soon', text: `Em ${days} ${days === 1 ? 'dia' : 'dias'}` };
  }

  return { kind: 'later', text: `Dia ${dueDate.slice(8, 10)}` };
}
