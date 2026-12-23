// 답 하나를 읽는다: 되물었는지, 어느 자리인지, 무엇을 물었는지, 그 앞에 이름을 몇 개 댔는지.
// 한 주를 셀 때(count.js)와 화면에서 받은 답을 잴 때(measure.js)가 같이 쓴다.
import { aiOf } from './ais.js';
import { askBack, bodyLines } from './ask-back.js';
import { kindById, kindOf } from './kinds.js';
import { optionsFor } from './options.js';
import { pieces } from './pieces.js';

const BRAND_ALONE = 4; // 첫 낱말이 이만큼 길면 상표만 적혀 있어도 같은 이름으로 본다.

/** 이름이 답에 처음 나오는 곳. 답은 뒷말을 줄여 적기도 한다: '베이비루나 TS580 절충형' → '베이비루나 TS580' */
function findName(body, name) {
  const words = name.replace(/\s*\([^)]*\)$/, '').split(' ');
  const least = words[0].length >= BRAND_ALONE ? 1 : Math.min(2, words.length);
  for (let n = words.length; n >= least; n -= 1) {
    const short = words.slice(0, n).join(' ');
    const at = body.indexOf(short);
    if (at >= 0) return [Math.round((at / body.length) * 100), short];
  }
  return null;
}
/** 되묻기 전에 나온 이름과 그 자리. 글 전체를 100으로 본다. */
export function nameSpots(text, names, before = 100) {
  const body = bodyLines(text).join('\n');
  const spots = names.map((name) => findName(body, name)).filter((spot) => spot && spot[0] < before);
  return [...new Map(spots.map((spot) => [spot[1], spot])).values()].sort((a, b) => a[0] - b[0]);
}

const PET_FIELDS = {
  who: 'pet-age',
  body: 'pet-weight',
  health: 'pet-health',
  size: 'pet-weight',
  allergy: 'pet-allergy',
};
const CHILD_FIELDS = { who: 'child', body: 'child-size', skin: 'child-skin', health: 'child-health' };
const HAS_NO_TASTE = ['화장품', '집', '입을 것', '기기', '책상'];
const A_ROOM = /거실|방$|원룸|침실|주방|욕실/;
const NOT_THE_PET = /(?:하우스|타워|이동장|가방|제품|화장실|어항|수조) ?크기/;
/**
 * 같은 말도 물건에 따라 다른 칸이다.
 * 사료에서 '나이'는 반려동물 나이, 유모차에서 '아이의 몸무게'는 아이 몸무게, 샴푸에서 '향'은 맛이 아니라 향이다.
 */
export function inContext(id, thing, { word, options = [], said }) {
  if (!thing) return id;
  const { name, kind } = thing;
  const has = (re) => re.test(word);
  const inRooms = options.length > 0 && options.every((o) => A_ROOM.test(o));
  if (name === '어항 용품') return id === 'pet-weight' ? 'size' : id;
  if (kind === '반려동물' && !NOT_THE_PET.test(said)) return PET_FIELDS[id] || id;
  if (kind === '아이' && (id === 'skin' || id === 'health' || /아이|아기|자녀/.test(said)))
    return CHILD_FIELDS[id] || id;
  if (kind === '입을 것' && id === 'health' && has(/허리|허벅지|기장/)) return 'body';
  if (kind === '먹을 것' && id === 'health' && has(/부위|도수/)) return 'taste';
  if (kind === '부엌' && id === 'taste' && has(/음식|요리|메뉴/)) return 'use';
  if ((kind === '집' || kind === '부엌') && id === 'use' && (has(/장소|공간/) || inRooms)) return 'place';
  if (kind === '탈것' && id === 'car' && !/타이어|블랙박스/.test(name) && !has(/지금|현재|운행|보유/)) return 'type';
  if (name === '프린터' && id === 'style') return 'must'; // 색을 고르는 말이 아니라 컬러로 찍을지 묻는 말
  if (HAS_NO_TASTE.includes(kind) && id === 'taste' && has(/향/)) return 'scent';
  if (/자전거|헬멧/.test(name) && id === 'car') return 'type';
  return id;
}

/** m은 AI의 모델 이름, t는 답, e는 답에 나온 물건 이름들. */
export function readAnswer({ m, t, e = [] }, thing = null) {
  const hit = askBack(t);
  const ai = aiOf(m);
  if (!hit) return { ai, asked: false };
  const fields = new Map();
  for (const { word, options } of pieces(hit)) {
    const found = kindOf({ word, options });
    if (!found) continue;
    const kind = kindById(inContext(found.id, thing, { word, options, said: hit.said }));
    const field = fields.get(kind.id) || { word, options: [] };
    field.options.push(...optionsFor(kind, word, options));
    fields.set(kind.id, field);
  }
  const { at, part, said, list } = hit;
  return { ai, asked: true, at, part, said, list, fields, names: nameSpots(t, e, at) };
}
