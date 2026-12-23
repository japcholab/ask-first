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
/** 일을 여러 창에 나눠 맡긴다. */
export async function share(jobs, workers, work) {
  const left = [...jobs];
  const one = async () => {
    for (let job = left.shift(); job; job = left.shift()) await work(job);
  };
  await Promise.all(Array.from({ length: workers }, one));
}
