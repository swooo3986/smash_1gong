# 제1공학관 부수기 M1: 핵심 루프 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 7층에서 시작해 배트로 부수고, 경비원을 피하고, 잡히면 잡일을 하고, 과방에 숨고, 2층 출입구로 탈출해 평균 학점 장학금 엔딩까지 가는 한 판을 브라우저(PC, 폰)에서 끝까지 플레이할 수 있게 한다.

**Architecture:** 게임 규칙(성적, 잡힘, 파괴 단계, 점수, 시야, 길찾기, 맵 파싱)은 Phaser를 import하지 않는 순수 TypeScript 모듈 `src/rules/`에 두고 Vitest로 테스트한다. Phaser 씬(`src/scenes/`)은 규칙 모듈을 호출해 화면을 그리고 입력을 받기만 한다. 3D로 옮길 때 `src/rules/`를 그대로 재사용하기 위한 구조다.

**Tech Stack:** Vite, TypeScript(strict), Phaser 3 (`phaser@^3`), Vitest, GitHub Pages

**Spec:** `docs/superpowers/specs/2026-12-08-smash-1gong-design.md` (사람용 요약: `docs/기획서.md`)

## M1 범위

포함: 10개 층 이동(계단), 7층 시작, 2층 출입구 탈출, 1층은 막혀 있음, 야구배트로 부수기, 파괴 단계 표시, 경비원(순찰, 시야, 추격, 잡기, 절대 못 때림, 과방 진입 불가), 잡힘 → 학부연구생(잡일 "복사 100장") → 과방 리스폰, 누적 3번 잡히면 대학원생 엔딩, 과목 4개 숨겨진 성적, 평균 학점 장학금 판정, 클리어 점수, 15분 타이머(시간 초과 시 학자금 없음), 결과 공유(텍스트), 폰 가상 조이스틱, GitHub Pages 배포.

제외(다음 마일스톤, 이 계획 맨 끝 참고): 교수님, 학생회, 성적 힌트, 훔치기, 최종 목표(성적 바꾸기 / 연구실 폭파), 다른 도구, 특수 기술, 배터리, 동기, 장소 기믹, 이벤트, 업적, 1층 히든 루트, 탈출 루트 분기, 실제 1공 맵.

## Global Constraints

- 서버 없는 정적 사이트. 런타임 네트워크 요청 없음.
- UI 문구는 한국어.
- 교수님은 실명이나 실제 얼굴 없이 가상 캐릭터로만 등장. (M1에는 교수님이 없지만 데이터의 교수 이름은 가상으로 둔다.)
- `src/rules/**`는 `phaser`를 import하지 않는다. 테스트로 확인한다(Task 1).
- 경비원은 어떤 공격으로도 피해를 입지 않는다.
- 판 전체 누적 3번 잡히면 대학원생 엔딩(게임 끝).
- 장학금 기준: 평균 4.0 이상 전액, 3.5 이상 반액, 3.0 이상 국가장학금만, 3.0 미만 학자금 없음. 탈출에 성공해야만 판정한다.
- 학점은 4.5 만점 체계: A+ 4.5, A0 4.0, B+ 3.5, B0 3.0, C+ 2.5, C0 2.0, D+ 1.5, D0 1.0, F 0. 과목은 모두 같은 학점 수(단순 평균). *(계획 단계 결정: 스펙에 척도가 없어서 국내 대학 표준을 씀)*
- 한 판 제한 시간: 900초(15분).
- 타일 크기 32px, 층 하나는 40×22 타일.

## Review Focus

1. **같은 프레임에 경비원 둘이 잡음 / 잡일 화면 중 추가로 잡힘:** 잡힘은 1번만 센다. → Task 4 `catch is ignored while researcher`, Task 9 씬에서 잡일 중 경비원 일시정지.
2. **과방 문턱에서 잡힘:** 플레이어가 과방 타일 위에 있으면 경비원은 잡지 못하고 추격을 포기한다. → Task 6 `bfs never enters safe tiles`, Task 9 체크.
3. **바깥벽이나 계단, 출입구를 배트로 침:** 부서지지 않고 점수도 오르지 않는다(맵 밖으로 나가는 구멍 없음). → Task 3 `unbreakable tiles give no points`.
4. **폰 세로 화면과 화면 회전:** 게임이 화면에 맞게 축소되고 조이스틱이 동작한다. → Task 11 수동 체크.
5. **시간 초과와 탈출이 동시에:** 탈출이 먼저 처리되면 판정을 받는다. 판이 끝난 뒤 이벤트는 무시한다. → Task 4 `events after end are ignored`.

