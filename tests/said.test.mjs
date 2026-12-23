// 이름마다 AI가 한 말: 그 이름을 두고 한 말만 옮기는지, 되묻는 말과 다른 이름의 말을 섞지 않는지.
import assert from 'node:assert/strict';
import test from 'node:test';
import { load } from '../scripts/data.mjs';
import { questionUrl, saidView } from '../src/view.js';
import { saidOf } from '../src/said.js';

const NAMES = ['가온', '나래 2', '다솜'];
const said = (text, name) => saidOf(text, name, NAMES);

test('이름 뒤의 설명을 옮긴다', () => {
  const text = '1. 가온: 접으면 기내에 들고 탈 만큼 작고 가벼워요.\n2. 나래 2 (바퀴가 커서 흙길에서도 덜 흔들려요)';
  assert.equal(said(text, '가온'), '접으면 기내에 들고 탈 만큼 작고 가벼워요.');
  assert.equal(said(text, '나래 2'), '바퀴가 커서 흙길에서도 덜 흔들려요');
});
test('이름만 적힌 제목이면 바로 아래 설명을 옮긴다', () => {
  const text =
    '### 가온\n- 접으면 기내에 들고 탈 만큼 작고 가벼워요.\n\n### 나래 2\n- 바퀴가 커서 흙길에서도 덜 흔들려요.';
  assert.equal(said(text, '가온'), '접으면 기내에 들고 탈 만큼 작고 가벼워요.');
  assert.equal(said(text, '나래 2'), '바퀴가 커서 흙길에서도 덜 흔들려요.');
});
test('표에서는 그 줄의 설명 칸을 옮긴다', () => {
  const text = '| 이름 | 특징 | 비슷한 것 |\n|---|---|---|\n| 가온 | 접으면 기내에 들고 탈 만큼 작아요 | 나래 2 |';
  assert.equal(said(text, '가온'), '접으면 기내에 들고 탈 만큼 작아요');
});
test('다른 이름이 섞이지 않은 문장을 먼저 고른다', () => {
  const text = '가온과 나래 2가 이번에 많이 추천됐어요.\n가온은 접으면 기내에 들고 탈 만큼 작아요.';
  assert.equal(said(text, '가온'), '가온은 접으면 기내에 들고 탈 만큼 작아요.');
});
test('견주는 대상으로만 나온 이름에 다른 물건의 말을 붙이지 않는다', () => {
  assert.equal(said('다솜은 가온보다 바퀴가 커서 흙길에서도 덜 흔들려요.', '가온'), null);
});
test('이름 목록에 없는 물건의 말도 붙이지 않는다', () => {
  assert.equal(said('가성비: 가온, 라온\n- 바퀴가 커서 흙길에서도 덜 흔들려요.', '가온'), null, '여럿을 적은 제목');
  assert.equal(said('가온이 가장 가벼워요.\n라온은 바퀴가 커서 흙길에서도 덜 흔들려요.', '가온'), null, '맺은 줄 아래');
});
test('이름 뒤에 용량이나 괄호가 붙은 제목도 읽는다', () => {
  const told = '접으면 기내에 들고 탈 만큼 작고 가벼워요.';
  assert.equal(said(`가온, 30ml\n- ${told}`, '가온'), told);
  assert.equal(said(`- 가온(Gaon): ${told}`, '가온'), told);
});
test('되묻는 말과 이름만 늘어놓은 줄은 까닭으로 보지 않는다', () => {
  assert.equal(said('가온, 나래 2, 다솜', '가온'), null);
  assert.equal(said('가온\n아이 개월 수와 예산을 알려주시면 더 좁혀 드릴게요.', '가온'), null);
});
test('출처와 굵은 글씨 표시를 빼고, 길면 줄인다', () => {
  const text = `**가온**은 접으면 기내에 들고 탈 만큼 작아요 (사는이야기, 2026).`;
  assert.equal(said(text, '가온'), '가온은 접으면 기내에 들고 탈 만큼 작아요.');
  const long = said(`가온은 ${'바퀴가 커서 흙길에서도 덜 흔들리고 '.repeat(8)}가벼워요.`, '가온');
  assert.ok(long.length <= 101 && long.endsWith('…'), long);
});

test('출처 번호는 지우고, 파는 곳 안내는 까닭으로 옮기지 않는다', () => {
  const text = '가온은 접이식 유모차 목록 _xqEma7S9Aoio5NoPsLbosQ0_32 에서 가장 작게 접히는 모델이에요.';
  assert.equal(said(text, '가온'), '가온은 접이식 유모차 목록에서 가장 작게 접히는 모델이에요.');
  assert.equal(said('가온 유모차는 어느 가게의 유모차 목록에서 확인할 수 있습니다.', '가온'), null);
});

const { things } = load();
test('줄자에 거는 이름마다 한 말이 있고, 백 자를 조금 넘지 않는다', () => {
  const hung = things.flatMap(({ tape, words }) => [...tape.names, ...words.flatMap((w) => w.fresh)]);
  assert.ok(hung.every((name) => name.length === 4));
  const told = hung.map(([, , , text]) => text).filter(Boolean);
  assert.ok(told.length / hung.length > 0.95, `${told.length}/${hung.length}`);
  assert.ok(Math.max(...told.map((text) => text.length)) <= 101);
});
test('한마디를 누르면 새로 댄 이름이 먼저 나오고, 함께 댄 이름은 한 줄에 묶는다', () => {
  const together = '가온과 나래 2가 가장 가벼워요.';
  const drop = {
    slug: 'base',
    asked: '가성비 좋은 유모차는?',
    total: 3,
    names: [
      [10, '가온', 10, together],
      [20, '나래 2', 20, together],
      [30, '다솜', 30, null],
    ],
  };
  const before = saidView(drop);
  assert.equal(before.match(/<li>/g).length, 2);
  assert.equal(before.split(together).length, 2, '같은 문장은 한 번만');
  assert.doesNotMatch(before, /떨어짐|남음/);
  const word = {
    slug: 'twin',
    asked: '쌍둥이 유모차 추천해 줘',
    kept: [1],
    fresh: [[40, '라온', 40, '둘을 나란히 태워요.']],
  };
  const after = saidView(drop, word);
  assert.ok(after.indexOf('라온') < after.indexOf('가온'));
  for (const slug of ['base', 'twin']) assert.ok(after.includes(`href="${questionUrl(slug)}"`), slug);
  assert.equal(after.match(/떨어짐/g).length, 2);
  assert.equal(after.match(/남음/g).length, 1);
});
