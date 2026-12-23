// 받아 둔 답을 센다. 실행: npm run count (가장 최근 주) / node scripts/count.mjs 2026-12-20
//   data/weeks/<주>.json  물건마다 되물은 칸, 횟수, 되물은 문장 하나. 지난 주는 합계만 남긴다.
//   data/asked/<주>.json  질문마다 AI가 되물은 칸의 이름. 다음 주와 견주는 데 쓴다.
// 답 원문(data/raw)은 이 컴퓨터에만 두고 저장소에 올리지 않는다.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { askedMap, countTold } from '../src/compare.js';
import { countWeek } from '../src/count.js';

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
const result = { ...countWeek(week, raw), told: countTold(raw) };
save(`data/weeks/${week}.json`, result);
// 지난 주는 이번 주와 견줄 합계만 남긴다. 물건마다 센 것은 가장 최근 주만 쓴다.
for (const w of weeksIn('data/weeks').filter((w) => w < week)) {
  const { things, ...sums } = read(`data/weeks/${w}.json`);
  if (things) save(`data/weeks/${w}.json`, sums);
}

const { budget, child } = result.told;
const pair = ({ told, untold }) =>
  `적은 질문 ${told.asked}/${told.answers}, 안 적은 질문 ${untold.asked}/${untold.answers}`;
console.log(
  `${week}: 답 ${result.answers}편 중 ${result.asked}편이 되물음, 물건 ${result.things.length}개, 자리 ${result.at}, 그 전에 댄 이름 평균 ${result.namesBefore}개`,
);
console.log(`예산을 또 물은 답: ${pair(budget)} · 아이 나이: ${pair(child)}`);
