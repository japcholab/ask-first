// AI가 괄호 안에 든 보기를 다듬는다. 치수표에서 누르는 단추가 되므로, 어색하거나 겹치는 말을 걸러 낸다.
import { fitsKind } from './kinds.js';

const SHOWN = 6;
const OFTEN = 2; // 두 번 넘게 나온 보기가 충분하면
const ENOUGH = 3; // 한 번만 나온 보기는 뺀다.
const SHOWN_IF_RARE = 4;

const MONEY =
  /\d[\d~,.\s]*(?:천만|백만|억|천|만)?\s*(?:\d+\s*(?:천만|천|만)\s*)?원?(?:\s*(?:대|이하|이상|전후|안팎|내외|초반|후반|정도))?/;
const UNITS = { 억: 1e8, 천만: 1e7, 백만: 1e6, 만: 1e4, 천: 1e3 };

/** '대략 6천만 원대', '10만원대 가성비'에서 금액만 남긴다. 금액이 없으면('프리미엄') 그대로 둔다. */
function moneyOnly(text) {
  const money = text.match(MONEY)?.[0].trim();
  return money && /원/.test(money) ? money.replace(/\s*원/, ' 원').replace(/원\s+대/, '원대') : text;
}
/** 금액 순서로 늘어놓기 위한 값. 금액이 없는 말은 맨 뒤로 보낸다. */
function amountOf(text) {
  const [, number, unit = '만'] = text.match(/(\d[\d,.]*)[~\d,.\s]*(억|천만|백만|천|만)?/) || [];
  return number ? Number(number.replace(/,/g, '')) * UNITS[unit] : Infinity;
}
const tidyOption = (kind, text) =>
  kind.id === 'budget' ? moneyOnly(text) : text.replace(/^(?:혹은|또는|약|주로)\s+/, '');

/** 답 하나에서 나온 보기 가운데 이 칸에 맞는 것만 남긴다. */
export const optionsFor = (kind, word, options) =>
  options.map((o) => tidyOption(kind, o)).filter((o) => o !== word && fitsKind(kind, o));

/** '달콤함'과 '달콤한 맛', '캠핑'과 '캠핑용', '5만 원대'와 '5만 원 내외'는 같은 보기다. */
const keyOf = (kind, text) =>
  kind.id === 'budget' && /\d/.test(text)
    ? `${amountOf(text)}${text.match(/이하|이상/)?.[0] || ''}`
    : text.replace(/^월 |\s|구매$|(?<=배)가/g, '').replace(/(?:용|함|한맛|한편|한|맛|형)$/, '');

/** 여러 답의 보기를 모아 단추로 쓸 것을 고른다. counts는 보기마다 나온 횟수. */
export function pickOptions(kind, counts) {
  const merged = new Map();
  const byCount = [...counts].sort((a, b) => b[1] - a[1] || a[0].length - b[0].length);
  for (const [text, n] of byCount) {
    const key = keyOf(kind, text);
    const kept = merged.get(key);
    merged.set(key, { text: kept?.text || text, n: (kept?.n || 0) + n });
  }
  const all = [...merged.values()].sort((a, b) => b.n - a.n);
  const often = all.filter((o) => o.n >= OFTEN);
  const picked = often.length >= ENOUGH ? often.slice(0, SHOWN) : all.slice(0, SHOWN_IF_RARE);
  const texts = picked.map((o) => o.text);
  if (kind.id !== 'budget') return texts;
  return texts.length === 1 && !/\d/.test(texts[0]) ? [] : texts.sort((a, b) => amountOf(a) - amountOf(b)); // '가성비' 하나만으로는 예산을 고를 수 없다.
}
