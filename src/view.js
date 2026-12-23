// 치수표와 줄자, 잰 결과의 HTML. 짓는 때(scripts/build.mjs)와 브라우저(src/app.js)가 같은 함수를 쓴다.
import { aiName } from './ais.js';
import { kindById } from './kinds.js';
import { EMPTY } from './messages.js';

export const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const questionUrl = (slug) => `https://www.genrank.com/ko-kr/q/${slug}`;
/** 수나 인용이 어느 질문의 답에서 나왔는지. 누르면 GenRank.com의 그 질문이 열린다. */
export const askLink = (slug, text) => `<a href="${questionUrl(slug)}">“${esc(text)}”</a>`;
export const labelOf = (id) => kindById(id).label;
/** 이 물건을 물은 답 가운데 되물은 답. '유모차를 물은 답 36편 가운데 21편' */
export const askersOf = ({ name, answers, asked }) =>
  `${josa(name, '을', '를')} 물은 답 ${answers}편 가운데 ${asked}편`;
export const textOf = (thing, slug) => (thing.questions.find((q) => q.slug === slug) || thing.questions[0]).text;

/** 2026-12-20 → 12월 20일 주 */
export const weekLabel = (week) => {
  const [, month, day] = week.split('-').map(Number);
  return `${month}월 ${day}일 주`;
};
/** 화면에서 '12월 20일 / 주'로 줄이 갈리지 않게 묶는다. */
export const num = (n) => n.toLocaleString('ko');
export const weekTag = (week) => `<span class="week">${weekLabel(week)}</span>`;

const HANGUL_FIRST = 0xac00;
const HANGUL_LAST = 0xd7a3;
const FINALS = 28;
function hasFinal(word) {
  const code = word.charCodeAt(word.length - 1);
  return code >= HANGUL_FIRST && code <= HANGUL_LAST && (code - HANGUL_FIRST) % FINALS > 0;
}
/** 받침에 맞는 조사. josa('유모차', '을', '를') → '유모차를' */
export const josa = (word, withFinal, without) => word + (hasFinal(word) ? withFinal : without);

const ROWS_SHOWN = 5;
const LEAST = 2;
const FEWEST_ROWS = 3;
/** 치수표에 올릴 칸. 한 번만 물은 것은 우연일 수 있어 빼되, 셋이 안 되면 채운다. */
export function rowsOf(thing) {
  const often = thing.fields.filter((f) => f.n >= LEAST).slice(0, ROWS_SHOWN);
  return often.length >= FEWEST_ROWS ? often : thing.fields.slice(0, FEWEST_ROWS);
}

/** 되물은 문장에서 무엇을 물었는지 드러나는 말에 표시한다. 그 말이 그대로 치수표의 칸이 된다. */
function markWords(said, words) {
  const spots = words
    .map((word) => [said.indexOf(word), word])
    .filter(([at]) => at >= 0)
    .sort((a, b) => a[0] - b[0]);
  let out = '';
  let from = 0;
  for (const [at, word] of spots) {
    if (at < from) continue;
    out += `${esc(said.slice(from, at))}<mark>${esc(word)}</mark>`;
    from = at + word.length;
  }
  return out + esc(said.slice(from));
}
const COUNTS = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
/** 이름을 세는 말. 4 → 넷, 12 → 12개 */
export const countWord = (n) => COUNTS[n] ?? `${n}개`;
/** 몇 가운데 몇. 열을 넘으면 둘 다 숫자로 적는다. '넷 중 셋', '13개 중 10개' */
export const outOf = (total, n) =>
  total < COUNTS.length ? `${countWord(total)} 중 ${countWord(n)}` : `${total}개 중 ${n}개`;