---

## File Structure

```
index.html                  Vite 진입점
vite.config.ts              base: '/smash_1gong/'
src/main.ts                 Phaser.Game 생성, 씬 등록, Scale.FIT
src/rules/rng.ts            시드 고정 난수
src/rules/grades.ts         과목, 성적 뽑기, 평균, 장학금 등급
src/rules/destruction.ts    타일별 파괴 점수, 파괴 단계
src/rules/run.ts            한 판 상태(잡힘, 시간, 점수, 엔딩), 순수 함수
src/rules/floors.ts         층 맵 데이터(문자열 격자)와 파서
src/rules/grid.ts           격자 유틸: BFS 다음 칸, 시야(canSee)
src/data/subjects.ts        과목 4개 데이터
src/scenes/GameScene.ts     맵 그리기, 플레이어, 배트, 계단, HUD
src/scenes/Guard.ts         경비원 순찰, 추격, 잡기
src/scenes/ChoreScene.ts    잡일 미니게임(복사 100장)
src/scenes/EndingScene.ts   엔딩 화면, 공유
src/scenes/TouchControls.ts 가상 조이스틱, 공격 버튼
tests/*.test.ts             rules 테스트
.github/workflows/pages.yml 배포
```

---

### Task 1: 프로젝트 골격

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.ts`, `tests/purity.test.ts`
- Modify: `.gitignore` (`dist/` 추가)

**Interfaces:**
- Produces: `npm run dev`, `npm run build`, `npm test` (vitest run), `npm run typecheck` (tsc --noEmit)

- [ ] **Step 1:** `npm create vite@latest` 없이 직접 구성. 의존성: `phaser@^3`, dev: `vite`, `typescript`, `vitest`. `tsconfig` strict. `vite.config.ts`에 `base: '/smash_1gong/'`, `test: { include: ['tests/**/*.test.ts'] }`.
- [ ] **Step 2:** `src/main.ts`: 1280×704 `Phaser.Game`, `scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }`, 배경 `#16181D`, 빈 `GameScene`이 "제1공학관 부수기"를 가운데 표시.
- [ ] **Step 3: 순수성 테스트 작성**

```ts
// tests/purity.test.ts
import { readdirSync, readFileSync } from 'node:fs';
test('rules never import phaser', () => {
  for (const f of readdirSync('src/rules')) {
    expect(readFileSync(`src/rules/${f}`, 'utf8')).not.toMatch(/from ['"]phaser['"]/);
  }
});
```
  `src/rules/`가 비어 있으면 테스트가 통과하므로, Task 2 이후 의미가 생긴다.
- [ ] **Step 4:** `npm test`, `npm run typecheck`, `npm run build` 모두 통과. `npm run dev` 후 브라우저에서 제목이 보이면 완료.
- [ ] **Step 5:** 커밋 `chore: Vite + Phaser + Vitest 골격`

### Task 2: 과목과 성적, 장학금 판정

**Files:**
- Create: `src/rules/rng.ts`, `src/rules/grades.ts`, `src/data/subjects.ts`
- Test: `tests/grades.test.ts`

**Interfaces:**
- Produces:
  - `type Rng = () => number` (0 이상 1 미만), `makeRng(seed: number): Rng` (mulberry32)
  - `type Letter = 'A+'|'A0'|'B+'|'B0'|'C+'|'C0'|'D+'|'D0'|'F'`, `GRADE_POINTS: Record<Letter, number>`
  - `interface Subject { id: string; name: string; professor: string }`, `SUBJECTS: Subject[]`: id 순서대로 `math` 공업수학, `circuit` 회로이론, `prog` 프로그래밍, `phys` 물리. 교수 이름은 가상(예: "김가상 교수")
  - `rollGrades(subjects: Subject[], rng: Rng): Record<string, Letter>`: 과목마다 9개 등급 중 균등하게 하나
  - `gpa(grades: Record<string, Letter>): number`: 소수 둘째 자리 반올림
  - `type Tier = 'full'|'half'|'national'|'none'`, `scholarshipTier(gpa: number): Tier`

