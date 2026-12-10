import { expect, it } from 'vitest';
import { newStick, stickDown, stickMove, stickUp } from '../src/rules/joystick';

const held = stickMove(stickDown(newStick(), 1, { x: 100, y: 100 }), 1, { x: 300, y: 100 });

it('caps the push at full speed', () => {
  expect(held.move).toEqual({ x: 1, y: 0 });
});

it('a second finger neither takes over nor releases the stick', () => {
  expect(stickDown(held, 2, { x: 0, y: 0 })).toEqual(held);
  expect(stickMove(held, 2, { x: 0, y: 0 })).toEqual(held);
  expect(stickUp(held, 2)).toEqual(held);
});

it('lifting the finger stops the player', () => {
  expect(stickUp(held, 1)).toEqual(newStick());
});
