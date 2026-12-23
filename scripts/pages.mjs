// 쪽마다의 제목, 설명, 공유 그림, 본문. 숫자는 모두 data에 센 값에서 온다.
import { AIS, aiName } from '../src/ais.js';
import { EMPTY } from '../src/messages.js';
import {
  askersOf,
  countWord,
  dropOf,
  esc,
  fellOf,
  headline,
  josa,
  measureForm,
  num,
  outOf,
  quotesView,
  rowsOf,
  tagView,
  tapeView,
  textOf,
  weekLabel,
  weeklyView,
  weekTag,
  wordedName,
  wordHeadline,
  wordsView,
} from '../src/view.js';
import {
  againView,
  changedView,
  dropsHow,
  kindsView,
  lateView,
  leftView,
  naverView,
  per100,
  saidSection,
  sellerNudge,
  shelfList,
  shelfView,
  toldView,
  tryView,
  wordsTable,
} from './sections.mjs';

export const NAME = '진작 물어보지';
const WHAT = 'AI 추천을 재는 줄자';
const REPO = 'https://github.com/japcholab/ask-first';
const CATEGORY_URL = 'https://www.genrank.com/ko-kr/c/products';
const FONTS =
  'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@400;500;600;700&family=Nanum+Pen+Script&display=swap';
const json = (value) => JSON.stringify(value).replaceAll('<', '\\u003c');

function head({ title, desc, url, image, root, ld, extra = '' }) {
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">${extra}
<meta property="og:type" content="website"><meta property="og:site_name" content="${NAME}"><meta property="og:locale" content="ko_KR">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}">
<meta property="og:image" content="${image}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#1f2c38">
<link rel="icon" href="${root}icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${FONTS}"><link rel="stylesheet" href="${root}style.css">
<script>document.documentElement.className='js'</script>
${ld ? `<script type="application/ld+json">${json(ld)}</script>` : ''}
</head>`;
}
const top = (root, pick = '물건 고르기') =>
  `<header class="top"><a href="${root}">${NAME}<small>${WHAT}</small></a><button type="button" id="pick">${pick}</button></header>`;
const shelf = (things, urlOf, current) => `<dialog id="shelf" aria-labelledby="shelf-title">
<div class="pick-head"><h2 id="shelf-title">무엇을 물어보려고 하나요?</h2><button type="button" class="line" id="shelf-close">닫기</button><input type="search" id="find" placeholder="이름으로 찾기" aria-label="물건 이름으로 찾기" autocomplete="off"></div>
<p class="note" id="find-none" hidden>${EMPTY.find}</p>${shelfView(things, urlOf, current)}</dialog>`;
/** 모직과 옷본의 경계. 가위로 오린 판지의 가장자리. */
const edge =
  '<svg class="edge" viewBox="0 0 390 64" preserveAspectRatio="none" aria-hidden="true"><path d="M-4 -2V30H0C70 6 132 2 196 20s122 26 194 4h4V-2z" fill="#1f2c38"/><path d="M-4 66V30H0C70 6 132 2 196 20s122 26 194 4h4v42z" fill="#e4d4ae"/><path d="M0 40C70 16 132 12 196 30s122 26 194 4" fill="none" stroke="#a8956b" stroke-width="1.5" stroke-dasharray="7 6" vector-effect="non-scaling-stroke"/></svg>';
const footer = (
  root,
  week,
) => `<footer><p>출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a>. AI 서비스 6곳에 매주 같은 질문을 하고 받은 답을 셌어요. ${weekTag(week)}</p>
<nav aria-label="다른 쪽"><a href="${root}measure/">받은 답 재기</a><a href="${root}seller/">파는 사람이라면</a><a href="${root}how/">잰 법</a><a href="${REPO}">코드 보기</a></nav></footer>`;
const scripts = (page, root) =>
  `<script type="application/json" id="page">${json(page)}</script><script type="module" src="${root}js/app.js"></script></body></html>`;

const ASKABLE = ['gpt', 'claude', 'gemini', 'tab'];
const aiOptions = AIS.filter((a) => ASKABLE.includes(a.id))
  .map((a) => `<option value="${a.id}">${a.id === 'tab' ? '네이버' : a.name}</option>`)
  .join('');
/** 작업대: 왼쪽에 줄자와 한마디, 오른쪽에 치수표. 휴대폰에서는 줄자를 올리면 치수표가 나온다. first는 처음부터 떨어뜨려 둘 한마디의 순서. */
function table({ h1, thing, week, root, first }) {
  const picked = first === undefined ? '' : `‘${esc(thing.words[first].word)}’까지 `;
  return `<div class="table"><div class="left"><p class="notice" id="news" hidden></p><h1 id="h">${h1}</h1>
