/* 질환별 흐름 — 6차(12/8). 네 사람: 강박장애 · 우울증 · ADHD · 사회불안장애.
   순서: 장 카드 → 흔히 듣는 말 → 겪는 문제를 몸으로 겪는 인터랙션 → 1인칭 독백(사이사이 인터랙션·기록) → EVA 글자 덩어리 질문.
   - 독백의 굵은 문단(.v)은 인터뷰 원문 그대로. 나머지는 그 사람이 인터뷰에서 말한 사실만 1인칭으로 옮겼다(새 사건을 지어내지 않는다).
   - ‘말 띠’(검은 띠 위 큰 글자 메시지)는 증상을 보여 주는 연출이고, 인터뷰 원문이 아니다(띠 아래에 그렇게 적는다).
   - 인터랙션(집 안 확인, 이불, 눈)은 사용자가 정한 연출. 그림은 모두 이 페이지에서 직접 그린다.
   - 수치는 data.js와 제안1에 있던 출처 그대로. 강박장애는 data.js에 값이 없어 수치를 싣지 않는다. */
window.FLOWS = (() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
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
  const sfx = (n, ...a) => window.SFX && SFX[n] && SFX[n](...a);

  /* ── 조각 ── */
  const card = (n, ill, who) => `<header class="fl-card">
      <p class="fl-no">第${NO[n - 1]}話</p>
      <h2 class="fl-t">${ill.name}</h2>
      <p class="fl-en">${ill.en}</p>
      <p class="fl-who"><span>답하는 사람</span>${who}</p>
    </header>`;
  const stamp = t => t.split(/(<br>)/).map(p => p === '<br>' ? '<br>' : p.split(' ').map((w, i) => `<span style="--k:${i}">${w}</span>`).join(' ')).join('');
  const say = (q, who) => `<section class="fl-say rv"><p class="fl-k">흔히 듣는 말 · ${who}</p><blockquote class="fl-say-q">${stamp(q)}</blockquote></section>`;
  /* 질문: EVA 글자 덩어리(줄마다 폭에 꼭 맞춘다) */
  const ask = (lines, en) => `<section class="fl-end"><h3 class="eva fl-eva">${lines.map(l => `<span class="ln">${l}</span>`).join('')}<span class="eva-en">${en}</span></h3><p class="fl-hint">계속 내리면 사람들에게 돌아갑니다</p><button type="button" class="fl-back">[ 다른 사람 찾기 ]</button></section>`;

  /* 독백: 문자열 앞 '!' = 인터뷰 원문(굵게), '~' = 한 줄짜리 여백 문단. 객체는 끼어드는 조각 */
  const P = t => t.startsWith('!') ? `<p class="v rv">${t.slice(1)}</p>` : t.startsWith('~') ? `<p class="mo-gap rv">${t.slice(1)}</p>` : `<p class="rv">${t}</p>`;
  const mono = items => `<section class="mono">${items.map(x => typeof x === 'string' ? P(x) : x.html).join('')}</section>`;
  const rec = (label, body, keys) => ({ html: `<aside class="rec rv"><p class="rec-k">기록 · ${label}</p><p class="rec-b">${body}</p>${keys ? src(keys) : ''}</aside>` });
  const they = (q, who) => ({ html: `<blockquote class="mo-they rv"><p>${q}</p><cite>${who}</cite></blockquote>` });
  /* 말 띠: 검은 띠 위에 큰 명조로 메시지가 한 줄씩 찍힌다. [누가('me'|'you'), 말, 시각] */
  const band = (msgs, opts = {}) => ({ html: `<figure class="sb" data-sb>
      ${msgs.map(([w, t, tm], i) => `<p class="sb-m sb-${w}" style="--i:${i}"><time>${tm || ''}</time><span>${t}</span>${w === 'me' && opts.unread ? '<em>1</em>' : ''}</p>`).join('')}
      ${opts.typing ? `<p class="sb-m sb-me sb-typing"><time>지금</time><span class="sb-typed" data-type="${opts.typing}"></span><i class="sb-caret"></i></p>` : ''}
      ${opts.after ? `<p class="sb-after">${opts.after}</p>` : ''}
      <figcaption>연출 · 증상을 보여 주려고 만든 장면이다. 메시지는 인터뷰 원문이 아니다.</figcaption>
    </figure>` });

  const adhd = data('adhd') || { onset: 7, delay: 13 };
  const dys = data('dysthymia') || { onset: 31, delay: 7 };
  const soc = data('social') || { onset: 13, delay: 16, sds: [3.0, 2.2, 4.4, 3.7] };

  const BUILD = {
    /* ── 강박장애 ── */
    ocd: n => card(n, { name: '강박장애', en: 'OBSESSIVE-COMPULSIVE DISORDER' }, '강박장애 · 미대 입시를 준비한다. 좋아하는 건 “잘 모르겠다”고 했다.')
      + say('“‘정병 생긴다’ 뭐 이런 거는<br>진짜 정신병이 아니니까<br>그냥 쓰는 거죠.”', '일반인 1')
      + `<section class="house" data-house aria-label="외출하려다 집 안의 콘센트와 전기를 몇 번이고 다시 확인하는 인터랙션">
          <div class="hs-plan">
            <div class="rm rm-a"><b>안방</b></div><div class="rm rm-b"><b>작은방</b></div><div class="rm rm-c"><b>주방</b></div><div class="rm rm-d"><b>거실</b></div><div class="rm rm-e"><b>현관</b></div>
            <button type="button" class="ck" data-ck="0" style="--x:9%;--y:40%" aria-label="안방 콘센트"><i></i><span>콘센트</span></button>
            <button type="button" class="ck" data-ck="1" style="--x:55%;--y:12%" aria-label="작은방 콘센트"><i></i><span>콘센트</span></button>
            <button type="button" class="ck" data-ck="2" style="--x:88%;--y:22%" aria-label="주방 전기"><i></i><span>전기</span></button>
            <button type="button" class="ck" data-ck="3" style="--x:22%;--y:88%" aria-label="거실 콘센트"><i></i><span>콘센트</span></button>
            <button type="button" class="hs-door" aria-label="현관문"><span>문</span></button>
            <i class="hs-me" style="--x:86%;--y:74%"></i>
          </div>
          <div class="hs-ui"><p class="hs-n">확인 <b>0</b>번째</p><p class="hs-msg" aria-live="polite">준비를 마쳤다. 현관 앞이다.</p><p class="hs-k">${TOUCH ? '문을 눌러' : '문을 눌러(또는 스페이스바)'} 나가세요</p></div>
          <p class="hs-cap">연출 · 집 안을 다시 확인하는 장면</p>
          <p class="bed-hint">스크롤</p>
        </section>`
      + mono([
        '책상 위에는 정해 둔 자리가 있다.',
        '도구 하나하나의 위치와, 그 사이의 간격.',
        '그게 흐트러지면 다른 일을 할 수가 없었다. 진심으로 화가 치밀었다.',
        '그 전까지는 어떻게 지냈느냐고 물으면,',
        '!그냥 딱딱 맞춰서 살았습니다.',
        '청소년 심리상담에서 만난 상담 선생님이 병원에 가 보자고 했다.',
        '가야 한다는 건 알았다.',
        '!그냥 진단받는 것이 두려웠습니다. 확정이 나게 되는 거잖아요, 제가 정신병자라고.',
        rec('같은 질문, 같은 대답', '“도움받을 기회가 있었는데 왜 이어지지 않았나요?” 강박장애·범불안장애·사회불안장애 당사자 세 명이 따로 쓴 대답이, 한 글자도 다르지 않았다. 일곱 명 중 여섯 명이 ‘남들이 어떻게 볼까’ 때문에 도움을 미뤘다.'),
        '그래도 병원에 다니게 됐다.',
        '진단이 나오고 나서야, 가족도 알게 됐다.',
        '좋아하는 게 뭐냐고 물었을 때, 나는 잘 모르겠다고 했다.',
        '~그런데 사람들은 이렇게 말한다.',
        they('“‘정병 생긴다’ 뭐 이런 거는 진짜 정신병이 아니니까 그냥 쓰는 거죠.”', '일반인 1')
      ])
      + ask(['여전히 <i>‘정병’</i>은', '그냥 하는 말이라고', '생각하시나요?'], 'STILL · JUST A WORD?'),

    /* ── ADHD ── */
    adhd: n => card(n, { name: 'ADHD', en: 'ATTENTION-DEFICIT / HYPERACTIVITY DISORDER' }, 'ADHD · 디자인과 학생. 이곳저곳 돌아다니는 것과 노래 듣는 것을 좋아한다.')
      + say('“ADHD 이런 건<br>상관없는데.”', '일반인 1')
      + `<section class="trk trk-cal" style="--len:520"><div class="stk">
          <p class="cl-n"><b>1</b><span>일째</span></p>
          <div class="cl-row"><div class="cl-bag" aria-hidden="true"><i></i></div><ol class="cl-grid" aria-hidden="true">${'<li></li>'.repeat(30)}</ol></div>
          <p class="cl-l" data-d="1">여행에서 돌아왔다.</p><p class="cl-l" data-d="2">평소처럼 지낸다.</p><p class="cl-l cl-30" data-d="30">캐리어가 없다는 걸 알았다.<br>공항에 두고 온 지 한 달째였다.</p>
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
      + ask(['여전히 <i>ADHD</i>는', '상관없는 병이라고', '생각하시나요?'], 'STILL · DOESN’T MATTER?'),

    /* ── 우울증 ── */
    dep: n => card(n, { name: '우울증', en: 'DEPRESSION' }, '우울장애 · 디자인과 학생. 그림과 음악, 특히 칸예를 좋아한다.')
      + say('“누구나 힘들어요.<br>그냥 사람 차이예요.”', '일반인 2')
      + `<section class="bed" data-bed aria-label="이불 속에서 휴대폰만 보는 시점. 스페이스바를 연타해 일어나려 하지만 일어날 수 없다.">
          <div class="bed-stage"><img class="bed-img" src="assets/r/bed.jpg" alt="" width="1536" height="864"><div class="bed-scr"><p class="ph-time">오전 11:40</p><div class="ph-feed"></div><p class="ph-note">새 알림 1</p></div></div>
          <i class="bed-light"></i>
          <div class="bed-ui"><p class="bed-k">${TOUCH ? '화면을 계속 두드려' : '스페이스바를 연타해'} 이불을 걷고 일어나세요</p><div class="bed-g"><b></b><i></i></div><p class="bed-msg" aria-live="polite"></p></div>
          <p class="bed-hint">스크롤</p>
        </section>`
      + mono([
        '오늘도 그렇게 하루가 갔다.',
        '방에 틀어박혀, 휴대폰만 보면서.',
        '친구들을 만나는 날도 있다.',
        '!친구들 만날 때는 그냥 아무렇지 않습니다. 실제로 만날 때까지는 막 그렇게 우울하지 않습니다.',
        band([['you', '오늘 재밌었다', '오후 11:02'], ['you', '다음에 또 보자', '오후 11:03'], ['you', '잘 들어갔어?', '오후 11:40']], { typing: '응 나도 재밌었어' }),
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
        /* 사용자가 구체적인 내용을 싣기로 함 — 인터뷰 원문을 받으면 아래 한 줄을 원문으로 바꾼다 */
        '스스로가 위험해질 수 있겠다고 느낀 때가 있었다.',
        '그래서 병원에 갔다. 병원비는 지금도 부담이다.',
        '애인에게 처음 털어놓던 날이 있었다.',
        '!절대 말하고 싶지 않았는데… 싫으면 헤어지라는 식으로 말했는데, 다행히 함께 슬퍼해 주고 도닥여 주고 이해해 줘서 정말 고마웠습니다.',
        '!부모님과 애인 말고는 절대 말하지 않습니다. 정신병자 취급받기 싫어요.',
        '~그런데 사람들은 이렇게 말한다.',
        they('“누구나 힘들어요. 그냥 사람 차이예요.”', '일반인 2')
      ])
      + ask(['여전히 <i>우울</i>은', '사람 차이라고', '생각하시나요?'], 'STILL · JUST A DIFFERENCE?'),

    /* ── 사회불안장애 ── */
    social: n => card(n, { name: '사회불안장애', en: 'SOCIAL ANXIETY DISORDER' }, '사회불안장애 · 휴학 중이다. 그림을 좋아한다.')
      + say('“대놓고 싫다고 말은 못 해도,<br>내 애인이나 친구가<br>진짜로 정신병이 있다 하면<br>좀 그렇죠.”', '일반인 1')
      + `<section class="trk trk-eyes" style="--len:420"><div class="stk"><canvas class="ey-cv" aria-label="눈이 점점 많아지고, 모든 눈이 걸어가는 나를 따라본다. 걸음은 점점 부자연스러워진다."></canvas>
          <p class="ey-l" aria-live="polite"></p><p class="ey-cap">${TOUCH ? '화면을 끌어' : '커서를 움직여'} 걸어 보세요 · 연출</p></div></section>`
      + mono([
        '사람이 조금만 있어도 그렇다.',
        '걸음걸이를 신경 쓰게 된다. 호흡까지.',
        '의식할수록, 걸음은 더 떨렸다.',
        '!사람들 앞에 서는 게 너무 힘듭니다. 발표 절대 못 하고, 일대일로 대화도 힘듭니다.',
        '그래서 주변에는 그냥 내향적이라고 말한다.',
        '말했을 때 들은 말도 있다.',
        band([['you', '그러지 마', ''], ['you', '아무도 너 그렇게 생각 안 해', '']], { after: '그러지 말라고, 아무도 그렇게 생각 안 한다고 하긴 하는데… 사실 딱히 도움이 되지는 않았습니다.' }),
        '병원 이야기는 꺼내기도 어려웠다.',
        '!좀 그렇잖아요, 정신병자 같고. 이런 걸 어떻게 얘기합니까, 남들한테.',
        '!그냥 진단받는 것이 두려웠습니다. 확정이 나게 되는 거잖아요, 제가 정신병자라고.',
        '그래서 부모님과 먼저 상의했다. 시선이 두려워서.',
        '그 전까지는 어떻게 버텼느냐고 물으면,',
        '!그냥 버텼습니다.',
        rec('사회불안장애', `첫 발병 중앙값 <b>${soc.onset}세</b>. 처음 도움을 받기까지 중앙값 <b>${soc.delay}년</b>.<br>생활에 미치는 방해(0–10): 일 ${soc.sds[0]} · 가정관리 ${soc.sds[1]} · 사회생활 <b>${soc.sds[2]}</b> · 가까운 관계 ${soc.sds[3]}`, ['kessler', 'wang', 'druss']),
        '병원에 갔다. 이 이야기는 지금도 부모님하고만 나눈다.',
        '바라는 건 하나다.',
        '!이상하게 바라보지만 않았으면 합니다.',
        '~그런데 사람들은 이렇게 말한다.',
        they('“대놓고 싫다고 말은 못 해도, 내 애인이나 친구가 진짜로 정신병이 있다 하면 좀 그렇죠.”', '일반인 1')
      ])
      + ask(['여전히 <i>그 시선</i>은', '아무것도 아니라고', '생각하시나요?'], 'STILL · NOBODY’S LOOKING?')
  };

  /* ── 움직임 ── */
  function mount(ov, done) {
    const tracks = $$('.trk', ov), io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }), { root: ov, threshold: .2 });
    $$('.rv', ov).forEach(el => io.observe(el));
    window.EVA && EVA.fit(ov);
    const state = new Map();
    const eyes = $('.trk-eyes', ov) ? eyeField($('.trk-eyes', ov), ov) : null;
    const games = [];
    const tick = () => {
      const vh = ov.clientHeight;
      for (const t of tracks) {
        const p = clamp((ov.scrollTop - t.offsetTop) / Math.max(1, t.offsetHeight - vh), 0, 1);
        if (state.get(t) === p) continue; state.set(t, p);
        if (t.classList.contains('trk-cal')) cal(t, p);
        else if (t.classList.contains('trk-tabs')) tabs(t, p);
        else if (t.classList.contains('trk-eyes')) eyes && eyes.setP(p);
      }
      games.forEach(g => g.check());
    };
    const sio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { sio.unobserve(e.target); playBand(e.target); } }), { root: ov, threshold: .4 });
    $$('[data-sb]', ov).forEach(k => sio.observe(k));
    const bedEl = $('[data-bed]', ov); if (bedEl) games.push(bedGame(bedEl, ov));
    const hsEl = $('[data-house]', ov); if (hsEl) games.push(houseGame(hsEl, ov));
    ov.addEventListener('scroll', tick, { passive: true });
    tick();
    $('.fl-back', ov)?.addEventListener('click', done);
    let pull = 0;
    ov.addEventListener('touchstart', e => { pull = e.touches[0].clientY; }, { passive: true });
    ov.addEventListener('touchend', e => { if (ov.scrollTop + ov.clientHeight >= ov.scrollHeight - 2 && pull - e.changedTouches[0].clientY > 80) done(); }, { passive: true });
    return () => { ov.removeEventListener('scroll', tick); io.disconnect(); sio.disconnect(); games.forEach(g => g.stop()); eyes && eyes.stop(); };
  }

  /* 화면 가득 찬 장면을 만나면 스크롤을 잠그고 시작, 끝나면 푼다 */
  function stageLock(el, ov) {
    const lock = v => { ov.style.overflowY = v ? 'hidden' : ''; el.classList.toggle('lock', v); };
    const reached = () => { const top = el.offsetTop, vh = ov.clientHeight; return Math.abs(ov.scrollTop - top) < vh * .18 || (ov.scrollTop > top && ov.scrollTop < top + vh * .5); };
    return { lock, reached };
  }

  /* ADHD: 서른 칸이 하루씩 차고, 캐리어는 점점 밀려 흐려지다 30일째 빨갛게 돌아온다 */
  function cal(t, p) {
    const d = Math.max(1, Math.min(30, Math.ceil(clamp((p - .04) / .82, 0, 1) * 30))), end = p >= .86;
    const n = $('.cl-n b', t); if (n.textContent !== String(d)) { const was = +n.textContent; n.textContent = d; if (d > was && d < 30) sfx('tick'); if (d === 30 && was !== 30) sfx('thud', 1); }
    $$('.cl-grid li', t).forEach((li, i) => { li.classList.toggle('f', i < d - 1); li.classList.toggle('now', i === d - 1 && !end); li.classList.toggle('red', i === 29 && end); });
    const away = end ? 0 : clamp((p - .06) / .74, 0, 1);
    $('.cl-bag', t).style.setProperty('--a', away.toFixed(3));
    t.classList.toggle('cl-end', end);
    $$('.cl-l', t).forEach(l => { const ld = +l.dataset.d; l.classList.toggle('on', ld === 30 ? end : ld === 2 ? d >= 2 && !end : d === 1); });
  }

  /* ADHD: 과제 창 위로 10분마다 다른 창 */
  const POPS = ['새 탭', '노래 · 다음 곡', '지도 · 여기 가 볼까', '알림 3', '메신저', '쇼핑 · 장바구니', '영상 · 다음 동영상', '새 탭', '노래 · 재생 목록', '메모 · 아까 하려던 거'];
  const TXT = '이번 과제의 주제는';
  function tabs(t, p) {
    const k = Math.min(POPS.length, Math.floor(p * (POPS.length + 1)));
    const box = $('.tb-pops', t);
    while (box.children.length < k) { const i = box.children.length, d = document.createElement('div'); d.className = 'tb-pop'; d.style.setProperty('--x', ((i * 37) % 9 - 4) * 11 + '%'); d.style.setProperty('--y', ((i * 53) % 7 - 3) * 13 + '%'); d.innerHTML = `<div class="tb-bar"><i></i><i></i><i></i><b>${POPS[i]}</b></div><div class="tb-body"></div>`; box.append(d); sfx('tick'); }
    while (box.children.length > k) box.lastChild.remove();
    $('.tb-clock b', t).textContent = k * 10;
    $('.tb-t', t).textContent = TXT.slice(0, Math.min(TXT.length, Math.floor(p * 40), 3 + k));
    $('.tb-p b', t).textContent = Math.min(3, Math.floor(k / 3));
  }

  /* 말 띠: 한 줄씩. 쓰다 지우는 줄이 있으면 마지막에 */
  function playBand(k) {
    const ms = $$('.sb-m:not(.sb-typing)', k);
    ms.forEach((m, i) => setTimeout(() => { m.classList.add('on'); sfx('soft', i % 2 ? 660 : 587); }, 400 + i * 1000));
    let t0 = 400 + ms.length * 1000 + 500;
    const typed = $('.sb-typed', k);
    if (typed) {
      const row = typed.closest('.sb-m'), txt = typed.dataset.type;
      setTimeout(() => row.classList.add('on'), t0);
      [...txt].forEach((c, i) => setTimeout(() => { typed.textContent = txt.slice(0, i + 1); sfx('key'); }, t0 + 300 + i * 150));
      t0 += 300 + txt.length * 150 + 1500;
      [...txt].forEach((c, i) => setTimeout(() => { typed.textContent = txt.slice(0, txt.length - i - 1); }, t0 + i * 70));
      t0 += txt.length * 70 + 300;
      setTimeout(() => row.classList.add('gone'), t0);
    }
    const after = $('.sb-after', k); if (after) setTimeout(() => after.classList.add('on'), t0 + 400);
  }

  /* 우울: 이불 속. 연타해도 끝내 일어나지 못한다 */
  function bedGame(el, ov) {
    const g = $('.bed-g b', el), msg = $('.bed-msg', el), time = $('.ph-time', el), feed = $('.ph-feed', el), note = $('.ph-note', el);
    for (let i = 0; i < 26; i++) { const c = document.createElement('i'); c.className = i % 4 === 3 ? 'tx' : ''; feed.append(c); }
    const TIMES = ['오전 11:40', '오후 2:15', '오후 5:52', '오후 9:04', '오전 2:17'];
    const st = stageLock(el, ov);
    let state = 'idle', L = 0, raf = 0, lastT = 0, fails = 0, idleT = 0, presses = 0, started = 0;
    function check() { if (state === 'idle' && st.reached()) start(); }
    function start() {
      state = 'play'; ov.scrollTop = el.offsetTop; st.lock(true); el.classList.add('play');
      started = performance.now(); lastT = started; idleT = started; raf = requestAnimationFrame(loop);
      addEventListener('keydown', key, true); el.addEventListener('pointerdown', tap);
    }
    function press() {
      if (state !== 'play') return;
      presses++; idleT = performance.now();
      L = Math.min(.9, L + .085 * (1 - L / .92) * Math.max(.35, 1 - fails * .2));
      sfx('key');
      el.classList.remove('push'); void el.offsetWidth; el.classList.add('push');
    }
    const key = e => { if (e.code === 'Space' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) press(); } };
    const tap = e => { e.preventDefault(); press(); };
    function loop(now) {
      const dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
      if (state === 'play') {
        L = Math.max(0, L - dt * (.28 + L * .9));
        if (L > .62 && Math.random() < dt * 2.2) { L *= .45; note.classList.remove('buzz'); void note.offsetWidth; note.classList.add('buzz'); sfx('soft', 880); }
        const t = now - started;
        if ((presses > 10 && t > 6500) || t > 11000 || (now - idleT > 5200)) fail(presses < 3 && now - idleT > 5200);
      }
      g.style.transform = `scaleX(${L.toFixed(3)})`;
      el.style.setProperty('--lift', L.toFixed(3));
      raf = requestAnimationFrame(loop);
    }
    async function fail(idle) {
      state = 'fall'; fails++;
      el.classList.add('fall'); sfx('thud', .9);
      await new Promise(r => { const t0 = performance.now(), L0 = L; const f = n => { const k = Math.min(1, (n - t0) / 420); L = L0 * (1 - k * k); if (k < 1) requestAnimationFrame(f); else r(); }; requestAnimationFrame(f); });
      time.textContent = TIMES[Math.min(TIMES.length - 1, fails)];
      msg.textContent = fails >= 2 ? '오늘도 일어나지 못했다.' : idle ? '일어나지 않았다. 다시.' : '일어나지 못했다. 다시.';
      el.classList.remove('fall');
      if (fails < 2) { await new Promise(r => setTimeout(r, 1300)); msg.textContent = ''; presses = 0; started = performance.now(); idleT = started; state = 'play'; return; }
      state = 'done'; el.classList.add('done');
      removeEventListener('keydown', key, true); el.removeEventListener('pointerdown', tap);
      setTimeout(() => { time.textContent = TIMES[TIMES.length - 1]; st.lock(false); }, 1600);
    }
    return { check, stop() { cancelAnimationFrame(raf); removeEventListener('keydown', key, true); el.removeEventListener('pointerdown', tap); st.lock(false); } };
  }

  /* 강박: 현관 앞까지 갔다가, 방마다 다시 확인하고, 또 나갔다가, 또 돌아온다 */
  function houseGame(el, ov) {
    const st = stageLock(el, ov), me = $('.hs-me', el), door = $('.hs-door', el), cks = $$('.ck', el);
    const msg = $('.hs-msg', el), k = $('.hs-k', el), nEl = $('.hs-n b', el);
    const HOME = ['86%', '74%'], OUT = ['106%', '74%'];
    const GO = TOUCH ? '문을 눌러 나가세요' : '문을 눌러(또는 스페이스바) 나가세요';
    const ROUNDS = [
      { doubt: '…안방 콘센트, 뽑았나?', back: '다 확인했다. 다시 현관 앞이다.' },
      { doubt: '…정말 다 뺐나? 주방 전기는?', back: '이번엔 정말 다 했다. 나간다.' },
      { out: true, doubt: '문을 닫았다. …근데, 껐나?', back: '다시 현관 앞.' }
    ];
    let state = 'idle', round = 0, count = 0, busy = false;
    const walk = (x, y) => new Promise(r => { me.style.setProperty('--x', x); me.style.setProperty('--y', y); sfx('key'); setTimeout(r, 520); });
    const say = (t, kk) => { msg.textContent = t; if (kk != null) k.textContent = kk; };
    function check() { if (state === 'idle' && st.reached()) { state = 'go'; ov.scrollTop = el.offsetTop; st.lock(true); el.classList.add('play'); addEventListener('keydown', key, true); } }
    const key = e => {
      if (!(e.code === 'Space' || e.key === ' ')) return; e.preventDefault(); e.stopPropagation(); if (e.repeat) return;
      if (state === 'go') door.click(); else if (state === 'check') { const nx = cks.find(c => !c.classList.contains('ok')); nx && nx.click(); }
    };
    door.addEventListener('click', async () => {
      if (state !== 'go' || busy) return; busy = true;
      const R = ROUNDS[round];
      if (R.out) { el.classList.add('open'); await walk(...OUT); say('나왔다.', ''); await new Promise(r => setTimeout(r, 1100)); el.classList.remove('open'); }
      el.classList.remove('doubt'); void el.offsetWidth; el.classList.add('doubt'); sfx('thud', .6);
      say(R.doubt, TOUCH ? '빨간 곳을 눌러 다시 확인하세요' : '빨간 곳을 눌러(또는 스페이스바) 다시 확인하세요');
      if (R.out) await walk(...HOME);
      cks.forEach(c => c.classList.remove('ok')); el.classList.add('checking'); state = 'check'; busy = false;
    });
    cks.forEach(c => c.addEventListener('click', async () => {
      if (state !== 'check' || busy || c.classList.contains('ok')) return; busy = true;
      await walk(c.style.getPropertyValue('--x'), c.style.getPropertyValue('--y'));
      c.classList.add('ok'); count++; nEl.textContent = count; sfx('tick');
      if (cks.every(x => x.classList.contains('ok'))) {
        el.classList.remove('checking');
        await walk(...HOME);
        say(ROUNDS[round].back, '');
        round++;
        if (round >= ROUNDS.length) { state = 'done'; el.classList.add('done'); say('다시 현관 앞.', ''); await new Promise(r => setTimeout(r, 1300)); cks.forEach(c => c.classList.remove('ok')); el.classList.remove('doubt'); void el.offsetWidth; el.classList.add('doubt', 'checking'); sfx('thud', .6); say('…또, 확인해야 한다.', ''); removeEventListener('keydown', key, true); setTimeout(() => st.lock(false), 1400); }
        else { state = 'go'; k.textContent = GO; }
      }
      busy = false;
    }));
    return { check, stop() { removeEventListener('keydown', key, true); st.lock(false); } };
  }

  /* 사회불안: 눈이 늘어나고, 모든 눈이 걸어가는 나를 본다. 볼수록 걸음이 어색해진다 */
  function eyeField(trk, ov) {
    const cv = $('.ey-cv', trk), c = cv.getContext('2d'), line = $('.ey-l', trk);
    const LINES = [[0, '사람이 조금만 있어도,'], [.28, '걸음걸이를 신경 쓰게 된다.'], [.52, '호흡까지.'], [.74, '의식할수록, 걸음은 더 떨렸다.']];
    let W = 0, H = 0, dpr = 1, eyes = [], P = 0, raf = 0, mx = -1, my = -1, wx = 0, wy = 0, dir = 1, phase = 0, last = 0, moved = 0, lastLine = '';
    function size() {
      const r = cv.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height;
      if (!W || !H) return;
      cv.width = W * dpr; cv.height = H * dpr;
      // 자리 미리 만들기(최대 140개). 화면 위쪽에 몰리게, 크기는 제각각
      let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
      eyes = []; let tries = 0;
      const k = Math.min(1.3, W / 1200 + .4);
      while (eyes.length < 140 && tries++ < 5000) {
        const r0 = lerp(14, 60, Math.pow(R(), 2.2)) * k, x = R() * W, y = lerp(20, H * .74, R());
        if (eyes.some(e => Math.hypot(e.x - x, e.y - y) < (e.r + r0) * 1.15)) continue;
        eyes.push({ x, y, r: r0, b: R() * 6 });
      }
      if (!wx) { wx = W * .2; wy = H * .86; }
    }
    function eye(e, open) {
      const { x, y, r } = e, h = r * .55 * open;
      c.save(); c.translate(x, y);
      c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(0, -h * 2, r, 0); c.quadraticCurveTo(0, h * 2, -r, 0); c.closePath();
      c.fillStyle = '#fff'; c.fill();
      if (open > .15) {
        c.save(); c.clip();
        const ang = Math.atan2(wy - 40 - y, wx - x), d = Math.min(r * .42, Math.hypot(wx - x, wy - y) * .05);
        const ix = Math.cos(ang) * d, iy = Math.sin(ang) * d * .7;
        c.fillStyle = '#000'; c.beginPath(); c.arc(ix, iy, r * .46, 0, 7); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(ix - r * .12, iy - r * .14, r * .08, 0, 7); c.fill();
        c.restore();
      }
      c.lineWidth = Math.max(1.5, r * .06); c.strokeStyle = '#fff'; c.stroke();
      c.restore();
    }
    /* 걷는 사람(직접 그린 실루엣). a = 어색함 0–1 */
    function walker(x, y, a, ph) {
      const s = Math.max(1.1, Math.min(2.6, H / 380, W / 260)), jt = a * a * 2.4;
      const j = () => (Math.random() - .5) * jt;
      // 어색할수록: 보폭이 줄고, 팔과 다리가 같은 쪽으로 움직이고(동측 보행), 몸이 굳고 떨린다
      const step = Math.sin(ph) * lerp(.6, .22, a), arm = lerp(-1, .9, a) * step * lerp(1.7, .8, a);
      c.save(); c.translate(x + j(), y + j()); c.scale(s * dir, s);
      c.rotate(lerp(.05, -.07, a) + j() * .02);
      c.fillStyle = '#d4001a'; c.strokeStyle = '#d4001a'; c.lineCap = 'round'; c.lineJoin = 'round';
      const bob = Math.abs(Math.cos(ph)) * lerp(2.4, .5, a), hip = -34 - bob, sh = -62 - bob;
      const limb = (x0, y0, a1, l1, a2, l2, w) => { const kx = x0 + Math.sin(a1) * l1, ky = y0 + Math.cos(a1) * l1; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(kx, ky); c.lineTo(kx + Math.sin(a2) * l2 + j(), ky + Math.cos(a2) * l2); c.stroke(); };
      // 뒤쪽 팔·다리
      limb(0, hip, -step, 17, -step * .5 + Math.max(0, step) * .6, 17, 8);
      limb(0, sh + 3, -arm, 14, -arm * .7 + .15, 13, 6.5);
      // 몸통
      c.beginPath(); c.moveTo(-6, sh); c.quadraticCurveTo(-8, (sh + hip) / 2, -5, hip + 2); c.lineTo(5, hip + 2); c.quadraticCurveTo(8, (sh + hip) / 2, 6, sh); c.closePath(); c.fill();
      c.lineWidth = 13; c.beginPath(); c.moveTo(0, sh + 2); c.lineTo(0, hip); c.stroke();
      // 머리·목
      c.beginPath(); c.arc(1, sh - 12 + lerp(0, 3, a), 8, 0, 7); c.fill();
      // 앞쪽 팔·다리
      limb(0, hip, step, 17, step * .5 - Math.max(0, -step) * .6, 17, 8.5);
      limb(0, sh + 3, arm, 14, arm * .7 + .15, 13, 7);
      c.restore();
    }
    function frame(now) {
      const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
      if (!W) size();
      if (!W) { raf = requestAnimationFrame(frame); return; }
      // 커서가 없으면 혼자 걷는다
      const auto = now - moved > 2500 || mx < 0;
      if (auto) { if (wx > W * .9) dir = -1; if (wx < W * .1) dir = 1; }
      const tx = auto ? wx + dir * 70 * dt : mx, ty = auto ? H * .86 : my;
      const dx = tx - wx, sp = Math.hypot(dx, ty - wy);
      wx += (tx - wx) * Math.min(1, auto ? 1 : dt * 6); wy += (ty - wy) * Math.min(1, dt * 6);
      if (Math.abs(dx) > 1) dir = dx > 0 ? 1 : -1;
      const a = clamp(P * 1.15, 0, 1);
      const moving = sp > .5 || auto;
      phase += dt * (moving ? lerp(7, 4.5, a) : 0) * (1 + (Math.random() - .5) * a * 1.6);
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
      const n = Math.round(lerp(4, eyes.length, Math.pow(P, 1.3)));
      for (let i = 0; i < n; i++) { const e = eyes[i], bl = (now / 1000 + e.b) % 5.5, open = bl < .14 ? Math.abs(bl - .07) / .07 : 1; eye(e, Math.min(open, clamp(n - i, 0, 1))); }
      walker(wx, wy, a, phase);
      raf = requestAnimationFrame(frame);
    }
    const onMove = e => { const r = cv.getBoundingClientRect(), p = e.touches ? e.touches[0] : e; mx = clamp(p.clientX - r.left, 20, r.width - 20); my = clamp(p.clientY - r.top, r.height * .3, r.height - 20); moved = performance.now(); };
    trk.addEventListener('pointermove', onMove); trk.addEventListener('touchmove', onMove, { passive: true });
    const ro = new ResizeObserver(() => { W = 0; }); ro.observe(cv);
    raf = requestAnimationFrame(frame);
    return {
      setP(p) { P = p; const L = LINES.filter(l => p >= l[0]).pop()[1]; if (L !== lastLine) { lastLine = L; line.textContent = L; line.classList.remove('in'); void line.offsetWidth; line.classList.add('in'); } },
      stop() { cancelAnimationFrame(raf); ro.disconnect(); }
    };
  }

  return { html: (id, n) => BUILD[id](n), mount };
})();
