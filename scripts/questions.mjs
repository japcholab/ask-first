// GenRank.com에서 받을 질문을 고르고, 받은 답에서 세는 데 필요한 것만 남긴다.
import { thingsOf } from '../src/things.js';

const PAGE = 200; // API가 한 번에 주는 가장 큰 수
export const MOST = 900; // 하루 한도 1,000번 안에서 한 주를 다 받는다.
export const SPARE = 10; // 주 확인처럼 따로 쓰는 요청의 몫

/** 답 원문은 m(모델), t(글), e(글에 나온 이름)로 줄여 data/raw에만 둔다. */
export const slim = ({ question, responses }) => ({
  text: question.text,
  responses: responses
    .filter((r) => r.status === 'ok')
    .map((r) => ({
      m: r.model_id,
      t: r.response_text,
      e: [...new Set((r.entities || []).map((entity) => entity.name))],
    })),
});

/** 제품 갈래의 살아 있는 질문 가운데, 치수표를 만들 물건을 물은 것. */
export async function listQuestions(client) {
  const all = [];
  for (let offset = 0; ; offset += PAGE) {
    const page = await client.get('/categories/products/questions', { limit: String(PAGE), offset: String(offset) });
    all.push(...page.questions);
    if (!page.questions.length || all.length >= page.total) break;
  }
  return all
    .filter((q) => q.status === 'active' && thingsOf(q.text).length)
    .map((q) => q.slug)
    .slice(0, MOST);
}

/** 오늘 남은 횟수로 다 받을 수 있는지. 절반만 받으면 지난주와 견줄 수 없으니, 모자라면 다음 날 새벽으로 미룬다. */
export const canFinishToday = (missing, leftToday) => leftToday === null || missing <= Number(leftToday) - SPARE;
