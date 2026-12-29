export function parseAmount(text: string): number {
  const normalized = text.trim().replace(/\s/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
  const value = Number(normalized);
  return Number.isFinite(value) ? Math.round(value * 100) / 100 : NaN;
}

export function amountText(value: number): string {
  return value ? formatMoney(value) : '';
}

export function formatMoney(value: number): string {
  return value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

const MAX_DIGITS = 12;

export function maskMoney(text: string): string {
  const typed = text.replace(/\D/g, '').slice(0, MAX_DIGITS);
  if (typed === '') {
    return '';
  }

  const digits = typed.replace(/^0+/, '').padStart(3, '0');
  const integer = digits.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${integer},${digits.slice(-2)}`;
}
