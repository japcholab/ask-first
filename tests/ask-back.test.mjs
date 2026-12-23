// 답에서 되묻는 말을 찾고, 무엇을 물었는지 가르는 규칙. 예문은 AI가 쓰는 말투를 본떠 지었다.
import assert from 'node:assert/strict';
import test from 'node:test';
import { askBack } from '../src/ask-back.js';
import { kindOf } from '../src/kinds.js';
import { pieces } from '../src/pieces.js';

const answer = (end) => `추천합니다.\n- 가: 좋아요\n- 나: 좋아요\n- 다: 좋아요\n\n${end}`;
const fieldsOf = (text) => [
  ...new Set(
    pieces(askBack(text))
      .map((p) => kindOf(p)?.id)
      .filter(Boolean),
  ),
];
const optionsOf = (text, id) =>
  pieces(askBack(text))
    .filter((p) => kindOf(p)?.id === id)
    .flatMap((p) => p.options);
const STROLLER = answer('아이 개월 수, 주로 쓸 장소(차량·대중교통·여행), 예산을 알려주시면 더 좁혀서 추천해 드릴게요.');

test('끝에서 조건을 묻는 말을 찾고 자리를 잰다', () => {
  const hit = askBack(STROLLER);
  assert.ok(hit.at > 30 && hit.at < 60, `자리 ${hit.at}`);
  assert.match(hit.said, /개월 수/);
});
test('물은 것을 칸으로 가르고, 괄호 안의 보기를 그 칸에 넣는다', () => {
  assert.deepEqual(fieldsOf(STROLLER), ['child', 'use', 'budget']);
  assert.deepEqual(optionsOf(STROLLER, 'use'), ['차량', '대중교통', '여행']);
});
test('"아래 내용을 알려주시겠어요?" 뒤의 목록도 읽는다', () => {
  const text = answer(
    '더 딱 맞는 모델을 골라드릴 수 있도록 아래 내용을 알려주시겠어요?\n- 아기의 현재 개월 수 (신생아, 6개월 이후 등)\n- 희망 가격대 (20~30만 원대, 50만 원 전후 등)',
  );
  assert.deepEqual(fieldsOf(text), ['child', 'budget']);
  assert.deepEqual(optionsOf(text, 'budget'), ['20~30만 원대', '50만 원 전후']);
});
test('와, 나, 이나로 이어 물어도 나눈다', () => {
  assert.deepEqual(fieldsOf(answer('용도와 생각하시는 예산 범위를 알려주시면 좁혀 드릴게요.')), ['use', 'budget']);
  assert.deepEqual(fieldsOf(answer('강아지의 나이나 견종이 어떻게 되나요?')), ['pet-age', 'breed']);
});
test('지성인지 건성인지 묻는 말에서 보기를 만든다', () => {
  assert.deepEqual(optionsOf(answer('피부 타입이 지성이신가요, 아니면 건성이신가요?'), 'skin'), ['지성', '건성']);
});
test('타이어 규격의 빗금을 자르지 않는다', () => {
  assert.deepEqual(optionsOf(answer('차량 모델명이나 타이어 규격(예: 235/55R19)을 알려주세요.'), 'car'), ['235/55R19']);
});
test('"가격대가 있으신가요"에서 "있으"를 보기로 읽지 않는다', () => {
  const [piece] = pieces(askBack('이 셋을 추천해요.\n생각하시는 가격대가 있으신가요?'));
  assert.equal(piece.word, '가격대');
  assert.deepEqual(piece.options, []);
});

test('내 조건을 묻는 말이 아니면 세지 않는다', () => {
  const notAsking = {
    '후기를 찾아 준다는 제안': answer('추천해 드린 제품들의 실제 사용자 리뷰를 찾아드릴까요?'),
    '주소 속 물음표': answer('가격은 바뀔 수 있어요. https://shop.example.com/item?utm=1'),
    '매장에 문의하라는 안내': answer('재고는 매장에 문의해 확인하세요.'),
    '글 첫머리의 물음': `어떤 제품이 좋은가요?\n${'설명입니다.\n'.repeat(12)}끝입니다.`,
    '고르는 법의 소제목':
      '노트북 세 가지를 골랐어요.\n가볍게 들고 다니는 게 최고라면?\nLG 그램이 좋아요.\nAS가 편하고 갤럭시와 이어 쓰고 싶다면?\n갤럭시북이 좋아요.',
  };
  for (const [name, text] of Object.entries(notAsking)) assert.equal(askBack(text), null, name);
});
