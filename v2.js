/* 구성안 v2 · 화면 가운데 장면에 따라 배경 단어의 세기를 정한다 */
(() => {
  'use strict';
  const MAP = [['.tube-track', 'off'], ['.v2-public', 'off'], ['.hy-dep', 'off'], ['.hy-ied', 'off'], ['.hy-army', 'off'], ['.hy-jb', 'dim'], ['.hy-adhd', 'dim'], ['.v2-hyintro', 'dim'], ['.v2-me', 'dim'], ['.v2-turn', 'dim']];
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
/* 일반인 세 명 · 한 사람씩 들어온다 */
(() => {
  const items = document.querySelectorAll('.v2-quotes li');
  if (!items.length) return;
  if (!('IntersectionObserver' in window)) { items.forEach(i => i.classList.add('jr-in')); return; }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('jr-in'); io.unobserve(e.target); } }), { threshold: .25 });
  items.forEach(i => io.observe(i));
})();