/** 줄자에 거는 이름표. 끈은 답에 나온 자리에서 나오고, 이름표는 옆 이름과 겹치지 않는 자리에 걸린다. */
export function nameTag([at, name, hang], state = '', order = 0) {
  const lean = hang > at ? 'low' : hang < at ? 'high' : '';
  return `<li class="${[state, lean].filter(Boolean).join(' ')}" style="--at:${at};--hang:${hang};--n:${order}"><span>${esc(name)}</span></li>`;
}
/** 브라우저가 이름을 떨어뜨릴 때 쓰는 자료. 이름은 AI 한 곳이 댄 것만 싣는다. */
export const dropOf = ({ tape, ...thing }, week) => ({
  week,
  ai: aiName(tape.ai),
  slug: tape.slug,
  asked: textOf(thing, tape.slug),
  before: tape.word,
  total: tape.total,
  names: tape.names,
  words: thing.words.map((w) => ({ ...w, asked: textOf(thing, w.slug) })),
});
/** 한마디를 더한 뒤 줄자에 걸린 이름: 남은 것, 떨어진 것, 새로 댄 것. */
export const hungNames = ({ names }, word) => [
  ...names.map((name, i) => nameTag(name, word && (word.kept.includes(i) ? 'kept' : 'fell'))),
  ...(word?.fresh || []).map((name, i) => nameTag(name, 'new', i)),
];
/** 어느 한마디를 눌러도 맞는 제목 두 줄. 가장 적게 떨어지는 한마디를 기준으로 적는다. 조건이 있는 질문의 답이면 그 조건까지 적는다. */
export function headline(name, { total, words, before }) {
  const least = total - Math.max(...words.map((w) => w.left));
  const first = `${before ? wordedName(before, name) : `AI가 추천한 ${name}`} ${countWord(total)},`;
  if (least === total) return [first, '한마디면 모두 떨어져요'];
  if (least >= total / 2) return [first, `한마디면 ${josa(countWord(least), '은', '는')} 떨어져요`];
  return [first, '한마디에 몇이 남을까요?'];
}
/** 한마디마다 따로 열리는 쪽의 제목 두 줄. */
export function wordHeadline(name, { total }, { word, left }) {
  const asked = `${josa(wordedName(word, name), '을', '를')} 물으면`;
  if (left === total) return [asked, `추천 ${josa(countWord(total), '이', '가')} 그대로예요`];
  if (!left) return [asked, `추천 ${josa(countWord(total), '이', '가')} 모두 떨어져요`];
  return [asked, `추천 ${josa(outOf(total, total - left), '이', '가')} 떨어져요`];
}
/** 한마디를 물건 이름 앞에 붙인다. '흑맥주'처럼 이미 물건 이름으로 끝나는 말에는 붙이지 않는다. */
export const wordedName = (word, name) => (!word || word.endsWith(name) ? word || name : `${word} ${name}`);
/** 이름이 얼마나 떨어졌는지 짧게. '넷 중 셋' 또는 '넷 모두' */
export const fellOf = (total, left) => (left ? outOf(total, total - left) : `${countWord(total)} 모두`);
/** 한마디에 몇이 떨어졌는지. */
export function verdict({ total, left, word }) {
  const said = `‘${esc(word)}’ 한마디에`;
  const all = countWord(total);
  if (left === total) return `${said}도<br><b>${josa(all, '이', '가')} 모두 남았어요</b>`;
  if (!left) return `${said}<br><b>${josa(all, '이', '가')} 모두 떨어졌어요</b>`;
  const [whole, fell] = outOf(total, total - left).split(' 중 ');
  return `${said}<br>${whole} 중 <b>${josa(fell, '이', '가')} 떨어졌어요</b>`;
}
/** 줄자 통에 새긴 글. 한마디를 더하면 질문도 바뀐다. 누르면 GenRank.com의 그 질문이 열린다. */
export function caseInside(drop, word) {
  const hung = !word && drop.total > drop.names.length ? `(이름 ${drop.total}개 중 ${drop.names.length}개)` : '';
  return `<b>“${esc((word || drop).asked)}”</b><small>${drop.ai}의 답${hung}, ${weekTag(drop.week)}</small>`;
}
export function outView(drop, word) {
  const fell = drop.names.filter((_, i) => !word.kept.includes(i));
  const pile = fell.map(([, name]) => `<li>${esc(name)}</li>`).join('');
  return `<p class="verdict">${verdict({ ...word, total: drop.total })}</p>
<a class="fallen" href="#said"><ul class="pile" aria-label="떨어진 이름">${pile}</ul></a>`;
}

