// 지은 쪽: 쪽마다 제목·설명·공유 그림이 다른지, 주소가 열리는지, 출처와 측정 주가 있는지, 답 원문이 새어 나가지 않는지.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { load } from '../scripts/data.mjs';
import { countWord, josa, outOf, questionUrl, rowsOf, weekLabel } from '../src/view.js';

const OUT = process.env.OUT_DIR || 'dist';
const { week, data, things } = load();
const read = (path) => readFileSync(`${OUT}/${path}`, 'utf8');
const sitemap = read('sitemap.xml');
const site = sitemap.match(/<loc>(.*?)\/<\/loc>/)[1];
const paths = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => url.slice(site.length + 1));
const pages = paths.map((path) => ({ path, html: read(`${path}index.html`) }));
const inHead = (html, re) => html.match(re)?.[1];
const TITLE = /<title>(.*?)<\/title>/;
const DESC = /<meta name="description" content="(.*?)">/;
const IMAGE = /<meta property="og:image" content="(.*?)">/;
const CANONICAL = /<link rel="canonical" href="(.*?)">/;

const words = things.flatMap((thing) => thing.words.map((word) => ({ thing, word })));
test('물건마다, 한마디마다, 그리고 받은 답 재기·파는 사람·잰 법이 따로 열린다', () => {
  assert.equal(paths.length, things.length + words.length + 4);
  for (const thing of things) assert.ok(paths.includes(`${thing.slug}/`), thing.name);
  for (const { word } of words) assert.ok(paths.includes(`q/${word.slug}/`), word.slug);
});
test('한마디의 쪽은 스크립트 없이도 이름이 떨어진 채로 열리고, 두 질문을 모두 GenRank.com으로 잇는다', () => {
  for (const { thing, word } of words) {
    const html = read(`q/${word.slug}/index.html`);
    assert.equal((html.match(/<li class="fell/g) || []).length, thing.tape.names.length - word.kept.length, word.slug);
    assert.equal((html.match(/<li class="new/g) || []).length, word.fresh.length, word.slug);
    for (const slug of [word.slug, thing.tape.slug]) assert.ok(html.includes(`href="${questionUrl(slug)}"`), slug);
  }
});
test('줄자가 있는 쪽마다 이름마다 AI가 한 말이 있고, 묶음마다 그 답이 있는 질문이 열린다', () => {
  const sectionOf = (html) => html.match(/<section class="part" id="said">.*?<\/section>/s)?.[0] || '';
  for (const thing of things) {
    const said = sectionOf(read(`${thing.slug}/index.html`));
    assert.equal((said.match(/<span class="hung">/g) || []).length, thing.tape.names.length, thing.name);
    assert.ok(said.includes(`href="${questionUrl(thing.tape.slug)}"`), thing.name);
  }
  for (const { thing, word } of words) {
    const said = sectionOf(read(`q/${word.slug}/index.html`));
    const count = (state) => (said.match(new RegExp(`<span class="${state}">`, 'g')) || []).length;
    assert.deepEqual(
      [count('new'), count('kept'), count('fell')],
      [word.fresh.length, word.kept.length, thing.tape.names.length - word.kept.length],
      word.slug,
    );
    for (const slug of [word.slug, thing.tape.slug]) assert.ok(said.includes(`href="${questionUrl(slug)}"`), slug);
  }
});
test('첫 쪽의 카드와 막대에도 그 질문으로 가는 링크가 있다', () => {
  const html = read('index.html');
  const cards = html
    .match(/<ul class="tries">.*?<\/ul>/s)[0]
    .split('<li>')
    .slice(1);
  const bars = html
    .match(/<ul class="strips">.*?<\/ul>/s)[0]
    .split('<li>')
    .slice(1);
  assert.equal(bars.length, 3);
  for (const row of [...cards, ...bars]) assert.match(row, /href="https:\/\/www\.genrank\.com\/ko-kr\/q\/[\w-]+"/);
});
test('쪽마다 제목, 설명, 대표 주소가 다르다', () => {
  for (const re of [TITLE, DESC, CANONICAL]) {
    const values = pages.map(({ html }) => inHead(html, re));
    assert.ok(values.every(Boolean), String(re));
    assert.equal(new Set(values).size, pages.length, String(re));
  }
  for (const { path, html } of pages) assert.equal(inHead(html, CANONICAL), `${site}/${path}`);
});
test('공유 그림이 실제로 있다', () => {
  for (const { html } of pages) {
    const file = inHead(html, IMAGE).slice(site.length + 1);
    assert.ok(existsSync(`${OUT}/${file}`), file);
  }
});
test('쪽마다 출처와 측정 주를 적고, 검색을 막지 않는다', () => {
  for (const { path, html } of pages) {
    assert.match(html, /출처: <a href="https:\/\/www\.genrank\.com/, path);
    assert.ok(html.includes(weekLabel(week)), path);
    assert.doesNotMatch(html, /noindex/, path);
  }
  assert.match(read('404.html'), /noindex/);
});
test('치수표는 스크립트 없이도 첫 HTML에 있고, 횟수마다 그 GenRank.com 질문이 열린다', () => {
  for (const thing of things) {
    const html = read(`${thing.slug}/index.html`);
    for (const f of rowsOf(thing)) {
      assert.ok(html.includes(`${thing.asked}편 중 ${f.n}편</a>`), `${thing.name} ${f.label}`);
      if (f.quote)
        assert.ok(
          html.includes(`<a class="cnt" href="${questionUrl(f.quote.slug)}">`),
          `${thing.name} ${f.label} 링크`,
        );
    }
  }
});
test('치수표마다 사러 가는 날이 있고, 지난주에 떨어진 이름의 수가 센 값과 같다', () => {
  assert.deepEqual([outOf(5, 2), outOf(13, 5)], ['다섯 중 둘', '13개 중 5개'], '열을 넘으면 둘 다 숫자로 적는다');
  for (const thing of things) {
    const html = read(`${thing.slug}/index.html`);
    assert.match(html, /<input type="date" id="buy-day"/, thing.name);
    const gone = thing.again ? thing.again.total - thing.again.left : 0;
    const weekly = !gone
      ? '이름은 새 측정이 나올 때마다 바뀔 수 있어요'
      : `지난주에 댄 이름 ${thing.again.left ? outOf(thing.again.total, gone) : `${josa(countWord(gone), '이', '가')} 모두`}`;
    // 치수표에 한 번, 한마디가 있는 물건은 첫 화면의 마지막 줄에 한 번 더 적는다.
    assert.equal(html.split(weekly).length - 1, thing.words.length ? 2 : 1, thing.name);
    assert.equal(html.includes('id="weekly" href="#buy"'), thing.words.length > 0, thing.name);
  }
});
test('물건 쪽과 한마디 쪽에서 파는 사람의 쪽으로 가면 그 물건이 골라진다', () => {
  const sellers = JSON.parse(read('seller/index.html').match(/id="seller-data">(.*?)<\/script>/)[1]);
  for (const { path, html } of pages.filter(({ path }) => path && !/^(measure|seller|how)\//.test(path))) {
    const [, name] = html.match(/seller\/#([^"]+)"/) || [];
    assert.ok(sellers[decodeURIComponent(name)], path);
  }
});
test('안쪽 링크는 모두 열린다', () => {
  for (const { path, html } of pages)
    for (const [, href] of html.matchAll(/href="(\.{1,2}\/[^"#]*)"/g)) {
      const target = new URL(href, `http://x/${path}`).pathname.slice(1);
      assert.ok(existsSync(`${OUT}/${target}${/\/$|^$/.test(target) ? 'index.html' : ''}`), `${path} → ${href}`);
    }
});
test('저장소에 두는 자료에는 답 원문이 없다', () => {
  const LONGEST = 125;
  const strings = [];
  JSON.stringify(data, (key, value) => {
    if (typeof value === 'string') strings.push(value);
    return value;
  });
  assert.ok(Math.max(...strings.map((s) => s.length)) <= LONGEST);
  assert.match(readFileSync('.gitignore', 'utf8'), /^data\/raw\/$/m);
  for (const file of readdirSync('data/asked'))
    assert.doesNotMatch(readFileSync(`data/asked/${file}`, 'utf8'), /[가-힣]/, '질문마다 칸의 이름만 둔다');
});
test('화면의 글에 이모지가 없다', () => {
  for (const { path, html } of pages) assert.doesNotMatch(html, /\p{Extended_Pictographic}/u, path);
});
