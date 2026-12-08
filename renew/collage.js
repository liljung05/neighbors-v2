/* 타이포 콜라주(에반게리온 타이틀 카드 방식) — 캔버스로 그린다.
   - 모든 글자는 ‘잉크 상자’(글자가 실제로 칠해진 영역)를 재서, 칸에 위·아래·좌·우 빈틈 없이 꽉 차게 늘인다.
     그래서 칸과 칸 사이 간격이 화면 전체에서 똑같고, 줄의 왼쪽·오른쪽 끝이 정확히 맞는다.
   - 가로 화면: 오른쪽 끝에 화면 높이를 다 쓰는 가장 큰 단어(세로), 왼쪽에 줄을 쌓는다.
   - 한 줄 = 칸 여러 개. 칸은 큰 단어 하나, 또는 같은 폭으로 맞춘 작은 단어 2–4개 묶음.
   - 한글·한자·가나는 극굵은 명조(Noto Serif KR/JP/SC 900), 영문은 눌린 굵은 세리프(Noto Serif 900).
   - 색은 한 가지(잉크)만. 흐리게 하거나 회색을 섞지 않는다.
   - 질감: 잉크를 흐리게 한 사본을 밑에 깔아 살짝 번지게 하고(어두운 판에서는 빛나 보인다), 고운 입자를 얹는다. */
