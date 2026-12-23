// 되물은 문장을 [물은 말, 괄호 안의 보기들]로 가른다.
// '아이 개월 수, 주로 쓸 장소(차량·대중교통), 예산을 알려 주시면' → 아이 개월 수 / 장소 [차량, 대중교통] / 예산
import { GIVE, sentences } from './ask-back.js';

const FINALS = 28;
const hasFinal = (char) => (char.charCodeAt(0) - 0xac00) % FINALS > 0;
const isHangul = (char) => /[가-힣]/.test(char);
const count = (text, re) => (text.match(re) || []).length;
const insideBracket = (ahead) => count(ahead, /[(（]/g) > count(ahead, /[)）]/g);

const JOINT = /(이나|이랑|와|과|나|랑|하고|및)\s+/g;
const AFTER_FINAL = ['이나', '이랑', '과']; // 받침 뒤에만 오는 말. 와·나·랑은 받침이 없을 때 온다.
const NOT_A_JOINT = /(?:^|\s)(?:얼마|어떤|누구|무엇|언제|어디|하|혹시)$/; // '얼마나'의 '나'
/** 두 가지를 잇는 말의 자리. '나이나 견종'은 '나이'와 '견종'이다. */
function jointIn(text) {
  for (const match of text.matchAll(JOINT)) {
    const to = match.index + match[0].length;
    let mark = match[1];
    let from = match.index;
    let before = text[from - 1];
    if (mark === '및') return { from, to };
    // '나이나'는 '나이 + 나'다. 받침 없는 글자 뒤의 이나·이랑은 '이'가 앞 낱말에 속한다.
    if (['이나', '이랑'].includes(mark) && before && isHangul(before) && !hasFinal(before)) {
      from += 1;
      mark = mark.slice(1);
      before = '이';
    }
    const ahead = text.slice(0, from);
    const wrongFinal = before && isHangul(before) && mark !== '하고' && AFTER_FINAL.includes(mark) !== hasFinal(before);
    if (!before || !/[가-힣)A-Za-z]/.test(before) || wrongFinal) continue;
    if (insideBracket(ahead) || NOT_A_JOINT.test(ahead.trim())) continue;
    return { from, to };
  }
  return null;
}
/** 괄호 밖의 쉼표와 가운뎃점에서 자르고, 와·과·이나로 이은 말도 자른다. */
function split(text) {
  const parts = [''];
  let depth = 0;
  for (const char of text) {
    if ('(（['.includes(char)) depth += 1;
    if (')）]'.includes(char)) depth -= 1;
    if (!depth && ',，·/'.includes(char)) parts.push('');
    else parts[parts.length - 1] += char;
  }
  return parts.flatMap((part) => {
    const joint = jointIn(part);
    return joint ? [part.slice(0, joint.from), ...split(part.slice(joint.to))] : [part];
  });
}

// 물은 것 앞에 붙는 꾸밈말. '주로 사용하실 장소'에서 '장소'만 남긴다.
const LEAD = new RegExp(
  `^(?:${[
    '원하시면',
    '혹시',
    '참고로',
    '만약',
    '더 좁히려면',
    '그리고',
    '또는',
    '또한',
    '아니면',
    '혹은',
    '특히',
    '특별히',
    '예를 들어',
    '대략',
    '대략적인',
    '주로',
    '현재',
    '지금',
    '평소에?',
    '가장',
    '꼭',
    '핵심',
    '주요',
    '구체적인',
    '정확한',
    '필요한',
    '아래의?',
    '희망하?시?는?',
    '원하시?는',
    '생각하시?는',
    '선호하시?는',
    '사용하시?는',
    '사용 중이?신?',
    '쓰시?는',
    '쓰고 계신',
    '찾으시?는',
    '계신',
    '본인의',
    '사용자의',
    '분의',
    '사용하실',
    '사용할',
    '쓰실',
    '쓸',
    '두실',
    '둘',
    '설치하실',
    '설치할',
    '드실',
    '입으실',
    '타실',
    '신으실',
    '마시실',
    '해결하고 싶은',
    '개선하고 싶은',
    '싶은',
    '관리해야 할',
    '관리가 필요한',
  ].join('|')})\\s+(?=\\S)`,
);
const LEADS_MOST = 4;
/** '더 정확한 추천을 위해 예산과…'에서 앞의 사정을 뗀다. '어떤 반려동물을 위해 찾으시나요'는 그대로 둔다. */
const PURPOSE = /^.*?(?:원하시면|찾으시면|(?<!어떤 .{1,8})위해|드릴 수 있도록|드리려면|좁히려면)[,\s]+/;
/** '가격대가 있으신가요'에서 '가격대'만, '연령대에 따라 추천하는 제품'에서 '연령대'만 남긴다. */
const ASKING = new RegExp(
  `(?:이|가|은|는|을|를)?\\s*(?:따로|혹시|대략)?\\s*(?:${[
    '있으신가요',
    '있으신지',
    '있으세요',
    '있으시다면',
    '있다면',
    '있나요',
    '있는지',
    '어떻게 되(?:시)?나요',
    '어떻게 되세요',
    '어떤가요',
    '어떠신가요',
    '얼마나 되(?:시)?나요',
    '얼마인가요',
    '무엇인가요',
    '어디인가요',
    '정하셨나요',
  ].join('|')})$`,
);
const DEPENDS = /\s*(?:등|여부)?에 따라 .*$|(?<=\S)도? 함께$/;
const REASON = /(?:달라서|다르니|다르므로|달라지니)$/; // '구성이 달라서'는 물은 것이 아니라 까닭이다.
const REASON_FIRST = /^(?!.*따라).*?(?:달라서|다르니|다르므로|달라지니),?\s+/; // '가격은 시즌마다 달라지니, 아이 나이를…'
// 끝에 붙는 말. '나이', '용도'의 끝 글자는 조사가 아니다.
const JOSA =
  /(?:을|를|은|는|가|만|의|인지|이신지|한지|신지|정도|여부|등|(?<!나|길|높|넓|깊|종|차)이|(?<!용|빈|강|경|습|온|속|농|당|산|정|각|해상|민감|난이|선호|숙련)도)$/;
