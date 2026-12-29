export type ProgressLevel = 'low' | 'medium' | 'high';

export const LOW_LIMIT = 35;
export const HIGH_LIMIT = 75;

export function progressLevel(percent: number): ProgressLevel {
  if (percent < LOW_LIMIT) {
    return 'low';
  }

  return percent < HIGH_LIMIT ? 'medium' : 'high';
}
