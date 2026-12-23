// 받아 둔 답을 센다. 실행: npm run count (가장 최근 주) / node scripts/count.mjs 2026-12-20
//   data/weeks/<주>.json  물건마다 되물은 칸과 횟수, 되물은 문장 하나, 줄자에 거는 이름과 그 이름을 두고 한 말 한두 문장. 지난 주는 합계와 줄자에 건 답의 이름만 남긴다.
//   data/asked/<주>.json  질문마다 AI가 되물은 칸의 이름. 다음 주와 견주는 데 쓴다.
//   data/again.json       같은 질문을 다음 주에 그대로 물었을 때 남은 이름의 수. 두 주의 답이 모두 이 컴퓨터에 있을 때만 다시 센다.
// data/words.json은 센 것이 아니라 질문의 조건을 짧게 줄여 손으로 적은 말이다. 빈 글은 내 사정을 적지 않은 질문, null은 쓰지 않는 질문이다.
// 답 원문(data/raw)은 이 컴퓨터에만 두고 저장소에 올리지 않는다.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { askedMap, countTold } from '../src/compare.js';
import { countWeek } from '../src/count.js';
import { countAgain, namesIn } from '../src/drops.js';
import { THINGS } from '../src/things.js';

const WEEK_FILE = /^\d{4}-\d\d-\d\d\.json$/;
const weeksIn = (dir) =>
  existsSync(dir)
    ? readdirSync(dir)
        .filter((f) => WEEK_FILE.test(f))
        .map((f) => f.slice(0, 10))
        .sort()
    : [];
const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const save = (path, value) => writeFileSync(path, `${JSON.stringify(value)}\n`);

const kept = weeksIn('data/raw');
if (!kept.length) {
  console.log('새로 받은 답이 없어요. 세어 둔 것을 그대로 써요.');
  process.exit(0);
}
const week = process.argv[2] || kept.at(-1);
mkdirSync('data/weeks', { recursive: true });
mkdirSync('data/asked', { recursive: true });

for (const w of kept)
  if (w === week || !existsSync(`data/asked/${w}.json`) || process.argv.includes('--all'))
    save(`data/asked/${w}.json`, askedMap(read(`data/raw/${w}.json`)));
const raw = read(`data/raw/${week}.json`);
const words = read('data/words.json');

/** 그 주의 줄자에 건 답: [질문, AI, 이름들]. 지난 주 파일에도 남겨 두어야 이번 주를 다시 세도 같은 답이 걸린다. */
const hungIn = ({ things = [], hung = [] }) => [
  ...hung,
  ...things.filter((t) => t.tape).map(({ tape }) => [tape.slug, tape.ai, tape.names.map(([, name]) => name)]),
];
/** 지난주에 같은 질문에 같은 AI가 댄 이름. 답 원문이 없는 곳(새벽 작업)에서는 지난주 줄자에 건 이름을 쓴다. */
function weekBeforeOf() {
  const last = weeksIn('data/weeks')
    .filter((w) => w < week)
    .at(-1);
  if (!last) return undefined;
  const key = (slug, ai) => `${ai} ${slug}`;
  const hung = new Map(hungIn(read(`data/weeks/${last}.json`)).map(([slug, ai, names]) => [key(slug, ai), names]));
  const answers = kept.includes(last) ? read(`data/raw/${last}.json`) : null;
  return {
    week: last,
    names: (slug, ai) => (answers ? namesIn(answers[slug], ai) : hung.get(key(slug, ai)) || null),
    wasPicked: (slug, ai) => hung.has(key(slug, ai)),
  };
}
const result = { ...countWeek(week, raw, words, weekBeforeOf()), told: countTold(raw) };
save(`data/weeks/${week}.json`, result);
const weekBefore = kept.filter((w) => w < week).at(-1);
if (weekBefore)
  save('data/again.json', {
    from: weekBefore,
    to: week,
    ...countAgain(THINGS, read(`data/raw/${weekBefore}.json`), raw, words),
  });
// 지난 주는 이번 주와 견줄 것만 남긴다. 물건마다 센 것은 가장 최근 주만 쓴다.
for (const w of weeksIn('data/weeks').filter((w) => w < week)) {
  const { things, ...sums } = read(`data/weeks/${w}.json`);
  if (things) save(`data/weeks/${w}.json`, { ...sums, hung: hungIn({ things }) });
}

const { budget, child } = result.told;
const pair = ({ told, untold }) =>
  `적은 질문 ${told.asked}/${told.answers}, 안 적은 질문 ${untold.asked}/${untold.answers}`;
console.log(
  `${week}: 답 ${result.answers}편 중 ${result.asked}편이 되물음, 물건 ${result.things.length}개, 자리 ${result.at}, 그 전에 댄 이름 평균 ${result.namesBefore}개`,
);
console.log(`예산을 또 물은 답: ${pair(budget)} · 아이 나이: ${pair(child)}`);