- [ ] **Step 1: 실패하는 테스트**

```ts
test('same seed, same grades', () => {
  expect(rollGrades(SUBJECTS, makeRng(42))).toEqual(rollGrades(SUBJECTS, makeRng(42)));
});
test('gpa averages points', () => {
  expect(gpa({ a: 'A+', b: 'B0', c: 'F', d: 'C+' })).toBe(2.5);
});
test.each([[4.0,'full'],[3.99,'half'],[3.5,'half'],[3.0,'national'],[2.99,'none'],[0,'none']])(
  'tier %s -> %s', (g, t) => expect(scholarshipTier(g)).toBe(t));
test('every subject gets a valid letter', () => {
  const g = rollGrades(SUBJECTS, makeRng(1));
  expect(Object.keys(g)).toEqual(SUBJECTS.map(s => s.id));
  for (const l of Object.values(g)) expect(GRADE_POINTS[l]).toBeDefined();
});
```
- [ ] **Step 2:** `npx vitest run tests/grades.test.ts` → FAIL (모듈 없음)
- [ ] **Step 3:** 위 Interfaces대로 구현.
- [ ] **Step 4:** 같은 명령 → PASS
- [ ] **Step 5:** 커밋 `feat(rules): 과목 성적과 장학금 판정`

### Task 3: 파괴 점수와 파괴 단계

**Files:**
- Create: `src/rules/destruction.ts`
- Test: `tests/destruction.test.ts`

**Interfaces:**
- Produces:
  - `type Tile = '#'|'w'|'g'|'d'|'.'|'U'|'D'|'S'|'E'|'K'|'R'|'X'` (의미는 Task 5)
  - `BREAK_POINTS: Partial<Record<Tile, number>>` = `{ g: 1, d: 2, w: 3 }` (유리, 책상, 안쪽 벽)
  - `isBreakable(t: Tile): boolean`
  - `destructionStage(points: number): number` = `min(10, 1 + floor(points / 20))`
  - `professorHittable(stage: number): boolean` = `stage >= 5` (M2에서 사용)

- [ ] **Step 1: 실패하는 테스트**

```ts
test('stage starts at 1 and caps at 10', () => {
  expect(destructionStage(0)).toBe(1);
  expect(destructionStage(19)).toBe(1);
  expect(destructionStage(20)).toBe(2);
  expect(destructionStage(80)).toBe(5);
  expect(destructionStage(10_000)).toBe(10);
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
```
- [ ] **Step 2:** 실행 → FAIL
- [ ] **Step 3:** 구현
- [ ] **Step 4:** 실행 → PASS
- [ ] **Step 5:** 커밋 `feat(rules): 파괴 점수와 단계`

### Task 4: 한 판 상태 (잡힘, 시간, 점수, 엔딩)

**Files:**
- Create: `src/rules/run.ts`
- Test: `tests/run.test.ts`

