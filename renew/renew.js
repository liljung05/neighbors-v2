/* 리뉴얼 장면 엔진 (2차).
   - 진짜 스크롤: 휠은 부드럽게 따라 움직이고(관성), 손을 떼면 장 경계 근처에서만 자석처럼 붙는다.
     경계가 화면 안에 보이는 채로 멈추면, 지나온 방향으로 18% 넘게 밀었으면 다음 장으로, 아니면 되돌아간다.
   - 장 경계가 화면 가운데를 지날 때 잠깐 어두워진다(스크롤과 같이 움직이는 암전).
   - 인트로·콜라주·블루스크린·끝은 화면 위에 덮는 장(overlay)이고, 그동안은 스크롤을 잠근다.
   - 주소 뒤 #title, #art11 … 로 그 장부터 시작(검토용). */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const root = document.documentElement;
  const secs = $$('.sec'), byId = id => $(`[data-id="${id}"]`);
  const veil = $('#veil'), cut = $('#cut'), hudN = $('#hud-n'), live = $('#live');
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
  const S = { y: 0, target: 0, locked: true, snapping: false, lastIn: 0, dir: 1, touching: false, driving: false };
  const maxY = () => document.documentElement.scrollHeight - innerHeight;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  addEventListener('wheel', e => {
    if (e.ctrlKey || e.target.closest?.('.story-editor-panel,.emph-panel')) return;
    if (root.dataset.ov === 'flow') return flowWheel(e);
    if (root.dataset.ov === 'meet') return;
    e.preventDefault();
    if (S.locked) return;
    const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    if (atPreach() && dy > 4) return breakdown();
    if (atStillEnd() && dy > 4) return turn();
    S.snapping = false; S.lastIn = performance.now();
    if (dy) S.dir = Math.sign(dy);
    S.target = clamp(S.target + dy, 0, maxY());
  }, { passive: false });
  addEventListener('touchstart', e => { S.touching = true; S.ty = e.touches[0].clientY; S.snapping = false; }, { passive: true });
  addEventListener('touchmove', e => {
    if (e.target.closest?.('.story-editor-panel,.emph-panel,.sl-flow,.sl-meet')) return;
    if (S.locked) { e.preventDefault(); return; }
    const dy = S.ty - e.touches[0].clientY;
    if (Math.abs(dy) > 2) S.dir = Math.sign(dy);
    if (atPreach() && dy > 24) { e.preventDefault(); breakdown(); }
    if (atStillEnd() && dy > 24) { e.preventDefault(); turn(); }
  }, { passive: false });
  addEventListener('touchend', () => { S.touching = false; S.lastIn = performance.now(); }, { passive: true });
  addEventListener('keydown', e => {
    if (e.target.closest?.('input,textarea,select,[contenteditable="true"]') || root.dataset.ov === 'flow' || root.dataset.ov === 'meet') return;
    const down = ['ArrowDown', 'PageDown', ' ', 'End'].includes(e.key), up = ['ArrowUp', 'PageUp', 'Home'].includes(e.key);
    if (!down && !up) return;
    e.preventDefault();
    if (S.locked) return;
    if (down && atPreach()) return breakdown();
    if (down && atStillEnd()) return turn();
    S.dir = down ? 1 : -1; S.snapping = false; S.lastIn = performance.now();
    const step = e.key.startsWith('Arrow') ? innerHeight * .2 : innerHeight * .9;
    S.target = clamp(S.target + S.dir * step, 0, maxY());
  });
  addEventListener('scroll', () => {
    if (S.driving) return;
    S.y = S.target = scrollY; S.lastIn = performance.now(); // 터치·스크롤바로 움직인 경우
  }, { passive: true });

  function snapTarget() {
    const vh = innerHeight, y = S.y;
    let best = null;
    for (let i = 1; i < secs.length; i++) {
      const seam = secs[i].offsetTop, p = (seam - y) / vh;
      if (p <= .003 || p >= .997) continue;
      const px = Math.min(48, vh * .06);
      const forward = S.dir > 0 ? (seam - y) < vh - px : (seam - y) < px;
      best = forward ? seam : seam - vh;
      break;
    }
    return best;
  }
  function tick(now) {
    if (!S.locked) {
      const idle = now - S.lastIn > (S.touching ? 1e9 : 150);
      if (idle && !S.snapping && Math.abs(S.target - S.y) < 1.5) {
        const t = snapTarget();
        if (t !== null && Math.abs(t - S.y) > 1) { S.snapping = true; S.target = clamp(t, 0, maxY()); }
      }
    }
    const k = S.snapping ? .14 : .11;
    const ny = Math.abs(S.target - S.y) < .4 ? S.target : S.y + (S.target - S.y) * k;
    if (ny !== S.y || Math.abs(scrollY - ny) > .5) { S.y = ny; S.driving = true; scrollTo(0, ny); requestAnimationFrame(() => { S.driving = false; }); }
    if (S.snapping && S.y === S.target) S.snapping = false;
    frame();
    requestAnimationFrame(tick);
  }

  /* ── 매 프레임: 암전 띠, 현재 장, 실 ── */
  let cur = null;
  function frame() {
    const vh = innerHeight, y = S.y;
    let v = 0;
    for (let i = 1; i < secs.length; i++) {
      const p = (secs[i].offsetTop - y) / vh;
      if (p > -.1 && p < 1.1) v = Math.max(v, Math.pow(clamp(1 - Math.abs(p - .5) / .3, 0, 1), 1.4));
    }
    veil.style.opacity = v.toFixed(3);
    const mid = y + vh * .5;
    const c = secs.find(s => s.offsetTop <= mid && s.offsetTop + s.offsetHeight > mid) || secs[0];
    if (c !== cur) { const prev = cur; cur = c; enter(c, prev); }
    root.classList.toggle('on-paper', c.classList.contains('sl-long') && y > c.offsetTop + 40 && y < c.offsetTop + c.offsetHeight - vh - 2);
    // 들어온 장은 ‘in’, 화면에서 완전히 사라지면 되감는다
    secs.forEach(s => {
      const top = s.offsetTop - y, bot = top + s.offsetHeight;
      if (bot < -2 || top > vh + 2) { if (s.classList.contains('in') || s.classList.contains('done')) reset(s, top > vh); }
    });
    // 큰 숫자 → 제목: 장 윗변에 닿으면 줄어든다
    if (cur.dataset.from && cur.classList.contains('pre') && ((Math.abs(cur.offsetTop - y) < 3 && !S.touching) || y - cur.offsetTop > vh * .3)) shrink(cur);
    if (cur.dataset.id === 'art11' || Math.abs(byId('art11').offsetTop - y) < vh * 1.5) drawThreads();
  }
  function reset(s, below) {
    s.classList.remove('in');
    if (s.dataset.from && below) prime(s);
    if (s.dataset.id === 'big07') s.classList.remove('done');
  }
  function enter(s, prev) {
    const id = s.dataset.id;
    const n = secs.indexOf(s);
    hudN.textContent = `${String(n + 1).padStart(2, '0')} / ${String(secs.length).padStart(2, '0')}`;
    root.dataset.slide = id;
    root.classList.toggle('hud-dark', s.classList.contains('sl-big'));
    live.textContent = s.getAttribute('aria-label') || $('h2', s)?.textContent || '';
    if (s.dataset.from && s.classList.contains('pre')) { /* 줄어들기는 윗변에 닿았을 때 */ }
    else s.classList.add('in');
    if (s.classList.contains('sl-big')) SFX.boom(.5);
    if (id === 'ep1') SFX.boom(.32);
    if (id === 'big07' && !s.classList.contains('done') && (!prev || secs.indexOf(prev) < n)) autoPass(s);
  }

  /* 0.7%: 2초 보여 준 뒤 스스로 다음 장으로 */
  async function autoPass(s) {
    s.classList.add('done');
    S.target = s.offsetTop; S.snapping = true; lock(true);
    await wait(2300);
    S.dir = 1; S.target = byId('art07').offsetTop; S.snapping = true;
    while (Math.abs(S.y - S.target) > 1) await wait(30);
    lock(false);
  }

  /* 큰 숫자가 작아져 제목 자리로: 들어오는 동안은 큰 숫자가 화면 가운데에 있다가, 장이 자리 잡으면 줄어든다 */
  function prime(s) {
    const num = $('.num span', s), big = $(`[data-id="${s.dataset.from}"] .big span`);
    s.classList.add('pre'); s.classList.remove('in');
    num.style.transition = 'none'; num.style.transform = '';
    const r = num.getBoundingClientRect(), sr = s.getBoundingClientRect();
    const k = parseFloat(getComputedStyle(big).fontSize) / parseFloat(getComputedStyle(num).fontSize);
    const dx = innerWidth / 2 - (r.left + r.width / 2), dy = innerHeight / 2 - (r.top - sr.top + r.height / 2);
    num.style.transform = `translate(${dx}px,${dy}px) scale(${k},${k * 1.08})`;
  }
  function shrink(s) {
    const num = $('.num span', s);
    s.classList.remove('pre'); s.classList.add('shrinking');
    num.getBoundingClientRect();
    num.style.transition = 'transform 1.05s cubic-bezier(.75,0,.15,1)'; num.style.transform = '';
    setTimeout(() => { s.classList.remove('shrinking'); s.classList.add('in'); num.style.transition = ''; }, 760);
  }

  /* ── 타이틀 ── */
  const GLYPHS = [['a', 19.67, 28.47, 14.35, 43.27], ['b', 5.09, 54.1, 15.7, 18.64], ['c', 4.79, 28.4, 12.04, 26.73], ['d', 14.82, 27.31, 6.38, 19.76], ['e', 29.68, 27.59, 4.01, 20.74], ['right', 65.42, 27.59, 29.79, 45.55]];
  // 타이틀은 가운데 막대 없이 ‘정신’과 ‘병자’를 가까이(GAP), 사람들 화면은 원래 넓은 간격
  const glyphHTML = shift => GLYPHS.map(([n, x, y, w, hh], i) => `<img alt="" src="assets/glyph-${n}.svg" style="left:${(x + (n === 'right' ? -shift : shift)).toFixed(2)}%;top:${y}%;width:${w}%;height:${hh}%;--i:${i}">`).join('');
  const GAP = 12;
  $$('.sl-title .ph').forEach(h => { h.innerHTML = glyphHTML(GAP); });
  $$('.sl-title .it').forEach(t => { const l = parseFloat(t.style.left); t.style.left = (l + (l < 50 ? GAP : -GAP)).toFixed(2) + '%'; });
  $$('.hub-poster .ph').forEach(h => { h.innerHTML = glyphHTML(0); });
  const WF = '정신○자 ps○cho 미○놈 lun○tic 미○년 nut○ase 또○이 cr○zy 싸○코 lo○ny 돌○이 気○い 頭が○かしい 瘋○ 神○病 ci○glé ta○é di○gue lo○o chi○lado Bek○oppter Spi○ner pa○zo ma○uco do○do'.split(' ');
  function wordfield() {
    const wf = $('.sl-title .wf'), you = (window.NB_TYPED || '').slice(0, 12).replace(/[<>&]/g, '');
    const rows = Math.ceil(innerHeight / Math.max(34, innerHeight * .083)) + 1;
    let html = '';
    for (let r = 0; r < rows; r++) {
      const seq = WF.map((w, k) => [Math.sin((k + 1) * 91.7 + r * 13.37) * 1e4 % 1, w]).sort((a, b) => a[0] - b[0]).map(x => x[1]).slice(0, 16);
      if (you) { seq[3 + (r % 4)] = `<b>${you}</b>`; seq[11 + (r % 3)] = `<b>${you}</b>`; }
      const line = seq.join('<i></i>');
      html += `<div class="wf-row" style="--sp:${70 + (r * 37) % 50}s;--dir:${r % 2 ? 1 : -1}"><span>${line}<i></i></span><span>${line}<i></i></span></div>`;
    }
    wf.innerHTML = html;
  }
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

  /* 사진을 잇는 실: 스크롤할수록 그어진다 */
  const art11 = $('.art11'), svg = $('.threads', art11), paths = $$('path', svg), cards = $$('.ph-card', art11);
  let segs = [];
  function threads() {
    const base = art11.getBoundingClientRect();
    svg.setAttribute('width', base.width); svg.setAttribute('height', art11.offsetHeight);
    segs = paths.map((p, i) => {
      const a = cards[i].querySelector('.pc-img').getBoundingClientRect(), b = cards[i + 1].querySelector('.pc-img').getBoundingClientRect();
      const lr = a.left < b.left;
      const ax = a.left - base.left + a.width * (lr ? .78 : .22), ay = a.top - base.top + a.height * .62;
      const bx = b.left - base.left + b.width * (lr ? .3 : .7), by = b.top - base.top + b.height * .38;
      const my = (ay + by) / 2;
      p.setAttribute('d', `M${ax.toFixed(1)} ${ay.toFixed(1)} C${ax.toFixed(1)} ${(my + (by - ay) * .2).toFixed(1)} ${bx.toFixed(1)} ${(my - (by - ay) * .25).toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`);
      const len = p.getTotalLength(); p.style.strokeDasharray = len; p.style.strokeDashoffset = len;
      return { p, len, ay, by };
    });
  }
  function drawThreads() {
    if (!segs.length) return;
    const top = art11.getBoundingClientRect().top, vh = innerHeight;
    for (const s of segs) { const prog = clamp((vh * .78 - top - s.ay) / (s.by - s.ay), 0, 1); s.p.style.strokeDashoffset = (s.len * (1 - prog)).toFixed(1); }
  }

  /* ── 칸 그림 ── */
  (() => {
    const w1 = $('.w1000 .cells'), red = new Set();
    let s = 11; while (red.size < 7) { s = (s * 9301 + 49297) % 233280; red.add(Math.floor(s / 233280 * 1000)); }
    w1.innerHTML = Array.from({ length: 1000 }, (_, i) => `<i${red.has(i) ? ' class="r"' : ''} style="--n:${i}"></i>`).join('');
    $('.w100 .cells').innerHTML = Array.from({ length: 100 }, (_, i) => `<i class="${i < 50 ? 'r' : i === 50 ? 'r p' : ''}" style="--n:${i}"></i>`).join('');
  })();

  /* ── 깨짐: 설교 → 블루스크린 → '차별 없다' → 암전 ── */
  const NO = ['아직도 정신질환 차별이 있어?', '요즘 누가 차별해', '다 옛날 얘기지', '우리 회사엔 그런 거 없어', '편견 없어요', '나는 괜찮던데?', '차별이 아니라 구분이지', '요즘은 다 이해해 줘', '차별 없음', '그건 네가 예민한 거야', '다들 힘들어', '조심하는 거지', '이제 그런 사회 아니야', '누가 뭐래?', '괜한 피해의식', '差別なんてない', '没有歧视', '평등한 세상', '그런 거 없어', '요즘 세상에', '신경 안 써', '다 똑같은 사람이지', 'みんな平等', '차별은 옛말', '정신과 다니는 게 뭐 어때서'];
  const NO_L = ['NO DISCRIMINATION', 'ALL EQUAL', 'CASE CLOSED', 'NOT AN ISSUE', 'IT’S FINE', 'NO PROBLEM', 'RESOLVED', 'EQUAL-01'];
  const NEG = ['병역기피자', '정신병자', '병신', 'キチガイ', '의지부족', '神经病', '정신병호소인', '군대째는놈', '정신병자', 'メンヘラ', '미친놈', '疯子', '또라이', '싸이코', '気違い', '정신병자', '꾀병', '나약해', '精神病', '관종', '정신이상자', '頭おかしい', '핑계', '유리멘탈', '정신병자', '脑残', '의지박약', '돌아이', '精神異常者', '정신병원 가라', '미친년', '疯婆子'];
  const NEG_L = ['PSYCHO', 'LUNATIC', 'NUTJOB', 'MANIAC', 'SCHIZO', 'MENTAL CASE', 'INSANE', 'SUBJECT-07', 'TEST CASE', 'CRAZY', 'NUT-CASE', 'PSYCHO-01'];

  let broken = false;
  const atPreach = () => cur && cur.dataset.id === 'preach' && Math.abs(S.y - cur.offsetTop) < 4 && !broken;
  async function breakdown() {
    if (broken) return; broken = true; lock(true);
    SFX.stat(.9, .75);
    await glitch(750, 1);
    const b = $('#bsod');
    b.innerHTML = `<pre class="bs-text">A fatal exception 0E has occurred at 0028:C0011E36 in VXD NEIGHBORS(01)
+ 00010E36. The current application will be terminated.

*  치명적 오류: 차별을(를) 찾을 수 없습니다.
*  Press any key to terminate the current application.
*  Press CTRL+ALT+DEL again to restart your computer. You will
   lose any unsaved information in all applications.</pre>`;
    ovOn('bsod');
    const win = p => `<div class="err" style="--x:${p.x}px;--y:${p.y}px"><p class="err-h"><span>ERROR</span><i>×</i></p><div class="err-b"><b>✕</b><p><strong>ERROR</strong><small>0x0000004F · NO_DISCRIMINATION_FOUND</small></p></div><p class="err-f"><span>확인</span></p></div>`;
    const W = innerWidth, H = innerHeight, ew = Math.min(320, W * .78), eh = 130;
    b.insertAdjacentHTML('beforeend', win({ x: (W - ew) / 2, y: (H - eh) / 2 })); SFX.ping(0);
    await wait(220);
    const t0 = performance.now(); let n = 0;
    await new Promise(res => {
      const step = now => {
        const p = (now - t0) / 1000, want = Math.floor(Math.pow(Math.min(p, 1), 1.6) * 260);
        let html = '';
        while (n < want) {
          n++;
          const lane = Math.floor(n / 40), k = n % 40;
          html += win(n < 120 ? { x: (40 + lane * 90 + k * 14) % Math.max(1, W - ew), y: (30 + k * 14 + lane * 20) % Math.max(1, H - eh) } : { x: Math.random() * (W - ew * .6) - ew * .2, y: Math.random() * (H - eh * .5) - eh * .2 });
          if (n % 6 === 0) SFX.ping(n);
        }
        if (html) b.insertAdjacentHTML('beforeend', html);
        p < 1 ? requestAnimationFrame(step) : res();
      };
      requestAnimationFrame(step);
    });
    await wait(80);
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
    const st = byId('still'); st.hidden = false;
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
    for (let i = 0; i < BEATS.length; i++) {
      const b = BEATS[i];
      ov.classList.remove('in');
      COLLAGE.build(st, { words: b.words, labels: b.labels, heroText: b.hero, hero: b.hero.join(' '), vert: b.vert, seed: 11 + i * 7 });
      await cutOff(0); SFX.boom(1);
      requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add('in')));
      await wait(2700);
      const last = i === BEATS.length - 1;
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
    await new Promise(res => $('#meet-go').addEventListener('click', res, { once: true }));
    SFX.tick(); await cutOn(200); await wait(250);
  }

  const seenIll = [];
  // 타이틀 구도에서 ‘정신’과 ‘병자’ 사이(막대가 있던 자리)
  function band() { const r = $('.hub-poster').getBoundingClientRect(); if (!r.width) return null; return [(r.left + r.width * .352) / innerWidth, (r.left + r.width * .644) / innerWidth]; }
  const PART = { anx: '불안장애를', dep: '우울증을', adhd: 'ADHD를' };
  async function hubLoop() {
    lock(true);
    if (!hubLoop.mounted) { CROWD.mount($('#crowd'), $('#hub-cap')); hubLoop.mounted = true; }
    while (seenIll.length < 3) {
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

  /* ── 시작: 경고 → 비밀번호 → 비하어 콜라주 → 정신병자만 → 타이틀 ── */
  async function collageSeq() {
    const stage = $('#collage1');
    await cutOn(0);
    ovOn('collage');
    await COLLAGE.ready(NEG.concat(NEG_L));
    const typed = (window.NB_TYPED || '').trim();
    const words = NEG.slice(); if (typed && typed.length <= 10 && !words.includes(typed)) words.splice(3, 0, typed);
    COLLAGE.build(stage, { words, labels: NEG_L, heroGlyph: true, vert: 'PSYCHO · MENTAL CASE-01', seed: 5 + typed.length });
    cutOff(0); SFX.boom(1);
    requestAnimationFrame(() => byId('collage').classList.add('in'));
    await wait(3000);
    await cutOn(0); SFX.tick();
    await wait(380);
    byId('collage').classList.add('only');
    await cutOff(0);
    await wait(1000);
    await cutOn(120);
    await wait(420);
    ovOn(null); startDoc();
    await cutOff(600);
  }
  function startDoc(at = 0) {
    wordfield(); threads();
    secs.forEach(s => { if (s.dataset.from) prime(s); });
    S.y = S.target = at; scrollTo(0, at); cur = null;
    lock(false);
  }

  INTRO.run(() => collageSeq());
  const fontsReady = Promise.race([Promise.all([
    document.fonts.load('700 22px "Galmuri11"', 'PASSWORD를 입력하세요 hint: 당신이 생각하는 정신병자 NEIGHBORS ENTER 확인 이 작품에는 깜빡이는 빛과 큰 소리가 있습니다'),
    document.fonts.load('400 22px "Galmuri11"', '이 작품에는 깜빡이는 빛과 큰 소리가 있습니다. 소리를 켜고, 화면을 크게 해서 보세요. SUBJECT DATABASE'),
    document.fonts.load('900 60px "Noto Serif JP"', '警報EMERGENCY')
  ]), wait(2500)]);
  addEventListener('nb:begin', () => COLLAGE.ready(NEG.concat(NO, NEG_L, NO_L, ['차별은 없다'])));
  const calmB = $('#gate-calm');
  calmB.addEventListener('click', () => { calm = !calm; root.classList.toggle('calm', calm); calmB.setAttribute('aria-pressed', String(calm)); calmB.textContent = calm ? '덜 깜빡이게: 켜짐' : '빛에 민감하다면: 덜 깜빡이게'; CRT.setCalm(calm); });

  const mute = $('#mute');
  const paintMute = () => { mute.textContent = SFX.muted ? 'SOUND OFF' : 'SOUND ON'; mute.setAttribute('aria-pressed', String(SFX.muted)); };
  mute.addEventListener('click', () => { SFX.setMuted(!SFX.muted); paintMute(); }); paintMute();
  addEventListener('resize', () => { if (!S.locked) { threads(); } });

  requestAnimationFrame(tick);
  const h = decodeURIComponent(location.hash.slice(1));
  if (['still', 'turn', 'meet', 'hub', 'flow', 'flow-anx', 'flow-adhd', 'flow-dep', 'again', 'finale'].includes(h)) {
    ovOn(null);
    COLLAGE.ready(NEG.concat(NO, NEG_L, NO_L)).then(async () => {
      SFX.unlock();
      if (h === 'still') { startDoc(0); openStill(); return; }
      if (h === 'turn') { startDoc(0); openStill(); await wait(200); S.y = S.target = maxY(); scrollTo(0, S.y); return turn(); }
      if (h === 'meet') { lock(true); await cutOn(0); await meet(); return hubLoop(); }
      if (h === 'hub') return hubLoop();
      if (h.startsWith('flow')) { lock(true); await flowFor(CROWD.ILLS.find(x => x.id === (h.split('-')[1] || 'anx'))); seenIll.push('anx'); await cutOn(0); return hubLoop(); }
      if (h === 'finale') { seenIll.push('anx', 'dep', 'adhd'); return hubLoop(); }
      if (h === 'again') { lock(true); return finalSearch(); }
    });
  } else if (h && byId(h)) {
    ovOn(null);
    COLLAGE.ready(NEG.concat(NO, NEG_L, NO_L)).then(async () => {
      if (h === 'collage') return collageSeq();
      if (h === 'bsod' || h === 'collage2' || h === 'end') { startDoc(byId('preach').offsetTop); await wait(300); return breakdown(); }
      startDoc(byId(h).offsetTop);
      if (byId(h).dataset.from) shrink(byId(h));
    });
  } else fontsReady.then(() => INTRO.showGate());
  window.NB = { glitch, S };
})();
