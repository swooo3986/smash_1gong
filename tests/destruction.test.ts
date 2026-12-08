import { destructionStage, isBreakable, BREAK_POINTS, professorHittable } from '../src/rules/destruction';

test('stage starts at 1 and caps at 10', () => {
  expect(destructionStage(0)).toBe(1);
  expect(destructionStage(19)).toBe(1);
  expect(destructionStage(20)).toBe(2);
  expect(destructionStage(80)).toBe(5);
  expect(destructionStage(10_000)).toBe(10);
});

test('breakable tiles give points', () => {
  expect(BREAK_POINTS).toEqual({ g: 1, d: 2, w: 3 });
  for (const t of ['g', 'd', 'w'] as const) expect(isBreakable(t)).toBe(true);
});

test('unbreakable tiles give no points', () => {
  for (const t of ['#', '.', 'U', 'D', 'S', 'E', 'K', 'R', 'X'] as const) {
    expect(isBreakable(t)).toBe(false);
    expect(BREAK_POINTS[t]).toBeUndefined();
  }
});

test('professor hittable from stage 5', () => {
  expect(professorHittable(4)).toBe(false);
  expect(professorHittable(5)).toBe(true);
});
