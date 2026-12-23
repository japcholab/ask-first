# 진작 물어보지

**AI가 추천을 다 하고 맨 끝에 가서 되묻는 것을, 물어보기 전에 먼저 적는 치수표입니다. 물건 194가지에서 AI가 실제로 되물은 말을 세어 만들었습니다.**

**써 보기: https://japcholab.github.io/ask-first/**

![왼쪽부터 줄자가 나온 첫 화면, 줄자를 올려 편 치수표, AI가 물은 말, 다시 왔을 때 걸려 있는 치수표](docs/phone.png)

> **물건을 추천한 AI의 답 4,769편 중 2,513편이 끝에 가서 손님의 조건을 되물었습니다. 되묻는 말은 답을 91% 읽은 자리에서 시작했고, 그 앞에 이름을 이미 4.8개 댔습니다.** 예산을 적어서 물은 질문에는 되물은 답 36편 중 1편만 예산을 또 물었습니다. 안 적은 질문에는 217편 중 123편이 물었습니다. (GenRank.com, 2026년 12월 20일 주)

AI의 답에서 이름을 세지 않고, **AI가 손님에게 되물은 말**을 셌습니다.

- **쓰는 사람과 때**: AI에게 물건 추천을 물어보려는 사람. 예를 들어 내일 유모차를 보러 가는 부모가 전날 밤에 엽니다.
- **첫 화면**: 답 하나를 처음부터 끝까지 잰 줄자가 나와 있습니다. 추천한 이름은 답에 나온 자리에, 되묻는 말은 92에 걸려 있습니다. 줄자 끝을 잡고 올리면 말려 들어가고 치수표가 펴집니다.
- **바로 하는 일**: 칸을 누르거나 적고 "복사하고 열기"를 누르면 조건을 다 적은 글이 복사되고 ChatGPT, Claude, Gemini, 네이버 가운데 고른 곳이 열립니다. 그래도 되물으면 받은 답을 붙여 넣으세요. 어디에서 무엇을 물었는지 재고, 적어 둔 치수로 답장을 써 줍니다.
- **모르는 칸**: 부모님 안마의자라면 키와 아픈 곳은 부모님이 압니다. "모르는 칸은 아는 사람에게 물어보기"를 누르면 빈칸만 적은 글이 휴대폰 공유 창으로 넘어갑니다.
- **다시 오는 때**: 다음 물건을 살 때입니다. 아이가 태어난 달은 그날의 나이로 바뀌어 적혀 있고, 집 크기와 타는 차도 옮겨 적혀 있습니다. 걸어 둔 치수표에는 그 뒤로 AI가 새로 묻기 시작한 칸이 표시됩니다.
- **이 치수표가 필요 없어지는 날**: AI가 추천하기 전에 먼저 묻는 날입니다. 그날이 왔는지 되묻는 자리를 매주 잽니다.

## 실행

Node 24. 설치할 패키지는 없고, 세어 둔 결과가 들어 있어 키 없이도 열립니다.

```sh
git clone https://github.com/japcholab/ask-first && cd ask-first
npm run build && npm run serve   # http://localhost:4173
npm test                         # 46개
npm run fetch && npm run count   # .env에 GENRANK_API_KEY를 넣고 새 주의 답을 받아 세기
```

## 찾은 것

GenRank.com이 물건을 물은 질문 795개에 AI 6곳이 한 답을 읽었습니다(2026년 12월 20일 주).

| 센 것 | 되물은 답 |
|---|---|
| AI마다 | 네이버 AI탭 794편 중 765편, Claude와 구글 AI 개요 795편 중 619편씩, ChatGPT 456편, Gemini 51편, 네이버 AI 브리핑 3편 |
| 예산을 또 물은 답 | 예산을 적은 질문 **36편 중 1편**, 안 적은 질문 217편 중 123편 |
| 아이 나이를 또 물은 답 | 나이를 적은 질문 **38편 중 7편**, 안 적은 질문 155편 중 111편 |
| 네이버 AI탭, 같은 질문 126개 | 10월 25일 주 **17편**, 12월 20일 주 **125편** |

