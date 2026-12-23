// 줄자에 걸 답 하나를 고른다. 이름을 여럿 대고 끝에 가서 묻는 답 가운데, 견줄 한마디가 많고 되묻는 말이 짧은 것.
import { sameName } from './same-name.js';

const LATE = 70;
const SAID_MAX = 120;
const SAID_SHORT = 46;
export const NAMES_SHOWN = 6;
export const GAP = 11; // 줄자에서 이름표가 겹치지 않는 사이
export const FIRST_SPOT = 7; // 이보다 위에 걸면 줄자 통에 가린다.
const LAST_GAP = 12; // 마지막 이름표와 되묻는 말 사이
const WORDS_WANTED = 5;
const TOP_FIELDS = 3;
const WORD_LONG = 16;
/** 줄자에 걸지 않는 이름. 무료 채널, 부품, 배송 방법, 파는 곳은 사는 물건이 아니고, 한자로 적힌 이름은 읽을 수 없다. */
export const NOT_SHOWN =
  /TV Plus$|^(?:그라인더|로켓배송|변색 방지|신라인터넷면세점|대용량 8~10잔 드립 머신)$|[\u3400-\u9fff]/;

export const cleanText = (s) =>
  s
    .replace(/\s+/g, ' ')
    .replace(/^[-–—>\s]+/, '')
    .trim();

const PLAIN =
  /^(?:가성비|좋은|인기|있는|많은|요즘|추천|추천해|줘|추천해줘|브랜드|제품|뭐가|뭐야|뭐|어떤|게|좋아|좋을까|제일|가장|잘|팔리는|쓰기)$/;
const squeeze = (text) => text.replace(/\s/g, '');
/** 물건 이름이 그대로 든 질문의 답을 먼저 건다. '러닝머신' 쪽에는 '실내 자전거'보다 '접이식 러닝머신'이 맞다. */
const saysName = (question, name) => squeeze(question).includes(squeeze(name));
/** 질문에 든 특별한 조건의 수. '쌍둥이 유모차'보다 '가성비 좋은 유모차'의 답을 먼저 건다. */
function extraWords(question, name) {
  const isName = (word) => name.split(' ').some((n) => word.startsWith(n) && word.length <= n.length + 2);
  return question
    .replace(/[?!.]/g, '')
    .split(/\s+/)
    .filter((w) => !PLAIN.test(w) && !isName(w)).length;
}
/** 줄자에 걸 수 있는 이름. 같은 이름이 두 번 나오면 처음 나온 자리에만 건다. */
const readable = ({ names }) =>
  names
    .filter(([, name]) => !NOT_SHOWN.test(name))
    .filter(([, name], i, all) => all.findIndex(([, other]) => sameName(name, other)) === i);
/**
 * 이름표를 걸 자리. 답에 나온 자리에 걸되, 가까우면 겹치지 않을 만큼만 위아래로 옮긴다.
 * taken은 이미 이름표가 걸려 있어 피해야 하는 자리다. [답에 나온 자리, 이름, 거는 자리]로 돌려준다.
 */
export function hangNames(names, end, taken = []) {
  const near = (spot) => taken.find((t) => Math.abs(t - spot) < GAP);
  const below = (spot) => (near(spot) === undefined ? spot : below(near(spot) + GAP));
  const above = (spot) => (near(spot) === undefined ? spot : above(near(spot) - GAP));
  const spots = names.map(([at]) => Math.max(FIRST_SPOT, at));
  for (let i = 0; i < spots.length; i += 1) spots[i] = below(i ? Math.max(spots[i], spots[i - 1] + GAP) : spots[i]);
  for (let i = spots.length - 1, limit = end - LAST_GAP; i >= 0; i -= 1, limit = spots[i + 1] - GAP)
    spots[i] = above(Math.min(spots[i], limit));
  return names.map(([at, name], i) => [at, name, spots[i]]);
}
/**
 * reads는 이 물건의 답들, order는 자주 묻는 순서로 늘어놓은 칸, wordsFor는 그 답과 견줄 한마디의 수.
 * wasPicked는 지난주에도 건 답인지. 같은 답을 계속 걸어야 주가 바뀔 때 떨어진 이름을 셀 수 있다.
 */
export function pickTape(reads, order, name, wordsFor = () => 0, wasPicked = () => false) {
  const score = (r) =>
    (wasPicked(r.slug, r.ai) ? 25 : 0) +
    order.slice(0, TOP_FIELDS).filter((k) => r.fields.has(k)).length * 10 +
    Math.min(NAMES_SHOWN, readable(r).length) * 5 -
    Math.max(0, readable(r).length - NAMES_SHOWN) * 6 +
    Math.min(WORDS_WANTED, wordsFor(r.slug, r.ai)) * 7 -
    Math.max(0, cleanText(r.said).length - SAID_SHORT) / 3 -
    extraWords(r.question, name) * 10 +
    (saysName(r.question, name) ? 15 : 0) -
    [...r.fields.values()].filter((f) => f.word.length > WORD_LONG).length * 8;
  const [best] = reads
    .filter((r) => r.asked && r.at >= LATE && r.names.length >= 2 && r.fields.size && !r.list.length)
    .filter((r) => cleanText(r.said).length <= SAID_MAX && !r.said.startsWith('('))
    .sort((a, b) => score(b) - score(a));
  if (!best) return null;
  const words = [...best.fields.values()].map((f) => f.word);
  return { ai: best.ai, slug: best.slug, at: best.at, all: readable(best), said: cleanText(best.said), words };
}
