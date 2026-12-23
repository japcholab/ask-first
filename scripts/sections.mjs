// 짓는 때만 쓰는 조각: 견준 결과와 물건 목록. 브라우저로는 완성된 HTML만 보낸다.
import { aiName } from '../src/ais.js';
import {
  askedList,
  askLink,
  countWord,
  dropOf,
  esc,
  fellOf,
  josa,
  labelOf,
  num,
  outOf,
  questionUrl,
  saidView,
  textOf,
  weekLabel,
  weekTag,
  wordUrl,
} from '../src/view.js';

const CATEGORY_URL = 'https://www.genrank.com/ko-kr/c/products';

/** 이름 100개 가운데 남은 수. */
export const per100 = ({ left, names }) => Math.round((left / names) * 100);
/** 이름마다 AI가 한 말. 한마디를 누르면 목록도 그 한마디의 답으로 바뀐다(src/drop.js). first는 처음부터 떨어뜨려 둔 한마디의 순서. */
export function saidSection(thing, week, first) {
  const drop = dropOf(thing, week);
  return `<section class="part" id="said"><h2>이름마다 ${josa(drop.ai, '이', '가')} 한 말</h2>
<p>답에서 이름마다 한두 문장씩 옮겼어요. 값과 사실은 틀릴 수 있으니 사기 전에 파는 곳에서 확인하세요. 질문을 누르면 GenRank.com에서 답 전체를 읽을 수 있어요. ${weekTag(week)}</p>
<div id="said-list">${saidView(drop, drop.words[first])}</div>
<p class="src"><a href="#top">줄자로 돌아가기</a></p></section>`;
}

/** 한마디를 더하면 이름이 얼마나 남는지. 견줄 기준으로 일주일 뒤에 그대로 물은 것과 말만 바꿔 물은 것을 함께 적는다. sample은 보기로 드는 물건. */
export function leftView({ left, again }, sample, week, root) {
  const asked = (slug) => ({ slug, text: textOf(sample, slug) });
  const plain = asked(sample.tape.slug);
  const bar = (label, count, example) =>
    `<li><b>${label}</b><em>${per100(count)}개 남음</em><span class="strip"><i style="width:${per100(count)}%"></i></span>
<small>예: ${example.map(({ slug, text }) => askLink(slug, text)).join(' → ')}</small></li>`;
  return `<section class="part" id="left"><h2>한마디를 더하면 이름 100개 중 ${100 - per100(left.word)}개가 떨어져요</h2>
<p>내 사정을 적지 않은 질문의 답에서 이름을 꺼내, 다른 답에도 있는지 찾아봤어요. 같은 물건을 물은 질문끼리, 같은 AI의 답끼리만 견줬어요. ${weekTag(week)}</p>
<ul class="strips">${bar('같은 질문을 일주일 뒤에 그대로', again, [plain])}
${bar('‘가성비 좋은’을 ‘가장 좋은’처럼 말만 바꿔서', left.plain, left.reworded)}
${bar('내 사정 한마디를 더해서', left.word, [plain, asked(sample.words[0].slug)])}</ul>
<p>답을 다 읽고 나서 사정을 말하면, 방금 읽은 이름은 대부분 새 답에 없어요. 그래서 사정부터 적고 물어봐요.</p>
<p class="src">이름 ${num(left.word.names)}개를 견줬어요. 출처: <a href="${CATEGORY_URL}">GenRank.com 제품 질문</a>. <a href="${root}how/">잰 법과 한계</a></p></section>`;
}