**Interfaces:**
- Consumes: `Rng`, `rollGrades`, `gpa`, `scholarshipTier`, `Tier`, `SUBJECTS` (Task 2), `BREAK_POINTS`, `destructionStage`, `Tile` (Task 3)
- Produces:
  - `type Status = 'free' | 'researcher' | 'ended'`
  - `interface Ending { kind: Tier | 'grad'; gpa: number; score: number; timedOut: boolean }`
  - `interface RunState { grades: Record<string, Letter>; status: Status; caught: number; breakPoints: number; elapsed: number; ending: Ending | null }`
  - `TIME_LIMIT = 900`, `MAX_CATCHES = 3`
  - `newRun(rng: Rng): RunState`
  - 모두 새 객체를 돌려주는 순수 함수. `status === 'ended'`이면 입력을 그대로 돌려준다.
    - `onBreak(s, tile: Tile): RunState`: 부서지는 타일이면 `breakPoints += BREAK_POINTS[tile]`
    - `onCaught(s): RunState`: `free`일 때만 `caught++`. `caught === MAX_CATCHES`이면 `ended`, `kind: 'grad'`. 아니면 `researcher`
    - `onChoreDone(s): RunState`: `researcher` → `free`
    - `tick(s, dt: number): RunState`: `elapsed += dt`. `TIME_LIMIT` 이상이면 `ended`, `kind: 'none'`, `timedOut: true`
    - `onEscape(s): RunState`: `free`일 때만 `ended`, `kind: scholarshipTier(gpa)`
  - `score(s): number` = `breakPoints * 10 - caught * 200 + max(0, floor(TIME_LIMIT - elapsed))`, 최소 0
  - `stage(s): number` = `destructionStage(s.breakPoints)`

- [ ] **Step 1: 실패하는 테스트**

```ts
const base = () => ({ ...newRun(makeRng(7)), grades: { math: 'A+', circuit: 'A0', prog: 'A0', phys: 'B+' } as const });
test('third catch ends as grad student', () => {
  let s = base();
  for (let i = 0; i < 2; i++) { s = onCaught(s); expect(s.status).toBe('researcher'); s = onChoreDone(s); }
  s = onCaught(s);
  expect(s.status).toBe('ended'); expect(s.ending?.kind).toBe('grad');
});
test('catch is ignored while researcher', () => {
  const s = onCaught(onCaught(base()));
  expect(s.caught).toBe(1);
});
test('escape judges scholarship by gpa', () => {
  const s = onEscape(base()); // (4.5+4+4+3.5)/4 = 4.0
  expect(s.ending).toMatchObject({ kind: 'full', gpa: 4, timedOut: false });
});
test('cannot escape while researcher', () => {
  expect(onEscape(onCaught(base())).status).toBe('researcher');
});
test('timeout ends with no scholarship', () => {
  const s = tick(base(), 900);
  expect(s.ending).toMatchObject({ kind: 'none', timedOut: true });
});
test('events after end are ignored', () => {
  const done = onEscape(base());
  expect(tick(done, 900)).toBe(done);
  expect(onCaught(done)).toBe(done);
});
test('score', () => {
  let s = onBreak(onBreak(base(), 'w'), '#'); // 3 points
  s = onChoreDone(onCaught(s));
  s = tick(s, 100);
  expect(score(s)).toBe(30 - 200 + 800);
});
```
- [ ] **Step 2:** 실행 → FAIL
- [ ] **Step 3:** 구현
- [ ] **Step 4:** 실행 → PASS
- [ ] **Step 5:** 커밋 `feat(rules): 한 판 상태와 엔딩 판정`

### Task 5: 층 맵 데이터와 파서

**Files:**
- Create: `src/rules/floors.ts`
- Test: `tests/floors.test.ts`

**Interfaces:**
- Consumes: `Tile` (Task 3)
- Produces:
  - 타일 문자: `#` 바깥벽(안 부서짐), `w` 안쪽 벽, `g` 유리, `d` 책상, `.` 바닥, `U` 올라가는 계단, `D` 내려가는 계단, `S` 시작(7층만), `E` 출입구(2층만), `K` 과방 바닥(경비원 진입 불가), `R` 과방 리스폰 지점(7층 과방 안), `X` 막힌 곳(1층 히든 루트 자리, M1에서는 벽처럼 동작)
  - `interface Floor { level: number; tiles: Tile[][]; guardPath: [number, number][] }` (`[x, y]` 타일 좌표, 순서대로 왕복)
  - `FLOOR_W = 40`, `FLOOR_H = 22`
  - `FLOORS: Floor[]` (index 0 = 1층 … index 9 = 10층)
  - `parseFloor(level: number, rows: string[], guardPath: [number, number][]): Floor`: 크기가 다르거나 모르는 문자가 있으면 throw
  - `findTile(f: Floor, t: Tile): [number, number] | null`
  - `isWalkable(t: Tile): boolean`: `. U D S E K R`
