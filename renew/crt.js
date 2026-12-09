/* 오래된 컴퓨터 화면. anomaly-web의 브라운관 방식을 옮겨 왔다:
   장면을 고해상도 캔버스에 그리고(픽셀 글자는 정수배 P로), 1/4·1/8로 줄인 사본을 블룸으로 더해
   셰이더에서 약한 굴곡·코사인 주사선·RGB 마스크·색수차·롤 바·깜빡임·비네트·눈꺼풀(전원)을 입힌다.
   색은 형광 초록 대신 흑백 모니터의 흰 빛. 경보만 빨강. */
window.CRT = (() => {
  'use strict';
  const cv = document.getElementById('crt');
  const IDLE = { uCurve: .07, uZoom: 1, uScan: .55, uMask: .22, uAbr: .6, uNoise: .035, uBloom: .7, uVig: .5, uRoll: .45, uFlicker: .02, uJitter: 0, uBright: 1, uLidX: 1.25, uLidY: 1.25, uGlow: 0 };
  const U = Object.assign({}, IDLE, { uLidX: 0, uLidY: 0 });
  const FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D T0,T1,T2;uniform vec2 uRes;
uniform float uTime,uCurve,uZoom,uLines,uScan,uMask,uAbr,uNoise,uBloom,uVig,uRoll,uFlicker,uJitter,uBright,uLidX,uLidY,uGlow;
float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec2 barrel(vec2 uv){vec2 c=uv*2.-1.;c*=(1.+uCurve*dot(c,c))*uZoom;return c*.5+.5;}
void main(){
  vec2 uv=vec2(gl_FragCoord.x/uRes.x,1.-gl_FragCoord.y/uRes.y);vec2 c=uv*2.-1.;
  float eh=2./uRes.y,ew=2./uRes.x;
  float inside=(1.-smoothstep(uLidY-eh,uLidY+eh,abs(c.y)))*(1.-smoothstep(uLidX-ew,uLidX+ew,abs(c.x)));
  vec2 q=uv;
  if(uLidY<1.||uLidX<1.){q=vec2(c.x/max(min(uLidX,1.),.0005),c.y/max(min(uLidY,1.),.0005))*.5+.5;}
  vec2 su=barrel(q);
  float row=floor(su.y*uLines);
  float band=floor(su.y*14.+uTime*1.7);
  su.x+=(h1(vec2(row,floor(uTime*30.)))-.5)*uJitter/uLines;
  su.x+=(h1(vec2(band,floor(uTime*18.)))-.5)*uJitter*.012*step(.6,h1(vec2(band*3.1,floor(uTime*11.))));
  float edge=smoothstep(0.,.003,su.x)*smoothstep(0.,.003,su.y)*smoothstep(0.,.003,1.-su.x)*smoothstep(0.,.003,1.-su.y);
  float a=uAbr/uLines;
  vec3 col=vec3(texture2D(T0,su+vec2(a,0.)).r,texture2D(T0,su).g,texture2D(T0,su-vec2(a,0.)).b);
  vec3 bl=texture2D(T1,su).rgb*.55+texture2D(T2,su).rgb*.85;
  float f=fract(su.y*uLines);float beam=.5+.5*cos(6.2832*(f-.5));
  col*=mix(1.,.3+1.*beam,uScan);
  float m=mod(floor(gl_FragCoord.x),3.);
  vec3 mk=vec3(m<.5?1.:1.-uMask,(m>.5&&m<1.5)?1.:1.-uMask,m>1.5?1.:1.-uMask);
  col*=mk*(1.+uMask*.5);
  float lm=dot(col,vec3(.3,.59,.11));
  col+=bl*uBloom*mix(.3,1.,clamp(lm*1.4,0.,1.));
  float rb=fract(uv.y*.7-uTime*.09);
  col*=1.-uRoll*.12*smoothstep(0.,.2,rb)*(1.-smoothstep(.2,.45,rb));
  col*=1.-uFlicker*sin(uTime*377.);
  col*=1.-uVig*pow(length(c)*.72,2.6);
  col+=(h1(gl_FragCoord.xy+fract(uTime)*917.)-.5)*uNoise;
  col*=uBright*edge;
  vec3 o=col*inside;
  if(uGlow>0.){float dy=max(0.,abs(c.y)-uLidY),dx=max(0.,abs(c.x)-uLidX);float halo=exp(-dy*uRes.y*.045)*exp(-dx*uRes.x*.02);o=mix(o,vec3(1.),uGlow*inside*.85)+vec3(.9,.95,1.)*halo*uGlow*.6;}
  gl_FragColor=vec4(clamp(o,0.,1.),1.);
}`;
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const NAMES = ['uRes', 'uTime', 'uCurve', 'uZoom', 'uLines', 'uScan', 'uMask', 'uAbr', 'uNoise', 'uBloom', 'uVig', 'uRoll', 'uFlicker', 'uJitter', 'uBright', 'uLidX', 'uLidY', 'uGlow'];
  const mk = () => document.createElement('canvas');
  const scn = mk(), s = scn.getContext('2d'), b1 = mk(), b1x = b1.getContext('2d'), b2 = mk(), b2x = b2.getContext('2d');
  let gl = null, loc = {}, tex = [], c2d = null;
  try { gl = cv.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false }); } catch { gl = null; }
  if (gl) {
    const sh = (t, src) => { const x = gl.createShader(t); gl.shaderSource(x, src); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(x)); return null; } return x; };
    const vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
    const prog = gl.createProgram();
    if (vs && fs) { gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog); }
    if (!vs || !fs || !gl.getProgramParameter(prog, gl.LINK_STATUS)) gl = null;
    else {
      gl.useProgram(prog);
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const pl = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(pl); gl.vertexAttribPointer(pl, 2, gl.FLOAT, false, 0, 0);
      NAMES.forEach(n => loc[n] = gl.getUniformLocation(prog, n));
      ['T0', 'T1', 'T2'].forEach((n, i) => {
        const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.uniform1i(gl.getUniformLocation(prog, n), i); tex.push(t);
      });
    }
  }
  const L = { SW: 0, SH: 0, P: 2, lines: 300 };
  function layout() {
    const cw = innerWidth, ch = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    let SW = Math.round(cw * dpr * .75), SH = Math.round(ch * dpr * .75);
    if (SW * SH > 2.2e6) { const k = Math.sqrt(2.2e6 / (SW * SH)); SW = Math.round(SW * k); SH = Math.round(SH * k); }
    /* 세로 화면(휴대폰)에선 글자 단위를 키운다: 300 기준이면 390폭에서 글자가 14px 남짓 */
    const P = SW < SH ? Math.max(2, Math.min(Math.round(SW / 210), Math.round(SH / 300) + 1)) : Math.max(2, Math.round(Math.min(SW, SH) / 300));
    Object.assign(L, { SW, SH, P, lines: SH / P });
    scn.width = SW; scn.height = SH;
    b1.width = Math.max(1, SW >> 2); b1.height = Math.max(1, SH >> 2); b2.width = Math.max(1, SW >> 3); b2.height = Math.max(1, SH >> 3);
    let ow = Math.round(cw * dpr), oh = Math.round(ch * dpr);
    if (ow * oh > 4.2e6) { const k = Math.sqrt(4.2e6 / (ow * oh)); ow = Math.round(ow * k); oh = Math.round(oh * k); }
    cv.width = ow; cv.height = oh;
  }
  addEventListener('resize', layout); layout();

  let scene = null, running = false, calm = false;
  const t0 = performance.now();
  const shake = { v: 0 };
  function frame(now) {
    if (!running) return;
    const t = (now - t0) / 1000;
    s.setTransform(1, 0, 0, 1, 0, 0); s.globalAlpha = 1; s.shadowBlur = 0;
    if (scene) scene(s, L, t);
    b1x.drawImage(scn, 0, 0, b1.width, b1.height); b2x.drawImage(b1, 0, 0, b2.width, b2.height);
    const u = Object.assign({}, U);
    if (calm) { u.uJitter *= .3; u.uGlow *= .4; u.uNoise = Math.min(u.uNoise, .08); }
    if (gl) {
      gl.viewport(0, 0, cv.width, cv.height);
      [scn, b1, b2].forEach((c, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); });
      gl.uniform2f(loc.uRes, cv.width, cv.height); gl.uniform1f(loc.uTime, t % 1000); gl.uniform1f(loc.uLines, L.lines);
      for (const k in IDLE) gl.uniform1f(loc[k], u[k]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else {
      c2d = c2d || cv.getContext('2d');
      c2d.fillStyle = '#000'; c2d.fillRect(0, 0, cv.width, cv.height);
      const lx = Math.min(1, u.uLidX), ly = Math.min(1, u.uLidY), dw = cv.width * lx, dh = cv.height * Math.max(ly, .002);
      c2d.globalAlpha = Math.min(1, u.uBright); c2d.drawImage(scn, (cv.width - dw) / 2, (cv.height - dh) / 2, dw, dh); c2d.globalAlpha = 1;
    }
    if (shake.v > .02 && !calm) cv.style.transform = `translate(${(Math.random() - .5) * shake.v * 14}px,${(Math.random() - .5) * shake.v * 9}px)`;
    else if (cv.style.transform) cv.style.transform = '';
    shake.v *= .88;
    requestAnimationFrame(frame);
  }
  function tween(to, ms, ease = x => x) {
    return new Promise(res => {
      const from = {}; for (const k in to) from[k] = U[k];
      const st = performance.now();
      const step = n => { const p = Math.min(1, (n - st) / ms), e = ease(p); for (const k in to) U[k] = from[k] + (to[k] - from[k]) * e; p < 1 ? requestAnimationFrame(step) : res(); };
      requestAnimationFrame(step);
    });
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const outC = x => 1 - Math.pow(1 - x, 3), inQ = x => x * x;
  return {
    U, L, IDLE, wait, tween, shake,
    setCalm(v) { calm = v; },
    setScene(fn) { scene = fn; },
    reset() { for (const k of Object.keys(IDLE)) if (k !== 'uLidX' && k !== 'uLidY') U[k] = IDLE[k]; },
    start() { if (running) return; running = true; requestAnimationFrame(frame); },
    stop() { running = false; },
    /* 전원: 가로줄로 번쩍 → 세로로 열린다 */
    async on() { U.uLidX = 0; U.uLidY = .004; U.uGlow = 1; await tween({ uLidX: 1.25 }, 140, outC); await tween({ uLidY: 1.25, uGlow: 0 }, 300, outC); },
    async off() { U.uGlow = .2; await tween({ uLidY: .004, uGlow: 1 }, 160, inQ); await tween({ uLidX: 0 }, 140, inQ); await wait(60); U.uGlow = 0; },
    /* 쿵: 화면이 한 번 꺼지듯 처진다 */
    async sag(a = .6, ms = 380) { const z = IDLE.uZoom, b = IDLE.uBright; U.uBright = b * (1 - a); U.uZoom = z * (1 - .03 * a); await tween({ uBright: b, uZoom: z }, ms, outC); }
  };
})();

/* ── 비밀번호 장면 ── */
window.INTRO = (() => {
  'use strict';
  const { U, wait, tween, shake } = CRT;
  const input = document.getElementById('pw');
  const NEG = ['군대', '병역', '기피', '면제', '정신병', '병신', '븅신', '의지', '나약', '약해', '호소', '미친', '미쳤', '또라이', '돌아이', '사이코', '싸이코', '꾀병', '핑계', '관종', '이상한', '이상자', '정병', '찐따', '쓰레기', '위험', '범죄', '살인', '칼부림', '묻지마', '폭력', '격리', '감옥', '무서', '혐오', '극혐', '노답', '약쟁이', '멘헤라', '장애', '애자', '등신', '바보', '멍청', '게으', '나태', '패배자', '루저', '민폐', '짐덩이', '조현', '부적응', '히키', '정신나간', '맛탱이', '돌았', 'psycho', 'crazy', 'lunatic', 'mental', 'nut', 'insane', 'maniac', 'freak', 'loser', 'weak'];
  const INK = '#e9e8e2', DIM = '#8a8984', FAINT = '#55554f', RED = '#ff2a17';
  let typed = '', msg = '', stage = 'gate', shownTitle = 0, shownHint = 0, done = null, alarmMix = 0;
  const TITLE = 'PASSWORD를 입력하세요', HINT = 'hint: 당신이 생각하는 정신병자';
  const px = (n, bold) => `${bold ? 700 : 400} ${n}px "Galmuri11",monospace`;
  const isNeg = v => { const x = v.toLowerCase().replace(/[\s·.,!?~\-_]/g, ''); return !!x && NEG.some(k => x.includes(k)); };

  function frameBase(c, W, H, P) {
    c.fillStyle = '#060606'; c.fillRect(0, 0, W, H);
    c.textBaseline = 'middle'; c.font = px(11 * P); c.fillStyle = FAINT;
    if (W > H) { c.textAlign = 'left'; c.fillText('NEIGHBORS SYSTEM  REV 2.07', 14 * P, 16 * P); }
    else { c.textAlign = 'right'; c.fillText('NEIGHBORS SYSTEM', W - 14 * P, 16 * P); }
    if (W > H) { c.textAlign = 'right'; c.fillText('SUBJECT DATABASE · LOCKED', W - 14 * P, 16 * P); }
    c.textAlign = 'left'; c.fillText('C:\\>', 14 * P, H - 16 * P);
    c.textAlign = 'right'; c.fillText('ENTER = 확인', W - 14 * P, H - 16 * P);
  }
  function gate(c, L, t) {
    const W = L.SW, H = L.SH, P = L.P;
    frameBase(c, W, H, P);
    c.textAlign = 'center'; c.fillStyle = DIM; c.font = px(11 * P);
    c.fillText('이 작품에는 깜빡이는 빛과 큰 소리가 있습니다.', W / 2, H * .44);
    c.fillText('소리를 켜고, 화면을 크게 해서 보세요.', W / 2, H * .44 + 18 * P);
    if (Math.floor(t * 1.4) % 2 === 0) { c.fillStyle = INK; c.font = px(11 * P, true); c.fillText(matchMedia('(hover: none)').matches ? '[ 화면을 눌러 시작 ]' : '[ 클릭하거나 아무 키나 눌러 시작 ]', W / 2, H * .44 + 54 * P); }
  }
  function prompt(c, L, t) {
    const W = L.SW, H = L.SH, P = L.P;
    frameBase(c, W, H, P);
    const cx = W / 2, cy = H * .4;
    const k = W >= 11 * P * 2 * 14 ? 2 : 1, big = 11 * P * k;
    // 제목은 얇은 고딕(Noto Sans KR 300). 브라운관 번짐 속에서도 가늘게 보인다
    c.textAlign = 'center'; c.fillStyle = INK; c.font = `300 ${Math.round(big * 1.12)}px "Noto Sans KR",sans-serif`;
    c.fillText(TITLE.slice(0, shownTitle), cx, cy);
    c.font = px(11 * P); c.fillStyle = DIM;
    if (c.measureText(HINT).width > W * .84) c.font = px(Math.floor(11 * P * W * .84 / c.measureText(HINT).width));
    c.fillText(HINT.slice(0, shownHint), cx, cy + big * .7 + 12 * P);
    if (stage === 'boot') return;
    const bw = Math.min(W * .76, 200 * P), bh = 22 * P, bx = Math.round(cx - bw / 2), by = Math.round(cy + big * .7 + 34 * P);
    c.strokeStyle = INK; c.lineWidth = P; c.strokeRect(bx + P / 2, by + P / 2, Math.round(bw), bh);
    c.textAlign = 'left'; c.font = px(11 * P); c.fillStyle = INK;
    let shown = typed.length > 18 ? '…' + typed.slice(-17) : typed;
    while (shown.length > 2 && c.measureText(shown).width > bw - 18 * P) shown = '…' + shown.slice(2);
    c.fillText(shown, bx + 7 * P, by + bh / 2 + P / 2);
    const tw = c.measureText(shown).width;
    if (stage === 'input' && Math.floor(t * 1.9) % 2 === 0) c.fillRect(bx + 8 * P + tw, by + 5 * P, P, bh - 10 * P);
    if (msg) { c.textAlign = 'center'; c.fillStyle = RED; c.font = px(11 * P, true); c.fillText(msg, cx, by + bh + 16 * P); }
  }
  /* 경보: 빨강과 검정만. 번짐은 셰이더 블룸이 만든다 */
  function alarm(c, L, t) {
    const W = L.SW, H = L.SH;
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    const sz = H / 9, off = (t * 1.8 % 1) * sz * 2;
    c.save(); c.beginPath(); c.rect(0, 0, W, H * .29); c.rect(0, H * .71, W, H * .29); c.clip();
    c.fillStyle = '#e8140a';
    for (let k = -3; k < 7; k++) {
      const y = -sz * 2 + k * sz * 2 - off;
      c.beginPath(); c.moveTo(-W * .1, y + sz * 1.6); c.lineTo(W / 2, y); c.lineTo(W * 1.1, y + sz * 1.6); c.lineTo(W * 1.1, y + sz * 2.5); c.lineTo(W / 2, y + sz * .9); c.lineTo(-W * .1, y + sz * 2.5); c.closePath(); c.fill();
    }
    c.restore();
    const by = H * .29, bandH = H * .42, fs = Math.min(bandH * .48, W * .2);
    c.globalAlpha = Math.floor(t * 3.2) % 2 === 0 ? 1 : .55;
    c.fillStyle = '#ff1e0e'; c.strokeStyle = '#ff1e0e'; c.lineWidth = Math.max(1.5, H / 360);
    const bw = fs * 2.5, bh = fs * 1.16, bx = W / 2 - bw / 2, bby = by + bandH * .08;
    c.strokeRect(bx, bby, bw, bh);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.save(); c.translate(W / 2, bby + bh / 2 + fs * .04); c.scale(.62, 1.08);
    c.font = `900 ${fs * 1.02}px "Noto Serif","Times New Roman",serif`; c.fillText('ERROR', 0, 0); c.restore();
    c.save(); c.translate(W / 2, bby + bh + fs * .3); c.scale(.62, 1);
    c.font = `900 ${fs * .32}px "Noto Serif","Times New Roman",serif`; c.fillText('ERROR ERROR ERROR ERROR ERROR', 0, 0); c.restore();
    c.globalAlpha = 1;
    c.font = px(11 * CRT.L.P, true); c.fillText('PASSWORD NOT CORRECT', W / 2, bby + bh + fs * .66);
  }
  function garbage(c, L) {
    const W = L.SW, H = L.SH;
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 46; i++) { const v = Math.floor(Math.random() * 230); c.fillStyle = `rgb(${v},${v},${v})`; c.globalAlpha = Math.random() * .7; c.fillRect(Math.random() * W - W * .2, Math.random() * H, Math.random() * W * .9, Math.random() * H * .04 + 1); }
    c.globalAlpha = 1; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `900 ${Math.round(H / 7)}px "Noto Serif KR",serif`;
    const word = typed || '정신병자';
    for (let i = 0; i < 5; i++) { c.fillStyle = i === 0 ? RED : INK; c.globalAlpha = .4 + Math.random() * .6; c.fillText(word, Math.random() * W, Math.random() * H); }
    c.globalAlpha = 1;
  }
  const mixed = (c, L, t) => (Math.random() < alarmMix ? alarm : Math.random() < .22 ? garbage : prompt)(c, L, t);
  const black = (c, L) => { c.fillStyle = '#000'; c.fillRect(0, 0, L.SW, L.SH); };

  input.addEventListener('input', () => { if (stage !== 'input') { input.value = typed; return; } SFX.key(); typed = input.value; msg = ''; });
  input.addEventListener('keydown', e => { if (stage !== 'input' || e.key !== 'Enter') return; e.preventDefault(); if (e.isComposing || e.keyCode === 229) { setTimeout(submit, 30); return; } submit(); });
  input.addEventListener('blur', () => { if (stage === 'input') setTimeout(() => input.focus({ preventScroll: true }), 50); });
  const host = document.querySelector('.sl-intro');
  host.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; if (stage === 'gate') begin(); else if (stage === 'input') input.focus({ preventScroll: true }); });
  addEventListener('keydown', e => { if (stage === 'gate' && ready && !e.metaKey && !e.ctrlKey && !e.altKey && e.key !== 'Tab' && !e.target.closest?.('button')) { e.preventDefault(); begin(); } });

  let ready = false;
  async function showGate() { host.classList.add('gate-on'); CRT.setScene(gate); CRT.start(); await CRT.on(); ready = true; }
  /* 경고 화면 없이 바로 비밀번호 화면으로 켠다. 소리는 첫 키 입력·첫 터치에서 열린다 */
  async function boot() {
    if (stage !== 'gate') return;
    stage = 'boot';
    CRT.setCalm(document.documentElement.classList.contains('calm'));
    window.dispatchEvent(new Event('nb:begin'));
    CRT.setScene(prompt); CRT.start();
    host.classList.add('gate-on');
    SFX.on(); SFX.hum(true);
    await CRT.on();
    for (let i = 1; i <= TITLE.length; i++) { shownTitle = i; SFX.key(); await wait(50); }
    await wait(120);
    for (let i = 1; i <= HINT.length; i++) { shownHint = i; if (i % 2) SFX.key(); await wait(26); }
    stage = 'input'; input.value = ''; input.focus({ preventScroll: true });
  }
  async function begin(calm) {
    if (stage !== 'gate') return;
    stage = 'boot'; host.classList.remove('gate-on');
    CRT.setCalm(!!calm || document.documentElement.classList.contains('calm'));
    SFX.unlock();
    window.dispatchEvent(new Event('nb:begin'));
    SFX.thud(.5); await CRT.off();
    await wait(220);
    CRT.setScene(prompt);
    SFX.on(); SFX.hum(true);
    await CRT.on();
    for (let i = 1; i <= TITLE.length; i++) { shownTitle = i; SFX.key(); await wait(50); }
    await wait(120);
    for (let i = 1; i <= HINT.length; i++) { shownHint = i; if (i % 2) SFX.key(); await wait(26); }
    stage = 'input'; input.value = ''; input.focus({ preventScroll: true });
  }
  async function submit() {
    if (mode === 2) return submit2();
    typed = input.value.trim();
    if (!typed) { msg = '입력하세요'; shake.v = .5; SFX.enter(); return; }
    stage = 'judge'; input.blur(); SFX.enter(); host.classList.remove('gate-on');
    window.NB_TYPED = typed;
    await wait(240);
    if (isNeg(typed)) await negative(); else await reject();
    stage = 'done'; CRT.stop(); done && done(typed);
  }
  async function negative() {
    CRT.setScene(mixed); alarmMix = 0;
    SFX.stat(1.5, .7);
    const end = performance.now() + 1350;
    while (performance.now() < end) {
      U.uJitter = 4 + Math.random() * 14; U.uAbr = 2 + Math.random() * 4; U.uNoise = .2 + Math.random() * .3; shake.v = .5 + Math.random() * .6;
      if (Math.random() < .15) CRT.sag(.7, 160);
      await wait(55);
    }
    SFX.hum(false); SFX.off(); CRT.setScene(garbage);
    await CRT.off();
    CRT.setScene(black); CRT.reset();
    await wait(700);
  }
  async function reject() {
    msg = 'password not correct';
    SFX.thud(1); CRT.sag(.85, 520); shake.v = 1.2; U.uJitter = 6;
    tween({ uJitter: 0 }, 500);
    await wait(680);
    SFX.wrong(4); SFX.alarm(2.4);
    CRT.setScene(mixed); alarmMix = .55;
    const end = performance.now() + 2300; let k = 0;
    while (performance.now() < end) {
      if (k++ % 5 === 0) SFX.stat(.16 + Math.random() * .24, .45);
      U.uJitter = Math.random() * 10; U.uAbr = .6 + Math.random() * 3; U.uNoise = .05 + Math.random() * .12; shake.v = Math.random() * .7;
      alarmMix = .5 + Math.random() * .4;
      await wait(70 + Math.random() * 90);
    }
    SFX.stat(.6, .8); U.uJitter = 18; U.uNoise = .35;
    await wait(480);
    SFX.hum(false); SFX.off();
    await CRT.off();
    CRT.setScene(black); CRT.reset();
    try { speechSynthesis.cancel(); } catch {}
    await wait(2000);
  }
  /* ── 마지막: 같은 검색 화면이 다시 뜬다. 비하하는 말은 튕겨 내고, 나머지는 체크 ── */
  let mode = 1, okT = 0, okWord = '';
  const OK_LINE = '평범에 끼고 싶은 불쌍한 이웃들';
  function okScene(c, L, t) {
    const W = L.SW, H = L.SH, P = L.P;
    frameBase(c, W, H, P);
    const e = Math.min(1, (performance.now() - okT) / 450), cx = W / 2, cy = H * .36, s = Math.min(W, H) * .085;
    c.strokeStyle = INK; c.lineWidth = Math.max(2, P * 1.4);
    c.strokeRect(Math.round(cx - s), Math.round(cy - s), Math.round(s * 2), Math.round(s * 2));
    c.lineWidth = Math.max(3, P * 2.4); c.lineCap = 'square'; c.lineJoin = 'miter';
    const pts = [[cx - s * .55, cy + s * .02], [cx - s * .12, cy + s * .45], [cx + s * .62, cy - s * .5]];
    c.beginPath(); c.moveTo(...pts[0]);
    if (e < .4) { const k = e / .4; c.lineTo(pts[0][0] + (pts[1][0] - pts[0][0]) * k, pts[0][1] + (pts[1][1] - pts[0][1]) * k); }
    else { const k = (e - .4) / .6; c.lineTo(...pts[1]); c.lineTo(pts[1][0] + (pts[2][0] - pts[1][0]) * k, pts[1][1] + (pts[2][1] - pts[1][1]) * k); }
    c.stroke(); c.lineCap = 'butt';
    const dt = (performance.now() - okT) / 1000;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    if (dt > .55) { c.fillStyle = DIM; c.font = px(11 * P); c.fillText('ACCESS GRANTED', cx, cy + s + 18 * P); }
    if (dt > .9) { c.fillStyle = INK; c.font = px(11 * P, true); c.fillText(`“${okWord.length > 16 ? okWord.slice(0, 15) + '…' : okWord}”`, cx, cy + s + 36 * P); }
    if (dt > 1.5) {
      const fs = Math.min(W * .9 / OK_LINE.length * 1.05, H * .085);
      c.font = `900 ${fs}px "Noto Serif KR",serif`; c.fillStyle = INK;
      const shown = OK_LINE.slice(0, Math.min(OK_LINE.length, Math.floor((dt - 1.5) * 22)));
      c.fillText(shown, cx, cy + s + 36 * P + fs * 1.4);
    }
  }
  async function again(cb) {
    mode = 2; done = cb; typed = ''; msg = ''; shownTitle = 0; shownHint = 0; stage = 'boot';
    CRT.reset(); CRT.setScene(black); CRT.start();
    await wait(300);
    CRT.setScene(prompt); SFX.on(); SFX.hum(true);
    await CRT.on();
    for (let i = 1; i <= TITLE.length; i++) { shownTitle = i; SFX.key(); await wait(50); }
    await wait(120);
    for (let i = 1; i <= HINT.length; i++) { shownHint = i; if (i % 2) SFX.key(); await wait(26); }
    stage = 'input'; input.value = ''; input.focus({ preventScroll: true });
  }
  async function submit2() {
    const v = input.value.trim();
    if (!v) { msg = '입력하세요'; shake.v = .5; SFX.enter(); return; }
    stage = 'judge'; SFX.enter();
    await wait(200);
    if (isNeg(v)) {
      // 튕겨 낸다: 쿵, 흔들림, 지지직, 입력칸 비우기
      msg = '다시 입력하세요';
      SFX.thud(1); SFX.stat(.35, .55); shake.v = 1.4; U.uJitter = 14; U.uNoise = .3; CRT.sag(.8, 320);
      tween({ uJitter: 0, uNoise: .04 }, 420);
      await wait(260);
      typed = ''; input.value = '';
      stage = 'input'; input.focus({ preventScroll: true });
      return;
    }
    typed = v; okWord = v; input.blur(); okT = performance.now();
    CRT.setScene(okScene); SFX.soft(523); setTimeout(() => SFX.soft(784), 180);
    await wait(1500 + OK_LINE.length * 46 + 2200);
    SFX.stat(.7, .8); U.uJitter = 16; U.uNoise = .35; shake.v = .9;
    await wait(520);
    SFX.hum(false); SFX.off();
    await CRT.off();
    CRT.setScene(black); CRT.reset();
    stage = 'done'; CRT.stop(); done && done(v);
  }
  return { run(cb) { done = cb; }, showGate, boot, begin, again, get stage() { return stage; } };
})();