${tapeView(thing, week, first)}<div class="stub" aria-hidden="true">${thing.tape.at}</div>
${wordsView(thing, root, first)}${weeklyView(thing)}<p id="source" role="status" hidden></p></div>
<div class="right"><p class="notice" id="notice" hidden></p>${tagView(thing, week)}
<div class="go"><p class="say" id="say">${esc(thing.name)} 추천해 줘. ${rowsOf(thing)
    .map((f) => esc(f.label))
    .join(', ')}</p>
<div class="send"><label><span class="sr">물어볼 AI</span><select id="ai">${aiOptions}</select></label><button type="button" class="btn" id="go">${picked}${picked ? '' : '먼저 '}적고 물어보기</button></div></div></div></div>`;
}

const twoLines = (lines) => lines.map(esc).join('<br>');
const bodyTag = (thing, word) => `<body${thing.words.length ? ` class="has-words${word ? ' dropped' : ''}"` : ''}>`;

export function homePage({ week, data, before, again, thing, things, urlOf, site, ogOf, lastWeek, fresh }) {
  const title = `${NAME}: AI가 추천한 이름, 내 사정 한마디면 떨어져요`;
  const sample = [thing, ...things].find((t) => t.words.length && !t.tape.word);
  const desc = `AI가 추천한 이름은 내 사정 한마디를 더하면 100개 중 ${100 - per100(data.left.word)}개가 새 답에 없어요. 일주일 뒤에 똑같이 물으면 ${100 - per100(again)}개예요. 줄자에 걸린 이름을 한마디로 떨어뜨려 보고, 사정부터 적어 다시 물어보세요. 물건 ${things.length}가지, ${weekLabel(week)} GenRank.com 측정.`;
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: NAME,
    url: `${site}/`,
    description: desc,
    applicationCategory: 'ShoppingApplication',
    operatingSystem: 'Any',
    inLanguage: 'ko',
    offers: { '@type': 'Offer', price: 0, priceCurrency: 'KRW' },
  };
  const page = {
    thing: thing.name,
    week,
    root: './',
    home: urlOf(thing.name),
    drop: dropOf(thing, week),
    again: thing.again,
    stays: true,
    things: Object.fromEntries(
      things.map((t) => [
        t.name,
        { url: urlOf(t.name), asks: rowsOf(t).map((f) => f.k), gone: t.again ? t.again.total - t.again.left : 0 },
      ]),
    ),
  };
  return `${head({ title, desc, url: `${site}/`, image: ogOf('index'), root: './', ld })}
