// 치수표: 줄자를 올려 펴고, 적고, 복사해서 AI를 연다.
import { AIS } from './ais.js';
import { $, $$, copy, make, say } from './dom.js';
import { BLOCKED, EMPTY } from './messages.js';
import { askAroundLetter, letter, newAsks, shown, weekPassed } from './mine.js';
import { calendarFile, daysUntil, remindAt, whenText } from './remind.js';
import { setUpTape } from './tape.js';
import { countWord, josa, wordedName } from './view.js';

const WORD = 'word'; // 줄자에서 고른 한마디를 적는 첫 칸
const OPEN_TITLE = '먼저 적고, 한 번에 물어보세요';
const AFTER_FALL_MS = 950; // 이름이 다 떨어진 뒤에 버튼이 보이게 한다.
const KEEP_FILE_MS = 4000; // 달력 파일을 다 받을 때까지 지우지 않는다.
/** page는 쪽에 든 자료: thing 물건, home 그 물건의 쪽 주소, week 측정 주, again 지난주 이름이 남은 수, first 처음부터 떨어져 있는 한마디. */
export function setUpTag({ page, mine, day, wide }) {
  const name = page.thing;
  const rows = $$('.row');
  const wordRow = rows.find((r) => r.dataset.k === WORD);
  const askRows = rows.filter((r) => r !== wordRow);
  const html = document.documentElement;
  const title = $('#h');
  const closedTitle = title.innerHTML;
  const go = $('#go');
  const ai = $('#ai');
  const notice = $('#notice');
  const askAround = $('#ask-around');
  let picked = page.first === undefined ? '' : page.drop.words[page.first].word;

  const labelOf = (row) => row.dataset.label;
  const rawOf = (row) => mine.of(name)[row.dataset.k] || (row === wordRow ? picked : '');
  const valueOf = (row) => shown(row.dataset.k, rawOf(row), day);
  const word = () => (wordRow ? valueOf(wordRow) : '');
  const entries = () => askRows.map((r) => [labelOf(r), valueOf(r)]).filter(([, v]) => v);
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
    const raw = rawOf(row);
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
    const parts = askRows.map((row) => {
      const v = valueOf(row);
      return v
        ? make('em', { textContent: `${labelOf(row)} ${v}` })
        : make('button', { type: 'button', textContent: labelOf(row), onclick: () => focusRow(row) });
    });
    const what = word() ? make('em', { textContent: wordedName(word(), name) }) : name;
    $('#say').replaceChildren(what, ' 추천해 줘. ', ...parts.flatMap((p, i) => (i ? [', ', p] : [p])));
    askAround.hidden = !blanks().length;
  }
  const blanks = () => askRows.filter((r) => !valueOf(r)).map(labelOf);
  const drawButton = () => {
    if (isOpen()) go.textContent = '복사하고 열기';
    else go.textContent = picked ? `‘${picked}’까지 적고 물어보기` : '먼저 적고 물어보기';
  };
  const draw = () => {
    rows.forEach((r) => drawRow(r));
    drawLetter();
    drawButton();
  };
  function write(row, value) {
    if (row === wordRow) picked = value;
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
  /** 줄자에서 한마디를 고른 때. 눌러 보기만 한 것은 저장하지 않고, 이미 적어 둔 말이 있을 때만 바꿔 적는다. */
  function pick(value) {
    picked = value;
    if (mine.of(name)[WORD]) mine.write(name, WORD, value);
    drawRow(wordRow, true);
    drawLetter();
    drawButton();
    if (value && !isOpen())
      setTimeout(() => go.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), AFTER_FALL_MS);
  }

  function open(dropped) {
    html.classList.add('on');
    $('#tag').classList.toggle('drop', dropped);
    draw();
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
        focusRow(askRows[0]);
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
  /** 한마디를 직접 적으려는 때. 치수표를 펴고 첫 칸에 글자를 놓는다. */
  $('#own')?.addEventListener('click', () => {
    open(false);
    scrollTo({ top: 0 });
    $('input', wordRow).focus({ preventScroll: true });
  });

  /** 첫 화면에서 매주 떨어지는 이름을 보고 알림을 받으려는 때. 치수표를 펴고 '사러 가는 날'로 간다. */
  $('#weekly')?.addEventListener('click', (e) => {
    e.preventDefault();
    open(false);
    focusRow($('#buy'));
  });

  /** 다시 왔을 때: 적어 둔 것을 펴고, 그 뒤로 떨어진 이름과 AI가 새로 묻는 칸을 알린다. */
  function greet() {
    const tag = mine.tags[name];
    const known = entries();
    const added = newAsks(
      tag,
      askRows.map((r) => r.dataset.k),
    ).map((id) => askRows.find((r) => r.dataset.k === id));
    if (!mine.canSave) {
      tell(BLOCKED.save);
      return;
    }
    for (const row of added) row.classList.add('new');
    const gone = page.again && weekPassed(tag, page.week) ? page.again.total - page.again.left : 0;
    const news = [
      tag?.buy && daysUntil(tag.buy, day) === 1 ? '내일은 사러 가는 날이에요.' : '',
      gone ? `걸어 둔 뒤로 이름 ${josa(countWord(gone), '이', '가')} 떨어졌어요.` : '',
      added.length ? `AI가 ${added.map(labelOf).join(', ')}도 묻기 시작했어요.` : '',
    ].filter(Boolean);
    if (!known.length && !mine.of(name)[WORD]) {
      if (!wordRow) tape.nudge();
      return;
    }
    if (page.stays) return; // 첫 화면과 한마디 쪽은 줄자를 먼저 보여 준다.
    open(false);
    if (news.length) tell(`${news.join(' ')} 바뀐 것만 고치고 다시 물어보세요.`);
    else if (tag?.day) tell('지난번에 적은 치수표예요. 바뀐 것만 고치면 돼요.');
    else if (tag) tell('지난번에 적다 만 치수표예요. 이어서 적으면 돼요.');
    else tell(`전에 적어 둔 ${josa(known.map(([label]) => label).join(', '), '을', '를')} 옮겨 적어 두었어요.`);
  }

  /** 지금 적힌 대로 치수표를 걸어 둔다. */
  function hang() {
    if (word()) mine.write(name, WORD, word());
    mine.hang(
      name,
      day,
      entries().length + (word() ? 1 : 0),
      askRows.map((r) => r.dataset.k),
      page.week,
    );
  }
  /** 사러 가는 날의 전날 저녁에 울리는 알림을 달력 파일로 만든다. 다시 올 때 견줄 수 있게 치수표도 걸어 둔다. */
  const buyDay = $('#buy-day');
  buyDay.min = day;
  buyDay.value = mine.tags[name]?.buy || '';
  $('#buy-go').addEventListener('click', () => {
    const at = buyDay.value && remindAt(buyDay.value, new Date());
    if (!at) {
      say(buyDay.value ? EMPTY.buyToday : EMPTY.buyDay);
      buyDay.focus();
      return;
    }
    hang();
    mine.plan(name, buyDay.value);
    const url = new URL(page.home, location.href).href;
    const text = calendarFile({ name, buyDay: buyDay.value, at, url, now: new Date() });
    const href = URL.createObjectURL(new Blob([text], { type: 'text/calendar' }));
    make('a', { href, download: `${name} 사러 가기 전날.ics` }).click();
    setTimeout(() => URL.revokeObjectURL(href), KEEP_FILE_MS);
    say(`${whenText(at)} 알림을 만들었어요. 받은 파일을 열면 달력에 들어가요.`);
  });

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
    say(copy(text) ? '물어볼 글을 복사했어요. 아는 사람에게 보내세요.' : BLOCKED.copy);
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
    if (!filled.length && !word()) {
      say(EMPTY.tag(labelOf(rows[0])));
      focusRow(rows[0]);
      return;
    }
    const target = AIS.find((a) => a.id === ai.value);
    if (!copy(letter(name, filled, word()))) {
      say(BLOCKED.copy);
      return;
    }
    hang();
    say(`복사했어요. ${target.name}에 붙여 넣으세요.`);
    window.open(target.open, '_blank', 'noopener');
    tell(
      '치수표를 걸어 두었어요. AI가 그래도 되물었다면',
      make('a', { href: `${page.root}measure/`, textContent: '받은 답을 재고 답장 쓰기' }),
    );
  });
  wide.addEventListener('change', drawButton);
  draw();
  greet();
  return { draw, pick };
}
