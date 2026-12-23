// data에 세어 둔 가장 최근 주로 dist를 짓는다. 실행: npm run build
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { load } from './data.mjs';
import { homePage, howPage, llmsText, measurePage, missingPage, sellerPage, thingPage } from './pages.mjs';
import { slugOf } from '../src/slugs.js';

const OUT = process.env.OUT_DIR || 'dist';
const HOME_THING = '유모차';
const FRESH_SHOWN = 12;
const site = (process.env.SITE_URL || 'https://japcholab.github.io/ask-first').replace(/\/$/, '');
const base = `${new URL(site).pathname.replace(/\/$/, '')}/`;
const put = (path, text) => {
  mkdirSync(dirname(`${OUT}/${path}`), { recursive: true });
  writeFileSync(`${OUT}/${path}`, text);
};

const { week, things, ...counted } = load();
const has = new Set(things.map((t) => t.name));
const urlFrom = (root) => (name) => (has.has(name) ? `${root}${slugOf(name)}/` : root);
const common = { ...counted, week, things, site, fresh: counted.fresh.slice(0, FRESH_SHOWN) };
const inner = { ...common, urlOf: urlFrom('../') };

rmSync(OUT, { recursive: true, force: true });
for (const f of readdirSync('src').filter((n) => n.endsWith('.js'))) cpSync(`src/${f}`, `${OUT}/js/${f}`);
cpSync('src/style.css', `${OUT}/style.css`);
cpSync('assets/icon.svg', `${OUT}/icon.svg`);
if (existsSync('assets/og')) cpSync('assets/og', `${OUT}/og`, { recursive: true });
// 새벽 작업의 확인 결과. 아직 확인한 적이 없으면 세어 둔 주로 지었다고만 남긴다.
if (existsSync('data/status.json')) cpSync('data/status.json', `${OUT}/data/status.json`);
else put('data/status.json', JSON.stringify({ ok: true, week }));

put(
  'index.html',
  homePage({ ...common, thing: things.find((t) => t.name === HOME_THING) || things[0], urlOf: urlFrom('./') }),
);
for (const thing of things) put(`${thing.slug}/index.html`, thingPage({ ...inner, thing }));
put('measure/index.html', measurePage(inner));
put('seller/index.html', sellerPage(inner));
put('how/index.html', howPage(inner));
put('404.html', missingPage({ ...common, urlOf: urlFrom(base) }));

/** 물건 고르기 창에서 찾을 말: 그 물건을 물은 질문에 나온 말. '레깅스'로 찾으면 운동복이 나온다. */
const wordsOf = (thing) =>
  [...new Set(thing.questions.flatMap((q) => q.text.replace(/[?!.,]/g, '').split(' ')))].join(' ').toLowerCase();
put('data/find.json', JSON.stringify(Object.fromEntries(things.map((t) => [t.name, wordsOf(t)]))));

const paths = ['', ...things.map((t) => `${t.slug}/`), 'measure/', 'seller/', 'how/'];
const urls = paths.map((p) => `<url><loc>${site}/${p}</loc><lastmod>${week}</lastmod></url>`).join('\n');
put(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
);
put('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`);
put('llms.txt', llmsText(common));
console.log(`${week} 주로 ${paths.length}쪽을 지었어요. 물건 ${things.length}가지.`);