${bodyTag(thing)}<div class="cloth">${top('./', '다른 물건 고르기')}<main>${table({ h1: twoLines(headline(thing.name, dropOf(thing, week))), thing, week, root: './' })}</main></div>${edge}
<div class="board">
<section class="part" id="rail" hidden><h2>걸어 둔 치수표</h2><p>누르면 적어 둔 채로 펴져요. 새 측정이 나오면 그 사이에 떨어진 이름을 여기에 적어 드려요.</p><ul class="rail"></ul></section>
<section class="part" id="keep" hidden><h2>내 치수</h2><p>물건이 바뀌어도 그대로인 것이에요. 다음 치수표에는 처음부터 적혀 있어요. 이 기기에만 있어요.</p><ul class="keep"></ul><button type="button" class="line" id="wipe">모두 지우기</button></section>
${saidSection(thing, week)}
${tryView(things, week, './')}
${changedView(things, fresh, week, lastWeek, urlOf)}
${leftView({ left: data.left, again }, sample, week, './')}
${lateView(data, before, week)}
${sellerNudge(
  thing,
  rowsOf(thing).map((f) => f.label),
  './',
)}
</div>
${footer('./', week)}${shelf(things, urlOf, thing.name)}${scripts(page, './')}`;
}

const SEARCH_LABELS = 3;
export function thingPage({ week, thing, things, urlOf, site, ogOf }) {
  const rows = rowsOf(thing);
  const lines = thing.words.length ? headline(thing.name, dropOf(thing, week)) : null;
  const labels = rows.map((f) => f.label);
  const url = `${site}/${thing.slug}/`;
  const counts = rows
    .slice(0, SEARCH_LABELS)
    .map((f) => `${f.label} ${f.n}편`)
    .join(', ');
  const title = lines
    ? `${lines.join(' ')} | ${NAME}`
    : `${thing.name} 추천받기 전에 적을 것: ${labels.slice(0, SEARCH_LABELS).join(', ')} | ${NAME}`;
  const dropping = lines
    ? `${aiName(thing.tape.ai)}의 추천 이름을 ${thing.words
        .slice(0, SEARCH_LABELS)
        .map((w) => `‘${w.word}’`)
        .join(', ')} 같은 한마디로 떨어뜨려 보세요. `
    : '';
  const desc = `${dropping}${askersOf(thing)}이 되물었어요. ${counts}. 먼저 적고 한 번에 물어보세요. ${weekLabel(week)} GenRank.com 측정.`;
  const answer = `${rows.map((f) => `${f.label}(${thing.asked}편 중 ${f.n}편)`).join(', ')}. AI가 추천을 마친 뒤 되물은 것을 많은 순서로 센 것입니다.`;
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    url,
    mainEntity: [
      {
        '@type': 'Question',
        name: `${thing.name} 추천을 AI에게 물을 때 무엇을 먼저 적어야 하나요?`,
        acceptedAnswer: { '@type': 'Answer', text: answer },
      },
    ],
  };
  const firstTwo =
    labels.length > 1 ? `${josa(labels[0], '과', '와')} ${josa(labels[1], '을', '를')}` : josa(labels[0], '을', '를');
  const kin = things.filter((t) => t.kind === thing.kind && t.name !== thing.name);
  const h1 = lines ? twoLines(lines) : `${esc(thing.name)}, AI는 끝에 가서<br>${esc(firstTwo)} 물어요`;
  const page = {
    thing: thing.name,
    week,
    root: '../',
    home: urlOf(thing.name),
    drop: dropOf(thing, week),
    again: thing.again,
  };
  return `${head({ title, desc, url, image: ogOf(thing.slug), root: '../', ld })}