/** 떨어진 이름을 센 법과 한계. 한마디 탓만은 아니라는 것과 싣지 않은 것까지 적는다. */
export function dropsHow({ left, again, shown, before, lastWeek }, week) {
  const { word, plain, questions, things } = left;
  const hung = shown.flatMap(({ tape, words }) => [...tape.names, ...words.flatMap((w) => w.fresh)]);
  const told = { names: hung.length, none: hung.filter(([, , , said]) => !said).length };
  return `<section class="part" id="drops"><h2>떨어진 이름은 이렇게 셌어요</h2>
<p>같은 물건을 물은 질문끼리 짝을 지었어요. “가성비 좋은 유모차는?”처럼 내 사정을 적지 않은 질문의 답에서 이름을 꺼내, “쌍둥이 유모차 추천해 줘”처럼 한마디를 더한 질문의 답에도 있는지 찾아요. 같은 AI가 같은 주에 한 답끼리만 견줘요. 물건 ${things}가지, 한마디를 더한 질문 ${questions}개, 이름 ${num(word.names)}개예요. ${weekTag(week)}</p>
<p>줄자에 건 답이 “대용량 에어프라이어 추천해 줘”처럼 이미 조건이 있는 질문의 답이면, 그 조건 대신 다른 한마디로 물은 답과 견줘요. 이런 답은 위의 수에 넣지 않았어요.</p>
${before?.left ? `<h3>한 주만 그런 것은 아니에요</h3><p>${weekLabel(lastWeek)}의 답을 같은 방법으로 세어도 이름 ${num(before.left.word.names)}개 중 ${num(before.left.word.left)}개, 100개 중 ${per100(before.left.word)}개만 남았어요.</p>` : ''}
<h3>남았다고 넉넉하게 셌어요</h3><p>한글과 영문으로 다르게 적은 이름, 모델 번호만 다른 이름, 목록에는 없고 글에만 나온 이름도 남은 것으로 쳤어요. 그래서 실제로는 더 떨어질 수 있어요.</p>
<h3>한마디 때문에만 떨어지는 것은 아니에요</h3><p>같은 질문을 일주일 뒤에 그대로 해도 100개 중 ${per100(again)}개만 남아요. ‘가성비 좋은’을 ‘가장 좋은’처럼 말만 바꿔도 ${per100(plain)}개만 남고, 내 사정 한마디를 더하면 ${per100(word)}개예요. 떨어진 물건이 나쁘다는 뜻도, 적고 물으면 추천이 꼭 더 맞는다는 뜻도 아니에요. 방금 받은 이름을 그대로 믿기 전에 사정부터 적어 보라는 뜻이에요.</p>
<h3>이름마다 한 말은 이렇게 골랐어요</h3><p>그 이름이 든 문장 가운데 다른 이름이 섞이지 않은 것을 먼저 골라요. 이름만 적힌 제목이면 바로 아래 설명을 옮기고, 100자를 넘으면 줄여요. 줄자에 거는 이름 ${num(told.names)}개 가운데 ${told.none}개는 까닭이 적힌 우리말 문장을 찾지 못해 비워 뒀어요.</p>
<h3>싣지 않은 것</h3><p>이름은 물건마다 AI 한 곳이 댄 것만 실었어요. 순위와 점수, 답의 전체 글은 싣지 않았어요. 누르면 GenRank.com의 그 질문에서 전체를 읽을 수 있어요.</p></section>`;
}

const POPULAR = [
  '선크림',
  '청소기',
  '러닝화',
  '강아지 사료',
  '커피머신',
  '스마트폰',
  '매트리스',
  'TV',
  '와인',
  '캐리어',
  '공기청정기',
  '이어폰',
];
/** 이름이 가장 많이 떨어지는 한마디. 같으면 짧은 말을 고른다. */
const sharpest = ({ words }) => [...words].sort((a, b) => a.left - b.left || a.word.length - b.word.length)[0];
/** 많이 찾는 물건마다 이름이 가장 많이 떨어지는 한마디 하나씩. */
export function tryView(things, week, root) {
  const cards = POPULAR.map((name) => things.find((t) => t.name === name && t.words.length && !t.tape.word))
    .filter(Boolean)
    .map((thing) => {
      const { slug, word, left } = sharpest(thing);
      return `<li><a class="card" href="${wordUrl(root, slug)}"><b>${esc(thing.name)}</b><span class="hand">${esc(word)}</span><small>${fellOf(thing.tape.total, left)} 떨어짐</small></a><a class="up" href="${questionUrl(slug)}">그 질문 읽기</a></li>`;
    });
  return `<section class="part" id="try"><h2>다른 이름도 떨어뜨려 보세요</h2>
<p>물건마다 이름이 가장 많이 떨어지는 한마디예요. 물건 ${things.length}가지에 한마디 ${num(things.reduce((n, t) => n + t.words.length, 0))}개가 있고, 한마디마다 쪽이 따로 있어 그대로 보낼 수 있어요.</p>
<ul class="tries">${cards.join('')}</ul><button type="button" class="btn dark" id="pick-more">물건 ${things.length}가지 모두 보기</button>
<p class="src">출처: <a href="${CATEGORY_URL}">GenRank.com 제품 질문</a>, ${weekTag(week)}</p></section>`;
}

/** 이 물건의 한마디마다 남은 이름. */
export function wordsTable(thing, week, root) {
  if (!thing.words.length) return '';
  const { tape } = thing;
  const rows = thing.words.map(
    (w) =>
      `<li><a href="${wordUrl(root, w.slug)}"><b class="hand">${esc(w.word)}</b> ${fellOf(tape.total, w.left)} 떨어짐</a><a class="up" href="${questionUrl(w.slug)}">그 질문 읽기</a></li>`,
  );
  return `<section class="part" id="each"><h2>${esc(thing.name)}, 한마디마다 남는 이름이 달라요</h2>
<p>${askLink(tape.slug, textOf(thing, tape.slug))}에 ${josa(aiName(tape.ai), '이', '가')} 댄 이름 ${josa(countWord(tape.total), '을', '를')} 한마디를 ${tape.word ? '바꾼' : '더한'} 질문의 답에서 찾아봤어요. ${weekTag(week)}</p>
<ul class="fresh">${rows.join('')}</ul></section>`;
}