- 맵 구성: 공용 템플릿 함수 하나로 10개 층을 만든다. 가운데 가로 복도, 위아래로 강의실과 연구실(안쪽 벽 `w`, 창 `g`, 책상 `d`)을 두고, `U`와 `D`는 모든 층의 같은 좌표에 둔다. 10층에는 `U`가 없고 1층에는 `D`가 없다. 7층에 과방(`K` 영역 + `R` 하나)과 `S`, 2층에 `E`를 둔다. 1층 복도 끝에는 `X`를 둔다. 경비원 순찰로는 2~10층 복도. *(실제 1공 배치는 비상대피도를 받은 뒤 M4에서 Tiled로 교체한다. shortcut: 템플릿 맵, 실제 배치 자료가 오면 교체)*

- [ ] **Step 1: 실패하는 테스트**

```ts
test('10 floors of the right size', () => {
  expect(FLOORS).toHaveLength(10);
  for (const f of FLOORS) { expect(f.tiles).toHaveLength(FLOOR_H); for (const r of f.tiles) expect(r).toHaveLength(FLOOR_W); }
});
test('start on 7F, exit on 2F, respawn in 7F 과방', () => {
  expect(findTile(FLOORS[6], 'S')).not.toBeNull();
  expect(findTile(FLOORS[1], 'E')).not.toBeNull();
  expect(findTile(FLOORS[6], 'R')).not.toBeNull();
  FLOORS.forEach((f, i) => { if (i !== 6) expect(findTile(f, 'S')).toBeNull(); if (i !== 1) expect(findTile(f, 'E')).toBeNull(); });
});
test('stairs line up between floors', () => {
  for (let i = 0; i < 9; i++) expect(findTile(FLOORS[i], 'U')).toEqual(findTile(FLOORS[i + 1], 'D'));
  expect(findTile(FLOORS[9], 'U')).toBeNull(); expect(findTile(FLOORS[0], 'D')).toBeNull();
});
test('border is unbreakable wall', () => {
  for (const f of FLOORS) { expect(f.tiles[0].every(t => t === '#')).toBe(true); expect(f.tiles.every(r => r[0] === '#' && r[FLOOR_W - 1] === '#')).toBe(true); }
});
test('guard paths stay on walkable non-safe tiles', () => {
  for (const f of FLOORS) for (const [x, y] of f.guardPath) { expect(isWalkable(f.tiles[y][x])).toBe(true); expect(f.tiles[y][x]).not.toBe('K'); }
});
test('parseFloor rejects bad input', () => {
  expect(() => parseFloor(1, ['#?'], [])).toThrow();
});
```
- [ ] **Step 2:** 실행 → FAIL
- [ ] **Step 3:** 구현
- [ ] **Step 4:** 실행 → PASS
- [ ] **Step 5:** 커밋 `feat(rules): 10개 층 템플릿 맵`

### Task 6: 길찾기와 시야

**Files:**
- Create: `src/rules/grid.ts`
- Test: `tests/grid.test.ts`

**Interfaces:**
- Consumes: `Tile`, `isWalkable` (Task 5)
- Produces:
  - `type P = [number, number]`
  - `nextStep(tiles: Tile[][], from: P, to: P, blocked?: (t: Tile) => boolean): P | null`: 4방향 BFS. `to`로 가는 최단 경로의 첫 칸. 갈 수 없거나 `from === to`면 `null`. 기본 `blocked`는 걷지 못하는 타일 또는 `K`(경비원용).
  - `canSee(tiles: Tile[][], eye: P, facing: number /* 라디안 */, target: P, range = 6, halfAngle = Math.PI / 4): boolean`: 거리가 range 이하이고, 각도 안이고, 사이에 걸을 수 없는 타일(벽, 유리, 책상)이 없으면 true. 시선은 Bresenham 직선. 과방(`K`) 안의 target은 보여도 상관없다(잡기 금지는 Guard가 처리).

- [ ] **Step 1: 실패하는 테스트**

