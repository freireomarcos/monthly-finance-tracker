function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function percentOf(part: number, whole: number): number {
  return whole > 0 ? Math.round((part / whole) * 1000) / 10 : 0;
}

export function principalPaid(planned: number, paid: number): number {
  return Math.max(0, round(Math.min(planned, paid)));
}

export function settledPercent(planned: number, paid: number): number {
  return Math.min(100, percentOf(principalPaid(planned, paid), planned));
}

export function surplusPercent(planned: number, paid: number): number | null {
  return planned > 0 && paid > planned ? percentOf(round(paid - planned), planned) : null;
}

export function goalPercent(invested: number, goal: number): number | null {
  return goal > 0 ? percentOf(invested, goal) : null;
}

export function goalShortfall(goal: number, investmentPlanned: number): number {
  return Math.max(0, round(goal - investmentPlanned));
}

export function balanceAfterGoal(projected: number, goal: number, investmentPlanned: number): number {
  return round(projected - goalShortfall(goal, investmentPlanned));
}
