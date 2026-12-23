// 이름 떨어뜨리기: 질문을 한마디로 나누고, 두 답의 이름을 견주고, 이름표를 겹치지 않게 건다.
import assert from 'node:assert/strict';
import test from 'node:test';
import { askedWith, comparable, countAgain, countDrops, countLeft, countStay } from '../src/drops.js';
import { sameName } from '../src/same-name.js';
import { GAP, hangNames } from '../src/tape-pick.js';
import { THINGS } from '../src/things.js';
import { fellOf, headline, hungNames, verdict, wordedName, wordHeadline } from '../src/view.js';
import { splitQuestion } from '../src/word.js';

const thing = (name) => THINGS.find((t) => t.name === name);
const stroller = thing('유모차');

test('질문에서 물건 이름 앞의 한마디를 떼어 낸다', () => {
  assert.equal(splitQuestion('쌍둥이 유모차 추천해 줘', stroller).word, '쌍둥이');
  assert.equal(splitQuestion('가성비 좋은 유모차는?', stroller).plain, true);
  assert.equal(splitQuestion('유모차 추천해 줘', stroller).plain, true);
});
test('두 물건을 함께 묻거나 다른 물건을 물은 질문은 쓰지 않는다', () => {
  assert.equal(splitQuestion('유모차와 카시트 추천해 줘', stroller), null);
  assert.equal(splitQuestion('유모차 방풍커버 추천해 줘', stroller), null);
});
test('손으로 줄여 적은 말이 먼저이고, null로 적은 질문은 뺀다', () => {
  const questions = [
    ['a', { text: '여행용으로 좋은 경량 유모차는?', responses: [] }],
    ['b', { text: '쌍둥이 유모차 추천해 줘', responses: [] }],
    ['c', { text: '유모차 추천해 줘', responses: [] }],
  ];
  const asked = askedWith(stroller, questions, { a: '여행용 경량', b: null });
  assert.deepEqual(
    asked.map((a) => [a.slug, a.word]),
    [
      ['a', '여행용 경량'],
      ['c', ''],
    ],
  );
});

test('떨어졌다고 부풀리지 않으려고 같은 이름을 넉넉하게 본다', () => {
  assert.ok(sameName('조이로 JR2', '조이로'));
  assert.ok(sameName('나이키 페가수스 41', '나이키 페가수스 시리즈'));
  assert.ok(sameName('Acqua di Giò', '아쿠아 디 지오'));
  assert.ok(sameName('Samsung Galaxy Buds', '갤럭시 버즈3 프로'));
  assert.ok(sameName('마이펫닥터 시그니처 2.0', '마이펫닥터 강아지사료 시그니처 2.0 저알러지'));
  assert.ok(!sameName('현대 아반떼', '현대 그랜저'));
  assert.ok(!sameName('청소기 A', '청소기 B'));
});

const answer = (names, model = 'anthropic/claude') => {
  const lines = names.map((name, i) => `${i + 1}. ${name}: 가볍고 튼튼해요. 접었을 때 크기도 작아요.`);
  return { m: model, t: `${lines.join('\n')}\n\n아이 개월 수와 예산을 알려주시면 더 좁혀 드릴게요.`, e: names };
};
const questions = [
  ['base', { text: '가성비 좋은 유모차는?', responses: [answer(['가온', '나래', '다솜', '라온'])] }],
  ['twin', { text: '쌍둥이 유모차 추천해 줘', responses: [answer(['라온', '마루', '바다'])] }],
  ['other-ai', { text: '여행용 유모차 추천해 줘', responses: [answer(['가온', '나래'], 'openai/gpt')] }],
];
const at = (names) => names.map((name, i) => [10 + i * 20, name]);
const tape = { ai: 'claude', slug: 'base', at: 92, all: at(['가온', '나래', '다솜', '라온']) };