```ts
const t = (rows: string[]) => rows.map(r => [...r]) as Tile[][];
const room = t(['#######', '#.....#', '#.#w#.#', '#.....#', '#######']);
test('bfs goes around walls', () => { expect(nextStep(room, [1, 1], [1, 3])).toEqual([1, 2]); });
test('bfs returns null when unreachable', () => { expect(nextStep(t(['#####', '#.#.#', '#####']), [1, 1], [3, 1])).toBeNull(); });
test('bfs never enters safe tiles', () => { expect(nextStep(t(['#####', '#.K.#', '#####']), [1, 1], [3, 1])).toBeNull(); });
test('sees in front, not behind', () => {
  const open = t(['#########', '#.......#', '#########']);
  expect(canSee(open, [4, 1], 0, [7, 1])).toBe(true);
  expect(canSee(open, [4, 1], 0, [1, 1])).toBe(false);
});
test('walls block sight', () => {
  const wall = t(['#######', '#..w..#', '#######']);
  expect(canSee(wall, [1, 1], 0, [5, 1])).toBe(false);
});
test('range limit', () => {
  const long = t(['############', '#..........#', '############']);
  expect(canSee(long, [1, 1], 0, [8, 1], 6)).toBe(false);
});
```
- [ ] **Step 2:** 실행 → FAIL
- [ ] **Step 3:** 구현
- [ ] **Step 4:** 실행 → PASS
- [ ] **Step 5:** 커밋 `feat(rules): BFS 길찾기와 시야 판정`

### Task 7: 게임 화면: 맵, 이동, 계단, HUD

**Files:**
- Create: `src/scenes/GameScene.ts` (Task 1의 빈 씬 교체)
- Modify: `src/main.ts`

**Interfaces:**
- Consumes: `FLOORS`, `findTile`, `isWalkable` (Task 5), `newRun`, `tick`, `stage`, `RunState`, `TIME_LIMIT` (Task 4), `makeRng` (Task 2)
- Produces (Task 8~11이 사용):
  - `GameScene` 필드: `run: RunState`, `floorIndex: number`, `player: Phaser.Physics.Arcade.Sprite`, `walls: Phaser.Physics.Arcade.StaticGroup`
  - `GameScene.loadFloor(index: number, spawn: [number, number]): void`: 층 다시 그리기, 해당 층 경비원 생성(Task 9)
  - `GameScene.tileAt(x: number, y: number): [number, number]`: 월드 좌표 → 타일 좌표
  - `GameScene.moveInput: { x: number; y: number }`: 키보드나 터치에서 채움(-1~1)

- [ ] **Step 1:** 그래픽은 임시로 Phaser `Graphics` 사각형만 쓴다(벽 회색, 유리 하늘색, 책상 갈색, 과방 초록, 계단 노랑, 출입구 파랑, X 진회색). 플레이어는 주황 원. Arcade 물리, 걸을 수 없는 타일마다 정적 바디.
- [ ] **Step 2:** 시드는 `Date.now()`. `newRun` 후 7층의 `S`에서 시작. WASD와 방향키로 이동(속도 160px/s).
- [ ] **Step 3:** `U`나 `D` 타일에 들어가면 위층이나 아래층으로 가고, 도착한 층의 반대 계단 바로 옆 바닥 칸에 선다. 계단을 오가며 왕복하지 않도록 계단 타일을 벗어나기 전에는 다시 발동하지 않는다.
- [ ] **Step 4:** HUD(화면 고정): 왼쪽 위에 `7F`, `파괴 ▮▮▯… (단계/10)`, `잡힘 0/3`, 남은 시간 `14:59`. `update`에서 `run = tick(run, dt / 1000)`.
- [ ] **Step 5: 수동 확인** `npm run dev`: 7층에서 시작, 벽을 통과하지 못함, 계단으로 1층부터 10층까지 오감, 1층 `X`는 지나갈 수 없음, 시간이 줄어듦. `npm run typecheck && npm test` 통과.
- [ ] **Step 6:** 커밋 `feat: 층 이동과 HUD`

### Task 8: 야구배트로 부수기

**Files:**
- Modify: `src/scenes/GameScene.ts`

**Interfaces:**
- Consumes: `isBreakable` (Task 3), `onBreak`, `stage` (Task 4)
- Produces: `GameScene.swingBat(): void` (Task 11 공격 버튼이 호출)

