import { readdirSync, readFileSync } from 'node:fs';

test('rules never import phaser', () => {
  for (const f of readdirSync('src/rules')) {
    expect(readFileSync(`src/rules/${f}`, 'utf8')).not.toMatch(/from ['"]phaser['"]/);
  }
});
