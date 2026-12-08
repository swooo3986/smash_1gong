import { makeRng } from '../src/rules/rng';
import { rollGrades, gpa, scholarshipTier, GRADE_POINTS } from '../src/rules/grades';
import { SUBJECTS } from '../src/data/subjects';

test('same seed, same grades', () => {
  expect(rollGrades(SUBJECTS, makeRng(42))).toEqual(rollGrades(SUBJECTS, makeRng(42)));
});

test('gpa averages points', () => {
  expect(gpa({ a: 'A+', b: 'B0', c: 'F', d: 'C+' })).toBe(2.5);
});

test.each([[4.0, 'full'], [3.99, 'half'], [3.5, 'half'], [3.0, 'national'], [2.99, 'none'], [0, 'none']] as const)(
  'tier %s -> %s', (g, t) => expect(scholarshipTier(g)).toBe(t));

test('every subject gets a valid letter', () => {
  const g = rollGrades(SUBJECTS, makeRng(1));
  expect(Object.keys(g)).toEqual(SUBJECTS.map(s => s.id));
  for (const l of Object.values(g)) expect(GRADE_POINTS[l]).toBeDefined();
});

test('rng stays in [0, 1)', () => {
  const r = makeRng(3);
  for (let i = 0; i < 1000; i++) { const v = r(); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(1); }
});
