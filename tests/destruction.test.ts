import { expect, it } from 'vitest';
import { cellCenter, KINDS, type Breakable, type BreakableKind } from '../src/rules/map';
import { hit, level, newDestruction } from '../src/rules/destruction';
import { aimBook, batTargets } from '../src/rules/weapons';

const thing = (id: string, kind: BreakableKind, cx = 0, cy = 0): Breakable =>
  ({ id, kind, cell: { cx, cy }, hp: KINDS[kind].hp });

it('a desk takes two hits and pays out once', () => {
  const d = newDestruction();
  const desk = thing('a', 'desk');
  expect(hit(d, [desk])).toEqual({ broken: [], gained: 0 });
  expect(hit(d, [desk])).toEqual({ broken: [desk], gained: 10 });
  expect(hit(d, [desk])).toEqual({ broken: [], gained: 0 });
  expect(d.points).toBe(10);
});

it('two broken at once pay 50% extra', () => {
  expect(hit(newDestruction(), [thing('a', 'glass'), thing('b', 'glass')]).gained).toBe(45);
});

it('destruction level runs 1 to 10', () => {
  expect([0, 99, 100, 900, 5000].map(level)).toEqual([1, 1, 2, 10, 10]);
});

const me = cellCenter({ cx: 5, cy: 5 });
const right = { x: 1, y: 0 };

it('the bat hits what is in front, not behind or far', () => {
  const targets = [thing('front', 'glass', 6, 5), thing('behind', 'glass', 4, 5), thing('far', 'glass', 8, 5)];
  expect(batTargets(me, right, targets).map((t) => t.id)).toEqual(['front']);
});

it('the book aims at the nearest visible thing, else straight ahead', () => {
  const targets = [thing('near', 'glass', 5, 7), thing('farther', 'glass', 9, 5)];
  expect(aimBook(me, right, targets, () => true)).toEqual({ x: 0, y: 1 });
  expect(aimBook(me, right, targets, () => false)).toEqual(right);
});
