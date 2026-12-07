/* 타이포 콜라주(에반게리온 타이틀 콜라주 방식).
   - 가로 화면: 오른쪽 끝에 화면 높이를 다 쓰는 가장 큰 단어(세로), 왼쪽 나머지에 줄을 빽빽하게 쌓는다.
   - 한 줄 = 칸 여러 개. 칸은 큰 단어 하나이거나, 같은 폭으로 맞춘 작은 단어 2–4개 묶음.
   - 한글·한자·가나는 모두 같은 극굵은 명조(본명조 계열 Noto Serif KR/JP/SC 900), 영문은 눌린 굵은 세리프로 작은 라벨만.
   - 첫 줄 왼쪽에는 세로로 세운 영문 라벨. 줄 높이는 그 줄 단어 폭으로 정해지고, 마지막에 전체를 높이에 맞춰 세로로 늘인다. */
window.COLLAGE = (() => {
  'use strict';
  const LH = .93;
  const CJK = '"Noto Serif KR","Noto Serif JP","Noto Serif SC",serif';
  const LAT = '"Noto Serif","Times New Roman",Times,serif';
  const isLat = w => !/[぀-ヿ㐀-鿿가-힣]/.test(w);
  const famOf = w => isLat(w) ? LAT : /[぀-ヿ]/.test(w) ? '"Noto Serif JP","Noto Serif KR",serif' : /[们这经疯脑残婆]/.test(w) ? '"Noto Serif SC","Noto Serif KR",serif' : CJK;
  const cvs = document.createElement('canvas').getContext('2d');
  const ratio = w => { cvs.font = `${isLat(w) ? 800 : 900} 100px ${famOf(w)}`; return cvs.measureText(w).width / 100; };

  /* 타이틀의 ‘정신병자’ SVG 조각. 가로(정신|병자)와 세로(정신 위, 병자 아래) 두 가지로 모은다 */
  const LEFT = [['a', 19.67, 28.47, 14.35, 43.27], ['b', 5.09, 54.1, 15.7, 18.64], ['c', 4.79, 28.4, 12.04, 26.73], ['d', 14.82, 27.31, 6.38, 19.76], ['e', 29.68, 27.59, 4.01, 20.74]];
  const RIGHT = ['right', 65.42, 27.59, 29.79, 45.55];
  const H_A = (60.72 * 16) / (45.83 * 9);
  const VW = 29.79 * 16, VG = 18, VH = 45.83 * 9 * 2 + VG, V_A = VW / VH;
  const img = (n, l, t, w, h) => `<img alt="" src="assets/glyph-${n}.svg" style="left:${l.toFixed(3)}%;top:${t.toFixed(3)}%;width:${w.toFixed(3)}%;height:${h.toFixed(3)}%">`;
  function heroGlyph(vertical) {
    const d = document.createElement('div'); d.className = 'col-hero'; d.dataset.hero = '';
    if (!vertical) {
      const all = [...LEFT, [RIGHT[0], RIGHT[1] - 29.7, RIGHT[2], RIGHT[3], RIGHT[4]]];
      d.innerHTML = all.map(([n, x, y, w, h]) => img(n, (x - 4.79) / 60.72 * 100, (y - 27.31) / 45.83 * 100, w / 60.72 * 100, h / 45.83 * 100)).join('');
    } else {
      const dx = (29.79 - 28.9) / 2;
      d.innerHTML = LEFT.map(([n, x, y, w, h]) => img(n, (x - 4.79 + dx) / 29.79 * 100, (y - 27.31) * 9 / VH * 100, w / 29.79 * 100, h * 9 / VH * 100)).join('')
        + img(RIGHT[0], 0, (45.83 * 9 + VG + (RIGHT[2] - 27.31) * 9) / VH * 100, 100, RIGHT[4] * 9 / VH * 100);
    }
    return d;
  }

  async function ready(words) {
    const all = words.join('');
    await Promise.all([
      document.fonts.load(`900 100px "Noto Serif KR"`, all), document.fonts.load(`900 100px "Noto Serif JP"`, all),
      document.fonts.load(`900 100px "Noto Serif SC"`, all), document.fonts.load(`800 100px "Noto Serif"`, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ-0123456789·')
    ].map(p => p.catch(() => {})));
  }
  function rnd(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

  /* opts: {words, labels(영문 작은 라벨), heroGlyph | heroText:['차별은','없다'] | hero:'문구', vert:'세로 라벨', seed} */
  function build(stage, opts) {
    const W = stage.clientWidth, H = stage.clientHeight, R = rnd(opts.seed || 7);
    const portrait = H > W * 1.05, gap = Math.max(2, Math.round(W * .0032));
    const words = opts.words.slice(), labels = (opts.labels || []).slice();
    let wi = 0, li = 0;
    const nextW = () => words[(wi++) % words.length], nextL = () => labels[(li++) % labels.length];
    const item = w => { const lat = isLat(w); const sx = lat ? .6 + R() * .12 : .9 + R() * .24; return { w, lat, sx, r: ratio(w) * sx }; };
    const frag = document.createDocumentFragment(), els = [];
    const put = el => { frag.append(el); els.push(el); };

    /* 가장 큰 단어 */
    let AW = W, hero = null;
    if (!portrait) {
      if (opts.heroGlyph) { const hw = Math.min(W * .36, H * V_A * 1.08); hero = { w: hw }; const d = heroGlyph(true); d.style.cssText = `left:${W - hw}px;top:0;width:${hw}px;height:${H}px`; put(d); }
      else if (opts.heroText) {
        const cols = opts.heroText, n = Math.max(...cols.map(c => [...c].length));
        let cs = H / n; const hw0 = cs * cols.length; const hw = Math.min(hw0, W * .4); const sxh = 1, syh = (H / n) / (hw / cols.length);
        cs = hw / cols.length; hero = { w: hw };
        cols.forEach((col, ci) => { [...col].forEach((ch, k) => { const s = document.createElement('span'); s.className = 'col-w col-ch'; s.dataset.hero = ''; s.textContent = ch; s.style.cssText = `left:${W - (ci + 1) * cs}px;top:${k * cs * syh - cs * .06 * syh}px;font-size:${cs}px;line-height:1;font-family:${CJK};transform:scale(${sxh},${syh})`; put(s); }); });
      }
      if (hero) AW = W - hero.w - gap * (opts.heroText ? 6 : 1);
    }

    /* 줄 쌓기 */
    const rows = []; let total = 0, guard = 0;
    const heroAt = portrait ? 1 + Math.floor(R() * 2) : -1;
    const stackOf = list => ({ kind: 'stack', items: list, a: 1 / (LH * list.reduce((s, x) => s + 1 / x.r, 0)) });
    while (total < H * 1.04 && guard++ < 60) {
      const cells = [];
      if (rows.length === heroAt) {
        if (opts.heroGlyph) cells.push({ kind: 'glyph', a: H_A });
        else if (opts.heroText) { const lines = []; opts.heroText.forEach(t => { const pr = lines[lines.length - 1]; if (pr != null && [...pr].length <= 2) lines[lines.length - 1] = pr + ' ' + t; else lines.push(t); }); const l = lines.map(t => { const x = item(t); x.sx = 1; x.r = ratio(t); return x; }); const st = stackOf(l); st.hero = true; cells.push(st); }
        else { const x = item(opts.hero || opts.heroText.join(' ')); x.sx = 1; x.r = ratio(x.w); cells.push({ kind: 'word', items: [x], a: x.r / LH, hero: true }); }
      } else {
        const first = rows.length === 0 && !portrait;
        const n = first ? (R() < .5 ? 1 : 2) : portrait ? 2 + Math.floor(R() * 2) : 2 + Math.floor(R() * 3);
        for (let i = 0; i < n; i++) {
          const roll = first ? (i === 0 ? .9 : .4) : R();
          if (roll < .18 && labels.length) { const k = 2 + (R() < .3 ? 1 : 0), l = []; for (let j = 0; j < k; j++) l.push(item(nextL())); cells.push(stackOf(l)); }
          else if (roll < .55) { const k = 2 + Math.floor(R() * 2.4), l = []; for (let j = 0; j < k; j++) l.push(item(R() < .2 && labels.length ? nextL() : nextW())); cells.push(stackOf(l)); }
          else { const x = item(nextW()); cells.push(x.lat ? stackOf([x, item(nextL() || nextW())]) : { kind: 'word', items: [x], a: x.r / LH }); }
        }
        if (rows.length === 0 && opts.vert && !portrait) { const v = item(opts.vert); cells.unshift({ kind: 'vert', items: [v], a: LH / v.r }); }
      }
      const A = cells.reduce((s, c) => s + c.a, 0);
      const h = (AW - gap * (cells.length - 1)) / A;
      if (h > H * (portrait ? .2 : rows.length === 0 ? .36 : .3) && !cells.some(c => c.kind === 'glyph' || c.hero)) continue;
      rows.push({ cells, h }); total += h + gap;
    }
    total -= gap;
    let sy = H / total;
    while (sy < .8 && rows.length > 3) { const i = rows.findLastIndex(r => !r.cells.some(c => c.kind === 'glyph' || c.hero)); const [r] = rows.splice(i, 1); total -= r.h + gap; sy = H / total; }
    sy = Math.min(1.45, Math.max(.7, sy));

    let y = 0;
    for (const row of rows) {
      let x = 0;
      for (const c of row.cells) {
        const cw = c.a * row.h;
        if (c.kind === 'glyph') { const d = heroGlyph(false); d.style.cssText = `left:${x}px;top:${y * sy}px;width:${cw}px;height:${row.h * sy}px`; put(d); }
        else if (c.kind === 'vert') {
          const it = c.items[0], fs = row.h / it.r;
          const s = document.createElement('span'); s.className = 'col-v'; s.textContent = it.w;
          s.style.cssText = `left:${x}px;top:${(y + row.h) * sy}px;font-size:${fs}px;line-height:${LH};font-family:${LAT};transform:rotate(-90deg) scaleX(${it.sx * sy})`;
          put(s);
        } else {
          let yy = y;
          for (const it of c.items) {
            const fs = c.kind === 'stack' ? cw / it.r : row.h / LH;
            const s = document.createElement('span'); s.className = 'col-w' + (it.lat ? ' lat' : ''); s.textContent = it.w;
            const lift = it.lat ? fs * -.02 : fs * .055;
            s.style.cssText = `left:${x}px;top:${(yy - lift) * sy}px;font-size:${fs}px;line-height:${LH};font-family:${famOf(it.w)};transform:scale(${it.sx},${sy})`;
            if (c.hero) s.dataset.hero = '';
            put(s); yy += fs * LH;
          }
        }
        x += cw + gap;
      }
      y += row.h + gap;
    }
    stage.replaceChildren(frag);
    els.forEach(e => e.style.setProperty('--d', (R() * .3).toFixed(3) + 's'));
    return els;
  }
  return { build, ready };
})();
