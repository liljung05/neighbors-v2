/* 질환별 흐름(제안1의 내용을 제안2의 연출로).
   공통 순서: 장 카드 → 흔히 듣는 말 → 겪는 문제를 보여 주는 인터랙션 → 당사자의 이야기 → 숫자 → “여전히 ~게 생각하시나요?”
   - 인용은 제안1(old.html)의 당사자 인터뷰 원문 그대로. 수치는 data.js와 제안1에 있던 출처 그대로(추정 없음).
   - 우울증은 data.js에 주요우울장애 값이 없어서, 제안1처럼 ‘같은 우울 계열’ 기분부전장애 값만 그 이름으로 쓴다.
   흐름은 덮는 장(.sl-flow) 안에서 그대로 스크롤된다. 끈적이는 구간(.trk)은 그 장의 스크롤 위치로 움직인다. */
window.FLOWS = (() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const data = id => (window.NEIGHBORS_DATA || []).find(d => d.id === id);
  const DOM = ['일', '가정관리', '사회생활', '가까운 관계'];
  const SRC = {
    kessler: ['Kessler 외, 2005', 'https://jamanetwork.com/journals/jamapsychiatry/fullarticle/208678'],
    wang: ['Wang 외, 2005', 'https://jamanetwork.com/journals/jamapsychiatry/fullarticle/208684'],
    druss: ['Druss 외, 2009', 'https://pubmed.ncbi.nlm.nih.gov/18283278/'],
    faraone: ['Faraone·Larsson, 2019', 'https://www.nature.com/articles/s41380-018-0070-0'],
    sullivan: ['Sullivan 외, Am J Psychiatry, 2000', 'https://doi.org/10.1176/appi.ajp.157.10.1552']
  };
  const src = keys => `<p class="fl-src">${keys.map(k => `<a href="${SRC[k][1]}" target="_blank" rel="noopener">${SRC[k][0]} ↗</a>`).join(' · ')}</p>`;
  const NO = '一二三四五六七八九';

  /* ── 조각 ── */
  const card = (n, ill, who) => `<header class="fl-card"><p class="fl-no">第${NO[n - 1]}話</p><div><h2 class="fl-t">${ill.name}</h2><p class="fl-en">${ill.en}</p><p class="fl-who">${who}</p></div></header>`;
  const stamp = t => t.split(/(<br>)/).map(p => p === '<br>' ? '<br>' : p.split(' ').map((w, i) => `<span style="--k:${i}">${w}</span>`).join(' ')).join('');
  const say = (q, who) => `<section class="fl-say rv"><p class="fl-k">흔히 듣는 말 · ${who}</p><blockquote class="fl-say-q">${stamp(q)}</blockquote></section>`;
  const voices = (list, cls = '') => `<div class="fl-voices ${cls}">${list.map(([q, c]) => `<blockquote class="rv"><p>${q}</p><cite>${c}</cite></blockquote>`).join('')}</div>`;
  const coda = t => `<p class="fl-coda rv">${t}</p>`;
  const ask = q => `<section class="fl-end"><p class="fl-q rv">${q}</p><button type="button" class="fl-back">[ 다른 사람 찾기 ]</button><p class="fl-hint">끝까지 내리면 사람들에게 돌아갑니다</p></section>`;
  const big = (num, unit, txt, keys) => `<section class="fl-big rv"><p class="fl-bn"><b>${num}</b><span>${unit}</span></p><p class="fl-bt">${txt}</p>${src(keys)}</section>`;
  function life(d, label) {
    const max = 50, on = d.onset, end = d.onset + d.delay, pc = v => (v / max * 100).toFixed(2) + '%';
    const ticks = [0, 10, 20, 30, 40, 50].map(v => `<i style="left:${pc(v)}"><span>${v}</span></i>`).join('');
    const sds = d.sds ? `<div class="fl-sds rv"><p class="fl-k">${label}가 생활에 미치는 영향 · 0 방해 없음 – 10 극심한 방해</p>${d.sds.map((v, i) => `<div class="sd"><span>${DOM[i]}</span><i><b style="--w:${v * 10}%"></b></i><em>${v.toFixed(1)}</em></div>`).join('')}<p class="fl-note">셰한 장애 척도(SDS) 평균. 지난 1년 중 가장 심했던 한 달을 떠올려 답한 자기평가다.</p></div>` : '';
    return `<section class="fl-life">
      <div class="fl-tl rv"><p class="fl-k">${label} · 첫 발병에서 첫 도움까지</p>
        <div class="tl"><div class="tl-axis">${ticks}</div><b class="tl-wait" style="left:${pc(on)};width:${pc(d.delay)}"></b><i class="tl-on" style="left:${pc(on)}"></i><i class="tl-end" style="left:${pc(end)}"></i>
          <p class="tl-l1" style="left:${pc(on)}">첫 발병 중앙값 <b>${on}세</b></p><p class="tl-l2" style="left:${pc(end)}">첫 도움까지 중앙값 <b>${d.delay}년</b></p></div>
        <p class="fl-note">서로 다른 응답자 집단의 두 중앙값을 이어 붙인 도식이다. 막대의 끝이 한 사람의 실제 첫 도움 나이를 뜻하지는 않는다.</p></div>
      ${sds}
      ${d.scene ? `<blockquote class="fl-scene rv"><p>${d.scene}</p><footer>장면 예시 · 실제 당사자의 증언이 아닙니다</footer></blockquote>` : ''}
      ${d.voice ? `<blockquote class="fl-voice rv"><p>${d.voice}</p><footer>취재 · ${label} 당사자의 말</footer></blockquote>` : ''}
      ${src(['kessler', 'wang'].concat(d.sds ? ['druss'] : []))}
    </section>`;
  }
  const PERSON = r => `<svg viewBox="0 0 10 22" class="${r ? 'r' : ''}" aria-hidden="true"><rect x="3" y="0" width="4" height="4"/><rect x="2" y="5" width="6" height="8"/><rect x="0" y="5" width="2" height="7"/><rect x="8" y="5" width="2" height="7"/><rect x="2" y="13" width="2.6" height="9"/><rect x="5.4" y="13" width="2.6" height="9"/></svg>`;

  /* ── 질환별 ── */
  const ANSWERS = {
    a: [['사회불안장애', '실제로 들은 말', '그러지 말라고, 아무도 그렇게 생각 안 한다고 하긴 하는데… 사실 딱히 도움이 되지는 않았습니다.']],
    b: [['사회불안장애', '본인이 병을 감출 때 쓰는 말', '사람들 앞에 서는 게 너무 힘듭니다. 발표 절대 못 하고 일대일로 대화도 힘듭니다. 주변에는 그냥 내향적이라고 합니다.']],
    c: [['범불안장애', '실제로 겪은 일', '증상을 고백했을 때 같이 울어 줬습니다. 말보다 그게 너무 와닿고 위로가 되었습니다.']],
    d: [['우울장애', '연인에게 처음 털어놓았을 때', '절대 말하고 싶지 않았는데… 싫으면 헤어지라는 식으로 말했는데, 다행히 함께 슬퍼해 주고 도닥여 주고 이해해 줘서 정말 고마웠습니다.'],
        ['우울장애', '조금 덜 힘들게 만든 것', '나를 받아 준 애인에게 감사를 드립니다.']]
  };
  const BUILD = {
    anx: n => card(n, { name: '불안장애', en: 'ANXIETY DISORDER' }, '답하는 사람 · 강박장애, 범불안장애, 사회불안장애')
      + say('“‘정병 생긴다’ 뭐 이런 거는<br>진짜 정신병이 아니니까<br>그냥 쓰는 거죠.”', '일반인 1')
      + `<section class="trk trk-morph" style="--len:420"><div class="stk">
          <p class="mo-w" data-w="0">정병 생긴다</p><p class="mo-w" data-w="1">정병</p><p class="mo-w mo-red" data-w="2">정신병자</p>
          <div class="mo-q"><p>그냥 진단받는 것이 두려웠습니다. 확정이 나게 되는 거잖아요, 제가 <b>정신병자</b>라고.</p><p class="mo-cap">강박장애 · 범불안장애 · 사회불안장애 — 세 사람이 따로 쓴 대답이 한 글자도 다르지 않았다.</p></div>
          <p class="trk-hint">스크롤</p></div></section>`
      + `<section class="fl-why"><h3 class="fl-h rv">“도움받을 기회가 있었는데<br>왜 이어지지 않았나요?”</h3>
          <figure class="fl-tally rv"><div class="ppl">${[1, 1, 1, 1, 1, 1, 0].map(PERSON).join('')}</div><figcaption><b>7명 중 6명</b>은 ‘남들이 어떻게 볼까’ 때문에 도움을 미뤘다.</figcaption></figure>`
      + voices([['좀 그렇잖아요, 정신병자 같고. 이런 걸 어떻게 얘기합니까, 남들한테.', '사회불안장애'], ['부모님이 계속 가자고 했지만 제가 거절했습니다. 우울증 환자가 된다는 말이 좀 별로잖아요. 사람들도 이상하게 볼 거고.', '우울장애'], ['어릴 때 주변에서 검사받아 보라고 했는데, 부모님께서 시선이 의식되어 안 했다고 합니다.', 'ADHD'], ['그냥 정신병자 낙인받기 싫었고, 밖에 나가기 싫었습니다. 부모님과 애인 말고는 절대 말하지 않습니다. 정신병자 취급받기 싫어요.', '우울장애'], ['제 병은 드러나지 않아서, 누가 권한 적은 따로 없었습니다.', 'PTSD']])
      + coda('그들이 두려워한 건 병 자체가 아니었다. 진단을 받는 순간 스스로에게 붙을 이름, ‘정신병자’였다. 그 이름에 무엇이 담겨 있기에 이토록 두려운 걸까.') + `</section>`
      + life(data('gad'), '범불안장애')
      + `<section class="fl-reply"><h3 class="fl-h rv">친구가 털어놓는다.<br>“나 사실, 불안장애가 있어.”</h3><p class="fl-note rv">당신이라면 어떻게 답할까요? 하나를 골라 보세요. 당사자가 실제로 들었거나 바란 반응이 이어집니다.</p>
          <div class="fl-choices rv" role="group" aria-label="대답 고르기"><button type="button" data-r="a" aria-pressed="false">“에이, 그러지 마. 아무도 너 그렇게 생각 안 해.”</button><button type="button" data-r="b" aria-pressed="false">“너 그냥 내향적인 거 아니야?”</button><button type="button" data-r="c" aria-pressed="false">말없이 같이 울어 준다.</button><button type="button" data-r="d" aria-pressed="false">“말해 줘서 고마워. 이상하게 안 볼게.”</button></div>
          <div class="fl-answer" aria-live="polite"></div>`
      + coda('도움이 된 건 고쳐 주려는 말이 아니었다. 범불안장애 당사자는 같이 울어 준 사람을, 우울장애 당사자는 함께 슬퍼해 준 연인을 기억했다. 사회불안장애 당사자가 바란 것도 하나였다. “이상하게 바라보지만 않았으면 합니다.”') + `</section>`
      + ask('여전히 <i>‘정병’</i>은<br>그냥 하는 말이라고<br>생각하시나요?'),

    adhd: n => card(n, { name: 'ADHD', en: 'ATTENTION-DEFICIT / HYPERACTIVITY DISORDER' }, '답하는 사람 · ADHD, 디자인과 학생')
      + say('“ADHD 이런 건<br>상관없는데.”', '일반인 1')
      + `<section class="trk trk-days" style="--len:460"><div class="stk">
          <p class="dy-n"><b>1</b><span>일째</span></p>
          <p class="dy-l" data-d="1">여행에서 돌아왔다.</p><p class="dy-l" data-d="2">평소처럼 지낸다.</p><p class="dy-l dy-30" data-d="30">캐리어가 없다는 걸 알았다.<br>공항에 두고 온 지 한 달째였다.</p>
          <p class="trk-hint">스크롤</p></div></section>`
      + voices([['과제입니다. 처음부터 끝까지 정말 10분 단위로 다른 길로 새 버립니다.', 'ADHD · 가장 힘든 일'], ['어릴 때 주변에서 검사받아 보라고 했는데, 부모님께서 시선이 의식되어 안 했다고 합니다.', 'ADHD · 진단이 늦어진 이유'], ['그냥 의지로 버티려고 했는데, 사실 스트레스만 받고 실패해 왔습니다.', 'ADHD · 진단 전']], 'fl-wide')
      + life(data('adhd'), 'ADHD')
      + big('74', '%', 'ADHD 증상 차이 중 유전으로 설명되는 몫', ['faraone'])
      + coda('‘상관없는 병’의 한 달은 이랬다. 그리고 그 ‘괜찮은 병’조차, 남들 시선 때문에 검사를 미뤘다.')
      + ask('여전히 <i>ADHD</i>는<br>상관없는 병이라고<br>생각하시나요?'),

    dep: n => card(n, { name: '우울증', en: 'DEPRESSION' }, '답하는 사람 · 우울장애, 칸예를 좋아하는 디자인과 학생')
      + say('“누구나 힘들어요.<br>그냥 사람 차이예요.”', '일반인 2')
      + `<section class="trk trk-split" style="--len:620"><div class="stk">
          <p class="sp-a">친구들 만날 때는 그냥 아무렇지 않습니다.<br>실제로 만날 때까지는 막 그렇게 우울하지 않습니다.</p>
          <p class="sp-b">그냥 헤어지는 순간부터<br>다시 돌아갈 뿐이죠.</p>
          <ol class="sp-s">
            <li>일반인 2가 본 건 만나는 동안의 모습뿐이었다.</li>
            <li>헤어지고 나면 방에 틀어박혀 휴대폰만 보며 하루를 보냈다.</li>
            <li><q>그냥 버텼습니다. 버텼다기보다는 그냥 우울하고 있었습니다.</q><cite>도움을 받기 전에는</cite></li>
            <li><q>제가 이러는 게 의지 문제라고 합니다. 노력하지 않는 거고요. 뭐 틀린 것 같지 않고, 저도 제가 마음에 들지 않습니다. 설득하고 싶은 마음은 저런 말들을 들으면서 사라지게 되었습니다.</q><cite>주변에서 들어 온 말</cite></li>
            <li><q>부모님과 애인 말고는 절대 말하지 않습니다. 정신병자 취급받기 싫어요.</q><cite>지금도</cite></li>
          </ol>
          <p class="trk-hint">스크롤</p></div></section>`
      + big('37', '%', '주요우울장애 증상 차이 중 유전으로 설명되는 몫', ['sullivan'])
      + `<section class="fl-life"><div class="fl-tl rv"><p class="fl-k">같은 우울 계열 · 기분부전장애</p><p class="fl-bt">첫 발병 중앙값 <b>${data('dysthymia').onset}세</b>, 처음 도움을 받기까지 중앙값 <b>${data('dysthymia').delay}년</b>.</p><ol class="yrs" aria-hidden="true">${'<li></li>'.repeat(data('dysthymia').delay)}</ol>${src(['kessler', 'wang'])}</div></section>`
      + coda('누구나 힘들다는 말은 맞다. 다만 이 사람의 힘듦은, 헤어진 뒤에 시작됐다.')
      + ask('여전히 <i>우울</i>은<br>사람 차이라고<br>생각하시나요?')
  };

  /* ── 움직임 ── */
  function mount(ov, done) {
    const tracks = $$('.trk', ov), io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }), { root: ov, threshold: .25 });
    $$('.rv', ov).forEach(el => io.observe(el));
    const state = new Map();
    const tick = () => {
      const vh = ov.clientHeight;
      for (const t of tracks) {
        const p = clamp((ov.scrollTop - t.offsetTop) / Math.max(1, t.offsetHeight - vh), 0, 1);
        if (state.get(t) === p) continue; state.set(t, p);
        if (t.classList.contains('trk-morph')) morph(t, p);
        else if (t.classList.contains('trk-days')) days(t, p);
        else if (t.classList.contains('trk-split')) split(t, p);
      }
      // 끝에서 더 내리면 돌아간다(터치)
    };
    ov.addEventListener('scroll', tick, { passive: true }); tick();
    // 대답 고르기
    const ch = $('.fl-choices', ov), an = $('.fl-answer', ov);
    if (ch) ch.addEventListener('click', e => {
      const b = e.target.closest('button[data-r]'); if (!b) return;
      $$('button', ch).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      an.innerHTML = ANSWERS[b.dataset.r].map(([who, tag, q]) => `<blockquote><p>${q}</p><cite><span>${tag}</span>${who}</cite></blockquote>`).join('');
      window.SFX && SFX.soft(523);
    });
    $('.fl-back', ov)?.addEventListener('click', done);
    let pull = 0;
    ov.addEventListener('touchstart', e => { pull = e.touches[0].clientY; }, { passive: true });
    ov.addEventListener('touchend', e => { if (ov.scrollTop + ov.clientHeight >= ov.scrollHeight - 2 && pull - e.changedTouches[0].clientY > 80) done(); }, { passive: true });
    return () => { ov.removeEventListener('scroll', tick); io.disconnect(); };
  }
  let last = {};
  function morph(t, p) {
    const k = p < .22 ? 0 : p < .44 ? 1 : 2;
    if (last.mo !== k) { last.mo = k; window.SFX && (k === 2 ? SFX.thud(.8) : SFX.tick()); t.classList.remove('flick'); void t.offsetWidth; t.classList.add('flick'); }
    $$('.mo-w', t).forEach(w => w.classList.toggle('on', +w.dataset.w === k));
    t.classList.toggle('q', p > .68);
    $('.mo-red', t).style.setProperty('--s', (1 + clamp((p - .44) / .24, 0, 1) * .18).toFixed(3));
  }
  function days(t, p) {
    const d = p < .18 ? 1 : p < .34 ? 2 : p < .86 ? 2 + Math.round((p - .34) / .52 * 28) : 30;
    const n = $('.dy-n b', t); if (n.textContent !== String(d)) { n.textContent = d; if (d > 2 && d < 30 && window.SFX) SFX.key(); if (d === 30 && window.SFX) SFX.thud(.9); }
    $$('.dy-l', t).forEach(l => { const ld = +l.dataset.d; l.classList.toggle('on', ld === 30 ? d === 30 : ld === 2 ? d >= 2 && d < 30 : d === 1); });
    t.classList.toggle('d30', d === 30);
  }
  function split(t, p) {
    const dark = p > .26;
    if (t.classList.contains('dark') !== dark) { t.classList.toggle('dark', dark); window.SFX && dark && SFX.off(); }
    t.classList.toggle('b', p > .3);
    const n = p < .42 ? 0 : Math.min(5, 1 + Math.floor((p - .42) / .11));
    $$('.sp-s li', t).forEach((li, i) => li.classList.toggle('on', i < n));
    t.classList.toggle('sdone', n > 0);
  }
  return { html: (id, n) => BUILD[id](n), mount };
})();
