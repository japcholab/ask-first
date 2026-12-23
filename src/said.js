// 이름마다 AI가 그 이름을 두고 한 말을 한두 문장 찾는다. 까닭을 읽어야 떨어진 이름과 새 이름을 견줄 수 있다.
// 답 전체는 싣지 않는다. 이름이 든 문장을 옮기고, 이름만 적힌 제목이면 바로 아래 설명을 옮긴다.
import { bodyLines, GIVE, sentences } from './ask-back.js';

const LONGEST = 100;
const ENOUGH = 22; // 이만큼 길면 한 문장으로 그친다.
const REASON = 10; // 이름을 뺀 한글이 이보다 짧으면 까닭이 아니라 제목이다.
const LINES_BELOW = 3;
const TITLE_TAIL = 14; // 이름 뒤에 이만큼까지만 더 적힌 줄은 그 이름의 제목이다.
const MARKER = /^(?:#+|[-*•·▪]+|\d+[.)])\s*/;
const EMOJI = /\p{Extended_Pictographic}\uFE0F?/gu;
const SCREEN_MARK = /\[[^\]]*표시 (?:시작|끝)\]/g; // 구글 AI 개요의 굵은 글씨 표시
const SOURCE_ID = /\s*_[\w-]{12,}_\d+/g; // '카테고리 _xqEma…Q0_32 에서'의 출처 번호
const PARTICLE = /\s+(?=(?:에서|에|이나|나|은|는|이|가|을|를|의|와|과|도|로)\s)/;
const CITED = /(?<=[다요죠]\.?)\s*\((?:[^()]|\([^()]*\))*\)?/g; // 문장을 맺은 뒤 괄호로 덧붙인 출처
const BROKEN_LINK = /\[\[|\]\(|^\[/; // 주소를 빼고 남은 판매 글의 제목
const IN_BRACKETS = /^[^\s(]*\s?\(([^()]+)\)/; // '이름(설명)'
const AFTER_COLON = /^(?:[^:：–—(]|\([^)]*\)){0,24}[:：–—]\s*(.+)$/; // '이름(용량): 설명'
const ENDED = /[다요죠음함][.!]?$/; // 문장을 맺은 줄은 제목이 아니다. 바로 아래는 다른 물건의 줄일 수 있다.
const IN_LIST = /^\s*,(?!\s*\d)/; // '가성비: A, B'처럼 여럿을 함께 적은 제목. 아래 설명이 누구 것인지 알 수 없다.
const WHERE_TO_LOOK = /에서 (?:라인업을 )?확인(?:할 수 있| 가능)/; // 까닭이 아니라 파는 곳 안내다.
const COMPARED = /^\S{0,8}보다\s/; // 'A보다 싸면서도'는 A가 아니라 다른 물건을 두고 한 말이다.

const clean = (text) =>
  text
    .replace(EMOJI, '')
    .replace(SCREEN_MARK, '')
    .replace(new RegExp(SOURCE_ID.source + PARTICLE.source, 'g'), '')
    .replace(SOURCE_ID, '')
    .replace(CITED, '')
    .replace(/\(\s*[,.]?\s*\)/g, '')
    .replace(/\s+([,.!?])/g, '$1')
    .replace(/\s+/g, ' ')
    .replace(/^[\s:：,·–—|-]+|[\s:：,·–—|-]+$/g, '');
const isList = (text) => text.includes(',') && text.split(',').every((piece) => !piece.trim().includes(' '));
const count = (text, letters) => (text.match(letters) || []).length;
/** 까닭이 담긴 우리말 문장인지. 되묻는 말과 판매 글의 제목은 뺀다. */
const says = (text) => {
  const hangul = count(text, /[가-힣]/g);
  const inKorean = hangul >= REASON && hangul >= count(text, /[a-z]/gi);
  return inKorean && !isList(text) && ![GIVE, BROKEN_LINK, WHERE_TO_LOOK].some((form) => form.test(text));
};
function shorten(text) {
  if (text.length <= LONGEST) return text;
  const cut = text.slice(0, LONGEST);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,]+$/, '')}…`;
}
/** 앞 문장이 짧으면 다음 문장까지 잇는다. */
function join([first = '', ...rest]) {
  let text = first;
  for (const next of rest) {
    if (text.length >= ENOUGH || text.length + next.length >= LONGEST) break;
    text = `${text} ${next}`;
  }
  return shorten(text);
}
const until = (list, stop) => {
  const at = list.findIndex(stop);
  return at < 0 ? list : list.slice(0, at);
};

/** names는 이 답에 나온 모든 이름. 다른 이름을 두고 한 말을 이 이름의 말로 옮기지 않으려고 쓴다. */
export function saidOf(text, name, names = []) {
  const others = names
    .flatMap((other) => [other, other.split(' ')[0]])
    .filter((other) => other.length > 1 && !name.includes(other) && !other.includes(name));
  const namesOther = (s) => others.some((other) => s.includes(other));
  const lines = bodyLines(text).map((line) => line.replace(MARKER, ''));
  /** 이 문장이 이름을 두고 하는 말. 이름에 설명이 붙어 있으면 설명만 남긴다. */
  const about = (sentence) => {
    const rest = sentence.slice(sentence.indexOf(name) + name.length);
    const told = [AFTER_COLON, IN_BRACKETS].map((form) => rest.match(form)?.[1] || '');
    if (COMPARED.test(rest)) return '';
    return told.find((s) => says(s) && !namesOther(s)) || (says(sentence.replace(name, '')) ? sentence : '');
  };
  const found = lines.flatMap((line, i) => {
    if (!line.includes(name)) return [];
    if (line.split('|').length > 2) {
      const cells = line.split('|').map(clean);
      const [told] = cells.filter((c) => !c.includes(name) && says(c)).sort((a, b) => b.length - a.length);
      return told ? [{ told: shorten(told), crowded: false }] : [];
    }
    const own = sentences(line).map(clean);
    const at = own.findIndex((s) => s.includes(name));
    if (at < 0) return [];
    const crowded = namesOther(own[at]);
    const rest = own[at].slice(own[at].indexOf(name) + name.length);
    const isTitle = !crowded && !IN_LIST.test(rest) && (line.startsWith(name) || rest.length < TITLE_TAIL);
    const under = ENDED.test(own[at]) ? [] : lines.slice(i + 1, i + 1 + LINES_BELOW);
    const below = until(under, namesOther).flatMap(sentences).map(clean);
    const next = isTitle ? until([...own.slice(at + 1), ...below], namesOther).filter(says) : [];
    const told = join([about(own[at]), ...next].filter(Boolean));
    const lostName = own[at].startsWith(told.slice(0, -1)) && !told.includes(name); // 이름이 나오기 전에 잘린 긴 목록
    return told && !lostName ? [{ told, crowded }] : [];
  });
  return (found.find((f) => !f.crowded) || found[0])?.told || null;
}
