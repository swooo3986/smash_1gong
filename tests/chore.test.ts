import { expect, it } from 'vitest';
import { copyPages, PAGES } from '../src/rules/chore';

const press = (times: number) => {
  let pages = 0;
  for (let i = 0; i < times; i++) pages = copyPages(pages);
  return pages;
};

it('takes exactly twenty presses to copy every page', () => {
  expect(PAGES).toBe(100);
  expect(press(1)).toBe(5);
  expect(press(19)).toBeLessThan(PAGES);
  expect(press(20)).toBe(PAGES);
});

it('never counts past the last page', () => {
  expect(press(25)).toBe(PAGES);
});
