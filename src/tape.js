// 줄자 끝을 잡아 올리는 동작. 셋 가운데 하나 넘게 올리면 끝까지 말려 들어가고 치수표가 펴진다. 덜 올리면 제자리로 풀린다.
const ENOUGH = 0.35;
const MS_PER_PX = 0.9;
const LEAST_MS = 180;
const NUDGE_PX = 26;
const NUDGE_AFTER_MS = 1100;
export function setUpTape({ roll, tip, height, onRolled }) {
  let from = null;
  let up = 0;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const place = (px) => {
    up = Math.max(0, Math.min(height(), px));
    roll.style.transform = `translateY(${-up}px)`;
  };
  const glide = (to, then) => {
    const start = up;
    const began = performance.now();
    const lasts = calm ? 1 : Math.max(LEAST_MS, Math.abs(to - start) * MS_PER_PX);
    const step = (now) => {
      const t = Math.min(1, (now - began) / lasts);
      place(start + (to - start) * (1 - (1 - t) ** 4));
      if (t < 1) requestAnimationFrame(step);
      else then?.();
    };
    requestAnimationFrame(step);
  };
  const rollUp = () => glide(height(), onRolled);
  tip.addEventListener('pointerdown', (e) => {
    from = e.clientY + up;
    tip.setPointerCapture(e.pointerId);
  });
  tip.addEventListener('pointermove', (e) => {
    if (from !== null) place(from - e.clientY);
  });
  const release = () => {
    if (from === null) return;
    from = null;
    if (up > height() * ENOUGH) rollUp();
    else glide(0);
  };
  tip.addEventListener('pointerup', release);
  tip.addEventListener('pointercancel', release);
  tip.addEventListener('click', (e) => {
    if (!e.detail) rollUp();
  }); // 키보드로 누른 때
  /** 처음 온 사람에게 끝이 움직인다는 것을 한 번만 보여 준다. */
  const nudge = () => {
    if (!calm)
      setTimeout(() => {
        if (from === null && !up) glide(NUDGE_PX, () => glide(0));
      }, NUDGE_AFTER_MS);
  };
  return { rollUp, nudge, reset: () => place(0) };
}
