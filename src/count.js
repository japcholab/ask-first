// 한 주의 답을 물건마다 센다.
// 공개하는 것은 센 수, 되물은 문장 하나, 줄자에 거는 이름과 그 이름을 두고 한 말 한두 문장뿐이다. 답 전체는 남기지 않는다.
import { asksFirst } from './ask-back.js';
import { answerOf, askedWith, comparable, countDrops, countLeft, countStay } from './drops.js';
import { kindById } from './kinds.js';
import { nameOf } from './names.js';
import { pickOptions } from './options.js';
import { readAnswer } from './read-answer.js';
import { saidOf } from './said.js';
import { cleanText, pickTape } from './tape-pick.js';
import { THINGS, thingsOf } from './things.js';

const QUOTE_MAX = 120;
const LATE_PART = 80; // 글을 이만큼 쓴 뒤에 물으면 '끝에 가서 물었다'고 본다.
const add = (map, key) => map.set(key, (map.get(key) || 0) + 1);
const tally = (list) => {
  const map = new Map();
  for (const key of list) add(map, key);
  return map;
};
const median = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)] ?? null;
const sentenceWith = (said, word) => said.split(/(?<=[.!?])\s+/).find((s) => s.includes(word));

/** 되물은 답들에서 칸마다 횟수, 물은 AI, 쓴 말, 보기, 인용할 문장을 모은다. */
function countFields(asked, thing) {
  const fields = new Map();
  for (const read of asked)
    for (const [k, { word, options }] of read.fields) {
      const field = fields.get(k) || { k, n: 0, ais: new Map(), options: new Map(), words: new Map(), quotes: [] };
      field.n += 1;
      add(field.ais, read.ai);
      add(field.words, word);
      for (const option of new Set(options)) if (option !== thing.name) add(field.options, option);
      const quote = cleanText(sentenceWith(read.said, word) || '');
      if (quote && quote.length <= QUOTE_MAX) field.quotes.push({ ai: read.ai, slug: read.slug, text: quote });
      fields.set(k, field);
    }
  return [...fields.values()]
    .sort((a, b) => b.n - a.n)
    .map(({ k, n, ais, options, words, quotes }) => {
      const kind = kindById(k);
      const picked = pickOptions(kind, options);
      const [quote = null] = quotes.sort((a, b) => a.text.length - b.text.length);
      return {
        k,
        label: nameOf(kind, [...words], picked, thing.kind),
        n,
        ais: Object.fromEntries(ais),
        options: picked,
        quote,
      };
    });
}

/** 줄자에 거는 이름마다 AI가 그 이름을 두고 한 말을 붙인다. [자리, 이름, 거는 자리, 한 말] */
function addSaid({ tape, words }, questions) {
  const said = (names, slug) => {
    const { t, e } = answerOf(questions.get(slug), tape.ai);
    return names.map((hung) => [...hung, saidOf(t, hung[1], e)]);
  };
  return {
    tape: { ...tape, names: said(tape.names, tape.slug) },
    words: words.map((w) => ({ ...w, fresh: said(w.fresh, w.slug) })),
  };
}

/** 지난주를 모를 때. names는 그 질문에 그 AI가 댄 이름, wasPicked는 지난주 줄자에 건 답인지. */
const NO_WEEK_BEFORE = { week: null, names: () => null, wasPicked: () => false };
export function countThing(thing, questions, words = {}, before = NO_WEEK_BEFORE) {
  const reads = questions.flatMap(([slug, q]) =>
    q.responses.map((r) => ({ slug, question: q.text, ...readAnswer(r, thing) })),
  );
  const asked = reads.filter((r) => r.asked && r.fields.size); // 무엇을 묻는지 드러나지 않는 답은 세지 않는다.
  const fields = countFields(asked, thing);
  const withWords = askedWith(thing, questions, words);
  const tape = pickTape(
    reads,
    fields.map((f) => f.k),
    thing.name,
    (slug, ai) => comparable(withWords, slug, ai).length,
    before.wasPicked,
  );
  const namesBefore = tape && before.names(tape.slug, tape.ai);
  const stay = namesBefore && countStay(namesBefore, new Map(questions).get(tape.slug), tape.ai);
  return {
    name: thing.name,
    kind: thing.kind,
    answers: reads.length,
    asked: asked.length,
    ais: Object.fromEntries(tally(asked.map((r) => r.ai))),
    at: median(asked.map((r) => r.at)),
    fields,
    ...(tape ? addSaid(countDrops(tape, withWords), new Map(questions)) : { tape, words: [] }),
    again: stay && { week: before.week, ...stay },
    questions: questions.map(([slug, q]) => ({ slug, text: q.text })),
  };
}

export function countWeek(week, raw, words = {}, before = NO_WEEK_BEFORE) {
  const all = Object.entries(raw);
  const reads = all.flatMap(([, q]) => q.responses.map((r) => readAnswer(r)));
  const asked = reads.filter((r) => r.asked);
  const names = asked.reduce((n, r) => n + r.names.length, 0);
  const first = all
    .map(([slug, q]) => ({ slug, text: q.text, n: q.responses.filter((r) => asksFirst(r.t)).length }))
    .filter((q) => q.n)
    .sort((a, b) => b.n - a.n);
  const about = (thing) => all.filter(([, q]) => thingsOf(q.text).includes(thing));
  return {
    week,
    questions: all.length,
    answers: reads.length,
    asked: asked.length,
    answersBy: Object.fromEntries(tally(reads.map((r) => r.ai))),
    askedBy: Object.fromEntries(tally(asked.map((r) => r.ai))),
    first: { n: first.reduce((sum, q) => sum + q.n, 0), questions: first.map(({ slug, text }) => ({ slug, text })) },
    late: asked.filter((r) => r.at >= LATE_PART).length,
    at: median(asked.map((r) => r.at)),
    namesBefore: Math.round((names / Math.max(1, asked.length)) * 10) / 10,
    left: countLeft(THINGS, raw, words),
    things: THINGS.map((thing) => countThing(thing, about(thing), words, before)).filter((t) => t.asked),
  };
}
