// docs에 넣을 화면 캡처: 휴대폰 화면 넷(phone.png)과 느림·오류·빈 결과 여섯(states.png). 오류는 실제 화면에 정해 둔 응답을 넣어 찍는다.
// 실행 방법은 scripts/browser.mjs에 있다.
import { mkdirSync } from 'node:fs';
import { browser, cameBack, open, PHONE } from './browser.mjs';

const STRIP = 250; // 오류 화면에서 남길 높이
const answerWith = (status, body) => (page) =>
  page.route('**/data/status.json', (route) =>
    route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) }),
  );
const slowly = (page) =>
  page.route('**/data/status.json', (route) =>
    new Promise((done) => setTimeout(done, 6000)).then(() => route.abort().catch(() => {})),
  );
const noStorage = (page) =>
  page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('막힘');
      },
    }),
  );

async function around(page, selector) {
  await page.waitForSelector(selector);
  await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center' }), selector);
  await page.waitForTimeout(150);
  const box = await page.locator(selector).first().boundingBox();
  const top = Math.max(0, Math.min(PHONE.viewport.height - STRIP, box.y + box.height / 2 - STRIP / 2));
  return page.screenshot({ clip: { x: 0, y: top, width: PHONE.viewport.width, height: STRIP } });
}
const states = await Promise.all(
  [
    [
      '하루 한도를 다 썼을 때',
      async () => around(await open('/', PHONE, answerWith(200, { ok: false, code: 'QUOTA_EXCEEDED' })), '#source'),
    ],
    ['확인이 늦어질 때', async () => around(await open('/', PHONE, slowly), '#source')],
    ['확인하지 못했을 때', async () => around(await open('/', PHONE, answerWith(503, {})), '#source')],
    [
      '받은 답에 되묻는 말이 없을 때',
      async () => {
        const page = await open('/measure/');
        await page.fill('#answer', '이 유모차가 좋아요. 가볍고 튼튼해요.');
        await page.click('#measure-go');
        return around(page, '#measure-out .note');
      },
    ],
    [
      '저장이 막힌 브라우저',
      async () => {
        const page = await open('/', PHONE, noStorage);
        await page.click('#go');
        await page.waitForSelector('html.on');
        await page.waitForTimeout(600);
        return around(page, '#notice');
      },
    ],
    [
      '재지 않은 물건을 찾을 때',
      async () => {
        const page = await open('/');
        await page.click('#pick');
        await page.fill('#find', '비행기');
        return around(page, '#find-none');
      },
    ],
  ].map(async ([title, take]) => [title, await take()]),
);

const unroll = async (page) => {
  await page.click('#go');
  await page.waitForSelector('html.on');
  await page.waitForTimeout(800);
};
const fill = async (page) => {
  await unroll(page);
  await page.fill('input[type=month]', '2026-04');
  await page.locator('[data-k=budget] button').first().click();
  await page.waitForTimeout(500);
};
const quotes = async (page) => {
  await page.evaluate(() => document.querySelector('#quotes').scrollIntoView());
  await page.waitForTimeout(200);
};
const rail = async (page) => {
  await page.evaluate(() => document.querySelector('#rail').scrollIntoView());
  await page.waitForTimeout(200);
};
const phones = await Promise.all(
  [
    ['줄자가 나온 첫 화면', '/'],
    ['줄자를 올려 편 치수표', '/', fill],
    ['AI가 물은 말', '/', quotes],
    ['다시 왔을 때: 걸어 둔 치수표와 내 치수', '/', rail, cameBack],
  ].map(async ([title, path, act, before]) => {
    const page = await open(path, PHONE, before);
    await page.waitForTimeout(300);
    if (act) await act(page);
    return [title, await page.screenshot()];
  }),
);

async function sheet(file, items, columns, width, height) {
  const cell = ([title, image]) =>
    `<figure style="margin:0"><figcaption style="padding:12px 0">${title}</figcaption><img width="${width}" height="${height}" src="data:image/png;base64,${image.toString('base64')}"></figure>`;
  const rows = Math.ceil(items.length / columns);
  const page = await browser.newPage({
    viewport: { width: columns * (width + 20) + 20, height: rows * (height + 72) },
  });
  await page.setContent(
    `<body style="margin:0 20px;display:grid;grid-template-columns:repeat(${columns},${width}px);gap:20px;font:700 19px 'Malgun Gothic',sans-serif">${items.map(cell).join('')}`,
  );
  await page.screenshot({ path: `docs/${file}.png` });
}
mkdirSync('docs', { recursive: true });
await sheet('phone', phones, 4, PHONE.viewport.width, PHONE.viewport.height);
await sheet('states', states, 3, PHONE.viewport.width, STRIP);
await browser.close();
console.log('docs/phone.png, docs/states.png를 만들었어요.');
