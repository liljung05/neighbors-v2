/* 픽셀 사람들(허브).
   - 신체장애가 보이는 사람들(휠체어, 흰 지팡이, 팔 없음, 팔다리 없음, 한쪽 다리와 목발, 의족) 사이에 멀쩡해 보이는 네 사람(강박장애·우울증·ADHD·사회불안장애).
   - 커서는 빨간 원. 원 안에서는 배경만 빨개지고, 멀쩡해 보이는 사람에게 대면 실루엣 안에 병명이 떠오른다.
   - 병명이 있는 사람을 누르면: 다른 사람은 멈추고, 그 사람만 정면으로 돌아서고, 원이 0.5초 만에 화면을 덮는다.
   - 모두 보고 나면: 다른 사람들은 픽셀로 흩어져 사라지고, 멀쩡해 보이는 넷만 가운데로 모여 똑바로 정면을 본다.
   모든 사람은 저해상도 캔버스에 그린 뒤 픽셀 그대로 키운다(경계선은 반투명 없이 0/1로 자른다). */
window.CROWD = (() => {
  'use strict';
  const RED = '#d4001a';
  const ILLS = [
    { id: 'ocd', name: '강박장애', en: 'OBSESSIVE-COMPULSIVE DISORDER' },
    { id: 'dep', name: '우울증', en: 'DEPRESSION' },
    { id: 'adhd', name: 'ADHD', en: 'ADHD' },
    { id: 'social', name: '사회불안장애', en: 'SOCIAL ANXIETY DISORDER' }
  ];
  const FW = 34, FH = 48, FOOT = FH - 3;
  const tmp = document.createElement('canvas'), tc = tmp.getContext('2d', { willReadFrequently: true });
  tmp.width = FW; tmp.height = FH;
  const low = document.createElement('canvas'), lc = low.getContext('2d');
  const wl = document.createElement('canvas'), wc = wl.getContext('2d');
  let cv, c, cap, W = 0, H = 0, dpr = 1, P = 4, LW = 0, LH = 0, figs = [], raf = 0, t0 = 0, lastT = 0;
  let band = null, mouse = { x: -999, y: -999, on: false }, hot = null, mode = 'off', pick = null, zoom = null, resolveShow = null, seen = new Set();
  const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const easeIn = x => x * x * x;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  function rnd(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

  /* ── 그리기 도구(사람 하나 = 34×48칸, 발끝이 (0,0), +x가 바라보는 쪽) ── */
  let g = tc;
  const seg = (x1, y1, x2, y2, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  const dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  const ring = (x, y, r, w) => { g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); };
  function limb(x, y, a1, a2, l1, l2, w) {
    const ex = x + Math.sin(a1) * l1, ey = y + Math.cos(a1) * l1;
    seg(x, y, ex, ey, w);
    if (l2 <= 0) return [ex, ey];
    const hx = ex + Math.sin(a2) * l2, hy = ey + Math.cos(a2) * l2;
    seg(ex, ey, hx, hy, w * .92);
    return [hx, hy];
  }
  /* 서 있는(걷는) 사람. o: {bob, lean, hx(엉덩이 x), head:[dx,dy], legs:[[a1,a2,l1,l2]|null ×2], arms:[[a1,a2]|null ×2]} */
  function person(o) {
    const by = o.bob || 0, hx = o.hx || 0, lean = o.lean || 0;
    const hip = [hx, -17 + by], sh = [hx + Math.sin(lean) * 11, -28.5 + by];
    (o.legs || []).forEach((L, i) => { if (L) limb(hip[0] + (i ? .6 : -.6), hip[1], L[0], L[1], L[2] ?? 8.6, L[3] ?? 8.6, 2.7); if (L && (L[3] ?? 8.6) > 0 && !L[4]) { const a = L[0], b = L[1], l1 = L[2] ?? 8.6, l2 = L[3] ?? 8.6; const fx = hip[0] + Math.sin(a) * l1 + Math.sin(b) * l2, fy = hip[1] + Math.cos(a) * l1 + Math.cos(b) * l2; seg(fx - .4, fy - .3, fx + 2.2, fy - .3, 1.6); } });
    seg(hip[0], hip[1] - 1, sh[0], sh[1] + 1.5, 6.4);
    seg(hip[0] - .2, hip[1] - 4, sh[0] - .2, sh[1] + 2.5, 7.2);
    const hd = o.head || [0, 0];
    seg(sh[0], sh[1], sh[0] + Math.sin(lean) * 2 + hd[0] * .5, sh[1] - 2.5 + hd[1] * .5, 2.6);
    dot(sh[0] + Math.sin(lean) * 3.6 + hd[0], sh[1] - 5.6 + hd[1], 3.5);
    (o.arms || []).forEach(A => { if (A) limb(sh[0], sh[1] + 1, A[0], A[1], A[2] ?? 6.6, A[3] ?? 6.4, 2.2); });
    return { hip, sh };
  }
  /* 정면 */
  function front(o) {
    const by = o.bob || 0, sway = o.sway || 0;
    seg(-1.7, -17 + by, -1.9 + sway, -.6, 2.8); seg(1.7, -17 + by, 1.9 + sway, -.6, 2.8);
    seg(-2.6, -.6, -1.2, -.6, 1.6); seg(1.2, -.6, 2.6, -.6, 1.6);
    seg(0, -18 + by, 0, -27 + by, 7.6);
    seg(-3.4, -27.8 + by, 3.4, -27.8 + by, 2.2);
    const ax = o.armOut || 0;
    seg(-4.4, -27 + by, -5.2 - ax, -14.5 + by, 2.2); seg(4.4, -27 + by, 5.2 + ax, -14.5 + by, 2.2);
    seg(0, -28 + by, 0, -31 + by, 2.6);
    dot(o.hdx || 0, -34.2 + by + (o.hdy || 0), 3.5);
  }
  function chair(roll, x0 = 0) {
    const cx = x0 - 1, cy = -7.2;
    ring(cx, cy, 6.6, 1.7);
    for (let k = 0; k < 2; k++) { const a = roll + k * Math.PI / 2; seg(cx - Math.cos(a) * 6, cy - Math.sin(a) * 6, cx + Math.cos(a) * 6, cy + Math.sin(a) * 6, 1.05); }
    seg(x0 - 5, -12, x0 + 5.5, -12, 2); seg(x0 - 5.4, -12, x0 - 6.3, -23, 1.6); seg(x0 - 6.3, -23, x0 - 8.6, -22.6, 1.4);
    seg(x0 + 5, -12, x0 + 7, -3.4, 1.3); seg(x0 + 6.5, -3.2, x0 + 9, -3.2, 1.3); dot(x0 + 7.4, -1.6, 1.5);
  }

  /* ── 사람 종류별 몸짓 ── */
  const TYPES = {
    wheel(f, t) {
      const w = t * f.sp, push = Math.sin(w), x0 = Math.sin(w * .5) * 1.2;
      chair(-w * 1.1 + x0 * .4, x0);
      const hip = [x0 - 1, -13.5];
      seg(hip[0], hip[1], hip[0] + 6, hip[1] + .2, 3); seg(hip[0] + 6, hip[1] + .2, hip[0] + 7, -4.2, 2.6); seg(hip[0] + 6.6, -4, hip[0] + 9, -4, 1.6);
      const lean = .12 + push * .1, sh = [hip[0] + Math.sin(lean) * 11, -24.5];
      seg(hip[0], hip[1], sh[0], sh[1] + 1, 6.4); seg(hip[0] - .2, hip[1] - 3, sh[0], sh[1] + 2.5, 7.2);
      seg(sh[0], sh[1], sh[0] + .6, sh[1] - 2.4, 2.6); dot(sh[0] + 1, sh[1] - 5.4, 3.5);
      const a = -1.6 + push * .9, rx = x0 - 1 + Math.cos(a) * 6.8, ry = -7.2 + Math.sin(a) * 6.8;
      const ex = (sh[0] + rx) / 2 - 1.6, ey = (sh[1] + ry) / 2 + .6;
      seg(sh[0], sh[1] + 1, ex, ey, 2.2); seg(ex, ey, rx, ry, 2);
    },
    cane(f, t) {
      const w = t * f.sp, s = Math.sin(w), c2 = Math.cos(w);
      const step = (ph) => { const v = Math.sin(w + ph); return [v * .32, v * .32 - .28 * Math.max(0, Math.cos(w + ph))]; };
      const r = person({ bob: -Math.abs(c2) * .5, lean: .04, head: [.3, -.3], legs: [step(0), step(Math.PI)], arms: [[-s * .25, -s * .25 + .25], [.7, 1.25, 6.4, 5.4]] });
      const hx = r.sh[0] + Math.sin(.7) * 6.4 + Math.sin(1.25) * 5.4, hy = r.sh[1] + 1 + Math.cos(.7) * 6.4 + Math.cos(1.25) * 5.4;
      const tip = 10.5 + Math.sin(w * 2) * 2.8, lift = Math.max(0, Math.sin(w * 2 + 1)) * 1.6;
      seg(hx, hy, tip, -lift, 1.1);
    },
    noarm(f, t) {
      const w = t * f.sp, s = Math.sin(w);
      person({ bob: -Math.abs(Math.cos(w)) * .45, lean: .03, legs: [[s * .26, s * .26 - .2 * Math.max(0, Math.cos(w))], [-s * .26, -s * .26 - .2 * Math.max(0, -Math.cos(w))]], arms: [] });
      seg(-1.6, -27, 1.8, -27, 4.6);
    },
    stump(f, t) {
      const w = t * f.sp, rock = Math.sin(w) * .1;
      chair(0, 0);
      const hip = [-1, -13.4], sh = [hip[0] + Math.sin(rock + .05) * 10, -23.8];
      seg(hip[0], hip[1], sh[0], sh[1] + 1, 6.6); seg(hip[0] - .2, hip[1] - 2.6, sh[0], sh[1] + 2.4, 7.4);
      seg(hip[0] - .5, hip[1] + .4, hip[0] + 2.6, hip[1] + .6, 3.6);
      seg(sh[0] - 2.2, sh[1] + 1.2, sh[0] + 2.2, sh[1] + 1.2, 3.6);
      seg(sh[0], sh[1], sh[0] + .4, sh[1] - 2.4, 2.6); dot(sh[0] + Math.sin(rock) * 2 + .6, sh[1] - 5.4, 3.5);
    },
    crutch(f, t) {
      const w = t * f.sp, ph = (Math.sin(w) + 1) / 2, bob = -Math.max(0, Math.sin(w)) * 1.2;
      const r = person({ bob, lean: .1, legs: [[-.08 + ph * .12, -.06 + ph * .12], [.35, .5, 4.2, 0, 1]], arms: [[.35, .5, 6.4, 5.4], [.42, .55, 6.4, 5.4]] });
      const tip = 6 + (ph - .5) * 5;
      seg(r.sh[0] - .4, r.sh[1] + 2.6, tip - 1, 0, 1.2); seg(r.sh[0] + .3, r.sh[1] + 2.6, tip + .6, 0, 1.2);
      seg(r.sh[0] - 1.6, r.sh[1] + 2.6, r.sh[0] + 1.8, r.sh[1] + 2.6, 1.2);
    },
    prost(f, t) {
      const w = t * f.sp, s = Math.sin(w), lim = Math.max(0, s) * .6;
      person({ bob: -lim, lean: .05 - lim * .05, legs: [[s * .24, s * .24 - .2 * Math.max(0, Math.cos(w))], [-s * .24, -s * .24, 8.6, 0, 1]], arms: [[-s * .3, -s * .3 + .2], [s * .3, s * .3 + .2]] });
      const hx = .6, hy = -17 - lim, a = -s * .24, kx = hx + Math.sin(a) * 8.6, ky = hy + Math.cos(a) * 8.6;
      seg(kx, ky, kx + Math.sin(a) * 1.4, ky + 2, 2.4);
      seg(kx + Math.sin(a) * 1.4, ky + 2, kx + Math.sin(a) * 8.2, ky + 8.4, .9);
      seg(kx + Math.sin(a) * 8.2 - .6, ky + 8.4, kx + Math.sin(a) * 8.2 + 2.2, ky + 8.4, 1.5);
    },
    /* 멀쩡해 보이는 사람: 서 있다. 병마다 아주 작은 버릇 */
    norm(f, t) {
      const b = Math.sin(t * 1.6 + f.ph) * .25;
      if (f.ill === 'ocd') { const tap = Math.max(0, Math.sin(t * 9)) * .22, fid = Math.sin(t * 7) * .25; person({ bob: b, legs: [[.04, .04 - tap, 8.6, 8.6], [-.04, -.04]], arms: [[.35 + fid * .3, 1.4 + fid], [.3, 1.3 - fid]] }); }
      else if (f.ill === 'dep') { const br = Math.sin(t * .9 + f.ph) * .3; person({ bob: br * .5, lean: .1, head: [1.4, 1.3 + br * .3], legs: [[0, 0], [0, 0]], arms: [[.02, .02], [-.02, 0]] }); }
      else if (f.ill === 'adhd') { const sh = Math.sin(t * 2.6 + f.ph), q = Math.sin(t * 4.4) * .2; person({ bob: b, hx: sh * .7, lean: sh * .04, legs: [[.08 + sh * .05, .06], [-.1 + sh * .05, -.08]], arms: [[q, q + .2], [-q * .8, -q * .8 + .3]] }); }
      else if (f.ill === 'social') { const tr = Math.sin(t * 23) * .12; person({ bob: b * .4, lean: .06, hx: tr, head: [.6, .9], legs: [[.03 + tr * .2, .03], [-.03, -.03 - tr * .2]], arms: [[.02, .3], [-.02, .3]] }); }
      else person({ bob: b, legs: [[.03, .03], [-.03, -.03]], arms: [[.04, .08], [-.04, 0]] });
    },
    normFront(f, t, still) {
      const b = still ? 0 : Math.sin(t * 1.6 + f.ph) * .25;
      if (still) return front({});
      if (f.ill === 'dep') front({ bob: b, hdy: 1 });
      else if (f.ill === 'adhd') front({ bob: b, sway: Math.sin(t * 2.6) * .5, hdx: Math.sin(t * 2.6) * .5 });
      else if (f.ill === 'ocd') front({ bob: b, armOut: Math.abs(Math.sin(t * 7)) * .5 });
      else if (f.ill === 'social') front({ bob: b * .3, hdy: .6, sway: Math.sin(t * 23) * .15 });
      else front({ bob: b });
    }
  };
  const DIS = ['wheel', 'cane', 'noarm', 'stump', 'crutch', 'prost'];

  /* 사람 하나를 FW×FH 마스크로. 경계는 0/1, 사라질 때는 픽셀이 무작위로 빠진다 */
  function render(f, t) {
    tc.setTransform(1, 0, 0, 1, 0, 0); tc.clearRect(0, 0, FW, FH);
    tc.fillStyle = tc.strokeStyle = '#000'; tc.lineCap = 'round'; tc.lineJoin = 'round';
    const turn = f.turn ?? 0, sx = turn > 0 && turn < 1 ? Math.max(.12, Math.abs(1 - turn * 2)) : 1;
    tc.setTransform((f.dir) * sx, 0, 0, 1, FW / 2 + (f.dx || 0), FOOT);
    g = tc;
    if (turn >= .5) TYPES.normFront(f, t, f.still); else TYPES[f.type](f, t);
    const img = tc.getImageData(0, 0, FW, FH), d = img.data, gone = f.gone || 0;
    for (let i = 0, p = 0; i < d.length; i += 4, p++) {
      let on = d[i + 3] > 105;
      if (on && gone > 0) { let h = Math.imul(p ^ f.seed, 2654435761); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; on = (h >>> 0) / 4294967296 > gone; }
      d[i] = d[i + 1] = d[i + 2] = 0; d[i + 3] = on ? 255 : 0;
    }
    f.mc.putImageData(img, 0, 0);
  }

  /* ── 배치 ── */
  function layout() {
    W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const portrait = H > W * 1.05, inBand = !!band && !portrait;
    const AX = inBand ? band[0] * W : 0, AW = inBand ? (band[1] - band[0]) * W : W;
    const cols = inBand ? 3 : portrait ? 4 : W < 1000 ? 5 : 6, rows = inBand ? 5 : portrait ? 5 : 3;
    P = Math.max(2, Math.floor(Math.min(H / (rows * 44 + 26), AW / (cols * 27))));
    LW = Math.ceil(W / P); LH = Math.ceil(H / P); low.width = LW; low.height = LH;
    const R = rnd(29), n = cols * rows, rowH = (LH - 22) / rows, ox = AX / P, aw = AW / P;
    const slots = [];
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const cw = aw / cols, off = (r % 2 ? 1 : -1) * (portrait || inBand ? .1 : .22) * cw;
      slots.push({ x: clamp(Math.round(ox + cw * (k + .5) + off + (R() - .5) * cw * (portrait || inBand ? .12 : .22)), Math.round(ox) + 11, Math.round(ox + aw) - 11), y: Math.round(6 + rowH * (r + 1) - 2 + (R() - .5) * 3), r, k });
    }
    if (figs.length !== slots.length) {
      figs = [];
      // 멀쩡해 보이는 넷: 가장자리를 피해 줄마다 흩어 둔다
      const inner = slots.map((s, i) => i).filter(i => cols <= 3 || (slots[i].k > 0 && slots[i].k < cols - 1));
      const pickN = []; let guard = 0;
      while (pickN.length < 4 && guard++ < 400) { const i = inner[Math.floor(R() * inner.length)]; if (!pickN.some(j => Math.abs(slots[j].r - slots[i].r) + Math.abs(slots[j].k - slots[i].k) < 2)) pickN.push(i); }
      const ills = ['ocd', 'dep', 'adhd', 'social'];
      let di = Math.floor(R() * DIS.length);
      figs = slots.map((s, i) => {
        const nIdx = pickN.indexOf(i), m = document.createElement('canvas'); m.width = FW; m.height = FH;
        const f = { i, dir: R() < .5 ? 1 : -1, ph: R() * 6.28, seed: Math.floor(R() * 1e9), mc: m.getContext('2d'), m, normal: nIdx >= 0 };
        if (f.normal) { f.type = 'norm'; f.ill = ills[nIdx]; f.sp = 1; }
        else { f.type = DIS[di++ % DIS.length]; f.sp = { wheel: 1.5, cane: 2.1, noarm: 2.3, stump: 1.2, crutch: 2.4, prost: 2.2 }[f.type] * (.85 + R() * .3); }
        return f;
      });
    }
    figs.forEach((f, i) => { const s = slots[i % slots.length]; f.hx0 = s.x; f.hy0 = s.y; if (!f.moved) { f.x = s.x; f.y = s.y; } f.row = s.r; });
    figs.sort((a, b) => a.row - b.row);
    if (!figs.__h) { figs.__h = 1; }
    wl.width = FW * P * dpr; wl.height = FH * P * dpr;
  }

  /* 병명으로 채운 실루엣(원 안에서만) */
  const wordCache = {};
  function words(ill) {
    if (wordCache[ill + P + dpr]) return wordCache[ill + P + dpr];
    const name = ILLS.find(x => x.id === ill).name, cvw = document.createElement('canvas'), w = FW * P * dpr, h = FH * P * dpr;
    cvw.width = w; cvw.height = h; const x = cvw.getContext('2d');
    // 몸통을 따라 세로로 한 글자씩. 실루엣 폭에 맞춰 크게(읽히게)
    const fs = Math.round(P * 5.2 * dpr); x.font = `900 ${fs}px "Noto Sans KR",sans-serif`; x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'center';
    const chars = [...name.replace(/\s/g, '')], step = fs * .96;
    for (let k = 0, y = h - 3 * P * dpr - step * .5; y > -step; k++, y -= step) { const ch = chars[(chars.length - 1 - (k % chars.length))]; x.save(); x.translate(w / 2, y); x.scale(.82, 1); x.fillText(ch, 0, 0); x.restore(); }
    return (wordCache[ill + P + dpr] = cvw);
  }

  function drawCheck(x, y, s) {
    const B = ['......#', '.....##', '#...##.', '##.##..', '.###...', '..#....'];
    c.fillStyle = RED;
    B.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') c.fillRect(Math.round(x + (i - 3.5) * s), Math.round(y + (j - 6) * s), Math.ceil(s), Math.ceil(s)); }));
  }

  /* ── 매 프레임 ── */
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const t = (now - t0) / 1000, dt = Math.min(.05, t - lastT); lastT = t;
    lc.clearRect(0, 0, LW, LH);
    for (const f of figs) {
      if ((f.gone || 0) >= 1) continue;
      const tt = f.frozen != null ? f.frozen : t + f.ph;
      render(f, tt);
      lc.drawImage(f.m, Math.round(f.x - FW / 2), Math.round(f.y - FOOT));
    }
    // 카메라(클로즈업)
    let cam = 1, cx = 0, cy = 0, rr = R(), mx = mouse.x, my = mouse.y;
    if (zoom) {
      const p = clamp((now - zoom.t) / zoom.ms, 0, 1), e = easeIn(p);
      cx = zoom.fx; cy = zoom.fy; cam = 1 + e * 5;
      mx = zoom.mx + (zoom.fx - zoom.mx) * ease(Math.min(1, p * 1.6)); my = zoom.my + (zoom.fy - zoom.my) * ease(Math.min(1, p * 1.6));
      rr = R() + e * Math.hypot(W, H);
      if (p >= 1 && !zoom.done) { zoom.done = true; zoom.res(); }
    }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);
    c.save();
    if (cam !== 1) { c.translate(cx, cy); c.scale(cam, cam); c.translate(-cx, -cy); }
    c.imageSmoothingEnabled = false;
    c.drawImage(low, 0, 0, LW * P, LH * P);
    for (const f of figs) if (seen.has(f.ill) && !(f.gone > 0)) drawCheck(f.x * P, (f.y - 40) * P, Math.max(2, P * .9));
    c.restore();
    if ((mouse.on || zoom) && mode !== 'finale') {
      c.save(); c.beginPath(); c.arc(mx, my, rr, 0, Math.PI * 2); c.clip();
      c.fillStyle = RED; c.fillRect(0, 0, W, H);
      if (cam !== 1) { c.translate(cx, cy); c.scale(cam, cam); c.translate(-cx, -cy); }
      c.imageSmoothingEnabled = false;
      c.drawImage(low, 0, 0, LW * P, LH * P);
      for (const f of figs) {
        if (!f.ill || (f.gone || 0) > 0) continue;
        const bx = (Math.round(f.x - FW / 2)) * P, by = (Math.round(f.y - FOOT)) * P;
        if (!zoom && Math.hypot(clamp(mx, bx, bx + FW * P) - mx, clamp(my, by, by + FH * P) - my) > rr) continue;
        if (zoom && f !== pick) continue;
        wc.setTransform(1, 0, 0, 1, 0, 0); wc.globalCompositeOperation = 'source-over'; wc.clearRect(0, 0, wl.width, wl.height);
        wc.drawImage(words(f.ill), 0, 0); wc.globalCompositeOperation = 'destination-in'; wc.imageSmoothingEnabled = false;
        wc.drawImage(f.m, 0, 0, wl.width, wl.height);
        c.drawImage(wl, bx, by, FW * P, FH * P);
      }
      c.restore();
    }
    hover(mx, my, rr);
    step(dt);
  }
  const R = () => clamp(Math.min(W, H) * .1, 44, 96);
  function figAt(x, y, pad) {
    let best = null, bd = 1e9;
    for (const f of figs) {
      if ((f.gone || 0) > 0) continue;
      const fx = f.x * P, top = (f.y - 40) * P, bot = f.y * P, dx = Math.abs(x - fx), dy = y < top ? top - y : y > bot ? y - bot : 0;
      const d = Math.hypot(Math.max(0, dx - 6 * P), dy);
      if (d < pad && d + dx * .01 < bd) { bd = d + dx * .01; best = f; }
    }
    return best;
  }
  function hover(mx, my, rr) {
    if (mode !== 'hub' || !mouse.on) { if (hot) hot = null; cv.style.cursor = mode === 'hub' ? 'none' : 'default'; return; }
    const f = figAt(mx, my, rr * .55), h = f && f.normal ? f : null;
    if (h !== hot) { hot = h; if (h) SFX.blip(h.ill ? 880 : 440); }
    cv.style.cursor = 'none';
  }
  /* 가운데로 모이기 등 이동 */
  function step(dt) {
    for (const f of figs) if (f.go) {
      const p = clamp((performance.now() - f.go.t) / f.go.ms, 0, 1), e = ease(p);
      f.x = f.go.x0 + (f.go.x1 - f.go.x0) * e; f.y = f.go.y0 + (f.go.y1 - f.go.y0) * e;
      if (p >= 1) f.go = null;
    }
  }

  /* ── 입력 ── */
  let downAt = null;
  function bind() {
    cv.addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; });
    cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') mouse.on = false; });
    cv.addEventListener('pointerdown', e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; downAt = [e.clientX, e.clientY]; });
    cv.addEventListener('pointerup', e => {
      if (mode !== 'hub' || !downAt) return;
      const moved = Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]); downAt = null;
      if (moved > 14 && e.pointerType !== 'mouse') return;
      const f = figAt(e.clientX, e.clientY, R() * .55);
      if (f && f.ill && !seen.has(f.ill)) choose(f);
      else if (f && f.normal) { SFX.thud(.25); }
    });
    addEventListener('keydown', e => {
      if (mode !== 'hub') return;
      const idx = ['1', '2', '3', '4'].indexOf(e.key);
      if (idx >= 0) { const f = figs.find(x => x.ill === ILLS[idx].id); if (f && !seen.has(f.ill)) { mouse.x = f.x * P; mouse.y = (f.y - 18) * P; mouse.on = true; choose(f); } }
    });
    addEventListener('resize', () => { if (mode !== 'off') layout(); });
  }

  async function choose(f) {
    mode = 'pick'; pick = f; hot = null;
    const t = (performance.now() - t0) / 1000;
    figs.forEach(o => { if (o !== f) o.frozen = t + o.ph; });
    SFX.tick();
    // 정면으로 돌아선다
    const t1 = performance.now();
    await new Promise(res => { const k = now => { const p = clamp((now - t1) / 260, 0, 1); f.turn = p; p < 1 ? requestAnimationFrame(k) : res(); }; requestAnimationFrame(k); });
    await new Promise(r => setTimeout(r, 260));
    SFX.whoosh(.5);
    await new Promise(res => { zoom = { t: performance.now(), ms: 500, fx: f.x * P, fy: (f.y - 19) * P, mx: mouse.on ? mouse.x : f.x * P, my: mouse.on ? mouse.y : (f.y - 19) * P, res }; });
    mode = 'off';
    const r = resolveShow; resolveShow = null; r && r(ILLS.find(x => x.id === f.ill));
  }

  function mount(canvas, caption) {
    cv = canvas; c = cv.getContext('2d'); cap = caption; bind();
  }
  function start() {
    if (!raf) { t0 = performance.now() - (lastT * 1000 || 0); raf = requestAnimationFrame(frame); }
  }
  function stop() { cancelAnimationFrame(raf); raf = 0; mode = 'off'; }
  /* 허브를 보여 주고, 고른 병을 돌려준다 */
  function show(checked, opt = {}) {
    seen = new Set(checked || []); band = opt.band || null;
    layout();
    zoom = null; pick = null; hot = null;
    figs.forEach(f => { f.frozen = null; f.turn = 0; f.still = false; });
    if (cap) cap.innerHTML = `원을 사람에게 가져다 대 보세요 <b>${seen.size} / ${ILLS.length}</b>`;
    mode = 'hub'; start();
    return new Promise(res => { resolveShow = res; });
  }
  /* 다 보고 난 뒤: 넷만 남아 정면 */
  async function finale(opt = {}) {
    seen = new Set(ILLS.map(x => x.id)); band = opt.band || band;
    layout(); zoom = null; pick = null; mode = 'finale'; mouse.on = false;
    figs.forEach(f => { f.frozen = null; f.turn = 0; });
    if (cap) cap.innerHTML = '';
    start();
    const wait = ms => new Promise(r => setTimeout(r, ms));
    await wait(700);
    SFX.stat(1.1, .35);
    const neighbor = figs.find(f => !f.normal);
    const t1 = performance.now();
    await new Promise(res => { const k = now => { const p = clamp((now - t1) / 1100, 0, 1); figs.forEach(f => { if (!f.normal && f !== neighbor) f.gone = p; }); p < 1 ? requestAnimationFrame(k) : res(); }; requestAnimationFrame(k); });
    await wait(500);
    const group = figs.filter(f => f.normal).sort((a,b) => a.x-b.x);
    group.splice(2,0,neighbor);
    const gap = Math.min(LW / 5, 34);
    group.forEach((f, i) => { f.moved = true; f.go = { t: performance.now(), ms: 1300, x0: f.x, y0: f.y, x1: Math.round(LW / 2 + (i - 2) * gap), y1: Math.round(LH * .66) }; });
    await wait(1500);
    seen = new Set();
    await wait(400);
    group.forEach(f => { f.turn = 1; f.still = true; f.frozen = 0; });
    SFX.thud(1);
    await wait(1100);
    const fx=neighbor.x*P, fy=(neighbor.y-23)*P;
    await new Promise(res => { zoom={t:performance.now(),ms:1450,fx,fy,mx:fx,my:fy,res}; });
    await wait(1100);
  }
  function reset() { figs = []; seen = new Set(); }
  return { mount, show, finale, stop, reset, ILLS, get figs() { return figs.map(f => ({ ill: f.ill, normal: f.normal, type: f.type, x: f.x * P, y: (f.y - 18) * P })); } };
})();
