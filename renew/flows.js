/* 질환별 흐름 — 6차(12/8). 네 사람: 강박장애 · 우울증 · ADHD · 사회불안장애.
   순서: 장 카드 → 흔히 듣는 말 → 겪는 문제를 몸으로 겪는 인터랙션 → 1인칭 독백(사이사이 인터랙션·기록) → EVA 글자 덩어리 질문.
   - 독백의 굵은 문단(.v)은 인터뷰 원문 그대로. 나머지는 그 사람이 인터뷰에서 말한 사실만 1인칭으로 옮겼다(새 사건을 지어내지 않는다).
   - ‘말 띠’(검은 띠 위 큰 글자 메시지)는 증상을 보여 주는 연출이고, 인터뷰 원문이 아니다(띠 아래에 그렇게 적는다).
   - 인터랙션(집 안 확인 RPG, 이불, 눈)은 사용자가 정한 연출. 그림은 모두 이 페이지에서 직접 그린다.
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
  /* 이 파일이 쓰는 장면 스타일(강박 RPG) */
  if (!document.getElementById('flows-css')) { const st = document.createElement('style'); st.id = 'flows-css'; st.textContent = `.ut-house{position:relative;height:100svh;margin:0 calc(50% - 50vw);background:#000;color:#fff;display:grid;align-content:center;justify-items:center;gap:clamp(12px,2.4vh,22px);overflow:hidden;user-select:none;-webkit-user-select:none;touch-action:manipulation}
.ut-stage{position:relative;width:min(1040px,94vw,calc((100svh - 150px) * 16 / 9));aspect-ratio:var(--ut-ar,16/9)}
.ut-cv{display:block;width:100%;height:100%;image-rendering:pixelated;image-rendering:crisp-edges;cursor:pointer}
.ut-room,.ut-n{position:absolute;bottom:calc(100% + 8px);margin:0;font:400 clamp(11px,1.15vw,16px)/1 "Galmuri11",monospace;letter-spacing:.06em;color:#fff;pointer-events:none}
.ut-room{left:4%}
.ut-n{right:4%}
.ut-n b{color:#d4001a;font-weight:400}
.ut-box{position:absolute;left:4%;right:4%;bottom:4%;min-height:24%;padding:clamp(10px,1.6vw,22px) clamp(14px,2.2vw,30px);background:#000;border:clamp(3px,.45vw,6px) solid #fff;box-sizing:border-box;cursor:pointer}
.ut-t{margin:0;font:400 clamp(15px,1.9vw,27px)/1.6 "Galmuri11",monospace;letter-spacing:.02em;white-space:pre-wrap;word-break:keep-all;color:#fff}
.ut-next{position:absolute;right:clamp(10px,1.4vw,20px);bottom:clamp(6px,1vw,14px);font:400 clamp(10px,1vw,14px)/1 "Galmuri11",monospace;font-style:normal;animation:utb .8s steps(1) infinite}
.ut-box.top{bottom:auto;top:9%}
@keyframes utb{50%{opacity:0}}
.ut-house.doubt .ut-t{color:#fff}
.ut-k{margin:0;font:400 11px/1.5 "Galmuri11",monospace;color:#888;text-align:center;padding:0 16px}
.ut-cap{position:absolute;left:var(--m,24px);bottom:3vh;margin:0;font:400 11px/1 "Galmuri11",monospace;color:#666}
.ut-hint{position:absolute;bottom:3vh;left:50%;translate:-50% 0;margin:0;font:700 11px/1 "Galmuri11",monospace;letter-spacing:.4em;color:#777;opacity:0;transition:opacity .6s}
.ut-house.done .ut-hint{opacity:1}
.ut-skip{position:absolute;top:max(16px,env(safe-area-inset-top));right:var(--m,20px);min-width:88px;min-height:44px;padding:0 18px;background:#000;color:#fff;border:2px solid #fff;font:400 13px/1 "Galmuri11",monospace;letter-spacing:.12em;cursor:pointer;opacity:0;pointer-events:none;transition:opacity .4s;z-index:3}
.ut-house.play:not(.done) .ut-skip{opacity:1;pointer-events:auto}
.ut-skip:hover,.ut-skip:focus-visible{background:#fff;color:#000;outline:none}
.ut-house[style*="200 /"] .ut-stage{width:min(96vw,calc((100svh - 150px) * 200 / 180))}
@media (max-width:640px){.ut-stage{width:96vw}.ut-box{left:2%;right:2%;bottom:2%}}
`; document.head.append(st); }

  /* ── 조각 ── */
  const card = (n, ill, who) => `<header class="fl-card">
      <p class="fl-no">第${NO[n - 1]}話</p>
      <h2 class="fl-t" style="--n:${[...ill.name].length}">${ill.name}</h2>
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
  const photo = (path,alt) => ({ html: `<figure class="story-photo rv"><img loading="lazy" src="assets/${path}.jpg" alt="${alt}"><figcaption>장면 재구성</figcaption></figure>` });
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
    ocd: n => card(n, { name: '강박장애', en: 'OBSESSIVE-COMPULSIVE DISORDER' }, '강박장애 · 공기업 취업을 준비한다. 취미는 게임.')
      + say('“‘정병 생긴다’ 뭐 이런 거는<br>진짜 정신병이 아니니까<br>그냥 쓰는 거죠.”', '일반인 1')
      + `<section class="ut-house" data-house aria-label="외출하려다 집 안의 콘센트와 전기를 몇 번이고 다시 확인하는 인터랙션. 방향키로 걷고 Z나 스페이스바로 확인한다.">
          <div class="ut-stage"><canvas class="ut-cv" width="320" height="180"></canvas>
            <p class="ut-room">거실</p><p class="ut-n">확인 <b>0</b></p>
            <div class="ut-box" hidden><p class="ut-t" aria-live="polite"></p><i class="ut-next">▼</i></div>
          </div>
          <p class="ut-k">${TOUCH ? '화면을 눌러 걷기 · 콘센트나 문을 누르면 확인' : '방향키로 걷기 · Z 또는 스페이스바로 확인 · 화면을 눌러도 걷는다'}</p>
          <p class="ut-cap">연출 · 집 안을 다시 확인하는 장면</p>
          <p class="ut-hint">스크롤</p>
          <button type="button" class="ut-skip" aria-label="이 장면 건너뛰기">건너뛰기 ▶▶</button>
        </section>`
      + mono([
        '화재 기사를 하나 읽었다.',
        '그 뒤로 확인하는 버릇이 생겼다.',
        '외출했다가도, 불안해서 다시 들어가 확인한다.',
        photo('photos/odd-close','열린 수납장 안쪽을 다시 살피는 모습'),
        '한 번 나갈 때, 그렇게 여덟 번을 되돌아간 적이 있다.',
        '그 전까지는 어떻게 지냈느냐고 물으면,',
        '!그냥 버텼습니다.',
        '병원에 가야 한다는 생각은 했다.',
        '!그냥 진단받는 것이 두려웠습니다. 확정이 나게 되는 거잖아요, 제가 정신병자라고.',
        '진단을 받으면 사람들이 나를 어떻게 볼지가 두려웠다. 그래서 부모님과 먼저 상의했다.',
        '그리고 내 발로 병원에 갔다. 진단을 받았고, 지금은 치료를 받고 있다.',
        '증상을 털어놓던 날이 있었다.',
        '!증상을 고백했을 때 같이 울어 줬습니다. 말보다 그게 너무 와닿고 위로가 되었습니다.',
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
        photo('photos/adhd-home','물건과 종이가 쌓인 방'),
        '가족이 아프다고 말했다.',
        '바로 반응하지 않으면, 나는 그걸 잊어버렸다.',
        '!어릴 때 주변에서 검사받아 보라고 했는데, 부모님께서 시선이 의식되어 안 했다고 합니다.',
        '그 뒤로 오랫동안, 검사는 없었다.',
        '!그냥 의지로 버티려고 했는데, 사실 스트레스만 받고 실패해 왔습니다.',
        '그러다 혼자 병원에 갔다.',
        '~“도저히 안 되겠어서.”',
        '매우 심한 ADHD라고 했다. 약을 처방받았다.',
        '~그런데 사람들은 이렇게 말한다.',
        they('“ADHD 이런 건 상관없는데.”', '일반인 1')
      ])
      + ask(['여전히 <i>ADHD</i>는', '상관없는 병이라고', '생각하시나요?'], 'STILL · DOESN’T MATTER?'),

    /* ── 우울증 ── */
    dep: n => card(n, { name: '우울증', en: 'DEPRESSION' }, '우울장애 · 디자인과 학생. 그림과 음악, 특히 칸예를 좋아한다.')
      + say('“누구나 힘들어요.<br>그냥 사람 차이예요.”', '일반인 2')
      + `<section class="bed" data-bed aria-label="이불 속에서 휴대폰만 보는 시점. 스페이스바를 연타해 일어나려 하지만 일어날 수 없다.">
          <div class="bed-stage"><img class="bed-img" src="assets/r/bed.jpg" alt="" width="1536" height="864"><div class="bed-scr"><div class="night-status"><span>집중 모드</span><b>▮▮▮ ▰</b></div><p class="night-date">12월 8일 화요일</p><p class="ph-time">11:40</p><div class="night-messages"><small>알림 센터</small><article><b>메시지 <em>지금</em></b><strong>친구</strong><span>오늘은 좀 어때?</span></article><article><b>미리 알림</b><span>물 한 잔 마시기</span></article></div><p class="ph-note">새 메시지 1개</p><i class="home-line"></i></div></div>
          <i class="bed-light"></i>
          <div class="bed-ui"><p class="bed-k">${TOUCH ? '화면을 계속 두드려' : '스페이스바를 연타해'} 이불을 걷고 일어나세요</p><div class="bed-g"><b></b><i></i></div><p class="bed-msg" aria-live="polite"></p></div>
          <p class="bed-hint">스크롤</p>
        </section>`
      + mono([
        '오늘도 그렇게 하루가 갔다.',
        '방에 틀어박혀, 휴대폰만 보면서.',
        photo('r/bed','이불 속에서 마주한 휴대폰'),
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
        photo('photos/odd-social','사람들이 오가는 통로'),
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
    // 휴대폰 관성 스크롤 중에는 scrollTop을 한 번 맞춰도 관성이 이어서 밀어 버린다 → 잠근 뒤 몇 번 더 제자리에 붙인다
    const pin = () => { if (el.classList.contains('lock')) ov.scrollTop = el.offsetTop; };
    const lock = v => { ov.style.overflowY = v ? 'hidden' : ''; el.classList.toggle('lock', v); if (v) { pin(); requestAnimationFrame(pin); setTimeout(pin, 90); setTimeout(pin, 260); } };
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
    const g = $('.bed-g b', el), msg = $('.bed-msg', el), time = $('.ph-time', el), note = $('.ph-note', el);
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
      presses++;
      const light = Number(el.style.getPropertyValue('--room-light') || 1);
      el.style.setProperty('--room-light', String(.035 + (light - .035) * .88));
      idleT = performance.now();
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

  /* 강박: 탑다운 픽셀 RPG처럼. 검은 바탕, 흰 선, 대화창은 한 글자씩.
     현관 → 불안 → 방마다 확인 → 현관 → 또 불안 → 또 확인 → 나갔다가 → 또 불안 → 또 확인 → 끝은 '또, 확인해야 한다.' */
  const UT_W = 320, UT_H = 180;
  const UT_WALLS = [
    [8, 8, 304, 2], [8, 170, 304, 2], [8, 8, 2, 164], [310, 8, 2, 117], [310, 155, 2, 17],
    [8, 88, 52, 2], [82, 88, 30, 2], [110, 8, 2, 82],
    [110, 78, 30, 2], [162, 78, 40, 2], [200, 8, 2, 72], [200, 78, 28, 2], [262, 78, 50, 2]
  ];
  const UT_FURN = [
    [18, 16, 38, 50], [122, 14, 48, 16], [206, 12, 100, 16], [36, 100, 54, 6], [30, 146, 72, 18], [120, 120, 40, 22]
  ];
  const UT_SPOTS = [
    { name: '안방 콘센트', room: '안방', ox: 100, oy: 14, x: 96, y: 34 },
    { name: '작은방 콘센트', room: '작은방', ox: 186, oy: 14, x: 184, y: 40 },
    { name: '주방 전기', room: '주방', ox: 282, oy: 18, x: 282, y: 42 },
    { name: '거실 콘센트', room: '거실', ox: 14, oy: 118, x: 26, y: 120 }
  ];
  const UT_SPR = {
    down: ['...####...', '..######..', '..#.##.#..', '..######..', '...####...', '..######..', '.########.', '.#.####.#.', '...####...', '...#..#...', '...#..#...'],
    up: ['...####...', '..######..', '..######..', '..######..', '...####...', '..######..', '.########.', '.#.####.#.', '...####...', '...#..#...', '...#..#...'],
    side: ['...####...', '..######..', '..####.#..', '..######..', '...####...', '...####...', '..######..', '..#####...', '...####...', '...#..#...', '...#..#...']
  };
  function utRoomOf(x, y) {
    if (x > 250 && y > 96) return '현관';
    if (y < 88 && x < 110) return '안방';
    if (y < 78 && x < 200) return '작은방';
    if (y < 78) return '주방';
    return '거실';
  }
  function houseGame(el, ov) {
    const st = stageLock(el, ov), cv = $('.ut-cv', el), c = cv.getContext('2d');
    const box = $('.ut-box', el), tEl = $('.ut-t', el), roomEl = $('.ut-room', el), nEl = $('.ut-n b', el);
    const me = { x: 196, y: 150, dir: 'down', flip: false, f: 0, step: 0 };
    const keys = new Set();
    /* 세로 화면에서는 집의 일부만 크게 보여 주고, 카메라가 사람을 따라간다 */
    let VW = UT_W, camX = 0;
    const fit = () => { VW = innerHeight > innerWidth * 1.1 ? 200 : UT_W; if (cv.width !== VW) cv.width = VW; el.style.setProperty('--ut-ar', VW + ' / ' + UT_H); };
    fit(); addEventListener('resize', fit);
    let state = 'idle', round = 0, count = 0, need = [], raf = 0, last = 0, path = null, shake = 0, outside = false, doorOpen = false, fade = 0, after = null, blink = 0;
    let lines = [], li = 0, ci = 0, typing = false, nextAt = 0, onDone = null, slow = 1;
    const hitRect = (x, y) => { const b = [x - 4, y - 3, 8, 4]; return [...UT_WALLS, ...UT_FURN].some(r => b[0] < r[0] + r[2] && b[0] + b[2] > r[0] && b[1] < r[1] + r[3] && b[1] + b[3] > r[1]) || (!doorOpen && x > 306); };
    /* 대화창 */
    function talk(ls, done, sl = 1) { lines = ls; li = 0; ci = 0; typing = true; onDone = done; slow = sl; box.hidden = false; box.classList.toggle('top', me.y > 96 && !outside); tEl.textContent = ''; nextAt = performance.now() + 120; el.classList.add('talking'); }
    function advance() {
      if (!lines.length) return;
      if (typing) { ci = lines[li].length; tEl.textContent = lines[li]; typing = false; return; }
      li++;
      if (li >= lines.length) { lines = []; box.hidden = true; el.classList.remove('talking'); const d = onDone; onDone = null; d && d(); return; }
      ci = 0; typing = true; tEl.textContent = ''; nextAt = performance.now() + 80;
    }
    function typeTick(now) {
      if (!typing || now < nextAt) return;
      const L = lines[li]; ci++; tEl.textContent = L.slice(0, ci);
      const ch = L[ci - 1];
      if (ch && ch !== ' ' && ch !== '*' && ci % 2) sfx('blip', 300 + (ci % 3) * 30);
      nextAt = now + (ch === '…' || ch === '.' ? 180 : 42) * slow;
      if (ci >= L.length) typing = false;
    }
    /* 확인할 곳 표시 */
    const mark = () => { need = UT_SPOTS.map((s, i) => i); };
    function doubt(ls, cb) { shake = 1; sfx('thud', .6); el.classList.remove('doubt'); void el.offsetWidth; el.classList.add('doubt'); talk(ls, () => { mark(); cb && cb(); }, 1.6); }
    const CHECK = [
      i => [`* ${UT_SPOTS[i].name}.`, i === 2 ? '* 꺼져 있다.' : '* 뽑혀 있다.'],
      i => [`* ${UT_SPOTS[i].name}. 아까도 봤다.`, i === 2 ? '* ……꺼져 있다.' : '* ……뽑혀 있다.'],
      i => [i === 2 ? '* ……꺼져 있다.' : '* ……뽑혀 있다.']
    ];
    function inspect(i) {
      if (!need.includes(i)) { talk([`* ${UT_SPOTS[i].name}.`, '* 방금 봤다.']); return; }
      need = need.filter(k => k !== i); count++; nEl.textContent = count; sfx('tick');
      const ls = CHECK[Math.min(round, 2)](i);
      if (!need.length) ls.push(round === 0 ? '* 다 확인했다. 다시 현관으로.' : round === 1 ? '* 이번엔 정말 다 했다.' : '* 다시 현관 앞.');
      talk(ls, () => { if (!need.length) round++; });
    }
    function atDoor() {
      if (need.length) { talk(['* 아직 확인 안 한 데가 있다.']); return; }
      if (round === 0) doubt(['* 신발을 신었다.', '* 문고리를 잡았다.', '* ……', '* 안방 콘센트, 뽑았나?']);
      else if (round === 1) doubt(['* 문고리를 잡았다.', '* ……정말 다 뺐나?', '* 주방 전기는?']);
      else if (round === 2) goOut();
      else finish();
    }
    async function goOut() {
      busy = true; doorOpen = true; sfx('thud', .4);
      await walkTo(330, 140, true);
      fade = 1; await wait(400); outside = true; me.x = 60; me.y = 120; me.dir = 'side'; me.flip = false; fade = 0;
      await walkTo(150, 120, true);
      busy = false;
      talk(['* 문을 닫았다.', '* 엘리베이터를 눌렀다.', '* ……'], () => doubt(['* 근데, 껐나?'], async () => {
        busy = true; fade = 1; await wait(400); outside = false; doorOpen = false; me.x = 296; me.y = 140; me.dir = 'side'; me.flip = true; fade = 0; busy = false;
      }));
    }
    function finish() {
      state = 'done'; el.classList.add('done');
      doubt(['* 신발을 신었다.', '* ……', '* 또, 확인해야 한다.'], () => { removeEventListener('keydown', key, true); setTimeout(() => st.lock(false), 900); });
    }
    /* 건너뛰기: 대화·이동을 멈추고 잠금을 풀어 다음 글로 내려간다 */
    $('.ut-skip', el).addEventListener('click', e => {
      e.stopPropagation(); if (state !== 'play') return;
      state = 'done'; busy = true; path = null; queue = null; lines = []; typing = false; onDone = null; box.hidden = true; keys.clear();
      el.classList.remove('talking'); el.classList.add('done');
      removeEventListener('keydown', key, true); removeEventListener('keyup', key, true); st.lock(false);
      ov.scrollTo({ top: el.offsetTop + el.offsetHeight, behavior: 'smooth' });
    });
    let busy = false;
    const wait = ms => new Promise(r => setTimeout(r, ms));
    function walkTo(x, y, force) { return new Promise(res => { path = { x, y, force, res }; }); }
    /* 길 찾기(4px 칸, BFS) */
    function route(tx, ty) {
      const G = 4, cols = UT_W / G, rows = UT_H / G, k = (x, y) => y * cols + x;
      const sx = Math.round(me.x / G), sy = Math.round(me.y / G), ex = Math.round(tx / G), ey = Math.round(ty / G);
      const prev = new Map([[k(sx, sy), -1]]), q = [[sx, sy]];
      while (q.length) {
        const [x, y] = q.shift(); if (x === ex && y === ey) break;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || prev.has(k(nx, ny)) || hitRect(nx * G, ny * G)) continue; prev.set(k(nx, ny), k(x, y)); q.push([nx, ny]); }
      }
      if (!prev.has(k(ex, ey))) return null;
      const pts = []; for (let p = k(ex, ey); p !== -1; p = prev.get(p)) pts.unshift([(p % cols) * G, Math.floor(p / cols) * G]);
      return pts;
    }
    let queue = null, queueDone = null;
    function goPoint(tx, ty, then) { const r = route(tx, ty); if (!r) return; queue = r; queueDone = then; }
    /* 입력 */
    const key = e => {
      const k = e.key;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'z', 'Z', 'Enter', 'w', 'a', 's', 'd', 'W', 'A', 'S', 'D'].includes(k)) { e.preventDefault(); e.stopPropagation(); }
      if (e.type === 'keyup') { keys.delete(k.toLowerCase()); return; }
      if (k === ' ' || k === 'z' || k === 'Z' || k === 'Enter') { if (e.repeat) return; if (lines.length) advance(); else interact(); return; }
      keys.add(k.toLowerCase()); queue = null;
    };
    function interact() {
      if (busy || outside) return;
      const near = UT_SPOTS.findIndex(s => Math.hypot(s.x - me.x, s.y - me.y) < 18);
      if (near >= 0) return inspect(near);
      if (me.x > 280 && me.y > 118 && me.y < 162) return atDoor();
      talk(['* 아무것도 없다.']);
    }
    cv.addEventListener('pointerdown', e => {
      if (state !== 'play' && state !== 'done') return;
      if (lines.length) { advance(); return; }
      if (busy || outside) return;
      const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * VW + camX, y = (e.clientY - r.top) / r.height * UT_H;
      const sp = UT_SPOTS.findIndex(s => Math.hypot(s.ox - x, s.oy - y) < 16 || Math.hypot(s.x - x, s.y - y) < 14);
      if (sp >= 0) return goPoint(UT_SPOTS[sp].x, UT_SPOTS[sp].y, () => inspect(sp));
      if (x > 290 && y > 115 && y < 165) return goPoint(296, 140, atDoor);
      goPoint(x, y);
    });
    box.addEventListener('pointerdown', e => { e.stopPropagation(); advance(); });
    /* 그리기 */
    const R = (x, y, w, h, col = '#fff') => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    const O = (x, y, w, h) => { R(x, y, w, 1); R(x, y + h - 1, w, 1); R(x, y, 1, h); R(x + w - 1, y, 1, h); };
    function drawHouse(t) {
      UT_WALLS.forEach(r => R(...r));
      if (!doorOpen) R(309, 125, 4, 30); else R(312, 125, 6, 2);
      /* 현관 바닥 */
      for (let y = 100; y < 170; y += 4) for (let x = 252 + (y % 8 ? 2 : 0); x < 308; x += 4) R(x, y, 1, 1, '#777');
      R(250, 98, 60, 1, '#777');
      /* 안방: 침대 */ O(18, 16, 38, 50); O(22, 20, 30, 10); for (let y = 36; y < 64; y += 6) R(19, y, 36, 1, '#777');
      /* 작은방: 책상·의자 */ O(122, 14, 48, 16); O(140, 36, 12, 10); R(126, 18, 14, 6, '#777');
      /* 주방: 조리대·전기레인지 */ O(206, 12, 100, 16); O(270, 13, 26, 14); [276, 288].forEach(x => { O(x - 3, 17, 7, 7); });
      R(214, 16, 20, 8, '#777');
      /* 거실: TV·소파·탁자 */ O(36, 100, 54, 6); O(30, 146, 72, 18); O(34, 150, 64, 10); O(120, 120, 40, 22);
      /* 신발 */ R(286, 162, 6, 3); R(294, 163, 6, 3);
      /* 콘센트 */
      UT_SPOTS.forEach((s, i) => {
        const hot = need.includes(i);
        O(s.ox - 3, s.oy - 3, 7, 7); R(s.ox - 1, s.oy - 1, 1, 2); R(s.ox + 1, s.oy - 1, 1, 2);
        if (hot && (Math.floor(t * 3) % 2 || !RM)) { const by = s.oy - 13 - (Math.floor(t * 4) % 2); R(s.ox - 3, by, 7, 9, '#d4001a'); R(s.ox, by + 1, 1, 4, '#000'); R(s.ox, by + 6, 1, 1, '#000'); }
      });
    }
    function drawOut() {
      R(0, 96, UT_W, 1); R(0, 146, UT_W, 1);
      for (let x = 0; x < UT_W; x += 24) R(x, 146, 1, 4, '#777');
      O(30, 70, 24, 27); R(42, 82, 2, 3); /* 우리 집 문 */
      O(250, 64, 34, 33); R(266, 64, 1, 33); O(290, 76, 6, 10); R(292, 79, 2, 2, '#d4001a'); /* 엘리베이터 */
    }
    const RM = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    function drawMe() {
      const spr = UT_SPR[me.dir], walkF = me.f % 2;
      c.save(); c.translate(Math.round(me.x), Math.round(me.y - 11)); if (me.flip) { c.translate(10, 0); c.scale(-1, 1); c.translate(-5, 0); } else c.translate(-5, 0);
      spr.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '#') return; let yy = y; if (y >= 9 && walkF) { if ((x < 5) === !!walkF) yy -= 1; } R(x, yy, 1, 1); }));
      c.restore();
    }
    function loop(now) {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; const t = now / 1000;
      typeTick(now);
      /* 움직임 */
      let vx = 0, vy = 0;
      if (path) { const dx = path.x - me.x, dy = path.y - me.y, d = Math.hypot(dx, dy); if (d < .5) { const r = path.res; path = null; r(); } else { vx = dx / d; vy = dy / d; } }
      else if (queue && !lines.length && !busy) {
        const [qx, qy] = queue[0], dx = qx - me.x, dy = qy - me.y, d = Math.hypot(dx, dy);
        if (d < .5) { queue.shift(); if (!queue.length) { queue = null; const q = queueDone; queueDone = null; q && q(); } } else { vx = dx / d; vy = dy / d; }
      } else if (!lines.length && !busy && state !== 'idle') {
        if (keys.has('arrowleft') || keys.has('a')) vx = -1; if (keys.has('arrowright') || keys.has('d')) vx = 1;
        if (keys.has('arrowup') || keys.has('w')) vy = -1; if (keys.has('arrowdown') || keys.has('s')) vy = 1;
      }
      if (vx || vy) {
        let sp = 74 * dt;
        const tgt = path || (queue && { x: queue[0][0], y: queue[0][1] });
        if (tgt) sp = Math.min(sp, Math.hypot(tgt.x - me.x, tgt.y - me.y));
        const nx = me.x + vx * sp, ny = me.y + vy * sp;
        if ((path && path.force) || (queue && !outside)) { me.x = nx; me.y = ny; }
        else if (outside) { me.x = clamp(nx, 10, 310); }
        else { if (!hitRect(nx, me.y)) me.x = nx; if (!hitRect(me.x, ny)) me.y = ny; }
        if (Math.abs(vx) > Math.abs(vy)) { me.dir = 'side'; me.flip = vx < 0; } else me.dir = vy < 0 ? 'up' : 'down';
        me.step += sp; if (me.step > 6) { me.step = 0; me.f++; if (me.f % 2) sfx('tick'); }
        if (!outside && state === 'play' && !path && !queue && me.x > 300 && me.y > 120 && me.y < 160 && !lines.length) { me.x = 296; keys.clear(); atDoor(); }
      }
      if (!outside) roomEl.textContent = utRoomOf(me.x, me.y); else roomEl.textContent = '복도';
      /* 그림 */
      camX = VW < UT_W ? clamp(Math.round((outside ? me.x : me.x) - VW / 2), 0, UT_W - VW) : 0;
      c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, UT_W, UT_H); c.translate(-camX, 0);
      if (shake > 0) { c.translate(Math.round((Math.random() - .5) * 4 * shake), 0); shake = Math.max(0, shake - dt * 2.2); }
      outside ? drawOut() : drawHouse(t);
      drawMe();
      if (fade) { c.setTransform(1, 0, 0, 1, 0, 0); R(0, 0, UT_W, UT_H, '#000'); }
    }
    function check() {
      if (state === 'idle' && st.reached()) {
        state = 'play'; ov.scrollTop = el.offsetTop; st.lock(true); el.classList.add('play');
        addEventListener('keydown', key, true); addEventListener('keyup', key, true);
        talk(['* 외출 준비를 마쳤다.', '* 현관으로 가자.']);
      }
    }
    raf = requestAnimationFrame(loop);
    return { check, stop() { cancelAnimationFrame(raf); removeEventListener('keydown', key, true); removeEventListener('keyup', key, true); removeEventListener('resize', fit); st.lock(false); } };
  }

  /* 사회불안: 눈이 늘어나고, 모든 눈이 걸어가는 나를 본다. 볼수록 걸음이 어색해진다 */
  function eyeField(trk, ov) {
    const cv = $('.ey-cv', trk), c = cv.getContext('2d'), line = $('.ey-l', trk);
    const LINES = [[0, '사람이 조금만 있어도,'], [.28, '걸음걸이를 신경 쓰게 된다.'], [.52, '호흡까지.'], [.74, '의식할수록, 걸음은 더 떨렸다.']];
    let W = 0, H = 0, dpr = 1, eyes = [], P = 0, raf = 0, mx = -1, my = -1, wx = 0, wy = 0, dir = 1, phase = 0, last = 0, moved = 0, lastLine = '';
    function size() {
      const r = cv.getBoundingClientRect(); dpr = Math.min(.5, 240 / Math.min(r.width || 1,r.height || 1)); W = r.width; H = r.height;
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
    /* 걷는 사람: 핀 조명 아래 검은 실루엣. a = 어색함 0–1
       어색할수록 보폭이 줄고, 팔과 다리가 같은 쪽으로 나가고(동측 보행), 어깨가 굳고, 몸이 떨린다. 조명도 좁아진다. */
    function walker(x, y, a, ph) {
      const s = clamp(Math.min(H / 360, W / 240), .9, 2.6), jt = a * a * 1.6, j = () => (Math.random() - .5) * jt;
      /* 핀 조명 */
      const rx = lerp(150, 92, a) * s, top = y - 150 * s;
      const cone = c.createLinearGradient(0, top, 0, y);
      cone.addColorStop(0, 'rgba(255,255,255,0)'); cone.addColorStop(1, 'rgba(255,255,255,.16)');
      c.fillStyle = cone; c.beginPath(); c.moveTo(x - rx * .18, top); c.lineTo(x + rx * .18, top); c.lineTo(x + rx, y); c.lineTo(x - rx, y); c.closePath(); c.fill();
      const pool = c.createRadialGradient(x, y, 0, x, y, rx);
      pool.addColorStop(0, 'rgba(255,255,255,.95)'); pool.addColorStop(.55, 'rgba(255,255,255,.55)'); pool.addColorStop(1, 'rgba(255,255,255,0)');
      c.save(); c.translate(x, y); c.scale(1, .22); c.translate(-x, -y); c.fillStyle = pool; c.beginPath(); c.arc(x, y, rx, 0, 7); c.fill(); c.restore();
      /* 몸 */
      const sw = Math.sin(ph), stride = lerp(.5, .2, a), leg = sw * stride, arm = sw * lerp(-.55, .3, a);
      const bob = Math.abs(Math.cos(ph)) * lerp(2.2, .6, a);
      c.save(); c.translate(x + j(), y); c.scale(s * dir, s);
      c.rotate(lerp(.03, -.05, a) + j() * .015);
      c.fillStyle = c.strokeStyle = '#000'; c.lineCap = 'round'; c.lineJoin = 'round';
      const hip = [0, -40 - bob], sh = [lerp(2, -.5, a), -70 - bob + a * 2];
      const limb = (x0, y0, a1, l1, a2, l2, w1, w2) => {
        const kx = x0 + Math.sin(a1) * l1, ky = y0 + Math.cos(a1) * l1, fx = kx + Math.sin(a2) * l2, fy = ky + Math.cos(a2) * l2;
        c.lineWidth = w1; c.beginPath(); c.moveTo(x0, y0); c.lineTo(kx, ky); c.stroke();
        c.lineWidth = w2; c.beginPath(); c.moveTo(kx, ky); c.lineTo(fx + j(), fy); c.stroke();
        return [fx, fy];
      };
      const legs = k => { const an = leg * k, knee = Math.max(0, -Math.cos(ph + (k < 0 ? Math.PI : 0))) * lerp(.5, .15, a); const f = limb(hip[0], hip[1], an, 20, an - knee, 20, 9, 7); c.lineWidth = 5; c.beginPath(); c.moveTo(f[0] - 1, f[1] - 1); c.lineTo(f[0] + 7, f[1] - 1); c.stroke(); };
      const arms = k => limb(sh[0], sh[1] + 3, arm * k + a * .06, 15, arm * k * .6 + .12 + a * .1, 14, 6.5, 5.5);
      legs(-1); arms(-1);
      /* 몸통: 어깨가 좁아지고 움츠러든다 */
      c.beginPath();
      c.moveTo(sh[0] - lerp(9, 7, a), sh[1]); c.quadraticCurveTo(sh[0] - 10, (sh[1] + hip[1]) / 2, hip[0] - 7, hip[1] + 2);
      c.lineTo(hip[0] + 7, hip[1] + 2); c.quadraticCurveTo(sh[0] + 10, (sh[1] + hip[1]) / 2, sh[0] + lerp(9, 7, a), sh[1]); c.closePath(); c.fill();
      c.lineWidth = 6; c.beginPath(); c.moveTo(sh[0], sh[1]); c.lineTo(sh[0] + lerp(1, 2.5, a), sh[1] - 6); c.stroke();
      c.beginPath(); c.ellipse(sh[0] + lerp(1.5, 3.5, a), sh[1] - 13 + a * 2.5, 7, 8, 0, 0, 7); c.fill();
      legs(1); arms(1);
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
