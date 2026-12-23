// 두 답에 나온 이름이 같은 물건인지. 떨어졌다고 부풀리지 않으려고 넉넉하게 같다고 본다.

// 같은 상표와 제품을 영어와 한글로 적은 것. 앞의 것을 뒤의 것으로 바꿔 놓고 견준다.
const ALIKE = Object.entries({
  ikea: '이케아',
  garmin: '가민',
  'acqua di giò': '아쿠아 디 지오',
  'acqua di gio': '아쿠아 디 지오',
  'galaxy buds': '갤럭시 버즈',
  galaxy: '갤럭시',
  samsung: '삼성',
  "n'fera": '엔페라',
  "n'priz": '엔프리즈',
  nexen: '넥센',
  'new balance': '뉴발란스',
  nike: '나이키',
  pegasus: '페가수스',
  alphafly: '알파플라이',
  adidas: '아디다스',
  asics: '아식스',
  hoka: '호카',
  lenovo: '레노버',
  ideapad: '아이디어패드',
  legion: '리전',
  apple: '애플',
  iphone: '아이폰',
  ipad: '아이패드',
  macbook: '맥북',
  airpods: '에어팟',
  xiaomi: '샤오미',
  anker: '앤커',
  sony: '소니',
  canon: '캐논',
  nikon: '니콘',
  epson: '엡손',
  brother: '브라더',
  asus: '에이수스',
  acer: '에이서',
  logitech: '로지텍',
  philips: '필립스',
  "de'longhi": '드롱기',
  delonghi: '드롱기',
  breville: '브레빌',
  dyson: '다이슨',
  cybex: '싸이벡스',
  stokke: '스토케',
  bugaboo: '부가부',
  cetaphil: '세타필',
  cerave: '세라비',
  diptyque: '딥티크',
  byredo: '바이레도',
  chanel: '샤넬',
  oakley: '오클리',
  'ray-ban': '레이밴',
  titleist: '타이틀리스트',
  callaway: '캘러웨이',
  tesla: '테슬라',
  michelin: '미쉐린',
  guinness: '기네스',
});
// 제품 이름만 적어도 통하는 것 앞의 회사 이름. '삼성 갤럭시 버즈'와 '갤럭시 버즈3'은 같은 이름이다.
const MAKER =
  /^(?:(?:삼성전자|삼성)\s+(?=갤럭시|비스포크)|애플\s+(?=에어팟|아이폰|아이패드|맥북)|(?:lg전자|lg|엘지)\s+(?=그램|코드제로|스탠바이미|트롬|디오스|퓨리케어)|레노버\s+(?=씽크패드|아이디어패드|리전))/;
const inKorean = (s) => ALIKE.reduce((out, [english, korean]) => out.replaceAll(english, korean), s.toLowerCase());
const MARKS = /[\s\-·.,'’()&+/]/g;
/** 같은 이름을 수만 번 견주므로 한 번 바꾼 글은 기억해 둔다. */
function remember(change) {
  const seen = new Map();
  return (text) => {
    if (!seen.has(text)) seen.set(text, change(text));
    return seen.get(text);
  };
}
/** 견주기 좋게 괄호와 띄어쓰기, 부호를 뺀 글. */
export const plainText = remember((s) => inKorean(s.replace(/\([^)]*\)/g, '')).replace(MARKS, ''));
const withoutMaker = remember((name) => plainText(inKorean(name).trim().replace(MAKER, '')));
const wordsIn = remember((name) =>
  inKorean(name.replace(/\([^)]*\)/g, ''))
    .split(/[\s/]+/)
    .map((w) => w.replace(MARKS, ''))
    .filter(Boolean),
);
/** 상표와 제품을 가리키는 앞 두 낱말. '나이키 페가수스 41' → '나이키페가수스' */
export const startOf = (name) => wordsIn(name).slice(0, 2).join('');

const overlaps = (a, b) => a === b || (a.length > 1 && b.includes(a)) || (b.length > 1 && a.includes(b));
/** 상표가 같고 다른 낱말도 하나 같은지. '마이펫닥터 시그니처 2.0'과 '마이펫닥터 강아지사료 시그니처 2.0' */
function sharesLine(a, b) {
  const [first, ...rest] = wordsIn(a);
  const [other, ...others] = wordsIn(b);
  return first === other && rest.some((w) => w.length > 1 && others.some((o) => overlaps(w, o)));
}
/** '조이로'만 적혀 있어도 '조이로 JR2'와, '나이키 페가수스 시리즈'만 있어도 '나이키 페가수스 41'과 같다고 친다. */
export const sameName = (a, b) =>
  overlaps(plainText(a), plainText(b)) || overlaps(withoutMaker(a), withoutMaker(b)) || sharesLine(a, b);