window.COLLAGE = (() => {
  'use strict';
  const CJK = '"Noto Serif KR","Noto Serif JP","Noto Serif SC",serif';
  const LAT = '"Noto Serif","Times New Roman",Times,serif';
  const isLat = w => !/[぀-ヿ㐀-鿿가-힣]/.test(w);
  const famOf = w => isLat(w) ? LAT : /[぀-ヿ]/.test(w) ? '"Noto Serif JP","Noto Serif KR",serif' : /[们这经疯脑残婆]/.test(w) ? '"Noto Serif SC","Noto Serif KR",serif' : CJK;
  const fontOf = w => `900 100px ${famOf(w)}`;
  const mc = document.createElement('canvas').getContext('2d');
  const cache = new Map();
  function ink(w) {
    const k = w;
    if (cache.has(k)) return cache.get(k);
    mc.font = fontOf(w); mc.textBaseline = 'alphabetic'; mc.textAlign = 'left';
    const m = mc.measureText(w);
    const v = { l: m.actualBoundingBoxLeft, r: m.actualBoundingBoxRight, a: m.actualBoundingBoxAscent, d: m.actualBoundingBoxDescent };
    v.w = Math.max(1, v.l + v.r); v.h = Math.max(1, v.a + v.d);
    cache.set(k, v); return v;
  }

  /* 타이틀의 ‘정신병자’ SVG 조각 */
  const LEFT = [['a', 19.67, 28.47, 14.35, 43.27], ['b', 5.09, 54.1, 15.7, 18.64], ['c', 4.79, 28.4, 12.04, 26.73], ['d', 14.82, 27.31, 6.38, 19.76], ['e', 29.68, 27.59, 4.01, 20.74]];
  const RIGHT = ['right', 65.42, 27.59, 29.79, 45.55];
  const H_A = (60.72 * 16) / (45.83 * 9);
  const VW = 29.79 * 16, VG = 18, VH = 45.83 * 9 * 2 + VG, V_A = VW / VH;
  const imgs = {};
  const glyph = n => imgs[n] || (imgs[n] = Object.assign(new Image(), { src: `assets/glyph-${n}.svg` }));
  function heroParts(vertical) {
    if (!vertical) {
      const all = [...LEFT, [RIGHT[0], RIGHT[1] - 29.7, RIGHT[2], RIGHT[3], RIGHT[4]]];
      return all.map(([n, x, y, w, h]) => [n, (x - 4.79) / 60.72, (y - 27.31) / 45.83, w / 60.72, h / 45.83]);
    }
    const dx = (29.79 - 28.9) / 2;
    return LEFT.map(([n, x, y, w, h]) => [n, (x - 4.79 + dx) / 29.79, (y - 27.31) * 9 / VH, w / 29.79, h * 9 / VH])
      .concat([[RIGHT[0], 0, (45.83 * 9 + VG + (RIGHT[2] - 27.31) * 9) / VH, 1, RIGHT[4] * 9 / VH]]);
  }

  async function ready(words) {
    const all = words.join('');
    await Promise.all([
      document.fonts.load(`900 100px "Noto Serif KR"`, all), document.fonts.load(`900 100px "Noto Serif JP"`, all),
      document.fonts.load(`900 100px "Noto Serif SC"`, all), document.fonts.load(`900 100px "Noto Serif"`, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ-0123456789·’'),
      ...['a', 'b', 'c', 'd', 'e', 'right'].map(n => glyph(n).decode().catch(() => {}))
    ].map(p => p.catch(() => {})));
  }
  function rnd(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

  /* 고운 입자(한 번 만들어 재사용) */
  let grainC = null;
  function grain() {
    if (grainC) return grainC;
    grainC = document.createElement('canvas'); grainC.width = grainC.height = 256;
    const g = grainC.getContext('2d'), im = g.createImageData(256, 256), d = im.data;
    for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
    g.putImageData(im, 0, 0); return grainC;
  }

  /* opts: {words, labels, heroGlyph | heroText:['차별은','없다'] | hero:'문구', vert:'세로 라벨', seed, dark, accent(0–1: 빨간 단어 비율)} */
  function build(stage, opts) {
    const W = stage.clientWidth, H = stage.clientHeight, R = rnd(opts.seed || 7);
    const dpr = Math.min(2, devicePixelRatio || 1);
    const portrait = H > W * 1.05, gap = Math.max(3, Math.round(Math.min(W, H) * .006));
    const words = opts.words.slice(), labels = (opts.labels || []).slice();
    let wi = 0, li = 0;
    const nextW = () => words[(wi++) % words.length], nextL = () => labels[(li++) % labels.length];
    // ir = 잉크 상자의 가로/세로. sx로 가로를 눌러(영문) 또는 살짝 늘려(한글) 리듬을 준다
    const item = w => { const lat = isLat(w), m = ink(w), sx = lat ? .56 + R() * .12 : .92 + R() * .2; return { w, lat, m, ir: m.w / m.h * sx }; };
    const draws = []; // {kind:'t'|'g', ...rect}
    const wordCell = it => ({ kind: 'word', items: [it] });
    const stackCell = l => ({ kind: 'stack', items: l });

    /* 가장 큰 단어(오른쪽, 세로) */
    let AW = W;
    if (!portrait) {
      if (opts.heroGlyph) {
        const hw = Math.min(W * .36, H * V_A * 1.08);
        heroParts(true).forEach(([n, x, y, w, h]) => draws.push({ kind: 'g', n, x: W - hw + x * hw, y: y * H, w: w * hw, h: h * H, hero: 1 }));
        AW = W - hw - gap * 2;
      } else if (opts.heroText) {
        const cols = opts.heroText, n = Math.max(...cols.map(c => [...c].length));
        const ch = (H - gap * (n - 1)) / n, cw = Math.min(ch * .82, (W * .4 - gap * (cols.length - 1)) / cols.length);
        cols.forEach((col, ci) => [...col].forEach((c, k) => draws.push({ kind: 't', w: c, x: W - (ci + 1) * cw - ci * gap, y: k * (ch + gap), cw, ch, hero: 1 })));
        AW = W - cols.length * cw - (cols.length - 1) * gap - gap * 4;
      }
    }

    /* 줄 쌓기: 한 줄의 높이는 칸들이 폭 AW를 정확히 채우도록 정한다 */
    const rowH = cells => {
      let A = 0, B = AW - gap * (cells.length - 1);
      for (const c of cells) {
        if (c.kind === 'word') A += c.items[0].ir;
        else if (c.kind === 'vert') A += 1 / c.items[0].ir;
        else if (c.kind === 'glyph') A += H_A;
        else { const S = 1 / c.items.reduce((s, x) => s + 1 / x.ir, 0); A += S; B += gap * (c.items.length - 1) * S; }
      }
      return B / A;
    };
    const rows = []; let total = 0, guard = 0;
    const heroAt = portrait ? 1 + Math.floor(R() * 2) : -1;
    while (total < H * 1.04 && guard++ < 80) {
      const cells = [];
      let isHero = false;
      if (rows.length === heroAt) {
        isHero = true;
        if (opts.heroGlyph) cells.push({ kind: 'glyph' });
        else if (opts.heroText) {
          const lines = []; opts.heroText.forEach(t => { const pr = lines[lines.length - 1]; if (pr != null && [...pr].length <= 2) lines[lines.length - 1] = pr + ' ' + t; else lines.push(t); });
          cells.push(stackCell(lines.map(t => { const m = ink(t); return { w: t, m, ir: m.w / m.h, hero: 1 }; })));
        } else { const t = opts.hero, m = ink(t); cells.push(wordCell({ w: t, m, ir: m.w / m.h, hero: 1 })); }
      } else {
        const first = rows.length === 0 && !portrait;
        const n = first ? (R() < .5 ? 1 : 2) : portrait ? 2 + Math.floor(R() * 2) : 2 + Math.floor(R() * 3);
        const addCell = i => {
          const roll = first ? (i === 0 ? .9 : .4) : R();
          if (roll < .18 && labels.length) { const k = 2 + (R() < .3 ? 1 : 0), l = []; for (let j = 0; j < k; j++) l.push(item(nextL())); cells.push(stackCell(l)); }
          else if (roll < .55) { const k = 2 + Math.floor(R() * 2.4), l = []; for (let j = 0; j < k; j++) l.push(item(R() < .2 && labels.length ? nextL() : nextW())); cells.push(stackCell(l)); }
          else { const x = item(nextW()); cells.push(x.lat ? stackCell([x, item(nextL() || nextW())]) : wordCell(x)); }
        };
        for (let i = 0; i < n; i++) addCell(i);
        if (rows.length === 0 && opts.vert && !portrait) cells.unshift({ kind: 'vert', items: [item(opts.vert)] });
        // 짧은 단어만 있을 때(예: ERROR) 줄이 너무 높아지면 칸을 더 넣어 맞춘다
        const lim = H * (portrait ? .2 : rows.length === 0 ? .34 : .28);
        while (rowH(cells) > lim && cells.length < 9) addCell(cells.length + 1);
      }
      const h = rowH(cells);
      if (!isHero && h > H * (portrait ? .2 : rows.length === 0 ? .34 : .28)) continue;
      if (!isHero && h < H * .045) continue;
      rows.push({ cells, h }); total += h + gap;
    }
    total -= gap;
    let sy = H / total;
    while (sy < .82 && rows.length > 3) { const i = rows.findLastIndex(r => !r.cells.some(c => c.kind === 'glyph' || c.items?.[0]?.hero)); const [r] = rows.splice(i, 1); total -= r.h + gap; sy = H / total; }
    // 남은 높이는 줄 높이를 늘려 채우되, 간격(gap)은 그대로 둔다 → 아래쪽 끝도 정확히 화면에 맞는다
    const gaps = gap * (rows.length - 1), k = (H - gaps) / (total - gaps);

    let y = 0;
    for (const row of rows) {
      const h = row.h * k; let x = 0;
      for (const c of row.cells) {
        let cw;
        if (c.kind === 'word') cw = c.items[0].ir * row.h;
        else if (c.kind === 'vert') cw = row.h / c.items[0].ir;
        else if (c.kind === 'glyph') cw = H_A * row.h;
        else cw = (row.h - gap * (c.items.length - 1)) / c.items.reduce((s, x) => s + 1 / x.ir, 0);
        if (c.kind === 'glyph') heroParts(false).forEach(([n, gx, gy, gw, gh]) => draws.push({ kind: 'g', n, x: x + gx * cw, y: y + gy * h, w: gw * cw, h: gh * h, hero: 1 }));
        else if (c.kind === 'vert') draws.push({ kind: 't', w: c.items[0].w, x, y, cw, ch: h, rot: 1 });
        else if (c.kind === 'word') draws.push({ kind: 't', w: c.items[0].w, x, y, cw, ch: h, hero: c.items[0].hero });
        else {
          const hs = c.items.map(it => cw / it.ir), sum = hs.reduce((a, b) => a + b, 0), kk = (h - gap * (c.items.length - 1)) / sum;
          let yy = y; c.items.forEach((it, j) => { const ih = hs[j] * kk; draws.push({ kind: 't', w: it.w, x, y: yy, cw, ch: ih, hero: it.hero }); yy += ih + gap; });
        }
        x += cw + gap;
      }
      y += h + gap;
    }
    draws.forEach(d => { d.t = d.hero ? R() * .12 : .05 + R() * .38; d.red = !d.hero && opts.accent && R() < opts.accent; });
    return mount(stage, draws, { W, H, dpr, dark: !!opts.dark });
  }

  function mount(stage, draws, o) {
    const { W, H, dpr, dark } = o;
    const cv = document.createElement('canvas'); cv.className = 'col-cv';
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px';
    const inkC = document.createElement('canvas'); inkC.width = cv.width; inkC.height = cv.height;
    const c = cv.getContext('2d'), ic = inkC.getContext('2d');
    const INK = dark ? '#fff' : '#000', PAPER = dark ? '#000' : '#fff', RED = '#e3101c';
    stage.replaceChildren(cv);
    function text(g, d, color) {
      const m = ink(d.w);
      g.save(); g.fillStyle = color; g.font = fontOf(d.w); g.textBaseline = 'alphabetic'; g.textAlign = 'left';
      if (d.rot) {
        // 아래에서 위로 읽히는 세로 라벨: 칸의 높이가 글자 폭, 칸의 폭이 글자 높이
        const kx = d.ch / m.w, ky = d.cw / m.h;
        g.setTransform(dpr, 0, 0, dpr, 0, 0); g.translate(d.x, d.y + d.ch); g.rotate(-Math.PI / 2);
        g.translate(m.l * kx, m.a * ky); g.scale(kx, ky);
      } else {
        const kx = d.cw / m.w, ky = d.ch / m.h;
        g.setTransform(dpr * kx, 0, 0, dpr * ky, dpr * (d.x + m.l * kx), dpr * (d.y + m.a * ky));
      }
      g.fillText(d.w, 0, 0); g.restore();
    }
    function glyphImg(g, d, color) {
      const im = glyph(d.n); if (!im.complete) return;
      g.save(); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.drawImage(im, d.x, d.y, d.w, d.h);
      if (color !== '#000') { g.globalCompositeOperation = 'source-atop'; g.fillStyle = color; g.fillRect(d.x, d.y, d.w, d.h); }
      g.restore();
    }
    let start = 0, raf = 0, only = false, live = true;
    const gr = grain();
    function paint(now) {
      const t = (now - start) / 1000;
      ic.setTransform(1, 0, 0, 1, 0, 0); ic.clearRect(0, 0, inkC.width, inkC.height);
      let pending = false;
      for (const d of draws) {
        if (only && !d.hero) continue;
        if (t < d.t) { pending = true; continue; }
        const age = t - d.t, flash = age < .06; // 찍히는 순간 한 번 뒤집힌다
        if (flash) { ic.save(); ic.setTransform(dpr, 0, 0, dpr, 0, 0); ic.fillStyle = INK; ic.fillRect(d.x, d.y, d.cw ?? d.w, d.ch ?? d.h); ic.restore(); pending = true; continue; }
        const col = d.red ? RED : INK;
        d.kind === 'g' ? glyphImg(ic, d, col) : text(ic, d, col);
      }
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = PAPER; c.fillRect(0, 0, cv.width, cv.height);
      // 번짐/빛: 흐리게 한 잉크를 먼저 깐다
      c.save(); c.filter = `blur(${(dark ? 7 : 3.5) * dpr}px)`; c.globalAlpha = dark ? .75 : .32; c.drawImage(inkC, 0, 0); c.restore();
      if (dark) { c.save(); c.globalAlpha = .45; c.globalCompositeOperation = 'lighter'; c.drawImage(inkC, 1.2 * dpr, 0); c.restore(); }
      c.drawImage(inkC, 0, 0);
      // 입자
      c.save(); c.globalAlpha = dark ? .09 : .07; c.globalCompositeOperation = dark ? 'screen' : 'multiply';
      const ox = Math.random() * 256 | 0, oy = Math.random() * 256 | 0;
      c.translate(-ox, -oy); c.fillStyle = c.createPattern(gr, 'repeat'); c.fillRect(0, 0, cv.width + 256, cv.height + 256); c.restore();
      if (!live) return;
      if (pending) raf = requestAnimationFrame(paint);
      else if (stage.isConnected && stage.offsetParent !== null) setTimeout(() => { if (live) raf = requestAnimationFrame(paint); }, 90); // 입자만 천천히 바뀐다
    }
    const api = {
      el: cv,
      play() { cancelAnimationFrame(raf); start = performance.now(); live = true; raf = requestAnimationFrame(paint); },
      only() { only = true; },
      stop() { live = false; cancelAnimationFrame(raf); }
    };
    // 화면에 붙으면 바로 찍기 시작한다. 덮개가 꺼지면(offsetParent 없음) 저절로 멈춘다
    requestAnimationFrame(() => api.play());
    return api;
  }
  return { build, ready };
})();
