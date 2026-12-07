/* 오래된 컴퓨터 화면: 저해상도 2D 캔버스에 그린 장면을 WebGL 셰이더로 브라운관처럼 휘게 하고
   주사선·색수차·번짐·잡음·찢김·전원 켜짐/꺼짐을 입힌다. 비밀번호 장면의 흐름도 여기서 돈다. */
window.CRT = (() => {
  'use strict';
  const cv = document.getElementById('crt');
  const gl = cv.getContext('webgl', { antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: false });
  const src = document.createElement('canvas'), g = src.getContext('2d');
  const U = { curv: .16, ab: .0012, noise: .055, tear: 0, glitch: 0, bright: 1, flash: 0, scan: .7, pwx: 0, pwy: 0, shake: 0 };
  let scene = null, lines = 270, running = false, t0 = performance.now(), calm = false;

  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;v.y=1.-v.y;gl_Position=vec4(p,0.,1.);}';
  const FS = `precision mediump float;
uniform sampler2D T;uniform vec2 S;uniform float t,curv,ab,noise,tear,glitch,bright,flash,scan;uniform vec2 pw;varying vec2 v;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){
  vec2 c=v*2.-1.; c*=1.+curv*dot(c,c)*.5; vec2 uv=c*.5+.5;
  if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.){gl_FragColor=vec4(0.,0.,0.,1.);return;}
  vec2 q=(uv-.5)/max(pw,vec2(.0001))+.5;
  if(q.x<0.||q.x>1.||q.y<0.||q.y>1.){gl_FragColor=vec4(0.,0.,0.,1.);return;}
  float band=floor(q.y*18.+t*2.);
  float on=step(1.-glitch*.55,h(vec2(band,floor(t*14.))));
  q.x+=(h(vec2(band*1.7,floor(t*24.)))-.5)*tear*on+sin(q.y*90.+t*40.)*.0025*glitch;
  q.y+=glitch*.02*sin(t*7.)*step(.97,h(vec2(floor(t*9.),3.)));
  vec2 px=(floor(q*S)+.5)/S;
  float a=ab+glitch*.008;
  vec3 col=vec3(texture2D(T,px+vec2(a,0.)).r,texture2D(T,px).g,texture2D(T,px-vec2(a,0.)).b);
  vec3 bl=vec3(0.);vec2 o=1.6/S;
  bl+=texture2D(T,q+vec2(o.x,0.)).rgb;bl+=texture2D(T,q-vec2(o.x,0.)).rgb;bl+=texture2D(T,q+vec2(0.,o.y)).rgb;bl+=texture2D(T,q-vec2(0.,o.y)).rgb;
  bl+=texture2D(T,q+o*2.).rgb;bl+=texture2D(T,q-o*2.).rgb;bl+=texture2D(T,q+vec2(o.x,-o.y)*2.).rgb;bl+=texture2D(T,q+vec2(-o.x,o.y)*2.).rgb;
  col+=bl/8.*.6;
  float sl=pow(sin(fract(q.y*S.y)*3.14159),1.3);
  col*=mix(1.,.45+.55*sl,scan);
  float m=mod(gl_FragCoord.x,3.);
  col*=mix(vec3(1.),vec3(m<1.?1.:.8,(m>=1.&&m<2.)?1.:.8,m>=2.?1.:.8),.3);
  col+=(h(gl_FragCoord.xy+fract(t)*91.)-.5)*noise;
  col*=bright*(.975+.025*sin(t*110.));
  float squeeze=1./max(pw.y,.02); col*=1.+min(squeeze-1.,6.)*.35;
  col+=flash;
  vec2 d=uv-.5; col*=mix(.45,1.,smoothstep(.78,.2,length(d*vec2(1.,1.2))));
  vec2 e=smoothstep(0.,.012,uv)*smoothstep(0.,.012,1.-uv); col*=e.x*e.y;
  gl_FragColor=vec4(col,1.);
}`;
  let prog, loc = {}, tex;
  function init() {
    if (!gl) return false;
    const sh = (type, s) => { const x = gl.createShader(type); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(x)); return x; };
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    ['T', 'S', 't', 'curv', 'ab', 'noise', 'tear', 'glitch', 'bright', 'flash', 'scan', 'pw'].forEach(k => loc[k] = gl.getUniformLocation(prog, k));
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return true;
  }
  const hasGL = init();
  if (!hasGL) { cv.replaceWith(src); src.id = 'crt'; src.className = 'crt-2d'; }

  function size() {
    const dpr = Math.min(devicePixelRatio || 1, 1.5), w = innerWidth, h = innerHeight;
    if (hasGL) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const portrait = h > w;
    const L = portrait ? Math.round(lines * 1.25) : lines;
    src.height = L; src.width = Math.round(L * w / h);
  }
  addEventListener('resize', size);

  function frame(now) {
    if (!running) return;
    const t = (now - t0) / 1000;
    if (scene) scene(g, src.width, src.height, t);
    if (hasGL) {
      gl.viewport(0, 0, cv.width, cv.height);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      const k = calm ? .3 : 1;
      gl.uniform1i(loc.T, 0); gl.uniform2f(loc.S, src.width, src.height); gl.uniform1f(loc.t, t);
      gl.uniform1f(loc.curv, U.curv); gl.uniform1f(loc.ab, U.ab); gl.uniform1f(loc.noise, U.noise * (calm ? .5 : 1));
      gl.uniform1f(loc.tear, U.tear * k); gl.uniform1f(loc.glitch, U.glitch * k); gl.uniform1f(loc.bright, U.bright);
      gl.uniform1f(loc.flash, U.flash * k); gl.uniform1f(loc.scan, U.scan); gl.uniform2f(loc.pw, U.pwx, U.pwy);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (U.shake > .01 && !calm) cv.style.transform = `translate(${(Math.random() - .5) * U.shake * 18}px,${(Math.random() - .5) * U.shake * 12}px)`;
    else if (cv.style.transform) cv.style.transform = '';
    U.flash *= .86; U.shake *= .9;
    requestAnimationFrame(frame);
  }
  function tween(obj, to, ms, ease = x => x) {
    return new Promise(res => {
      const from = {}; for (const k in to) from[k] = obj[k];
      const s = performance.now();
      const step = n => { const p = Math.min(1, (n - s) / ms), e = ease(p); for (const k in to) obj[k] = from[k] + (to[k] - from[k]) * e; p < 1 ? requestAnimationFrame(step) : res(); };
      requestAnimationFrame(step);
    });
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const api = {
    U, src, wait, tween,
    setCalm(v) { calm = v; },
    setScene(fn, L = 270) { scene = fn; if (L !== lines) { lines = L; size(); } },
    start() { if (running) return; running = true; size(); requestAnimationFrame(frame); },
    stop() { running = false; },
    async powerOn() { U.pwx = .002; U.pwy = .004; U.bright = 2; await tween(U, { pwx: 1 }, 160); await tween(U, { pwy: 1, bright: 1 }, 260, x => 1 - Math.pow(1 - x, 3)); },
    async powerOff() { U.bright = 1.6; await tween(U, { pwy: .006, bright: 2.4 }, 170, x => x * x); await tween(U, { pwx: .003 }, 150); await wait(90); U.pwx = 0; U.pwy = 0; }
  };
  return api;
})();

