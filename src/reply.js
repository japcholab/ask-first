// 받은 답을 재고, 적어 둔 치수로 답장을 쓴다. 붙여 넣은 글은 이 브라우저 안에서만 읽는다.
import { $, copy, say } from './dom.js';
import { measure } from './measure.js';
import { BLOCKED, EMPTY } from './messages.js';
import { replyLetter, shown } from './mine.js';
import { measuredView } from './view.js';

export function setUpReply({ mine, day, name }) {
  const answer = $('#answer');
  const out = $('#measure-out');
  if (!answer) return;
  $('#measure-go').addEventListener('click', () => {
    const text = answer.value.trim();
    if (!text) {
      out.innerHTML = `<p class="note">${EMPTY.answer}</p>`;
      answer.focus();
      return;
    }
    const result = measure(text);
    const mineNow = mine.of(result.thing || name || '');
    const known = Object.fromEntries(Object.entries(mineNow).map(([id, value]) => [id, shown(id, value, day)]));
    out.innerHTML = measuredView(result, known);
    $('#reply-copy')?.addEventListener('click', () => {
      const lines = result.fields
        .map(({ k, label }) => [label, known[k] || $(`[data-reply="${k}"]`, out)?.value.trim()])
        .filter(([, v]) => v);
      if (!lines.length) {
        say(EMPTY.reply);
        return;
      }
      say(copy(replyLetter(lines)) ? '답장을 복사했어요. 그 대화에 이어서 붙여 넣으세요.' : BLOCKED.copy);
    });
  });
}
