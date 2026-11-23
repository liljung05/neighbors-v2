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

  /* 27 · 일곱 사람 */
  const people = $('.jr-people');
  if (people) {
    const kinds = ['self', 'self', 'self', 'self', 'self', 'family', 'none'];
    const shape = '<circle cx="5" cy="3.5" r="3"/><path d="M1.3 16V10.6Q1.3 7.7 5 7.7Q8.7 7.7 8.7 10.6V16Z"/>';
    people.innerHTML = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><pattern id="jr-hatch" width="1.6" height="1.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width=".7" height="1.6" fill="#e0453a"/></pattern></defs></svg>'
      + kinds.map((k, i) => `<svg viewBox="0 0 10 16" style="--i:${i}" aria-hidden="true"><g class="k-${k}"${k === 'family' ? ' stroke="#e0453a" stroke-width=".5"' : ''}>${shape}</g></svg>`).join('');
  }
  $$('.jr-quotes li').forEach((li, i) => li.style.setProperty('--i', i));

  /* 28 · 일곱 갈래 선 */
  const THREADS = [
    { who: 'ADHD', cue: '입시 중, 10분마다 다른 생각으로 새고 집은 늘 어질러졌다. 가족이 아프다고 해도 바로 반응하지 않으면 잊어버렸다.', hand: null, alone: '스스로. “도저히 안 되겠어서” 병원에 갔다.', after: '매우 심한 ADHD로 진단받고 약을 처방받았다.' },
    { who: '강박장애', cue: '정해 둔 도구의 위치와 순서가 흐트러지면 진심으로 화가 치밀었다.', hand: '청소년 심리상담에서 만난 상담 선생님이 병원 방문을 권했다.', after: '병원에 다니게 됐고, 진단을 통해 가족도 알게 됐다.' },
    { who: '범불안장애', cue: '화재 기사를 본 뒤 생긴 확인 습관. 외출했다가 불안해서 다시 확인하기를 8번 반복했다.', hand: '진단받았을 때의 시선이 두려워, 부모님과 먼저 상의했다.', after: '직접 병원에 갔고, 진단을 받고 치료 중이다.' },
    { who: '사회불안장애', cue: '사람이 조금만 있어도 걸음걸이, 호흡까지 신경 쓰게 됐다.', hand: '시선이 두려워, 부모님과 먼저 상의했다.', after: '병원에 갔다. 질환은 지금도 부모님과만 나눈다.' },
    { who: '우울장애', cue: '스스로 위험해질 수 있겠다고 느낀 때가 있었다. (구체적인 내용은 싣지 않는다.)', hand: '방에 틀어박혀 있는 동안 부모님이 계속 병원에 가자고 했다. 처음에는 거절했다.', after: '병원에 갔다. 병원비는 지금도 부담이다.' },
    { who: '간헐적 폭발장애', cue: '술자리 다툼 끝에 가게 천막을 찢어 경찰서에 연행됐다.', hand: '경찰서에 가고 휴대폰을 부수는 일을 걱정하던 연인.', after: '병원에 다니게 됐다.' },
    { who: 'PTSD', cue: '어릴 적 이야기가 나오면 부모님과 크게 다퉜다. 젊을 때는 이런 병이 잘 알려지지 않았다.', hand: '가족상담에 갔다가, 상담가가 뜻밖에 본인에게 병원을 권했다.', after: '몇 년 전부터 병원에 다닌다. 처음으로 깊게 털어놓은 상대도 상담가였다.' }
  ];
  const list = $('.jr-threads');
  if (list) {
    list.innerHTML = THREADS.map((t, i) => `<li style="--i:${i}">
      <button type="button" class="jr-thread" aria-expanded="false" aria-controls="jr-td-${i}">
        <span class="jr-who">${t.who}</span>
        <svg viewBox="0 0 1000 44" preserveAspectRatio="none" aria-hidden="true">
          <path class="t-endure" pathLength="1" d="M0 22H540L556 6L574 38L590 22H620"/>
          ${t.hand ? '<path class="t-hand" pathLength="1" d="M520 -10C575 -10 590 22 620 22"/>' : ''}
          <rect class="t-help" x="620" y="16" width="380" height="12"/>
        </svg>
        <span class="sr">${t.hand ? '누군가 손을 내밀었다' : '혼자 병원에 갔다'} — 눌러서 펼치기</span>
      </button>
      <dl class="jr-thread-detail" id="jr-td-${i}">
        <div><dt>꺾인 순간</dt><dd>${t.cue}</dd></div>
        <div><dt>곁에 있던 사람</dt><dd${t.hand ? '' : ' class="is-alone"'}>${t.hand || t.alone}</dd></div>
        <div><dt>그 뒤</dt><dd>${t.after}</dd></div>
      </dl></li>`).join('');
    list.insertAdjacentHTML('afterend', '<ul class="jr-legend-path" aria-hidden="true"><li><i></i>그냥 버틴 시간 · 꺾임</li><li><i></i>손을 내민 사람</li><li><i></i>첫 도움</li></ul>');
    list.addEventListener('click', e => {
      const btn = e.target.closest('.jr-thread'); if (!btn) return;
      const li = btn.parentElement, open = !li.classList.contains('is-open');
      $$('li', list).forEach(x => { x.classList.remove('is-open'); $('.jr-thread', x).setAttribute('aria-expanded', 'false'); });
      if (open) { li.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); }
    });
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
  const targets = $$('.voices-people, .voices, .jr-bands, .jr-tally, .jr-quotes, .jr-threads, .jr-pull, .jr-final, .jr-echo, .jr-lead, .jr-method');
  if (!('IntersectionObserver' in window)) { targets.forEach(t => t.classList.add('jr-in')); return; }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('jr-in'); io.unobserve(e.target); } }), { threshold: .25 });
  targets.forEach(t => io.observe(t));
})();
