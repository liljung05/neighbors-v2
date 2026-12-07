/* 타이포 콜라주: 극굵은 명조 단어들을 줄마다 화면 폭에 꽉 맞춰 쌓는다.
   한 칸은 단어 하나이거나, 같은 폭으로 맞춘 작은 단어 2–3개 묶음. 줄 높이는 그 줄의 단어 폭으로 정해지고,
   마지막에 전체를 화면 높이에 맞춰 세로로 살짝 늘이거나 줄인다(에반게리온 타이틀처럼 글자가 눌리고 늘어난다). */
window.COLLAGE = (() => {
  'use strict';
  const LH = .95;
  const FAM = { ko: '"Noto Serif KR"', ja: '"Noto Serif JP"', zh: '"Noto Serif SC"', en: '"Noto Serif JP"' };
  const script = w => /[぀-ヿ]/.test(w) ? 'ja' : /[一-鿿]/.test(w) && !/[가-힣]/.test(w) ? (/[们这经疯脑残婆]/.test(w) ? 'zh' : 'ja') : /[가-힣]/.test(w) ? 'ko' : 'en';
  const cvs = document.createElement('canvas').getContext('2d');
  const ratio = w => { cvs.font = `900 100px ${FAM[script(w)]},serif`; return cvs.measureText(w).width / 100; };

  /* 타이틀의 ‘정신병자’ 글자(SVG 조각)를 한 덩어리로 모은다 */
  const G = [['a', 19.67, 28.47, 14.35, 43.27], ['b', 5.09, 54.1, 15.7, 18.64], ['c', 4.79, 28.4, 12.04, 26.73], ['d', 14.82, 27.31, 6.38, 19.76], ['e', 29.68, 27.59, 4.01, 20.74], ['right', 65.42 - 29.7, 27.59, 29.79, 45.55]];
  const BX = 4.79, BY = 27.31, BW = 60.72, BH = 45.83, HERO_A = (BW * 16) / (BH * 9);
  function heroGlyph() {
    const d = document.createElement('div'); d.className = 'col-hero';
    d.innerHTML = G.map(([n, x, y, w, h]) => `<img alt="" src="assets/glyph-${n}.svg" style="left:${((x - BX) / BW * 100).toFixed(3)}%;top:${((y - BY) / BH * 100).toFixed(3)}%;width:${(w / BW * 100).toFixed(3)}%;height:${(h / BH * 100).toFixed(3)}%">`).join('');
    return d;
  }

  async function ready(words) {
    const all = words.join('');
    await Promise.all(Object.values(FAM).map(f => document.fonts.load(`900 100px ${f}`, all).catch(() => {})));
  }

  function rnd(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

  /* opts: {words, hero (문자열) | heroGlyph:true, vert:[세로 띠 단어], seed} */
  function build(stage, opts) {
    const W = stage.clientWidth, H = stage.clientHeight;
    const R = rnd(opts.seed || 7);
    const pool = opts.words.slice();
    let pi = 0;
    const next = () => pool[(pi++) % pool.length];
    const gap = Math.max(3, W * .005);
    const portrait = H > W * 1.1;
    const word = w => { const sx = .84 + R() * .34; const r = ratio(w) * sx; return { w, sx, r }; };
    const rows = [];
    const heroAt = Math.floor(R() * (portrait ? 3 : 2)) + (portrait ? 1 : 0);
    let total = 0, guard = 0;
    while (total < H * 1.02 && guard++ < 40) {
      let cells = [];
      if (rows.length === heroAt) {
        const hero = opts.heroGlyph ? { kind: 'glyph', a: HERO_A } : (() => { const x = word(opts.hero); return { kind: 'word', items: [x], a: x.r / LH, hero: true }; })();
        cells.push(hero);
        if (!portrait) {
          const items = []; for (let j = 0; j < 5; j++) items.push(word(next()));
          const st = { kind: 'stack', items, a: 1 / (LH * items.reduce((s, x) => s + 1 / x.r, 0)) };
          R() < .5 ? cells.push(st) : cells.unshift(st);
          if (opts.vert) cells.unshift({ kind: 'vert', text: opts.vert[0], a: .1 });
          if (opts.vert && opts.vert[1]) cells.push({ kind: 'vert', text: opts.vert[1], a: .1 });
        }
      } else {
        const n = portrait ? 2 + Math.floor(R() * 2) : 3 + Math.floor(R() * 2.6);
        for (let i = 0; i < n; i++) {
          if (R() < (portrait ? .55 : .45)) {
            const k = 2 + Math.floor(R() * 2), items = []; for (let j = 0; j < k; j++) items.push(word(next()));
            cells.push({ kind: 'stack', items, a: 1 / (LH * items.reduce((s, x) => s + 1 / x.r, 0)) });
          } else { const x = word(next()); cells.push({ kind: 'word', items: [x], a: x.r / LH }); }
        }
      }
      const A = cells.reduce((s, c) => s + c.a, 0);
      const h = (W - gap * (cells.length - 1)) / A;
      if (h > H * .42 && !cells.some(c => c.kind === 'glyph' || c.hero)) continue; // 한 줄이 화면의 절반 가까이면 다시 뽑는다
      rows.push({ cells, h }); total += h + gap;
    }
    total -= gap;
    let sy = H / total;
    if (sy < .72 && rows.length > 2) { const last = rows.pop(); total -= last.h + gap; if (last.cells.some(c => c.kind === 'glyph' || c.hero)) rows.push(last), total += last.h + gap; sy = H / total; }
    sy = Math.min(1.5, Math.max(.6, sy));
    const frag = document.createDocumentFragment();
    const els = [];
    let y = 0;
    for (const row of rows) {
      let x = 0;
      for (const c of row.cells) {
        const cw = c.a * row.h;
        if (c.kind === 'glyph') {
          const d = heroGlyph(); d.style.cssText = `left:${x}px;top:${y * sy}px;width:${cw}px;height:${row.h * sy}px`; frag.append(d); els.push(d); d.dataset.hero = '';
        } else if (c.kind === 'vert') {
          const s = document.createElement('span'); s.className = 'col-v'; s.textContent = c.text;
          s.style.cssText = `left:${x}px;top:${y * sy}px;width:${cw}px;height:${row.h * sy}px;font-size:${cw * .9}px`; frag.append(s); els.push(s);
        } else {
          let yy = y;
          for (const it of c.items) {
            const fs = c.kind === 'stack' ? cw / it.r : row.h / LH;
            const s = document.createElement('span'); s.className = 'col-w'; s.lang = { ko: 'ko', ja: 'ja', zh: 'zh', en: 'en' }[script(it.w)];
            s.textContent = it.w;
            const cj = script(it.w) !== 'en' ? fs * .05 * sy : 0;
            s.style.cssText = `left:${x}px;top:${yy * sy - cj}px;font-size:${fs}px;line-height:${LH};font-family:${FAM[script(it.w)]},serif;transform:scale(${it.sx},${sy})`;
            if (c.hero) s.dataset.hero = '';
            frag.append(s); els.push(s);
            yy += fs * LH;
          }
        }
        x += cw + gap;
      }
      y += row.h + gap;
    }
    stage.replaceChildren(frag);
    els.forEach(e => e.style.setProperty('--d', (R() * .28).toFixed(3) + 's'));
    return els;
  }
  return { build, ready };
})();
