// 사러 가는 날: 전날 저녁에 울리고, 달력 파일이 규격에 맞고, 적어 둔 치수는 달력에 넣지 않는다.
import assert from 'node:assert/strict';
import test from 'node:test';
import { openMine } from '../src/mine.js';
import { calendarFile, daysUntil, remindAt, whenText } from '../src/remind.js';

const at = (day, hour) => new Date(`${day}T${String(hour).padStart(2, '0')}:00:00`);

test('알림은 사러 가는 날의 전날 저녁 8시에 울린다', () => {
  assert.equal(whenText(remindAt('2026-12-26', at('2026-12-24', 3))), '12월 25일 저녁 8시');
  assert.equal(whenText(remindAt('2027-01-01', at('2026-12-24', 3))), '12월 31일 저녁 8시');
  assert.equal(whenText(remindAt('2027-03-01', at('2026-12-24', 3))), '2월 28일 저녁 8시');
});
test('전날 저녁이 이미 지났으면 그날 아침 9시에 울리고, 그것도 지났으면 만들지 않는다', () => {
  assert.equal(whenText(remindAt('2026-12-26', at('2026-12-25', 21))), '12월 26일 아침 9시');
  assert.equal(remindAt('2026-12-26', at('2026-12-26', 10)), null);
});
test('내일 사러 가는지 센다. 해가 바뀌어도 맞다', () => {
  assert.equal(daysUntil('2026-12-25', '2026-12-24'), 1);
  assert.equal(daysUntil('2027-01-01', '2026-12-31'), 1);
  assert.equal(daysUntil('2026-12-23', '2026-12-24'), -1);
});

const file = calendarFile({
  name: '아기 침대, 범퍼',
  buyDay: '2026-12-26',
  at: remindAt('2026-12-26', at('2026-12-24', 3)),
  url: 'https://japcholab.github.io/ask-first/baby-bed/',
  now: new Date('2026-12-23T18:00:00Z'),
});
const unfolded = file.replaceAll('\r\n ', '');
test('달력 파일은 한 줄이 75바이트를 넘지 않고, 이어 붙이면 원래 글이 된다', () => {
  for (const line of file.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75, line);
  assert.match(unfolded, /SUMMARY:아기 침대\\, 범퍼 사러 가기 전에\\, 받은 이름이 아직 걸려 있는지 보기\r\n/);
  assert.match(unfolded, /\\nhttps:\/\/japcholab\.github\.io\/ask-first\/baby-bed\/\r\nURL:https/);
});
test('시각은 그 기기의 시각으로 적고, 시작할 때 알림이 울린다', () => {
  assert.match(file, /DTSTAMP:20261223T180000Z\r\nDTSTART:20261225T200000\r\nDTEND:20261225T201500\r\n/);
  assert.match(file, /BEGIN:VALARM\r\nACTION:DISPLAY\r\nTRIGGER:PT0M\r\n/);
  assert.ok(file.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n') && file.endsWith('END:VCALENDAR\r\n'));
});
test('사러 가는 날은 다시 적고 걸어도 남는다', () => {
  const box = new Map();
  const storage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) };
  const mine = openMine(storage);
  mine.plan('유모차', '2026-12-26');
  mine.hang('유모차', '2026-12-24', 2, ['child'], '2026-12-20');
  assert.equal(openMine(storage).tags.유모차.buy, '2026-12-26');
  assert.equal(openMine(storage).tags.유모차.filled, 2);
});
