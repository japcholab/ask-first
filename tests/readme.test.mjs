// README에 적은 것이 실제와 같은지: 화면의 안내 문구, CSS 값, 파일 이름, 시험의 수.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { BLOCKED, EMPTY, SOURCE } from '../src/messages.js';

const readme = readFileSync('README.md', 'utf8');
const squeezed = (css) => css.replace(/\/\*.*?\*\//gs, '').replace(/\s+/g, '');

test('README의 안내 문구 표는 화면에 나오는 말과 같다', () => {
  const said = [
    SOURCE.slow,
    `${SOURCE.failed} [${SOURCE.again}]`,
    SOURCE.late,
    SOURCE.why.QUOTA_EXCEEDED,
    EMPTY.find,
    `${EMPTY.noAsk} ${EMPTY.noAskNext}`,
    BLOCKED.save,
  ];
  const table = readme.split('| 때 | 화면에 적는 말 |')[1].split('\n\n')[0];
  const rows = [...table.matchAll(/^\| [^|]+ \| ([^|]+) \|$/gm)].map(([, text]) => text.replace(/ \(뒤는 같음\)$/, ''));
  assert.equal(rows.length, said.length);
  for (const row of rows)
    assert.ok(
      said.some((text) => text.startsWith(row)),
      row,
    );
});
test('README의 CSS 값은 src/style.css에 그대로 있다', () => {
  const css = squeezed(readFileSync('src/style.css', 'utf8'));
  const shown = readme.match(/```css\n(.*?)```/s)[1].replace(/\/\*.*?\*\//gs, '');
  const blocks = [...shown.matchAll(/([^{}]+)\{([^}]+)\}/g)];
  assert.ok(blocks.length > 4);
  for (const [, selector, body] of blocks) {
    const rules = css.split(`}`).filter((rule) => rule.split('{').at(-2)?.split(',').includes(squeezed(selector)));
    for (const line of body.split(';').map(squeezed).filter(Boolean))
      assert.ok(
        rules.some((rule) => rule.includes(line)),
        `${selector.trim()} ${line}`,
      );
  }
});
test('README에 적은 파일은 모두 있고, 시험의 수가 맞다', () => {
  for (const [, file] of readme.matchAll(/`((?:src|scripts|tests|docs|\.github)\/[\w./-]+)`/g))
    assert.ok(existsSync(file), file);
  const count = readdirSync('tests').reduce(
    (n, file) => n + (readFileSync(`tests/${file}`, 'utf8').match(/^test\(/gm) || []).length,
    0,
  );
  assert.equal(Number(readme.match(/npm test\s+# (\d+)개/)[1]), count);
});
