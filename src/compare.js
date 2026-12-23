// 견주기: 질문에 적은 것을 또 묻는지, 지난주와 달라진 것, 네이버 AI탭의 여섯 주.
import { kindById } from './kinds.js';
import { readAnswer } from './read-answer.js';
import { thingsOf } from './things.js';

const TOLD = {
  budget: /\d+\s*(?:만|천)\s*원/,
  child: /신생아|\d+\s*개월|\d+\s*살|\d+\s*세(?![가-힣])|초등|중학생|고등학생|유치원|돌 /,
};
/** 되물은 답만 놓고, 그것을 적은 질문과 같은 물건을 물었지만 안 적은 질문을 견준다. */
export function countTold(raw) {
  const compare = ([k, written]) => {
    const rows = Object.entries(raw).map(([slug, q]) => ({
      slug,
      text: q.text,
      told: written.test(q.text),
      things: thingsOf(q.text),
      q,
    }));
    const same = new Set(rows.filter((r) => r.told).flatMap((r) => r.things));
    const side = (told) => {
      const mine = rows.filter((r) => r.told === told && r.things.some((t) => same.has(t)));
      const asked = mine.flatMap((r) => r.q.responses.map((a) => readAnswer(a, r.things[0]))).filter((r) => r.asked);
      return { answers: asked.length, asked: asked.filter((r) => r.fields.has(k)).length };
    };
    const examples = rows.filter((r) => r.told).map(({ slug, text }) => ({ slug, text }));
    return [k, { told: side(true), untold: side(false), examples }];
  };
  return Object.fromEntries(Object.entries(TOLD).map(compare));
}

/** 질문마다 AI가 되물은 칸의 이름만 남긴 표. 0은 되묻지 않은 답이다. 답 원문을 두지 않고도 다음 주와 견줄 수 있다. */
export function askedMap(raw) {
  return Object.fromEntries(
    Object.entries(raw).map(([slug, q]) => {
      const [thing] = thingsOf(q.text);
      const reads = q.responses.map((r) => readAnswer(r, thing));
      return [slug, Object.fromEntries(reads.map((r) => [r.ai, r.asked ? [...r.fields.keys()] : 0]))];
    }),
  );
}

const FRESH_LEAST = 3;
/** 지난주에는 한 번도 안 묻다가 이번 주에 여러 번 물은 칸. 두 주에 모두 답한 질문과 AI만 놓고 센다. */
export function countFresh(things, now, before, least = FRESH_LEAST) {
  const fresh = things.flatMap((thing) => {
    const seen = new Map();
    const note = (k, when, slug) => {
      const c = seen.get(k) || { now: 0, before: 0, slug };
      c[when] += 1;
      seen.set(k, c);
    };
    for (const { slug } of thing.questions)
      for (const [ai, asked] of Object.entries(now[slug] || {})) {
        const last = before[slug]?.[ai];
        if (last === undefined) continue;
        for (const k of asked || []) note(k, 'now', slug);
        for (const k of last || []) note(k, 'before', slug);
      }
    const label = (k) => thing.fields.find((f) => f.k === k)?.label || kindById(k).label;
    return [...seen]
      .filter(([, c]) => c.now >= least && !c.before)
      .map(([k, c]) => ({ name: thing.name, k, label: label(k), n: c.now, slug: c.slug }));
  });
  return fresh.sort((a, b) => b.n - a.n);
}

const FEW = 20;
const RECENT = 6;
/**
 * 네이버 AI탭이 되물은 답.
 * weeks는 모든 주에 답이 있는 질문 스무 개까지(hasText는 화면에 적을 질문의 글이 있는지), same은 첫 주와 마지막 주에 답이 있는 질문 모두에서 센다.
 */
export function countNaver(all, hasText = () => true) {
  const maps = all.length > RECENT + 1 ? [all[0], ...all.slice(-RECENT)] : all; // 첫 주와 최근 여섯 주
  const first = maps[0];
  const last = maps.at(-1);
  const answered = ([, map], slug) => map[slug] && 'tab' in map[slug];
  const count = ([week, map], slugs) => ({
    week,
    questions: slugs.length,
    asked: slugs.filter((s) => map[s].tab).length,
  });
  const slugs = Object.keys(first[1]);
  const always = slugs.filter((s) => hasText(s) && maps.every((m) => answered(m, s))).slice(0, FEW);
  const both = slugs.filter((s) => answered(first, s) && answered(last, s));
  return { weeks: maps.map((m) => count(m, always)), same: [first, last].map((m) => count(m, both)), slugs: always };
}
