// 다시 온 사람에게: 걸어 둔 치수표마다 그 뒤로 떨어진 이름과 새로 묻는 것을, 그 아래에 물건이 바뀌어도 그대로인 내 치수를 보여 준다.
import { $, dayLabel, make, say } from './dom.js';
import { newAsks, shown, weekPassed } from './mine.js';
import { daysUntil } from './remind.js';
import { countWord, josa, labelOf } from './view.js';

const SURE = '한 번 더 누르면 모두 지워요';
export function setUpRail({ mine, day, week, things, onForget }) {
  const rail = $('#rail');
  const keep = $('#keep');
  const news = $('#news');
  if (!rail) return;

  /** 걸어 둔 뒤에 새 측정이 나왔으면, 지난주 이름 가운데 이번 주 답에 없는 것이 몇인지 적는다. */
  function newsOf(tag, thing) {
    const added = newAsks(tag, thing.asks).length;
    const gone = weekPassed(tag, week) ? thing.gone : 0;
    return [
      gone ? `이름 ${josa(countWord(gone), '이', '가')} 떨어졌어요` : '',
      added ? `새로 묻는 것 ${added}개` : '',
    ].filter(Boolean);
  }
  const factsOf = ({ filled, buy, day: hungOn }) =>
    [
      filled ? `${filled}칸 적음` : '',
      buy && daysUntil(buy, day) >= 0 ? `${dayLabel(buy)}에 사요`.replaceAll(' ', '\u00a0') : dayLabel(hungOn),
    ]
      .filter(Boolean)
      .join(', ');
  function tagCard([name, tag]) {
    const thing = things[name];
    const link = make('a', { href: thing?.url || './' }, make('b', { textContent: name }), factsOf(tag));
    for (const news of thing ? newsOf(tag, thing) : []) link.append(make('strong', { textContent: news }));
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
  /** 첫 화면 맨 위의 한 줄. 내일 사러 가거나, 걸어 둔 뒤에 새 측정이 나왔을 때만 나온다. */
  function drawNews(hung) {
    const soon = hung.filter(([name, tag]) => things[name] && tag.buy && daysUntil(tag.buy, day) === 1);
    const changed = hung.filter(([name, tag]) => things[name]?.gone && weekPassed(tag, week));
    const told = soon.length ? soon : changed;
    news.hidden = !told.length;
    if (!told.length) return;
    const names = told.map(([name]) => name).join(', ');
    const gone = changed.filter((one) => told.includes(one)).reduce((sum, [name]) => sum + things[name].gone, 0);
    const fell = gone ? `이름 ${josa(countWord(gone), '이', '가')} 떨어졌어요. ` : '';
    news.replaceChildren(
      soon.length
        ? `내일은 ${josa(names, '을', '를')} 사러 가는 날이에요. ${fell && `그사이 ${fell}`}`
        : `걸어 둔 ${names}에서 ${fell}`,
      soon.length
        ? make('a', { href: things[soon[0][0]].url, textContent: '치수표 펴기' })
        : make('a', { href: '#rail', textContent: '무엇이 달라졌는지 보기' }),
    );
  }
  function draw() {
    const hung = Object.entries(mine.tags)
      .filter(([, t]) => t.filled || t.buy)
      .sort((a, b) => b[1].day.localeCompare(a[1].day));
    const kept = Object.entries(mine.keep);
    rail.hidden = !hung.length;
    $('ul', rail).replaceChildren(...hung.map(tagCard));
    drawNews(hung);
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
