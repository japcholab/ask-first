// 센 말을 눈으로 확인하는 용도. 세는 규칙이 맞는지는 AI가 쓴 문장을 직접 읽어야 안다. (data/raw가 있는 컴퓨터에서만)
//   npm run words -- 유모차         그 물건에서 되물은 문장을 모두
//   npm run words -- --field=child  그 칸에 넣은 말을 많은 순서로
//   npm run words -- --unknown      어느 칸에도 못 넣은 말
import { readFileSync, readdirSync } from 'node:fs';
import { aiName, aiOf } from '../src/ais.js';
import { askBack } from '../src/ask-back.js';
import { kindOf } from '../src/kinds.js';
import { pieces } from '../src/pieces.js';
import { thingsOf } from '../src/things.js';

const MOST = 200;
const args = process.argv.slice(2);
const field = args.find((a) => a.startsWith('--field='))?.split('=')[1];
const name = args.find((a) => !a.startsWith('--'));
const unknown = args.includes('--unknown');
const latest = readdirSync('data/raw')
  .filter((f) => /^\d{4}-\d\d-\d\d\.json$/.test(f))
  .sort()
  .at(-1);
const answers = Object.values(JSON.parse(readFileSync(`data/raw/${latest}`, 'utf8')))
  .flatMap((q) => q.responses.map((r) => ({ question: q.text, ai: aiName(aiOf(r.m)), hit: askBack(r.t) })))
  .filter((a) => a.hit);

if (name) {
  for (const a of answers)
    if (thingsOf(a.question).some((t) => t.name === name))
      console.log(`[${a.question}] ${a.ai}, ${a.hit.at}: ${a.hit.said} ${a.hit.list.join(' / ')}`);
} else {
  const words = new Map();
  let all = 0;
  let lost = 0;
  for (const { hit } of answers)
    for (const piece of pieces(hit)) {
      const kind = kindOf(piece)?.id;
      all += 1;
      if (!kind) lost += 1;
      if (unknown ? !kind : kind === field) words.set(piece.word, (words.get(piece.word) || 0) + 1);
    }
  console.log(
    `${latest.slice(0, 10)}: 되물은 답 ${answers.length}편, 물은 말 ${all}개, 어느 칸에도 못 넣은 말 ${lost}개`,
  );
  console.log(
    [...words]
      .sort((a, b) => b[1] - a[1])
      .slice(0, MOST)
      .map(([w, n]) => (n > 1 ? `${w}×${n}` : w))
      .join(' / '),
  );
}