/** 지난주에 댄 이름이 이번 주에도 있는지. 다시 물어볼 이유가 된다. */
export function againView(thing, week) {
  if (!thing.again) return '';
  const { total, left } = thing.again;
  const { slug, ai } = thing.tape;
  const now = left
    ? `${josa(outOf(total, total - left), '이', '가')} 떨어졌어요`
    : `${josa(countWord(total), '이', '가')} 모두 떨어졌어요`;
  const title =
    left === total
      ? `지난주 이름 ${josa(countWord(total), '이', '가')} 그대로 남아 있어요`
      : `일주일 사이에<br>이름 ${now}`;
  return `<section class="part" id="again-week"><h2>${title}</h2>
<p>${weekLabel(thing.again.week)}에 ${josa(aiName(ai), '이', '가')} ${askLink(slug, textOf(thing, slug))}에 댄 이름을 ${weekLabel(week)} 답에서 찾아봤어요. ${left === total ? '새 측정이 나오면 다시 견줘서 여기에 적을게요.' : '전에 받아 둔 추천이라면 사기 전에 한 번 더 물어보세요.'}</p></section>`;
}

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
export function lateView({ answers, asked, first, late, namesBefore }, before, week) {
  const change = before
    ? `${weekLabel(before.week)}에는 ${num(before.answers)}편 중 ${before.first.n}편이었어요. `
    : '';
  return `<section class="part" id="late"><h2>추천하기 전에 먼저 물은 답은 ${num(answers)}편 중 ${first.n}편이에요</h2>
<p>되물은 답 ${num(asked)}편 가운데 ${num(late)}편은 글을 80% 넘게 쓴 뒤에 물었어요. 그 앞에 댄 이름은 평균 ${namesBefore}개예요. ${weekTag(week)}</p>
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

const GONE_SHOWN = 6;
const GONE_LEAST = 4; // 이름이 이보다 적던 답은 하나만 빠져도 많이 빠진 것처럼 보여 뺀다.
/** 지난주와 달라진 것: 이름이 가장 많이 떨어진 물건과, AI가 새로 묻기 시작한 것. 매주 바뀐다. */
export function changedView(things, fresh, week, lastWeek, urlOf) {
  if (!lastWeek) return '';
  const gone = things
    .filter((t) => t.again && t.again.total >= GONE_LEAST)
    .sort((a, b) => a.again.left / a.again.total - b.again.left / b.again.total || b.again.total - a.again.total)
    .slice(0, GONE_SHOWN)
    .map(
      (t) =>
        `<li><a href="${urlOf(t.name)}"><b>${esc(t.name)}</b> ${fellOf(t.again.total, t.again.left)} 떨어짐</a><a class="up" href="${questionUrl(t.tape.slug)}">그 질문 읽기</a></li>`,
    );
  const asks = fresh.map(
    (f) =>
      `<li><a href="${urlOf(f.name)}"><b>${esc(f.name)}</b> ${esc(f.label)}</a><a class="up" href="${questionUrl(f.slug)}">${f.n}번 물음</a></li>`,
  );
  const newAsks = asks.length
    ? `<h3>지난주에 없다가 이번 주에 AI가 새로 물은 것</h3><ul class="fresh">${asks.join('')}</ul>`
    : '<p>이번 주에 AI가 새로 물은 것은 없어요. 새 측정이 끝나면 여기에 적을게요.</p>';
  return `<section class="part" id="fresh"><h2>똑같이 물어도 이름은 매주 떨어져요</h2>
<p>${weekLabel(lastWeek)}에 댄 이름이 ${weekLabel(week)}의 답에도 있는지 같은 질문으로 견줬어요. 치수표를 걸어 두면 그 물건에서 떨어진 이름만 알려 드려요.</p>
<h3>이번 주에 가장 많이 떨어진 물건</h3><ul class="fresh">${gone.join('')}</ul>${newAsks}</section>`;
}

/** 떨어진 이름을 파는 사람에게: AI가 손님에게 묻는 것이 상세페이지에 적혀 있는지 보러 가는 길. */
export function sellerNudge(thing, labels, root) {
  return `<section class="part"><h2>${esc(josa(thing.name, '을', '를'))} 파는 분이라면</h2>
<p>AI가 손님에게 묻는 ${josa(labels.map(esc).join(', '), '이', '가')} 상세페이지에 적혀 있는지 찾아 드려요. <a href="${root}seller/#${encodeURIComponent(thing.name)}">상세페이지에서 빠진 것 찾기</a></p></section>`;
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
