/* 질환별 흐름 — 5차(12/8).
   순서: 장 카드 → 흔히 듣는 말 → 겪는 문제를 몸으로 겪는 인터랙션 → 1인칭 독백(중간중간 인터랙션·기록) → “여전히 ~게 생각하시나요?”
   - 독백은 오마이뉴스 ‘abuse’ 기획처럼 짧은 1인칭 문단을 스크롤로 읽는다. 사이사이 메신저·확인 버튼 같은 인터랙션과,
     목소리와 대비되는 건조한 ‘기록’(통계·출처)이 끼어든다.
   - 굵은 문단(.v)은 인터뷰 원문 그대로. 나머지 문단은 인터뷰에서 그 사람이 말한 사실만 1인칭으로 옮겼다(새 사건을 지어내지 않는다).
   - 메신저 화면의 짧은 말풍선은 증상을 보여 주는 연출이고, 인터뷰 원문이 아니다(화면에 그렇게 적는다).
   - 수치는 data.js와 제안1에 있던 출처 그대로. */
window.FLOWS = (() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const data = id => (window.NEIGHBORS_DATA || []).find(d => d.id === id);
  const SRC = {
    kessler: ['Kessler 외, 2005', 'https://jamanetwork.com/journals/jamapsychiatry/fullarticle/208678'],
    wang: ['Wang 외, 2005', 'https://jamanetwork.com/journals/jamapsychiatry/fullarticle/208684'],
    druss: ['Druss 외, 2009', 'https://pubmed.ncbi.nlm.nih.gov/18283278/'],
    faraone: ['Faraone·Larsson, 2019', 'https://www.nature.com/articles/s41380-018-0070-0'],
    sullivan: ['Sullivan 외, Am J Psychiatry, 2000', 'https://doi.org/10.1176/appi.ajp.157.10.1552']
  };
  const src = keys => `<p class="rec-src">${keys.map(k => `<a href="${SRC[k][1]}" target="_blank" rel="noopener">${SRC[k][0]} ↗</a>`).join(' · ')}</p>`;
  const NO = '一二三四五六七八九';
  const TOUCH = matchMedia('(hover: none)').matches;

  /* ── 조각 ── */
  const card = (n, ill, who) => `<header class="fl-card">
      <p class="fl-no">第${NO[n - 1]}話</p>
      <h2 class="fl-t">${ill.name}</h2>
      <p class="fl-en">${ill.en}</p>
      <p class="fl-who"><span>답하는 사람</span>${who}</p>
    </header>`;
  const stamp = t => t.split(/(<br>)/).map(p => p === '<br>' ? '<br>' : p.split(' ').map((w, i) => `<span style="--k:${i}">${w}</span>`).join(' ')).join('');
  const say = (q, who) => `<section class="fl-say rv"><p class="fl-k">흔히 듣는 말 · ${who}</p><blockquote class="fl-say-q">${stamp(q)}</blockquote></section>`;
  const ask = q => `<section class="fl-end"><p class="fl-q rv">${q}</p><p class="fl-hint">계속 내리면 사람들에게 돌아갑니다</p><button type="button" class="fl-back">[ 다른 사람 찾기 ]</button></section>`;

  /* 독백: 배열의 각 항목이 한 문단. 문자열 앞의 '!'는 인터뷰 원문(굵게), '~'는 한 줄짜리 여백 문단. 객체는 끼어드는 조각 */
  const P = t => t.startsWith('!') ? `<p class="v rv">${t.slice(1)}</p>` : t.startsWith('~') ? `<p class="mo-gap rv">${t.slice(1)}</p>` : `<p class="rv">${t}</p>`;
  const mono = items => `<section class="mono"><p class="mono-key rv"><b>굵은 글씨</b>는 인터뷰 원문 그대로, 나머지는 그 사람이 인터뷰에서 말한 사실을 1인칭으로 옮겼다.</p>${items.map(x => typeof x === 'string' ? P(x) : x.html).join('')}</section>`;
  const rec = (label, body, keys) => ({ html: `<aside class="rec rv"><p class="rec-k">기록 · ${label}</p><p class="rec-b">${body}</p>${keys ? src(keys) : ''}</aside>` });
  const they = (q, who) => ({ html: `<blockquote class="mo-they rv"><p>${q}</p><cite>${who}</cite></blockquote>` });
  /* 메신저: [누가('me'|'you'|'sys'), 말, 시각] */
  const chat = (title, msgs, opts = {}) => ({ html: `<figure class="kt ${opts.cls || ''}" data-kt>
      <div class="kt-top"><b>${title}</b><span>${opts.sub || ''}</span></div>
      <div class="kt-body">${msgs.map(([w, t, tm], i) => w === 'sys' ? `<p class="kt-sys" style="--i:${i}">${t}</p>` : `<p class="kt-m kt-${w}" style="--i:${i}"><span class="kt-b">${t}</span>${w === 'me' && opts.unread ? '<em class="kt-1">1</em>' : ''}<time>${tm || ''}</time></p>`).join('')}</div>
      ${opts.typing ? `<div class="kt-in"><span class="kt-typed" data-type="${opts.typing}"></span><i class="kt-caret"></i><button type="button" tabindex="-1">전송</button></div>` : ''}
      <figcaption>연출 · 증상을 보여 주려고 만든 화면이다. 말풍선은 인터뷰 원문이 아니다.</figcaption>
    </figure>` });

  /* ── 범불안장애 ── */
  const gad = data('gad') || { onset: 31, delay: 9, sds: [4.2, 4.3, 5.6, 5.0] };
  const adhd = data('adhd') || { onset: 7, delay: 13 };
  const dys = data('dysthymia') || { onset: 31, delay: 7 };

  const BUILD = {
    anx: n => card(n, { name: '범불안장애', en: 'GENERALIZED ANXIETY DISORDER' }, '범불안장애 · 공기업 취업을 준비한다. 취미는 게임.')
      + say('“‘정병 생긴다’ 뭐 이런 거는<br>진짜 정신병이 아니니까<br>그냥 쓰는 거죠.”', '일반인 1')
      + `<section class="trk trk-morph" style="--len:420"><div class="stk">
          <p class="mo-w" data-w="0">정병 생긴다</p><p class="mo-w" data-w="1">정병</p><p class="mo-w mo-red" data-w="2">정신병자</p>
          <div class="mo-q"><p>그냥 진단받는 것이 두려웠습니다. 확정이 나게 되는 거잖아요, 제가 <b>정신병자</b>라고.</p><p class="mo-cap">범불안장애 당사자의 대답. 강박장애·사회불안장애 당사자도 따로 쓴 대답이 한 글자도 다르지 않았다.</p></div>
          <p class="trk-hint">스크롤</p></div></section>`
      + mono([
        '화재 기사를 하나 봤다.',
        '그날부터였다.',
        '집을 나서기 전에 확인한다. 나가서도, 불안해서 다시 확인하러 돌아간다.',
        { html: `<figure class="chk rv" data-chk><p class="chk-q">껐나?</p><button type="button" class="chk-b">[ 확인했다 ]</button><ol class="chk-n" aria-live="polite"></ol><p class="chk-cap">눌러 보세요</p></figure>` },
        '~여덟 번.',
        '외출했다가 다시 확인하러 되돌아간 횟수다.',
        '사람에게도 그렇다. 답이 오지 않으면 그 빈자리가 무섭다.',
        chat('친구', [['me', '뭐 해?', '오후 2:03'], ['me', '바빠?', '오후 2:41'], ['me', '혹시 나 뭐 잘못했어?', '오후 3:58'], ['me', '아 아니다 ㅋㅋ 신경 쓰지 마', '오후 5:20'], ['sys', '읽지 않음']], { unread: true, sub: '' }),
        '!연락의 부재가 너무나 두렵습니다. 상대는 부담스러워하거나 당황하고는 합니다.',
        '병원에 가야 한다는 건 알았다.',
        '!그냥 진단받는 것이 두려웠습니다. 확정이 나게 되는 거잖아요, 제가 정신병자라고.',
        rec('같은 질문, 같은 대답', '강박장애·범불안장애·사회불안장애 당사자 세 명이 “도움받을 기회가 있었는데 왜 이어지지 않았나요?”라는 질문에 따로 쓴 대답이, 한 글자도 다르지 않았다. 일곱 명 중 여섯 명이 ‘남들이 어떻게 볼까’ 때문에 도움을 미뤘다.'),
        '그래서 부모님과 먼저 상의했다. 진단을 받았을 때 쏟아질 시선이 두려워서.',
        '그 전까지는 어떻게 버텼느냐고 물으면,',
        '!그냥 버텼습니다.',
        rec('범불안장애', `첫 발병 중앙값 <b>${gad.onset}세</b>. 처음 도움을 받기까지 중앙값 <b>${gad.delay}년</b>.<br>생활에 미치는 방해(0–10): 일 ${gad.sds[0]} · 가정관리 ${gad.sds[1]} · 사회생활 <b>${gad.sds[2]}</b> · 가까운 관계 ${gad.sds[3]}`, ['kessler', 'wang', 'druss']),
        '결국 내 발로 병원에 갔다. 진단을 받았고, 지금은 치료 중이다.',
        '누군가에게 증상을 털어놓은 날이 있었다.',
        '!증상을 고백했을 때 같이 울어 줬습니다. 말보다 그게 너무 와닿고 위로가 되었습니다.',
        '~그런데 사람들은 이렇게 말한다.',
        they('“‘정병 생긴다’ 뭐 이런 거는 진짜 정신병이 아니니까 그냥 쓰는 거죠.”', '일반인 1')
      ])
      + ask('여전히 <i>‘정병’</i>은<br>그냥 하는 말이라고<br>생각하시나요?'),

    adhd: n => card(n, { name: 'ADHD', en: 'ATTENTION-DEFICIT / HYPERACTIVITY DISORDER' }, 'ADHD · 디자인과 학생. 이곳저곳 돌아다니는 것과 노래 듣는 것을 좋아한다.')
      + say('“ADHD 이런 건<br>상관없는데.”', '일반인 1')
      + `<section class="trk trk-days" style="--len:460"><div class="stk">
          <p class="dy-n"><b>1</b><span>일째</span></p>
          <p class="dy-l" data-d="1">여행에서 돌아왔다.</p><p class="dy-l" data-d="2">평소처럼 지낸다.</p><p class="dy-l dy-30" data-d="30">캐리어가 없다는 걸 알았다.<br>공항에 두고 온 지 한 달째였다.</p>
          <p class="trk-hint">스크롤</p></div></section>`
      + mono([
        '과제를 연다.',
        '!과제입니다. 처음부터 끝까지 정말 10분 단위로 다른 길로 새 버립니다.',
        { html: `<section class="trk trk-tabs" style="--len:300"><div class="stk"><div class="tb-win"><div class="tb-bar"><i></i><i></i><i></i><b>과제_최종.doc</b></div><div class="tb-doc"><p class="tb-h">과제</p><p class="tb-t"></p><p class="tb-p">진행률 <b>0</b>%</p></div></div><div class="tb-pops"></div><p class="tb-clock"><b>0</b>분</p><p class="tb-cap">연출 · 스크롤할수록 10분마다 다른 창이 뜬다</p></div></section>` },
        '입시를 준비할 때도 그랬다.',
        '10분마다 다른 생각으로 샜다. 집은 늘 어질러져 있었다.',
        '가족이 아프다고 말했다.',
        '바로 반응하지 않으면, 나는 그걸 잊어버렸다.',
        rec('ADHD', `첫 발병 중앙값 <b>${adhd.onset}세</b>. 처음 도움을 받기까지 중앙값 <b>${adhd.delay}년</b>.`, ['kessler', 'wang']),
        '!어릴 때 주변에서 검사받아 보라고 했는데, 부모님께서 시선이 의식되어 안 했다고 합니다.',
        '그 뒤로 오랫동안, 검사는 없었다.',
        '!그냥 의지로 버티려고 했는데, 사실 스트레스만 받고 실패해 왔습니다.',
        '그러다 혼자 병원에 갔다.',
        '~“도저히 안 되겠어서.”',
        '매우 심한 ADHD라고 했다. 약을 처방받았다.',
        rec('유전', 'ADHD 증상 차이 중 유전으로 설명되는 몫 <b>74%</b>.', ['faraone']),
        '~그런데 사람들은 이렇게 말한다.',
        they('“ADHD 이런 건 상관없는데.”', '일반인 1')
      ])
      + ask('여전히 <i>ADHD</i>는<br>상관없는 병이라고<br>생각하시나요?'),

    dep: n => card(n, { name: '우울증', en: 'DEPRESSION' }, '우울장애 · 디자인과 학생. 그림과 음악, 특히 칸예를 좋아한다.')
      + say('“누구나 힘들어요.<br>그냥 사람 차이예요.”', '일반인 2')
      + `<section class="bed" data-bed aria-label="이불 속에서 휴대폰만 보는 시점. 스페이스바를 연타해 일어나려 하지만 일어날 수 없다.">
          <div class="bed-cover"><i class="bed-seam"></i></div>
          <div class="bed-phone"><div class="ph-bar"><b class="ph-time">오전 11:40</b><span>▮▮▮ 12%</span></div><div class="ph-feed"></div><p class="ph-note">새 알림 1</p></div>
          <div class="bed-ui"><p class="bed-k">${TOUCH ? '화면을 계속 두드려' : '스페이스바를 연타해'} 이불을 걷고 일어나세요</p><div class="bed-g"><b></b><i></i></div><p class="bed-msg" aria-live="polite"></p></div>
          <p class="bed-hint">스크롤</p>
        </section>`
      + mono([
        '오늘도 그렇게 하루가 갔다.',
        '방에 틀어박혀, 휴대폰만 보면서.',
        '친구들을 만나는 날도 있다.',
        '!친구들 만날 때는 그냥 아무렇지 않습니다. 실제로 만날 때까지는 막 그렇게 우울하지 않습니다.',
        chat('친구들 3', [['you', '오늘 재밌었다 ㅋㅋ', '오후 11:02'], ['you', '다음에 또 보자', '오후 11:03'], ['you', '잘 들어갔어?', '오후 11:40']], { typing: '응 나도 재밌었', cls: 'kt-group' }),
        '!그냥 헤어지는 순간부터 다시 돌아갈 뿐이죠.',
        '사람들이 하는 말이 있다.',
        '!제가 이러는 게 의지 문제라고 합니다. 노력하지 않는 거고요.',
        '!뭐 틀린 것 같지 않고, 저도 제가 마음에 들지 않습니다.',
        '!설득하고 싶은 마음은 저런 말들을 들으면서 사라지게 되었습니다.',
        '부모님은 계속 병원에 가자고 했다.',
        '!부모님이 계속 가자고 했지만 제가 거절했습니다. 우울증 환자가 된다는 말이 좀 별로잖아요. 사람들도 이상하게 볼 거고.',
        '!그냥 정신병자 낙인받기 싫었고, 밖에 나가기 싫었습니다.',
        '그 전까지는 어떻게 버텼느냐고 물으면,',
        '!그냥 버텼습니다. 버텼다기보다는 그냥 우울하고 있었습니다.',
        rec('우울', `주요우울장애 증상 차이 중 유전으로 설명되는 몫 <b>37%</b>.<br>같은 우울 계열인 기분부전장애는 첫 발병 중앙값 <b>${dys.onset}세</b>, 처음 도움을 받기까지 중앙값 <b>${dys.delay}년</b>.`, ['sullivan', 'kessler', 'wang']),
        '스스로가 위험해질 수 있겠다고 느낀 때가 있었다.',
        rec('편집자 주', '그때의 구체적인 내용은 싣지 않는다.'),
        '그래서 병원에 갔다. 병원비는 지금도 부담이다.',
        '애인에게 처음 털어놓던 날이 있었다.',
        '!절대 말하고 싶지 않았는데… 싫으면 헤어지라는 식으로 말했는데, 다행히 함께 슬퍼해 주고 도닥여 주고 이해해 줘서 정말 고마웠습니다.',
        '!부모님과 애인 말고는 절대 말하지 않습니다. 정신병자 취급받기 싫어요.',
        '~그런데 사람들은 이렇게 말한다.',
        they('“누구나 힘들어요. 그냥 사람 차이예요.”', '일반인 2')
      ])
      + ask('여전히 <i>우울</i>은<br>사람 차이라고<br>생각하시나요?')
  };

  /* ── 움직임 ── */
  function mount(ov, done) {
    const tracks = $$('.trk', ov), io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }), { root: ov, threshold: .2 });
    $$('.rv', ov).forEach(el => io.observe(el));
    const state = new Map();
    const tick = () => {
      const vh = ov.clientHeight;
      for (const t of tracks) {
        const p = clamp((ov.scrollTop - t.offsetTop) / Math.max(1, t.offsetHeight - vh), 0, 1);
        if (state.get(t) === p) continue; state.set(t, p);
        if (t.classList.contains('trk-morph')) morph(t, p);
        else if (t.classList.contains('trk-days')) days(t, p);
        else if (t.classList.contains('trk-tabs')) tabs(t, p);
      }
      bedTick();
    };
    ov.addEventListener('scroll', tick, { passive: true });
    // 메신저: 화면에 들어오면 하나씩
    const kio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { kio.unobserve(e.target); playChat(e.target); } }), { root: ov, threshold: .45 });
    $$('[data-kt]', ov).forEach(k => kio.observe(k));
    // 확인 버튼
    $$('[data-chk]', ov).forEach(checker);
    // 이불
    const bedEl = $('[data-bed]', ov), bed = bedEl ? bedGame(bedEl, ov) : null;
    function bedTick() { if (bed) bed.check(); }
    tick();
    $('.fl-back', ov)?.addEventListener('click', done);
    let pull = 0;
    ov.addEventListener('touchstart', e => { pull = e.touches[0].clientY; }, { passive: true });
    ov.addEventListener('touchend', e => { if (ov.scrollTop + ov.clientHeight >= ov.scrollHeight - 2 && pull - e.changedTouches[0].clientY > 80) done(); }, { passive: true });
    return () => { ov.removeEventListener('scroll', tick); io.disconnect(); kio.disconnect(); bed && bed.stop(); };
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
  /* ADHD: 과제 창 위로 10분마다 다른 창 */
  const POPS = ['새 탭', '노래 · 다음 곡', '지도 · 여기 가 볼까', '알림 3', '메신저', '쇼핑 · 장바구니', '영상 · 다음 동영상', '새 탭', '노래 · 재생 목록', '메모 · 아까 하려던 거'];
  const TXT = '이번 과제의 주제는';
  function tabs(t, p) {
    const k = Math.min(POPS.length, Math.floor(p * (POPS.length + 1)));
    const box = $('.tb-pops', t);
    while (box.children.length < k) { const i = box.children.length, d = document.createElement('div'); d.className = 'tb-pop'; d.style.setProperty('--i', i); d.style.setProperty('--x', ((i * 37) % 9 - 4) * 11 + '%'); d.style.setProperty('--y', ((i * 53) % 7 - 3) * 13 + '%'); d.innerHTML = `<div class="tb-bar"><i></i><i></i><i></i><b>${POPS[i]}</b></div><div class="tb-body"></div>`; box.append(d); window.SFX && SFX.tick(); }
    while (box.children.length > k) box.lastChild.remove();
    $('.tb-clock b', t).textContent = k * 10;
    const chars = Math.min(TXT.length, Math.floor(p * 40));
    $('.tb-t', t).textContent = TXT.slice(0, Math.max(0, Math.min(chars, 3 + k))) + (k ? '' : '');
    $('.tb-p b', t).textContent = Math.min(3, Math.floor(k / 3));
  }
  function playChat(k) {
    const ms = $$('.kt-m,.kt-sys', k);
    ms.forEach((m, i) => setTimeout(() => { m.classList.add('on'); window.SFX && SFX.soft(i % 2 ? 660 : 587); }, 500 + i * 900));
    const typed = $('.kt-typed', k);
    if (typed) {
      const txt = typed.dataset.type; let t0 = 500 + ms.length * 900 + 600;
      // 답장을 쓰다가 지운다
      [...txt].forEach((c, i) => setTimeout(() => { typed.textContent = txt.slice(0, i + 1); }, t0 + i * 140));
      t0 += txt.length * 140 + 1400;
      [...txt].forEach((c, i) => setTimeout(() => { typed.textContent = txt.slice(0, txt.length - i - 1); }, t0 + i * 70));
      setTimeout(() => k.classList.add('gone'), t0 + txt.length * 70 + 400);
    }
  }
  function checker(f) {
    const b = $('.chk-b', f), list = $('.chk-n', f), q = $('.chk-q', f), cap = $('.chk-cap', f);
    const LINES = ['껐다.', '정말 껐나?', '다시 돌아가 본다.', '껐다. 분명히.', '문은 잠갔나?', '다시 돌아가 본다.', '…', '한 번만 더.'];
    let n = 0;
    b.addEventListener('click', () => {
      if (n >= 8) return;
      const li = document.createElement('li'); li.textContent = `${n + 1}번째 · ${LINES[n]}`; list.append(li);
      n++; window.SFX && SFX.key();
      q.textContent = n < 8 ? '정말 껐나?' : '그래도, 껐나?';
      f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake');
      if (n >= 8) { b.disabled = true; b.textContent = '[ 여덟 번째 ]'; cap.textContent = '그리고 또 돌아간다'; f.classList.add('done'); }
      else cap.textContent = `${n}번`;
    });
  }

  /* 우울: 이불 속. 연타해도 끝내 일어나지 못한다 */
  function bedGame(el, ov) {
    const g = $('.bed-g b', el), cover = $('.bed-cover', el), msg = $('.bed-msg', el), time = $('.ph-time', el), feed = $('.ph-feed', el), note = $('.ph-note', el);
    for (let i = 0; i < 24; i++) { const c = document.createElement('i'); c.style.setProperty('--h', 40 + ((i * 37) % 5) * 22 + 'px'); feed.append(c); }
    const TIMES = ['오전 11:40', '오후 1:15', '오후 3:52', '오후 6:30', '오후 9:04', '오전 2:17'];
    let state = 'idle', L = 0, raf = 0, lastT = 0, fails = 0, idleT = 0, presses = 0, started = 0;
    const lockScroll = v => { ov.style.overflowY = v ? 'hidden' : ''; el.classList.toggle('lock', v); };
    function check() {
      if (state !== 'idle') return;
      const top = el.offsetTop, vh = ov.clientHeight;
      if (Math.abs(ov.scrollTop - top) < vh * .18 || (ov.scrollTop > top && ov.scrollTop < top + vh * .5)) start();
    }
    function start() {
      state = 'play'; ov.scrollTop = el.offsetTop; lockScroll(true); el.classList.add('play');
      started = performance.now(); lastT = started; idleT = started; raf = requestAnimationFrame(loop);
      addEventListener('keydown', key, true); el.addEventListener('pointerdown', tap);
    }
    function press() {
      if (state !== 'play') return;
      presses++; idleT = performance.now();
      // 오를수록 덜 오른다. 끝까지는 닿지 않는다
      L = Math.min(.9, L + .085 * (1 - L / .92) * Math.max(.35, 1 - fails * .2));
      window.SFX && SFX.key();
      el.classList.remove('push'); void el.offsetWidth; el.classList.add('push');
    }
    const key = e => { if (e.code === 'Space' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) press(); } };
    const tap = e => { e.preventDefault(); press(); };
    function loop(now) {
      const dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
      if (state === 'play') {
        L = Math.max(0, L - dt * (.28 + L * .9));
        // 일정 높이를 넘으면 휴대폰이 울려 다시 끌어내린다
        if (L > .62 && Math.random() < dt * 2.2) { L *= .45; note.classList.remove('buzz'); void note.offsetWidth; note.classList.add('buzz'); window.SFX && SFX.soft(880); }
        const t = now - started;
        if ((presses > 10 && t > 6500) || t > 11000 || (now - idleT > 5200)) fail(presses < 3 && now - idleT > 5200);
      }
      g.style.transform = `scaleX(${L.toFixed(3)})`;
      cover.style.setProperty('--lift', L.toFixed(3));
      raf = requestAnimationFrame(loop);
    }
    async function fail(idle) {
      state = 'fall'; fails++;
      el.classList.add('fall'); window.SFX && SFX.thud(.9);
      const fall = () => new Promise(r => { const t0 = performance.now(), L0 = L; const f = n => { const k = Math.min(1, (n - t0) / 420); L = L0 * (1 - k * k); if (k < 1) requestAnimationFrame(f); else r(); }; requestAnimationFrame(f); });
      await fall();
      time.textContent = TIMES[Math.min(TIMES.length - 1, fails)];
      msg.textContent = fails >= 2 ? '오늘도 일어나지 못했다.' : idle ? '일어나지 않았다. 다시.' : '일어나지 못했다. 다시.';
      el.classList.remove('fall');
      if (fails < 2) { await new Promise(r => setTimeout(r, 1300)); msg.textContent = ''; presses = 0; started = performance.now(); idleT = started; state = 'play'; return; }
      state = 'done'; el.classList.add('done');
      removeEventListener('keydown', key, true); el.removeEventListener('pointerdown', tap);
      setTimeout(() => { time.textContent = TIMES[TIMES.length - 1]; lockScroll(false); }, 1600);
    }
    return { check, stop() { cancelAnimationFrame(raf); removeEventListener('keydown', key, true); el.removeEventListener('pointerdown', tap); lockScroll(false); } };
  }
  return { html: (id, n) => BUILD[id](n), mount };
})();
