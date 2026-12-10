export function shareText(outcome: 'escaped' | 'grad', score: number, level: number): string {
  return outcome === 'escaped'
    ? `🏃 1공 탈출 성공! 파괴 단계 ${level}, ${score}점. 너도 부수러 와.`
    : `🎓 대학원 진학 엔딩. 축하합니다… 5년 뒤에 뵙겠습니다. (${score}점)`;
}

export interface ShareNav {
  share?: (data: { text: string; url: string }) => Promise<void>;
  clipboard?: { writeText: (text: string) => Promise<void> };
}

export async function shareResult(nav: ShareNav, text: string, url: string): Promise<'shared' | 'copied' | 'cancelled' | 'manual'> {
  if (nav.share) {
    try {
      await nav.share({ text, url });
      return 'shared';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelled';
    }
  }
  try {
    if (nav.clipboard) {
      await nav.clipboard.writeText(`${text} ${url}`);
      return 'copied';
    }
  } catch {
    // 인앱 브라우저는 복사도 막을 수 있다. 직접 선택하게 한다
  }
  return 'manual';
}
