/* 사이트 전체의 연속 스크롤 연출.
   - 관성 스크롤(Lenis), 상·하단 점진 블러
   - 고정된 ‘가려진 단어’ 배경: 스크롤에 따라 줄마다 다른 속도로 흐르고, 커서 주변 단어가 선명해진다
   - 장면마다 --enter / --leave / --p(장면 안 진행도)를 CSS에 넘겨 텍스트와 배경이 함께 움직이게 한다
   - 장면의 밝기(밤/낮)는 경계에서 섞여 전환된다 */
(() => {
  'use strict';
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  /* 관성 스크롤 */
  if (!reduced && window.Lenis) {
    const lenis = new window.Lenis({ lerp: 0.085, wheelMultiplier: 0.95, touchMultiplier: 1.2 });
    window.lenis = lenis;
    const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }

  /* 가려진 단어 배경 (Figma 단어 배경과 같은 단어·간격 리듬) */
  const WORDS = '정신○자 ps○cho 미○놈 lun○tic 미○년 nut○ase 또○이 cr○zy 싸○코 lo○ny 돌○이 미○광이 気○い 頭が○かしい 瘋○ 神○病 ci○glé ta○é di○gue lo○o chi○lado lr○er Bek○oppter Spi○ner pa○zo svi○ato ma○uco do○do'.split(' ');
  const field = document.createElement('div');
  field.className = 'wordfield';
  field.setAttribute('aria-hidden', 'true');
  const layers = ['wf-base', 'wf-lit'].map(c => { const l = document.createElement('div'); l.className = 'wf-layer ' + c; field.append(l); return l; });
  document.body.prepend(field);
  let rows = [], YOU = [];
  window.neighborsField = { setWords(list) { YOU = list.slice(0, 8); buildField(); requestAnimationFrame(() => update()); } };
  function buildField() {
    const count = Math.ceil(innerHeight / Math.max(34, innerHeight * 0.083)) + 1;
    rows = [];
    layers.forEach(l => l.replaceChildren());
    for (let r = 0; r < count; r++) {
      const seq = [];
      const order = WORDS.map((w, k) => [Math.sin((k + 1) * 91.7 + r * 13.37) * 1e4 % 1, w]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
      for (let k = 0; k < 22; k++) seq.push(order[k % order.length]);
      // 독자가 고른 단어를 비하 단어들 사이에 섞는다(줄마다 두 군데)
      const you = new Set();
      if (YOU.length) [3 + (r % 4), 12 + (r % 5)].forEach((pos, j) => { seq[pos] = YOU[(r + j) % YOU.length]; you.add(pos); });
      const html = seq.map((w, k) => `<span${you.has(k) ? ' class="you"' : ''} style="--gap:${2.2 + ((r * 3 + k * 5) % 4) * 0.9}em">${w}</span>`).join('');
      const speed = (0.05 + ((r * 37) % 9) / 70) * (r % 2 ? -1 : 1);
      const els = layers.map(l => {
        const row = document.createElement('div');
        row.className = 'wf-row';
        row.style.top = `${(r + 0.35) * (100 / (count - 0.6))}%`;
        row.innerHTML = html + html + html;
        l.append(row);
        return row;
      });
      rows.push({ els, speed, width: 0, offset: (r * 131) % 400 });
    }
    requestAnimationFrame(() => rows.forEach(row => { row.width = row.els[0].scrollWidth / 3; }));
  }
  buildField();
  addEventListener('resize', () => { buildField(); update(); });
  addEventListener('pointermove', e => {
    field.style.setProperty('--mx', e.clientX + 'px');
    field.style.setProperty('--my', e.clientY + 'px');
    root.style.setProperty('--cx', (e.clientX / innerWidth - 0.5).toFixed(3));
    root.style.setProperty('--cy', (e.clientY / innerHeight - 0.5).toFixed(3));
  }, { passive: true });

  /* 상·하단 블러 */
  const veils = ['top', 'bottom'].map(side => {
    const v = document.createElement('div');
    v.className = 'veil veil-' + side;
    v.setAttribute('aria-hidden', 'true');
    v.innerHTML = '<i></i><i></i><i></i>';
    document.body.append(v);
    return v;
  });

  /* 문장 쪼개기: 단어 단위로 순차 등장 */
  function split(el) {
    if (!el || el.dataset.split) return;
    el.dataset.split = '1';
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent.trim());
    el.innerHTML = words.map((w, i) => `<span class="w" aria-hidden="true" style="--i:${i}">${w}</span>`).join(' ');
    el.style.setProperty('--n', words.length);
  }
  split(document.querySelector('.question h2'));
  document.querySelectorAll('.pause h2').forEach(split);

  /* 표지를 고정 무대로 감싼다 */
  const cover = document.querySelector('.cover');
  if (cover && !cover.querySelector('.cover-stage')) {
    const stage = document.createElement('div');
    stage.className = 'cover-stage';
    while (cover.firstChild) stage.append(cover.firstChild);
    cover.append(stage);
  }

  /* 장면 상태 */
  const scenes = [...document.querySelectorAll('main > .scene')];
  const life = document.querySelector('#life');
  let ticking = false, lastY = scrollY, velocity = 0;
  function update() {
    ticking = false;
    const vh = innerHeight, y = scrollY;
    velocity = lerp(velocity, y - lastY, 0.2); lastY = y;
    let dark = 0, weight = 0, pause = 0;
    for (const s of scenes) {
      const r = s.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 2) continue;
      const enter = clamp((vh - r.top) / vh), leave = clamp(-r.top / vh);
      const p = r.height > vh ? clamp(-r.top / (r.height - vh)) : enter;
      s.style.setProperty('--enter', enter.toFixed(4));
      s.style.setProperty('--leave', leave.toFixed(4));
      s.style.setProperty('--p', p.toFixed(4));
      if (s === cover) {
        const split = clamp(p / .32), zoom = clamp((p - .2) / .7);
        s.style.setProperty('--split', split.toFixed(4));
        s.style.setProperty('--zoom', zoom.toFixed(4));
      }
      // 화면 가운데 띠(35–65%)와 겹치는 비율로 밤/낮을 섞는다.
      const overlap = Math.max(0, Math.min(r.bottom, vh * 0.65) - Math.max(r.top, vh * 0.35));
      if (overlap > 0) {
        weight += overlap;
        dark += overlap * (s.classList.contains('night') ? 1 : 0);
        if (s.classList.contains('pause')) pause = Math.max(pause, Math.sin(Math.PI * p));
      }
    }
    const t = weight ? dark / weight : 0;
    root.style.setProperty('--night', t.toFixed(3));
    root.style.setProperty('--wf-blur', (pause * 3.2).toFixed(2) + 'px');
    // 단어 줄 흐름: 스크롤 위치 + 스크롤 속도(잔상처럼 살짝 더 밀린다)
    for (const row of rows) {
      if (!row.width) continue;
      let x = ((y + velocity * 6) * row.speed + row.offset) % row.width;
      if (x > 0) x -= row.width;
      const tf = `translate3d(${x.toFixed(1)}px,0,0)`;
      row.els[0].style.transform = tf; row.els[1].style.transform = tf;
    }
    // 블러: 위는 스크롤할수록, 아래는 남은 스크롤이 있을 때
    const maxY = document.documentElement.scrollHeight - vh;
    let topV = clamp(y / (vh * 0.5));
    const lr = life?.getBoundingClientRect();
    if (lr && lr.top <= 1 && lr.bottom >= vh - 1 && life.dataset.phase !== '10') topV *= 0.3; // 좌측 상단 맵을 가리지 않는다
    veils[0].style.opacity = topV.toFixed(3);
    veils[1].style.opacity = clamp((maxY - y) / (vh * 0.25)).toFixed(3);
  }
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', request, { passive: true });
  // 관성 스크롤 중에는 속도 잔상이 줄어드는 과정까지 그린다.
  (function idle() { if (Math.abs(velocity) > 0.3) request(); requestAnimationFrame(idle); })();
  update();

  /* 들어올 때 한 번 일어나는 연출: 그래프가 자라고 숫자가 세어진다 */
  function countUp(el) {
    if (el.dataset.counted) return;
    el.dataset.counted = '1';
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) if (/\d/.test(walker.currentNode.textContent)) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      const original = node.textContent, started = performance.now(), dur = reduced ? 0 : 1300;
      const frame = now => {
        const t = dur ? clamp((now - started) / dur) : 1, e = 1 - Math.pow(1 - t, 3);
        node.textContent = original.replace(/\d+(\.\d+)?/g, m => { const d = (m.split('.')[1] || '').length; return (parseFloat(m) * e).toFixed(d); });
        if (t < 1) requestAnimationFrame(frame); else node.textContent = original;
      };
      requestAnimationFrame(frame);
    });
  }
  const io = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('is-in');
      if (e.target.matches('.study')) e.target.querySelectorAll('.iso-value, .fraction strong').forEach(countUp);
      io.unobserve(e.target);
    }
  }, { rootMargin: '0px 0px -18% 0px', threshold: 0.2 });
  document.querySelectorAll('.study, .story-coda, .story-aside, .evidence .story-head').forEach(el => { el.classList.add('reveal'); io.observe(el); });

  // 첫 화면 등장
  requestAnimationFrame(() => setTimeout(() => root.classList.add('is-loaded'), 60));
  setTimeout(() => root.classList.add('is-settled'), 2600); // 등장이 끝나면 스크롤 연동 값이 지연 없이 반영되게 한다
})();
