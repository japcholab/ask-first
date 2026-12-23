// 지난 주의 답을 받는다. 이번 주에 새로 묻기 시작한 것을 찾는 데 쓴다. 실행: npm run fetch:past -- 2026-12-13
// API가 지난 주는 질문 하나씩만 주므로 천천히 받고, 끊기면 다음에 이어서 받는다.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createClient } from './genrank.mjs';
import { slim } from './questions.mjs';

const GAP_MS = 2100; // 분당 30번을 넘지 않게
const KEEP_FOR_DAILY = 60; // 매일 작업이 쓸 몫은 남긴다.
const SAVE_EVERY = 25;
const NO_ANSWER = ['NOT_FOUND', 'WEEK_NOT_MEASURED']; // 그 주에는 재지 않은 질문

const read = (path, fallback) => (existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : fallback);
const week = process.argv[2];
const path = `data/raw/${week}.json`;
const skipPath = `data/raw/skip-${week}.json`;
const latest = readdirSync('data/raw')
  .filter((f) => /^\d{4}-\d\d-\d\d\.json$/.test(f))
  .sort()
  .at(-1);
const raw = read(path, {});
const skip = new Set(read(skipPath, []));
const client = createClient({ log: (t) => console.log(`  ${t}`) });
const save = () => {
  writeFileSync(path, JSON.stringify(raw));
  writeFileSync(skipPath, JSON.stringify([...skip]));
};
const report = () =>
  console.log(
    `${week} 주: 질문 ${Object.keys(raw).length}개, 재지 않은 질문 ${skip.size}개, 오늘 남은 횟수 ${client.left.day}`,
  );
const outOfQuota = () => client.left.day !== null && Number(client.left.day) <= KEEP_FOR_DAILY;

let tried = 0;
for (const slug of Object.keys(read(`data/raw/${latest}`, {}))) {
  if (raw[slug] || skip.has(slug)) continue;
  if (outOfQuota()) break;
  try {
    const result = await client.get(`/questions/${slug}/results`, { week });
    if (result.question) raw[slug] = slim(result);
  } catch (e) {
    if (!NO_ANSWER.includes(e.code)) {
      console.error(`멈췄어요(${e.code}). ${e.message}`);
      break;
    }
    skip.add(slug);
  }
  tried += 1;
  if (tried % SAVE_EVERY === 0) {
    save();
    report();
  }
  await new Promise((next) => setTimeout(next, GAP_MS));
}
save();
report();
