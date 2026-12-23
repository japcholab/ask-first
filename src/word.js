// 질문을 물건 이름과 한마디로 나눈다. '쌍둥이 유모차 추천해 줘' → 한마디 '쌍둥이', 물건 '유모차'
// 한마디만 다른 두 질문의 답을 견주려면 물건 이름이 같아야 한다. '젖병'과 '젖병 소독기'는 다른 물건이다.
const ASK =
  /\s*(?:제일 |가장 )?(?:추천해 ?줘|추천 순위 알려 ?줘|순위 알려 ?줘|알려 ?줘|뭐 ?있어|뭐야|뭐가 ?(?:제일 |가장 )?좋아|어디 ?(?:제품|브랜드)[이가]? ?(?:제일 |가장 )?좋아|어디가 ?(?:제일 |가장 )?좋아|어떤 ?(?:제품|차)[이가]? ?좋아|어떤 제품인가요)$/;
const GOOD =
  '인기 있는|유명한|괜찮은|예쁜|좋은|맛있는|튼튼한|순한|믿을 만한|가장 믿을 만한|잘 팔리는|잘 만드는|편한|가성비 좋은';
const WHAT = new RegExp(`\\s*(?:(?:중에 |중 )?(?:제일 |가장 )?(?:${GOOD}))?\\s*(?:브랜드|제품|거|것)$`);
const PARTICLE = /(?:은|는|이|가|을|를)$/;
const JOINED = /(?:와|과|이나|이랑)$|나$/; // '기저귀와 물티슈'는 두 물건을 함께 물은 질문이다.
/** 내 사정이 아닌 말. 이것만 붙은 질문은 한마디를 더하지 않은 질문으로 본다. */
const PLAIN =
  /^(?:가성비|가격|대비|좋은|인기|많은|있는|요즘|제일|가장|잘|팔리는|괜찮은|믿을|만한|유명한|맛있는|신뢰하는|부모들이|국민|살)$/;
const squeeze = (s) => s.replace(/\s/g, '');

function lastName(text, re) {
  const all = [...text.matchAll(new RegExp(re.source, 'g'))].filter((m) => m[0]);
  return all.at(-1) || null;
}
/** 물건 이름 뒤에 다른 말이 남으면(유모차와 카시트, 젖병 소독기) null. */
export function splitQuestion(text, thing) {
  let s = text.replace(/[?!.]/g, '').trim().replace(ASK, '').trim();
  const bare = s.replace(PARTICLE, '');
  if (bare !== s && lastName(bare, thing.re)) s = bare;
  s = s.replace(WHAT, '').trim().replace(WHAT, '').trim();
  const name = lastName(s, thing.re);
  if (!name || s.slice(name.index + name[0].length).trim()) return null;
  const word = s.slice(0, name.index).trim();
  if (JOINED.test(word)) return null;
  const plain = word
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => PLAIN.test(w));
  return { word, noun: squeeze(name[0]), plain };
}
/** 같은 물건을 물은 두 질문인지. '청소기'와 '무선청소기'는 같고 '토너'와 '스킨로션'은 다르다. */
export const sameNoun = (a, b) => a.includes(b) || b.includes(a);
