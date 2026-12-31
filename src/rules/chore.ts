export const PAGES = 100;
const PAGES_PER_PRESS = 5;

export const copyPages = (pages: number): number => Math.min(PAGES, pages + PAGES_PER_PRESS);
