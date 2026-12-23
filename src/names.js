// 칸 이름 짓기. '얼마나 쓰나'보다 AI가 그 물건에서 실제로 쓴 '시청 거리', '구력', '한 달 출력량'이 알아보기 쉽다.
const ENDINGS = [
  '종류',
  '유형',
  '형태',
  '방식',
  '소재',
  '재질',
  '제형',
  '원료',
  '타입',
  '계열',
  '품목',
  '유종',
  '차종',
  '크기',
  '사이즈',
  '규격',
  '높이',
  '무게',
  '두께',
  '거리',
  '용량',
  '용량대',
  '횟수',
  '빈도',
  '기간',
  '시간대',
  '출력량',
  '수량',
  '페이스',
  '스타일',
  '핏',
  '분위기',
  '경도',
  '질감',
  '마무리감',
  '톤',
  '색상',
  '컬러',
  '디자인',
  '맛',
  '향',
  '농도',
  '식감',
  '메뉴',
  '식습관',
  '증상',
  '부위',
  '도수',
  '약',
  '기능',
  '속도',
  '해상도',
  '단자',
  '프로그램',
  '원인',
  '실력',
  '구력',
  '성별',
  '연령대',
  '나이',
  '공간',
  '위치',
  '장소',
  '환경',
  '목적',
  '용도',
  '코스',
  '재료',
  '어종',
  '종목',
  '장르',
].join('|');
const A_NAME = new RegExp(`^(?:[가-힣A-Za-z]+ ){0,2}[가-힣A-Za-z]*(?:${ENDINGS})$`);
const NOT_A_NAME =
  /어떤|무슨|얼마|누가|누구|혹은|몇|있|하실|하는 것|및 |[한운은른난] (?:맛|향|스타일|핏)$|[성방경취영]향$/;
const MOST = 9; // 글자 수
const LEAST_SHARE = 0.25; // 되물은 말 넷 가운데 하나는 이 말이고
const LEAST_COUNT = 2; // 두 번 넘게 나왔어야 이름으로 쓴다. 되물은 말이 한두 개뿐이면 절반이면 된다.
const HALF = 0.5;
const A_SIZE = /\S (?:공간 )?크기$/;

/** words는 [말, 횟수]. 이름으로 쓸 만한 말이 없으면 표에 적힌 이름을 쓴다. */
export function nameOf(kind, words, options = [], thing = null) {
  const label = kind.labelIn?.[thing?.name] || kind.labelIn?.[thing?.kind] || kind.label;
  if (!kind.named) return label;
  const fits = (w) =>
    w.length <= MOST && A_NAME.test(w) && !NOT_A_NAME.test(w) && (kind.named === true || kind.named.test(w));
  const [best] = words.filter(([w]) => fits(w)).sort((a, b) => b[1] - a[1]);
  const all = words.reduce((n, [, count]) => n + count, 0);
  const share = best ? best[1] / all : 0;
  if (share < LEAST_SHARE || (best[1] < LEAST_COUNT && share < HALF)) return label;
  // '거실 크기'라고 묻고 든 보기가 '벽면, 선반'이면 크기를 묻는 칸이 아니다.
  const optionsAreNotSizes = options.length > 0 && !options.some((o) => /\d/.test(o));
  return A_SIZE.test(best[0]) && optionsAreNotSizes ? label : best[0];
}
