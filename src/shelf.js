// 물건 고르기 창. 이름이나 비슷한 말을 적으면 맞는 물건만 남긴다.
import { $, $$ } from './dom.js';

const squeeze = (text) => text.replace(/\s/g, '').toLowerCase();
/** readWords는 물건마다 질문에 나온 말을 읽는다. '레깅스'를 찾으면 운동복이 나온다. 못 읽으면 이름으로만 찾는다. */
export function setUpShelf(readWords) {
  const shelf = $('#shelf');
  const find = $('#find');
  const none = $('#find-none');
  let words = null;

  function filter() {
    const typed = squeeze(find.value);
    let left = 0;
    const matches = (li) => {
      const name = li.textContent;
      return squeeze(name).includes(typed) || (words?.[name] || '').includes(typed);
    };
    for (const group of $$('.group', shelf)) {
      const items = $$('li', group);
      for (const li of items) li.hidden = Boolean(typed) && !matches(li);
      const some = items.filter((li) => !li.hidden).length;
      group.hidden = !some;
      left += some;
    }
    none.hidden = left > 0;
  }
  async function open() {
    shelf.showModal();
    if (words) return;
    try {
      words = await readWords();
    } catch {
      words = {};
    }
    filter();
  }
  $('#pick').addEventListener('click', open);
  $('#pick-more')?.addEventListener('click', open);
  $('#shelf-close').addEventListener('click', () => shelf.close());
  shelf.addEventListener('click', (e) => {
    if (e.target === shelf) shelf.close();
  });
  find.addEventListener('input', filter);
}
