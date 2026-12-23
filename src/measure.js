// 붙여 넣은 답 하나를 잰다. 한 주의 답을 셀 때(src/count.js)와 같은 규칙을 쓴다.
import { readAnswer } from './read-answer.js';
import { kindById } from './kinds.js';
import { nameOf } from './names.js';
import { thingsOf } from './things.js';

const HEAD_LENGTH = 400; // 어떤 물건의 답인지는 앞부분에 나온다.
export function measure(text) {
  const [thing = null] = thingsOf(text.slice(0, HEAD_LENGTH));
  const read = readAnswer({ m: '', t: text }, thing);
  if (!read.asked) return { hit: null, fields: [], thing: thing?.name || null };
  const fields = [...read.fields].map(([k, f]) => ({ k, label: nameOf(kindById(k), [[f.word, 1]], [], thing?.kind) }));
  return { hit: { at: read.at, said: read.said }, fields, thing: thing?.name || null };
}
