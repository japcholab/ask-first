// 쪽마다 공유 그림(1200×630)을 그려 assets/og에 둔다. 실행 방법은 scripts/browser.mjs에 있다.
import { mkdirSync, readFileSync } from 'node:fs';
import { load } from './data.mjs';
import { browser, BASE, share } from './browser.mjs';
import { slugOf } from '../src/slugs.js';
import { esc, num, rowsOf, weekLabel } from '../src/view.js';

const SIZE = { width: 1200, height: 630 };
const WINDOWS = 5;
const QUALITY = 64;
const ROWS = 3;
const { week, data } = load();
// 아직 쪽이 없는 물건의 그림도 그려 둔다. 다음 주에 되물은 답이 늘면 쪽이 생기는데, 매일 도는 작업에는 그림을 그릴 브라우저가 없다.
const things = data.things
  .filter((t) => slugOf(t.name))
  .map((t) => ({ ...t, slug: slugOf(t.name), at: t.tape?.at ?? data.at }));
const stroller = things.find((t) => t.name === '유모차') || things[0];

const row =
  (thing) =>
  ({ label, n }) =>
    `<li><b>${esc(label)}</b><span>${thing.asked}번 중 ${n}번</span></li>`;
const card = ({ title, thing, line }) => `<div class="og">
<div class="og-left"><p class="og-name">진작 물어보지</p><h1>${title}</h1><p class="og-line">${line}</p></div>
<div class="og-tag"><h2>${esc(thing.name)} 치수표</h2><ul>${rowsOf(thing).slice(0, ROWS).map(row(thing)).join('')}</ul></div>
<div class="og-tape"><i style="left:${thing.at}%"></i><b style="left:${thing.at}%">${thing.at}</b></div>
<p class="og-src">출처: GenRank.com, ${weekLabel(week)} 측정</p></div>`;
const STYLE = readFileSync('scripts/og.css', 'utf8');

const askedLate = (thing) => `AI는 답을 ${thing.at}% 읽어야 나오는 자리에서 물었어요.`;
const pages = [
  {
    file: 'index',
    thing: stroller,
    title: 'AI가 끝에 가서 묻는 것, 먼저 적고 물어보세요',
    line: `AI의 답 ${num(data.answers)}편 중 먼저 물은 답은 ${data.first.n}편이에요.`,
  },
  {
    file: 'measure',
    thing: stroller,
    title: '받은 답, 어디에서 되물었나요?',
    line: '붙여 넣으면 자리를 재고 답장을 써 드려요.',
  },
  {
    file: 'seller',
    thing: stroller,
    title: 'AI가 손님에게<br>묻는 것, 상세페이지에 적혀 있나요?',
    line: '물건마다 AI가 실제로 물은 말로 찾아요.',
  },
  {
    file: 'how',
    thing: stroller,
    title: `답 ${num(data.answers)}편 가운데 먼저 물은 답은 ${data.first.n}편이에요`,
    line: '어떻게 셌는지, 무엇을 세지 않았는지 적었어요.',
  },
  ...things.map((thing) => ({
    file: thing.slug,
    thing,
    title: `${esc(thing.name)} 추천받기 전에 적을 것`,
    line: askedLate(thing),
  })),
];
mkdirSync('assets/og', { recursive: true });
const windows = await Promise.all(
  Array.from({ length: WINDOWS }, async () => {
    const page = await browser.newPage({ viewport: SIZE });
    await page.goto(`${BASE}/`, { waitUntil: 'load' });
    await page.addStyleTag({ content: STYLE });
    return page;
  }),
);
await share(pages, WINDOWS, async (job) => {
  const page = windows.pop();
  await page.evaluate((html) => {
    document.body.innerHTML = html;
    return document.fonts.ready;
  }, card(job));
  await page.screenshot({ path: `assets/og/${job.file}.jpg`, type: 'jpeg', quality: QUALITY });
  windows.push(page);
});
console.log(`공유 그림 ${pages.length}장을 그렸어요.`);
await browser.close();
