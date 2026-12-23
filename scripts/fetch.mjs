// 새로 끝난 측정 주의 답을 받는다. 실행: npm run fetch
// 이미 센 주면 요청 한 번(/runs)으로 끝난다. 받은 답 원문은 data/raw에만 두고 저장소에 올리지 않는다.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { completedWeeks, createClient } from './genrank.mjs';
import { canFinishToday, listQuestions, slim } from './questions.mjs';

const CHUNK = 50; // /questions/results가 한 번에 받는 질문 수
const save = (path, value) => writeFileSync(path, JSON.stringify(value));
/** 화면이 읽는 기록. 새 답을 못 받았으면 그 이유(code)를 화면에 적는다. */
const leaveStatus = (value) => save('data/status.json', { checkedAt: new Date().toISOString(), ...value });
const stop = (code, message) => Object.assign(new Error(message), { code });

async function fetchWeek(client) {
  const [week] = await completedWeeks(client, 1);
  if (!week) throw stop('NO_WEEK', '측정이 끝난 주를 찾지 못했어요.');
  if (existsSync(`data/weeks/${week}.json`)) return `${week} 주는 이미 세어 두었어요.`;

  const path = `data/raw/${week}.json`;
  const raw = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};
  const missing = (await listQuestions(client)).filter((slug) => !raw[slug]);
  if (!canFinishToday(missing.length, client.left.day))
    throw stop('NEXT_DAY', `질문 ${missing.length}개를 받아야 하는데 오늘은 ${client.left.day}번 남았어요.`);

  for (let i = 0; i < missing.length; i += CHUNK) {
    const { results } = await client.get('/questions/results', { slugs: missing.slice(i, i + CHUNK).join(',') });
    for (const result of results) if (result.week_start === week) raw[result.question.slug] = slim(result);
    save(path, raw); // 중간에 끊겨도 받은 만큼은 남는다.
  }
  return `${week} 주: 질문 ${Object.keys(raw).length}개를 받았어요. 요청 ${client.requests}번, 오늘 남은 횟수 ${client.left.day ?? '모름'}`;
}

mkdirSync('data/raw', { recursive: true });
try {
  console.log(await fetchWeek(createClient({ log: (text) => console.log(`  ${text}`) })));
  leaveStatus({ ok: true });
} catch (e) {
  const code = e.code || 'UNKNOWN';
  if (code !== 'NO_KEY') leaveStatus({ ok: false, code }); // 키를 넣지 않은 컴퓨터에서는 화면에 알릴 일이 없다.
  console.error(`새 답을 받지 못했어요(${code}). ${e.message}`);
  process.exitCode = 1;
}
