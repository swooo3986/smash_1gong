# 제1공학관 부수기

7층 과방에서 시작해 부수고, 경비원을 피해, 2층 출구로 탈출하는 웹 게임입니다. 세 번 잡히면 대학원에 갑니다.

## 실행

```bash
npm install
npm run dev          # 같은 와이파이의 폰에서 열려면: npm run dev -- --host
npm test
npm run build        # dist/ 폴더를 아무 정적 호스팅에나 올리면 됩니다
```

## 조작

| | PC | 폰 (가로 화면) |
|---|---|---|
| 이동 | WASD, 화살표 | 화면 왼쪽을 누르고 끌기 |
| 공격 | Space, J, 왼쪽 클릭 | 공격 버튼 |
| 도구 교체 | Q | 교체 버튼 |

주소 뒤에 `?fps`를 붙이면 화면에 fps가 표시됩니다.

## 규칙

- 야구배트는 시끄러워서 근처 경비원이 확인하러 옵니다. 전공책은 조용합니다.
- 경비원이 보는 앞에서 부수면 쫓아옵니다. 시야에서 벗어나거나 과방에 들어가면 포기합니다.
- 많이 부술수록 경비원이 늘고 빨라집니다.

설계 문서: [docs/superpowers/specs/2026-12-08-smash-1gong-design.md](docs/superpowers/specs/2026-12-08-smash-1gong-design.md)
