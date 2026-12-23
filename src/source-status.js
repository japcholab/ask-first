// 매일 새벽 작업이 남긴 확인 결과(data/status.json)를 읽어, 새 측정을 못 받았으면 화면에 알린다.
const SLOW_MS = 1500;
const GIVE_UP_MS = 8000;
const STALE_DAYS = 15;
const DAY_MS = 86_400_000;
const KEPT = '저장해 둔 답으로 보여 드리고 있어요.';
const WHY = {
  QUOTA_EXCEEDED: `오늘 GenRank.com에서 읽을 수 있는 횟수를 다 써서 새 답을 받지 못했어요. ${KEPT}`,
  RATE_LIMITED: `GenRank.com에 한꺼번에 많이 물어서 새 답을 받지 못했어요. ${KEPT}`,
  UNAUTHORIZED: `GenRank.com 키를 확인하지 못해 새 답을 받지 못했어요. ${KEPT}`,
  NEXT_DAY: `새 측정이 나왔는데 오늘 읽을 수 있는 횟수가 모자라요. 내일 새벽에 받을게요. ${KEPT}`,
  NO_WEEK: `아직 측정이 끝난 새 주가 없어요. ${KEPT}`,
};
export const sourceText = {
  giveUpMs: GIVE_UP_MS,
  slow: '새 측정이 있는지 확인하고 있어요. 치수표는 바로 쓸 수 있어요.',
  failed: `새 측정이 있는지 확인하지 못했어요. 인터넷 연결을 확인해 주세요. ${KEPT}`,
  status: ({ ok, code }) => (ok ? '' : WHY[code] || `GenRank.com이 제때 답하지 않아 새 답을 받지 못했어요. ${KEPT}`),
  stale: (week, today, label) =>
    Date.parse(today) - Date.parse(week) > STALE_DAYS * DAY_MS
      ? `${label(week)}에 잰 답이에요. 새 측정을 아직 받지 못했어요.`
      : '',
};
export async function watchSource({ read, show, text, stale, slowMs = SLOW_MS }) {
  show(stale);
  const slow = setTimeout(() => show(text.slow), slowMs);
  try {
    const response = await read();
    if (response.status === 404) {
      show(stale);
      return;
    } // 아직 확인한 적이 없는 날. 실패가 아니다.
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    show(text.status(await response.json()) || stale);
  } catch {
    show(text.failed);
  } finally {
    clearTimeout(slow);
  }
}
