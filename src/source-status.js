// 매일 새벽 작업이 남긴 확인 결과(data/status.json)를 읽어, 새 측정을 못 받았으면 화면에 알린다. 문구는 messages.js에 있다.
import { SOURCE } from './messages.js';

const SLOW_MS = 1500;
export const GIVE_UP_MS = 8000;
const STALE_DAYS = 15;
const DAY_MS = 86_400_000;

const whyNot = ({ ok, code }) => (ok ? '' : SOURCE.why[code] || SOURCE.late);
/** 측정한 지 오래됐으면 그 말을, 아니면 빈 글을 돌려준다. */
export const staleText = (week, today, label) =>
  Date.parse(today) - Date.parse(week) > STALE_DAYS * DAY_MS ? SOURCE.old(label(week)) : '';

/** show(글, 다시 확인할 수 있는지)로 화면에 적는다. 다시 확인하기는 연결이 끊긴 때에만 쓸모가 있다. */
export async function watchSource({ read, show, stale, slowMs = SLOW_MS }) {
  show(stale, false);
  const slow = setTimeout(() => show(SOURCE.slow, false), slowMs);
  try {
    const response = await read();
    if (response.status === 404) {
      show(stale, false);
      return;
    } // 아직 확인한 적이 없는 날. 실패가 아니다.
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    show(whyNot(await response.json()) || stale, false);
  } catch {
    show(SOURCE.failed, true);
  } finally {
    clearTimeout(slow);
  }
}