${bodyTag(thing)}<div class="cloth">${top('../', '다른 물건 고르기')}<main>${table({ h1, thing, week, root: '../' })}</main></div>${edge}
<div class="board">
${saidSection(thing, week)}
${wordsTable(thing, week, '../')}
${againView(thing, week)}
${quotesView(thing, week)}
${measureForm()}
${sellerNudge(thing, labels, '../')}
<section class="part"><h2>${esc(thing.kind)} 물건의 다른 줄자</h2>${shelfList(kin, urlOf)}</section>
</div>
${footer('../', week)}${shelf(things, urlOf, thing.name)}${scripts(page, '../')}`;
}

const NAMES_TOLD = 2;
/** 한마디마다 따로 열리는 쪽. 그 한마디에 이름이 떨어진 채로 열린다. */
export function wordPage({ week, thing, word, things, urlOf, site, ogOf }) {
  const root = '../../';
  const { total, ai, slug } = thing.tape;
  const full = wordedName(word.word, thing.name);
  const stays = word.left
    ? `이름 ${outOf(total, word.left)}만 남아요`
    : `이름 ${josa(countWord(total), '이', '가')} 모두 떨어져요`;
  const fresh = word.fresh
    .slice(0, NAMES_TOLD)
    .map(([, name]) => name)
    .join(', ');
  const url = `${site}/q/${word.slug}/`;
  const before = thing.tape.word ? wordedName(thing.tape.word, thing.name) : `그냥 ${thing.name}`;
  const title = `${full} 추천: ${josa(before, '을', '를')} 물었을 때의 ${stays} | ${NAME}`;
  const answer = `“${textOf(thing, slug)}”에 ${josa(aiName(ai), '이', '가')} 댄 이름 ${countWord(total)} 가운데 “${textOf(thing, word.slug)}”의 답에도 있는 것은 ${word.left ? countWord(word.left) : '없어요'}${word.left ? '예요' : ''}. 새로 댄 이름은 ${fresh} 등이에요.`;
  const desc = `${answer} ${weekLabel(week)} GenRank.com 측정.`;
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    url,
    mainEntity: [
      {
        '@type': 'Question',
        name: `AI에게 ${josa(full, '을', '를')} 물으면 ${josa(before, '을', '를')} 물었을 때와 추천이 달라지나요?`,
        acceptedAnswer: { '@type': 'Answer', text: desc },
      },
    ],
  };
  const first = thing.words.indexOf(word);
  const page = {
    thing: thing.name,
    week,
    root,
    home: urlOf(thing.name),
    drop: dropOf(thing, week),
    again: thing.again,
    first,
    stays: true,
  };
  const h1 = twoLines(wordHeadline(thing.name, page.drop, word));
  return `${head({ title, desc, url, image: ogOf(`q/${word.slug}`, thing.slug), root, ld })}
${bodyTag(thing, word)}<div class="cloth">${top(root, '다른 물건 고르기')}<main>${table({ h1, thing, week, root, first })}</main></div>${edge}
<div class="board">
${saidSection(thing, week, first)}
${wordsTable(thing, week, root)}
<section class="part"><h2>${esc(thing.name)}에서 AI가 되묻는 것</h2><p>${rowsOf(thing)
    .map((f) => `${esc(f.label)} ${f.n}편`)
    .join(
      ', ',
    )}. ${askersOf(thing)}이 되물었어요. ${weekTag(week)}</p><p><a href="${urlOf(thing.name)}">${esc(thing.name)} 줄자와 치수표 전체 보기</a></p></section>
${sellerNudge(
  thing,
  rowsOf(thing).map((f) => f.label),
  root,
)}
</div>
${footer(root, week)}${shelf(things, urlOf, thing.name)}${scripts(page, root)}`;
}

const plain = ({
  path,
  title,
  desc,
  body,
  week,
  things,
  urlOf,
  site,
  ogOf,
}) => `${head({ title: `${title} | ${NAME}`, desc, url: `${site}/${path}/`, image: ogOf(path), root: '../' })}
<body><div class="cloth">${top('../')}</div>${edge}<main class="board">${body}</main>
${footer('../', week)}${shelf(things, urlOf)}${scripts({ week, root: '../' }, '../')}`;

export const measurePage = (o) =>
  plain({
    ...o,
    path: 'measure',
    title: 'AI에게 받은 답 재기',
    desc: '받은 답을 붙여 넣으면 AI가 어디에서 무엇을 되물었는지 찾고, 적어 둔 치수로 답장을 써 드려요. 글은 기기 밖으로 나가지 않아요.',
    body: measureForm('h1', '받은 답,<br>어디에서 되물었나요?') + toldView(o.told, o.week),
  });

export function sellerPage(o) {
  const fields = Object.fromEntries(
    o.things.map((t) => [t.name, rowsOf(t).map(({ k, label, quote }) => ({ k, label, quote }))]),
  );
  return plain({
    ...o,
    path: 'seller',
    title: '상세페이지에 AI가 손님에게 묻는 것이 적혀 있나요',
    desc: 'AI가 손님에게 되묻는 것이 상세페이지에 적혀 있는지 찾아요. 물건마다 AI가 실제로 물은 말을 기준으로 봐요.',
    body: `<section class="part" id="seller"><h1>AI가 손님에게 묻는 것,<br>상세페이지에 적혀 있나요?</h1>
