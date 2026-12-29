export function variationPercent(current: number, previous: number | null): number | null {
  if (previous === null || previous === 0 || !Number.isFinite(current)) {
    return null;
  }

  return ((current - previous) / previous) * 100;
}

export function sharePercent(amount: number, total: number): number | null {
  if (total <= 0 || !Number.isFinite(amount)) {
    return null;
  }

  return (amount / total) * 100;
}

export function formatPercent(value: number, signed = false): string {
  const text = Math.abs(value).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  if (!signed || Math.round(value * 10) === 0) {
    return `${text}%`;
  }

  return `${value > 0 ? '+' : '-'}${text}%`;
}
