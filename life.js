/* 10–24: 질환 막대 탐색(호버·클릭·자동 전환)과 선택 질환의 스크롤 서사.
   좌표계는 Figma 프레임과 같은 1920×1080. 데이터 길이(발병·지연)는 어떤 연출에서도 공통 축의 비율을 유지한다. */
(() => {
  'use strict';
  const section = document.querySelector('#life');
  if (!section) return;
  const NS = 'http://www.w3.org/2000/svg';
  const DOMAINS = window.NEIGHBORS_DOMAINS;
  const $ = s => section.querySelector(s);
  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (parent) parent.append(n);
    return n;
  };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * (3 - 2 * t);
  const settings = () => window.getStorySettings?.() || {};
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches || settings().motion === false;
  const ms = (key, fallback) => reduced() ? 0 : (settings()[key] ?? fallback);
  const records = () => window.getNeighborsData?.() || window.NEIGHBORS_DATA;

  /* ---------- 질환별 형태: 편집자가 구성한 추상 윤곽(측정값 아님).
     위·아래 윤곽과 중심선 이동을 t(0–1)의 함수로 정의하고, 양 끝은 막대 두께로 모여 회색 띠와 이어진다.
     같은 표본 수를 쓰므로 막대 → 형태 → 축소가 경로 보간으로 연속 변형된다. ---------- */
  const noise = (i, seed) => { const v = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453; return v - Math.floor(v); };
  const hash = (i, seed) => { const v = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return v - Math.floor(v); };
  const sn = (x, seed = 0) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return (hash(i, seed) + (hash(i + 1, seed) - hash(i, seed)) * u) * 2 - 1; };
  const bump = (t, c, k) => Math.exp(-Math.pow((t - c) * k, 2));
  const tri = x => 1 - Math.abs(((x % 1) + 1) % 1 * 2 - 1);
  const spike = (t, c, w) => Math.pow(Math.max(0, 1 - Math.abs(t - c) / w), 1.3);
  const TAU = Math.PI * 2;
  // [위, 아래, 중심 이동] · 양수는 바깥쪽(중심 이동은 아래쪽), 음수는 막대보다 안으로 오그라듦
  const PROFILES = {
    worry:    { f: (t, z) => { const r = .62 + .38 * sn(t * 5, z); return [.42 + .26 * Math.sin(t * TAU * 9) * r + .2 * sn(t * 21, z + 1), .42 + .26 * Math.sin(t * TAU * 9 + 1.7) * r + .2 * sn(t * 21, z + 2), .06 * sn(t * 3, z + 3)]; } },
    defiant:  { sharp: true, f: (t, z) => [.08 + .95 * Math.pow(tri(t * 6.5 + .15 * sn(t * 3, z)), 3.2), .05 + .8 * Math.pow(tri(t * 5.5 + .4), 3.2), .1 * sn(t * 4, z + 5)] },
    scatter:  { f: (t, z) => [.15 + .5 * Math.max(-.25, sn(t * 17, z)) + .25 * Math.max(0, sn(t * 41, z + 7)), .15 + .5 * Math.max(-.25, sn(t * 19, z + 9)) + .25 * Math.max(0, sn(t * 37, z + 8)), .3 * sn(t * 9, z + 3)] },
    encounter:{ f: t => { const b = bump(t, .62, 7.5); return [-.3 + 1.35 * b, -.3 + 1.35 * b, 0]; } },
    burst:    { sharp: true, f: (t, z) => { const env = Math.max(.12, bump(t, .56, 4.2) + .35 * bump(t, .3, 9)); const r = .75 + .25 * sn(t * 40, z); return [-.12 + 1.25 * env * Math.pow(tri(t * 46), 1.6) * r, -.12 + 1.15 * env * Math.pow(tri(t * 46 + .5), 1.6) * r, 0]; } },
    pulse:    { f: t => { const k = Math.pow(Math.max(0, Math.sin(t * TAU * 2.5)), 3) * (.45 + .6 * t); return [-.1 + k, -.1 + k, 0]; } },
    corridor: { f: t => { const k = .95 * Math.max(bump(t, .12, 8), bump(t, .88, 8)) - .42 * bump(t, .5, 2.6); return [k, k, 0]; } },
    weekly:   { f: t => { const k = .05 + .7 * Math.pow(Math.abs(Math.sin(t * Math.PI * 7)), 4); return [k, k, 0]; } },
    shrink:   { f: (t, z) => [-.16 - .14 * t + .08 * sn(t * 26, z), -.12 - .1 * t + .08 * sn(t * 26, z + 4), .06 * t] },
    apart:    { f: t => { const k = .85 * Math.max(bump(t, .27, 5.2), bump(t, .74, 5.2)) - .48 * bump(t, .505, 13); return [k, k, 0]; } },
    ramp:     { f: t => { const k = -.2 + 1.05 * Math.pow(t, 1.6); return [k, k, 0]; } },
    tremor:   { f: t => { const k = .3 + .16 * Math.sin(t * TAU * 31) + .18 * Math.sin(t * TAU * 1.5); return [k, .3 + .16 * Math.sin(t * TAU * 31 + 2) + .18 * Math.sin(t * TAU * 1.5), 0]; } },
    swing:    { f: t => { const m = Math.sin(t * TAU * 1.15 - .35); return [.28 + .42 * Math.max(0, -m), .28 + .42 * Math.max(0, m), .78 * m]; } },
    attack:   { sharp: true, f: (t, z) => { const k = [.22, .5, .78].reduce((m, c) => Math.max(m, t >= c ? Math.exp(-(t - c) * 22) : Math.exp(-(c - t) * 140)), 0); return [-.12 + 1.15 * k, -.12 + 1.05 * k, .05 * sn(t * 4, z)]; } },
    heavy:    { f: t => { const sag = Math.sin(Math.PI * Math.pow(t, .8)); return [-.16 - .1 * sag, .12 + .32 * sag, .55 * sag]; } },
    intrusion:{ sharp: true, f: (t, z) => { const hits = [.18, .36, .44, .63, .81, .9]; let u = 0, d = 0; hits.forEach((c, i) => { const k = spike(t, c + .02 * sn(i, z), .018); if (i % 2) u = Math.max(u, k); else d = Math.max(d, k); }); return [.05 + 1.2 * u, .05 + 1.1 * d, 0]; } }
  };
  const TABLE = 241, cache = new Map();
  function shapeOf(d) {
    const key = d.id + d.profile + (d.sds || []).join();
    if (cache.has(key)) return cache.get(key);
    const spec = PROFILES[d.profile] || PROFILES.heavy, seed = [...d.id].reduce((a, c) => a + c.charCodeAt(0), 0) % 97;
    const mean = d.sds ? d.sds.reduce((a, b) => a + b, 0) / 4 : 4;
    const gain = .72 + .5 * clamp(mean / 6.2, 0, 1); // 생활 방해 평균이 높을수록 형태의 진폭이 커진다(편집 규칙).
    const table = Array.from({ length: TABLE }, (_, i) => spec.f(i / (TABLE - 1), seed).map(v => v * gain));
    const peak = Math.max(...table.map(([u, dn, m]) => Math.max(u, dn) + Math.abs(m)), .2);
    const shape = { table, peak, sharp: !!spec.sharp, minU: Math.min(...table.map(r => r[0])), minD: Math.min(...table.map(r => r[1])) };
    cache.set(key, shape);
    return shape;
  }
  const sampleAt = (shape, t) => {
    const x = clamp(t) * (TABLE - 1), i = Math.min(TABLE - 2, Math.floor(x)), f = x - i, a = shape.table[i], b = shape.table[i + 1];
    return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)];
  };
  const envelope = t => Math.pow(Math.sin(Math.PI * clamp(t)), .55);
  function curve(points, sharp) {
    if (sharp) return points.map(([x, y]) => `L${x.toFixed(1)} ${y.toFixed(1)}`).join('');
    let out = '';
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[Math.max(0, i - 1)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(points.length - 1, i + 2)];
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      out += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return out;
  }
  // x~x+w 구간에 t∈[ta,tb] 부분의 형태를 그린다. 반환: 경로와 세로 범위.
  function shapePath(x, w, cy, base, wave, shape, ta = 0, tb = 1, n = 120, floor = 0) {
    if (shape.sharp) n = Math.round(n * 3 * Math.max(.25, tb - ta));
    const top = [], bot = [];
    let minY = Infinity, maxY = -Infinity;
    for (let j = 0; j <= n; j++) {
      const t = lerp(ta, tb, j / n), [u, dn, m] = sampleAt(shape, t), e = envelope(t) * wave;
      const k = clamp(floor / 300), mid = cy + m * e * (1 - .65 * k), min = base * .05 + 1.5;
      // 사진 조각일 때(k>0): 가장 얇은 곳이 floor가 되도록 바깥으로 밀어내되 굴곡은 그대로 둔다.
      const hu = lerp(base / 2 + u * e, floor + (u - shape.minU) * e * .85, k), hd = lerp(base / 2 + dn * e, floor + (dn - shape.minD) * e * .85, k);
      const y0 = mid - Math.max(min, hu), y1 = mid + Math.max(min, hd);
      const X = x + w * j / n;
      top.push([X, y0]); bot.push([X, y1]);
      minY = Math.min(minY, y0); maxY = Math.max(maxY, y1);
    }
    bot.reverse();
    const d = `M${top[0][0].toFixed(1)} ${top[0][1].toFixed(1)}` + curve(top, shape.sharp) + `L${bot[0][0].toFixed(1)} ${bot[0][1].toFixed(1)}` + curve(bot, shape.sharp) + 'Z';
    return { d, minY, maxY };
  }
  const rectPath = (x, w, cy, h) => `M${x.toFixed(1)} ${(cy - h / 2).toFixed(1)}H${(x + w).toFixed(1)}V${(cy + h / 2).toFixed(1)}H${x.toFixed(1)}Z`;

  /* ---------- DOM ---------- */
  const svg = $('.life-svg'), world = $('.life-world');
  const rowsG = $('.life-rows'), hero = $('.life-hero'), wings = [...section.querySelectorAll('.life-wings rect')];
  const wordsG = $('.life-words'), axisG = $('.life-axis'), marks = $('.life-marks'), slicesG = $('.life-slices');
  const mapButton = $('.life-map'), track = $('.life-track'), live = $('.life-live');
  const defs = el('defs', {}, svg);
  const slices = DOMAINS.map((_, k) => {
    const clip = el('clipPath', { id: 'life-slice-' + k }, defs);
    const clipPath = el('path', {}, clip);
    const g = el('g', { 'clip-path': `url(#life-slice-${k})` }, slicesG);
    const fill = el('rect', {}, g);
    const image = el('image', { preserveAspectRatio: 'xMidYMid slice' }, g);
    const label = el('text', { class: 'life-slice-label', 'text-anchor': 'middle' }, slicesG);
    return { clipPath, g, fill, image, label };
  });
  const focusWord = el('text', { class: 'life-focus-word', 'text-anchor': 'middle', 'dominant-baseline': 'middle' }, slicesG);
  const axisTicks = Array.from({ length: 9 }, (_, k) => {
    const g = el('g', {}, axisG);
    el('line', { y1: -14, y2: -4 }, g);
    const t = el('text', { 'text-anchor': 'middle' }, g);
    t.textContent = k * 10;
    return g;
  });
  const markOnset = el('g', {}, marks), markHelp = el('g', {}, marks);
  el('line', {}, markOnset); el('text', { 'text-anchor': 'start' }, markOnset);
  el('path', {}, markHelp); el('text', { 'text-anchor': 'middle' }, markHelp);

  /* ---------- 기하 상태 ---------- */
  const AX0 = 400, AXP = 14; // 0–80세 축: x = 400 + 나이 × 14 (Figma 14번 프레임)
  const rowBox = (d, i, mode) => mode === 'map'
    ? { x: AX0 + d.onset * AXP, w: d.delay * AXP, cy: i * 63 + 68, base: 63 } // 맵: 0–80세 축(400–1520)에 맞춘다
    : { x: 691 + (d.onset - 7) * 18.85, w: d.delay * 18.85, cy: i * 67.5 + 33.75, base: 67.5 };
  const BASE = { x: 0, w: 0, cy: 540, base: 60, wave: 0, wingOp: 0, wingH: 46, wingA: AX0, wingB: AX0 + 80 * AXP,
    axX0: AX0, axPx: AXP, axY: 616, axOp: 0, axSize: 24, marks: 0, split: 0, photo: 0, others: 1, grow: 0,
    offY: 0, bg: 0, shapeOp: 1, words: 0, dim: 1, labels: 0 };
  let state = { ...BASE }, current = 0, phase = '10', mode = 'poster', steps = [], tween = 0, token = 0;

  const preview = () => ({ x: 469, w: 1046, cy: 582, base: 290, wave: 0, wingOp: 1, wingH: 290, wingA: -2400, wingB: 4320 });
  const waveState = () => ({ x: 0, w: 1920, cy: 582, base: 290, wave: 230, wingOp: 0, wingH: 290, wingA: -2400, wingB: 4320, words: 0 });
  const timeline = d => ({ x: AX0 + d.onset * AXP, w: d.delay * AXP, cy: 540, base: 46, wave: 46, wingOp: 1, wingH: 46,
    wingA: AX0, wingB: AX0 + 80 * AXP, axX0: AX0, axPx: AXP, axY: 616, axSize: 24, words: 0 });

  function buildSteps(d) {
    const t14 = { ...BASE, ...timeline(d), axOp: 1 };
    const t15 = { ...t14, cy: 330, axY: 520, marks: 1 }; // 축 눈금은 ‘첫 도움까지’ 괄호 아래에 둔다
    const out = [{ ...t14, hint: 1 }, { ...t15, t15: 1 }];
    if (d.sds) {
      const z = clamp(1015 / (d.delay * AXP), 1.6, 9) * AXP; // 확대해도 눈금을 함께 보여 비율을 유지한다.
      const centre = d.onset + d.delay / 2, x0 = 960 - centre * z;
      const zoom = { ...t15, marks: 0, x: x0 + d.onset * z, w: d.delay * z, cy: 572, base: 150, wave: 205,
        wingA: x0, wingB: x0 + 80 * z, wingH: 150, axX0: x0, axPx: z, axY: 960, axSize: 46, axOp: 1 };
      const split = { ...zoom, cy: 514, wave: 420, axOp: 0, split: 1, photo: 1, labels: 1 };
      out.push({ ...zoom }, { ...split }, { ...split, offY: -610, dim: .45, labels: 0, t18: 1 }, { ...split },
        { ...split, bg: 1, others: 0, wingOp: 0, labels: 0 },
        { ...split, bg: 1, others: 0, wingOp: 0, labels: 0, grow: 1 },
        { ...split, bg: 1, others: 0, wingOp: 0, labels: 0, grow: 1, offY: -660, dim: .4, t22: 1 });
    } else {
      out.push({ ...t15, marks: 0, cy: 300, axY: 376, tnote: 1 });
    }
    const last = out[out.length - 1];
    out.push({ ...last, shapeOp: 0, wingOp: 0, axOp: 0, bg: 1, t18: 0, t22: 0, t15: 0, tnote: 0, t23: 1 },
      { ...last, shapeOp: 0, wingOp: 0, axOp: 0, bg: 1, t18: 0, t22: 0, t15: 0, tnote: 0, t24: 1 });
    return out.map(s => ({ ...BASE, t15: 0, t18: 0, t22: 0, t23: 0, t24: 0, tnote: 0, hint: 0, ...s }));
  }

  /* ---------- 그리기 ---------- */
  function shares(d) {
    const total = d.sds.reduce((a, b) => a + b, 0);
    let acc = 0;
    return d.sds.map(v => { const a = acc; acc += v / total; return [a, acc]; });
  }
  const focusIndex = d => d.sds ? d.sds.indexOf(Math.max(...d.sds)) : 0;
  function tint(hex, k) {
    const n = parseInt(hex.slice(1), 16), c = [n >> 16, n >> 8 & 255, n & 255];
    const mix = k >= 0 ? c.map(v => v + (255 - v) * k) : c.map(v => v * (1 + k));
    return `rgb(${mix.map(Math.round).join(',')})`;
  }
  // 작은 화면에서는 SVG 속 글자가 화면 기준 최소 크기 아래로 줄지 않게 키운다.
  let textScale = 1;
  const measure = () => { const w = svg.getBoundingClientRect().width || 1920; textScale = clamp(12.5 / (24 * w / 1920), 1, 3.2); section.style.setProperty('--life-ts', textScale.toFixed(3)); };
  addEventListener('resize', measure);
  // 사진 파일 규칙: assets/photos/{질환id}-{work|home|social|close}.jpg. 없으면 색면으로 대신한다.
  const PHOTO_KEYS = ['work', 'home', 'social', 'close'], missing = new Set();
  slices.forEach(sl => sl.image.addEventListener('error', () => { missing.add(sl.image.getAttribute('href')); sl.image.style.display = 'none'; }));
  function render(s) {
    state = s;
    const d = records()[current], shape = shapeOf(d);
    section.style.setProperty('--life-bg', s.bg);
    world.setAttribute('transform', `translate(0 ${s.offY.toFixed(1)})`);
    world.style.opacity = s.dim;
    // 회색 날개: 축(또는 화면) 중 색 구간을 제외한 부분
    const left = [s.wingA, Math.max(0, s.x - s.wingA)], right = [s.x + s.w, Math.max(0, s.wingB - s.x - s.w)];
    [left, right].forEach(([x, w], k) => {
      wings[k].setAttribute('x', x); wings[k].setAttribute('width', w);
      wings[k].setAttribute('y', s.cy - s.wingH / 2); wings[k].setAttribute('height', s.wingH);
      wings[k].style.opacity = s.wingOp * s.shapeOp;
    });
    hero.setAttribute('d', shapePath(s.x, s.w, s.cy, s.base, s.wave, shape).d);
    hero.style.opacity = s.shapeOp * (1 - s.photo);
    // 생활영역 조각: 형태를 점수 비율로 나누고 각 조각을 이미지(없으면 색면)로 채운다.
    const hasSds = !!d.sds;
    slicesG.style.display = hasSds && s.photo > 0 ? '' : 'none';
    if (hasSds && s.photo > 0) {
      const parts = shares(d), f = focusIndex(d), gap = 22 * s.split * (1 - s.grow);
      const peak = Math.max(.2, Math.max(...shape.table.map(r => Math.max(r[0] - shape.minU, r[1] - shape.minD)))), cap = w => Math.min(w, (520 - 300) / (peak * .85)); // 화면 높이 안에 머물게 한다.
      const labelY = Math.min(1010, s.cy + 300 + cap(s.wave) * peak * .85 + 40);
      parts.forEach(([a, b], k) => {
        const sl = slices[k], isFocus = k === f;
        let xa = s.x + s.w * a + (k - 1.5) * gap, xb = s.x + s.w * b + (k - 1.5) * gap;
        let ta = a, tb = b, wave = cap(s.wave), cy = s.cy;
        if (isFocus && s.grow > 0) {
          const g = smooth(s.grow);
          ta = lerp(a, 0, g); tb = lerp(b, 1, g);
          xa = lerp(xa, 470, g); xb = lerp(xb, 1450, g); wave = lerp(wave, cap(470), g); cy = lerp(cy, 520, g);
          focusWord.setAttribute('x', 960); focusWord.setAttribute('y', 540);
        }
        const part = shapePath(xa, xb - xa, cy, s.base, wave, shape, ta, tb, 60, 300 * s.photo); // 사진이 보이도록 최소 두께를 보장한다
        sl.clipPath.setAttribute('d', part.d);
        const box = { x: xa, y: part.minY, width: Math.max(1, xb - xa), height: Math.max(1, part.maxY - part.minY) };
        for (const node of [sl.fill, sl.image]) for (const [key, val] of Object.entries(box)) node.setAttribute(key, val);
        sl.fill.setAttribute('fill', tint(d.color, [0, .28, -.22, .5][k]));
        const src = d.photos?.[k] || `assets/photos/${d.id}-${PHOTO_KEYS[k]}.jpg`;
        if (!missing.has(src)) { if (sl.image.getAttribute('href') !== src) sl.image.setAttribute('href', src); sl.image.style.display = ''; }
        else sl.image.style.display = 'none';
        sl.g.style.opacity = s.photo * s.shapeOp * (isFocus ? 1 : s.others);
        sl.label.setAttribute('x', (xa + xb) / 2); sl.label.setAttribute('y', labelY);
        sl.label.innerHTML = `<tspan x="${((xa + xb) / 2).toFixed(1)}">${DOMAINS[k]}</tspan><tspan x="${((xa + xb) / 2).toFixed(1)}" dy="1.15em">${d.sds[k].toFixed(1)}</tspan>`;
        sl.label.style.opacity = s.labels * (isFocus ? 1 : s.others);
        if (isFocus) { focusWord.textContent = DOMAINS[k]; focusWord.style.opacity = d.photos?.[k] ? 0 : smooth(s.grow) * s.shapeOp; }
      });
    }
    // 축
    axisG.style.opacity = s.axOp * s.shapeOp;
    axisTicks.forEach((g, k) => {
      g.setAttribute('transform', `translate(${(s.axX0 + k * 10 * s.axPx).toFixed(1)} ${s.axY.toFixed(1)})`);
      g.querySelector('text').style.fontSize = s.axSize * Math.min(textScale, s.axSize > 30 ? 1.8 : 3.2) + 'px';
    });
    // 15번 주석: 발병 시점과 첫 도움까지의 간격
    marks.style.opacity = s.marks * s.shapeOp;
    const top = s.cy - s.base / 2 - s.wave - 22;
    const [l1, t1] = markOnset.children, [p2, t2] = markHelp.children;
    l1.setAttribute('x1', s.x); l1.setAttribute('x2', s.x); l1.setAttribute('y1', top - 36); l1.setAttribute('y2', s.cy + s.base / 2);
    t1.setAttribute('x', s.x + 10); t1.setAttribute('y', top - 18); t1.textContent = `첫 발병 ${d.onset}세`;
    p2.setAttribute('d', `M${s.x} ${s.cy + s.base / 2 + 96}V${s.cy + s.base / 2 + 110}H${s.x + s.w}V${s.cy + s.base / 2 + 96}`);
    t2.setAttribute('x', s.x + s.w / 2); t2.setAttribute('y', s.cy + s.base / 2 + 146); t2.textContent = `첫 도움까지 ${d.delay}년`;
    wordsG.style.opacity = s.words;
    for (const key of ['t15', 't18', 't22', 't23', 't24', 'tnote', 'hint']) {
      const node = section.querySelector('.life-' + key);
      if (node) { const o = s[key] ?? 0; node.style.opacity = o; node.style.visibility = o > .02 ? 'visible' : 'hidden'; node.style.translate = `0 ${((1 - o) * 26).toFixed(1)}px`; node.style.filter = o < .98 ? `blur(${((1 - o) * 6).toFixed(1)}px)` : ''; }
    }
  }
  function animate(target, duration, done) {
    cancelAnimationFrame(tween);
    const from = { ...state }, began = performance.now(), my = token;
    const frame = now => {
      if (my !== token) return;
      const t = duration ? clamp((now - began) / duration) : 1, e = smooth(t), s = {};
      for (const k of Object.keys({ ...from, ...target })) {
        const a = from[k] ?? target[k] ?? 0, b = target[k] ?? a;
        s[k] = typeof a === 'number' ? lerp(a, b, e) : b;
      }
      render(s);
      if (t < 1) tween = requestAnimationFrame(frame); else done?.();
    };
    tween = requestAnimationFrame(frame);
  }

  /* ---------- 탐색 단계 10–14 ---------- */
  const rowPaths = [];
  function buildRows() {
    rowsG.replaceChildren(); rowPaths.length = 0;
    records().forEach((d, i) => {
      const p = el('path', { role: 'button', tabindex: 0, 'aria-label': `${d.name}: 첫 발병 ${d.onset}세, 첫 도움까지 ${d.delay}년` }, rowsG);
      p.addEventListener('pointerenter', () => { if (phase === '10' || phase === 'map' || (phase === '11' && i !== current)) peek(i); });
      p.addEventListener('pointerleave', () => unpeek(i));
      p.addEventListener('focus', () => { if (phase === '10' || phase === 'map') peek(i); });
      p.addEventListener('blur', () => unpeek(i));
      p.addEventListener('click', e => { e.stopPropagation(); if (phase === '10' || phase === 'map' || (phase === '11' && i !== current)) choose(i); });
      p.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (phase === '10' || phase === 'map') choose(i, true); }
        if (['ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); rowPaths[(i + (e.key === 'ArrowDown' ? 1 : rowPaths.length - 1)) % rowPaths.length].focus(); }
      });
      p.style.setProperty('--r', i);
      rowPaths.push(p);
    });
    drawRows();
    // 좌측 상단 맵: 같은 데이터로 그린 축소 막대
    const mini = mapButton.querySelector('svg');
    mini.replaceChildren();
    records().forEach((d, i) => { const b = rowBox(d, i, 'poster'); el('rect', { x: b.x - 640, y: b.cy - b.base / 2, width: b.w, height: b.base + .5 }, mini); });
  }
  // 11·12에서 색 막대 위아래로 갈라지는 검은 막대 조각, 13에서 맵으로 합쳐진다.
  const echoClipUp = el('clipPath', { id: 'life-echo-up' }, defs), echoClipDown = el('clipPath', { id: 'life-echo-down' }, defs);
  el('rect', { x: -2000, y: -2000, width: 6000, height: 2437 }, echoClipUp);
  el('rect', { x: -2000, y: 727, width: 6000, height: 3000 }, echoClipDown);
  const echoUp = el('g', { class: 'life-echo up' }), echoDown = el('g', { class: 'life-echo down' });
  const echoUpInner = el('g', { 'clip-path': 'url(#life-echo-up)' }, echoUp), echoDownInner = el('g', { 'clip-path': 'url(#life-echo-down)' }, echoDown);
  world.insertBefore(echoUp, rowsG); world.insertBefore(echoDown, rowsG);
  const S = .1679;
  section.style.setProperty('--life-to-map', `translate(${(100.5 - 640 * S).toFixed(2)}px, ${(66 + 2 * S).toFixed(2)}px) scale(${S})`);
  const mapTracks = el('g', { class: 'life-map-tracks', 'aria-hidden': 'true' });
  world.insertBefore(mapTracks, rowsG);
  function drawRows() {
    echoUpInner.replaceChildren(); echoDownInner.replaceChildren(); mapTracks.replaceChildren();
    if (mode === 'map') records().forEach((d, i) => { const b = rowBox(d, i, 'map'); el('rect', { x: AX0, y: b.cy - b.base / 2, width: 80 * AXP, height: b.base }, mapTracks); });
    records().forEach((d, i) => {
      const b = rowBox(d, i, mode);
      rowPaths[i].setAttribute('d', rectPath(b.x, b.w, b.cy, b.base));
      for (const g of [echoUpInner, echoDownInner]) el('rect', { x: b.x, y: b.cy - b.base / 2, width: b.w, height: b.base + .5 }, g);
    });
  }
  // 10: 막대에 커서를 올리면 그 막대만 질환 색으로 물들고 이름이 붙는다(클릭 전 미리보기).
  const peekLabel = el('text', { class: 'life-peek', 'dominant-baseline': 'middle' }, world);
  function peek(i) {
    section.classList.add('has-peeked');
    const d = records()[i], b = rowBox(d, i, mode);
    const dim = phase === '10' || phase === 'map';
    rowPaths.forEach((p, k) => { p.style.fill = k === i ? d.color : ''; p.style.opacity = dim ? (k === i ? 1 : .55) : ''; });
    peekLabel.textContent = `${d.onset}–${d.onset + d.delay}`;
    peekLabel.setAttribute('x', b.x + b.w / 2); peekLabel.setAttribute('y', b.cy - b.base / 2 - 14);
    peekLabel.style.opacity = phase === 'map' ? 1 : 0; // 맵에서만 '발병–첫 도움' 나이를 띄운다
  }
  function unpeek(i) {
    if (i !== undefined && rowPaths[i]) rowPaths[i].style.fill = '';
    rowPaths.forEach(p => { p.style.fill = ''; p.style.opacity = ''; });
    peekLabel.style.opacity = 0;
  }
  function setPhase(next) {
    if (next !== '10' && next !== 'map' && next !== '11') unpeek();
    if (next === '13' || next === '10' || next === 'map') splitRows(-1);
    if (next === '13') { // 지금 막대 묶음의 크기를 좌측 상단 맵 칸(76,66,163×182)에 맞춰 줄여 넣는다
      const box = rowsG.getBBox(), sc = Math.min(163 / box.width, 182 / box.height);
      const tx = 76 + (163 - box.width * sc) / 2 - box.x * sc, ty = 66 + (182 - box.height * sc) / 2 - box.y * sc;
      section.style.setProperty('--life-to-map', `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${sc.toFixed(4)})`);
    }
    phase = next;
    section.dataset.phase = next;
    section.dataset.mode = mode;
    rowPaths.forEach((p, i) => p.setAttribute('tabindex', next === '10' || next === 'map' ? 0 : -1));
    hero.setAttribute('tabindex', next === '11' ? 0 : -1);
    const touch = matchMedia('(hover: none)').matches;
    $('.life-prompt').textContent = next === '10' || next === 'map' ? (touch ? '막대를 눌러 질환을 고르세요' : '막대에 커서를 올리면 질환이, 누르면 펼쳐집니다')
      : next === '11' ? '색 막대를 누르면 시간이 펼쳐집니다 · 바깥을 누르면 돌아갑니다' : '';
  }
  function placeWords(d) {
    wordsG.replaceChildren();
    const list = d.words.split(/\s+/).slice(0, 30);
    const dark = ['#9c9f57'].includes(d.color.toLowerCase());
    list.forEach((word, j) => {
      const col = j % 6, row = Math.floor(j / 6), n = noise(j, current + 3);
      const m = noise(j + 40, current + 9);
      const t = el('text', { x: 520 + 944 * (col + .2 + .6 * n) / 6, y: 437 + 290 * ((row + col * 2 + current) % 5 + .45 + .5 * m) / 5, 'text-anchor': 'middle' }, wordsG);
      t.textContent = word;
      t.style.fill = dark ? '#fff' : '#fff';
    });
  }
  // 선택한 막대가 제자리에서 커지며 띠가 되고, 그 위 막대들은 띠 위로, 아래 막대들은 띠 아래로 밀려난다.
  const BAND_TOP = 437, BAND_BOTTOM = 727;
  function splitRows(i) {
    records().forEach((d, k) => {
      const p = rowPaths[k];
      p.classList.toggle('is-selected', k === i);
      if (i < 0) { p.style.transform = ''; return; }
      const b = rowBox(records()[i], i, mode), top = b.cy - b.base / 2, bottom = b.cy + b.base / 2;
      const dy = k < i ? BAND_TOP - top : k > i ? BAND_BOTTOM - bottom : 0;
      p.style.transform = `translate(0px, ${dy.toFixed(1)}px)`;
    });
  }
  function choose(i, keyboard = false) {
    token++; armed = false;
    current = i;
    const d = records()[i];
    hero.style.fill = d.color;
    placeWords(d);
    const switching = phase === '11';
    unpeek();
    splitRows(i);
    const from = switching ? { ...state, words: 0 } : { ...BASE, ...rowBox(d, i, mode), wingOp: 0 };
    render(from);
    setPhase('11');
    live.textContent = `${d.name}. 색 막대를 누르면 첫 발병부터 첫 도움까지의 시간을 볼 수 있습니다.`;
    animate({ ...from, ...preview() }, ms('hoverMs', 520), () => animate({ ...state, words: 1 }, ms('hoverMs', 520) * .7));
    if (keyboard) hero.focus({ preventScroll: true });
  }
  function reveal() {
    if (phase !== '11') return;
    const my = ++token, d = records()[current], morph = ms('morphMs', 1100);
    setPhase('12');
    animate({ ...state, words: 0, ...waveState() }, morph, () => {
      setTimeout(() => {
        if (my !== token) return;
        setPhase('13');
        animate({ ...state, ...timeline(d) }, morph, () => {
          setTimeout(() => {
            if (my !== token) return;
            steps = buildSteps(d);
            fillTexts(d);
            animate(steps[0], ms('morphMs', 1100) * .6, () => {
              setPhase('14');
              track.style.height = (steps.length - 1) * 100 + 'svh';
              buildDots(d);
              live.textContent = `${d.name}. 첫 발병 나이 중앙값 ${d.onset}세, 첫 도움까지 걸린 기간 중앙값 ${d.delay}년. 아래로 스크롤하면 이어집니다.`;
            });
          }, reduced() ? 0 : 650);
        });
      }, reduced() ? 0 : 420);
    });
  }
  function overview(nextMode = mode) {
    token++; cancelAnimationFrame(tween);
    mode = nextMode;
    track.style.height = '0px';
    steps = [];
    render({ ...BASE, shapeOp: 0 });
    drawRows();
    setPhase(mode === 'map' ? 'map' : '10');
    live.textContent = '전체 질환 막대. 막대를 고르면 해당 질환의 시간을 볼 수 있습니다.';
  }
  // 11: 커서가 색 막대에 한 번 들어온 뒤 바깥으로 나가면 바로 10으로 돌아간다.
  let armed = false;
  hero.addEventListener('pointerenter', () => { if (phase === '11') armed = true; });
  hero.addEventListener('pointerleave', e => {
    return; // 사용자 요청으로 취소: 바깥 클릭이나 Esc로만 돌아간다.
    if (e.relatedTarget?.closest?.('.life-words')) return;
    overview();
  });
  hero.addEventListener('click', e => { e.stopPropagation(); reveal(); });
  hero.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); reveal(); } });
  $('.life-canvas').addEventListener('click', () => { if (phase === '11') overview(); });
  mapButton.addEventListener('click', e => {
    e.stopPropagation();
    // 좌측 상단 맵의 화면 위치를 기억해 두었다가, 큰 막대 묶음이 그 자리에서 가운데로 커지며 나오게 한다(FLIP).
    const toSvg = (x, y) => { const m = svg.getScreenCTM().inverse(); return new DOMPoint(x, y).matrixTransform(m); };
    const rects = [...mapButton.querySelectorAll('rect')].map(r => r.getBoundingClientRect()).filter(r => r.width);
    const from = rects.length ? { l: Math.min(...rects.map(r => r.left)), t: Math.min(...rects.map(r => r.top)), r: Math.max(...rects.map(r => r.right)), b: Math.max(...rects.map(r => r.bottom)) } : null;
    if (window.lenis) window.lenis.scrollTo(section.offsetTop, { immediate: true, force: true }); else window.scrollTo({ top: section.offsetTop, behavior: 'instant' });
    overview('map');
    if (!from || reduced()) return;
    const a = toSvg(from.l, from.t), b = toSvg(from.r, from.b), box = rowsG.getBBox();
    const sc = (b.y - a.y) / box.height;
    rowsG.style.transition = 'none';
    rowsG.style.transformOrigin = '0 0';
    rowsG.style.transform = `translate(${(a.x - box.x * sc).toFixed(1)}px, ${(a.y - box.y * sc).toFixed(1)}px) scale(${sc.toFixed(4)})`;
    rowsG.getBoundingClientRect();
    requestAnimationFrame(() => {
      rowsG.style.transition = `transform ${ms('morphMs', 1100)}ms cubic-bezier(.65,0,.2,1)`;
      rowsG.style.transform = '';
      setTimeout(() => { rowsG.style.transition = ''; rowsG.style.transformOrigin = ''; }, ms('morphMs', 1100) + 50);
    });
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || e.target.closest?.('input,textarea,[contenteditable="true"]')) return;
    const r = section.getBoundingClientRect();
    if (r.top < innerHeight && r.bottom > 0 && (phase === '11' || phase === '12')) overview();
  });

  /* ---------- 장면 목차(오른쪽 점): 지금 위치와 돌아갈 장면 ---------- */
  const nav = $('.life-steps');
  let dots = [];
  function buildDots(d) {
    nav.replaceChildren();
    const names = d.sds ? ['시간', '발병과 지연', '확대', '생활 네 영역', '영향 점수', '네 영역', '가장 큰 영향', '확대', '장면', '맺으며', '끝']
                        : ['시간', '발병과 지연', '자료 없음', '맺으며', '끝'];
    dots = steps.map((_, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.innerHTML = `<span>${names[i] || ''}</span>`;
      b.setAttribute('aria-label', `${i + 1}. ${names[i] || ''}`);
      b.addEventListener('click', () => {
        const y = section.offsetTop + i * innerHeight + (i ? innerHeight * .9 : 0);
        if (window.lenis) window.lenis.scrollTo(y, { duration: 1.2 }); else scrollTo({ top: y, behavior: 'smooth' });
      });
      nav.append(b);
      return b;
    });
  }

  /* ---------- 스크롤 서사 15–24 ---------- */
  function fillTexts(d) {
    const set = (sel, text) => section.querySelectorAll(sel).forEach(n => { n.textContent = text; });
    set('[data-life="name"]', d.name);
    set('[data-life="onset"]', d.onset);
    set('[data-life="delay"]', d.delay);
    const particle = (word, a, b) => { const c = word.charCodeAt(word.length - 1); return (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28) ? a : b; };
    set('[data-life="name-ga"]', `‘${d.name}’${particle(d.name, '이', '가')}`);
    set('[data-life="name-neun"]', `${d.name}${particle(d.name, '은', '는')}`);
    const rows = section.querySelectorAll('.life-sds-row');
    if (d.sds) {
      rows.forEach((row, k) => {
        row.querySelector('dd b').textContent = d.sds[k].toFixed(1);
        row.style.setProperty('--v', d.sds[k] / 10);
        row.classList.toggle('is-max', k === focusIndex(d));
      });
      section.style.setProperty('--life-color', d.color);
      const f = focusIndex(d);
      set('[data-life="focus-domain"]', DOMAINS[f]);
      set('[data-life="focus-value"]', d.sds[f].toFixed(1));
      set('[data-life="scene"]', d.scene || '');
    }
    section.style.setProperty('--life-color', d.color);
  }
  let ticking = false;
  // 스크롤 위치(target)를 따라 장면 진행도(shown)가 부드럽게 쫓아간다. 빠르게 스크롤하거나 스크롤바를 끌어도 장면이 건너뛰지 않는다.
  let shownP = -1, targetP = 0, chasing = false;
  function paintAt(p) {
    const k = Math.min(steps.length - 2, Math.floor(p)), local = p - k;
    const e = smooth(clamp((local - .28) / .62)); // 각 장면에서 잠시 머문 뒤 다음 장면으로 넘어간다.
    const a = steps[k], b = steps[k + 1], s = {};
    for (const key of Object.keys(a)) s[key] = lerp(a[key], b[key] ?? a[key], e);
    render(s);
    section.dataset.step = Math.round(p);
    dots.forEach((d, i) => d.setAttribute('aria-current', i === Math.round(p) ? 'step' : 'false'));
  }
  function chase() {
    if (phase !== '14' || !steps.length) { chasing = false; return; }
    const diff = targetP - shownP;
    shownP = Math.abs(diff) < .002 || reduced() ? targetP : shownP + diff * .2;
    paintAt(shownP);
    if (shownP !== targetP) requestAnimationFrame(chase); else chasing = false;
  }
  function onScroll() {
    ticking = false;
    if (phase !== '14' || !steps.length) { shownP = -1; return; }
    targetP = clamp((scrollY - section.offsetTop) / innerHeight, 0, steps.length - 1);
    if (shownP < 0) shownP = targetP;
    if (!chasing) { chasing = true; requestAnimationFrame(chase); }
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', () => requestAnimationFrame(onScroll));
  window.addEventListener('neighborsdatachange', () => { cache.clear(); buildRows(); overview(mode); });

  measure();
  buildRows();
  overview('poster');
  // 편집 모드·점검용: 특정 질환을 바로 펼친다.
  window.neighborsLife = { choose: i => choose(i), reveal, overview, get phase() { return phase; },
    audit() { // 모든 질환·모든 장면 상태에서 경로가 유한한 값인지 검사
      const bad = [];
      records().forEach((d, i) => {
        current = i;
        const st = [{ ...BASE, ...rowBox(d, i, 'poster') }, { ...BASE, ...preview() }, { ...BASE, ...waveState() }, ...buildSteps(d)];
        st.forEach((s0, k) => { render(s0); const ds = [hero.getAttribute('d'), ...slices.map(x => x.clipPath.getAttribute('d') || '')]; if (ds.some(v => /NaN|Infinity/.test(v))) bad.push(d.name + '#' + k); });
      });
      overview('poster');
      return bad;
    },
    shapeD: (i, x, w, cy, base, wave) => shapePath(x, w, cy, base, wave, shapeOf(records()[i])).d,
    pose(i, st = 'wave') { token++; current = i; hero.style.fill = records()[i].color; render({ ...BASE, ...(st === 'wave' ? waveState() : timeline(records()[i])), axOp: st === 'wave' ? 0 : 1 }); } };
})();
