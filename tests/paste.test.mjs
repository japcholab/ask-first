// 붙여 넣은 글을 재고(받은 답), 빠진 것을 찾는(상세페이지) 일.
import assert from 'node:assert/strict';
import test from 'node:test';
import { measure } from '../src/measure.js';
import { checkPage, checkedView, isWritten } from '../src/seller.js';
import { measuredView } from '../src/view.js';

const ANSWER = `유모차를 찾으신다면 이런 제품이 좋아요.\n${'- 가벼운 유모차예요.\n'.repeat(8)}아이 개월 수와 예산을 알려주시면 더 좁혀 드릴게요.`;

test('받은 답에서 어디서 무엇을 물었는지 찾고, 적어 둔 치수를 답장에 넣는다', () => {
  const result = measure(ANSWER);
  assert.equal(result.thing, '유모차');
  assert.deepEqual(
    result.fields.map((f) => f.label),
    ['아이 나이', '예산'],
  );
  assert.ok(result.hit.at > 70);
  const html = measuredView(result, { child: '8개월' });
  assert.match(html, /<span class="hand">8개월<\/span>/);
  assert.match(html, /data-reply="budget"/);
});
test('되묻는 말이 없는 답은 그렇다고 알린다', () => {
  const result = measure('이 유모차가 좋아요. 가볍고 튼튼해요.');
  assert.equal(result.hit, null);
  assert.match(measuredView(result, {}), /되묻는 말이 없어요/);
});
test('붙여 넣은 글의 꺾쇠는 글자로만 보인다', () => {
  const html = measuredView(
    measure(`추천해요.\n${'- 좋아요\n'.repeat(5)}예산<img src=x onerror=alert(1)>을 알려주세요.`),
    {},
  );
  assert.doesNotMatch(html, /<img/);
});
test('상세페이지에 적힌 것과 빠진 것을 가른다', () => {
  assert.ok(isWritten('child', '신생아부터 쓸 수 있어요'));
  assert.ok(isWritten('car', '접으면 트렁크에 들어가요'));
  assert.ok(!isWritten('budget', '값은 문의 주세요'));
  const fields = [
    { k: 'child', label: '아이 나이', quote: null },
    { k: 'budget', label: '예산', quote: { slug: 'q', text: '예산이 얼마인가요?' } },
  ];
  const result = checkPage(fields, '생후 6개월부터 22kg까지');
  assert.deepEqual(
    result.map((r) => r.has),
    [true, false],
  );
  assert.match(checkedView('유모차', result), /2가지 가운데 1가지가 적혀 있어요/);
});
