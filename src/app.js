// 화면의 시작. 쪽마다 있는 것만 켠다. 적은 것은 이 기기에만 남는다.
import { $, copy, say, today } from './dom.js';
import { openMine } from './mine.js';
import { setUpRail } from './rail.js';
import { setUpReply } from './reply.js';
import { setUpSeller } from './seller.js';
import { setUpShelf } from './shelf.js';
import { sourceText, watchSource } from './source-status.js';
import { setUpTag } from './tag.js';
import { weekLabel } from './view.js';

const page = JSON.parse($('#page').textContent);
const day = today();
const wide = matchMedia('(min-width: 1000px)');
let storage = null;
try {
  storage = window.localStorage;
} catch {
  /* 저장이 막힌 브라우저 */
}
const mine = openMine(storage);

setUpShelf(() => fetch(`${page.root}data/find.json`).then((r) => r.json()));
const tag = page.thing ? setUpTag({ name: page.thing, mine, day, wide }) : null;
setUpRail({ mine, day, things: page.things || {}, onForget: () => tag?.draw() });
setUpReply({ mine, day, name: page.thing });
setUpSeller({ root: $('#seller'), copy, say });

const status = $('#source');
if (status)
  watchSource({
    read: () =>
      fetch(`${page.root}data/status.json`, { cache: 'no-store', signal: AbortSignal.timeout(sourceText.giveUpMs) }),
    show: (text) => {
      status.textContent = text;
      status.hidden = !text;
    },
    text: sourceText,
    stale: sourceText.stale(page.week, day, weekLabel),
  });