- [ ] **Step 1:** 스페이스 또는 마우스 클릭으로 휘두르기. 바라보는 방향 앞 1칸, 대각선 포함 3칸을 친다. 쿨다운 350ms.
- [ ] **Step 2:** 맞은 타일이 `isBreakable`이면 바닥(`.`)으로 바꾸고, 정적 바디를 없애고, `run = onBreak(run, tile)`. 부서진 상태는 층별로 기억해서 다시 와도 부서져 있다.
- [ ] **Step 3:** 손맛: 파편 파티클 6~10개, `cameras.main.shake(80, 0.004)`, 부서지는 타일 색 깜빡임.
- [ ] **Step 4: 수동 확인:** 유리, 책상, 안쪽 벽은 부서지고 HUD 파괴 단계가 오름. 바깥벽, 계단, 출입구, 과방, X는 안 부서짐.
- [ ] **Step 5:** 커밋 `feat: 야구배트 파괴`

### Task 9: 경비원

**Files:**
- Create: `src/scenes/Guard.ts`
- Modify: `src/scenes/GameScene.ts`

**Interfaces:**
- Consumes: `nextStep`, `canSee` (Task 6), `Floor.guardPath` (Task 5), `onCaught` (Task 4)
- Produces: `class Guard { constructor(scene: GameScene, path: [number, number][]); update(dt: number): void; paused: boolean; destroy(): void }`

- [ ] **Step 1:** 상태 `patrol | chase | return`. 순찰은 `guardPath`를 순서대로 왕복(속도 90px/s). 바라보는 방향 앞에 반투명 시야 부채꼴을 그린다(범위 6칸, ±45°).
- [ ] **Step 2:** 매 300ms마다 `canSee`가 참이면 `chase`. 머리 위에 "!". 추격 속도 150px/s(플레이어보다 느림). `nextStep`으로 한 칸씩 쫓는다. 3초 동안 안 보이거나 길이 없으면(플레이어가 과방 안) `return`으로 순찰로에 복귀.
- [ ] **Step 3:** 플레이어와 0.6타일 이내이고 플레이어 타일이 `K`가 아니면 잡는다: `run = onCaught(run)`. `ended`면 EndingScene(Task 10), 아니면 모든 경비원 `paused = true` 후 ChoreScene(Task 10).
- [ ] **Step 4:** 배트는 경비원에게 아무 효과가 없다(충돌 대상에서 제외).
- [ ] **Step 5: 수동 확인:** 시야에 들어가면 쫓아옴, 과방에 들어가면 포기하고 돌아감, 배트로 쳐도 그대로, 잡히면 잡힘 1/3.
- [ ] **Step 6:** 커밋 `feat: 경비원 순찰, 시야, 추격`

### Task 10: 잡일, 리스폰, 탈출, 엔딩

**Files:**
- Create: `src/scenes/ChoreScene.ts`, `src/scenes/EndingScene.ts`
- Modify: `src/scenes/GameScene.ts`, `src/main.ts`

**Interfaces:**
- Consumes: `onChoreDone`, `onEscape`, `score`, `Ending` (Task 4), `GRADE_POINTS`, `SUBJECTS` (Task 2)
- Produces: `EndingScene` 시작 데이터 `{ ending: Ending; grades: Record<string, Letter> }`

- [ ] **Step 1:** ChoreScene(GameScene 위에 오버레이, GameScene `update`는 경비원만 멈추고 타이머는 계속 흐름): "학부연구생이 되었습니다. 복사 100장!" 스페이스나 탭 1번에 5장씩, 20번이면 완료. 완료하면 `run = onChoreDone(run)`, 7층 `R`로 리스폰, 경비원 재개.
- [ ] **Step 2:** 2층 `E` 타일에 들어가면 `run = onEscape(run)`. 시간 초과(`tick` 결과가 `ended`)도 EndingScene으로 간다.
- [ ] **Step 3:** EndingScene 문구:
  - `full` "전액 장학금!", `half` "반액 장학금", `national` "국가장학금만…", `none` "학자금 없음. 다음 학기에 뵙겠습니다", 시간 초과면 "시간 초과. 학자금 없음", `grad` "대학원 진학 엔딩. 축하합니다… 5년 뒤에 뵙겠습니다."
  - 과목별 성적표(이때 처음 공개), 평균 학점, 클리어 점수, 버튼 [다시 하기] [공유하기].
