/* 구성안 v2 · 화면 가운데 장면에 따라 배경 단어의 세기를 정한다 */
(() => {
  'use strict';
  const MAP = [['.v2-public', 'off'], ['.v2-me', 'dim'], ['.v2-turn', 'dim']];
  const secs = MAP.map(([s, v]) => [document.querySelector(s), v]).filter(([e]) => e);
  if (!secs.length) return;
  const root = document.documentElement;
  let tick = false;
  const run = () => {
    tick = false;
    const mid = innerHeight / 2;
    const hit = secs.find(([e]) => { const r = e.getBoundingClientRect(); return r.top < mid && r.bottom > mid; });
    if (hit) root.dataset.v2Bg = hit[1]; else delete root.dataset.v2Bg;
  };
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(run); } }, { passive: true });
  addEventListener('resize', run); run();
})();
