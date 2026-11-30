/* 4부 · 가설 장면 — 무대 연출은 tube.js. 여기서는 우울 장면 정보 막대만 차례로 채운다. */
(() => {
  'use strict';
  const fig = document.querySelector('.dep-fig');
  if (!fig) return;
  fig.querySelectorAll('.dep-years li').forEach((li, k) => li.style.setProperty('--k', k));
  if (!('IntersectionObserver' in window)) { fig.classList.add('jr-in'); return; }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { fig.classList.add('jr-in'); io.disconnect(); } }), { threshold: .4 });
  io.observe(fig);
})();