<p>손님은 AI가 물은 것을 들고 상세페이지에 와요. 파는 물건을 고르고 글을 붙여 넣으면 빠진 것을 찾아요. 글은 이 기기 밖으로 나가지 않아요.</p>
<label class="choose">파는 물건 <select id="seller-thing">${o.things.map((t) => `<option>${esc(t.name)}</option>`).join('')}</select></label>
<textarea id="page-text" rows="7" aria-label="상세페이지의 글" placeholder="상세페이지의 글을 여기에 붙여 넣으세요"></textarea>
<button type="button" class="btn dark" id="seller-go">빠진 것 찾기</button><div id="seller-out" aria-live="polite"></div>
<p class="src">칸과 물은 말의 출처: <a href="${CATEGORY_URL}">GenRank.com 제품 질문</a>, ${weekTag(o.week)}</p>
<script type="application/json" id="seller-data">${json(fields)}</script></section>`,
  });
}

export function howPage(o) {
  const { week, data, naver, told, again } = o;
  const byAi = AIS.map((a) => ({
    name: a.name,
    asked: data.askedBy[a.id] || 0,
    total: data.answersBy[a.id] || 0,
  })).sort((a, b) => b.asked - a.asked);
  return plain({
    ...o,
    path: 'how',
    title: '잰 법',
    desc: `AI의 답 ${num(data.answers)}편 가운데 먼저 물은 답은 ${data.first.n}편이에요. 되묻는 말을 찾아 센 방법과 세지 않은 것. ${weekLabel(week)}.`,
    body: `<section class="part"><h1>답 ${num(data.answers)}편 가운데<br>먼저 물은 답은 ${data.first.n}편이에요</h1>
<p>GenRank.com이 ${weekLabel(week)}에 물건을 물은 질문 ${data.questions}개의 답을 받아 읽었어요. ${num(data.asked)}편이 내 조건을 되물었고, 그중 ${num(data.late)}편은 글을 80% 넘게 쓴 뒤였어요. 되묻는 말이 시작한 자리의 가운뎃값은 ${data.at}%이고, 그 앞에 이름을 평균 ${data.namesBefore}개 댔어요. 이름은 글자 그대로 찾은 것만 세었으니 실제로는 더 많아요.</p>
<table class="rows"><caption class="sr">AI마다 되물은 답</caption><tbody>${byAi.map((a) => `<tr><th scope="row">${a.name}</th><td>${a.total}편 중 ${a.asked}편</td></tr>`).join('')}</tbody></table>
<p class="src">출처: <a href="${CATEGORY_URL}">GenRank.com 제품 질문</a>, ${weekTag(week)}</p></section>
<section class="part"><h2>어떻게 셌나요</h2>
<p>답의 마지막 열 줄에서 “알려 주시면”, “말씀해 주세요”처럼 부탁하는 말과 내 조건을 묻는 물음표를 찾아요. 쉼표와 괄호로 나눠 예산, 아이 나이, 놓을 자리 같은 칸에 넣어요. 자리는 출처 주소를 뺀 글 전체를 100으로 놓고 잰 거예요.</p>
<p>먼저 물은 답은 글의 앞 4분의 1에서 따로 찾아요. “전기가 들어오나요? 없다면 등유 난로”처럼 고르는 법을 적은 목록은 세지 않아요.</p>
<h3>세지 않은 것</h3><p>“후기를 찾아드릴까요?” 같은 제안, “가볍게 들고 다니고 싶다면?”이나 “어떤 걸 사야 할까?” 같은 소제목, “주변에서 ‘이거 뭐지?’라는 말을 들어요”처럼 따옴표 속에 든 물음, 매장에 문의하라는 안내, “조건을 알려 주세요”처럼 무엇을 묻는지 드러나지 않는 말. 시연 영상에 나온 2,455편은 따옴표 속에 든 물음을 빼기 전에 센 수예요.</p>
<h3>틀릴 수 있는 것</h3><p>말의 모양으로 찾기 때문에 놓치는 물음이 있어요. 12월 20일 주의 답을 무작위로 뽑아 읽어 보니, 되물었다고 센 50편은 모두 되묻는 말이었고, 되묻지 않았다고 센 50편에서는 1편을 놓쳤어요. 한 물건에 질문이 1개에서 12개뿐이라 횟수가 적은 칸은 다음 주에 순서가 바뀔 수 있어요. 피부 타입은 적어도 절반쯤 더 자세히 물었어요. 규칙과 시험은 <a href="${REPO}">코드</a>에 있어요.</p></section>
${dropsHow({ left: data.left, again, shown: o.things, before: o.before, lastWeek: o.lastWeek }, week)}
${toldView(told, week)}${naverView(naver)}
<section class="part" id="all"><h2>물건이 바뀌면 묻는 것도 달라요</h2><p>물건 ${o.things.length}가지를 갈래로 묶어 AI가 가장 많이 물은 것을 적었어요. ${weekTag(week)}</p>${kindsView(o.things, o.urlOf)}<p class="src">출처: <a href="${CATEGORY_URL}">GenRank.com 제품 질문</a></p></section>`,
  });
}

export function missingPage({ things, urlOf, site, ogOf }) {
  const root = `${new URL(site).pathname.replace(/\/$/, '')}/`;
  return `${head({ title: `없는 쪽이에요 | ${NAME}`, desc: '주소가 바뀌었거나 아직 재지 않은 물건이에요.', url: `${site}/404.html`, image: ogOf('index'), root, extra: '\n<meta name="robots" content="noindex">' })}
