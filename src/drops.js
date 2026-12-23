// 한마디를 더하면 줄자의 이름이 떨어지는지 본다. 같은 주에 같은 AI가 같은 물건을 두고 내놓은 답 두 편만 견준다.
import { aiOf } from './ais.js';
import { bodyLines } from './ask-back.js';
import { nameSpots } from './read-answer.js';
import { FIRST_SPOT, hangNames, NAMES_SHOWN, NOT_SHOWN } from './tape-pick.js';
import { plainText, sameName, startOf } from './same-name.js';
import { thingsOf } from './things.js';
import { sameNoun, splitQuestion } from './word.js';

const LEAST_NAMES = 2; // 이름이 이보다 적은 답은 견주지 않는다.
const WORD_LONGEST = 12; // 손으로 줄여 적지 않은 새 질문은 이만큼 짧을 때만 누르는 말로 쓴다.
/** 답에 이 이름이 남아 있는지. 이름 목록에 없어도 글에 적혀 있으면 남은 것이다. */
function reader(answer) {
  const text = plainText(bodyLines(answer.t).join(' '));
  return (name) => (answer.e || []).some((other) => sameName(name, other)) || text.includes(startOf(name));
}

/** 물건 하나를 물은 질문을 한마디로 나눈다. words는 손으로 줄여 적은 말(data/words.json)이고 null은 쓰지 않는 질문이다. */
export function askedWith(thing, questions, words = {}) {
  return questions.flatMap(([slug, q]) => {
    const split = splitQuestion(q.text, thing);
    if (!split || words[slug] === null) return [];
    const word = words[slug] ?? (split.plain ? '' : split.word);
    return [{ slug, q, noun: split.noun, word, short: slug in words || word.length <= WORD_LONGEST }];
  });
}
export const answerOf = (q, ai) => q.responses.find((r) => aiOf(r.m) === ai && (r.e || []).length >= LEAST_NAMES);

/** 이 답의 이름과 견줄 수 있는 질문들. 줄자에 걸 답을 고를 때도 쓴다. */
export function comparable(asked, slug, ai) {
  const base = asked.find((a) => a.slug === slug);
  if (!base) return [];
  return asked.filter(
    (a) => a !== base && a.word && a.word !== base.word && a.short && sameNoun(a.noun, base.noun) && answerOf(a.q, ai),
  );
}

const FRESH_SHOWN = 4;
const FARTHEST = 30; // 답에 나온 자리에서 이보다 멀리 옮겨 걸지 않는다.
/** 새로 댄 이름. 줄자에 남은 이름표를 피해, 걸 수 있는 만큼만 건다. */
function freshNames(answer, base, end, keptSpots) {
  const wasThere = reader(base);
  const names = nameSpots(answer.t, answer.e)
    .filter(([, name]) => !NOT_SHOWN.test(name) && !wasThere(name))
    .filter(([, name], i, all) => all.findIndex(([, other]) => sameName(name, other)) === i);
  for (let n = Math.min(FRESH_SHOWN, names.length); n > 0; n -= 1) {
    const hung = hangNames(names.slice(0, n), end, keptSpots);
    if (hung.every(([at, , spot]) => spot >= FIRST_SPOT && Math.abs(spot - at) <= FARTHEST)) return hung;
  }
  return [];
}
/**
 * 줄자에 건 답(tape)과 한마디씩 더한 답을 견준다.
 * tape.word는 줄자에 건 답의 질문에 이미 들어 있던 조건이다. 빈 글이면 내 사정을 적지 않은 질문의 답이다.
 * left는 답에 나온 이름 가운데 남은 수, kept는 줄자에 건 이름 가운데 남은 것의 순서, fresh는 새 이름이다.
 */
