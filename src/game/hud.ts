import type { FloorId } from '../rules/map';
import { MAX_CAPTURES } from '../rules/run';
import type { Tool } from '../rules/weapons';

const TOOL_NAMES: Record<Tool, string> = { bat: '🏏 야구배트', book: '📕 전공책' };

export interface HudState { floor: FloorId; level: number; tool: Tool; captures: number; fps?: number }

export function createHud() {
  const el = document.createElement('div');
  el.id = 'hud';
  document.body.append(el);
  const banner = document.createElement('div');
  banner.id = 'banner';
  banner.setAttribute('role', 'status');
  banner.hidden = true;
  document.body.append(banner);
  let bannerTimer = 0;
  let last = '';
  return {
    banner(text: string) {
      banner.textContent = text;
      banner.hidden = false;
      clearTimeout(bannerTimer);
      bannerTimer = window.setTimeout(() => (banner.hidden = true), 1500);
    },
    update({ floor, level, tool, captures, fps }: HudState) {
      const bar = '▮'.repeat(level) + '▯'.repeat(10 - level);
      const html = `<span>${floor}F</span><span aria-label="파괴 단계 ${level}">파괴 ${bar}</span><span>${TOOL_NAMES[tool]}</span><span>잡힘 ${captures}/${MAX_CAPTURES}</span>${fps === undefined ? '' : `<span>${fps} fps</span>`}`;
      if (html !== last) el.innerHTML = last = html;
    },
  };
}
