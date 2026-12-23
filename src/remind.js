// 사러 가는 날의 전날 저녁에 울리는 달력 알림. 파일은 브라우저 안에서 만들고 어디에도 보내지 않는다.
// 달력은 다른 기기와 맞춰질 수 있어, 적어 둔 치수는 넣지 않고 물건 이름과 주소만 넣는다.
const EVE_HOUR = 20;
const MORNING_HOUR = 9;
const LONG_MS = 15 * 60_000;
const DAY_MS = 86_400_000;
const FOLD_BYTES = 73; // 달력 파일은 한 줄이 75바이트를 넘으면 접어 적는다(RFC 5545).

/** 오늘부터 그날까지 며칠인지. 내일이면 1 */
export const daysUntil = (day, today) => Math.round((Date.parse(day) - Date.parse(today)) / DAY_MS);

/** 알림이 울릴 때. 전날 저녁 8시이고, 이미 지났으면 그날 아침 9시다. 둘 다 지났으면 null. */
export function remindAt(buyDay, now) {
  const [year, month, date] = buyDay.split('-').map(Number);
  const eve = new Date(year, month - 1, date - 1, EVE_HOUR);
  const morning = new Date(year, month - 1, date, MORNING_HOUR);
  return [eve, morning].find((at) => at > now) || null;
}
export const whenText = (at) =>
  `${at.getMonth() + 1}월 ${at.getDate()}일 ${at.getHours() === EVE_HOUR ? '저녁 8시' : '아침 9시'}`;

const two = (n) => String(n).padStart(2, '0');
/** 시간대를 적지 않는다. 그래야 어느 기기에서든 그 기기의 시각으로 울린다. */
const localTime = (at) =>
  `${at.getFullYear()}${two(at.getMonth() + 1)}${two(at.getDate())}T${two(at.getHours())}${two(at.getMinutes())}00`;
const escaped = (text) => text.replace(/[\\;,]/g, (c) => `\\${c}`).replaceAll('\n', '\\n');
function fold(line) {
  const parts = [''];
  let size = 0;
  for (const letter of line) {
    const bytes = new TextEncoder().encode(letter).length;
    if (size + bytes > FOLD_BYTES) {
      parts.push(' ');
      size = 1;
    }
    parts[parts.length - 1] += letter;
    size += bytes;
  }
  return parts.join('\r\n');
}
/** 달력에 넣을 파일의 글. */
export function calendarFile({ name, buyDay, at, url, now }) {
  const title = `${name} 사러 가기 전에, 받은 이름이 아직 걸려 있는지 보기`;
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ask-first//KO',
    'BEGIN:VEVENT',
    `UID:${encodeURIComponent(name)}-${buyDay}@ask-first`,
    `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART:${localTime(at)}`,
    `DTEND:${localTime(new Date(at.getTime() + LONG_MS))}`,
    `SUMMARY:${escaped(title)}`,
    `DESCRIPTION:${escaped(`이름은 매주 떨어져요. 그사이 떨어진 이름을 보고, 적어 둔 치수로 다시 물어보세요.\n${url}`)}`,
    `URL:${url}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:PT0M',
    `DESCRIPTION:${escaped(title)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ]
    .map(fold)
    .join('\r\n');
}