/* ── 비밀번호 장면 ── */
window.INTRO = (() => {
  'use strict';
  const { U, wait, tween } = CRT;
  const input = document.getElementById('pw');
  const gate = document.getElementById('gate');
  const NEG = ['군대', '병역', '기피', '면제', '정신병', '병신', '븅신', '의지', '나약', '약해', '호소', '미친', '미쳤', '또라이', '돌아이', '사이코', '싸이코', '꾀병', '핑계', '관종', '이상한', '이상자', '정병', '찐따', '쓰레기', '위험', '범죄', '살인', '칼부림', '묻지마', '폭력', '격리', '감옥', '무서', '혐오', '극혐', '노답', '약쟁이', '멘헤라', '틀딱', '장애', '애자', '등신', '바보', '멍청', '게으', '나태', '패배자', '루저', '민폐', '짐덩이', '조현', '사회부적응', '부적응', '히키', '은둔', '자살', '정신나간', '맛탱이', '돌았', 'psycho', 'crazy', 'lunatic', 'mental', 'nut', 'insane', 'maniac', 'freak', 'loser', 'weak'];
  const GREEN = '#8dffb0', DIM = '#3f9a5c', RED = '#ff2a1f';
  let typed = '', caretOn = true, msg = '', stage = 'off', shownTitle = 0, shownHint = 0, done = null, alarmMix = 0, shards = [];
  const TITLE = 'PASSWORD를 입력하세요', HINT = 'hint: 당신이 생각하는 정신병자';
  const font = (px, bold = true) => `${bold ? '700 ' : ''}${px}px "Galmuri11","DungGeunMo",monospace`;

  function isNeg(v) { const s = v.toLowerCase().replace(/[\s·.,!?~\-_]/g, ''); return !!s && NEG.some(k => s.includes(k)); }

  function prompt(g, W, H, t) {
    g.fillStyle = '#020403'; g.fillRect(0, 0, W, H);
    const u = Math.max(1, Math.round(H / 270));
    g.textBaseline = 'middle'; g.textAlign = 'left';
    g.fillStyle = DIM; g.font = font(11 * u, false);
    g.fillText('NEIGHBORS TERMINAL  v2.07', 12 * u, 14 * u);
    if (W > H) { g.textAlign = 'right'; g.fillText('SUBJECT DB  ▒ LOCKED', W - 12 * u, 14 * u); }
    g.textAlign = 'left'; g.fillText('C:\\>_', 12 * u, H - 14 * u);
    g.textAlign = 'right'; g.fillText('ENTER ↵ 확인', W - 12 * u, H - 14 * u);
    g.textAlign = 'center';
    const cx = W / 2, cy = H * .42;
    const big = Math.min(22 * u, Math.floor(W / 13));
    g.shadowColor = GREEN; g.shadowBlur = 6 * u;
    g.fillStyle = GREEN; g.font = font(big);
    g.fillText(TITLE.slice(0, shownTitle), cx, cy);
    g.font = font(Math.round(big * .55), false); g.fillStyle = '#5fd685';
    g.fillText(HINT.slice(0, shownHint), cx, cy + big * 1.25);
    if (stage !== 'boot') {
      const bw = Math.min(W * .7, 230 * u), bh = 26 * u, bx = cx - bw / 2, by = cy + big * 2.1;
      g.shadowBlur = 3 * u; g.strokeStyle = GREEN; g.lineWidth = u;
      g.strokeRect(Math.round(bx) + .5, Math.round(by) + .5, Math.round(bw), bh);
      g.textAlign = 'left'; g.font = font(14 * u, false); g.fillStyle = GREEN;
      const shown = typed.length > 16 ? '…' + typed.slice(-15) : typed;
      g.fillText(shown, bx + 8 * u, by + bh / 2 + u);
      const tw = g.measureText(shown).width;
      if (stage === 'input' && (Math.floor(t * 1.9) % 2 === 0)) g.fillRect(bx + 9 * u + tw, by + 5 * u, 2 * u, bh - 10 * u);
      if (msg) { g.textAlign = 'center'; g.fillStyle = RED; g.shadowColor = RED; g.shadowBlur = 8 * u; g.font = font(13 * u); g.fillText(msg, cx, by + bh + 20 * u); }
    }
    g.shadowBlur = 0;
  }

  /* 경보 화면 */
  function alarm(g, W, H, t) {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const s = H / 9, off = (t * 2.2 % 1) * s * 2;
    g.save(); g.fillStyle = '#ff1408'; g.shadowColor = '#ff1408'; g.shadowBlur = H / 40;
    const chev = (yy, dir) => {
      for (let k = -3; k < 6; k++) {
        const y = yy + k * s * 2 + off * dir;
        g.beginPath(); g.moveTo(-W * .1, y + s * 1.6); g.lineTo(W / 2, y); g.lineTo(W * 1.1, y + s * 1.6); g.lineTo(W * 1.1, y + s * 2.4); g.lineTo(W / 2, y + s * .8); g.lineTo(-W * .1, y + s * 2.4); g.closePath(); g.fill();
      }
    };
    g.beginPath(); g.rect(0, 0, W, H * .3); g.rect(0, H * .7, W, H * .3); g.clip();
    chev(-s * 2, -1);
    g.restore();
    const bandH = H * .4, by = H * .3;
    g.fillStyle = '#000'; g.fillRect(0, by, W, bandH);
    const fs = Math.min(bandH * .5, W * .2);
    const blink = Math.floor(t * 4) % 2 ? 1 : .55;
    g.globalAlpha = blink;
    g.strokeStyle = '#ff2416'; g.lineWidth = Math.max(1, H / 300);
    const bw = fs * 2.35, bx = W / 2 - bw / 2, bh = fs * 1.2, bby = by + bandH * .1;
    g.shadowColor = '#ff1408'; g.shadowBlur = H / 50; g.strokeRect(bx, bby, bw, bh);
    g.fillStyle = '#ff2416'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `900 ${fs}px "Noto Serif JP","Noto Serif KR",serif`; g.fillText('警報', W / 2, bby + bh / 2 + fs * .04);
    g.font = `900 ${fs * .34}px "Noto Serif JP",serif`; g.fillText('EMERGENCY', W / 2, bby + bh + fs * .32);
    g.font = font(Math.max(10, fs * .16)); g.fillText('PASSWORD NOT CORRECT', W / 2, bby + bh + fs * .68);
    g.globalAlpha = 1; g.shadowBlur = 0;
  }

  /* 잡음 장면: 입력한 단어 조각이 찢어져 흩어진다 */
  function garbage(g, W, H, t) {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const n = 60;
    for (let i = 0; i < n; i++) {
      const y = Math.random() * H, h = Math.random() * H * .05 + 1;
      g.fillStyle = Math.random() < .5 ? `rgba(141,255,176,${Math.random() * .6})` : `rgba(255,255,255,${Math.random() * .5})`;
      g.fillRect(Math.random() * W - W * .2, y, Math.random() * W * .8, h);
    }
    g.font = font(Math.round(H / 10)); g.textAlign = 'center'; g.textBaseline = 'middle';
    const word = typed || '정신병자';
    for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? RED : GREEN; g.fillText(word, Math.random() * W, Math.random() * H); }
  }

  function mixed(g, W, H, t) { (Math.random() < alarmMix ? alarm : Math.random() < .25 ? garbage : prompt)(g, W, H, t); }
  function black(g, W, H) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); }

  input.addEventListener('input', () => {
    if (stage !== 'input') { input.value = typed; return; }
    const v = input.value;
    if (v.length !== typed.length || v !== typed) SFX.key();
    typed = v; msg = '';
  });
  input.addEventListener('keydown', e => {
    if (stage !== 'input') return;
    if (e.key === 'Enter') { if (e.isComposing || e.keyCode === 229) { setTimeout(submit, 30); return; } e.preventDefault(); submit(); }
  });
  input.addEventListener('blur', () => { if (stage === 'input') setTimeout(() => input.focus({ preventScroll: true }), 50); });
  document.querySelector('.sl-intro').addEventListener('pointerdown', () => { if (stage === 'input') input.focus({ preventScroll: true }); });

  async function boot() {
    stage = 'boot';
    CRT.setScene(prompt);
    CRT.start(); SFX.on(); SFX.hum(true);
    await CRT.powerOn();
    for (let i = 1; i <= TITLE.length; i++) { shownTitle = i; SFX.key(); await wait(55); }
    await wait(120);
    for (let i = 1; i <= HINT.length; i++) { shownHint = i; if (i % 2) SFX.key(); await wait(28); }
    stage = 'input'; input.value = ''; input.focus({ preventScroll: true });
  }

  async function submit() {
    typed = input.value.trim();
    if (!typed) { msg = '입력하세요'; U.shake = .4; SFX.enter(); return; }
    stage = 'judge'; input.blur(); SFX.enter();
    window.NB_TYPED = typed;
    await wait(260);
    if (isNeg(typed)) await negative(); else await reject();
    finish();
  }

  async function negative() {
    stage = 'neg';
    CRT.setScene(mixed); alarmMix = 0;
    SFX.stat(1.5, .7);
    U.glitch = 1; U.tear = .16; U.noise = .5; U.shake = 1; U.flash = .5; U.ab = .006;
    const end = performance.now() + 1350;
    while (performance.now() < end) { U.shake = .6 + Math.random() * .6; U.tear = .05 + Math.random() * .3; if (Math.random() < .2) U.flash = .4; await wait(60); }
    SFX.hum(false); SFX.off(); CRT.setScene(garbage);
    await CRT.powerOff();
    CRT.setScene(black); U.glitch = 0; U.tear = 0; U.noise = .055; U.ab = .0012;
    await wait(700);
  }

  async function reject() {
    stage = 'reject';
    msg = 'password not correct';
    SFX.thud(); U.flash = .9; U.shake = 1.4; U.curv = .3;
    tween(U, { curv: .16 }, 400);
    await wait(650);
    SFX.wrong(4); SFX.alarm(2.4);
    CRT.setScene(mixed, 360); alarmMix = .55;
    U.glitch = .45; U.tear = .05; U.noise = .14; U.ab = .004;
    const end = performance.now() + 2300;
    let k = 0;
    while (performance.now() < end) {
      if (k++ % 5 === 0) SFX.stat(.18 + Math.random() * .25, .45);
      U.glitch = .3 + Math.random() * .7; U.tear = Math.random() * .22; U.shake = Math.random() * .8;
      if (Math.random() < .25) U.flash = .35;
      alarmMix = .45 + Math.random() * .45;
      await wait(70 + Math.random() * 90);
    }
    SFX.stat(.6, .8); U.glitch = 1; U.tear = .3;
    await wait(500);
    SFX.hum(false); SFX.off();
    await CRT.powerOff();
    CRT.setScene(black, 270); U.glitch = 0; U.tear = 0; U.noise = .055; U.ab = .0012;
    try { speechSynthesis.cancel(); } catch {}
    await wait(2000);
  }

  function finish() { stage = 'done'; CRT.stop(); done && done(typed); }

  return {
    run(cb) { done = cb; },
    async start(calm) { CRT.setCalm(!!calm); gate.hidden = true; document.body.classList.remove('is-gate'); await boot(); },
    reset() { typed = ''; msg = ''; shownTitle = 0; shownHint = 0; stage = 'off'; input.value = ''; U.pwx = 0; U.pwy = 0; }
  };
})();
