// 화면을 여는 도구(og, phone-check, states)가 같이 쓴다. 이 저장소는 아무 패키지도 설치하지 않으므로 이미 설치된 Playwright를 빌려 쓴다.
// 실행: PLAYWRIGHT_FROM=<playwright가 설치된 폴더>/ npm run og (먼저 npm run build와 npm run serve)
import { createRequire } from 'node:module';

export const BASE = process.env.BASE_URL || 'http://localhost:4173';
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)('playwright');
export const browser = await chromium.launch();

export const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'ko-KR' };
/** 새 창에서 쪽을 열고 글꼴까지 다 온 뒤에 돌려준다. before에서 응답을 바꿔 끼울 수 있다. */
export async function open(path = '/', options = PHONE, before = async () => {}) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  await before(page);
  await page.goto(BASE + path, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  return page;
}
/** 이 기기의 내일. 사러 가는 날의 전날에 다시 온 화면을 찍을 때 쓴다. */
function tomorrow() {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return [next.getFullYear(), next.getMonth() + 1, next.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
}
const TAGS = {
  유모차: {
    buy: tomorrow(),
    values: { word: '쌍둥이', budget: '20~30만 원대' },
    day: '2026-12-15',
    week: '2026-12-13',
    filled: 3,
    asks: ['child', 'budget', 'use', 'car'],
  },
  카시트: {
    values: { budget: '30~40만 원대' },
    day: '2026-12-02',
    week: '2026-11-29',
    filled: 2,
    asks: ['budget', 'child', 'car', 'child-size', 'use'],
  },
};
/** 전에 치수표 두 장을 걸어 둔 사람이, 유모차를 사러 가기 전날 다시 온 때. open의 before에 넣는다. */
export const cameBack = (page) =>
  page.addInitScript(
    (saved) => localStorage.setItem('ask-first.v1', saved),
    JSON.stringify({ keep: { child: '2026-04', room: '20평대' }, tags: TAGS, ai: 'gpt' }),
  );
/** 첫 한마디를 눌러 이름을 떨어뜨리고, 다 떨어질 때까지 기다린다. */
export async function drop(page) {
  await page.locator('.word').first().click();
  await page.waitForSelector('body.dropped');
  await page.waitForTimeout(1600);
}
/** 줄자를 올려 치수표를 편다. 한마디가 있는 물건은 한마디를 고른 뒤에 버튼이 나온다. */
export async function unroll(page) {
  if (await page.locator('.word').count()) await drop(page);
  await page.click('#go');
  await page.waitForSelector('html.on');
  await page.waitForTimeout(800);
}
/** 일을 여러 창에 나눠 맡긴다. */
export async function share(jobs, workers, work) {
  const left = [...jobs];
  const one = async () => {
    for (let job = left.shift(); job; job = left.shift()) await work(job);
  };
  await Promise.all(Array.from({ length: workers }, one));
}
