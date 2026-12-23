// 내 치수: 이 기기에만 적고, 다음 물건으로 옮기고, 아이 나이는 올 때마다 다시 센다.
import assert from 'node:assert/strict';
import test from 'node:test';
import { ageText, askAroundLetter, letter, newAsks, openMine, replyLetter, shown, weekPassed } from '../src/mine.js';

function fakeStorage() {
  const box = new Map();
  return { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v), box };
}
const blocked = {
  getItem() {
    throw new Error('막힘');
  },
  setItem() {
    throw new Error('막힘');
  },
};

test('그대로인 치수는 다음 물건에도 적혀 있고, 예산은 물건마다 따로다', () => {
  const storage = fakeStorage();
  const mine = openMine(storage);
  mine.write('유모차', 'child', '2026-04');
  mine.write('유모차', 'budget', '30만 원');
  assert.deepEqual(openMine(storage).of('카시트'), { child: '2026-04' });
  assert.deepEqual(openMine(storage).of('유모차'), { child: '2026-04', budget: '30만 원' });
});
test('태어난 달은 다시 올 때마다 오늘 나이로 바뀐다', () => {
  assert.equal(ageText('2026-04', '2026-12-24'), '8개월');
  assert.equal(ageText('2026-04', '2027-03-02'), '11개월');
  assert.equal(ageText('2020-04', '2026-12-24'), '만 6살');
  assert.equal(ageText('2027-02', '2026-12-24'), '2개월 뒤에 태어남');
  assert.equal(ageText('2026-12', '2026-12-24'), '태어난 지 한 달이 안 됨');
  assert.equal(shown('child', '아직 태어나기 전', '2026-12-24'), '아직 태어나기 전');
});
test('AI에게 보낼 글에는 적은 칸만 넣는다', () => {
  assert.equal(
    letter('유모차', [
      ['아이 나이', '8개월'],
      ['예산', '30만 원'],
    ]),
    '유모차 추천해 줘.\n- 아이 나이: 8개월\n- 예산: 30만 원\n빠진 것이 있으면 추천하기 전에 먼저 물어봐 줘.',
  );
  assert.match(letter('유모차', [], '쌍둥이'), /^쌍둥이 유모차 추천해 줘\.\n빠진 것이/);
  assert.match(replyLetter([['예산', '30만 원']]), /^내 조건은 이래\. 여기에 맞춰 다시 골라 줘\.\n- 예산: 30만 원$/);
});
test('모르는 칸은 아는 사람에게 물을 글로 만든다', () => {
  assert.equal(
    askAroundLetter('안마의자를', ['키와 몸무게', '아픈 부위']),
    '안마의자를 알아보고 있어요. 이것만 알려 주세요.\n- 키와 몸무게:\n- 아픈 부위:\nAI에게 물어보기 전에 적어 두려고요.',
  );
});
test('걸어 둔 뒤로 새로 묻는 칸만 알린다', () => {
  const mine = openMine(fakeStorage());
  mine.hang('전기차', '2026-12-24', 2, ['budget', 'use']);
  assert.deepEqual(newAsks(mine.tags.전기차, ['budget', 'use', 'often']), ['often']);
  assert.deepEqual(newAsks(undefined, ['budget']), []);
});
test('걸어 둔 뒤에 새 측정이 나왔을 때만 떨어진 이름을 알린다', () => {
  const mine = openMine(fakeStorage());
  mine.hang('유모차', '2026-12-24', 2, ['child'], '2026-12-20');
  assert.equal(weekPassed(mine.tags.유모차, '2026-12-20'), false);
  assert.equal(weekPassed(mine.tags.유모차, '2026-12-27'), true);
  assert.equal(weekPassed(undefined, '2026-12-27'), false);
  mine.write('유모차', 'word', '쌍둥이');
  assert.deepEqual(mine.of('카시트'), {}, '한마디는 그 물건에만 남는다');
});
test('저장이 막힌 브라우저에서도 창을 닫을 때까지는 쓸 수 있다', () => {
  const mine = openMine(blocked);
  assert.equal(mine.canSave, false);
  mine.write('유모차', 'budget', '30만 원');
  assert.equal(mine.of('유모차').budget, '30만 원');
});
test('지우면 남지 않는다', () => {
  const storage = fakeStorage();
  const mine = openMine(storage);
  mine.write('유모차', 'child', '2026-04');
  mine.write('유모차', 'room', '원룸');
  mine.forget('child');
  assert.deepEqual(openMine(storage).keep, { room: '원룸' });
  mine.forget();
  assert.deepEqual(openMine(storage).keep, {});
});
