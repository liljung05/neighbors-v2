/* 2부 · 막대 안의 시간 (25–31) — 취재록(당사자 7명, 2026-11) 기반 인터랙션.
   인용은 원문 그대로(맞춤법만 정리). 선의 길이는 시간을 뜻하지 않는다. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  if (!$('.jr')) return;

  /* 26 · ‘그냥’만 뒤집기 */
  $$('.jr-bands li').forEach((li, i) => {
    li.style.setProperty('--i', i);
    const say = $('.jr-say', li);
    say.innerHTML = say.innerHTML.replace(/그냥/g, '<mark>그냥</mark>');
  });

  /* 4b · 일곱 사람 — 같은 생각이 여섯 번 반복된다(타이포그래피) */
  const people = $('.jr-people');
  if (people) {
    const L = [['강박장애', '남들이 어떻게 볼까'], ['범불안장애', '남들이 어떻게 볼까'], ['사회불안장애', '남들이 어떻게 볼까'], ['우울장애', '남들이 어떻게 볼까'], ['간헐적 폭발장애', '남들이 어떻게 볼까'], ['ADHD의 부모', '남들이 어떻게 볼까'], ['PTSD', '아무도 권하지 않았다', 1]];
    people.innerHTML = L.map(([w, t, other], i) => `<p class="jr-think${other ? ' other' : ''}" style="--i:${i}"><span>${w}</span><b>${t}</b></p>`).join('');
    people.closest('figure')?.querySelector('.jr-legend')?.remove();
  }
  $$('.jr-quotes li').forEach((li, i) => li.style.setProperty('--i', i));

  /* 26 · 일곱 갈래 길 — 선의 모양은 그 사람이 말한 증상과 경험에서 나온다(시간 축척 아님) */
  const ROUTES = [
    { who: 'ADHD', form: 'scatter', helper: null, cue: '입시 중, 10분마다 다른 생각으로 새고 집은 늘 어질러졌다. 가족이 아프다고 해도 바로 반응하지 않으면 잊어버렸다.', hand: '혼자. “도저히 안 되겠어서” 병원에 갔다.', after: '매우 심한 ADHD로 진단받고 약을 처방받았다.' },
    { who: '강박장애', form: 'ortho', helper: '상담 선생님', cue: '정해 둔 도구의 위치와 간격이 흐트러지면 다른 일을 할 수 없었고, 진심으로 화가 치밀었다.', hand: '청소년 심리상담에서 만난 상담 선생님이 병원 방문을 권했다.', after: '병원에 다니게 됐고, 진단을 통해 가족도 알게 됐다.' },
    { who: '범불안장애', form: 'loops', helper: '부모', cue: '화재 기사를 본 뒤 생긴 확인 습관. 외출했다가 불안해서 다시 확인하기를 8번 반복했다. 선의 고리는 그 8번이다.', hand: '진단받았을 때의 시선이 두려워, 부모와 먼저 상의했다.', after: '직접 병원에 갔고, 진단을 받고 치료 중이다.' },
    { who: '사회불안장애', form: 'tremor', helper: '부모', cue: '사람이 조금만 있어도 걸음걸이, 호흡까지 신경 쓰게 됐다. 의식할수록 걸음은 더 떨렸다.', hand: '시선이 두려워, 부모와 먼저 상의했다.', after: '병원에 갔다. 질환은 지금도 부모와만 나눈다.' },
    { who: '우울장애', form: 'sag', helper: '부모', cue: '방에 틀어박혀 휴대폰만 보며 하루를 보냈다. 스스로 위험해질 수 있겠다고 느낀 때가 있었다(구체적인 내용은 싣지 않는다).', hand: '부모가 계속 병원에 가자고 했다. 처음에는 거절했다.', after: '병원에 갔다. 병원비는 지금도 부담이다.' },
    { who: '간헐적 폭발장애', form: 'spike', helper: '연인', cue: '술자리 다툼 끝에 가게 천막을 찢어 경찰서에 연행됐다. 연인과 다투다 휴대폰을 던져 부순 일도 있다.', hand: '경찰서에 가고 휴대폰을 부수는 일을 걱정하던 연인.', after: '병원에 다니게 됐다. 사과하며 “다신 안 그러겠다”고 노력 중이다.' },
    { who: 'PTSD', form: 'break', helper: '상담가', cue: '과거 이야기만 나오지 않으면 별다른 증상이 없었다. 어릴 적 이야기가 나오면 부모와 크게 다퉜다.', hand: '가족상담에 갔다가, 상담가가 뜻밖에 본인에게 병원을 권했다.', after: '몇 년 전부터 병원에 다닌다. 처음 깊게 털어놓은 상대도 그 상담가였다.' }
  ];
  const host = $('.jr-threads');
  if (host) {
    const X0 = 200, X1 = 880, DY = 330, sm = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
    const rnd = (n => () => (n = (n * 16807) % 2147483647) / 2147483647)(5);
    const build = (form, i) => {
      const y0 = 50 + i * 92, pts = [], N = 700; let breakAt = -1;
      for (let k = 0; k <= N; k++) {
        const t = k / N, env = t < .82 ? 1 : Math.max(0, (1 - t) / .18);
        let x = X0 + (X1 - X0) * t, y = y0 + (DY - y0) * sm((t - .5) / .5), o = 0;
        if (form === 'scatter') o = (22 * Math.sin(t * 41) + 16 * Math.sin(t * 97 + 1) + (Math.sin(t * 13) > .7 ? 26 : 0)) * env;
        if (form === 'ortho') { const s = Math.floor(t * 18); o = (s % 2 ? -26 : 0) * env; }
        if (form === 'loops' && t > .1 && t < .74) { const u = (t - .1) / .64, a = u * Math.PI * 2 * 8; x -= 26 * Math.sin(a); o = -26 * (1 - Math.cos(a)); }
        if (form === 'tremor') o = (rnd() - .5) * (6 + t * 22) * env;
        if (form === 'sag') o = 62 * Math.sin(Math.PI * Math.min(1, t / .78)) * env;
        if (form === 'spike') { const ph = (t * 16) % 1; o = (ph < .12 ? -44 * (1 - Math.abs(ph - .06) / .06) : 0) * env; }
        if (form === 'break' && t > .52 && t < .6) { if (breakAt < 0) breakAt = pts.length; o = (k % 6 < 3 ? -34 : 30); }
        pts.push([x, y + o]);
      }
      let d = '';
      pts.forEach(([x, y], k) => { const gap = form === 'break' && (k === breakAt || k === breakAt + 40); d += (k === 0 || gap ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(1); });
      return { d, y0, pts };
    };
    const shapes = ROUTES.map((r, i) => build(r.form, i));
    host.outerHTML = `<div class="jr-route" data-edit="경로 · 일곱 갈래 길">
      <div class="jr-route-pick" role="group" aria-label="한 사람의 길 고르기">${ROUTES.map((r, i) => `<button type="button" data-i="${i}" aria-pressed="false">${r.who}</button>`).join('')}</div>
      <svg class="jr-route-svg" viewBox="0 0 1000 680" role="img" aria-label="일곱 사람이 첫 진료에 이르기까지의 길. 선의 모양은 각자의 증상과 경험을 바탕으로 했고 길이는 시간을 뜻하지 않는다. 여섯 명의 길에는 손을 내민 사람이 합류한다.">
        <g class="door"><rect x="900" y="${DY - 56}" width="56" height="112"/><circle cx="944" cy="${DY}" r="3"/><text x="928" y="${DY - 70}" text-anchor="middle">첫 진료</text></g>
        ${ROUTES.map((r, i) => { const s = shapes[i], j = s.pts[Math.round(s.pts.length * .62)], h = s.pts[Math.round(s.pts.length * .46)]; return `<g class="rt" data-i="${i}" style="--i:${i}">
          <text class="rt-name" x="${X0 - 18}" y="${s.y0 + 6}" text-anchor="end">${r.who}</text>
          <path class="rt-path" pathLength="1" d="${s.d}"/>
          ${r.helper ? `<path class="rt-hand" pathLength="1" d="M${h[0]} ${h[1] - 40}C${h[0] + 50} ${h[1] - 40} ${j[0] - 40} ${j[1]} ${j[0]} ${j[1]}"/><text class="rt-helper" x="${h[0] - 6}" y="${h[1] - 48}" text-anchor="end">${r.helper}</text>` : `<text class="rt-helper alone" x="${j[0] - 10}" y="${j[1] - 26}">혼자</text>`}
          <path class="rt-hit" d="${s.d}"/></g>`; }).join('')}
      </svg>
      <dl class="jr-route-detail" aria-live="polite"><div><dt>사람</dt><dd>선이나 이름을 눌러 한 사람의 길을 따라가 보세요.</dd></div></dl>
      <p class="jr-route-note">선의 모양은 각자가 말한 증상과 경험에서 가져왔다. 범불안장애의 고리는 다시 확인하러 되돌아간 8번이다. 길이는 시간을 뜻하지 않는다. 빨간 선은 손을 내민 사람.</p>
    </div>`;
    const route = $('.jr-route'), detail = $('.jr-route-detail', route);
    const select = i => {
      route.classList.add('has-on');
      $$('.rt', route).forEach(g => g.classList.toggle('on', +g.dataset.i === i));
      $$('.jr-route-pick button', route).forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.i === i)));
      const r = ROUTES[i];
      detail.innerHTML = `<div><dt>${r.who}</dt><dd>${r.cue}</dd></div><div><dt>손을 내민 사람</dt><dd>${r.hand}</dd></div><div><dt>그 뒤</dt><dd>${r.after}</dd></div>`;
    };
    route.addEventListener('click', e => { const t = e.target.closest('[data-i]'); if (t) select(+t.dataset.i); });
  }

  /* 30 · 대답 고르기 — 당사자가 실제로 들은 말/겪은 일/바란 것 */
  const ANSWERS = {
    a: [['사회불안장애', '실제로 들은 말', '그러지 말라고, 아무도 그렇게 생각 안 한다고 하긴 하는데… 사실 딱히 도움이 되지는 않았습니다.']],
    b: [['사회불안장애', '본인이 병을 감출 때 쓰는 말', '사람들 앞에 서는 게 너무 힘듭니다. 발표 절대 못 하고 일대일로 대화도 힘듭니다. 주변에는 그냥 내향적이라고 합니다.']],
    c: [['범불안장애', '실제로 겪은 일', '증상을 고백했을 때 같이 울어 줬습니다. 말보다 그게 너무 와닿고 위로가 되었습니다.']],
    d: [['우울장애', '연인에게 처음 털어놓았을 때', '절대 말하고 싶지 않았는데… 싫으면 헤어지라는 식으로 말했는데, 다행히 함께 슬퍼해 주고 도닥여 주고 이해해 줘서 정말 고마웠습니다.'],
        ['우울장애', '조금 덜 힘들게 만든 것', '나를 받아 준 애인에게 감사를 드립니다.']]
  };
  const choices = $('.jr-choices'), answer = $('.jr-answer');
  if (choices && answer) choices.addEventListener('click', e => {
    const b = e.target.closest('button[data-r]'); if (!b) return;
    $$('button', choices).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    answer.innerHTML = ANSWERS[b.dataset.r].map(([who, tag, q]) => `<blockquote><q>${q}</q><cite><span class="jr-tag">${tag}</span>${who}</cite></blockquote>`).join('');
    const r = answer.getBoundingClientRect();
    if (r.bottom > innerHeight * .9) { const y = scrollY + r.bottom - innerHeight * .8; window.lenis ? window.lenis.scrollTo(y) : scrollTo({ top: y, behavior: 'smooth' }); }
  });

  /* 25 · 읽어 내려가면 일곱 개의 답에서 ‘그냥’만 남는다 */
  const bands = $('.jr-bands');
  if (bands) {
    const sec = bands.closest('section');
    const onG = () => { const r = sec.getBoundingClientRect(), p = (innerHeight * .5 - r.top) / r.height; bands.classList.toggle('is-gnyang', p > .42 && p < 1.1); };
    addEventListener('scroll', onG, { passive: true }); onG();
  }

  /* 비하 단어 배경 걷기: 25번이 화면에 들어오는 만큼 */
  const open = $('.jr-endure'), root = document.documentElement;
  let tick = false;
  const echo = matchMedia('(prefers-reduced-motion: reduce)').matches ? null : $('.jr-echo-lines');
  const quiet = () => { tick = false;
    if (echo) { const e = echo.getBoundingClientRect(); echo.style.setProperty('--conv', Math.min(1, Math.max(0, (innerHeight * .8 - e.top) / (innerHeight * .4))).toFixed(3)); } const r = open.getBoundingClientRect(), vh = innerHeight; root.style.setProperty('--jr-quiet', Math.min(1, Math.max(0, (vh - r.top) / (vh * .9))).toFixed(3)); };
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(quiet); } }, { passive: true });
  addEventListener('resize', quiet); quiet();

  /* 등장 */
  $$('.voices-people li').forEach((li, i) => li.style.setProperty('--i', i));
  const targets = $$('.v2-quotes li, .voices-people, .voices, .jr-bands, .jr-tally, .jr-quotes, .jr-route, .jr-pull, .jr-final, .jr-echo, .jr-lead, .jr-method');
  if (!('IntersectionObserver' in window)) { targets.forEach(t => t.classList.add('jr-in')); return; }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('jr-in'); io.unobserve(e.target); } }), { threshold: .25 });
  targets.forEach(t => io.observe(t));
})();
