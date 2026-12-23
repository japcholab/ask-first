// 한 주를 세는 규칙과, 답이 바뀌면 화면이 따라 바뀌는지.
import assert from 'node:assert/strict';
import test from 'node:test';
import { askedMap, countFresh, countNaver, countTold } from '../src/compare.js';
import { countThing, countWeek } from '../src/count.js';
import { kindById } from '../src/kinds.js';
import { nameOf } from '../src/names.js';
import { optionsFor, pickOptions } from '../src/options.js';
import { nameSpots } from '../src/read-answer.js';
import { THINGS, thingsOf } from '../src/things.js';
import { rowsOf, tagView } from '../src/view.js';

const CLAUDE = 'anthropic/claude';
const GPT = 'openai/gpt';
const TAB = 'serpapi/naver-ai-mode';
const say = (m, end, e = []) => ({
  m,
  e,
  t: `세 가지를 골랐어요.\n- 베이비루나 TS580: 가벼워요.\n- 조이로 JR2: 튼튼해요.\n${'- 살펴볼 점을 적었어요.\n'.repeat(6)}\n${end}`,
});
const ask = (text, ...responses) => ({ text, responses });
const thing = (name) => THINGS.find((t) => t.name === name);
const countOne = (name, raw) => countThing(thing(name), Object.entries(raw));

const STROLLERS = {
  a: ask(
    '가성비 좋은 유모차는?',
    say(CLAUDE, '아이 개월 수와 예산을 알려주시면 더 좁혀 드릴게요.', ['베이비루나 TS580 절충형', '조이로 JR2']),
    say(GPT, '예산을 알려주시면 골라 드릴게요.'),
  ),
  b: ask(
    '인기 있는 유모차는?',
    say(CLAUDE, '예산과 차량 종류(경차, SUV)를 알려주시면 좋아요.'),
    say(GPT, '도움이 되었길 바라요.'),
  ),
};

test('물건마다 되물은 답과 칸을 센다', () => {
  const { answers, asked, ais, fields } = countOne('유모차', STROLLERS);
  assert.deepEqual([answers, asked, ais], [4, 3, { claude: 2, gpt: 1 }]);
  assert.deepEqual(
    fields.map((f) => [f.label, f.n]),
    [
      ['예산', 3],
      ['아이 나이', 1],
      ['타는 차', 1],
    ],
  );
});
test('API의 답이 바뀌면 치수표의 순서와 수가 바뀐다', () => {
  const order = (raw) => rowsOf(countOne('유모차', raw)).map((f) => f.k);
  assert.equal(order(STROLLERS)[0], 'budget');
  const age = '아이가 몇 개월인지 알려주시면 좋아요.';
  const changed = {
    a: ask('가성비 좋은 유모차는?', say(CLAUDE, age), say(GPT, age)),
    b: ask('인기 있는 유모차는?', say(CLAUDE, age), say(GPT, '예산을 알려주시면 좋아요.')),
  };
  assert.equal(order(changed)[0], 'child');
  const html = tagView(countOne('유모차', changed), '2026-12-20');
  assert.match(html, /4편 중 3편/);
  assert.ok(html.indexOf('아이 나이') < html.indexOf('>예산<'));
});
test('줄자에는 되묻기 전에 나온 이름만 나온 자리에 건다', () => {
  const { t } = STROLLERS.a.responses[0];
  const spots = nameSpots(t, ['베이비루나 TS580 절충형', '조이로 JR2', '없는 이름'], 90);
  assert.deepEqual(
    spots.map(([, name]) => name),
    ['베이비루나 TS580', '조이로 JR2'],
  );
  assert.ok(spots[0][0] < spots[1][0]);
});
test('한 주 전체에서 AI마다 되물은 답을 센다', () => {
  const week = countWeek('2026-12-20', STROLLERS);
  assert.deepEqual([week.questions, week.answers, week.asked], [2, 4, 3]);
  assert.deepEqual(week.askedBy, { claude: 2, gpt: 1 });
});
test('먼저 물은 답과 끝에 가서 물은 답을 따로 센다', () => {
  const first = { m: GPT, e: [], t: `예산부터 알려주시면 골라 드릴게요.\n${'- 살펴볼 점을 적었어요.\n'.repeat(12)}` };
  const long = { m: CLAUDE, e: [], t: `${'- 살펴볼 점을 적었어요.\n'.repeat(30)}예산을 알려주시면 더 좁혀 드릴게요.` };
  const week = countWeek('2026-12-20', { a: ask('유모차 추천해 줘', first, long), b: ask('유모차는?', long) });
  assert.deepEqual(week.first, { n: 1, questions: [{ slug: 'a', text: '유모차 추천해 줘' }] });
  assert.equal(week.late, 2);
});

