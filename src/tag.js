// 치수표: 줄자를 올려 펴고, 적고, 복사해서 AI를 연다.
import { AIS } from './ais.js';
import { $, $$, copy, make, say } from './dom.js';
import { askAroundLetter, letter, newAsks, shown } from './mine.js';
import { setUpTape } from './tape.js';
import { josa } from './view.js';

const OPEN_TITLE = '먼저 적고, 한 번에 물어보세요';
export function setUpTag({ name, mine, day, wide }) {
  const rows = $$('.row');
  const html = document.documentElement;
  const title = $('#h');
  const closedTitle = title.innerHTML;
  const go = $('#go');
  const ai = $('#ai');
  const notice = $('#notice');
  const askAround = $('#ask-around');
  const labelOf = (row) => row.dataset.label;
  const valueOf = (row) => shown(row.dataset.k, mine.of(name)[row.dataset.k], day);
  const entries = () => rows.map((r) => [labelOf(r), valueOf(r)]).filter(([, v]) => v);
  const isOpen = () => html.classList.contains('on') || wide.matches;
  const focusRow = (row) => {
    row.scrollIntoView({ block: 'center', behavior: 'smooth' });
    $('button, input', row)?.focus({ preventScroll: true });
  };
  const tell = (text, link) => {
    notice.hidden = false;
    notice.replaceChildren(text);
    if (link) notice.append(' ', link);
  };

  function drawRow(row, justWrote = false) {
    const raw = mine.of(name)[row.dataset.k] || '';
    const text = valueOf(row) || '';
    const line = $('.val', row);
    const chips = $$('button[data-v]', row);
    const input = $('input', row);
    if (line.textContent !== text) {
      line.textContent = text;
      line.classList.toggle('write', justWrote && Boolean(text));
    }
    for (const c of chips) c.setAttribute('aria-pressed', String(c.dataset.v === raw));
    if (input && document.activeElement !== input)
      input.value =
        chips.some((c) => c.dataset.v === raw) || (input.type === 'month' && !/^\d{4}-\d\d$/.test(raw)) ? '' : raw;
  }
  /** 화면 아래의 보낼 글. 적은 칸은 노랗게, 남은 칸은 빈칸으로 보이고 누르면 그 칸으로 간다. */
  function drawLetter() {
    const parts = rows.map((row) => {
      const v = valueOf(row);
      return v
        ? make('em', { textContent: `${labelOf(row)} ${v}` })
        : make('button', { type: 'button', textContent: labelOf(row), onclick: () => focusRow(row) });
    });
    $('#say').replaceChildren(`${name} 추천해 줘. `, ...parts.flatMap((p, i) => (i ? [', ', p] : [p])));
    askAround.hidden = !blanks().length;
  }
  const blanks = () => rows.filter((r) => !valueOf(r)).map(labelOf);
  const drawButton = () => {
    go.textContent = isOpen() ? '복사하고 열기' : '먼저 적고 물어보기';
  };
  const draw = () => {
    rows.forEach((r) => drawRow(r));
    drawLetter();
    drawButton();
  };
  function write(row, value) {
    mine.write(name, row.dataset.k, value);
    drawRow(row, true);
    drawLetter();
  }
  for (const row of rows) {
    row.addEventListener('click', (e) => {
      const c = e.target.closest('button[data-v]');
      if (c) write(row, c.getAttribute('aria-pressed') === 'true' ? '' : c.dataset.v);
    });
    $('input', row)?.addEventListener('input', (e) => write(row, e.target.value.trim()));
  }

  function open(dropped) {
    html.classList.add('on');
    $('#tag').classList.toggle('drop', dropped);
    drawButton();
    if (!wide.matches) title.textContent = OPEN_TITLE;
    if (dropped && !wide.matches) scrollTo({ top: 0 });
  }
  const tape = setUpTape({
    roll: $('#roll'),
    tip: $('#tip'),
    height: () => $('.tape').clientHeight,
    onRolled: () => {
      open(true);
      if (wide.matches) {
        tape.reset();
        focusRow(rows[0]);
      }
    },
  });
  $('#again').addEventListener('click', () => {
    html.classList.remove('on');
    tape.reset();
    title.innerHTML = closedTitle;
    drawButton();
    scrollTo({ top: 0 });
  });

  /** 다시 왔을 때: 적어 둔 것을 펴고, 그 뒤로 AI가 새로 묻는 칸이 있으면 그 칸을 알린다. */
  function greet() {
    const known = entries();
    const tag = mine.tags[name];
    const added = newAsks(
      tag,
      rows.map((r) => r.dataset.k),
    ).map((id) => rows.find((r) => r.dataset.k === id));
    if (!mine.canSave) {
      tell('이 브라우저는 저장을 막아 두어서, 창을 닫으면 적은 것이 지워져요.');
      return;
    }
    if (!known.length) {
      tape.nudge();
      return;
    }
    open(false);
    for (const row of added) row.classList.add('new');
    if (added.length)
      tell(`지난번 뒤로 AI가 ${added.map(labelOf).join(', ')}도 묻기 시작했어요. 이 칸만 더 적으면 돼요.`);
    else if (tag?.day) tell('지난번에 적은 치수표예요. 바뀐 것만 고치면 돼요.');
    else if (tag) tell('지난번에 적다 만 치수표예요. 이어서 적으면 돼요.');
    else tell(`전에 적어 둔 ${josa(known.map(([label]) => label).join(', '), '을', '를')} 옮겨 적어 두었어요.`);
  }

  /** 휴대폰에서는 공유 창을 열고, 공유 창이 없으면 복사한다. */
  askAround.addEventListener('click', async () => {
    const text = askAroundLetter(josa(name, '을', '를'), blanks());
    if (navigator.share) {
      try {
        await navigator.share({ text });
      } catch {
        /* 보내지 않고 닫은 때 */
      }
      return;
    }
    say(
      copy(text)
        ? '물어볼 글을 복사했어요. 아는 사람에게 보내세요.'
        : '복사하지 못했어요. 칸 이름을 직접 물어봐 주세요.',
    );
  });

  ai.value = mine.ai;
  ai.addEventListener('change', () => {
    mine.ai = ai.value;
  });
  go.addEventListener('click', () => {
    if (!isOpen()) {
      tape.rollUp();
      return;
    }
    const filled = entries();
    if (!filled.length) {
      say(`${labelOf(rows[0])}부터 적어 보세요. 한 칸만 적어도 돼요.`);
      focusRow(rows[0]);
      return;
    }
    const target = AIS.find((a) => a.id === ai.value);
    if (!copy(letter(name, filled))) {
      say('복사하지 못했어요. 위에 적힌 글을 길게 눌러 복사해 주세요.');
      return;
    }
    mine.hang(
      name,
      day,
      filled.length,
      rows.map((r) => r.dataset.k),
    );
    say(`복사했어요. ${target.name}에 붙여 넣으세요.`);
    window.open(target.open, '_blank', 'noopener');
    tell(
      '치수표를 걸어 두었어요. AI가 그래도 되물었다면',
      make('a', { href: '#measure', textContent: '받은 답을 재고 답장 쓰기' }),
    );
  });
  wide.addEventListener('change', drawButton);
  draw();
  greet();
  return { draw };
}
