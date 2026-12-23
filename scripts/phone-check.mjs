// 휴대폰 여섯 폭에서 쪽마다 넘침, 글자 크기, 누르는 자리, 대비를 재서 docs/phone.md에 적는다. 실행 방법은 scripts/browser.mjs에 있다.
import { mkdirSync, writeFileSync } from 'node:fs';
import { browser, cameBack, drop, open, share, unroll } from './browser.mjs';

const SIZES = [
  [320, 568],
  [360, 740],
  [375, 667],
  [390, 844],
  [412, 915],
  [430, 932],
];
const LIMIT = { tap: 44, font: 14, contrast: 4.5 };
const paste = async (page) => {
  await page.fill(
    '#answer',
    '유모차를 골랐어요.\n- 가: 가벼워요.\n- 나: 튼튼해요.\n- 다: 잘 접혀요.\n\n아이 개월 수와 예산을 알려주시면 더 좁혀 드릴게요.',
  );
  await page.click('#measure-go');
};
const check = async (page) => {
  await page.fill('#page-text', '신생아부터 22kg까지. 트렁크에 들어가요.');
  await page.click('#seller-go');
};
const pick = async (page) => {
  await page.click('#pick');
};
const SCREENS = [
  ['첫 화면', '/'],
  ['‘쌍둥이’를 누른 뒤', '/', drop],
  ['편 치수표', '/', unroll],
  ['다시 온 첫 화면', '/', undefined, cameBack],
  ['한마디의 쪽: 디럭스 유모차', '/q/baby-strollers-best-strollers-2/'],
  ['물건 쪽: 강아지 사료', '/dog-food/', unroll],
  ['물건 고르기', '/', pick],
  ['받은 답 재기', '/measure/', paste],
  ['파는 사람', '/seller/', check],
  ['잰 법', '/how/'],
];

/** 흔들리던 이름표가 멈출 때까지 기다린다. */
const still = () => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))).then(() => {});
/** 화면 안에서 실행한다. 문장 속 링크는 누르는 자리 크기를 재지 않는다(WCAG 2.5.8의 예외). */
function measure() {
  document.querySelectorAll('details').forEach((d) => {
    d.open = true;
  });
  const root = document.querySelector('dialog[open]') || document.body;
  const style = (e) => getComputedStyle(e);
  const shown = (e) => {
    const r = e.getBoundingClientRect();
    return r.width > 1 && r.height > 1 && style(e).visibility !== 'hidden';
  };
  const rgb = (color) => (color.match(/[\d.]+/g) || []).map(Number);
  const light = (color) =>
    rgb(color)
      .slice(0, 3)
      .map((v) => v / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const behind = (e) => {
    for (let n = e; n; n = n.parentElement) {
      const c = rgb(style(n).backgroundColor);
      if (c.length === 3 || c[3] > 0) return style(n).backgroundColor;
    }
    return 'rgb(255,255,255)';
  };
  const ratio = (e) => {
    const [low, high] = [light(style(e).color), light(behind(e))].sort((a, b) => a - b);
    return (high + 0.05) / (low + 0.05);
  };
  const name = (e) => (e.textContent.trim() || e.getAttribute('aria-label') || e.name || '').slice(0, 16);
  const least = (list, value) => list.map((e) => ({ v: value(e), t: name(e) })).sort((a, b) => a.v - b.v)[0];
  const texts = [...root.querySelectorAll('*')].filter(
    (e) => shown(e) && [...e.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim()),
  );
  const taps = [...root.querySelectorAll('button, a, summary, select, textarea, input, .birth')].filter(
    (e) =>
      shown(e) &&
      !(e.tagName === 'A' && style(e).display === 'inline') &&
      !e.closest('.birth input, .say') &&
      e.type !== 'month',
  );
  const names = [...root.querySelectorAll('.names li span')]
    .filter(shown)
    .map((e) => e.getBoundingClientRect())
    .sort((a, b) => a.top - b.top);
  return {
    piled: names.filter((r, i) => i && r.top < names[i - 1].bottom - 1).length,
    over: document.documentElement.scrollWidth - innerWidth,
    font: least(texts, (e) => parseFloat(style(e).fontSize)),
    tap: least(taps, (e) => Math.round(e.getBoundingClientRect().height)),
    contrast: least(texts, ratio),
  };
}
/** 첫 화면에 위에서부터 무엇이 어떤 크기로 놓이는지. 그림을 열지 않아도 배치를 알 수 있게 글로 남긴다. */
const PARTS = [
  ['제목', '#h'],
  ['줄자 통(무엇을 물었는지)', '.case'],
  ['노란 줄자', '.tape'],
  ['남은 이름표', '.names .kept span'],
  ['새로 걸린 이름표', '.names .new span'],
  ['되묻는 자리의 숫자', '.tape .here'],
  ['결과 한 줄', '.verdict'],
  ['떨어진 이름표 더미', '.pile'],
  ['한마디', '.word'],
  ['적고 물어보기 버튼', '#go'],
];
const layout = (parts) =>
  parts.map(([name, selector]) => {
    const e = document.querySelector(selector);
    const r = e.getBoundingClientRect();
    const s = getComputedStyle(e);
    const font = e.innerText?.trim()
      ? `${s.fontFamily.split(',')[0].replaceAll('"', '')} ${s.fontWeight}, ${parseFloat(s.fontSize).toFixed(1).replace('.0', '')}px`
      : '-';
    return { name, top: Math.round(r.top), size: `${Math.round(r.width)}×${Math.round(r.height)}px`, font };
  });

const rows = [];
let parts = [];
await share(SIZES, SIZES.length, async ([width, height]) => {
  const phone = { viewport: { width, height }, isMobile: true, hasTouch: true, locale: 'ko-KR' };
  for (const [name, path, act, before] of SCREENS) {
    const page = await open(path, phone, before);
    if (act) await act(page);
    await page.evaluate(still);
    if (width === 390 && name === SCREENS[1][0]) parts = await page.evaluate(layout, PARTS);
    rows.push({ name, width, height, ...(await page.evaluate(measure)) });
    await page.context().close();
  }
});
await browser.close();
const order = SCREENS.map(([name]) => name);
rows.sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name) || a.width - b.width);
const passes = (r) =>
  r.over <= 0 && !r.piled && r.font.v >= LIMIT.font && r.tap.v >= LIMIT.tap && r.contrast.v >= LIMIT.contrast;
