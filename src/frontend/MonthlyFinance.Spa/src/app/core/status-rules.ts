import { BillStatus } from './models';
import { TagColor } from '../shared/tag';

export function balanceOf(planned: number, paid: number): number {
  return Math.max(0, round(planned - paid));
}

export function surplusOf(planned: number, paid: number): number {
  return Math.max(0, round(paid - planned));
}

export function statusOf(planned: number, paid: number): BillStatus {
  if (paid <= 0) {
    return 'Pending';
  }

  if (balanceOf(planned, paid) > 0) {
    return 'Partial';
  }

  return surplusOf(planned, paid) > 0 ? 'PaidWithInterest' : 'Paid';
}

export function statusLabel(status: BillStatus): string {
  switch (status) {
    case 'Pending':
      return 'Pendente';
    case 'Partial':
      return 'Parcial';
    case 'Paid':
      return 'Pago';
    case 'PaidWithInterest':
      return 'Pago com juros';
  }
}

export function statusColor(status: BillStatus): TagColor {
  switch (status) {
    case 'Pending':
      return 'rose';
    case 'Partial':
      return 'amber';
    case 'Paid':
      return 'teal';
    case 'PaidWithInterest':
      return 'steel-2';
  }
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}
