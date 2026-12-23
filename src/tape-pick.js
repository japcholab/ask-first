// 줄자에 걸 답 하나를 고른다. 이름을 여럿 대고 끝에 가서 묻는 답 가운데, 자주 묻는 칸이 많이 든 짧은 문장.
const LATE = 70;
const SAID_MAX = 120;
const SAID_SHORT = 46;
const NAMES_SHOWN = 6;
const NAME_GAP = 8;
const FIRST_NAME = 5;
const LAST_NAME_GAP = 9; // 줄자에서 글자가 겹치지 않는 사이
const TOP_FIELDS = 3;
const WORD_LONG = 16;
const NOT_SHOWN = /TV Plus$|[\u3400-\u9fff]/; // TV에 딸린 무료 채널은 사는 물건이 아니고, 한자로 적힌 이름은 읽을 수 없다.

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
function shownNames({ names, at }) {
  const inside = names.filter(
    ([spot, name]) => spot >= FIRST_NAME && spot <= at - LAST_NAME_GAP && !NOT_SHOWN.test(name),
  );
  return inside.reduce((out, name) => {
    const fits = out.length < NAMES_SHOWN && (!out.length || name[0] - out.at(-1)[0] >= NAME_GAP);
    return fits ? [...out, name] : out;
  }, []);
}
/** reads는 이 물건의 답들, order는 자주 묻는 순서로 늘어놓은 칸. */
export function pickTape(reads, order, name) {
  const score = (r) =>
    order.slice(0, TOP_FIELDS).filter((k) => r.fields.has(k)).length * 10 +
    shownNames(r).length * 5 -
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
  return { ai: best.ai, slug: best.slug, at: best.at, names: shownNames(best), said: cleanText(best.said), words };
}
