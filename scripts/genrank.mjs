// GenRank.com API v2 읽기. 문서: https://www.genrank.com/api/v2/docs.md
// 키는 환경 변수 GENRANK_API_KEY로만 받고, 화면·파일·오류 문구 어디에도 적지 않는다.
const OFFICIAL = 'https://www.genrank.com/api/v2';
const LOCAL = /^http:\/\/(127\.0\.0\.1|localhost):\d+/;
const MAX_WAIT_SECONDS = 70; // 분당 한도는 1분이면 풀린다. 더 길면 하루·한 달 한도이므로 기다리지 않고 멈춘다.
const MAX_TRIES = 4;
const TIMEOUT_MS = 30_000;

export class GenRankError extends Error {
  constructor(code, message, status) {
    super(message);
    this.code = code;
    this.status = status;
  }
}
const HELP = {
  NO_KEY:
    '키가 없어요. 환경 변수 GENRANK_API_KEY에 키를 넣어 주세요. 키는 https://www.genrank.com/api-key 에서 받아요.',
  UNAUTHORIZED: '키가 맞지 않거나 멈춘 키예요. https://www.genrank.com/api-key 에서 다시 받아 넣어 주세요.',
  FORBIDDEN: '이 키로는 읽을 수 없는 경로예요.',
  QUOTA_EXCEEDED: '오늘이나 이번 달에 읽을 수 있는 횟수를 다 썼어요.',
  RATE_LIMITED: '1분에 읽을 수 있는 횟수를 넘었어요. 1분 뒤에 다시 해 주세요.',
  UNAVAILABLE: 'GenRank.com이 제때 답하지 않았어요. 잠시 뒤에 다시 해 주세요.',
  NETWORK: 'GenRank.com에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.',
};
const pause = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000));

export function createClient({
  key = process.env.GENRANK_API_KEY,
  base = process.env.GENRANK_BASE || OFFICIAL,
  fetch: send = globalThis.fetch,
  sleep = pause,
  log = () => {},
} = {}) {
  if (!key) throw new GenRankError('NO_KEY', HELP.NO_KEY);
  if (base !== OFFICIAL && !LOCAL.test(base))
    throw new GenRankError('BAD_BASE', '키는 GenRank.com 공식 주소로만 보내요.');
  const left = { day: null, month: null };
  let requests = 0;
  async function get(path, params = {}) {
    const url = `${base}${path}?${new URLSearchParams({ language: 'ko', ...params })}`;
    for (let attempt = 1; ; attempt += 1) {
      let res;
      requests += 1;
      try {
        res = await send(url, {
          headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' },
          redirect: 'error',
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
      } catch {
        if (attempt >= MAX_TRIES) throw new GenRankError('NETWORK', HELP.NETWORK);
        await sleep(attempt * 2);
        continue;
      }
      left.day = res.headers.get('x-quota-remaining') ?? left.day;
      left.month = res.headers.get('x-quota-month-remaining') ?? left.month;
      if (res.ok) return res.json();
      const body = await res.json().catch(() => ({}));
      const code =
        body.code || (res.status === 401 ? 'UNAUTHORIZED' : res.status >= 500 ? 'UNAVAILABLE' : `HTTP_${res.status}`);
      const wait = Number(res.headers.get('retry-after')) || attempt * 5;
      const retry = (code === 'RATE_LIMITED' || res.status >= 500) && attempt < MAX_TRIES && wait <= MAX_WAIT_SECONDS;
      if (!retry)
        throw new GenRankError(code, HELP[code] || `GenRank.com이 요청을 받지 않았어요(${code}).`, res.status);
      log(`한도나 지연 때문에 ${wait}초 기다려요.`);
      await sleep(wait + 1);
    }
  }
  return {
    get,
    left,
    get requests() {
      return requests;
    },
  };
}

/** 측정이 끝난 전국 주만, 최근 주부터. */
export async function completedWeeks(client, count) {
  const { runs } = await client.get('/runs', { weeks: String(Math.min(26, count + 2)) });
  return [
    ...new Set(
      runs
        .filter((r) => r.scope === 'national' && r.status === 'completed' && (r.language === 'ko' || !r.language))
        .map((r) => r.week_start),
    ),
  ]
    .sort()
    .reverse()
    .slice(0, count);
}
