// 파는 사람용: 상세페이지 글에 AI가 손님에게 되묻는 것이 적혀 있는지 본다. 글은 브라우저 밖으로 나가지 않는다.
import { $ } from './dom.js';
import { kindById } from './kinds.js';
import { BLOCKED, EMPTY } from './messages.js';
import { esc, questionUrl } from './view.js';

/** 상세페이지에서 그 칸의 답이 되는 말. 여기에 없는 칸은 되묻는 말을 찾는 규칙을 그대로 쓴다. */
const WRITTEN = {
  budget: /\d[\d,]*\s*(?:원|만 ?원)/,
  child: /개월|신생아|\d+\s*(?:kg|세|살)|학년/,
  'child-size': /\d+\s*(?:kg|cm)/,
  body: /\d+\s*(?:kg|cm)|착용 ?(?:샷|모델)|모델 ?(?:키|착용)|체형/,
  size: /\d+\s*(?:mm|cm|인치|kg|g\b)|사이즈/,
  place: /\d+\s*(?:mm|cm)|가로|세로|높이|설치/,
  car: /트렁크|차종|차량|SUV|세단|접었을 때|폴딩|ISOFIX/,
  who: /남성|여성|남녀|공용|연령|\d+대|부모님|어르신/,
  people: /\d+\s*(?:인용|인분|명|인 ?가구)|가족/,
  'pet-weight': /\d+\s*kg|소형견|중형견|대형견/,
  'pet-age': /개월|퍼피|키튼|어덜트|시니어|전 ?연령/,
  room: /\d+\s*(?:평|㎡|m²)/,
  'child-skin': /피부|저자극|민감|아토피|무향/,
  'pet-health': /관절|피부|소화|눈물|신장|요로|헤어볼|면역/,
};
export const isWritten = (k, text) => (WRITTEN[k] || kindById(k).re).test(text);
export const checkPage = (fields, text) => fields.map((f) => ({ ...f, has: isWritten(f.k, text) }));

const itemView = ({
  label,
  quote,
  has,
}) => `<li${has ? ' class="has"' : ''}><b>${esc(label)}<span>${has ? '적혀 있어요' : '못 찾았어요'}</span></b>
<p>${quote ? `AI는 이렇게 물어요: “${esc(quote.text)}” <a href="${questionUrl(quote.slug)}">이 답 읽기</a>` : ''}</p></li>`;
export function checkedView(name, result) {
  const missing = result.filter((r) => !r.has).length;
  return `<p class="note"><b>AI가 ${esc(name)} 손님에게 묻는 ${result.length}가지 가운데 ${result.length - missing}가지가 적혀 있어요.</b></p>
<ul class="checks">${result.map(itemView).join('')}</ul>
${missing ? '<button type="button" class="btn dark" id="blank-copy">빠진 것만 빈칸으로 복사하기</button>' : ''}
<p class="src">적어 두면 손님이 자기 조건과 맞는지 바로 알 수 있어요. 적으면 AI가 더 추천한다는 뜻은 아니에요.</p>`;
}
export function setUpSeller({ root, copy, say }) {
  if (!root) return;
  const fields = JSON.parse($('#seller-data', root).textContent);
  const text = $('#page-text', root);
  const pick = $('#seller-thing', root);
  const out = $('#seller-out', root);
  const asked = decodeURIComponent(location.hash.slice(1)); // 물건 쪽에서 넘어오면 그 물건이 골라져 있다.
  if (fields[asked]) pick.value = asked;
  $('#seller-go', root).addEventListener('click', () => {
    if (!text.value.trim()) {
      out.innerHTML = `<p class="note">${EMPTY.page}</p>`;
      text.focus();
      return;
    }
    const result = checkPage(fields[pick.value], text.value);
    out.innerHTML = checkedView(pick.value, result);
    const blanks = result
      .filter((r) => !r.has)
      .map((r) => `${r.label}: `)
      .join('\n');
    $('#blank-copy', out)?.addEventListener('click', () =>
      say(copy(blanks) ? '빈칸을 복사했어요. 상세페이지에 붙이고 채우세요.' : BLOCKED.copy),
    );
  });
}