const STATE = { kept: '남음', fell: '떨어짐' };
/** 이름마다 AI가 한 말. 한 문장에 함께 댄 이름은 한 줄에 묶는다. stateOf는 그 순서의 이름이 남았는지 떨어졌는지. */
function saidRows(names, stateOf) {
  const rows = [];
  for (const [i, [, name, , told]] of names.entries()) {
    const badge = STATE[stateOf(i)] ? ` <small>${STATE[stateOf(i)]}</small>` : '';
    const who = `<span class="${stateOf(i)}"><b>${esc(name)}</b>${badge}</span>`;
    if (rows.length && rows.at(-1).told === told) rows.at(-1).who.push(who);
    else rows.push({ told, who: [who] });
  }
  const said = (told) => (told ? `“${esc(told)}”` : '까닭이 적힌 우리말 문장을 찾지 못했어요.');
  return `<ul class="said">${rows.map(({ told, who }) => `<li><p class="who">${who.join(' ')}</p><p>${said(told)}</p></li>`).join('')}</ul>`;
}
/** 한마디를 누르면 새로 댄 이름이 먼저 나오고, 앞 답의 이름에 했던 말이 뒤에 온다. */
export function saidView(drop, word) {
  const { names, total } = drop;
  const part = total > names.length ? ` ${total}개 중 ${names.length}개` : '';
  if (!word) return `<h3>${askLink(drop.slug, drop.asked)}에 댄 이름${part}</h3>${saidRows(names, () => 'hung')}`;
  return `<h3>${askLink(word.slug, word.asked)}에 새로 댄 이름</h3>${saidRows(word.fresh, () => 'new')}
<h3>${askLink(drop.slug, drop.asked)}에 댔던 이름${part}</h3>${saidRows(names, (i) => (word.kept.includes(i) ? 'kept' : 'fell'))}`;
}

const TICKS = [10, 20, 30, 40, 50, 60, 70, 80, 90];
const TICK_GAP = 9;
const SAID_SHORT = 60; // 되묻는 말이 이보다 길면 작은 글자로 적는다.
/** 줄자. 길이가 답 전체이고, 이름은 답에 나온 자리에, 되묻는 말은 그 말이 시작하는 자리에 건다. first는 처음부터 떨어뜨려 둘 한마디의 순서. */
export function tapeView(thing, week, first) {
  const { tape } = thing;
  const drop = dropOf(thing, week);
  const word = drop.words[first];
  // 되묻는 자리의 빨간 숫자는 처음 답의 것이다. 한마디를 누르면 그 숫자를 감추고, 숫자에 가려 있던 눈금(near)을 보인다.
  const ticks = TICKS.map(
    (n) => `<b${Math.abs(n - tape.at) > TICK_GAP ? '' : ' class="near"'} style="--at:${n}">${n}</b>`,
  );
  return `<a class="case" id="case" href="${questionUrl((word || drop).slug)}">${caseInside(drop, word)}</a>
<div class="view" id="view"><div class="roll" id="roll">
<div class="tape" aria-hidden="true">${ticks.join('')}<b class="here" style="--at:${tape.at}">${tape.at}</b></div>
<a class="hooks" id="hooks" href="#said" style="--at:${tape.at}"><ol class="names" id="names" aria-label="AI가 추천한 이름">${hungNames(drop, word).join('')}</ol><span class="sr">이름마다 AI가 한 말 보기</span></a>
<div class="end" style="--at:${tape.at}"><p class="ask${tape.said.length > SAID_SHORT ? ' long' : ''}"><small><span class="sr">“${esc(drop.asked)}”의 </span>답을 ${tape.at}% 쓰고서야 되물은 말</small>${markWords(tape.said, tape.words)}</p>
<div class="out" id="out" aria-live="polite">${word ? outView(drop, word) : ''}</div></div>
<button class="tip" id="tip" type="button" aria-label="줄자 끝을 위로 올려 치수표 펴기"><i></i></button>
</div></div>`;
}
/** 되묻는 말에 답하듯 누르는 한마디. 스크립트가 없으면 그 질문의 쪽으로 간다. */
export function wordsView(thing, root, first) {
  if (!thing.words.length) return '';
  const chips = thing.words.map(
    (w, i) =>
      `<li><a class="word" href="${wordUrl(root, w.slug)}"${i === first ? ' aria-current="true"' : ''}>${esc(w.word)}</a></li>`,
  );
  const instead = thing.tape.word ? `‘${esc(thing.tape.word)}’ 대신 ` : '';
  return `<div class="words" id="words"><p>${instead}내 사정 한마디를 눌러 보세요</p><button type="button" class="line" id="share">결과 보내기</button>
<ul>${chips.join('')}<li><button type="button" class="own" id="own">직접 적기</button></li></ul></div>`;
}
export const wordUrl = (root, slug) => `${root}q/${slug}/`;
/** 지난주에 댄 이름이 이번 주 답에 얼마나 없는지. 매주 바뀌므로 다시 와 볼 이유가 된다. */
function goneInWeek({ again }) {
  const gone = again ? again.total - again.left : 0;
  if (!gone) return '이름은 새 측정이 나올 때마다 바뀔 수 있어요.';
  const those = again.left
    ? josa(outOf(again.total, gone), '은', '는')
    : `${josa(countWord(again.total), '이', '가')} 모두`;
  return `AI가 지난주에 댄 이름 ${those} 이번 주 답에 없어요.`;
}
/** 첫 화면의 마지막 줄. 누르면 치수표의 '사러 가는 날'로 간다. 휴대폰에서는 한마디를 누르면 이 자리에 '적고 물어보기' 버튼이 온다. */
export const weeklyView = (thing) =>
  thing.words.length
    ? `<a class="weekly" id="weekly" href="#buy">${goneInWeek(thing)} <b>사러 가기 전날 알림 받기</b></a>`
    : '';