test('같은 AI가 같은 물건을 두고 한 답끼리만 견준다', () => {
  const asked = askedWith(stroller, questions);
  assert.deepEqual(
    comparable(asked, 'base', 'claude').map((a) => a.slug),
    ['twin'],
  );
});
test('한마디를 더한 답에 없는 이름이 떨어지고 새 이름이 걸린다', () => {
  const { tape: hung, words } = countDrops(tape, askedWith(stroller, questions));
  assert.equal(hung.total, 4);
  assert.equal(hung.word, '', '내 사정을 적지 않은 질문의 답');
  assert.equal(words.length, 1);
  const [{ word, left, kept, fresh }] = words;
  assert.equal(word, '쌍둥이');
  assert.equal(left, 1);
  assert.deepEqual(
    kept.map((i) => hung.names[i][1]),
    ['라온'],
  );
  assert.deepEqual(
    fresh.map(([, name]) => name),
    ['마루', '바다'],
  );
  const html = hungNames(hung, words[0]);
  assert.equal(html.filter((li) => li.includes('fell')).length, 3);
  assert.equal(html.filter((li) => li.includes('new')).length, 2);
});
test('사는 물건이 아닌 이름은 새로 걸지 않는다', () => {
  const withShop = answer(['로켓배송', '마루', '바다 TV Plus', '사랑']);
  const asked = askedWith(stroller, [
    questions[0],
    ['twin', { text: '쌍둥이 유모차 추천해 줘', responses: [withShop] }],
  ]);
  assert.deepEqual(
    countDrops(tape, asked).words[0].fresh.map(([, name]) => name),
    ['마루', '사랑'],
  );
});
test('이름표는 서로 겹치지 않고, 이미 걸린 이름표를 피한다', () => {
  const near = ['가', '나', '다', '라'].map((name, i) => [40 + i, name]);
  for (const taken of [[], [58], [20, 58]]) {
    const spots = [...hangNames(near, 92, taken).map(([, , spot]) => spot), ...taken].sort((a, b) => a - b);
    for (let i = 1; i < spots.length; i += 1) assert.ok(spots[i] - spots[i - 1] >= GAP, `${taken}: ${spots}`);
    assert.ok(spots.at(-1) < 92);
  }
});

test('한 주 전체에서 한마디를 더한 답과 말만 바꾼 답을 따로 센다', () => {
  const raw = Object.fromEntries([
    ...questions,
    ['plain', { text: '유모차 추천해 줘', responses: [answer(['가온', '나래', '사랑'])] }],
  ]);
  const { word, plain } = countLeft([stroller], raw, {});
  assert.deepEqual([word.pairs, word.names, word.left], [2, 7, 1]);
  assert.deepEqual([plain.pairs, plain.names, plain.left], [2, 7, 4]);
});
test('같은 질문을 다음 주에 그대로 물었을 때 남은 이름을 센다', () => {
  const before = { base: { text: '가성비 좋은 유모차는?', responses: [answer(['가온', '나래'])] } };
  const after = { base: { text: '가성비 좋은 유모차는?', responses: [answer(['나래', '하늘'])] } };
  assert.deepEqual(countAgain([stroller], before, after, {}), { pairs: 1, names: 2, left: 1 });
  assert.deepEqual(countStay(['가온', '나래'], after.base, 'claude'), { total: 2, left: 1 });
  assert.equal(countStay(['가온'], after.base, 'gemini'), null, '이번 주에 그 AI의 답이 없으면 세지 않는다');
});

test('제목은 어느 한마디를 눌러도 맞는 수를 적는다', () => {
  const drop = (total, ...lefts) => ({ total, words: lefts.map((left) => ({ left })) });
  assert.deepEqual(headline('유모차', drop(4, 0, 1)), ['AI가 추천한 유모차 넷,', '한마디면 셋은 떨어져요']);
  assert.deepEqual(headline('선크림', drop(6, 0, 0)), ['AI가 추천한 선크림 여섯,', '한마디면 모두 떨어져요']);
  assert.equal(headline('노트북', drop(7, 0, 4))[1], '한마디에 몇이 남을까요?');
  assert.equal(headline('에어프라이어', { ...drop(6, 0), before: '대용량' })[0], '대용량 에어프라이어 여섯,');
});
test('결과는 이름 전체로 센다', () => {
  assert.match(verdict({ word: '쌍둥이', total: 4, left: 1 }), /넷 중 <b>셋이 떨어졌어요/);
  assert.match(verdict({ word: '디럭스', total: 4, left: 0 }), /넷이 모두 떨어졌어요/);
  assert.match(verdict({ word: '가벼운', total: 2, left: 2 }), /한마디에도<br><b>둘이 모두 남았어요/);
  assert.equal(fellOf(13, 1), '13개 중 12개');
  assert.deepEqual(wordHeadline('유모차', { total: 4 }, { word: '쌍둥이', left: 1 }), [
    '쌍둥이 유모차를 물으면',
    '추천 넷 중 셋이 떨어져요',
  ]);
});
test('이미 물건 이름으로 끝나는 말에는 이름을 덧붙이지 않는다', () => {
  assert.equal(wordedName('쌍둥이', '유모차'), '쌍둥이 유모차');
  assert.equal(wordedName('흑맥주', '맥주'), '흑맥주');
  assert.equal(wordedName('', '맥주'), '맥주');
});
