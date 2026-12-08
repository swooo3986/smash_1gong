import { makeRng } from '../src/rules/rng';
import { newRun, onBreak, onCaught, onChoreDone, onEscape, tick, score, stage, TIME_LIMIT, type RunState } from '../src/rules/run';

const base = (): RunState => ({ ...newRun(makeRng(7)), grades: { math: 'A+', circuit: 'A0', prog: 'A0', phys: 'B+' } });

test('new run starts free with hidden grades for every subject', () => {
  const s = newRun(makeRng(1));
  expect(s).toMatchObject({ status: 'free', caught: 0, breakPoints: 0, elapsed: 0, ending: null });
  expect(Object.keys(s.grades)).toEqual(['math', 'circuit', 'prog', 'phys']);
});

test('third catch ends as grad student', () => {
  let s = base();
  for (let i = 0; i < 2; i++) { s = onCaught(s); expect(s.status).toBe('researcher'); s = onChoreDone(s); }
  s = onCaught(s);
  expect(s.status).toBe('ended');
  expect(s.ending?.kind).toBe('grad');
});

test('catch is ignored while researcher', () => {
  const s = onCaught(onCaught(base()));
  expect(s.caught).toBe(1);
});

test('escape judges scholarship by gpa', () => {
  const s = onEscape(base()); // (4.5+4+4+3.5)/4 = 4.0
  expect(s.ending).toMatchObject({ kind: 'full', gpa: 4, timedOut: false });
});

test('cannot escape while researcher', () => {
  expect(onEscape(onCaught(base())).status).toBe('researcher');
});

test('timeout ends with no scholarship', () => {
  const s = tick(base(), TIME_LIMIT);
  expect(s.ending).toMatchObject({ kind: 'none', timedOut: true });
});

test('events after end are ignored', () => {
  const done = onEscape(base());
  expect(tick(done, 900)).toBe(done);
  expect(onCaught(done)).toBe(done);
  expect(onBreak(done, 'w')).toBe(done);
});

test('score', () => {
  let s = onBreak(onBreak(base(), 'w'), '#'); // 3 points
  s = onChoreDone(onCaught(s));
  s = tick(s, 100);
  expect(score(s)).toBe(30 - 200 + 800);
});

test('score never below zero', () => {
  expect(score(tick(onCaught(base()), 899.5))).toBe(0);
});

test('ending score is frozen at end', () => {
  const s = onEscape(onBreak(base(), 'd'));
  expect(s.ending?.score).toBe(score(s));
});

test('stage follows break points', () => {
  let s = base();
  for (let i = 0; i < 7; i++) s = onBreak(s, 'w'); // 21 points
  expect(stage(s)).toBe(2);
});
