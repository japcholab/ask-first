// 한마디를 누르면 그 한마디를 더한 답에 없는 이름표가 줄자에서 떨어지고, 새로 댄 이름이 걸린다.
import { $, $$, copy, say } from './dom.js';
import { BLOCKED } from './messages.js';
import { caseInside, fellOf, headline, hungNames, outView, questionUrl, saidView, wordHeadline } from './view.js';

const FALL_MS = 640;
const BETWEEN_MS = 75;
const LANDS_AT = 0.72; // 떨어지기 시작해 바닥에 닿는 때
const BUZZ_MS = 12;
const LEAN = 9; // 끈이 풀리며 기우는 각도
const LIT_MS = 2600; // 이름표를 눌러 찾아간 줄을 밝혀 두는 때

/** 이름표가 걸려 있던 자리에서 쌓이는 자리까지 떨어지는 움직임. */
function fall(tag, from, order) {
  const to = tag.getBoundingClientRect();
  const x = from.left - to.left;
  const y = from.top - to.top;
  const tilt = Number(getComputedStyle(tag).getPropertyValue('--tilt')) || 0;
  const at = (dx, dy, turn) => `translate(${dx}px, ${dy}px) rotate(${turn}deg)`;
  tag.animate(
    [
      { transform: at(x, y, 0), easing: 'ease-out' },
      { transform: at(x, y, LEAN), offset: 0.16, easing: 'cubic-bezier(.55, 0, .95, .5)' },
      { transform: at(x * 0.2, 0, tilt * 2), offset: LANDS_AT, easing: 'ease-out' },
      { transform: at(x * 0.08, -8, tilt * 0.4), offset: 0.85, easing: 'ease-in' },
      { transform: at(0, 0, tilt) },
    ],
    { duration: FALL_MS, delay: order * BETWEEN_MS, fill: 'backwards' },
  );
}

const lines = ([above, below]) => [above, document.createElement('br'), below];
/** drop은 이 쪽의 이름과 한마디(view.js의 dropOf), first는 처음부터 떨어져 있는 한마디의 순서. */
export function setUpDrop({ name, drop, first = null, onPick }) {
  const list = $('#names');
  const plate = $('#case');
  const title = $('#h');
  const out = $('#out');
  const chips = $$('.word');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let now = first;

  function draw(word) {
    const from = $$('li', list)
      .slice(0, drop.names.length)
      .map((li) => $('span', li).getBoundingClientRect());
    list.innerHTML = hungNames(drop, word).join('');
    plate.innerHTML = caseInside(drop, word);
    plate.href = questionUrl((word || drop).slug);
    out.innerHTML = word ? outView(drop, word) : '';
    $('#said-list').innerHTML = saidView(drop, word);
    document.body.classList.toggle('dropped', Boolean(word));
    // 한마디의 쪽에서는 제목도 고른 한마디를 따라간다. 첫 쪽과 물건 쪽의 제목은 어느 한마디에도 맞는 말이라 그대로 둔다.
    if (first !== null) title.replaceChildren(...lines(word ? wordHeadline(name, drop, word) : headline(name, drop)));
    for (const [i, chip] of chips.entries())
      if (drop.words[i] === word) chip.setAttribute('aria-current', 'true');
      else chip.removeAttribute('aria-current');
    if (!word || calm) return;
    const fell = from.filter((_, i) => !word.kept.includes(i));
    $$('.pile li', out).forEach((tag, i) => fall(tag, fell[i], i));
    if (fell.length) setTimeout(() => navigator.vibrate?.(BUZZ_MS), FALL_MS * LANDS_AT);
  }
  function pick(i) {
    now = i === now ? null : i;
    draw(drop.words[now]);
    onPick(drop.words[now]?.word || '');
  }
  for (const [i, chip] of chips.entries())
    chip.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return; // 새 창으로 여는 때는 링크 그대로 둔다.
      e.preventDefault();
      pick(i);
    });

  /** 이름표를 누르면 AI가 그 이름을 두고 한 말로 간다. 이름표 사이를 누르면 링크대로 그 구역의 처음으로 간다. */
  $('#view').addEventListener('click', (e) => {
    const tag = e.target.closest('.names li, .pile li');
    const row =
      tag &&
      $$('#said-list b')
        .find((name) => name.textContent === tag.textContent)
        ?.closest('li');
    if (!row) return;
    e.preventDefault();
    row.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
    row.animate([{ background: '#fff6cf' }, { background: '#fff6cf', offset: 0.7 }, {}], LIT_MS);
  });

  /** 떨어진 결과를 그 한마디의 쪽 주소와 함께 보낸다. 휴대폰에서는 공유 창을 연다. */
  $('#share').addEventListener('click', async () => {
    const { word, left } = drop.words[now];
    const text = `AI가 추천한 ${name}, ‘${word}’ 한마디에 ${fellOf(drop.total, left)} 떨어졌어요.`;
    const url = chips[now].href;
    if (navigator.share) {
      try {
        await navigator.share({ text, url });
      } catch {
        /* 보내지 않고 닫은 때 */
      }
      return;
    }
    say(copy(`${text} ${url}`) ? '결과와 주소를 복사했어요. 보낼 곳에 붙여 넣으세요.' : BLOCKED.copy);
  });
}
