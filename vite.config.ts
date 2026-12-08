import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: '/smash_1gong/',
  test: { include: ['tests/**/*.test.ts'], globals: true },
});
