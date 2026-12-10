import { expect, it } from 'vitest';
import { capture, escape, isCaught, newRun, score, tick } from '../src/rules/run';
import type { Guard } from '../src/rules/guard';

const guard = (mode: Guard['mode']): Guard => ({ pos: { x: 100, y: 100 }, facing: { x: 1, y: 0 }, mode, target: null, lostMs: 0 });

it('only a chasing guard can catch', () => {
  expect(isCaught([guard('chase')], { x: 110, y: 100 })).toBe(true);
  expect(isCaught([guard('patrol')], { x: 110, y: 100 })).toBe(false);
  expect(isCaught([guard('chase')], { x: 140, y: 100 })).toBe(false);
});

it('two touches at the same moment count once', () => {
  expect(capture(capture(newRun())).captures).toBe(1);
});

it('the third capture ends in grad school', () => {
  let r = newRun();
  for (let i = 0; i < 2; i++) r = tick(capture(r), 2000);
  expect(r.outcome).toBe('playing');
  expect(capture(r).outcome).toBe('grad');
});

it('scores a clean escape and floors a bad run at zero', () => {
  const clean = escape(tick({ ...newRun(), quietBreaks: 2 }, 100_000));
  expect(score(clean, 100)).toBe(100 + 10 + 500 + 500);
  expect(score({ ...newRun(), captures: 3, spotted: true, outcome: 'grad' }, 100)).toBe(0);
});

it('walking straight out without breaking anything scores nothing', () => {
  expect(score(escape(newRun()), 0)).toBe(0);
});