<body><div class="cloth"><header class="top"><a href="${root}">${NAME}<small>${WHAT}</small></a></header></div>${edge}<main class="board"><section class="part"><h1>아직 재지 않은 물건이에요</h1><p>아래에서 비슷한 물건을 골라 보세요.</p>${shelfView(things, urlOf)}</section></main></body></html>`;
}
/** AI가 읽는 글. 물건마다 무엇을 되묻는지 한 줄씩 적는다. */
export const llmsText = ({ week, data, again, things, site }) => `# ${NAME}

> AI가 추천한 물건 이름이 내 사정 한마디에 얼마나 떨어지는지 보여 주고, 사정을 먼저 적어 물어보게 만든 줄자. 출처: GenRank.com, ${weekLabel(week)}.

내 사정을 적지 않은 질문의 답에서 이름 ${num(data.left.word.names)}개를 꺼내, 같은 물건에 한마디를 더한 질문의 답에서 찾았습니다. 100개 중 ${per100(data.left.word)}개만 남았습니다. 같은 질문을 일주일 뒤에 그대로 하면 ${per100(again)}개, 말만 바꾸면 ${per100(data.left.plain)}개가 남습니다. 센 법과 한계: ${site}/how/

AI의 답 ${data.answers}편 중 ${data.asked}편이 사용자의 조건을 되물었습니다. 글의 앞 4분의 1에서 먼저 물은 답은 ${data.first.n}편, 글을 80% 넘게 쓴 뒤에 물은 답은 ${data.late}편입니다.

## 물건마다 AI가 되묻는 것

${things
  .map(
    (t) =>
      `- [${t.name}](${site}/${t.slug}/): ${rowsOf(t)
        .map((f) => `${f.label} ${f.n}/${t.asked}`)
        .join(', ')}`,
  )
  .join('\n')}

## 한마디를 더하면 바뀌는 이름

${things
  .flatMap((t) =>
    t.words.map(
      (w) => `- [${wordedName(w.word, t.name)}](${site}/q/${w.slug}/): ${fellOf(t.tape.total, w.left)} 떨어짐`,
    ),
  )
  .join('\n')}
`;