const failed = rows.filter((r) => !passes(r));

mkdirSync('docs', { recursive: true });
writeFileSync(
  'docs/phone.md',
  `# 휴대폰에서 잰 값

\`npm run phone\`이 화면 ${SCREENS.length}가지를 휴대폰 폭 ${SIZES.length}가지로 열어 잰 값입니다. 접어 둔 목록도 모두 펼치고 쟀습니다. 기준은 옆으로 넘침 0px, 줄자에 걸린 이름끼리 겹침 0개, 글자 ${LIMIT.font}px 이상, 누르는 자리 높이 ${LIMIT.tap}px 이상, 글자 대비 ${LIMIT.contrast}:1 이상입니다. ${rows.length}칸 중 **${rows.length - failed.length}칸이 통과**했습니다. 문장 속 링크는 WCAG 2.5.8의 예외라 누르는 자리에서 뺐습니다.

![왼쪽부터 첫 화면, ‘쌍둥이’를 누른 뒤, 한마디까지 적은 치수표, 다시 왔을 때](phone.png)

## ‘쌍둥이’를 누른 뒤의 배치 (390×844)

감색 모직(#1f2c38) 위에 노란 줄자(#f4c430)가 통에서 내려와 있습니다. 줄자 길이가 답 전체이고, 마닐라지(#f3e9d2) 이름표는 답에 나온 자리에 끈으로 걸립니다. 한마디를 누르면 새 답에 없는 이름표가 떨어져 바닥에 쌓입니다. 파란 손글씨(#1c3f94)는 내가 고른 한마디와 그 한마디가 새로 부른 이름에만, 빨강(#9c1f0b)은 되묻는 자리의 숫자에만 씁니다. 누르기 전과 뒤에 줄자와 한마디의 자리는 움직이지 않습니다.

| 위에서부터 | 시작 높이 | 크기(가로×세로) | 글꼴과 글자 크기 |
|---|---|---|---|
${parts.map((p) => `| ${p.name} | ${p.top}px | ${p.size} | ${p.font} |`).join('\n')}

## 여섯 폭에서 잰 값

| 화면 | 폭×높이 | 옆으로 넘침 | 가장 작은 글자 | 가장 낮은 누르는 자리 | 가장 낮은 대비 |
|---|---|---|---|---|---|
${rows.map((r) => `| ${r.name} | ${r.width}×${r.height} | ${Math.max(0, r.over)}px | ${r.font.v}px | ${r.tap.v}px | ${r.contrast.v.toFixed(1)}:1 |`).join('\n')}
`,
);
console.log(`${rows.length}칸 중 ${rows.length - failed.length}칸 통과`);
const seen = new Set();
for (const r of failed) {
  const key = `${r.name} 겹침 ${r.piled} ${JSON.stringify([r.font, r.tap, r.contrast])}`;
  if (!seen.has(key)) console.log(r.width, `넘침 ${r.over}`, key);
  seen.add(key);
}
if (failed.length) process.exitCode = 1;
