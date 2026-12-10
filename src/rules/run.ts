import type { Guard } from './guard';
import type { Vec } from './map';

export type Outcome = 'playing' | 'escaped' | 'grad';
export interface Run {
  captures: number;
  spotted: boolean;
  elapsedMs: number;
  quietBreaks: number;
  safeMs: number;
  outcome: Outcome;
}

export const CAPTURE_DISTANCE = 20;
export const MAX_CAPTURES = 3;
const SAFE_AFTER_CAPTURE_MS = 2000;

export const newRun = (): Run =>
  ({ captures: 0, spotted: false, elapsedMs: 0, quietBreaks: 0, safeMs: 0, outcome: 'playing' });

export const tick = (run: Run, dtMs: number): Run =>
  ({ ...run, elapsedMs: run.elapsedMs + dtMs, safeMs: Math.max(0, run.safeMs - dtMs) });

export const isCaught = (guards: Guard[], player: Vec): boolean =>
  guards.some((g) => g.mode === 'chase' && Math.hypot(g.pos.x - player.x, g.pos.y - player.y) <= CAPTURE_DISTANCE);

export function capture(run: Run): Run {
  if (run.safeMs > 0 || run.outcome !== 'playing') return run;
  const captures = run.captures + 1;
  return { ...run, captures, safeMs: SAFE_AFTER_CAPTURE_MS, outcome: captures >= MAX_CAPTURES ? 'grad' : 'playing' };
}

export const escape = (run: Run): Run => ({ ...run, outcome: 'escaped' });

export function score(run: Run, points: number): number {
  const escaped = run.outcome === 'escaped';
  // 하나도 안 부수고 걸어 나가는 것이 최고 전략이 되지 않게, 탈출 보너스는 부순 판에만 준다
  const earned = escaped && points > 0;
  const perfectCrime = earned && !run.spotted ? 500 : 0;
  const timeBonus = earned ? Math.max(0, 600 - Math.floor(run.elapsedMs / 1000)) : 0;
  return Math.max(0, points + 5 * run.quietBreaks + perfectCrime + timeBonus - 200 * run.captures);
}
