// 치수표와 줄자, 잰 결과의 HTML. 짓는 때(scripts/build.mjs)와 브라우저(src/app.js)가 같은 함수를 쓴다.
import { aiName } from './ais.js';
import { kindById } from './kinds.js';

export const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const questionUrl = (slug) => `https://www.genrank.com/ko-kr/q/${slug}`;
/** 수나 인용이 어느 질문의 답에서 나왔는지. 누르면 GenRank.com의 그 질문이 열린다. */
export const askLink = (slug, text) => `<a href="${questionUrl(slug)}">“${esc(text)}”</a>`;
export const labelOf = (id) => kindById(id).label;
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
const TICKS = [10, 20, 30, 40, 50, 60, 70, 80, 90];
const TICK_GAP = 5;
/** 줄자. 추천한 이름은 답에 처음 나온 자리에, 되묻는 말은 그 말이 시작하는 자리에 건다. */
export function tapeView({ tape }) {
  const ticks = TICKS.filter((n) => Math.abs(n - tape.at) > TICK_GAP).map((n) => `<b style="--at:${n}">${n}</b>`);
  const names = tape.names.map(([at, name]) => `<li style="--at:${at}"><span>${esc(name)}</span></li>`);
  return `<div class="case" aria-hidden="true"></div>
<div class="view" id="view"><div class="roll" id="roll">
<div class="tape" aria-hidden="true">${ticks.join('')}<b class="here" style="--at:${tape.at}">${tape.at}</b></div>
<ol class="names" aria-label="추천한 이름이 나온 자리">${names.join('')}</ol>
<p class="ask" style="--at:${tape.at}"><small>답을 ${tape.at}% 읽어야 나오는 말</small>${markWords(tape.said, tape.words)}
<span class="hint" aria-hidden="true">줄자 끝을 잡고 위로 올려 보세요</span></p>
<button class="tip" id="tip" type="button" aria-label="줄자 끝을 위로 올려 치수표 펴기"><i></i></button>
</div></div>`;
}

const CHIPS = 6;
const PLACEHOLDER = { budget: '예: 30만 원' };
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
<a class="cnt" href="${questionUrl(field.quote?.slug || thing.questions[0].slug)}">${thing.asked}번 중 ${field.n}번</a>
<p class="val" aria-live="polite"></p><div class="ch">${inputsFor(field)}</div></fieldset>`;
/** 치수표. 칸과 보기와 횟수는 모두 AI가 되물은 말에서 센 것이다. */
export function tagView(thing, week) {
  const rows = rowsOf(thing);
  const rare = thing.fields
    .filter((f) => !rows.includes(f))
    .slice(0, ROWS_SHOWN)
    .map((f) => `${esc(f.label)} ${f.n}번`);
  return `<section class="tag" id="tag" aria-label="${esc(thing.name)} 치수표"><h2>${esc(thing.name)} 치수표</h2>
<p class="by">AI ${Object.keys(thing.ais).length}곳이 ${josa(thing.name, '을', '를')} 추천하고 ${thing.asked}번 되물었어요. 많이 물은 것부터예요. ${weekTag(week)}</p>
${rows.map((f) => rowView(f, thing)).join('\n')}
<button type="button" class="btn ask-around" id="ask-around">모르는 칸은 아는 사람에게 물어보기</button>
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
  if (!hit)
    return '<p class="note"><b>되묻는 말이 없어요.</b> AI가 내 조건을 모르는 채로 골랐어요. 치수표를 적어 다시 물어보세요.</p>';
  const rows = fields.map(({ k, label }) => {
    const mine = known[k]
      ? `<span class="hand">${esc(known[k])}</span>`
      : `<input type="text" data-reply="${k}" maxlength="40" placeholder="직접 적기" aria-label="${esc(label)} 직접 적기">`;
    return `<li><b>${esc(label)}</b> ${mine}</li>`;
  });
  const reply = rows.length
    ? `<ul class="reply">${rows.join('')}</ul><button type="button" class="btn dark" id="reply-copy">답장 복사하기</button>`
    : '<p>무엇을 묻는지는 알아내지 못했어요. 물은 문장을 직접 읽어 보세요.</p>';
  return `<div class="flat" role="img" aria-label="답을 ${hit.at}% 읽은 자리"><i style="left:${hit.at}%"></i><b style="left:${hit.at}%">${hit.at}</b></div>
<p class="note"><b>답을 ${hit.at}% 읽은 자리에서 물었어요.</b> “${esc(hit.said.slice(0, SAID_SHOWN))}”</p>${reply}`;
}
