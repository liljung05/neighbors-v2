/* 리뉴얼 장면 엔진 (4차).
   - 진짜 스크롤: 휠은 부드럽게 따라 움직인다(관성). 장 사이를 끊어 붙이지 않는다.
   - 배경은 장마다 따로 칠하지 않고, 화면 뒤 한 장(#bg)의 색이 스크롤에 따라 검정과 흰색 사이를 서서히 오간다.
   - 그 위에 가려진 비하어 배경(#field)이 전체에 깔리고, 커서 주변 단어만 진해진다(제안1 방식).
   - 숫자 장(11배·0.7%·50.1%)은 검은 화면의 큰 숫자가 스크롤하는 동안 작아지며 흰 화면의 제목이 된다.
   - 인트로·콜라주·ERROR·끝은 화면 위에 덮는 장(overlay)이고, 그동안은 스크롤을 잠근다.
   - 주소 뒤 #title, #art11 … 로 그 장부터 시작(검토용). */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const root = document.documentElement;
  const secs = $$('.sec'), byId = id => $(`[data-id="${id}"]`);
  const bg = $('#bg'), cut = $('#cut'), hudN = $('#hud-n'), live = $('#live');
  let calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calm) root.classList.add('calm');
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  /* ── 덮는 장 ── */
  const ovOn = id => { $$('.ov.is-on').forEach(o => o.classList.remove('is-on', 'in', 'only')); if (id) byId(id).classList.add('is-on'); root.dataset.ov = id || ''; };
  const cutOn = (ms = 0) => { cut.style.transitionDuration = ms + 'ms'; cut.classList.add('on'); return wait(ms); };
  const cutOff = (ms = 300) => { cut.style.transitionDuration = ms + 'ms'; cut.classList.remove('on'); return wait(ms); };
  function lock(v) { S.locked = v; root.classList.toggle('locked', v); }

  /* ── 흑백 잡음(장 사이가 깨질 때) ── */
  const st = $('#static'), sg = st.getContext('2d');
  async function glitch(ms, k = 1, target = $('#doc')) {
    if (calm) k *= .35;
    st.width = Math.max(80, innerWidth >> 2); st.height = Math.max(60, innerHeight >> 2);
    st.classList.add('on');
    const end = performance.now() + ms;
    while (performance.now() < end) {
      const W = st.width, H = st.height, img = sg.createImageData(W, H), d = img.data, a = 255 * Math.min(1, .2 + Math.random() * .55 * k);
      for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = Math.random() < .65 ? a : 0; }
      sg.putImageData(img, 0, 0);
      for (let b = 0; b < 5; b++) { sg.fillStyle = Math.random() < .5 ? '#000' : '#fff'; sg.globalAlpha = Math.random() * .85; sg.fillRect(0, Math.random() * H, W, Math.random() * H * .07); }
      sg.globalAlpha = 1;
      target.style.transform = `translate3d(${(Math.random() - .5) * 46 * k}px,${(Math.random() - .5) * 10 * k}px,0)`;
      target.style.filter = Math.random() < .25 * k ? 'invert(1) grayscale(1)' : `grayscale(${Math.random() < .5 ? 1 : 0}) contrast(${1 + Math.random() * .8 * k})`;
      await wait(40 + Math.random() * 40);
    }
    st.classList.remove('on'); target.style.transform = ''; target.style.filter = '';
  }

  /* ── 스크롤 ── */
  const S = { y: 0, target: 0, locked: true, snapping: false, lastIn: 0, dir: 1, touching: false, driving: false, smooth: false };
  /* smooth = 휠·키로 움직일 때만 관성으로 따라간다. 터치(휴대폰)는 브라우저 기본 스크롤을 그대로 두고 위치만 읽는다.
     예전엔 매 프레임 scrollTo로 위치를 되돌려서 휴대폰 관성 스크롤과 싸웠다(멈칫·튐). */
  const maxY = () => document.documentElement.scrollHeight - innerHeight;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  addEventListener('wheel', e => {
    if (e.ctrlKey || e.target.closest?.('.story-editor-panel,.emph-panel')) return;
    if (root.dataset.ov === 'flow') return flowWheel(e);
    if (root.dataset.ov === 'meet') return;
    e.preventDefault();
    if (S.locked) return;
    const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    if (atStillEnd() && dy > 4) return turn();
    S.snapping = false; S.lastIn = performance.now();
    if (dy) S.dir = Math.sign(dy);
    if (!S.smooth) S.y = S.target = scrollY;
    S.smooth = true;
    S.target = clamp(S.target + dy, 0, maxY());
    if (atPreach()) breakdown();
  }, { passive: false });
  addEventListener('touchstart', e => { S.touching = true; S.ty = e.touches[0].clientY; S.snapping = false; S.smooth = false; S.y = S.target = scrollY; }, { passive: true });
  // passive: 막지 않는 터치 리스너라야 휴대폰이 스크롤을 기다리지 않는다. 잠금은 CSS(html.locked)가 맡는다
  addEventListener('touchmove', e => {
    if (S.locked || e.target.closest?.('.story-editor-panel,.emph-panel,.sl-flow,.sl-meet')) return;
    const dy = S.ty - e.touches[0].clientY;
    if (Math.abs(dy) > 2) S.dir = Math.sign(dy);
    if (atStillEnd() && dy > 24) turn();
  }, { passive: true });
  addEventListener('touchend', () => { S.touching = false; S.lastIn = performance.now(); }, { passive: true });
  addEventListener('keydown', e => {
    if (e.target.closest?.('input,textarea,select,[contenteditable="true"]') || root.dataset.ov === 'flow' || root.dataset.ov === 'meet') return;
    const down = ['ArrowDown', 'PageDown', ' ', 'End'].includes(e.key), up = ['ArrowUp', 'PageUp', 'Home'].includes(e.key);
    if (!down && !up) return;
    e.preventDefault();
    if (S.locked) return;
    if (down && atStillEnd()) return turn();
    S.dir = down ? 1 : -1; S.snapping = false; S.lastIn = performance.now();
    if (!S.smooth) S.y = S.target = scrollY;
    S.smooth = true;
    const step = e.key.startsWith('Arrow') ? innerHeight * .2 : innerHeight * .9;
    S.target = clamp(S.target + S.dir * step, 0, maxY());
  });
  addEventListener('scroll', () => {
    if (S.driving) return;
    if (S.smooth && Math.abs(scrollY - S.y) < 2) return;
    S.smooth = false; S.y = S.target = scrollY; S.lastIn = performance.now(); // 터치·스크롤바로 움직인 경우
    if (atPreach()) breakdown();
  }, { passive: true });

  function tick(now) {
    if (S.smooth) {
      const k = .11;
      const ny = Math.abs(S.target - S.y) < .4 ? S.target : S.y + (S.target - S.y) * k;
      if (ny !== S.y || Math.abs(scrollY - ny) > .5) { S.y = ny; S.driving = true; scrollTo(0, ny); requestAnimationFrame(() => { S.driving = false; }); }
      if (ny === S.target) S.smooth = false;
    } else S.y = S.target = scrollY;
    frame();
    if (atPreach()) breakdown();
    requestAnimationFrame(tick);
  }

  /* ── 매 프레임: 배경색, 숫자 장, 현재 장, 배경 단어 ── */
  const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const bgOf = s => (s.dataset.bg || '1').split(',').map(Number);
  function stageP(s, y) {
    const st = s._stage || (s._stage = $('.stage', s));
    if (!st) return 1;
    return clamp((y - (s.offsetTop + st.offsetTop)) / Math.max(1, st.offsetHeight - innerHeight), 0, 1);
  }
  // 숫자 장: 처음 12%는 검정 그대로, 12–72% 동안 흰색으로
  const inside = (s, y) => { const v = bgOf(s); return v.length < 2 ? v[0] : v[0] + (v[1] - v[0]) * sm(.12, .72, stageP(s, y)); };
  let cur = null, lastV = -1;
  const shown = () => secs.filter(s => !s.hidden);
  function frame() {
    const vh = innerHeight, y = S.y, mid = y + vh * .5, vis = shown();
    // 배경색: 장 안의 색. 장 경계 ±40% 화면 안에서는 두 색을 섞는다
    const c = vis.find(s => s.offsetTop <= mid && s.offsetTop + s.offsetHeight > mid) || vis[0];
    let v = inside(c, y);
    const B = vh * .4;
    for (let i = 1; i < vis.length; i++) {
      const T = vis[i].offsetTop;
      if (Math.abs(mid - T) < B) { const a = bgOf(vis[i - 1]), b = bgOf(vis[i]); v = a[a.length - 1] + (b[0] - a[a.length - 1]) * sm(T - B, T + B, mid); break; }
    }
    if (Math.abs(v - lastV) > .002) {
      lastV = v; const g = Math.round(v * 255);
      bg.style.background = `rgb(${g},${g},${g})`;
      root.style.setProperty('--night', (1 - v).toFixed(3));
      root.classList.toggle('dark', v < .5);
    }
    // 숫자 장: 큰 숫자 → 제목
    for (const s of vis) {
      if (!s.classList.contains('sl-stat')) continue;
      const top = s.offsetTop - y; if (top > vh || top + s.offsetHeight < 0) continue;
      const p = stageP(s, y), num = s._num || (s._num = $('.num span', s)), sub = s._sub || (s._sub = $('.pin .sub', s));
      const big = s._big && s._bigW === innerWidth ? s._big : (s._bigW = innerWidth, s._big = parseFloat(getComputedStyle(num).fontSize)), fin = clamp(innerWidth * .075, 56, 132);
      const e = ease(clamp((p - .1) / .62, 0, 1)), k = 1 + (Math.min(1, fin / big) - 1) * e;
      num.style.transform = `translateY(${(-e * Math.min(vh * .07, 60)).toFixed(1)}px) scale(${k.toFixed(4)},${(k * 1.06).toFixed(4)})`;
      const iv = Math.round((1 - inside(s, y)) * 255);
      num.style.color = `rgb(${iv},${iv},${iv})`;
      const so = clamp((p - .58) / .22, 0, 1);
      sub.style.opacity = so.toFixed(3); sub.style.transform = `translateY(${((1 - so) * 16).toFixed(1)}px)`;
    }
    if (c !== cur) { const prev = cur; cur = c; enter(c, prev); }
    root.classList.toggle('on-paper', v > .5 && !c.classList.contains('sl-title'));
    secs.forEach(s => { const top = s.offsetTop - y, bot = top + s.offsetHeight; if (bot < -2 || top > vh + 2) s.classList.remove('in'); });
    fieldTick(y);
  }
  function enter(s, prev) {
    const id = s.dataset.id, vis = shown(), n = vis.indexOf(s);
    hudN.textContent = `${String(n + 1).padStart(2, '0')} / ${String(vis.length).padStart(2, '0')}`;
    root.dataset.slide = id;
    live.textContent = s.getAttribute('aria-label') || $('h2', s)?.textContent || '';
    s.classList.add('in');
    if (s.classList.contains('sl-stat') && (!prev || secs.indexOf(prev) < secs.indexOf(s))) SFX.boom(.5);
  }
  /* 장 안의 문단·사진은 화면에 들어올 때 하나씩 나타난다 */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }), { threshold: .15 });
  $$('.art > *, .preach-col > *').forEach(el => { el.classList.add('rv'); io.observe(el); });

  /* ── 가려진 비하어 배경(제안1): 줄마다 다른 속도로 흐르고, 커서 주변 단어가 진해진다 ── */
  const field = $('#field'), FL = [$('.fl-base', field), $('.fl-lit', field)];
  const WF = '정신○자 ps○cho 미○놈 lun○tic 미○년 nut○ase 또○이 cr○zy 싸○코 lo○ny 돌○이 미○광이 気○い 頭が○かしい 瘋○ 神○病 ci○glé ta○é di○gue lo○o chi○lado Bek○oppter Spi○ner pa○zo ma○uco do○do'.split(' ');
  let frows = [];
  function buildField() {
    const you = (window.NB_TYPED || '').slice(0, 12).replace(/[<>&]/g, '');
    const count = Math.ceil(innerHeight / Math.max(34, innerHeight * .083)) + 1;
    frows = []; FL.forEach(l => l.replaceChildren());
    for (let r = 0; r < count; r++) {
      const order = WF.map((w, k) => [Math.sin((k + 1) * 91.7 + r * 13.37) * 1e4 % 1, w]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
      const seq = []; for (let k = 0; k < 22; k++) seq.push(order[k % order.length]);
      const yk = new Set(); if (you) [3 + (r % 4), 12 + (r % 5)].forEach(q => { seq[q] = you; yk.add(q); });
      const html = seq.map((w, k) => `<span${yk.has(k) ? ' class="you"' : ''} style="--gap:${2.2 + ((r * 3 + k * 5) % 4) * .9}em">${w}</span>`).join('');
      const els = FL.map(l => { const row = document.createElement('div'); row.className = 'fr-row'; row.style.top = `${(r + .35) * (100 / (count - .6))}%`; row.innerHTML = html + html + html; l.append(row); return row; });
      frows.push({ els, speed: (.05 + ((r * 37) % 9) / 70) * (r % 2 ? -1 : 1), width: 0, off: (r * 131) % 400 });
    }
    requestAnimationFrame(() => frows.forEach(f => { f.width = f.els[0].scrollWidth / 3; }));
  }
  let fieldT = 0;
  function fieldTick(y) {
    fieldT += .25;
    for (const f of frows) {
      if (!f.width) continue;
      let x = -((y * Math.abs(f.speed) + fieldT * .6 + f.off) % f.width); if (f.speed < 0) x = -f.width - x;
      const tr = `translate3d(${x.toFixed(1)}px,0,0)`; f.els[0].style.transform = tr; f.els[1].style.transform = tr;
    }
  }
  addEventListener('pointermove', e => { field.style.setProperty('--mx', e.clientX + 'px'); field.style.setProperty('--my', e.clientY + 'px'); }, { passive: true });
  // 휴대폰 주소창이 숨었다 나타날 때마다 resize가 와서 배경 글자를 매번 새로 만들었다 → 폭이 바뀌거나 높이가 크게 바뀔 때만
  let fieldWH = [innerWidth, innerHeight];
  addEventListener('resize', () => {
    if (innerWidth === fieldWH[0] && Math.abs(innerHeight - fieldWH[1]) < 160) return;
    fieldWH = [innerWidth, innerHeight]; buildField();
  });

  /* ── 타이틀 ── */
  const GLYPHS = [['a', 19.67, 28.47, 14.35, 43.27], ['b', 5.09, 54.1, 15.7, 18.64], ['c', 4.79, 28.4, 12.04, 26.73], ['d', 14.82, 27.31, 6.38, 19.76], ['e', 29.68, 27.59, 4.01, 20.74], ['right', 65.42, 27.59, 29.79, 45.55]];
  // 타이틀은 가운데 막대 없이 ‘정신’과 ‘병자’를 가까이(GAP), 사람들 화면은 원래 넓은 간격
  const glyphHTML = shift => GLYPHS.map(([n, x, y, w, hh], i) => `<img alt="" src="assets/glyph-${n}.svg" style="left:${(x + (n === 'right' ? -shift : shift)).toFixed(2)}%;top:${y}%;width:${w}%;height:${hh}%;--i:${i}">`).join('');
  const GAP = 12;
  $$('.sl-title .ph').forEach(h => { h.innerHTML = glyphHTML(GAP); });
  $$('.sl-title .it').forEach(t => { const l = parseFloat(t.style.left); t.style.left = (l + (l < 50 ? GAP : -GAP)).toFixed(2) + '%'; });
  $$('.hub-poster .ph').forEach(h => { h.innerHTML = glyphHTML(0); });
  addEventListener('pointermove', e => {
    if (root.dataset.slide !== 'title') return;
    root.style.setProperty('--cx', (e.clientX / innerWidth - .5).toFixed(3));
    root.style.setProperty('--cy', (e.clientY / innerHeight - .5).toFixed(3));
  });

  /* ── 11배: 사진 네 장 ── */
  const PITY = ['불쌍해', '힘내세요', '대단하다', '장하다', '응원합니다', '멋져요', '감동이에요', '그래도 웃네', '얼마나 힘들까', '도와드릴까요?', '기특해', '포기하지 마세요', '용기를 줘서 고마워요', '인간승리', '존경스러워요', '나였으면 못 했을 거야', '안쓰럽다', '천사 같아', '희망을 줘요', '눈물 나요'];
  const fillWords = (el, list, n) => { let s = ''; for (let i = 0; i < n; i++) s += `<span style="--k:${(i * 37 % 100) / 100}">${list[i % list.length]}</span> `; el.innerHTML = s; };
  fillWords($('.pc1 .pc-words'), PITY, 420);
  fillWords($('.pc3 .pc-words'), ['신체 멀쩡한 놈'], 420);
  const FX = { pity: () => SFX.soft(523), cry: () => SFX.soft(311), able: () => SFX.thud(.7), eye: () => SFX.beat() };
  $$('.ph-card').forEach(card => {
    const on = v => { if (card.classList.contains('is-hot') === v) return; card.classList.toggle('is-hot', v); if (v) FX[card.dataset.fx]?.(); };
    card.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') on(true); });
    card.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') on(false); });
    card.addEventListener('click', e => { if (e.pointerType !== 'mouse') on(!card.classList.contains('is-hot')); });
    card.addEventListener('focus', () => on(true)); card.addEventListener('blur', () => on(false));
    card.addEventListener('keydown', e => { if (e.key === 'Enter') on(!card.classList.contains('is-hot')); });
  });
  if (matchMedia('(hover: none)').matches) $$('.cap-do').forEach(c => c.textContent = '눌러 보세요');

  /* ── 0.7%: 범죄자 1,000명 아이소타입 ── */
  (() => {
    const el = $('.iso-crowd'), red = new Set();
    let s = 11; while (red.size < 7) { s = (s * 9301 + 49297) % 233280; red.add(Math.floor(s / 233280 * 1000)); }
    el.innerHTML = Array.from({ length: 1000 }, (_, i) => `<i${red.has(i) ? ' class="r"' : ''} style="--n:${i}"></i>`).join('');
  })();

  /* ── 깨짐: 한참 이어지는 설교 → ERROR → '차별 없다' → 암전 ── */
  const NO = ['아직도 정신질환 차별이 있어?', '요즘 누가 차별해', '다 옛날 얘기지', '우리 회사엔 그런 거 없어', '편견 없어요', '나는 괜찮던데?', '차별이 아니라 구분이지', '요즘은 다 이해해 줘', '차별 없음', '그건 네가 예민한 거야', '다들 힘들어', '조심하는 거지', '이제 그런 사회 아니야', '누가 뭐래?', '괜한 피해의식', '差別なんてない', '没有歧视', '평등한 세상', '그런 거 없어', '요즘 세상에', '신경 안 써', '다 똑같은 사람이지', 'みんな平等', '차별은 옛말', '정신과 다니는 게 뭐 어때서'];
  const NO_L = ['NO DISCRIMINATION', 'ALL EQUAL', 'CASE CLOSED', 'NOT AN ISSUE', 'IT’S FINE', 'NO PROBLEM', 'RESOLVED', 'EQUAL-01'];
  const NEG = ['병역기피자', '정신병자', '병신', 'キチガイ', '의지부족', '神经病', '정신병호소인', '군대째는놈', '정신병자', 'メンヘラ', '미친놈', '疯子', '또라이', '싸이코', '気違い', '정신병자', '꾀병', '나약해', '精神病', '관종', '정신이상자', '頭おかしい', '핑계', '유리멘탈', '정신병자', '脑残', '의지박약', '돌아이', '精神異常者', '정신병원 가라', '미친년', '疯婆子'];
  const NEG_L = ['PSYCHO', 'LUNATIC', 'NUTJOB', 'MANIAC', 'SCHIZO', 'MENTAL CASE', 'INSANE', 'SUBJECT-07', 'TEST CASE', 'CRAZY', 'NUT-CASE', 'PSYCHO-01'];

  let broken = false;
  // 설교를 화면 1.3장만큼 읽어 내려가면 깨진다(아래로는 한참 더 이어져 보인다)
  const atPreach = () => !broken && !S.locked && cur && cur.dataset.id === 'preach' && S.y > cur.offsetTop + 12;
  async function breakdown() {
    if (broken) return; broken = true; lock(true);
    SFX.stat(.9, .75);
    await glitch(750, 1);
    // 에반게리온 경보 타이포처럼 영어 ERROR만 화면 가득
    ovOn('bsod');
    const er = COLLAGE.build($('#bsod'), { words: ['ERROR'], labels: ['ERROR'], vert: 'ERROR', seed: 9, dark: true, accent: .16 });
    let n = 0; const t0 = performance.now();
    while (performance.now() - t0 < 1500) { SFX.ping(n++); await wait(55 + Math.random() * 40); }
    await wait(200);
    SFX.stat(.7, .8);
    await glitch(420, 1.2, byId('bsod'));
    er.stop();
    await cutOn(0); SFX.off();
    await wait(1000);
    ovOn('collage2');
    COLLAGE.build($('#collage2'), { words: NO, labels: NO_L, heroText: ['차별은', '없다'], hero: '차별은 없다', vert: 'NO DISCRIMINATION · CASE CLOSED', seed: 3 });
    cutOff(0); SFX.boom(1);
    requestAnimationFrame(() => byId('collage2').classList.add('in'));
    await wait(3000);
    SFX.stat(.6, .8);
    await glitch(520, 1, byId('collage2'));
    await cutOn(0); SFX.off();
    await wait(1100);
    ovOn(null); openStill();
    await cutOff(700);
  }
  function openStill() {
    broken = true;
    const st = byId('still'); st.hidden = false; window.EVA && EVA.fit(st);
    S.dir = 1; S.y = S.target = st.offsetTop; scrollTo(0, S.y); cur = null;
    lock(false);
  }
  /* 친한 친구나 애인이: 고른 답은 끝에서 다시 보여 준다(저장·전송 없음) */
  $$('.ask-chips button').forEach(b => b.addEventListener('click', () => {
    $$('.ask-chips button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    window.NB_PICK = b.textContent.trim(); SFX.tick();
    $('.ask-note').textContent = `‘${window.NB_PICK}’를 골랐다. 마지막에 다시 보여 준다. 저장하거나 보내지 않는다.`;
  }));
  $('#replay').addEventListener('click', () => { location.hash = ''; location.reload(); });

  /* ── 3차: 근데 → 세 문구 → 픽셀 사람들 → 질환별 흐름 → 다시 검색 → 암전 ── */
  const BEATS = [
    { hero: ['가벼워져서', '생긴 문제', '들도 있다'], vert: 'JUST A MEME · SELF-DIAGNOSED',
      words: ['정병 걸릴 듯', '나 ADHD인가 봐', '자가진단 테스트', '다들 그 정도는 있어', '나도 우울증 있음 ㅋㅋ', '그 정도로 정신과를?', '요즘 하나씩 다 있잖아', '밈이 된 병명', '관심받고 싶은 거지', '별거 아니네', 'メンヘラ', '玻璃心', '완전 내 얘기', '약 먹을 정도는 아니잖아', '우울한 거랑 우울증은 달라'],
      labels: ['JUST A MEME', 'SELF-DIAGNOSED', 'TRENDING', 'EVERYONE HAS IT', 'NOT THAT SERIOUS', 'LOL'] },
    { hero: ['정신병은', '아직도', '병이', '아니다'], vert: 'WILLPOWER · NOT A DISEASE',
      words: ['의지의 문제', '마음먹기 나름', '운동하면 나아', '약 끊어도 되잖아', '생각을 바꿔 봐', '나약해서 그래', '긍정적으로 생각해', '핑계 대지 마', '다 너 하기 나름', '정신력으로 이겨', '気の持ちよう', '想开点', '병원 갈 일이야?', '푹 자면 낫겠지'],
      labels: ['WILLPOWER', 'MIND OVER MATTER', 'JUST RELAX', 'NOT A DISEASE', 'TRY HARDER'] },
    { hero: ['그들은', '아직도', '힘들다'], vert: 'STILL HERE · UNSEEN',
      words: ['말 못 하고', '숨기고', '버티고', '혼자서', '오늘도 출근', '진단서를 숨긴다', '괜찮은 척', '아무도 모른다', '약 먹는 걸 들킬까 봐', '이력서 공백', '말하면 달라지는 눈빛', 'まだ苦しい', '还在痛苦', '그래도 웃는다'],
      labels: ['STILL HERE', 'SILENT', 'HIDDEN', 'STILL STRUGGLING', 'UNSEEN'] }
  ];
  let turned = false;
  const atStillEnd = () => cur && cur.dataset.id === 'still' && S.y >= maxY() - 4 && !turned && !S.locked;
  async function turn() {
    if (turned) return; turned = true; lock(true);
    const ready = COLLAGE.ready(BEATS.flatMap(b => b.words.concat(b.labels, b.hero, [b.vert])));
    SFX.stat(1, .85);
    await glitch(950, 1.3);
    await ready;
    await cutOn(0); SFX.off();
    await wait(320);
    ovOn('collage3');
    const ov = byId('collage3'), st = $('#collage3');
    // 세 문구를 한 장으로: ‘그들은 아직도 힘들다’에 세 묶음의 단어를 다 모은다
    const ONE = [{ hero: BEATS[2].hero, vert: BEATS[2].vert, words: BEATS.flatMap(b => b.words), labels: BEATS.flatMap(b => b.labels) }];
    for (let i = 0; i < ONE.length; i++) {
      const b = ONE[i];
      ov.classList.remove('in');
      COLLAGE.build(st, { words: b.words, labels: b.labels, heroText: b.hero, hero: b.hero.join(' '), vert: b.vert, seed: 11 + i * 7 });
      await cutOff(0); SFX.boom(1);
      requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add('in')));
      await wait(3400);
      const last = i === ONE.length - 1;
      SFX.stat(last ? 1 : .35, .75);
      await glitch(last ? 900 : 280, last ? 1.3 : 1, ov);
      await cutOn(0); SFX.off();
      await wait(last ? 650 : 160);
    }
    await meet();
    hubLoop();
  }
  async function meet() {
    ovOn('meet'); const ov = byId('meet'); ov.scrollTop = 0;
    await cutOff(500); SFX.boom(.5);
    // 끝까지 스크롤하면 사람들 사이로 넘어간다(버튼 없음)
    await new Promise(res => {
      let push = 0;
      const atEnd = () => ov.scrollTop + ov.clientHeight >= ov.scrollHeight - 4;
      const fin = () => { ov.removeEventListener('scroll', onS); ov.removeEventListener('wheel', onW); res(); };
      const onS = () => { if (atEnd()) setTimeout(() => atEnd() && fin(), 450); };
      const onW = e => { if (atEnd() && e.deltaY > 0) { push += e.deltaY; if (push > 200) fin(); } else push = 0; };
      ov.addEventListener('scroll', onS, { passive: true }); ov.addEventListener('wheel', onW, { passive: true });
    });
    SFX.tick(); await cutOn(200); await wait(250);
  }

  const seenIll = [];
  // 타이틀 구도에서 ‘정신’과 ‘병자’ 사이(막대가 있던 자리)
  function band() { const r = $('.hub-poster').getBoundingClientRect(); if (!r.width) return null; return [(r.left + r.width * .352) / innerWidth, (r.left + r.width * .644) / innerWidth]; }
  const PART = { ocd: '강박장애를', dep: '우울증을', adhd: 'ADHD를', social: '사회불안장애를' };
  async function hubLoop() {
    lock(true);
    if (!hubLoop.mounted) { CROWD.mount($('#crowd'), $('#hub-cap')); hubLoop.mounted = true; }
    while (seenIll.length < CROWD.ILLS.length) {
      ovOn('hub');
      const picked = CROWD.show(seenIll, { band: band() });
      await cutOff(350);
      const ill = await picked;
      await cutOn(0); CROWD.stop();
      await flowFor(ill);
      if (!seenIll.includes(ill.id)) seenIll.push(ill.id);
      SFX.stat(.5, .7);
      await glitch(520, 1, byId('flow'));
      await cutOn(0); SFX.off();
      await wait(320);
    }
    ovOn('hub');
    const fin = CROWD.finale({ band: band() });
    await cutOff(350);
    await fin;
    SFX.stat(1.3, .9);
    await glitch(1100, 1.4, byId('hub'));
    await cutOn(0); CROWD.stop(); SFX.off();
    await wait(800);
    finalSearch();
  }
  async function finalSearch() {
    ovOn('intro');
    await cutOff(0);
    INTRO.again(async () => {
      await cutOn(0); ovOn('end');
      const pk = window.NB_PICK;
      $('#end-pick').innerHTML = pk ? `처음에 친한 친구나 애인이 진단을 받았다면, 당신은 <b>‘${pk}’</b>를 골랐다.` : '';
      await wait(2200);
      byId('end').classList.add('in');
    });
  }
  let flowDone = null, flowPush = 0;
  function flowFor(ill) {
    const n = seenIll.length + 2, el = $('#flow'), ov = byId('flow');
    el.innerHTML = FLOWS.html(ill.id, n);
    ovOn('flow'); ov.scrollTop = 0; ov.tabIndex = -1; ov.focus({ preventScroll: true });
    cutOff(300); SFX.boom(.8);
    flowPush = 0;
    let unmount = null;
    return new Promise(res => { flowDone = () => { flowDone = null; unmount && unmount(); res(); }; unmount = FLOWS.mount(ov, () => flowDone && flowDone()); });
  }
  function flowWheel(e) {
    const ov = byId('flow');
    if (ov.scrollTop + ov.clientHeight >= ov.scrollHeight - 2 && e.deltaY > 0) { flowPush += e.deltaY; if (flowPush > 260 && flowDone) flowDone(); }
    else flowPush = 0;
  }

  /* ── 시작: 비밀번호 → 비하어 콜라주 → 타이틀 ── */
  async function collageSeq() {
    const stage = $('#collage1');
    await cutOn(0);
    ovOn('collage');
    await COLLAGE.ready(NEG.concat(NEG_L));
    const typed = (window.NB_TYPED || '').trim();
    const words = NEG.slice(); if (typed && typed.length <= 10 && !words.includes(typed)) words.splice(3, 0, typed);
    COLLAGE.build(stage, { words, labels: NEG_L, heroGlyph: true, dark: true, vert: 'PSYCHO · MENTAL CASE-01', seed: 5 + typed.length });
    cutOff(0); SFX.boom(1);
    requestAnimationFrame(() => byId('collage').classList.add('in'));
    await wait(3000);
    await cutOn(0);
    await wait(180);
    ovOn(null); startDoc();
    byId('title').classList.add('in');
    SFX.snap();
    await cutOff(0);
  }
  function startDoc(at = 0) {
    buildField();
    S.y = S.target = at; scrollTo(0, at); cur = null;
    lock(false);
  }

  INTRO.run(() => collageSeq());
  const fontsReady = Promise.race([Promise.all([
    document.fonts.load('700 22px "Galmuri11"', 'PASSWORD를 입력하세요 hint: 당신이 생각하는 정신병자 NEIGHBORS ENTER 확인 이 작품에는 깜빡이는 빛과 큰 소리가 있습니다'),
    document.fonts.load('400 22px "Galmuri11"', 'hint: 당신이 생각하는 정신병자 SUBJECT DATABASE'),
    document.fonts.load('300 40px "Noto Sans KR"', 'PASSWORD를 입력하세요'),
    document.fonts.load('900 60px "Noto Serif"', 'ERROR')
  ]), wait(2500)]);
  addEventListener('nb:begin', () => COLLAGE.ready(NEG.concat(NO, NEG_L, NO_L, ['차별은 없다'])));
  const calmB = $('#gate-calm');
  calmB.addEventListener('click', () => { calm = !calm; root.classList.toggle('calm', calm); calmB.setAttribute('aria-pressed', String(calm)); calmB.textContent = calm ? '덜 깜빡이게: 켜짐' : '빛에 민감하다면: 덜 깜빡이게'; CRT.setCalm(calm); });

  const mute = $('#mute');
  const paintMute = () => { mute.textContent = SFX.muted ? 'SOUND OFF' : 'SOUND ON'; mute.setAttribute('aria-pressed', String(SFX.muted)); };
  mute.addEventListener('click', () => { SFX.setMuted(!SFX.muted); paintMute(); }); paintMute();

  requestAnimationFrame(tick);
  const h = decodeURIComponent(location.hash.slice(1));
  if (['still', 'turn', 'meet', 'hub', 'flow', 'flow-ocd', 'flow-social', 'flow-adhd', 'flow-dep', 'again', 'finale'].includes(h)) {
    ovOn(null);
    COLLAGE.ready(NEG.concat(NO, NEG_L, NO_L)).then(async () => {
      SFX.unlock();
      if (h === 'still') { startDoc(0); openStill(); return; }
      if (h === 'turn') { startDoc(0); openStill(); await wait(200); S.y = S.target = maxY(); scrollTo(0, S.y); return turn(); }
      if (h === 'meet') { lock(true); await cutOn(0); await meet(); return hubLoop(); }
      if (h === 'hub') return hubLoop();
      if (h.startsWith('flow')) { lock(true); await flowFor(CROWD.ILLS.find(x => x.id === (h.split('-')[1] || 'ocd'))); seenIll.push(h.split('-')[1] || 'ocd'); await cutOn(0); return hubLoop(); }
      if (h === 'finale') { seenIll.push('ocd', 'dep', 'adhd', 'social'); return hubLoop(); }
      if (h === 'again') { lock(true); return finalSearch(); }
    });
  } else if (h && byId(h)) {
    ovOn(null); SFX.unlock();
    COLLAGE.ready(NEG.concat(NO, NEG_L, NO_L)).then(async () => {
      if (h === 'collage') return collageSeq();
      if (h === 'bsod' || h === 'collage2' || h === 'end') { startDoc(byId('preach').offsetTop); await wait(300); return breakdown(); }
      startDoc(byId(h).offsetTop);
    });
  } else fontsReady.then(() => INTRO.boot());
  window.NB = { glitch, S };
})();