- [ ] **Step 4:** 공유: `navigator.share({ title: '제1공학관 부수기', text: '<엔딩 문구> · 평균 <gpa> · 점수 <score>', url: location.href })`. 없으면 `navigator.clipboard.writeText(text + ' ' + url)` 후 "복사됨" 표시.
- [ ] **Step 5: 수동 확인:** 3번 잡히면 대학원 엔딩, 잡일 후 과방에서 다시 시작, 2층 출입구로 나가면 성적표와 장학금, 시간 초과 엔딩(테스트할 때는 `TIME_LIMIT`를 잠시 줄여서 확인하고 되돌림), 공유 버튼.
- [ ] **Step 6:** 커밋 `feat: 잡일, 탈출, 엔딩`

### Task 11: 폰 조작

**Files:**
- Create: `src/scenes/TouchControls.ts`
- Modify: `src/scenes/GameScene.ts`, `index.html`

**Interfaces:**
- Consumes: `GameScene.moveInput`, `GameScene.swingBat()` (Task 7, 8)

- [ ] **Step 1:** 터치 기기(`this.sys.game.device.input.touch`)에서만 왼쪽 아래 가상 조이스틱(반지름 60px, 끈 거리 비율로 `moveInput` 설정)과 오른쪽 아래 공격 버튼을 표시. 멀티터치 2개(`input.addPointer(1)`).
- [ ] **Step 2:** `index.html`: `<meta name="viewport" content="width=device-width, initial-scale=1, user-scalable=no">`, `body { margin:0; background:#16181D; touch-action:none; overflow:hidden }`.
- [ ] **Step 3: 수동 확인:** 브라우저 개발자 도구 모바일 에뮬레이션(세로, 가로 전환)에서 이동, 공격, ChoreScene 탭, 엔딩 버튼 동작. 화면 회전 시 비율 유지.
- [ ] **Step 4:** 커밋 `feat: 터치 조작`

### Task 12: GitHub Pages 배포

**Files:**
- Create: `.github/workflows/pages.yml`

- [ ] **Step 1:** 워크플로: `push` to `main` → `npm ci` → `npm test` → `npm run build` → `actions/upload-pages-artifact` (`dist`) → `actions/deploy-pages`. 권한 `pages: write`, `id-token: write`.
- [ ] **Step 2:** 로컬 확인 `npm run build && npx vite preview`에서 `/smash_1gong/` 경로로 정상 실행.
- [ ] **Step 3:** 커밋 `ci: GitHub Pages 배포`. 저장소 Settings → Pages → Source를 "GitHub Actions"로 바꾸는 것은 사용자가 해야 함을 보고에 적는다.

---

## 다음 마일스톤 (각각 별도 계획으로)

- **M2 교수님과 성적:** 교수님(과목별, 파괴 5단계부터 타격), 성적 힌트(소문, 족보 미니게임), 훔치기 4종(그냥, 복사, 외우기, 사진), 최종 목표(행정실 성적 바꾸기 / 연구실 폭파 보스전), 들킴과 잠입 보너스, 완전범죄
- **M3 1공 사람들과 기술:** 학생회 퀴즈, 조교, 미화원, 대학원생 선배, 동기 매수와 DM 팝업, 폰 배터리, 실내 흡연과 테라스, 동아리 찬스, 스태미나, 도구 추가(전공책, 계산기, 유선 마우스, 소화기, 폭탄들)
- **M4 1공답게:** 실제 비상대피도 기반 Tiled 맵, 장소 기믹(엘리베이터, 차단기, 화재경보, 자판기, 화장실), 수업과 쉬는 시간, 교수 일정, 랜덤 이벤트
- **M5 다시 하고 싶게:** 탈출 루트 분기, 1층 히든 루트, 업적, 결과 이미지 저장, 사운드와 아트