const FILLER = /^(?:있으|없으|예정|싶으|계|편|무엇|뭐|정도|건|좋으|계획|종류|기타|둘 다|유무|선호|필요)$/;
const EITHER = /^(.{1,12}?)(?:이신가요|인가요|신가요|이세요|이에요|예요)$/; // '지성이신가요, 건성이신가요'처럼 둘을 대고 묻는 말

function tidy(text) {
  let out = text
    .replace(/[“”"'‘’:：]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  for (let i = 0; i < LEADS_MOST; i += 1) out = out.replace(LEAD, '').trim();
  out = out.replace(DEPENDS, '');
  return out.replace(ASKING, '').trim() || out;
}

const OPTION_BREAK = /\s*(?:,|·|\/(?!\d)|\bvs\.?\b|또는| 대 |(?<!레)인지\s+)\s*/;
const OPTION_TAIL = /(?:\s*등|\s*(?<!레)인지|\s*여부|\s*등등)$/;
const OPTION_MOST = 16; // 글자 수. 이보다 길면 보기가 아니라 설명이다.
const optionsIn = (text) =>
  text
    .replace(/^(?:예|예시|예를 들어)\s*[:：]?\s*/, '')
    .split(OPTION_BREAK)
    .map((option) =>
      option
        .replace(OPTION_TAIL, '')
        .replace(/^[.\s]+/, '')
        .trim(),
    )
    .filter((option) => option && option.length <= OPTION_MOST);

const WITH_BRACKET = /^([^(（]*)[(（]([^)）]*)[)）]?(.*)$/;
function pieceOf(text) {
  const [, before, inside, after = ''] = text.match(WITH_BRACKET) || [];
  const hasBracket = before !== undefined;
  const word = tidy(hasBracket ? before + after : text);
  const either = hasBracket ? null : word.match(EITHER);
  let options = hasBracket ? optionsIn(inside) : [];
  if (either) options = [either[1].replace(/^.*\s(?=\S+$)/, '')];
  return { word: word.replace(JOSA, '').trim(), options: options.filter((o) => !FILLER.test(o)) };
}

const LONGEST = 40;
const POINTER_MOST = 60;
/** '아래 내용을 알려 주시겠어요?'처럼 목록을 가리키기만 하는 문장 */
const pointsToList = (head, list) =>
  list.length > 0 && head.length < POINTER_MOST && /아래|다음/.test(head) && !/예산|개월/.test(head);

export function pieces({ said, list }) {
  const heads = sentences(said)
    .map((s) => {
      const give = s.match(GIVE);
      return give ? s.slice(0, give.index) : s.replace(/\?.*$/, '');
    })
    .filter((head) => !pointsToList(head, list));
  const fromSentences = heads.flatMap((head) => split(head.replace(PURPOSE, '').replace(REASON_FIRST, '')));
  const fromList = list.flatMap((line) => (/\(/.test(line) ? [line] : split(line)));
  return [...fromSentences, ...fromList]
    .filter((part) => !REASON.test(part.replace(DEPENDS, '').trim()))
    .map(pieceOf)
    .filter(({ word }) => word.length >= 1 && word.length <= LONGEST);
}