const CHIPS = 6;
const PLACEHOLDER = { budget: '예: 30만 원' };
/** 치수표의 첫 칸. 줄자에서 이름을 떨어뜨린 한마디가 여기에 적히고, 보낼 글의 첫 줄이 된다. */
const wordRow = ({ name, words }) =>
  words.length
    ? `<fieldset class="row" data-k="word" data-label="어떤 ${esc(name)}"><legend>어떤 ${esc(name)}</legend>
<p class="val" aria-live="polite"></p><div class="ch">${words
        .slice(0, CHIPS)
        .map((w) => chip(w.word))
        .join(
          '',
        )}<input type="text" name="word" maxlength="40" placeholder="직접 적기" aria-label="어떤 ${esc(name)}인지 직접 적기" autocomplete="off"></div></fieldset>`
    : '';
const chip = (text) => `<button type="button" data-v="${esc(text)}">${esc(text)}</button>`;
function inputsFor({ k, label, options }) {
  const kind = kindById(k);
  if (kind.input === 'birth') {
    return `<label class="birth"><span>태어난 달</span><input type="month" name="${k}" min="2008-01"></label>${chip('아직 태어나기 전')}`;
  }
  const chips = [...new Set([...(kind.always || []), ...options])].slice(0, CHIPS);
  const hint = PLACEHOLDER[k] || '직접 적기';
  return `${chips.map(chip).join('')}<input type="text" name="${k}" maxlength="40" placeholder="${hint}" aria-label="${esc(label)} 직접 적기" autocomplete="off">`;
}
const rowView = (
  field,
  thing,
) => `<fieldset class="row" data-k="${field.k}" data-label="${esc(field.label)}"><legend>${esc(field.label)}</legend>
<a class="cnt" href="${questionUrl(field.quote?.slug || thing.questions[0].slug)}">${thing.asked}편 중 ${field.n}편</a>
<p class="val" aria-live="polite"></p><div class="ch">${inputsFor(field)}</div></fieldset>`;
/** 사러 가는 날. 이름은 매주 바뀌므로 전날 저녁에 다시 열어 보게 한다. 이 물건의 지난주 이름이 그 이유가 된다. */
function buyView(thing) {
  return `<div class="buy" id="buy"><h3>사러 가는 날</h3><p>${goneInWeek(thing)} 사러 가기 전날 저녁 8시에 울리는 알림을 만들어 드려요. 받은 파일을 열면 내 달력에 들어가요.</p>
<div class="ch"><input type="date" id="buy-day" aria-label="사러 가는 날"><button type="button" id="buy-go">달력 알림 받기</button></div></div>`;
}
/** 치수표. 칸과 보기와 횟수는 모두 AI가 되물은 말에서 센 것이다. */
export function tagView(thing, week) {
  const rows = rowsOf(thing);
  const rare = thing.fields
    .filter((f) => !rows.includes(f))
    .slice(0, ROWS_SHOWN)
    .map((f) => esc(f.label));
  return `<section class="tag" id="tag" aria-label="${esc(thing.name)} 치수표"><h2>${esc(thing.name)} 치수표</h2>
${thing.words.length ? '<p class="after">AI가 끝에 묻는 것만 모았어요. 먼저 적고 물어보세요.</p>\n' : ''}<p class="by">${askersOf(thing)}이 되물었어요. 많이 물은 것부터예요. ${weekTag(week)}</p>
${wordRow(thing)}${rows.map((f) => rowView(f, thing)).join('\n')}
<button type="button" class="btn ask-around" id="ask-around">모르는 칸은 아는 사람에게 물어보기</button>
${buyView(thing)}
<p class="rest">${rare.length ? `드물게 묻는 것: ${rare.join(', ')}<br>` : ''}적은 것은 이 기기에만 남아요. 아이 나이나 집 크기처럼 그대로인 것은 다음 물건에도 적혀 있어요.</p>
<button type="button" class="line" id="again">AI가 한 답의 줄자 다시 보기</button></section>`;
}

