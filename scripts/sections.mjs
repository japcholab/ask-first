// 짓는 때만 쓰는 조각: 견준 결과와 물건 목록. 브라우저로는 완성된 HTML만 보낸다.
import { askedList, askLink, esc, labelOf, num, questionUrl, weekLabel, weekTag } from '../src/view.js';

const THINNEST = 0.8; // 0에 가까운 막대도 눈에 보이게 하는 폭(%)
function strip(label, { asked, answers }) {
  const width = Math.max(THINNEST, (asked / Math.max(1, answers)) * 100).toFixed(1);
  return `<li><b>${label}</b><em>${answers}편 중 ${asked}편</em><span class="strip"><i style="width:${width}%"></i></span></li>`;
}
/** 미리 적으면 덜 되묻는다는 근거. 같은 물건을 물은 질문끼리만 견준다. */
export function toldView({ budget, child }, week) {
  const quiet = budget.told.answers - budget.told.asked;
  const written = [...budget.examples, ...child.examples];
  return `<section class="part" id="told"><h2>예산을 적은 질문에는 ${budget.told.answers}편 중 ${quiet}편이 예산을 다시 묻지 않았어요</h2>
<p>되물은 답끼리, 같은 물건을 물은 질문끼리 견줬어요. ${weekTag(week)}</p>
<h3>되물으면서 예산을 물은 답</h3><ul class="strips">${strip('예산을 적은 질문', budget.told)}${strip('안 적은 질문', budget.untold)}</ul>
<h3>되물으면서 아이 나이를 물은 답</h3><ul class="strips">${strip('나이를 적은 질문', child.told)}${strip('안 적은 질문', child.untold)}</ul>
${askedList(`예산이나 아이 나이를 적은 질문 ${written.length}개`, written)}
<p class="src">출처: ${askLink(written[0].slug, written[0].text)} 등 GenRank.com의 질문</p></section>`;
}

/** 먼저 묻는 답은 드물고 거의 다 끝에 가서 묻는다는 근거. 글 하나를 줄자 하나로 놓고 앞과 끝에 표시한다. */
export function lateView({ answers, first, late, namesBefore }, before, week) {
  const change = before
    ? `${weekLabel(before.week)}에는 ${num(before.answers)}편 중 ${before.first.n}편이었어요. `
    : '';
  return `<section class="part" id="late"><h2>추천하기 전에 먼저 물은 답은 ${num(answers)}편 중 ${first.n}편이에요</h2>
<p>${num(late)}편은 글을 80% 넘게 쓴 뒤에 물었어요. 되물은 답은 그 앞에 이름을 평균 ${namesBefore}개 댔어요. ${weekTag(week)}</p>
<div class="whole" role="img" aria-label="글 하나를 100으로 볼 때 앞 25 안에서 물은 답 ${first.n}편, 80을 넘긴 뒤 물은 답 ${num(late)}편"><b style="--from:0;--to:25">${first.n}편</b><b style="--from:80;--to:100">${num(late)}편</b><i style="--at:25">25</i><i style="--at:80">80</i></div>
<p>${change}AI가 먼저 묻게 되면 이 치수표는 필요 없어져요. 그날이 오는지 매주 다시 세고 있어요.</p>
${askedList(`먼저 물은 답이 있는 질문 ${first.questions.length}개`, first.questions)}
<p class="src">출처: ${askLink(first.questions[0].slug, first.questions[0].text)} 등 GenRank.com의 질문</p></section>`;
}

const COUNT = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱'];
/** 네이버 AI탭이 되묻기 시작한 때. */
export function naverView({ weeks, same: [before, after], questions }) {
  const bars = weeks.map(
    ({ week, asked, questions }) =>
      `<li><b>${asked}</b><span style="height:${Math.round((asked / questions) * 100)}%"></span><small>${week.slice(5).replace('-', '.')}</small></li>`,
  );
  return `<section class="part" id="naver"><h2>네이버 AI탭은 두 달 사이에 되묻기 시작했어요</h2>
<p>같은 질문 ${before.questions}개의 답을 견줬어요. ${weekLabel(before.week)}에는 ${before.asked}편이, ${weekLabel(after.week)}에는 ${after.asked}편이 내 조건을 물었어요. 전에는 묻는 대신 “후기를 찾아드릴까요?” 하고 제안했어요.</p>
<ol class="weeks">${bars.join('')}</ol>
<p class="src">${COUNT[weeks.length]} 주에 모두 답이 있는 질문 ${weeks[0].questions}개에서 되물은 답의 수예요. 출처: ${askLink(questions[0].slug, questions[0].text)} 등 GenRank.com의 질문</p>
${askedList(`그래프로 센 질문 ${questions.length}개`, questions)}</section>`;
}

/** 이번 주에 새로 묻기 시작한 것. 지난주에는 한 번도 안 묻던 것만 적는다. */
export function freshView(fresh, week, lastWeek, urlOf) {
  if (!lastWeek) return '';
  const wrap = (body) => `<section class="part" id="fresh"><h2>이번 주에 새로 묻는 것</h2>${body}</section>`;
  if (!fresh.length)
    return wrap(`<p>${weekLabel(lastWeek)}에 안 묻다가 새로 물은 것은 없어요. 새 측정이 끝나면 여기에 적을게요.</p>`);
  const items = fresh.map(
    (f) =>
      `<li><a href="${urlOf(f.name)}"><b>${esc(f.name)}</b> ${esc(f.label)}</a><a class="up" href="${questionUrl(f.slug)}">0번에서 ${f.n}번</a></li>`,
  );
  return wrap(
    `<p>${weekLabel(lastWeek)}에는 한 번도 안 묻다가 ${weekLabel(week)}에 여러 번 물었어요. 걸어 둔 치수표에도 빈칸이 하나 생겨요.</p><ul class="fresh">${items.join('')}</ul><p class="src">횟수를 누르면 GenRank.com에서 그 답을 읽을 수 있어요.</p>`,
  );
}

const kindsIn = (things) => [...new Set(things.map((t) => t.kind))];
const link = (thing, urlOf, current) =>
  `<li><a href="${urlOf(thing.name)}"${thing.name === current ? ' aria-current="page"' : ''}>${esc(thing.name)}</a></li>`;
export const shelfList = (things, urlOf, current = null) =>
  `<ul class="shelf">${things.map((t) => link(t, urlOf, current)).join('')}</ul>`;
/** 물건 고르기. 갈래마다 묶는다. */
export const shelfView = (things, urlOf, current) =>
  kindsIn(things)
    .map(
      (kind) =>
        `<section class="group"><h3>${esc(kind)}</h3>${shelfList(
          things.filter((t) => t.kind === kind),
          urlOf,
          current,
        )}</section>`,
    )
    .join('');

/** 갈래마다 AI가 가장 많이 묻는 것. 펼치면 그 갈래의 치수표가 나온다. */
export function kindsView(things, urlOf) {
  return kindsIn(things)
    .map((kind) => {
      const mine = things.filter((t) => t.kind === kind);
      const sum = new Map();
      for (const { fields } of mine) for (const f of fields) sum.set(f.k, (sum.get(f.k) || 0) + f.n);
      const [[first, n], [second]] = [...sum].sort((a, b) => b[1] - a[1]);
      const asked = mine.reduce((total, t) => total + t.asked, 0);
      return `<details class="kind"><summary><b>${esc(kind)}</b><span>${labelOf(first)}<small>${labelOf(second)}</small></span><em>${asked}번 중 ${n}번</em></summary>
${shelfList(mine, urlOf)}</details>`;
    })
    .join('');
}
