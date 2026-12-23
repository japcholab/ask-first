// 첫 화면 아래: 걸어 둔 치수표와, 물건이 바뀌어도 그대로인 내 치수.
import { $, dayLabel, make, say } from './dom.js';
import { newAsks, shown } from './mine.js';
import { josa, labelOf } from './view.js';

const SURE = '한 번 더 누르면 모두 지워요';
export function setUpRail({ mine, day, things, onForget }) {
  const rail = $('#rail');
  const keep = $('#keep');
  if (!rail) return;

  function tagCard([name, tag]) {
    const thing = things[name];
    const added = thing ? newAsks(tag, thing.asks).length : 0;
    const link = make(
      'a',
      { href: thing?.url || './' },
      make('b', { textContent: name }),
      `${tag.filled}칸 적음, ${dayLabel(tag.day)}`,
    );
    if (added) link.append(make('strong', { textContent: `새로 묻는 것 ${added}개` }));
    return make('li', {}, link);
  }
  function keepRow([id, value]) {
    const forget = () => {
      mine.forget(id);
      draw();
      onForget?.();
      say(`${josa(labelOf(id), '을', '를')} 지웠어요.`);
    };
    return make(
      'li',
      {},
      make('b', { textContent: labelOf(id) }),
      make('span', { className: 'hand', textContent: shown(id, value, day) }),
      make('button', { type: 'button', className: 'line', textContent: '지우기', onclick: forget }),
    );
  }
  function draw() {
    const hung = Object.entries(mine.tags)
      .filter(([, t]) => t.filled)
      .sort((a, b) => b[1].day.localeCompare(a[1].day));
    const kept = Object.entries(mine.keep);
    rail.hidden = !hung.length;
    $('ul', rail).replaceChildren(...hung.map(tagCard));
    keep.hidden = !kept.length;
    $('ul', keep).replaceChildren(...kept.map(keepRow));
  }
  const wipe = $('#wipe');
  const ask = wipe.textContent;
  wipe.addEventListener('click', () => {
    if (wipe.textContent !== SURE) {
      wipe.textContent = SURE;
      return;
    }
    mine.forget();
    wipe.textContent = ask;
    draw();
    onForget?.();
    say('적어 둔 것을 모두 지웠어요.');
  });
  draw();
}
