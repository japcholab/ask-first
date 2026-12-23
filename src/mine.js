// 내 치수. 이 기기의 브라우저에만 적고 어디에도 보내지 않는다.
import { kindById } from './kinds.js';
import { wordedName } from './view.js';

const KEY = 'ask-first.v1';
const empty = () => ({ keep: {}, tags: {}, ai: 'gpt' });

/**
 * keep  물건이 바뀌어도 그대로인 것(아이가 태어난 달, 집 크기, 타는 차 …)
 * tags  물건마다 적은 것. day 적은 날, filled 적은 칸 수, asks 그때 AI가 묻던 칸, week 그때의 측정 주, buy 사러 가는 날
 * 저장이 막힌 브라우저(시크릿 창 등)에서는 창을 닫을 때까지만 기억한다.
 */
export function openMine(storage) {
  let state = empty();
  let saved = true;
  try {
    state = { ...state, ...JSON.parse(storage.getItem(KEY) || '{}') };
    storage.setItem(KEY, JSON.stringify(state));
  } catch {
    saved = false;
  }
  const save = () => {
    try {
      storage.setItem(KEY, JSON.stringify(state));
    } catch {
      saved = false;
    }
  };
  const tagOf = (name) => (state.tags[name] ??= { values: {} });
  return {
    get canSave() {
      return saved;
    },
    get ai() {
      return state.ai;
    },
    set ai(id) {
      state.ai = id;
      save();
    },
    get keep() {
      return state.keep;
    },
    get tags() {
      return state.tags;
    },
    /** 이 물건의 치수. 그대로인 칸은 다른 물건에서 적은 것을 가져온다. */
    of: (name) => ({ ...state.keep, ...(state.tags[name]?.values || {}) }),
    write(name, id, value) {
      const box = kindById(id).keep ? state.keep : tagOf(name).values;
      if (value) box[id] = value;
      else delete box[id];
      save();
    },
    /** 다 적고 AI에게 가져간 치수표를 걸어 둔다. week은 그때 화면에 있던 측정 주. */
    hang(name, day, filled, asks, week) {
      Object.assign(tagOf(name), { day, filled, asks, week });
      save();
    },
    plan(name, buy) {
      tagOf(name).buy = buy;
      save();
    },
    forget(id) {
      if (id) delete state.keep[id];
      else state = empty();
      save();
    },
  };
}
/** 치수표를 걸어 둔 뒤로 새 측정이 나왔는지. */
export const weekPassed = (tag, week) => Boolean(tag?.week && tag.week < week);
/** 걸어 둔 뒤로 AI가 새로 묻기 시작한 칸. */
export const newAsks = (tag, asks) => (tag?.asks ? asks.filter((id) => !tag.asks.includes(id)) : []);

const MONTHS_AS_BABY = 36;
const YEAR = 12;
/** 태어난 달(2026-04)을 오늘 나이로. 세 살까지는 개월 수, 그 뒤는 만 나이로 말한다. */
export function ageText(birth, today) {
  const born = /^(\d{4})-(\d{2})$/.exec(birth);
  if (!born) return birth || '';
  const [year, month] = today.split('-').map(Number);
  const months = (year - Number(born[1])) * YEAR + month - Number(born[2]);
  if (months < 0) return `${-months}개월 뒤에 태어남`;
  if (months < 1) return '태어난 지 한 달이 안 됨';
  return months < MONTHS_AS_BABY ? `${months}개월` : `만 ${Math.floor(months / YEAR)}살`;
}
export const shown = (id, value, today) => (kindById(id).input === 'birth' ? ageText(value, today) : value);

const lines = (entries) => entries.map(([label, value]) => `- ${label}: ${value}`);
/** AI에게 보낼 글. 적은 칸만 넣고, 빠진 것은 추천하기 전에 물어 달라고 한다. */
export const letter = (name, entries, word = '') =>
  [`${wordedName(word, name)} 추천해 줘.`, ...lines(entries), '빠진 것이 있으면 추천하기 전에 먼저 물어봐 줘.'].join(
    '\n',
  );
/** 모르는 칸을 아는 사람에게 묻는 글. 부모님 안마의자라면 키와 아픈 곳은 부모님이 안다. */
export const askAroundLetter = (what, blanks) =>
  [
    `${what} 알아보고 있어요. 이것만 알려 주세요.`,
    ...blanks.map((label) => `- ${label}:`),
    'AI에게 물어보기 전에 적어 두려고요.',
  ].join('\n');
/** AI가 되물었을 때 보낼 답장. */
export const replyLetter = (entries) => ['내 조건은 이래. 여기에 맞춰 다시 골라 줘.', ...lines(entries)].join('\n');