/** 센 답이 어느 질문에서 나왔는지. 펼치면 질문마다 GenRank.com의 그 쪽이 열린다. */
export const askedList = (title, questions) => `<details class="asked"><summary>${title}</summary>
<ul>${questions.map((q) => `<li>${askLink(q.slug, q.text)}</li>`).join('')}</ul></details>`;

/** AI가 물은 말 그대로. 줄마다 그 답이 있는 GenRank.com 질문이 열린다. */
export function quotesView(thing, week) {
  const quotes = rowsOf(thing)
    .filter((f) => f.quote)
    .map(
      ({ label, quote }) => `<li><h3>${esc(label)}</h3>
<blockquote>${esc(quote.text)}</blockquote>
<p>${aiName(quote.ai)}, ${weekTag(week)}. ${askLink(quote.slug, textOf(thing, quote.slug))}의 답</p></li>`,
    );
  return `<section class="part" id="quotes"><h2>AI는 이렇게 물었어요</h2><ul class="quotes">${quotes.join('')}</ul>
${askedList(`답 ${thing.answers}편은 이 질문 ${thing.questions.length}개에서 나왔어요`, thing.questions)}</section>`;
}

/** 받은 답 재기. 재는 일은 브라우저 안에서 끝난다. */
export const measureForm = (
  heading = 'h2',
  title = '이미 받은 답도 재 보세요',
) => `<section class="part" id="measure"><${heading}>${title}</${heading}>
<p>AI에게 받은 답을 붙여 넣으면 어디서 무엇을 물었는지 찾고, 적어 둔 치수로 답장을 써 드려요. 글은 이 기기 밖으로 나가지 않아요.</p>
<textarea id="answer" rows="5" aria-label="AI에게 받은 답" placeholder="받은 답 전체를 여기에 붙여 넣으세요"></textarea>
<button type="button" class="btn dark" id="measure-go">이 답 재기</button><div id="measure-out" aria-live="polite"></div></section>`;

const SAID_SHOWN = 140;
/** 받은 답을 잰 결과. known은 적어 둔 치수. */
export function measuredView({ hit, fields }, known) {
  if (!hit) return `<p class="note"><b>${EMPTY.noAsk}</b> ${EMPTY.noAskNext}</p>`;
  const rows = fields.map(({ k, label }) => {
    const mine = known[k]
      ? `<span class="hand">${esc(known[k])}</span>`
      : `<input type="text" data-reply="${k}" maxlength="40" placeholder="직접 적기" aria-label="${esc(label)} 직접 적기">`;
    return `<li><b>${esc(label)}</b> ${mine}</li>`;
  });
  const reply = rows.length
    ? `<ul class="reply">${rows.join('')}</ul><button type="button" class="btn dark" id="reply-copy">답장 복사하기</button>`
    : `<p>${EMPTY.noField}</p>`;
  return `<div class="flat" role="img" aria-label="답을 ${hit.at}% 읽은 자리"><i style="left:${hit.at}%"></i><b style="left:${hit.at}%">${hit.at}</b></div>
<p class="note"><b>답을 ${hit.at}% 읽은 자리에서 물었어요.</b> “${esc(hit.said.slice(0, SAID_SHOWN))}”</p>${reply}`;
}
