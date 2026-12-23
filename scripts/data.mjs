// data에 세어 둔 것을 읽는다. 짓기(build.mjs), 공유 그림(og.mjs), 시험이 같이 쓴다.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { countFresh, countNaver } from '../src/compare.js';
import { slugOf } from '../src/slugs.js';

const LEAST_ASKED = 3;
const LEAST_AIS = 2; // 되물은 답이 이보다 적은 물건은 쪽을 만들지 않는다.
const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
/** 누르는 순서. 이름이 많이 떨어지는 말부터, 같으면 짧은 말부터. 유모차만은 뜻을 누구나 아는 말을 앞에 둔다. */
const FIRST_WORD = { 유모차: '쌍둥이' };
const inOrder = ({ name, words }) =>
  words
    .filter(({ word }, i) => words.findIndex((other) => other.word === word) === i)
    .sort(
      (a, b) =>
        (b.word === FIRST_WORD[name]) - (a.word === FIRST_WORD[name]) ||
        a.left - b.left ||
        a.word.length - b.word.length,
    );
const weeksIn = (dir) =>
  existsSync(dir)
    ? readdirSync(dir)
        .filter((f) => f.endsWith('.json'))
        .map((f) => f.slice(0, 10))
        .sort()
    : [];

export function load() {
  const [week, weekBefore] = weeksIn('data/weeks').reverse();
  if (!week) throw new Error('data/weeks에 세어 둔 답이 없어요. npm run fetch와 npm run count를 먼저 실행하세요.');
  const data = read(`data/weeks/${week}.json`);
  const things = data.things
    .filter((t) => t.asked >= LEAST_ASKED && Object.keys(t.ais).length >= LEAST_AIS && t.tape && slugOf(t.name))
    .map((t) => ({ ...t, slug: slugOf(t.name), words: inOrder(t) }));
  const maps = weeksIn('data/asked')
    .filter((w) => w <= week)
    .map((w) => [w, read(`data/asked/${w}.json`)]);
  const texts = new Map(data.things.flatMap((t) => t.questions).map((q) => [q.slug, q.text]));
  const naver = countNaver(maps, (slug) => texts.has(slug));
  const withText = (slug) => ({ slug, text: texts.get(slug) });
  const lastWeek = maps.at(-2)?.[0] || null;
  return {
    week,
    data,
    things,
    told: data.told,
    again: read('data/again.json'),
    lastWeek,
    before: weekBefore ? read(`data/weeks/${weekBefore}.json`) : null,
    naver: { ...naver, questions: naver.slugs.map(withText) },
    fresh: lastWeek ? countFresh(things, maps.at(-1)[1], maps.at(-2)[1]) : [],
  };
}
