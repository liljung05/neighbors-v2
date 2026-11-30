/* 4부 · 가설 장면 — 일반인의 말이 소제목, 당사자가 답한다. 스크롤 진행도에 따라 연출한다.
   인용은 원문, 서술은 따옴표 없이. 수치는 출처가 있는 값만 쓴다. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  const prog = el => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };
  const jobs = [];

  /* 가설 1 · ‘정병’을 누르면 ‘정신병자’가 된다 */
  const jb = $('.hy-jb'), btn = $('.hy-word-btn');
  if (jb && btn) btn.addEventListener('click', () => {
    if (btn.getAttribute('aria-pressed') === 'true') return;
    btn.setAttribute('aria-pressed', 'true');
    const to = '정신병자';
    const done = () => { btn.textContent = to; jb.classList.add('is-named'); window.neighborsSound?.play?.('sting', { vol: .3 }); };
    if (reduced) return done();
    const pool = '정신병자미친놈또라이싸이코';
    let t = 0;
    const id = setInterval(() => {
      t++;
      btn.textContent = to.slice(0, Math.min(3, Math.floor(t / 4))) + pool[(t * 7) % pool.length];
      if (t >= 16) { clearInterval(id); done(); }
    }, 40);
  });

  /* 가설 2 · 한 달 */
  const cal = $('.hy-cal');
  if (cal) {
    const grid = $('.hy-cal-grid', cal), day = $('.hy-cal-day b', cal), text = $('.hy-cal-text', cal);
    grid.innerHTML = Array.from({ length: 30 }, () => '<li></li>').join('');
    const cells = $$('li', grid);
    const LINES = [[1, '여행에서 돌아왔다.'], [2, '평소처럼 지낸다.'], [30, '캐리어가 없다는 걸 알았다. 공항에 두고 온 지 한 달째였다.']];
    let last = 0;
    jobs.push(() => {
      const d = Math.max(1, Math.min(30, Math.ceil(prog(cal) * 30.5)));
      if (d === last) return; last = d;
      day.textContent = d;
      cells.forEach((c, i) => { c.classList.toggle('on', i < d && i < 29); c.classList.toggle('hit', i === 29 && d === 30); });
      text.textContent = LINES.filter(([k]) => d >= k).pop()[1];
      cal.classList.toggle('is-end', d === 30);
    });
  }

  /* 가설 3 · 우울 — 암전 → 만나는 동안 → 헤어지는 순간 → 가장자리부터 무너지는 글 */
  const dep = $('.hy-dep');
  if (dep) {
    const vig = document.createElement('div'); vig.className = 'dep-vignette'; vig.setAttribute('aria-hidden', 'true'); document.body.append(vig);
    const open = $('.dep-open', dep), openIn = $('.dep-open-in', dep), meet = $('.dep-meet', dep), meetIn = $('.dep-meet-in', dep), body = $('.dep-body', dep);
    const rnd = (n => () => (n = (n * 16807) % 2147483647) / 2147483647 - .5)(11);
    const scat = $$('.dep-scatter', dep);
    scat.forEach(el => {
      const t = el.matches('blockquote') ? el.querySelector('p') : el;
      const txt = t.textContent; t.setAttribute('aria-label', txt);
      t.innerHTML = [...txt].map(ch => `<span class="ch" aria-hidden="true" style="--rx:${(rnd() * 2).toFixed(2)};--ry:${(rnd() * 2).toFixed(2)};--rr:${(rnd() * 2).toFixed(2)}">${ch}</span>`).join('');
    });
    $$('.dep-years li', dep).forEach((li, k) => li.style.setProperty('--k', k));
    jobs.push(() => {
      const r = dep.getBoundingClientRect(), vh = innerHeight;
      if (r.bottom < -vh || r.top > vh * 2) { delete root.dataset.dep; return; }
      const po = prog(open);
      openIn.style.setProperty('--o', (clamp((po - .08) / .4) * (1 - clamp((po - .8) / .2))).toFixed(3));
      const pm = prog(meet);
      const lit = pm < .12 ? pm / .12 : pm < .45 ? 1 : clamp(1 - (pm - .45) / .15);
      meetIn.style.setProperty('--lit', lit.toFixed(3));
      meetIn.style.setProperty('--ring', (pm < .45 ? 1 : Math.max(0, 1 - (pm - .45) / .25)).toFixed(3));
      meetIn.style.setProperty('--a', clamp(1 - (pm - .42) / .1).toFixed(3));
      meetIn.style.setProperty('--b', clamp((pm - .58) / .12).toFixed(3));
      const br = body.getBoundingClientRect();
      const dark = (pm > .55 && meet.getBoundingClientRect().bottom > 0) || (br.top < vh * .6 && br.bottom > vh * .4);
      if (dark) root.dataset.dep = 'on'; else delete root.dataset.dep;
      if (reduced || br.top > vh || br.bottom < 0) return;
      scat.forEach(el => { const b = el.getBoundingClientRect(), c = b.top + b.height / 2; el.style.setProperty('--d', clamp(Math.abs(c - vh / 2) / (vh * .55)).toFixed(3)); });
    });
  }

  /* 가설 4 · 술자리 여덟 컷 — 스크롤 한 칸에 한 컷 */
  const ied = $('.ied-track');
  if (ied) {
    const stage = $('.ied-stage', ied), panels = $$('.ied-panels li', ied), count = $('.ied-count b', ied);
    let last = -1;
    jobs.push(() => {
      const i = Math.min(7, Math.floor(prog(ied) * 8));
      if (i === last) return; last = i;
      panels.forEach((li, k) => li.classList.toggle('on', k === i));
      stage.dataset.fx = panels[i].dataset.fx; count.textContent = i + 1;
    });
  }

  let tick = false;
  const run = () => { tick = false; jobs.forEach(j => j()); };
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(run); } }, { passive: true });
  addEventListener('resize', run); run();

  const ins = $$('.hy-army, .dep-fig');
  if (!('IntersectionObserver' in window)) { ins.forEach(t => t.classList.add('jr-in')); return; }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('jr-in'); io.unobserve(e.target); } }), { threshold: .4 });
  ins.forEach(t => io.observe(t));
})();