test('같은 말도 물건에 따라 다른 칸에 넣는다', () => {
  const first = (name, question, end) => countOne(name, { q: ask(question, say(CLAUDE, end)) }).fields[0].label;
  assert.equal(first('강아지 사료', '강아지 사료 추천', '나이를 알려주시면 좋아요.'), '반려동물 나이');
  assert.equal(first('아기 로션', '아기 로션 추천', '피부 타입을 알려주시면 좋아요.'), '아이 피부');
  assert.equal(first('샴푸', '샴푸 추천', '어떤 향을 좋아하시는지 알려주시면 좋아요.'), '원하는 향');
});
test('고민이나 상태만 말하면 몸의 어디인지는 물건이 말해 준다', () => {
  const labels = (name, question, end) =>
    countOne(name, { q: ask(question, say(CLAUDE, end)) }).fields.map((f) => f.label);
  assert.deepEqual(labels('청바지', '청바지 추천', '허리 사이즈를 알려주시면 좋아요.'), ['키와 체형']);
  assert.deepEqual(
    labels('뷰티 기기', '뷰티 디바이스 추천', '신경 쓰이는 점이 주름인지 여드름 고민인지 알려주시면 좋아요.'),
    ['피부 고민'],
  );
  assert.deepEqual(labels('치약', '치약 추천', '잇몸이 약하신 편인가요?'), ['잇몸과 치아']);
  assert.deepEqual(labels('샴푸', '샴푸 추천', '어떤 증상이 가장 심하신가요?'), ['두피 고민']);
});
test('다른 말 속에 든 글자를 몸으로 읽지 않는다', () => {
  const ids = (name, question, end) => countOne(name, { q: ask(question, say(CLAUDE, end)) }).fields.map((f) => f.k);
  assert.ok(
    !ids('커피머신', '커피머신 추천', '그라인더 일체형 선호 여부와 예산을 알려주시면 좋아요.').includes('body'),
  );
  assert.ok(!ids('벨트', '벨트 추천', '차 키 같은 소지품을 넣으시나요? 예산도 알려주세요.').includes('body'));
});
test('칸 이름은 AI가 그 물건에서 자주 쓴 말로 짓는다', () => {
  const often = kindById('often');
  assert.equal(
    nameOf(often, [
      ['시청 거리', 3],
      ['화면까지의 거리가 얼마인지', 1],
    ]),
    '시청 거리',
  );
  assert.equal(nameOf(often, [['얼마나 자주 쓰는지', 2]]), '얼마나 쓰나');
  assert.equal(
    nameOf(often, [
      ['세탁 빈도', 1],
      ['몇 벌인지', 1],
      ['하루 양', 1],
    ]),
    '얼마나 쓰나',
    '한 번 나온 말은 이름으로 쓰지 않는다',
  );
});
test('보기는 겹치는 말을 합치고, 예산은 금액 순서로 늘어놓는다', () => {
  const budget = kindById('budget');
  const said = optionsFor(budget, '예산', [
    '50만원 이상',
    '대략 10만 원대',
    '10만 원대 가성비',
    '30만 원 이하',
    '가격대',
  ]);
  assert.deepEqual(pickOptions(budget, new Map(said.map((o) => [o, 1]))), [
    '10만 원대',
    '30만 원 이하',
    '50만 원 이상',
  ]);
  assert.deepEqual(
    pickOptions(
      kindById('taste'),
      new Map([
        ['달콤함', 3],
        ['달콤한 맛', 2],
        ['쓴맛', 1],
      ]),
    ),
    ['달콤함', '쓴맛'],
  );
});
test('이름이 겹치는 물건을 섞지 않는다', () => {
  const names = (text) => thingsOf(text).map((t) => t.name);
  assert.deepEqual(names('강아지 개모차 추천'), ['이동장']);
  assert.deepEqual(names('위스키 추천'), ['위스키']);
  assert.deepEqual(names('멀티탭 플러그 추천'), []);
});

test('예산을 적은 질문과 안 적은 질문을 같은 물건끼리 견준다', () => {
  const raw = {
    told: ask('30만 원 이하 유모차 추천', say(CLAUDE, '아이 개월 수를 알려주시면 좋아요.')),
    untold: ask('유모차 추천', say(CLAUDE, '예산을 알려주시면 좋아요.')),
    other: ask('와인 추천', say(CLAUDE, '예산을 알려주시면 좋아요.')),
  };
  const { told, untold } = countTold(raw).budget;
  assert.deepEqual(
    [told, untold],
    [
      { answers: 1, asked: 0 },
      { answers: 1, asked: 1 },
    ],
  );
});
test('새로 묻는 것은 두 주에 모두 답한 질문에서만 찾는다', () => {
  const things = [{ name: '유모차', fields: [], questions: [{ slug: 'a' }, { slug: 'b' }, { slug: 'c' }] }];
  const now = {
    a: { gpt: ['room'], claude: ['room', 'budget'] },
    b: { gpt: ['room'] },
    c: { gpt: ['season'], claude: ['season'], tab: ['season'] },
  };
  const before = { a: { gpt: 0, claude: ['budget'] }, b: { gpt: ['budget'] } };
  assert.deepEqual(countFresh(things, now, before), [{ name: '유모차', k: 'room', label: '집 크기', n: 3, slug: 'a' }]);
});
test('네이버 AI탭은 모든 주에 답이 있는 질문만 센다', () => {
  const week = (first, second) =>
    askedMap({ a: ask('유모차 추천', say(TAB, first)), ...(second && { b: ask('와인 추천', say(TAB, second)) }) });
  const quiet = '후기를 찾아드릴까요?';
  const asks = '예산이 얼마인가요?';
  const { weeks, same } = countNaver([
    ['2026-10-25', week(quiet, quiet)],
    ['2026-11-15', week(asks)],
    ['2026-12-20', week(asks, asks)],
  ]);
  assert.deepEqual(
    weeks.map((w) => [w.questions, w.asked]),
    [
      [1, 0],
      [1, 1],
      [1, 1],
    ],
  );
  assert.deepEqual(
    same.map((w) => [w.questions, w.asked]),
    [
      [2, 0],
      [2, 2],
    ],
  );
});