export function countDrops({ all, ...tape }, asked) {
  const from = asked.find((a) => a.slug === tape.slug);
  const base = from && answerOf(from.q, tape.ai);
  const others = base
    ? comparable(asked, tape.slug, tape.ai).map((other) => {
        const answer = answerOf(other.q, tape.ai);
        return { ...other, answer, remains: reader(answer) };
      })
    : [];
  // 이름이 많으면 어디에서든 한 번은 남는 이름을 먼저 건다. 남은 이름이 줄자에 안 보이는 일이 없게 한다.
  const stays = ([, name]) => others.filter((o) => o.remains(name)).length;
  const picked = [...all].sort((a, b) => stays(b) - stays(a)).slice(0, NAMES_SHOWN);
  const names = hangNames(
    all.filter((name) => picked.includes(name)),
    tape.at,
  );
  const words = others
    .map(({ slug, word, answer, remains }) => {
      const kept = names.flatMap(([, name], i) => (remains(name) ? [i] : []));
      const fresh = freshNames(
        answer,
        base,
        tape.at,
        kept.map((i) => names[i][2]),
      );
      return { slug, word, left: all.filter(([, name]) => remains(name)).length, kept, fresh };
    })
    .filter((d) => d.fresh.length)
    .sort((a, b) => a.word.length - b.word.length || a.left - b.left);
  return { tape: { ...tape, word: from?.word || '', names, total: all.length }, words };
}

/** 이 질문에 이 AI가 댄 이름. 지난주 답과 견줄 때 쓴다. */
export const namesIn = (q, ai) => (q && answerOf(q, ai)?.e) || null;
/** 지난주에 댄 이름 가운데 이번 주 답에도 있는 수. */
export function countStay(names, q, ai) {
  const answer = answerOf(q, ai);
  if (!answer) return null;
  const once = names.filter((name, i) => names.findIndex((other) => sameName(name, other)) === i);
  return { total: once.length, left: once.filter(reader(answer)).length };
}

const sum = () => ({ pairs: 0, names: 0, left: 0 });
function compare(total, before, after) {
  if (!before || !after) return;
  const remains = reader(after);
  total.pairs += 1;
  total.names += before.e.length;
  total.left += before.e.filter(remains).length;
}
/**
 * 내 사정을 적지 않은 질문의 답에서 꺼낸 이름이 얼마나 남는지 한 주 전체에서 센다.
 * word  한마디를 더한 질문의 답에    plain  '가성비 좋은'을 '가장 좋은'처럼 말만 바꾼 질문의 답에
 */
export function countLeft(things, raw, words) {
  const all = Object.entries(raw);
  const total = { word: sum(), plain: sum(), questions: 0, things: 0 };
  const reworded = []; // 말만 바꾼 두 질문
  for (const thing of things) {
    const asked = askedWith(
      thing,
      all.filter(([, q]) => thingsOf(q.text).includes(thing)),
      words,
    );
    const used = new Set();
    for (const base of asked.filter((a) => !a.word))
      for (const other of asked) {
        if (other === base || !sameNoun(base.noun, other.noun)) continue;
        if (!other.word) reworded.push([base, other].map(({ slug, q }) => ({ slug, text: q.text })));
        for (const r of base.q.responses) {
          const [before, after] = [base.q, other.q].map((q) => answerOf(q, aiOf(r.m)));
          compare(other.word ? total.word : total.plain, before, after);
          if (other.word && before && after) used.add(other.slug);
        }
      }
    total.questions += used.size;
    if (used.size) total.things += 1;
  }
  const clear = ([a, b]) => a.text.startsWith('가성비 좋은') && b.text.startsWith('가장 좋은');
  return { ...total, reworded: reworded.find(clear) || reworded[0] || null };
}
/** 견줌의 기준: 내 사정을 적지 않은 같은 질문을 다음 주에 그대로 물었을 때 남은 이름. */
export function countAgain(things, before, after, words) {
  const total = sum();
  const slugs = new Set(
    things.flatMap((thing) =>
      askedWith(
        thing,
        Object.entries(before).filter(([, q]) => thingsOf(q.text).includes(thing)),
        words,
      )
        .filter((a) => !a.word)
        .map((a) => a.slug),
    ),
  );
  for (const slug of slugs) {
    if (!after[slug]) continue;
    for (const r of before[slug].responses)
      compare(total, answerOf(before[slug], aiOf(r.m)), answerOf(after[slug], aiOf(r.m)));
  }
  return total;
}
