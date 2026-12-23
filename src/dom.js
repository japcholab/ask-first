// 화면을 다루는 짧은 도구들.
export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
export const make = (tag, props = {}, ...children) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children);
  return el;
};

const TOAST_MS = 3600;
let timer;
export function say(text) {
  $('.toast')?.remove();
  const toast = make('p', { className: 'toast', textContent: text });
  toast.setAttribute('role', 'status');
  document.body.append(toast);
  clearTimeout(timer);
  timer = setTimeout(() => toast.remove(), TOAST_MS);
}
/** 누른 그 순간에 복사한다. 기다렸다가 복사하면 휴대폰 브라우저가 이어서 여는 새 창을 막는다. */
export function copy(text) {
  const box = make('textarea', { value: text, readOnly: true });
  box.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
  document.body.append(box);
  box.select();
  box.setSelectionRange(0, text.length);
  let done = false;
  try {
    done = document.execCommand('copy');
  } catch {
    /* 아래 길로 한 번 더 */
  }
  box.remove();
  if (!done && navigator.clipboard) {
    navigator.clipboard.writeText(text).catch(() => {});
    done = true;
  }
  return done;
}
export function today() {
  const d = new Date();
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
}
export const dayLabel = (day) => {
  const [, m, d] = day.split('-').map(Number);
  return `${m}월 ${d}일`;
};
