// 화면의 시작. 쪽마다 있는 것만 켠다. 적은 것은 이 기기에만 남는다.
import { $, copy, make, say, today } from './dom.js';
import { setUpDrop } from './drop.js';
import { SOURCE } from './messages.js';
import { openMine } from './mine.js';
import { setUpRail } from './rail.js';
import { setUpReply } from './reply.js';
import { setUpSeller } from './seller.js';
import { setUpShelf } from './shelf.js';
import { GIVE_UP_MS, staleText, watchSource } from './source-status.js';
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
const tag = page.thing ? setUpTag({ page, mine, day, wide }) : null;
if (page.drop?.words.length) setUpDrop({ name: page.thing, drop: page.drop, first: page.first, onPick: tag.pick });
setUpRail({ mine, day, week: page.week, things: page.things || {}, onForget: () => tag?.draw() });
setUpReply({ mine, day, name: page.thing });
setUpSeller({ root: $('#seller'), copy, say });

/** 새 측정을 받았는지 확인한다. 못 받았으면 이유를, 연결이 끊겼으면 '다시 확인하기'도 함께 적는다. */
const status = $('#source');
const retry = () => make('button', { type: 'button', className: 'line', textContent: SOURCE.again, onclick: check });
function check() {
  watchSource({
    read: () => fetch(`${page.root}data/status.json`, { cache: 'no-store', signal: AbortSignal.timeout(GIVE_UP_MS) }),
    show: (text, canRetry) => {
      status.hidden = !text;
      status.replaceChildren(text, ...(canRetry ? [' ', retry()] : []));
    },
    stale: staleText(page.week, day, weekLabel),
  });
}
if (status) check();
