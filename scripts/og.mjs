// 쪽마다 공유 그림(1200×630)을 그려 assets/og에 둔다. 줄자는 화면과 같은 함수로 그린다. 실행 방법은 scripts/browser.mjs에 있다.
// 이름은 주마다 바뀌므로 새 주를 센 뒤에는 다시 그린다. 그림에 어느 주에 잰 것인지 적혀 있다.
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { load } from './data.mjs';
import { browser, BASE, share } from './browser.mjs';
import { dropOf, esc, headline, num, tapeView, weekLabel, wordHeadline } from '../src/view.js';

const SIZE = { width: 1200, height: 630 };
const WINDOWS = 6;
const QUALITY = 58;
const { week, data, things } = load();
const stroller = things.find((t) => t.name === '유모차') || things[0];

/** first는 처음부터 떨어뜨려 둘 한마디의 순서. 없으면 AI가 되묻는 말이 보인다. */
const card = ({ lines, line, thing, first }) => `<div class="og">
<div class="og-left"><p class="og-name">진작 물어보지</p><h1>${lines.map(esc).join('<br>')}</h1><p class="og-line">${line}</p></div>
<div class="og-tape">${tapeView(thing, week, first)}</div>
<p class="og-src">출처: GenRank.com, ${weekLabel(week)} 측정</p></div>`;
const STYLE = readFileSync('scripts/og.css', 'utf8');

const TRY = '내 사정 한마디로 이름을 떨어뜨려 보세요.';
const thingLines = (thing) =>
  thing.words.length ? headline(thing.name, dropOf(thing, week)) : [`${thing.name} 추천받기 전에`, '먼저 적을 것'];
const pages = [
  { file: 'index', thing: stroller, first: 0, lines: thingLines(stroller), line: TRY },
  {
    file: 'measure',
    thing: stroller,
    lines: ['받은 답,', '어디에서 되물었나요?'],
    line: '붙여 넣으면 자리를 재고 답장을 써 드려요.',
  },
  {
    file: 'seller',
    thing: stroller,
    lines: ['AI가 손님에게 묻는 것,', '상세페이지에 있나요?'],
    line: '물건마다 AI가 실제로 물은 말로 찾아요.',
  },
  {
    file: 'how',
    thing: stroller,
    lines: [`답 ${num(data.answers)}편 가운데`, `먼저 물은 답은 ${data.first.n}편`],
    line: '어떻게 셌는지, 무엇을 세지 않았는지 적었어요.',
  },
  ...things.map((thing) => ({
    file: thing.slug,
    thing,
    first: thing.words.length ? 0 : undefined,
    lines: thingLines(thing),
    line: thing.words.length ? TRY : `AI는 답을 ${thing.tape.at}% 읽어야 나오는 자리에서 물었어요.`,
  })),
  ...things.flatMap((thing) =>
    thing.words.map((word, first) => ({
      file: `q/${word.slug}`,
      thing,
      first,
      lines: wordHeadline(thing.name, dropOf(thing, week), word),
      line: `그냥 ${esc(thing.name)} 말고, ‘${esc(word.word)}’까지 적고 물어보세요.`,
    })),
  ),
];
rmSync('assets/og', { recursive: true, force: true });
mkdirSync('assets/og/q', { recursive: true });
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
  await page.evaluate(
    ([html, dropped]) => {
      document.body.className = `has-words${dropped ? ' dropped' : ''}`;
      document.body.innerHTML = html;
      return document.fonts.ready;
    },
    [card(job), job.first !== undefined],
  );
  await page.screenshot({ path: `assets/og/${job.file}.jpg`, type: 'jpeg', quality: QUALITY, animations: 'disabled' });
  windows.push(page);
});
console.log(`공유 그림 ${pages.length}장을 그렸어요.`);
await browser.close();
