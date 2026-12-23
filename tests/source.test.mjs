// GenRank.com에서 받기: 키, 한도, 느린 응답, 오류를 화면과 기록에 어떻게 남기는지.
import assert from 'node:assert/strict';
import test from 'node:test';
import { completedWeeks, createClient } from '../scripts/genrank.mjs';
import { canFinishToday, listQuestions, slim } from '../scripts/questions.mjs';
import { SOURCE } from '../src/messages.js';
import { staleText, watchSource } from '../src/source-status.js';

const reply = (status, body, headers = {}) => new Response(JSON.stringify(body), { status, headers });
const client = (...replies) => {
  const calls = [];
  const waits = [];
  const fetch = async (url, options) => {
    calls.push({ url, options });
    return replies.shift();
  };
  return {
    calls,
    waits,
    api: createClient({
      key: 'test-key',
      fetch,
      sleep: async (s) => {
        waits.push(s);
      },
    }),
  };
};
test('키는 공식 주소로만, 머리글로만 보낸다', async () => {
  const { api, calls } = client(reply(200, { ok: 1 }, { 'x-quota-remaining': '998' }));
  await api.get('/runs');
  assert.match(calls[0].url, /^https:\/\/www\.genrank\.com\/api\/v2\/runs\?/);
  assert.doesNotMatch(calls[0].url, /test-key/);
  assert.equal(api.left.day, '998');
  assert.throws(() => createClient({ key: 'k', base: 'https://example.com' }), { code: 'BAD_BASE' });
  assert.throws(() => createClient({ key: '' }), { code: 'NO_KEY' });
});
test('1분 한도는 기다렸다가 다시 묻고, 하루 한도는 바로 멈춘다', async () => {
  const minute = client(reply(429, { code: 'RATE_LIMITED' }, { 'retry-after': '12' }), reply(200, { ok: 1 }));
  assert.deepEqual(await minute.api.get('/runs'), { ok: 1 });
  assert.deepEqual(minute.waits, [13]);
  const day = client(reply(429, { code: 'QUOTA_EXCEEDED' }, { 'retry-after': '40000' }));
  await assert.rejects(day.api.get('/runs'), { code: 'QUOTA_EXCEEDED' });
  assert.deepEqual(day.waits, []);
});
test('측정이 끝난 전국 주만 고른다', async () => {
  const run = (week_start, status, scope = 'national') => ({ week_start, status, scope, language: 'ko' });
  const { api } = client(
    reply(200, {
      runs: [run('2026-12-20', 'running'), run('2026-12-13', 'completed'), run('2026-12-20', 'completed', 'local')],
    }),
  );
  assert.deepEqual(await completedWeeks(api, 1), ['2026-12-13']);
});
test('물건을 물은 살아 있는 질문만 받고, 답에서는 세는 데 쓰는 것만 남긴다', async () => {
  const questions = [
    { slug: 'a', text: '유모차 추천', status: 'active' },
    { slug: 'b', text: '유모차 추천', status: 'paused' },
    { slug: 'c', text: '좋은 회사는?', status: 'active' },
  ];
  const { api } = client(reply(200, { questions, total: 3 }));
  assert.deepEqual(await listQuestions(api), ['a']);
  const responses = [
    { status: 'ok', model_id: 'openai/x', response_text: '답', entities: [{ name: '가' }, { name: '가' }] },
    { status: 'failed' },
  ];
  assert.deepEqual(slim({ question: { text: '질문' }, responses }), {
    text: '질문',
    responses: [{ m: 'openai/x', t: '답', e: ['가'] }],
  });
});
test('오늘 남은 횟수로 다 못 받으면 다음 날로 미룬다', () => {
  assert.ok(canFinishToday(800, '990'));
  assert.ok(!canFinishToday(800, '90'));
  assert.ok(canFinishToday(800, null));
});

const watch = async (read, slowMs = 1000) => {
  const shown = [];
  await watchSource({ read, show: (text, canRetry) => shown.push({ text, canRetry }), stale: '', slowMs });
  return shown;
};
const later = (ms, value) => new Promise((done) => setTimeout(() => done(value), ms));
test('새 답을 못 받은 이유를 화면에 적는다', async () => {
  const last = async (value) => (await watch(async () => value)).at(-1).text;
  assert.equal(await last(reply(200, { ok: true })), '');
  assert.match(await last(reply(200, { ok: false, code: 'QUOTA_EXCEEDED' })), /횟수를 다 써서/);
  assert.match(await last(reply(200, { ok: false, code: 'NEXT_DAY' })), /내일 새벽에 받을게요/);
  assert.match(await last(reply(503, {})), /확인하지 못했어요/);
  assert.equal(await last(reply(404, {})), '', '아직 확인한 적이 없는 날은 실패가 아니다');
});
test('느리면 기다리는 중이라고 알리고, 끊기면 저장해 둔 답이라고 알린다', async () => {
  assert.equal((await watch(() => later(30, reply(200, { ok: true })), 5))[1].text, SOURCE.slow);
  const cut = await watch(async () => {
    throw new Error('끊김');
  });
  assert.match(cut.at(-1).text, /저장해 둔 답으로/);
  assert.equal(cut.at(-1).canRetry, true, '끊긴 때에는 다시 확인하기를 함께 보여 준다');
});
test('15일이 지난 측정이면 오래됐다고 적는다', () => {
  const label = () => '12월 20일 주';
  assert.equal(staleText('2026-12-20', '2027-01-02', label), '');
  assert.match(staleText('2026-12-20', '2027-01-08', label), /12월 20일 주에 잰 답/);
});
