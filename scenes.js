/* 앞단 근거 장면 — 인터랙션은 ‘우리가 그들에게 하는 행동’이고, 데이터는 그 행동의 물리량이 된다.
   사람은 실제 사진을 오려 쓴다(Pexels, 흑백 처리). 위치·동작은 연출이고, 반지름·수위·가로대 비율만 데이터다.
   4b spotlight : 독자의 커서 = 시선. 어둠 속 실루엣에 빛이 닿으면, 일곱 중 여섯은 얼굴을 가리고 있었다(취재 7명 중 6명).
   ⑤ crowd      : 같은 얼굴의 군중이 물러선다. 빈자리의 반지름 = 다른 장애집단(1) 대비 사회적 배제 승산.
   ⑦ poster     : ‘위험’ 전단을 긁어내면 그 아래 사람 안에 차오른 피해가 드러난다. 빨간 수위 = 범죄 피해 비율.
   ⑨ blame      : 누르고 있으면 진짜 손가락이 그 사람에게 닿고, 몸 안의 DNA 중 고르지 않은 몫(유전율)이 붉어진다. */
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const RED = '#e0453a';
  const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const S = window.neighborsSound || { play() {}, loop() {} };

  /* 실사 조각 */
  const IMG = {};
  const img = n => IMG[n] || (IMG[n] = Object.assign(new Image(), { src: `assets/real/${n}.png?v=1`, decoding: 'async' }));
  const ok = i => i.complete && i.naturalWidth > 0;
  const tintCache = new Map();
  // 같은 모양을 한 가지 색으로(실루엣·빨간 인물)
  function tint(i, color, keep = 0) {
    const key = i.src + color + keep; if (tintCache.has(key)) return tintCache.get(key);
    const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const x = c.getContext('2d');
    x.drawImage(i, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 1 - keep; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
    tintCache.set(key, c); return c;
  }
  // 복사기로 찍은 전단처럼: 밝기 문턱 + 낟알
  function inkify(i) {
    const key = 'ink' + i.src; if (tintCache.has(key)) return tintCache.get(key);
    const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const x = c.getContext('2d'); x.drawImage(i, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height), p = d.data, r = seeded(5);
    for (let k = 0; k < p.length; k += 4) { if (!p[k + 3]) continue; const v = p[k] * .3 + p[k + 1] * .59 + p[k + 2] * .11; const ink = v < 120 + (r() - .5) * 90; p[k] = p[k + 1] = p[k + 2] = ink ? 17 : 230; p[k + 3] = ink ? 255 : 0; }
    x.putImageData(d, 0, 0); tintCache.set(key, c); return c;
  }
  // 이미지를 (cx, 바닥 y)에 높이 h로
  const place = (i, cx, by, h, dir = 1) => { const w = h * (i.width || i.naturalWidth) / (i.height || i.naturalHeight); return { x: cx - w / 2, y: by - h, w, h, dir }; };
  const blit = (c, i, b, alpha = 1) => { c.save(); c.globalAlpha = alpha; if (b.dir < 0) { c.translate(b.x + b.w, b.y); c.scale(-1, 1); c.drawImage(i, 0, 0, b.w, b.h); } else c.drawImage(i, b.x, b.y, b.w, b.h); c.restore(); };

  /* 캔버스 무대 */
  function stage(el, ratio, minH, maxH) {
    const cv = document.createElement('canvas'); cv.className = 'sc-cv'; el.prepend(cv);
    const ctx = cv.getContext('2d'); const st = { cv, ctx, W: 0, H: 0 };
    const fit = () => { const dpr = Math.min(2, devicePixelRatio || 1); st.W = el.clientWidth; st.H = clamp(st.W * ratio, minH, maxH); cv.width = st.W * dpr; cv.height = st.H * dpr; cv.style.height = st.H + 'px'; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); st.onfit && st.onfit(); };
    st.fit = fit; addEventListener('resize', fit); fit();
    st.visible = false; new IntersectionObserver(es => es.forEach(e => { st.visible = e.isIntersecting; st.onvis && st.onvis(st.visible, e); if (st.visible && !st.raf) st.loop && st.loop(); })).observe(el);
    return st;
  }
  const runLoop = (st, draw) => { st.loop = () => { const f = now => { draw(now); st.raf = st.visible ? requestAnimationFrame(f) : 0; }; st.raf = requestAnimationFrame(f); }; };
  const label = (c, txt, x, y, size, color, align = 'center', weight = 700) => { c.save(); c.font = `${weight} ${size}px "Noto Sans KR",sans-serif`; c.fillStyle = color; c.textAlign = align; c.fillText(txt, x, y); c.restore(); };
  const ring = (c, x, y, r, color, dash = [4, 6]) => { c.save(); c.strokeStyle = color; c.setLineDash(dash); c.lineWidth = 1.2; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.stroke(); c.restore(); };
  // 화면을 지나쳐 위로 사라지면(조작하지 않았어도) 결과를 드러낸다
  const onPassed = (el, fn) => new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting && e.boundingClientRect.bottom < 0) fn(); })).observe(el);

  /* ── 4b · 시선(손전등) ── */
  function spotlight(el) {
    const P = [['hide0', '강박장애'], ['hide1', '범불안장애'], ['hide2', '사회불안장애'], ['hide3', '우울장애'], ['hide4', '간헐적 폭발장애'], ['hide5', 'ADHD의 부모'], ['ptsd', 'PTSD']];
    el.innerHTML = `<p class="sc-cap" aria-live="polite">어둠 속에 일곱 사람이 서 있다. 커서(손가락)를 움직여 그들을 비춰 보자.</p>`;
    const st = stage(el, .3, 230, 440); const { cv } = st; el.append(cv);
    cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', '어둠 속 일곱 사람에게 시선(빛)이 닿으면, 여섯은 두 손으로 얼굴을 가리고 있다. PTSD 당사자 한 명만 웃으며 서 있다. 여섯은 남들이 어떻게 볼까를, 한 명은 아무도 권하지 않았다고 답했다.');
    const lit = P.map(() => 0), seen = new Set();
    let px = -999, py = -999, last = 0;
    const move = e => { const b = cv.getBoundingClientRect(); px = e.clientX - b.left; py = e.clientY - b.top; last = performance.now(); };
    cv.addEventListener('pointermove', move); cv.addEventListener('pointerdown', move);
    st.onvis = v => S.loop('whisper', v);
    const cap = el.querySelector('.sc-cap');
    runLoop(st, now => {
      const { ctx: c, W, H } = st, R = clamp(H * .42, 90, 190), slot = W / P.length, hMax = H * .9;
      let lx = px, ly = py;
      if (now - last > 4500) { const t = now / 2800; lx = W * (.5 + .44 * Math.sin(t)); ly = H * .55 + Math.sin(t * 2.3) * H * .1; }
      c.clearRect(0, 0, W, H); c.fillStyle = '#0b0b0a'; c.fillRect(0, 0, W, H);
      const litNow = [];
      P.forEach(([n], i) => {
        const im = img(n); if (!ok(im)) return;
        const cx = slot * (i + .5), hit = Math.hypot(lx - cx, ly - H * .58) < R * .8;
        if (hit && !seen.has(i)) { seen.add(i); S.play('shutter', { rate: .9 + Math.random() * .2 }); if (i < 6) setTimeout(() => S.play('gasp', { vol: .25, rate: .7 + Math.random() * .3 }), 120); }
        lit[i] = lerp(lit[i], hit ? 1 : 0, reduced ? 1 : .1);
        const h = Math.min(hMax, slot * 1.35 * im.naturalHeight / im.naturalWidth), tremble = i < 6 ? lit[i] * Math.sin(now / 38 + i) * 2.2 : 0;
        const b = place(im, cx + tremble, H, h * (1 - lit[i] * (i < 6 ? .05 : 0)));
        blit(c, tint(im, '#3d3d39'), b); // 어둠 속 실루엣
        if (lit[i] > .02) blit(c, im, b, lit[i]); // 빛이 닿으면 실제 얼굴(을 가린 손)
        if (hit) litNow.push([i, cx, Math.abs(lx - cx), b.y]);
      });
      const g = c.createRadialGradient(lx, ly, R * .25, lx, ly, R);
      g.addColorStop(0, 'rgba(11,11,10,0)'); g.addColorStop(1, 'rgba(11,11,10,.78)');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      const say = litNow.sort((a, b) => a[2] - b[2]).slice(0, 1); // 빛 한가운데의 한 사람만 말한다
      say.forEach(([i, cx, , top]) => {
        const tx = clamp(cx, 80, W - 80), ty = Math.max(24, top - 12);
        label(c, i < 6 ? '남들이 어떻게 볼까' : '아무도 권하지 않았다', tx, ty, clamp(W / 52, 13, 20), i < 6 ? RED : '#c9c7c0', 'center', 900);
        label(c, P[i][1], tx, H - 12, clamp(W / 70, 11, 14), '#d7d7d0', 'center', 700);
      });
      if (seen.size >= 3 && now - last < 2400) window.neighborsReader?.act('look', '당신의 시선이 닿자, 일곱 중 여섯이 얼굴을 가렸다.');
      if (seen.size >= 7 && !cap.dataset.done) { cap.dataset.done = 1; cap.innerHTML = '빛이 닿은 곳마다 사람들은 <b>얼굴을 가리고 있었다</b>. 일곱 중 여섯. 한 명은 병이 겉으로 드러나지 않아, 처음부터 아무도 보지 않았다.'; }
    });
  }

  /* ── ⑤ 물러서는 사람들 ── */
  function crowd(el) {
    const MODES = [
      { btn: '다른 장애인이 들어온다', lo: 1, hi: 1, who: '다른 장애인', say: '다른 장애를 가진 사람 곁에서, 사람들은 이만큼 물러선다. 이 거리를 1이라 하자.' },
      { btn: '정신장애인 · 소득·근로·주거', lo: 2, hi: 11, who: '정신장애인', say: '정신장애인 곁에서는 2배에서 최대 11배까지 물러선다. 일자리와 소득, 그리고 집에서.' },
      { btn: '정신장애인 · 관계망·참여·차별', lo: 6, hi: 10, who: '정신장애인', say: '관계망과 사회참여, 차별 경험에서는 6배에서 10배. 곁에 남는 사람이 거의 없다.' }
    ];
    el.innerHTML = `<div class="sc-tabs" role="group" aria-label="누가 들어오나">${MODES.map((m, i) => `<button type="button" data-m="${i}" aria-pressed="false">${m.btn}</button>`).join('')}</div>
      <p class="sc-cap" aria-live="polite">사람들 사이로 누군가 들어온다.</p>`;
    const st = stage(el, .58, 340, 620), { cv } = st;
    cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', '같은 얼굴의 군중 속에 사람이 들어오면 주변 사람들이 물러선다. 빈자리의 반지름은 다른 장애집단을 1로 둘 때의 사회적 배제 승산이다. 정신장애인은 소득·근로·주거에서 2–11배, 관계망·사회참여·차별 경험에서 6–10배.');
    el.querySelector('.sc-tabs').after(cv);
    const rnd = seeded(31);
    let P = [], mode = -1, sx = 0, sy = 0, drag = false, auto = null, enterK = 0;
    const build = () => { const n = st.W < 600 ? 70 : 140; P = Array.from({ length: n }, (_, k) => ({ hx: rnd(), hy: rnd(), u: rnd(), ph: rnd() * 6.28, x: 0, y: 0, w: 0, init: false, im: k % 3, s: .85 + rnd() * .3, dir: rnd() > .5 ? 1 : -1 })); sx = st.W / 2; sy = st.H * .62; };
    st.onfit = build; build();
    const tabs = [...el.querySelectorAll('.sc-tabs button')], cap = el.querySelector('.sc-cap');
    const setMode = (i, byReader) => {
      mode = i; enterK = 0; tabs.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); cap.textContent = MODES[i].say; sx = st.W / 2; sy = st.H * .62;
      if (i > 0) { S.play('gasp', { vol: .4 }); S.loop('murmur', true); setTimeout(() => S.loop('murmur', false), 3500); }
      if (byReader && i > 0) window.neighborsReader?.act('crowd', '정신장애인을 군중 속으로 들여보내자, 사람들은 최대 11배 멀리 물러섰다.');
    };
    tabs.forEach((b, i) => b.addEventListener('click', () => { clearTimeout(auto); setMode(i, true); }));
    new IntersectionObserver((es, io) => es.forEach(e => { if (!e.isIntersecting) return; io.disconnect(); setTimeout(() => setMode(0), 500); auto = setTimeout(() => setMode(1), 4200); }), { threshold: .45 }).observe(el);
    cv.addEventListener('pointerdown', e => { const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; if (mode >= 0 && Math.hypot(x - sx, y - (sy - 40)) < 80) { drag = true; cv.setPointerCapture(e.pointerId); if (mode > 0) window.neighborsReader?.act('crowd', '정신장애인을 데리고 다니자, 사람들은 계속 최대 11배 멀리 물러섰다.'); } });
    cv.addEventListener('pointermove', e => { if (!drag) return; const b = cv.getBoundingClientRect(); sx = clamp(e.clientX - b.left, 30, st.W - 30); sy = clamp(e.clientY - b.top + 40, 90, st.H - 6); });
    cv.addEventListener('pointerup', () => { drag = false; });
    const IM = ['crowd0', 'crowd1', 'crowd2'];
    runLoop(st, now => {
      const { ctx: c, W, H } = st, h = clamp(W / 18, 34, 64), R1 = clamp(H * .07, 22, 44), m = MODES[mode], cy = sy - h * .5;
      enterK = Math.min(1, enterK + .02);
      c.clearRect(0, 0, W, H); c.fillStyle = 'rgba(11,11,10,.94)'; c.fillRect(0, 0, W, H);
      if (m) {
        ring(c, sx, cy, R1, 'rgba(250,249,246,.45)');
        label(c, '다른 장애인 = 1', sx - R1 - 6, cy + 4, 11, 'rgba(250,249,246,.75)', 'right', 500);
        if (m.hi > 1) { ring(c, sx, cy, m.lo * R1, 'rgba(224,69,58,.55)'); ring(c, sx, cy, m.hi * R1, 'rgba(224,69,58,.85)', [2, 5]); const lab = (k, sz, wt) => { const a = -.5, lx = clamp(sx + k * R1 * Math.cos(a) + 6, 8, W - 50), ly = clamp(cy + k * R1 * Math.sin(a), 18, H - 8); label(c, `${k}배`, lx, ly, sz, RED, 'left', wt); }; lab(m.hi, 18, 900); lab(m.lo, 14, 700); }
      }
      P.forEach(p => {
        let tx = p.hx * W, ty = h + p.hy * (H - h);
        tx += Math.sin(now / 2400 + p.ph) * h * .6; ty += Math.cos(now / 3000 + p.ph) * h * .2;
        if (m) { const r = (m.lo + (m.hi - m.lo) * p.u) * R1 * (m.hi > 1 ? 1 : (.9 + .2 * p.u)), dx = tx - sx, dy = (ty - h * .5) - cy, d = Math.hypot(dx, dy) || 1; if (d < r) { tx = sx + dx / d * r; ty = cy + dy / d * r + h * .5; } }
        if (!p.init) { p.x = tx; p.y = ty; p.init = true; }
        const vx = tx - p.x, vy = ty - p.y; p.x += vx * .06; p.y += vy * .06; if (Math.abs(vx) > 1) p.dir = vx > 0 ? 1 : -1; p.w = Math.hypot(vx, vy) > 1 ? p.w + .3 : p.w * .9;
      });
      P.slice().sort((a, b) => a.y - b.y).forEach(p => { const im = img(IM[p.im]); if (!ok(im)) return; const bob = Math.abs(Math.sin(p.w)) * h * .05; blit(c, im, place(im, p.x, p.y - bob, h * p.s * (.75 + .25 * p.y / H), p.dir), .9); });
      if (m) {
        const im = img(mode === 0 ? 'wheel' : 'subject'); if (ok(im)) {
          const yy = lerp(H + h * 2, sy, Math.min(1, enterK * 1.4)), hh = mode === 0 ? h * 1.2 : h * 1.6;
          blit(c, mode === 0 ? im : tint(im, '#c8231c', .35), place(im, sx, yy, hh));
          label(c, m.who, sx, yy - hh - 8, 14, mode === 0 ? '#faf9f6' : RED, 'center', 900);
          if (!drag && enterK >= 1) label(c, '끌어서 옮겨 보기', sx, Math.min(H - 6, yy + 16), 11, 'rgba(250,249,246,.55)', 'center', 500);
        }
      }
    });
  }

  /* ── ⑦ 수배 전단 긁어내기 ── */
  function poster(el) {
    const G = [{ name: '일상 어려움 집단', v: 5.9 }, { name: '차별·회피 집단', v: 7.1 }, { name: '피해·가해 집단', v: 50.1, hot: true }];
    el.innerHTML = `<p class="sc-cap" aria-live="polite">우리가 붙여 온 전단이다. 손가락이나 커서로 긁어서 그 아래를 들여다보자.</p><div class="sc-posters">${G.map((g, i) => `<div class="sc-poster${g.hot ? ' hot' : ''}" data-i="${i}"><canvas class="under"></canvas><canvas class="over"></canvas></div>`).join('')}</div><button type="button" class="sc-btn">전단 모두 걷어내기</button>
      <p class="sc-note">세 집단은 연구가 응답자의 경험을 묶어 나눈 것이다. ‘피해·가해 집단’은 차별, 범죄 피해, 범죄 가해를 함께 많이 겪은 사람들이다.</p>`;
    el.setAttribute('role', 'img'); el.setAttribute('aria-label', '위험하다는 전단 아래의 사람. 지난 1년간 개인 대상 범죄 피해를 겪은 비율: 일상 어려움 집단 5.9%, 차별·회피 집단 7.1%, 피해·가해 집단 50.1%.');
    const cards = [...el.querySelectorAll('.sc-poster')], cap = el.querySelector('.sc-cap'), person = img('poster');
    const done = new Set();
    // 그 사람 안에 차오른 피해(사진의 모양 안에서만 빨갛게)
    const filled = v => { const c = document.createElement('canvas'); c.width = person.naturalWidth; c.height = person.naturalHeight; const x = c.getContext('2d'); x.drawImage(person, 0, 0); x.globalCompositeOperation = 'source-atop'; const top = c.height * (1 - v / 100); x.globalAlpha = .82; x.fillStyle = '#c8231c'; x.fillRect(0, top, c.width, c.height - top); x.globalAlpha = 1; x.fillStyle = 'rgba(0,0,0,.9)'; x.fillRect(0, top - 3, c.width, 6); return c; };
    const draw = () => { if (!ok(person)) return; cards.forEach((card, i) => {
      const g = G[i], W = card.clientWidth, H = W * 1.42, dpr = Math.min(2, devicePixelRatio || 1);
      [...card.querySelectorAll('canvas')].forEach(cv => { cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + 'px'; cv.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0); });
      card.style.height = H + 'px';
      const u = card.querySelector('.under').getContext('2d'), o = card.querySelector('.over').getContext('2d');
      const ph = H * .62, b = place(person, W / 2, H * .82, ph);
      u.fillStyle = '#efece5'; u.fillRect(0, 0, W, H);
      u.drawImage(filled(g.v), b.x, b.y, b.w, b.h);
      label(u, `${g.v}%`, W / 2, H * .13, clamp(W / (g.hot ? 5 : 6.5), 18, 56), g.hot ? '#c8231c' : '#111', 'center', 900);
      label(u, '지난 1년, 범죄 피해', W / 2, H * .885, clamp(W / 16, 10, 15), '#111', 'center', 700);
      label(u, g.name, W / 2, H * .94, clamp(W / 18, 9, 13), '#55554f', 'center', 500);
      if (done.has(i)) { o.clearRect(0, 0, W, H); return; }
      o.fillStyle = '#e6e2d8'; o.fillRect(0, 0, W, H);
      o.fillStyle = '#111'; o.fillRect(W * .06, W * .06, W * .88, H * .17);
      label(o, '위 험', W / 2, W * .06 + H * .13, clamp(W / 5.4, 22, 60), '#e6e2d8', 'center', 900);
      const ink = inkify(person); o.drawImage(ink, b.x, b.y, b.w, b.h);
      label(o, '이 사람을 조심하세요', W / 2, H * .9, clamp(W / 13, 11, 19), '#111', 'center', 900);
      label(o, g.name, W / 2, H * .955, clamp(W / 18, 9, 13), '#55554f', 'center', 500);
    }); };
    person.addEventListener('load', draw); draw(); addEventListener('resize', draw);
    const scratch = (card, x, y) => {
      const i = +card.dataset.i; if (done.has(i)) return;
      const o = card.querySelector('.over').getContext('2d'), W = card.clientWidth;
      o.save(); o.globalCompositeOperation = 'destination-out'; o.beginPath(); o.arc(x, y, clamp(W / 7, 18, 34), 0, 6.283); o.fill(); o.restore();
      card.scratched = (card.scratched || 0) + 1;
      if (card.scratched === 1) S.play('heartbeat', { vol: .35 });
      if (card.scratched > 34) reveal(card, true);
    };
    const reveal = (card, byReader) => { const i = +card.dataset.i; if (done.has(i)) return; done.add(i); card.classList.add('is-open'); setTimeout(draw, 400);
      if (byReader) { S.play('sting', { vol: G[i].hot ? .55 : .3 }); window.neighborsReader?.act('poster', '‘위험’ 전단을 걷어내자, 그 아래에는 범죄의 피해자가 있었다.'); }
      if (done.size === 3) cap.innerHTML = '전단 아래에는 <b>범죄의 피해자</b>가 있었다. 가장 많은 차별을 겪은 집단은 두 명 중 한 명이 지난 1년 사이 범죄 피해를 입었다.'; };
    cards.forEach(card => {
      let down = false;
      const at = e => { const b = card.getBoundingClientRect(); scratch(card, e.clientX - b.left, e.clientY - b.top); };
      card.addEventListener('pointerdown', e => { down = true; at(e); });
      card.addEventListener('pointermove', e => { if (down || e.pointerType === 'mouse') at(e); });
      addEventListener('pointerup', () => { down = false; });
    });
    el.querySelector('.sc-btn').addEventListener('click', () => cards.forEach((c, k) => setTimeout(() => reveal(c, true), k * 250)));
    onPassed(el, () => cards.forEach(c => reveal(c, false)));
  }

  /* ── ⑨ 손가락질 → 몸 안의 DNA ── */
  function blame(el) {
    const R = [['ADHD', 74, 74], ['양극성장애', 60, 85], ['공황장애', 43, 43], ['주요우울장애', 37, 37], ['범불안장애', 32, 32], ['아동기 학대·방임 (불안장애)', 24, 34, 'env']];
    el.innerHTML = `<div class="sc-tabs" role="group" aria-label="질환 고르기">${R.map((r, i) => `<button type="button" data-i="${i}" aria-pressed="${i === 0}">${r[0]}</button>`).join('')}</div>
      <p class="sc-cap" aria-live="polite">‘다 본인 탓’이라고 손가락질해 보자. 화면을 누르고 있으면 손가락이 그 사람에게 닿는다.</p>
      <button type="button" class="sc-btn sc-hold">누르고 있기 · 탓하기</button>`;
    const st = stage(el, .52, 330, 580), { cv } = st;
    el.querySelector('.sc-tabs').after(cv);
    cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', '손가락질당한 사람의 몸 안에서, 본인이 고르지 않은 몫이 붉게 드러난다. 유전율 ADHD 74%, 양극성장애 60–85%, 공황장애 43%, 주요우울장애 37%, 범불안장애 32%. 불안장애 중 아동기 학대·방임에 기인한 몫 24%.');
    let sel = 0, hold = false, p = 0, rev = 0, phase = 0, touched = false, beat = null, pressed = false;
    const cap = el.querySelector('.sc-cap'), tabs = [...el.querySelectorAll('.sc-tabs button')];
    tabs.forEach((b, i) => b.addEventListener('click', () => { sel = i; rev = 0; touched = false; tabs.forEach((x, k) => x.setAttribute('aria-pressed', String(k === i))); }));
    const on = e => { hold = true; pressed = true; e?.preventDefault?.(); if (!beat) beat = S.play('heartbeat', { vol: .55 }); }, off = () => { hold = false; if (beat) { beat.pause(); beat = null; } };
    cv.addEventListener('pointerdown', on); const hb = el.querySelector('.sc-hold'); hb.addEventListener('pointerdown', on);
    addEventListener('pointerup', off); addEventListener('pointercancel', off);
    hb.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); on(); } }); hb.addEventListener('keyup', off);
    onPassed(el, () => { if (!rev) { p = 1; rev = 1; touched = true; } });
    const tgt = img('target'), hand = img('hand');
    const off2 = document.createElement('canvas'), ox = off2.getContext('2d');
    runLoop(st, now => {
      const { ctx: c, W, H } = st, r = R[sel];
      p = clamp(p + (hold ? .02 : -.012));
      if (p >= .999 && !touched) { touched = true; S.play('sting', { vol: .5 }); }
      if (p >= .999 || touched && rev) rev = Math.min(1, rev + .016);
      phase += .02;
      c.clearRect(0, 0, W, H); c.fillStyle = 'rgba(11,11,10,.94)'; c.fillRect(0, 0, W, H);
      if (!ok(tgt) || !ok(hand)) return;
      const th = H * .94, b = place(tgt, W * .74, H, th);
      blit(c, tint(tgt, '#0b0b0a', .55), b); // 어둡게 가라앉은 실제 사람
      // 몸 안의 나선: 사람 모양 안에만(20 가로대 = 5%씩)
      const dpr = Math.min(2, devicePixelRatio || 1);
      off2.width = Math.ceil(b.w * dpr); off2.height = Math.ceil(b.h * dpr); ox.setTransform(dpr, 0, 0, dpr, 0, 0); ox.clearRect(0, 0, b.w, b.h);
      const N = 20, cx = b.w / 2, A = b.w * .2, y0 = b.h * .03, y1 = b.h * .97;
      for (let j = 0; j < N; j++) {
        const y = lerp(y0, y1, (j + .5) / N), a = phase + j * .55, x1 = cx + A * Math.sin(a), x2 = cx - A * Math.sin(a);
        const share = (j + 1) * 5, isOn = share <= r[1] * rev + .01, isRange = !isOn && share <= r[2] * rev + .01 && r[2] > r[1];
        ox.strokeStyle = isOn ? (r[3] ? '#e0a33a' : RED) : isRange ? 'rgba(224,69,58,.6)' : 'rgba(250,249,246,.22)';
        ox.lineWidth = isOn ? Math.max(4, b.w * .03) : 2.4; ox.setLineDash(isRange ? [3, 3] : []); ox.beginPath(); ox.moveTo(x1, y); ox.lineTo(x2, y); ox.stroke();
      }
      ox.setLineDash([]); ox.strokeStyle = 'rgba(250,249,246,.6)'; ox.lineWidth = 1.6;
      [1, -1].forEach(sg => { ox.beginPath(); for (let k = 0; k <= 80; k++) { const y = lerp(y0, y1, k / 80), a = phase + (k / 80 * N - .5) * .55; const x = cx + sg * A * Math.sin(a); k ? ox.lineTo(x, y) : ox.moveTo(x, y); } ox.stroke(); });
      ox.globalCompositeOperation = 'destination-in'; ox.drawImage(tgt, 0, 0, b.w, b.h); ox.globalCompositeOperation = 'source-over';
      c.drawImage(off2, b.x, b.y, b.w, b.h);
      // 진짜 손가락: 손끝(그림의 오른쪽 위)이 tip에 오도록
      const tipX = lerp(W * .2, b.x + b.w * .42, p), tipY = b.y + b.h * .3, hw = Math.max(tipX + 8, clamp(W * .4, 200, 560)), hh = clamp(W * .4, 200, 560) * hand.naturalHeight / hand.naturalWidth;
      const shake = hold && p < 1 ? Math.sin(now / 30) * 1.5 : 0;
      c.drawImage(hand, tipX - hw, tipY - hh * .06 + shake, hw, hh);
      if (p < .05 && !rev) label(c, '“다 본인 탓이에요.”', W * .05, H * .2, clamp(W / 30, 15, 26), '#c9c7c0', 'left', 900);
      if (rev > 0) {
        c.save(); c.globalAlpha = rev;
        label(c, r[1] === r[2] ? `${Math.round(r[1] * rev)}%` : `${Math.round(r[1] * rev)}–${Math.round(r[2] * rev)}%`, W * .05, H * .74, clamp(W / 9, 34, 96), r[3] ? '#e0a33a' : RED, 'left', 900);
        label(c, r[3] ? '불안장애 중 아동기 학대·방임에 기인한 몫' : `${r[0]} · 유전으로 설명되는 몫`, W * .05, H * .74 + clamp(W / 30, 16, 28), clamp(W / 50, 12, 16), '#d7d7d0', 'left', 700);
        label(c, '스스로 고르지 않은 것', W * .05, H * .74 + clamp(W / 30, 16, 28) + 22, clamp(W / 60, 11, 14), '#8a8a84', 'left', 500);
        c.restore();
        if (rev >= 1 && pressed) window.neighborsReader?.act('blame', '‘다 본인 탓’이라며 손가락질한 그 사람 안에, 스스로 고르지 않은 몫이 있었다.');
        if (rev >= 1 && !cap.dataset.done) { cap.dataset.done = 1; cap.innerHTML = '손가락이 닿은 그 사람 안에는, <b>스스로 고르지 않은 몫</b>이 이만큼 있었다. 다른 질환도 눌러 보자.'; }
      }
    });
  }

  const map = { spotlight, crowd, poster, blame };
  document.querySelectorAll('[data-scene]').forEach(el => map[el.dataset.scene]?.(el));
})();
