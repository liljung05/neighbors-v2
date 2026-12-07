/* 리뉴얼 장면 엔진.
   - 슬라이드 단위로 착 붙는 스크롤: 휠 한 번(관성은 한 덩어리로 묶는다)·스와이프 한 번·방향키 한 번 = 한 장
   - 긴 장(sl-long)은 안에서 자유롭게 읽다가 끝에 닿은 뒤 한 번 더 밀면 다음 장
   - 장 사이는 짧은 암전, 일부는 자동으로 넘어가고(data-auto) 일부는 입력을 막는다(data-lock)
   - 주소 뒤에 #title, #art11 처럼 붙이면 인트로를 건너뛰고 그 장에서 시작한다(검토용) */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const slides = $$('.sl'), veil = $('#veil'), hudN = $('#hud-n'), live = $('#live');
  const idx = id => slides.findIndex(s => s.dataset.id === id);
  const TITLE = idx('title');
  const COUNTED = slides.slice(TITLE, idx('preach') + 1);
  let cur = 0, busy = false, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  /* ── 공용: 암전·치지직 ── */
  const st = $('#static'), sg = st.getContext('2d');
  async function glitch(ms, k = 1) {
    if (calm) k *= .35;
    const s = slides[cur];
    st.width = Math.max(80, innerWidth >> 2); st.height = Math.max(60, innerHeight >> 2);
    st.classList.add('on'); s.classList.add('gl');
    const end = performance.now() + ms;
    while (performance.now() < end) {
      const W = st.width, H = st.height, img = sg.createImageData(W, H), d = img.data;
      const a = 255 * Math.min(1, .25 + Math.random() * .6 * k);
      for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = Math.random() < .7 ? a : 0; }
      sg.putImageData(img, 0, 0);
      for (let b = 0; b < 6; b++) { sg.fillStyle = ['#fff', '#000', '#ff0030', '#00e5ff', '#0018ff'][Math.floor(Math.random() * 5)]; sg.globalAlpha = Math.random() * .8; sg.fillRect(0, Math.random() * H, W, Math.random() * H * .08); }
      sg.globalAlpha = 1;
      s.style.transform = `translate(${(Math.random() - .5) * 60 * k}px,${(Math.random() - .5) * 14 * k}px) skewX(${(Math.random() - .5) * 18 * k}deg)`;
      s.style.filter = `contrast(${1 + Math.random() * k}) ${Math.random() < .3 ? 'invert(1)' : ''}`;
      await wait(40 + Math.random() * 40);
    }
    st.classList.remove('on'); s.classList.remove('gl'); s.style.transform = ''; s.style.filter = '';
  }
  const blackOn = (ms = 170) => { veil.style.transitionDuration = ms + 'ms'; veil.classList.add('on'); return wait(ms); };
  const blackOff = (ms = 260) => { veil.style.transitionDuration = ms + 'ms'; veil.classList.remove('on'); return wait(ms); };

  /* ── 장 이동 ── */
  function show(i, dir = 1) {
    const from = slides[cur], to = slides[i];
    if (from !== to) { leave(from); from.classList.remove('is-on'); }
    to.classList.add('is-on'); cur = i;
    root.dataset.slide = to.dataset.id;
    const n = COUNTED.indexOf(to);
    hudN.textContent = n >= 0 ? `${String(n + 1).padStart(2, '0')} / ${String(COUNTED.length).padStart(2, '0')}` : '';
    root.classList.toggle('hud-on', n >= 0);
    root.classList.toggle('hud-dark', to.classList.contains('sl-big'));
    enter(to, dir);
    if (!to.hasAttribute('data-lock')) live.textContent = to.getAttribute('aria-label') || $('h2', to)?.textContent || '';
  }
  async function go(i, dir = 1, hold = 200) {
    if (busy || i < 0 || i >= slides.length || i === cur) return;
    busy = true;
    SFX.tick();
    await blackOn(160);
    await wait(hold);
    show(i, dir);
    await blackOff(240);
    busy = false; lastStep = performance.now();
  }
  function next() {
    const s = slides[cur];
    if (s.dataset.id === 'preach') return breakdown();
    if (cur + 1 < slides.length && !['bsod', 'collage2', 'end'].includes(slides[cur + 1].dataset.id)) go(cur + 1, 1, slides[cur + 1].dataset.id === 'big07' ? 380 : 200);
  }
  function prev() {
    const s = slides[cur];
    let t = s.dataset.back ? idx(s.dataset.back) : cur - 1;
    while (t > TITLE && slides[t].hasAttribute('data-lock')) t--;
    if (t >= TITLE) go(t, -1);
  }

  /* ── 입력: 휠·터치·키 ── */
  let lastWheel = 0, lastStep = 0, lastAbs = 0, locked = false, acc = 0, wasEdge = false;
  const longOf = s => s.querySelector('.scroll');
  const edge = (sc, dir) => dir > 0 ? sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 2 : sc.scrollTop <= 1;
  addEventListener('wheel', e => {
    if (document.body.classList.contains('is-gate') || e.ctrlKey) return;
    if (e.target.closest?.('.story-editor-panel,.emph-panel')) return;
    const now = performance.now(), dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY, abs = Math.abs(dy), dir = Math.sign(dy);
    const quiet = now - lastWheel > 200; lastWheel = now;
    if (quiet) { locked = false; acc = 0; }
    else if (locked && abs > lastAbs * 2 && abs > 30 && now - lastStep > 500) locked = false; // 관성 도중 새로 민 경우
    lastAbs = abs;
    const s = slides[cur];
    if (busy || s.hasAttribute('data-lock')) { e.preventDefault(); return; }
    const sc = longOf(s);
    if (sc && dir) {
      const at = edge(sc, dir);
      if (!at) { wasEdge = false; return; }                 // 안에서 읽는 중: 기본 스크롤
      if (!wasEdge && !quiet) { wasEdge = true; locked = true; } // 이번 손짓으로 끝에 닿았다: 한 번 쉰다
      wasEdge = true;
    }
    e.preventDefault();
    if (locked || !dir) return;
    acc += dy;
    if (Math.abs(acc) > 24) { locked = true; acc = 0; lastStep = now; dir > 0 ? next() : prev(); }
  }, { passive: false });

  let ty = 0, tEdge = { up: false, down: false }, tLong = null;
  addEventListener('touchstart', e => {
    if (document.body.classList.contains('is-gate')) return;
    ty = e.touches[0].clientY; tLong = longOf(slides[cur]);
    tEdge = tLong ? { down: edge(tLong, 1), up: edge(tLong, -1) } : { down: true, up: true };
  }, { passive: true });
  addEventListener('touchmove', e => {
    const s = slides[cur];
    if (e.target.closest?.('.story-editor-panel,.emph-panel,.sl-intro')) return;
    if (!longOf(s) || s.hasAttribute('data-lock')) e.preventDefault();
  }, { passive: false });
  addEventListener('touchend', e => {
    if (document.body.classList.contains('is-gate') || busy) return;
    const s = slides[cur]; if (s.hasAttribute('data-lock')) return;
    const dy = ty - e.changedTouches[0].clientY;
    if (Math.abs(dy) < 50) return;
    if (dy > 0 && tEdge.down) next();
    else if (dy < 0 && tEdge.up) prev();
  }, { passive: true });
  addEventListener('keydown', e => {
    if (document.body.classList.contains('is-gate') || e.target.closest?.('input,textarea,select,[contenteditable="true"],button')) return;
    const s = slides[cur]; if (busy || s.hasAttribute('data-lock')) return;
    const down = ['ArrowDown', 'PageDown', ' '].includes(e.key), up = ['ArrowUp', 'PageUp'].includes(e.key);
    if (!down && !up) return;
    const sc = longOf(s);
    if (sc && !edge(sc, down ? 1 : -1)) return;
    e.preventDefault(); down ? next() : prev();
  });

  /* ── 장마다 들어올 때·나갈 때 ── */
  const timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
  function leave(s) {
    timers.forEach(clearTimeout); timers.clear();
    s.classList.remove('in', 'pre');
    $$('.ph-card.is-hot', s).forEach(c => c.classList.remove('is-hot'));
  }
  function enter(s, dir) {
    const id = s.dataset.id;
    const sc = longOf(s);
    if (sc) sc.scrollTop = dir < 0 ? sc.scrollHeight : 0;
    if (s.dataset.from && dir > 0) shrinkIn(s);
    else requestAnimationFrame(() => s.classList.add('in'));
    if (s.classList.contains('sl-big')) SFX.boom(.55);
    if (id === 'ep1') SFX.boom(.35);
    if (s.dataset.auto) later(() => { busy = false; go(cur + 1, 1, 320); }, +s.dataset.auto);
    if (id === 'art11') requestAnimationFrame(threads);
    if (id === 'title') titleIn();
  }

  /* 큰 숫자가 작아져 제목 자리로 */
  function shrinkIn(s) {
    const num = $('.num span', s), bigEl = $(`[data-id="${s.dataset.from}"] .big span`);
    s.classList.add('pre');
    num.style.transition = 'none'; num.style.transform = '';
    const r = num.getBoundingClientRect();
    const fsBig = parseFloat(getComputedStyle(bigEl).fontSize), fsNum = parseFloat(getComputedStyle(num).fontSize);
    const k = fsBig / fsNum;
    const dx = innerWidth / 2 - (r.left + r.width / 2), dy = innerHeight / 2 - (r.top + r.height / 2);
    num.style.transform = `translate(${dx}px,${dy}px) scale(${k},${k * 1.08})`;
    num.getBoundingClientRect();
    later(() => {
      num.style.transition = 'transform 1.05s cubic-bezier(.75,0,.15,1)';
      num.style.transform = '';
      later(() => { s.classList.remove('pre'); s.classList.add('in'); num.style.transition = ''; }, 820);
    }, 380);
  }

  /* ── 타이틀 ── */
  const GLYPHS = [['a', 19.67, 28.47, 14.35, 43.27], ['b', 5.09, 54.1, 15.7, 18.64], ['c', 4.79, 28.4, 12.04, 26.73], ['d', 14.82, 27.31, 6.38, 19.76], ['e', 29.68, 27.59, 4.01, 20.74], ['right', 65.42, 27.59, 29.79, 45.55]];
  $$('.sl-title .ph').forEach(h => { h.innerHTML = GLYPHS.map(([n, x, y, w, hh], i) => `<img class="gl-${n}" alt="" src="assets/glyph-${n}.svg" style="left:${x}%;top:${y}%;width:${w}%;height:${hh}%;--i:${i}">`).join(''); });
  const WF = '정신○자 ps○cho 미○놈 lun○tic 미○년 nut○ase 또○이 cr○zy 싸○코 lo○ny 돌○이 気○い 頭が○かしい 瘋○ 神○病 ci○glé ta○é di○gue lo○o chi○lado Bek○oppter Spi○ner pa○zo ma○uco do○do'.split(' ');
  function wordfield() {
    const wf = $('.sl-title .wf'), you = (window.NB_TYPED || '').slice(0, 12);
    const rows = Math.ceil(innerHeight / Math.max(34, innerHeight * .083)) + 1;
    let html = '';
    for (let r = 0; r < rows; r++) {
      const seq = WF.map((w, k) => [Math.sin((k + 1) * 91.7 + r * 13.37) * 1e4 % 1, w]).sort((a, b) => a[0] - b[0]).map(x => x[1]).slice(0, 16);
      if (you) { seq[3 + (r % 4)] = `<b>${you.replace(/[<>&]/g, '')}</b>`; seq[11 + (r % 3)] = `<b>${you.replace(/[<>&]/g, '')}</b>`; }
      const line = seq.join('<i></i>');
      html += `<div class="wf-row" style="--sp:${(70 + (r * 37) % 50)}s;--dir:${r % 2 ? 1 : -1}"><span>${line}<i></i></span><span>${line}<i></i></span></div>`;
    }
    wf.innerHTML = html;
  }
  function titleIn() { wordfield(); }
  addEventListener('pointermove', e => {
    if (slides[cur].dataset.id !== 'title') return;
    root.style.setProperty('--cx', (e.clientX / innerWidth - .5).toFixed(3));
    root.style.setProperty('--cy', (e.clientY / innerHeight - .5).toFixed(3));
  });

  /* ── 11배: 사진 네 장 ── */
  const PITY = ['불쌍해', '힘내세요', '대단하다', '장하다', '응원합니다', '멋져요', '감동이에요', '그래도 웃네', '얼마나 힘들까', '도와드릴까요?', '기특해', '포기하지 마세요', '용기를 줘서 고마워요', '인간승리', '존경스러워요', '나였으면 못 했을 거야', '안쓰럽다', '천사 같아', '희망을 줘요', '눈물 나요'];
  function fillWords(el, list, n) {
    let s = ''; for (let i = 0; i < n; i++) s += `<span style="--k:${(i * 37 % 100) / 100}">${list[i % list.length]}</span> `;
    el.innerHTML = s;
  }
  fillWords($('.pc1 .pc-words'), PITY, 420);
  fillWords($('.pc3 .pc-words'), ['신체 멀쩡한 놈'], 420);
  const FX = { pity: () => SFX.soft(523), cry: () => SFX.soft(311), able: () => SFX.thud(), eye: () => SFX.beat() };
  $$('.ph-card').forEach(card => {
    const fx = card.dataset.fx;
    const on = v => { if (card.classList.contains('is-hot') === v) return; card.classList.toggle('is-hot', v); if (v) FX[fx]?.(); };
    card.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') on(true); });
    card.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') on(false); });
    card.addEventListener('click', e => { if (e.pointerType !== 'mouse') on(!card.classList.contains('is-hot')); });
    card.addEventListener('focus', () => on(true)); card.addEventListener('blur', () => on(false));
    card.addEventListener('keydown', e => { if (e.key === 'Enter') on(!card.classList.contains('is-hot')); });
  });
  if (matchMedia('(hover: none)').matches) $$('.cap-do').forEach(c => c.textContent = '눌러 보세요');

  /* 사진을 잇는 실: 스크롤할수록 그어진다 */
  const art11 = $('.art11'), svg = $('.threads', art11), paths = $$('path', svg), cards = $$('.ph-card', art11);
  let segs = [];
  function threads() {
    const base = art11.getBoundingClientRect();
    svg.setAttribute('width', base.width); svg.setAttribute('height', art11.scrollHeight);
    segs = paths.map((p, i) => {
      const a = cards[i].querySelector('.pc-img').getBoundingClientRect(), b = cards[i + 1].querySelector('.pc-img').getBoundingClientRect();
      const ax = a.left - base.left + a.width * (a.left < b.left ? .78 : .22), ay = a.top - base.top + a.height * .62;
      const bx = b.left - base.left + b.width * (a.left < b.left ? .3 : .7), by = b.top - base.top + b.height * .38;
      const my = (ay + by) / 2;
      p.setAttribute('d', `M${ax.toFixed(1)} ${ay.toFixed(1)} C${ax.toFixed(1)} ${(my + (by - ay) * .2).toFixed(1)} ${bx.toFixed(1)} ${(my - (by - ay) * .25).toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`);
      const len = p.getTotalLength(); p.style.strokeDasharray = len; p.style.strokeDashoffset = len;
      return { p, len, ay, by };
    });
    drawThreads();
  }
  function drawThreads() {
    const sc = art11.parentElement, vh = sc.clientHeight, y = sc.scrollTop;
    for (const s of segs) { const prog = Math.min(1, Math.max(0, (y + vh * .78 - s.ay) / (s.by - s.ay))); s.p.style.strokeDashoffset = (s.len * (1 - prog)).toFixed(1); }
  }
  art11.parentElement.addEventListener('scroll', drawThreads, { passive: true });
  addEventListener('resize', () => { if (slides[cur].dataset.id === 'art11') threads(); });

  /* ── 칸 그림 ── */
  (function waffles() {
    const w1 = $('.w1000 .cells'), red = new Set();
    let s = 11; while (red.size < 7) { s = (s * 9301 + 49297) % 233280; red.add(Math.floor(s / 233280 * 1000)); }
    w1.innerHTML = Array.from({ length: 1000 }, (_, i) => `<i${red.has(i) ? ' class="r"' : ''} style="--n:${i}"></i>`).join('');
    const w2 = $('.w100 .cells');
    w2.innerHTML = Array.from({ length: 100 }, (_, i) => `<i class="${i < 50 ? 'r' : i === 50 ? 'r p' : ''}" style="--n:${i}"></i>`).join('');
  })();

  /* ── 깨짐: 설교 → 블루스크린 → '차별 없다' → 암전 ── */
  const NO = ['아직도 정신질환 차별이 있어?', '요즘 누가 차별해', '다 옛날 얘기지', '우리 회사엔 그런 거 없어', '편견 없어요', '나는 괜찮던데?', '차별이 아니라 구분이지', '요즘은 다 이해해 줘', '정신과 다니는 게 뭐 어때서', '차별 없음', '그건 네가 예민한 거야', '다들 힘들어', '조심하는 거지 차별은 아니지', '이제 그런 사회 아니야', '누가 뭐래?', '괜한 피해의식', '差別なんてない', '没有歧视', 'NO DISCRIMINATION', 'WE ARE ALL EQUAL', '평등한 세상', '그런 거 없어', '요즘 세상에', 'IT’S NOT THAT DEEP', '신경 안 써', '다 똑같은 사람이지', 'みんな平等', '大家都一样'];
  const NEG = ['병역기피자', 'キチガイ', '병신', 'PSYCHO', '의지부족', '神经病', '정신병호소인', 'LUNATIC', '군대째는놈', 'メンヘラ', '미친놈', '疯子', '또라이', 'NUTJOB', '싸이코', '気違い', '꾀병', 'MANIAC', '나약해', '精神病', '관종', 'SCHIZO', '정신이상자', '頭おかしい', '핑계', 'CRAZY', '유리멘탈', '脑残', '의지박약', 'MENTAL', '돌아이', '精神異常者', '정신병원 가라', 'INSANE', '미친년', '疯婆子'];

  async function breakdown() {
    if (busy) return; busy = true;
    SFX.stat(.9, .75);
    await glitch(750, 1);
    // 블루스크린
    const b = $('#bsod');
    b.innerHTML = `<pre class="bs-text">A fatal exception 0E has occurred at 0028:C0011E36 in VXD NEIGHBORS(01)
+ 00010E36. The current application will be terminated.

*  치명적 오류: 차별을(를) 찾을 수 없습니다.
*  Press any key to terminate the current application.
*  Press CTRL+ALT+DEL again to restart your computer. You will
   lose any unsaved information in all applications.</pre>`;
    show(idx('bsod'));
    const win = i => `<div class="err" style="--x:${i.x}px;--y:${i.y}px"><p class="err-h"><span>ERROR</span><i>×</i></p><div class="err-b"><b>✕</b><p><strong>ERROR</strong><small>0x0000004F · NO_DISCRIMINATION_FOUND</small></p></div><p class="err-f"><span>확인</span></p></div>`;
    const W = innerWidth, H = innerHeight, ew = Math.min(320, W * .78), eh = 130;
    const first = { x: (W - ew) / 2, y: (H - eh) / 2 };
    b.insertAdjacentHTML('beforeend', win(first)); SFX.ping(0);
    await wait(220);
    const t0 = performance.now(); let n = 0;
    await new Promise(res => {
      const step = now => {
        const p = (now - t0) / 1000, want = Math.floor(Math.pow(Math.min(p, 1), 1.6) * 260);
        let html = '';
        while (n < want) {
          n++;
          const lane = Math.floor(n / 40), k = n % 40;
          const pt = n < 120 ? { x: (40 + lane * 90 + k * 14) % Math.max(1, W - ew), y: (30 + k * 14 + lane * 20) % Math.max(1, H - eh) } : { x: Math.random() * (W - ew * .6) - ew * .2, y: Math.random() * (H - eh * .5) - eh * .2 };
          html += win(pt);
          if (n % 6 === 0) SFX.ping(n);
        }
        if (html) b.insertAdjacentHTML('beforeend', html);
        p < 1 ? requestAnimationFrame(step) : res();
      };
      requestAnimationFrame(step);
    });
    await wait(80);
    veil.style.transitionDuration = '0ms'; veil.classList.add('on'); SFX.off();
    await wait(1000);
    // '차별 없다' 콜라주
    show(idx('collage2'));
    COLLAGE.build($('#collage2'), { words: NO, hero: '차별은 없다', vert: ['NO DISCRIMINATION', '差別ナシ'], seed: 3 });
    veil.classList.remove('on'); SFX.boom(1);
    requestAnimationFrame(() => slides[cur].classList.add('in'));
    await wait(3000);
    SFX.stat(.6, .8);
    await glitch(520, 1);
    veil.style.transitionDuration = '0ms'; veil.classList.add('on'); SFX.off();
    await wait(1100);
    show(idx('end'));
    await blackOff(600);
    busy = false; lastStep = performance.now();
  }

  /* ── 시작: 경고 → 비밀번호 → 비하어 콜라주 → 정신병자만 → 타이틀 ── */
  async function collageSeq() {
    const stage = $('#collage1');
    veil.style.transitionDuration = '0ms'; veil.classList.add('on');
    show(idx('collage'));
    await COLLAGE.ready(NEG.concat(['정신병자']));
    const typed = (window.NB_TYPED || '').trim();
    const words = NEG.slice(); if (typed && typed.length <= 10 && !words.includes(typed)) words.splice(5, 0, typed);
    COLLAGE.build(stage, { words, heroGlyph: true, vert: ['PSYCHO · 精神病者', 'MENTAL CASE · 01'], seed: 5 + typed.length });
    veil.classList.remove('on'); SFX.boom(1);
    requestAnimationFrame(() => slides[cur].classList.add('in'));
    await wait(3000);
    veil.classList.add('on'); SFX.tick();
    await wait(380);
    slides[cur].classList.add('only');
    veil.classList.remove('on');
    await wait(1000);
    veil.style.transitionDuration = '120ms'; veil.classList.add('on');
    await wait(520);
    show(TITLE);
    veil.style.transitionDuration = '500ms'; veil.classList.remove('on');
    await wait(500);
    lastStep = performance.now();
  }

  INTRO.run(() => collageSeq());
  const startFonts = () => Promise.race([Promise.all([
    document.fonts.load('700 22px "Galmuri11"', 'PASSWORD를 입력하세요 hint: 당신이 생각하는 정신병자 NEIGHBORS ENTER 확인'),
    document.fonts.load('400 22px "Galmuri11"', 'abc 가'),
    document.fonts.load('900 60px "Noto Serif JP"', '警報EMERGENCY')
  ]), wait(2500)]);
  async function begin(c) {
    calm = calm || c;
    SFX.unlock();
    await startFonts();
    COLLAGE.ready(NEG.concat(NO, ['정신병자', '차별은 없다'])); // 뒤에서 쓸 글꼴을 미리
    INTRO.start(calm);
  }
  $('#gate-start').addEventListener('click', () => begin(false));
  $('#gate-calm').addEventListener('click', () => begin(true));

  $('#replay').addEventListener('click', () => { location.hash = ''; location.reload(); });
  const mute = $('#mute');
  const paintMute = () => { mute.textContent = SFX.muted ? 'SOUND OFF' : 'SOUND ON'; mute.setAttribute('aria-pressed', String(SFX.muted)); };
  mute.addEventListener('click', () => { SFX.setMuted(!SFX.muted); paintMute(); }); paintMute();

  /* 검토용 바로가기: #title, #art11 … */
  const h = decodeURIComponent(location.hash.slice(1));
  if (h && idx(h) > 0) {
    document.body.classList.remove('is-gate'); $('#gate').hidden = true;
    COLLAGE.ready(NEG.concat(NO, ['정신병자', '차별은 없다'])).then(() => {
      const i = idx(h);
      if (h === 'collage') return collageSeq();
      if (h === 'bsod' || h === 'collage2') { show(idx('preach')); return breakdown(); }
      show(i);
    });
  }
  window.NB = { go: id => go(idx(id)), glitch };
})();