- 네이버 AI탭은 두 달 사이에 바뀌었습니다. 10월에는 조건을 묻는 대신 "후기를 찾아드릴까요?" 하고 제안했습니다.
- 물건마다 묻는 것이 다릅니다. 유모차는 아이 나이(21번 중 18번), 러닝화는 발볼과 신발 사이즈(20번 중 15번), 선크림은 피부 타입(27번 중 24번), 타이어는 타는 차(24번 중 22번)를 가장 많이 묻습니다.
- 예산과 나이는 같은 물건을 물은 질문끼리, 되물은 답끼리 견줬습니다. 적으면 추천이 더 잘 맞는다는 뜻은 아닙니다. 되묻는 일이 줄어든 것까지만 셌습니다.
- 말의 모양으로 찾기 때문에 놓치는 물음이 있습니다. 세지 않은 것과 틀릴 수 있는 것은 [잰 법](https://japcholab.github.io/ask-first/how/)에 적었습니다. 센 것은 이 서비스이며 GenRank.com의 발표가 아닙니다.

## GenRank.com API를 쓰는 곳

주소는 `https://www.genrank.com/api/v2`, 키는 환경 변수 `GENRANK_API_KEY`로만 읽습니다(`scripts/genrank.mjs`).

| 화면에 나오는 것 | API 경로와 값 | 코드 |
|---|---|---|
| 측정 주 | `GET /runs`의 `week_start` | `scripts/fetch.mjs` |
| 치수표를 만들 물건 | `GET /categories/products/questions` | `scripts/questions.mjs` |
| 치수표의 칸, 순서, "21번 중 18번", 누르는 보기, AI가 물은 말 | `GET /questions/results`의 `response_text` | `src/ask-back.js`, `src/pieces.js`, `src/count.js` |
| 줄자에 걸린 이름과 자리 | 같은 답의 `entities` | `src/tape-pick.js` |
| 네이버 AI탭의 여섯 주, 이번 주에 새로 묻는 것 | `GET /questions/{slug}/results?week=` | `src/compare.js` |

- **물건마다 어떤 칸이 어떤 순서로 오는지는 API의 답이 정합니다.** AI가 "예산(20~30만 원대, 50만 원 전후)"이라고 물으면 그 말이 칸과 누르는 보기가 됩니다. 코드에는 말을 가르는 규칙과, 집 크기처럼 답에 보기가 드문 다섯 칸의 보기만 있습니다(`src/kinds.js`). API의 답을 바꾸면 치수표의 순서와 수가 바뀌는지 `tests/count.test.mjs`가 봅니다.
- **링크**: 횟수, 인용, 막대, 그래프마다 그 답이 있는 GenRank.com 질문이 열립니다. 첫 쪽에 70개가 있습니다. 측정 주는 그 옆에 적습니다.

```html
<legend>아이 나이</legend>
<a class="cnt" href="https://www.genrank.com/ko-kr/q/baby-strollers-best-twin-strollers">21번 중 18번</a>
```

- **새 주 갱신**: `.github/workflows/daily.yml`이 매일 새벽 `/runs`를 확인하고, 아직 세지 않은 주가 끝났을 때만 답을 받아 셉니다. 답 원문은 저장소에 올리지 않고 센 결과만 둡니다.

```js
const [week] = await completedWeeks(client, 1);
if (existsSync(`data/weeks/${week}.json`)) return; // 이미 센 주
```

## 엮은 것: 기기에 적어 둔 내 치수와 AI에게 묻는 일

| 엮은 것 | 하는 일 | 코드 |
|---|---|---|
| 브라우저 저장, 오늘 날짜 | 태어난 달을 오늘 나이로 바꾸고, 그대로인 치수를 다음 물건에 옮겨 적기 | `src/mine.js` |
| 휴대폰 공유 창 | 모르는 칸을 아는 사람에게 보내기 | `src/tag.js` |
| 클립보드와 AI 네 곳 | 조건을 적은 글을 복사하고 AI 열기 | `src/tag.js`, `src/ais.js` |
| 붙여 넣은 답 | 되묻는 자리를 재고 답장 쓰기. 글은 기기 밖으로 나가지 않음 | `src/measure.js`, `src/reply.js` |

## 빈 결과, 느린 응답, 오류

키를 숨기려고 브라우저는 API를 부르지 않습니다. 새벽 작업이 API의 성공이나 오류를 `data/status.json`에 남기면 화면이 읽어 이유를 적습니다(`src/source-status.js`, `tests/source.test.mjs`, 화면은 [docs/states.png](docs/states.png)).

| 때 | 화면에 적는 말 |
|---|---|
| API가 오류를 내거나 답하지 않은 날 | GenRank.com이 제때 답하지 않아 새 답을 받지 못했어요. 저장해 둔 답으로 보여 드리고 있어요. |
| 하루 한도를 다 쓴 날 | 오늘 GenRank.com에서 읽을 수 있는 횟수를 다 써서 새 답을 받지 못했어요. (뒤는 같음) |
| 확인이 1.5초를 넘을 때 | 새 측정이 있는지 확인하고 있어요. 치수표는 바로 쓸 수 있어요. |
| 인터넷이 끊겼을 때 | 새 측정이 있는지 확인하지 못했어요. 인터넷 연결을 확인해 주세요. |
| 받은 답에 되묻는 말이 없을 때 | 되묻는 말이 없어요. AI가 내 조건을 모르는 채로 골랐어요. |
| 찾는 물건이 없을 때 | 아직 재지 않은 물건이에요. 이름을 짧게 적거나 비슷한 물건을 골라 보세요. |
| 저장이 막힌 브라우저 | 이 브라우저는 저장을 막아 두어서, 창을 닫으면 적은 것이 지워져요. |

## 따로 열리는 주소

198쪽을 완성된 HTML로 만들고, 쪽마다 제목, 설명, 공유 그림(og:image)을 다르게 답니다. `tests/pages.test.mjs`가 겹치는 것이 없는지, 그림과 링크가 열리는지 확인합니다. 모든 주소는 [sitemap.xml](https://japcholab.github.io/ask-first/sitemap.xml)에 있습니다.

| 주소 | 제목 |
|---|---|
| [/stroller/](https://japcholab.github.io/ask-first/stroller/) | 유모차 추천받기 전에 적을 것: 아이 나이, 예산, 용도 |
| [/dog-food/](https://japcholab.github.io/ask-first/dog-food/) | 강아지 사료 추천받기 전에 적을 것: 반려동물 나이, 품종, 반려동물 건강 |
| [/massage-chair/](https://japcholab.github.io/ask-first/massage-chair/) 등 물건 194가지 | 안마의자 추천받기 전에 적을 것: 설치 공간, 예산, 사용 목적 |
| [/measure/](https://japcholab.github.io/ask-first/measure/) | AI에게 받은 답 재기 |
| [/seller/](https://japcholab.github.io/ask-first/seller/) | 상세페이지에 AI가 손님에게 묻는 것이 적혀 있나요 |

`/seller/`는 물건을 파는 사람이 씁니다. 상세페이지 글을 붙여 넣으면 AI가 손님에게 되묻는 것 가운데 빠진 것을 찾아 빈칸으로 복사해 줍니다.

## 휴대폰 화면

재단사의 작업대입니다. 감색 모직 위에 쇠 통에서 나온 노란 줄자를 걸고, 치수표는 모서리를 자른 마닐라지로 만들었습니다. 적은 치수는 파란 펜 글씨로 나옵니다. 줄자와 치수표는 그림 파일 없이 CSS로 그렸습니다.

```css
:root { --wool: #1f2c38; --tape: #f4c430; --red: #9c1f0b; --tag: #f3e9d2; --pen: #1c3f94; }
h1 { font-size: clamp(27px, 7.6vw, 31px); line-height: 1.27; letter-spacing: -0.04em; }
.names li { top: calc(var(--at) * var(--u)); } /* 이름은 답에 나온 자리에 */
```

폭 320~430px 여섯 가지에서 화면 8가지를 쟀습니다. 48칸 모두 옆으로 넘침 0px, 글자 14px 이상, 누르는 자리 44px 이상, 대비 4.9:1 이상입니다([잰 값](docs/phone.md)). 1,000px이 넘으면 줄자와 치수표를 나란히 놓습니다. 움직임을 줄이도록 설정한 기기에서는 줄자가 바로 접힙니다.

잡초랩이 기획하고 Claude Code로 코드와 문구를 썼습니다. 글꼴은 Google Fonts의 IBM Plex Sans KR과 나눔펜스크립트입니다.
