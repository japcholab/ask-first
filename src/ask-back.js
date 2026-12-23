// AI 답에서 '되묻는 말'을 찾아 자리를 잰다. 한 주의 답을 셀 때와 화면에서 받은 답을 잴 때 같은 규칙을 쓴다.

// 본문만 남긴다: 출처 줄, 안내 줄, 주소, 굵은 글씨 표시를 뺀다.
const SOURCE_LINE = /^\[\d+\]/;
const NOTICE = /AI 답변으로 정확하지/;
const LINK = /\(?\[[^\]]*\]\(https?:[^)]*\)\)?|https?:\/\/\S+|\S*\.(?:com|kr|net|php)\S*/g;
const MARKS = /\*\*|`|\s*\[[\d, ]+\]/g;
export const bodyLines = (text) =>
  text
    .replace(LINK, '')
    .split('\n')
    .map((line) => line.replace(MARKS, '').trim())
    .filter((line) => line && !SOURCE_LINE.test(line) && !NOTICE.test(line));

// 내 조건을 묻는 말은 '알려 주시면'처럼 부탁하거나 물음표로 끝난다.
export const GIVE =
  /(?:알려|말씀해|말해|공유해|남겨|적어)\s*(?:주시면|주면|주세요|주시겠어요|주시겠습니까|주실래요|줄래요|주시기)/;
const QUESTION = /[가-힣)]\s*\?/;
// 물음표가 있어도 내 조건을 묻는 말이 아닌 것
const OFFER = /(?:드릴까요|볼까요|할까요|일까요|을까요|될까요)\s*\?/; // '후기를 찾아드릴까요?'는 제안이다.
const HEADING = /(?:다면|라면|으면|려면|때|분|경우)\s*\?/; // '휴대성이 최고라면?'은 고르는 법의 소제목이다.
const SHOP = /고객센터|판매처에|매장에 .{0,12}(?:문의|확인)|직원에게|상담/; // 가게에 물어보라는 안내

const TAIL_LINES = 10; // 되묻는 말은 답의 마지막 열 줄 안에 온다.
const LAST_LINES = 4; // 부탁하는 말 없이 물음표만 있는 문장은 마지막 네 줄 안에서만 되묻는 말로 본다.
const BULLET = /^[-*•·]\s*|^\d+[.)]\s*/;
const LIST_FOLLOWS = /아래|다음|알려\s*주시면\s*:?$|[:：]$|주세요[.:]?$|주시겠어요\?$/;

export const sentences = (line) => line.split(/(?<=[.!?])\s+/);
const onlyQuestion = (s) => QUESTION.test(s) && !GIVE.test(s);
const asks = (s) => !SHOP.test(s) && (GIVE.test(s) || (QUESTION.test(s) && !OFFER.test(s) && !HEADING.test(s)));

/** '아래 내용을 알려 주시겠어요?' 뒤에 바로 이어지는 목록 */
function listAfter(lines, last) {
  if (!LIST_FOLLOWS.test(last.text)) return [];
  const list = [];
  for (const line of lines.slice(last.line + 1)) {
    if (BULLET.test(line)) list.push(line.replace(BULLET, ''));
    else if (list.length) break;
  }
  return list;
}
/**
 * 되묻는 말이 없으면 null.
 * at은 글 전체를 100으로 볼 때 되묻기 시작하는 자리, said는 되물은 문장, list는 그 아래 목록이다.
 */
export function askBack(text) {
  const lines = bodyLines(text);
  const found = [];
  for (let line = Math.max(0, lines.length - TAIL_LINES); line < lines.length; line += 1) {
    for (const s of sentences(lines[line])) {
      const midText = onlyQuestion(s) && line < lines.length - LAST_LINES;
      if (asks(s) && !midText) found.push({ line, text: s.replace(BULLET, '') });
    }
  }
  if (!found.length) return null;
  const body = lines.join('\n');
  const start = body.indexOf(found[0].text);
  return {
    at: Math.round((start / Math.max(1, body.length)) * 100),
    said: found.map((f) => f.text).join(' '),
    list: listAfter(lines, found.at(-1)),
  };
}

const FIRST_PART = 0.25; // 글의 앞 4분의 1
const DECIDE = /(?:정해|골라)\s*주시면/;
const TO_ME = /(?:시나요|세요|신가요|건가요)\s*\?$/;
/**
 * 추천하기 전에 먼저 물었는지. 앞 4분의 1에서 조건을 알려 달라고 하거나 나에게 묻는다.
 * 목록 속의 물음표('- 전기가 들어오나요? 없다면 등유 난로')는 고르는 법이라 세지 않는다.
 */
export function asksFirst(text) {
  const lines = bodyLines(text);
  const end = lines.join('\n').length * FIRST_PART;
  let start = 0;
  for (const line of lines) {
    const asked = (s) =>
      start + line.indexOf(s) < end && !SHOP.test(s) && (GIVE.test(s) || DECIDE.test(s) || TO_ME.test(s));
    if (start < end && !BULLET.test(line) && sentences(line).some(asked)) return true;
    start += line.length + 1;
  }
  return false;
}
