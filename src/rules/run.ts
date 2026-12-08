import type { Rng } from './rng';
import { rollGrades, gpa, scholarshipTier, type Grades, type Tier } from './grades';
import { BREAK_POINTS, destructionStage, type Tile } from './destruction';
import { SUBJECTS } from '../data/subjects';

export type Status = 'free' | 'researcher' | 'ended';

export interface Ending {
  kind: Tier | 'grad';
  gpa: number;
  score: number;
  timedOut: boolean;
}

export interface RunState {
  grades: Grades;
  status: Status;
  caught: number;
  breakPoints: number;
  elapsed: number;
  ending: Ending | null;
}

export const TIME_LIMIT = 900;
export const MAX_CATCHES = 3;

export const newRun = (rng: Rng): RunState => ({
  grades: rollGrades(SUBJECTS, rng),
  status: 'free',
  caught: 0,
  breakPoints: 0,
  elapsed: 0,
  ending: null,
});

export const score = (s: RunState): number =>
  Math.max(0, s.breakPoints * 10 - s.caught * 200 + Math.max(0, Math.floor(TIME_LIMIT - s.elapsed)));

export const stage = (s: RunState): number => destructionStage(s.breakPoints);

function end(s: RunState, kind: Ending['kind'], timedOut = false): RunState {
  return { ...s, status: 'ended', ending: { kind, gpa: gpa(s.grades), score: score(s), timedOut } };
}

export function onBreak(s: RunState, tile: Tile): RunState {
  const pts = BREAK_POINTS[tile];
  if (s.status === 'ended' || pts === undefined) return s;
  return { ...s, breakPoints: s.breakPoints + pts };
}

export function onCaught(s: RunState): RunState {
  if (s.status !== 'free') return s;
  const next = { ...s, caught: s.caught + 1 };
  return next.caught >= MAX_CATCHES ? end(next, 'grad') : { ...next, status: 'researcher' };
}

export function onChoreDone(s: RunState): RunState {
  return s.status === 'researcher' ? { ...s, status: 'free' } : s;
}

export function tick(s: RunState, dt: number): RunState {
  if (s.status === 'ended') return s;
  const next = { ...s, elapsed: s.elapsed + dt };
  return next.elapsed >= TIME_LIMIT ? end(next, 'none', true) : next;
}

export function onEscape(s: RunState): RunState {
  return s.status === 'free' ? end(s, scholarshipTier(gpa(s.grades))) : s;
}
