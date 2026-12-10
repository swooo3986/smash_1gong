import type { FloorId } from '../rules/map';
import type { Tool } from '../rules/weapons';

const TOOL_NAMES: Record<Tool, string> = { bat: '🏏 야구배트', book: '📕 전공책' };

export interface HudState { floor: FloorId; level: number; tool: Tool }

export function createHud() {
  const el = document.createElement('div');
  el.id = 'hud';
  document.body.append(el);
  let last = '';
  return {
    update({ floor, level, tool }: HudState) {
      const bar = '▮'.repeat(level) + '▯'.repeat(10 - level);
      const html = `<span>${floor}F</span><span aria-label="파괴 단계 ${level}">파괴 ${bar}</span><span>${TOOL_NAMES[tool]}</span>`;
      if (html !== last) el.innerHTML = last = html;
    },
  };
}
