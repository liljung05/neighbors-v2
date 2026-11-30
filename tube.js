/* 가설 장면 무대 — 저해상도 장면 캔버스를 WebGL 브라운관 셰이더(굴곡·주사선·마스크·색수차·블룸·노이즈·눈꺼풀)로 보여 준다.
   장면은 스크롤 진행도(p)로, 잔떨림·깜빡임은 시간(t)으로 움직인다. 소리는 Web Audio로 합성한다(소리 버튼을 따른다).
   글은 모두 .tube-script 안의 원문에서 읽는다(편집모드로 고친 글이 그대로 나온다). 수치는 그리지 않는다. */
(() => {
  'use strict';
  const tracks = [...document.querySelectorAll('.tube-track')];
  if (!tracks.length) return;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, u) => a + (b - a) * u;
  const inv = (a, b, v) => clamp((v - a) / (b - a));
  const eo = u => 1 - (1 - u) ** 3, ei = u => u * u * u, eio = u => u < .5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;
  const bell = (a, b, v) => { const u = inv(a, b, v); return Math.sin(u * Math.PI); };
  const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const SANS = '"Noto Sans KR","Apple SD Gothic Neo",sans-serif', SERIF = '"Noto Serif KR","Apple SD Gothic Neo",serif';
  const RED = '#ff2e22', INK = '#ece9e1';

  /* ── 캔버스 ── */
  const crt = document.createElement('canvas'); crt.className = 'tube-crt'; crt.setAttribute('aria-hidden', 'true');
  const scn = document.createElement('canvas'), g = scn.getContext('2d');
  const mk = () => { const c = document.createElement('canvas'); return [c, c.getContext('2d')]; };
  const [b1, b1g] = mk(), [b2, b2g] = mk(), [b3, b3g] = mk();
  let W = 400, H = 300, U = 3, KPX = 2, OW = 800, OH = 600, PX = 1;

  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `precision mediump float;
uniform sampler2D T0,T1,T2;uniform vec2 R,S,shk;uniform vec3 tint;
uniform float tm,cur,scl,msk,abr,nse,blm,br,vg,rl,jt,lid,glw,sat,side,dg,px;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){
 vec2 uv=vec2(gl_FragCoord.x/R.x,1.-gl_FragCoord.y/R.y)+shk;
 vec2 c=uv*2.-1.;
 vec2 su=c*(1.+cur*dot(c,c))*.5+.5;
 su.x+=(sin(su.y*19.+tm*2.1)*.005+sin(su.y*5.-tm*.9)*.004)*dg;
 su.x+=(h(vec2(floor(su.y*S.y*.25),floor(tm*18.)))-.5)*jt*4./S.x;
 float a=abr/S.x;
 vec3 col=vec3(texture2D(T0,su+vec2(a,0.)).r,texture2D(T0,su).g,texture2D(T0,su-vec2(a,0.)).b);
 vec3 bl=texture2D(T1,su).rgb*.6+texture2D(T2,su).rgb*.9;
 float f=fract(su.y*S.y);
 col*=mix(1.,.3+.95*(.5+.5*cos(6.2832*(f-.5))),scl);
 float m=mod(floor(gl_FragCoord.x/px),3.);
 col*=vec3(m<.5?1.:1.-msk,(m>.5&&m<1.5)?1.:1.-msk,m>1.5?1.:1.-msk)*(1.+msk*.5);
 float lm=dot(col,vec3(.3,.59,.11));
 col+=bl*blm*mix(.3,1.,clamp(lm*1.5,0.,1.));
 float L=dot(col,vec3(.3,.59,.11));col=mix(vec3(L),col,sat)*tint;
 float rb=fract(uv.y*.6-tm*.09);col*=1.-rl*.12*smoothstep(0.,.2,rb)*(1.-smoothstep(.2,.4,rb));
 col*=1.-.02*sin(tm*360.);
 col*=1.-vg*pow(length(c)*.74,2.4);
 float tend=.5+.5*sin(c.y*7.+tm*.6+2.*sin(c.y*2.3-tm*.37));
 float sx=abs(c.x)+.06*sin(tm*.7+c.y*1.7);
 col*=1.-side*smoothstep(.42-.22*tend,1.08,sx);
 col+=(h(gl_FragCoord.xy+fract(tm)*733.)-.5)*nse;
 vec2 e=smoothstep(vec2(0.),1.5/S,su)*(1.-smoothstep(1.-1.5/S,vec2(1.),su));col*=e.x*e.y;
 float eh=2./R.y,ins=1.-smoothstep(lid-eh,lid+eh,abs(c.y));
 vec3 o=col*br*ins;
 if(glw>0.){float dy=max(0.,abs(c.y)-lid);o+=vec3(.85,.93,1.)*exp(-dy*R.y*.05)*glw*(1.-smoothstep(.0,1.,abs(c.x)*1.05));}
 gl_FragColor=vec4(clamp(o,0.,1.),1.);
}`;
  const UN = ['T0', 'T1', 'T2', 'R', 'S', 'shk', 'tint', 'tm', 'cur', 'scl', 'msk', 'abr', 'nse', 'blm', 'br', 'vg', 'rl', 'jt', 'lid', 'glw', 'sat', 'side', 'dg', 'px'];
  let gl = null, UL = {}, TX = [], fb = null;
  try {
    gl = crt.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false });
    if (!gl) throw 0;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    const bf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    UN.forEach(n => UL[n] = gl.getUniformLocation(pr, n));
    for (let i = 0; i < 3; i++) {
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t);
      const fl = i === 0 ? gl.NEAREST : gl.LINEAR;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, fl); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, fl);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      TX.push(t);
    }
    gl.uniform1i(UL.T0, 0); gl.uniform1i(UL.T1, 1); gl.uniform1i(UL.T2, 2);
    crt.addEventListener('webglcontextlost', e => { e.preventDefault(); toFallback(); });
  } catch (e) { gl = null; }
  function toFallback() {
    gl = null; const n = document.createElement('canvas'); n.className = 'tube-crt is-2d'; n.setAttribute('aria-hidden', 'true');
    crt.replaceWith(n); crtEl = n; fb = n.getContext('2d', { alpha: false }); resize();
  }
  let crtEl = crt;
  if (!gl) { crtEl = document.createElement('canvas'); crtEl.className = 'tube-crt is-2d'; crtEl.setAttribute('aria-hidden', 'true'); fb = crtEl.getContext('2d', { alpha: false }); }

  function resize() {
    const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);
    let s = Math.min(devicePixelRatio || 1, 2); if (w * h * s * s > 4e6) s = Math.sqrt(4e6 / (w * h));
    const ow = Math.round(w * s), oh = Math.round(h * s);
    KPX = Math.max(2, Math.round(Math.min(ow, oh) / 420));
    W = Math.max(160, Math.floor(ow / KPX)); H = Math.max(120, Math.floor(oh / KPX));
    OW = W * KPX; OH = H * KPX; PX = Math.max(1, OW / w);
    if (fb) { crtEl.width = W * 2; crtEl.height = H * 2; } else { crtEl.width = OW; crtEl.height = OH; gl.viewport(0, 0, OW, OH); }
    scn.width = W; scn.height = H; U = Math.min(W, H) / 100;
    b1.width = W >> 1; b1.height = H >> 1; b2.width = W >> 2; b2.height = H >> 2; b3.width = W >> 3; b3.height = H >> 3;
  }

  const FX0 = { cur: .05, scl: .55, msk: .28, abr: .6, nse: .04, blm: .7, br: 1, vg: .5, rl: .4, jt: 0, lid: 1.2, glw: 0, sat: 1, side: 0, dg: 0, shx: 0, shy: 0, tint: [1, 1, 1] };
  function present(f, t) {
    b1g.drawImage(scn, 0, 0, b1.width, b1.height); b2g.drawImage(b1, 0, 0, b2.width, b2.height); b3g.drawImage(b2, 0, 0, b3.width, b3.height);
    if (!gl) {
      fb.imageSmoothingEnabled = false; fb.globalAlpha = 1; fb.fillStyle = '#000'; fb.fillRect(0, 0, crtEl.width, crtEl.height);
      const lh = clamp(f.lid) * crtEl.height; fb.save(); fb.beginPath(); fb.rect(0, (crtEl.height - lh) / 2, crtEl.width, lh); fb.clip();
      fb.globalAlpha = clamp(f.br); fb.drawImage(scn, 0, 0, crtEl.width, crtEl.height);
      fb.globalCompositeOperation = 'lighter'; fb.globalAlpha = clamp(f.blm * .35 * f.br); fb.imageSmoothingEnabled = true; fb.drawImage(b3, 0, 0, crtEl.width, crtEl.height);
      fb.restore(); fb.globalCompositeOperation = 'source-over'; fb.globalAlpha = 1; return;
    }
    const up = (i, src) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, TX[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); };
    up(0, scn); up(1, b2); up(2, b3);
    gl.uniform2f(UL.R, OW, OH); gl.uniform2f(UL.S, W, H); gl.uniform2f(UL.shk, f.shx, f.shy); gl.uniform3f(UL.tint, ...f.tint);
    gl.uniform1f(UL.tm, t); gl.uniform1f(UL.px, PX);
    for (const k of ['cur', 'scl', 'msk', 'abr', 'nse', 'blm', 'br', 'vg', 'rl', 'jt', 'lid', 'glw', 'sat', 'side', 'dg']) gl.uniform1f(UL[k], f[k]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* ── 소리: 합성 ── */
  const AU = { c: null };
  const soundOn = () => !window.neighborsSound || window.neighborsSound.on !== false;
  function audio() {
    if (AU.c) return AU.c;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    try {
      const c = new AC(); AU.c = c;
      const comp = c.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .25;
      const master = c.createGain(); master.gain.value = .8; comp.connect(master); master.connect(c.destination);
      const bus = c.createGain(); bus.connect(comp);
      const rev = c.createConvolver(); const len = c.sampleRate * 3.2, ib = c.createBuffer(2, len, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = ib.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6; }
      rev.buffer = ib; const rg = c.createGain(); rg.gain.value = .45; rev.connect(rg); rg.connect(bus);
      const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      const crush = new Float32Array(256); for (let i = 0; i < 256; i++) crush[i] = Math.round((i / 127.5 - 1) * 6) / 6;
      Object.assign(AU, { bus, rev, nb, crush, master });
      /* 지속음: 두 톱니파 + 저역통과 */
      const dl = c.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 300; dl.Q.value = 3;
      const dg = c.createGain(); dg.gain.value = 0; dl.connect(dg); dg.connect(bus); const ds = c.createGain(); ds.gain.value = .3; dg.connect(ds); ds.connect(rev);
      const o1 = c.createOscillator(), o2 = c.createOscillator(), o3 = c.createOscillator(); o1.type = o2.type = 'sawtooth'; o3.type = 'sine';
      o1.frequency.value = 55; o2.frequency.value = 55; o2.detune.value = 12; o3.frequency.value = 3800;
      const g3 = c.createGain(); g3.gain.value = 0; o3.connect(g3); g3.connect(bus);
      o1.connect(dl); o2.connect(dl); o1.start(); o2.start(); o3.start();
      AU.drone = { dl, dg, o1, o2, g3 };
      if (c.state === 'suspended') c.resume().catch(() => {});
    } catch (e) { AU.c = null; }
    return AU.c;
  }
  ['pointerdown', 'keydown', 'touchend'].forEach(ev => addEventListener(ev, () => { const c = audio(); if (c && c.state === 'suspended') c.resume().catch(() => {}); }, { passive: true }));
  const ok = () => AU.c && AU.c.state === 'running' && soundOn() && !document.hidden;
  function out(rv = 0, cr = false) {
    const c = AU.c, gn = c.createGain(); let n = gn;
    if (cr) { const w = c.createWaveShaper(); w.curve = AU.crush; gn.connect(w); n = w; }
    n.connect(AU.bus); if (rv) { const s = c.createGain(); s.gain.value = rv; n.connect(s); s.connect(AU.rev); }
    return gn;
  }
  function env(p, at, v, a, d) { p.setValueAtTime(.0001, at); p.exponentialRampToValueAtTime(Math.max(v, .0002), at + a); p.exponentialRampToValueAtTime(.0001, at + d); }
  function tone(type, f, d, v, o = {}) {
    if (!ok()) return; const c = AU.c, at = c.currentTime + (o.at || 0), s = c.createOscillator(); s.type = type;
    s.frequency.setValueAtTime(f, at); if (o.f1) s.frequency.exponentialRampToValueAtTime(o.f1, at + (o.ft || d)); if (o.det) s.detune.value = o.det;
    const gg = c.createGain(); env(gg.gain, at, v, o.a || .005, d); s.connect(gg); let n = gg;
    if (o.lp) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(o.lp, at); if (o.lp1) fl.frequency.exponentialRampToValueAtTime(o.lp1, at + d); gg.connect(fl); n = fl; }
    n.connect(out(o.rv, o.cr)); s.start(at); s.stop(at + d + .05);
  }
  function noise(d, v, o = {}) {
    if (!ok()) return; const c = AU.c, at = c.currentTime + (o.at || 0), s = c.createBufferSource(); s.buffer = AU.nb; s.playbackRate.value = o.rate || 1;
    const gg = c.createGain(); env(gg.gain, at, v, o.a || .002, d); s.connect(gg); let n = gg;
    if (o.bp || o.hp || o.lp) { const fl = c.createBiquadFilter(); fl.type = o.bp ? 'bandpass' : o.hp ? 'highpass' : 'lowpass'; fl.frequency.setValueAtTime(o.bp || o.hp || o.lp, at); if (o.f1) fl.frequency.exponentialRampToValueAtTime(o.f1, at + d); fl.Q.value = o.q || 1; gg.connect(fl); n = fl; }
    n.connect(out(o.rv, o.cr)); s.start(at, Math.random()); s.stop(at + d + .05);
  }
  const SFX = {
    thump(v = 1) { tone('sine', 110, .7, .9 * v, { f1: 32, ft: .5 }); noise(.08, .25 * v, { lp: 900 }); },
    glitch() { for (let i = 0; i < 6; i++) { const at = i * .035 + Math.random() * .02; noise(.03, .25, { at, bp: 300 + Math.random() * 3000, q: 4, cr: true }); if (i % 2) tone('square', 200 + Math.random() * 900, .03, .08, { at, cr: true }); } },
    sting() { [220, 233.1, 329.6, 440].forEach((f, i) => tone('sawtooth', f, 2.6, .07, { det: i * 7, lp: 2600, lp1: 300, rv: .7, a: .01 })); },
    beat(v = 1) { tone('sine', 70, .28, .9 * v, { f1: 40 }); tone('sine', 64, .26, .6 * v, { f1: 38, at: .2 }); },
    tick() { tone('square', 1700 + Math.random() * 200, .025, .05, { lp: 4000 }); },
    off() { tone('sine', 9000, .9, .06, { f1: 60, ft: .8 }); noise(.12, .5, { lp: 500 }); tone('sine', 55, .4, .5, { f1: 30 }); },
    on() { noise(.25, .3, { hp: 1200, f1: 200 }); tone('sine', 120, .25, .3, { f1: 60 }); tone('sine', 15000, .6, .03); },
    rip() { noise(.55, .55, { bp: 350, f1: 3800, q: 2, cr: true }); tone('sawtooth', 90, .5, .2, { f1: 40, lp: 800 }); },
    crack() { noise(.04, .8, { hp: 2500 }); for (let i = 0; i < 9; i++) noise(.02, .3, { at: .02 + i * .025 + Math.random() * .03, hp: 3000 + Math.random() * 4000 }); tone('sine', 3000, .15, .1, { f1: 900, rv: .4 }); },
    siren() { if (!ok()) return; const c = AU.c, at = c.currentTime, s = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(); s.type = 'triangle'; s.frequency.value = 760; l.frequency.value = 1.6; lg.gain.value = 180; l.connect(lg); lg.connect(s.frequency); const gg = c.createGain(); env(gg.gain, at, .12, .1, 2.6); s.connect(gg); gg.connect(out(.5)); s.start(at); l.start(at); s.stop(at + 2.7); l.stop(at + 2.7); },
    dawn() { [261.6, 329.6, 392, 523.3].forEach((f, i) => tone('sine', f, 3.6, .06, { at: i * .12, a: .6, rv: .8 })); },
    blip() { noise(.06, .2, { hp: 2000, cr: true }); tone('square', 60, .05, .1); }
  };
  const droneT = { v: 0, f: 55, lp: 300, hi: 0 };
  function droneSet(v, f = 55, lp = 300, hi = 0) { Object.assign(droneT, { v, f, lp, hi }); }
  function droneApply() {
    if (!AU.drone) return; const c = AU.c, d = AU.drone, now = c.currentTime, on = ok() ? 1 : 0;
    d.dg.gain.setTargetAtTime(droneT.v * on * .16, now, .25); d.o1.frequency.setTargetAtTime(droneT.f, now, .3); d.o2.frequency.setTargetAtTime(droneT.f, now, .3);
    d.dl.frequency.setTargetAtTime(droneT.lp, now, .2); d.g3.gain.setTargetAtTime(droneT.hi * on * .02, now, .3);
  }

  /* ── 그리기 도구 ── */
  const font = (sz, w = 700, fam = SANS) => { g.font = `${w} ${Math.max(4, sz).toFixed(1)}px ${fam}`; };
  function fit(text, maxW, sz, w, fam) { font(sz, w, fam); const m = g.measureText(text).width; return m > maxW ? sz * maxW / m : sz; }
  function wrap(text, maxW) {
    const out = []; text.split('\n').forEach(par => {
      let line = ''; par.split(' ').forEach(word => {
        const tryL = line ? line + ' ' + word : word;
        if (g.measureText(tryL).width <= maxW || !line) line = tryL; else { out.push(line); line = word; }
        while (g.measureText(line).width > maxW && line.length > 1) { let k = line.length - 1; while (k > 1 && g.measureText(line.slice(0, k)).width > maxW) k--; out.push(line.slice(0, k)); line = line.slice(k); }
      }); out.push(line);
    }); return out;
  }
  function text(s, x, y, color = INK, alpha = 1, align = 'center') { g.globalAlpha = clamp(alpha); g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y); g.globalAlpha = 1; }
  /* <b>로 감싼 부분은 붉게 */
  function rich(el) { const segs = []; el.childNodes.forEach(n => { if (n.nodeType === 3) segs.push([n.textContent, 0]); else if (n.nodeName === 'BR') segs.push(['\n', 0]); else segs.push([n.textContent, n.nodeName === 'B' ? 1 : 0]); }); return segs; }
  function richText(segs, cx, cy, maxW, sz, w, fam, lh = 1.55, alpha = 1, chars = Infinity, base = INK, hot = RED) {
    font(sz, w, fam);
    const flat = []; segs.forEach(([s, r]) => [...s].forEach(ch => flat.push([ch, r])));
    const str = flat.map(a => a[0]).join(''); const lines = wrap(str.replace(/\s*\n\s*/g, '\n'), maxW);
    const tot = lines.length * sz * lh; let y = cy - tot / 2 + sz * lh / 2, idx = 0, shown = 0;
    let fi = 0; const map = [];
    lines.forEach(L => { const row = []; for (const ch of L) { while (fi < flat.length && flat[fi][0] !== ch) fi++; row.push(flat[fi] ? flat[fi][1] : 0); fi++; } map.push(row); });
    g.textBaseline = 'middle'; g.textAlign = 'left';
    lines.forEach((L, li) => {
      let x = cx - g.measureText(L).width / 2;
      [...L].forEach((ch, ci) => { if (shown++ < chars) { g.globalAlpha = clamp(alpha); g.fillStyle = map[li][ci] ? hot : base; g.fillText(ch, x, y); } x += g.measureText(ch).width; idx++; });
      y += sz * lh;
    });
    g.globalAlpha = 1; return { lines: lines.length, h: tot, n: flat.length };
  }
  function clear(c = '#000') { g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = c; g.fillRect(0, 0, W, H); }
  function tear(k, t) { /* 가로 띠를 밀어 화면을 찢는다 */
    if (k <= 0) return; const n = 3 + Math.floor(k * 6);
    for (let i = 0; i < n; i++) { const r = hash(i * 13.1 + Math.floor(t * 24)), y = Math.floor(r * H), hh = Math.max(1, Math.floor(hash(i * 7.7 + Math.floor(t * 24)) * H * .08 * k)), dx = Math.round((hash(i + Math.floor(t * 30)) - .5) * W * .18 * k); g.drawImage(scn, 0, y, W, hh, dx, y, W, hh); }
  }
  const script = el => [...el.querySelectorAll('.tube-script > [data-k]')];
  const pick = (el, k) => script(el).filter(n => n.dataset.k === k);
  const one = (el, k) => pick(el, k)[0];
  const txt = n => n ? n.textContent.trim() : '';
  const lines = n => n ? n.innerHTML.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim() : '';
  const narrow = () => W < H * .9;

  /* 지난 진행도에서 지금 진행도로 넘어갈 때 한 번만 */
  const spikes = []; let T = 0;
  const spike = (k = 1) => spikes.push([T, k]);
  const spikeV = () => { let s = 0; spikes.forEach(([t0, k]) => { const d = T - t0; if (d >= 0 && d < .6) s = Math.max(s, k * Math.exp(-d * 9)); }); return s; };

  /* ── 장면들 ── */
  const POOL = '정신병자미친놈또라이싸이코환자병신';
  const SC = {};

  /* 가설 1 · ‘정병’이 ‘정신병자’가 되는 순간 */
  SC.jb = {
    stops: [.13, .28, .48, .64, .95],
    cues: [[.3, () => { SFX.glitch(); spike(.8); }], [.35, () => { SFX.glitch(); spike(.9); }], [.39, () => { SFX.glitch(); spike(1); }], [.42, () => { SFX.thump(); SFX.sting(); spike(1.6); }], [.74, () => { SFX.blip(); spike(1.2); }]],
    draw(el, p, t, f) {
      clear('#050505');
      const typed = txt(one(el, 'type')), word = txt(one(el, 'word')), name = txt(one(el, 'name'));
      const cx = W / 2, cy = H / 2;
      droneSet(p > .42 && p < .74 ? .5 + .5 * inv(.52, .74, p) : .15, p > .42 ? 41 : 55, p > .52 ? lerp(300, 1500, inv(.52, .74, p)) : 260);
      if (p < .3) {
        /* 1) 커서 깜빡이며 그 말을 친다 → ‘정병’만 남아 커진다 */
        const n = Math.floor(inv(.02, .12, p) * [...typed].length), sz = narrow() ? 9 * U : 6 * U;
        const grow = eio(inv(.15, .29, p)), big = fit(word, W * .8, narrow() ? 38 * U : 34 * U, 900);
        if (grow <= 0) {
          font(sz, 500, SANS); const s = [...typed].slice(0, n).join(''), w = g.measureText(s).width;
          text('> ' + s, cx - w / 2 - g.measureText('> ').width / 2, cy, INK, 1, 'left');
          if ((t * 2 % 1) < .55) { g.fillStyle = INK; g.fillRect(cx + w / 2 + U, cy - sz * .55, sz * .5, sz * 1.1); }
        } else {
          const at = word && typed.indexOf(word) >= 0;
          font(lerp(sz, big, grow), 900, SANS);
          text(word, cx, cy, INK, 1);
          if (at) { font(sz, 500); const rest = typed.replace(word, '').trim(); text(rest, cx, cy + lerp(sz * 1.6, H, grow), INK, 1 - grow * 2); }
        }
        f.blm = .7 + grow * .6;
        return;
      }
      if (p < .42) {
        /* 2) 글자가 뒤섞인다 */
        const u = inv(.3, .42, p), len = Math.min(4, 2 + Math.floor(u * 3)), fr = Math.floor(t * 22);
        let s = ''; for (let i = 0; i < len; i++) s += (hash(fr * 3.1 + i * 9.7) < u * .6 && name[i]) ? name[i] : POOL[Math.floor(hash(fr + i * 17) * POOL.length)];
        const sz = fit(s, W * .82, narrow() ? 38 * U : 34 * U, 900);
        font(sz, 900); text(s, cx + (hash(fr) - .5) * U * 4 * u, cy, hash(fr * 1.3) < .3 * u ? RED : INK);
        tear(.4 + u * .8, t);
        f.jt = 1 + u * 2; f.abr = 1 + u * 3; f.nse = .06 + u * .1; f.blm = 1.1; f.rl = 1;
        return;
      }
      /* 3) ‘정신병자’ — 붉게 고정 */
      const sz0 = fit(name, W * .86, narrow() ? 30 * U : 30 * U, 900);
      if (p < .74) {
        const fl = inv(.52, .7, p);
        if (fl > 0) { /* 4) 화면을 채우는 그 이름 */
          const rs = narrow() ? 6 * U : 4.2 * U, rows = Math.ceil(H / (rs * 1.35)) + 1; font(rs, 700); const unit = name + '  ', uw = g.measureText(unit).width;
          for (let r = 0; r < rows; r++) {
            const order = hash(r * 3.3); if (order > fl * 1.15) continue;
            const y = r * rs * 1.35 + rs * .6, sp = (hash(r * 9.1) - .5) * 60 * (1 + fl), off = ((t * sp + hash(r) * 999) % uw + uw) % uw;
            g.globalAlpha = .18 + .5 * hash(r * 5.5) * fl; g.fillStyle = hash(r * 2.2) < .22 ? RED : '#9b9890'; g.textAlign = 'left'; g.textBaseline = 'middle';
            for (let x = -off; x < W; x += uw) g.fillText(unit, x, y);
          }
          g.globalAlpha = 1;
          g.fillStyle = 'rgba(5,5,5,.86)'; g.fillRect(0, cy - sz0 * .75, W, sz0 * 1.5);
        }
        const pulse = 1 + .015 * Math.sin(t * 7.5) * (RM ? 0 : 1);
        font(sz0 * (1 + inv(.42, .74, p) * .08) * pulse, 900); text(name, cx, cy, RED);
        f.blm = 1.3 + fl * .6; f.vg = .5 + fl * .5; f.cur = .05 + fl * .05; f.abr = .8 + fl * 1.5; f.rl = .8;
        if (p < .46) f.br = 1 + (1 - inv(.42, .46, p)) * .6;
        return;
      }
      /* 5) 세 사람이 따로 쓴 같은 대답 — 세 겹이 하나로 겹친다 */
      const q = one(el, 'quote'), cap = txt(one(el, 'cap'));
      const u = inv(.78, .9, p), conv = 1 - eo(inv(.8, .93, p)), maxW = narrow() ? W * .86 : W * .62, sz = narrow() ? 6.4 * U : 4.6 * U;
      const segs = rich(q), n = segs.reduce((a, s) => a + [...s[0]].length, 0), chars = Math.floor(u * n);
      [[-1, -.6], [1, .3], [0, 1]].forEach(([dx, dy], i) => {
        g.save(); g.translate(dx * conv * W * .05, dy * conv * H * .07);
        richText(segs, cx, cy - H * .04, maxW, sz, 600, SERIF, 1.6, i === 2 ? 1 : .45 * conv + (1 - conv) * .0, chars);
        g.restore();
      });
      font(narrow() ? 3.8 * U : 2.6 * U, 600); wrap(cap, maxW).forEach((L, i) => text(L, cx, cy + H * .24 + i * U * 4.4, '#a9a69e', inv(.9, .95, p)));
      f.blm = .8; f.br = 1 - inv(.965, 1, p);
    }
  };

  /* 가설 2 · ADHD — 서른 날, 잊힌 캐리어 */
  SC.cal = {
    stops: [.05, .08, .45, .93],
    last: 0,
    cues: [[.86, () => { SFX.thump(1.1); SFX.glitch(); spike(1.5); }]],
    draw(el, p, t, f) {
      clear('#0a0b0d');
      const d = Math.max(1, Math.min(30, Math.ceil(inv(.04, .86, p) * 30))), end = p >= .86;
      if (d !== this.last) { if (d > this.last && d < 30) SFX.tick(); this.last = d; }
      const L = pick(el, 'line').map(n => [+n.dataset.day, lines(n)]).filter(a => d >= a[0]).pop();
      const label = txt(one(el, 'unit')) || '일째';
      const nar = narrow(), cx = W / 2;
      droneSet(.12, 82, 200 + d * 15);
      /* 날짜 */
      const dsz = nar ? 26 * U : 20 * U; font(dsz, 900); const ds = String(d), dw = g.measureText(ds).width;
      font(dsz * .28, 700); const lw = g.measureText(label).width;
      const top = nar ? H * .2 : H * .2;
      font(dsz, 900); text(ds, cx - (dw + lw) / 2 + dw / 2, top, end ? RED : INK);
      font(dsz * .28, 700); text(label, cx + (dw + lw) / 2 - lw / 2, top + dsz * .26, '#bdbab2');
      /* 달력 */
      const cols = nar ? 6 : 10, rows = 30 / cols, gw = nar ? W * .78 : Math.min(W * .6, H * 1.3), cs = gw / cols, gap = cs * .14;
      const gx = cx - gw / 2, gy = nar ? H * .4 : H * .38;
      for (let i = 0; i < 30; i++) {
        const x = gx + (i % cols) * cs, y = gy + Math.floor(i / cols) * cs;
        if (i === 29 && end) { g.fillStyle = (t * 4 % 1) < .5 || RM ? RED : '#5a1410'; g.fillRect(x + gap / 2, y + gap / 2, cs - gap, cs - gap); }
        else if (i < d) { g.fillStyle = i === d - 1 ? '#fff' : '#77756f'; g.fillRect(x + gap / 2, y + gap / 2, cs - gap, cs - gap); }
        else { g.strokeStyle = '#2f2f2c'; g.lineWidth = Math.max(1, U * .3); g.strokeRect(x + gap / 2, y + gap / 2, cs - gap, cs - gap); }
      }
      /* 캐리어 — 날이 갈수록 왼쪽 끝으로 밀려 희미해지다, 30일째 되돌아온다 */
      const away = end ? 1 - eo(inv(.86, .9, p)) : eio(inv(.06, .8, p));
      const sx = nar ? lerp(cx, -cs * 2, away) : lerp(gx - cs * 1.4, -cs * 2, away), sy = nar ? gy - cs * 1.1 : gy + rows * cs / 2, ss = cs * lerp(nar ? .9 : 1.3, .6, away) * (end ? 1 + .5 * bell(.86, .95, p) : 1);
      g.globalAlpha = end ? 1 : 1 - away * .85;
      g.fillStyle = end ? RED : '#c9c6bd'; g.fillRect(sx - ss * .4, sy - ss * .5, ss * .8, ss); g.fillStyle = '#0a0b0d'; g.fillRect(sx - ss * .28, sy - ss * .38, ss * .56, ss * .03 + 1); g.fillRect(sx - ss * .28, sy + ss * .3, ss * .56, ss * .03 + 1);
      g.fillStyle = end ? RED : '#c9c6bd'; g.fillRect(sx - ss * .15, sy - ss * .66, ss * .3, ss * .07 + 1); g.fillRect(sx - ss * .15, sy - ss * .66, ss * .05 + 1, ss * .17); g.fillRect(sx + ss * .1, sy - ss * .66, ss * .05 + 1, ss * .17);
      g.globalAlpha = 1;
      /* 문장 */
      if (L) { const sz = nar ? 5.4 * U : 3.6 * U; font(sz, 600, SERIF); wrap(L[1], nar ? W * .86 : W * .6).forEach((s, i) => text(s, cx, gy + rows * cs + H * .1 + i * sz * 1.5, end ? '#ffd9d4' : INK)); }
      if (end) { f.tint = [1, .92 - .12 * bell(.86, .92, p), .9 - .12 * bell(.86, .92, p)]; f.blm = 1.1; }
      f.br = 1 - inv(.97, 1, p);
    }
  };

  /* 가설 3 · 우울 — 꺼지는 화면, 만나는 동안의 빛, 헤어진 뒤의 어둠, 가운데서 멀어질수록 흩어지는 글 */
  SC.dep = {
    stops: [.01, .3, .555, ...[0, 1, 2, 3, 4].map(i => .6 + .37 * (i + .5) / 5)],
    cues: [[.02, () => SFX.off()], [.13, () => window.neighborsSound?.play?.('murmur', { vol: .18 })], [.44, () => { SFX.off(); }]],
    lay: null,
    layout(el) { /* 한 문장씩 가운데 모이는 자리(한 번 계산) */
      const key = W + 'x' + H + script(el).map(n => n.textContent).join('|');
      if (this.lay && this.lay.key === key) return this.lay;
      const nar = narrow(), maxW = nar ? W * .84 : W * .6, sz = nar ? 5.8 * U : 4.2 * U, cs = nar ? 3.4 * U : 2.4 * U;
      let seed = 1; const R = () => hash(seed++);
      const groups = pick(el, 's').map(n => {
        const chars = []; let y = 0;
        font(sz, 600, SERIF);
        wrap(lines(n), maxW).forEach(L => {
          font(sz, 600, SERIF); let x = W / 2 - g.measureText(L).width / 2;
          [...L].forEach(ch => { const w = g.measureText(ch).width; chars.push({ ch, x: x + w / 2, y, sz, c: INK, r1: R(), r2: R(), r3: R(), r4: R(), r5: R() }); x += w; });
          y += sz * 1.65;
        });
        const cite = n.dataset.cite; if (cite) { y += cs * .4; font(cs, 600); const w0 = g.measureText(cite).width; let x = W / 2 - w0 / 2; [...cite].forEach(ch => { const w = g.measureText(ch).width; chars.push({ ch, x: x + w / 2, y, sz: cs, w: 600, fam: SANS, c: '#9a978f', r1: R(), r2: R(), r3: R(), r4: R(), r5: R() }); x += w; }); y += cs; }
        const mid = (y - sz * 1.65 + sz) / 2; chars.forEach(c => { c.y -= mid; });
        return chars;
      });
      return (this.lay = { key, groups });
    },
    snapI: -1,
    draw(el, p, t, f) {
      const cx = W / 2, cy = H / 2, nar = narrow();
      if (p < .07) { /* 종이 화면이 꺼진다 */
        clear('#efece4');
        const hd = document.getElementById('hy3-title'); if (hd) { const sz = nar ? 6.6 * U : 5 * U; font(sz, 700, SERIF); wrap(lines(hd), nar ? W * .84 : W * .7).forEach((s, i, a) => text(s, cx, cy + (i - (a.length - 1) / 2) * sz * 1.45, '#1a1916')); }
        const u = inv(.02, .07, p); f.lid = u <= 0 ? 1.2 : Math.max(.004, lerp(1, .002, eo(inv(0, .6, u)))); f.glw = u > 0 ? bell(0, 1, u) * 1.2 : 0; f.br = u > .85 ? lerp(1, 0, inv(.85, 1, u)) : 1;
        f.cur = .05; droneSet(0); return;
      }
      if (p < .12) { clear('#000'); f.br = 0; droneSet(.05, 41, 120); return; }
      const A = one(el, 'a'), B = one(el, 'b');
      if (p < .5) { /* 만나는 동안 — 따뜻한 빛 */
        const lit = inv(.12, .2, p), shrink = eio(inv(.4, .48, p));
        clear('#000');
        const R0 = Math.hypot(W, H) * .75 * (1 - shrink) + U;
        const gr = g.createRadialGradient(cx, cy, 0, cx, cy, R0); gr.addColorStop(0, '#cdb48a'); gr.addColorStop(.5, '#a88d63'); gr.addColorStop(1, 'rgba(40,28,14,0)');
        g.globalAlpha = lit; g.fillStyle = gr; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
        const sz = nar ? 5.6 * U : 4 * U; font(sz, 700, SERIF);
        const ls = wrap(lines(A), nar ? W * .84 : W * .62);
        ls.forEach((s, i) => text(s, cx + (shrink * (hash(i) - .5) * W * .1), cy + (i - (ls.length - 1) / 2) * sz * 1.6, '#1c140c', lit * (1 - shrink)));
        f.sat = 1; f.blm = .35; f.scl = .3; f.msk = .15; f.vg = .45; f.tint = [1.02, 1, .96]; f.dg = .1 * shrink;
        droneSet(.1 + .2 * shrink, 65, 600 - 300 * shrink);
        return;
      }
      const dark = inv(.5, .56, p);
      clear('#000');
      { /* 옅은 안개 — 양옆에서 번지는 어둠이 보이도록 */ const fg = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * .7); fg.addColorStop(0, '#26272b'); fg.addColorStop(1, '#141518'); g.globalAlpha = dark; g.fillStyle = fg; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
      f.sat = lerp(.6, .12, dark); f.side = .9 * dark; f.vg = .5 + .45 * dark; f.blm = .45; f.dg = .25 * dark * (RM ? 0 : 1); f.nse = .05; f.cur = .07; f.tint = [.92, .95, 1.04];
      f.lid = lerp(1.2, .82 + .06 * Math.sin(t * .9), dark); /* 무거운 눈꺼풀 */
      droneSet(.35, 36.7, 180 + 60 * Math.sin(t * .3));
      if (p < .6) { /* 헤어지는 순간부터 */
        const sz = nar ? 5.8 * U : 4.2 * U; font(sz, 600, SERIF); const ls = wrap(lines(B), nar ? W * .84 : W * .6), a = inv(.5, .53, p) * (1 - inv(.57, .6, p));
        ls.forEach((s, i) => text(s, cx, cy + (i - (ls.length - 1) / 2) * sz * 1.6, '#d8d5ce', a));
        return;
      }
      /* 흩어진 말들 — 스크롤 한 단계마다 한 문장이 자석처럼 '착' 모였다가, 다음 단계로 넘어가면 흩어진다 */
      const gs = this.layout(el).groups, n = gs.length; if (!n) return;
      const P = inv(.6, .97, p) * n, i = Math.min(n - 1, Math.floor(P)), u = P >= n ? 1 : P - i;
      if (p < .6) this.snapI = -1;
      if (u >= .2 && this.snapI < i) { this.snapI = i; SFX.beat(.6); spike(.45); }
      else if (u < .2 && this.snapI >= i) this.snapI = i - 1;
      const back = v => { const c1 = 2.2, c3 = c1 + 1; return 1 + c3 * (v - 1) ** 3 + c1 * (v - 1) ** 2; };
      g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const c of gs[i]) {
        const tin = inv(.02 + c.r4 * .07, .17 + c.r4 * .05, u), tout = inv(.8 + c.r5 * .08, .97 + c.r5 * .03, u);
        let k, ox, oy, rot, a;
        if (tout > 0) { const e = ei(tout); k = e; ox = (c.r5 - .5) * W * .7; oy = (c.r2 - .2) * H * .55; rot = (c.r3 - .5) * 3.2; a = 1 - e; }
        else { const e = back(tin); k = 1 - e; ox = (c.r1 - .5) * W * .8; oy = (c.r2 - .5) * H * .7; rot = (c.r3 - .5) * 3; a = clamp(tin * 2.2); }
        const wob = RM ? 0 : Math.sin(t * 1.3 + c.r1 * 9) * U * .25 * (1 - Math.abs(k));
        g.save(); g.translate(c.x + ox * k, cy + c.y + oy * k + wob); if (k) g.rotate(rot * k);
        font(c.sz * (1 + (c.r2 - .5) * .6 * Math.abs(k)), c.w || 600, c.fam || SERIF);
        g.globalAlpha = a; g.fillStyle = c.c; g.fillText(c.ch, 0, 0); g.restore();
      }
      g.globalAlpha = 1;
      f.br = 1 - inv(.975, 1, p);
    }
  };

  /* 가설 4 · 분조장 — 여덟 컷, 컷마다 다른 고장 */
  const cracks = (() => { const segs = []; let s = 3; const r = () => hash(s++); const grow = (x, y, a, len, dep) => { const n = 3 + Math.floor(r() * 3); let px = x, py = y; for (let i = 0; i < n; i++) { a += (r() - .5) * .7; const nx = px + Math.cos(a) * len / n, ny = py + Math.sin(a) * len / n; segs.push([px, py, nx, ny, dep]); px = nx; py = ny; if (dep < 2 && r() < .35) grow(px, py, a + (r() < .5 ? -1 : 1) * (.5 + r() * .6), len * .5, dep + 1); } }; for (let i = 0; i < 11; i++) grow(.58, .44, i / 11 * Math.PI * 2 + r() * .4, .55 + r() * .4, 0); return segs; })();
  SC.ied = {
    stops: Array.from({ length: 8 }, (_, i) => .02 + .96 * (i + .5) / 8),
    cur: -1, nextBeat: 0,
    cues: [],
    draw(el, p, t, f) {
      const cuts = pick(el, 'cut'); if (!cuts.length) return;
      const n = cuts.length, i = Math.min(n - 1, Math.floor(inv(.02, .98, p) * n)), u = clamp(inv(.02, .98, p) * n - i), cut = cuts[i], fx = cut.dataset.fx;
      if (i !== this.cur) {
        if (this.cur >= 0 || p > .02) { SFX.blip(); spike(1); }
        if (fx === 'shake') SFX.rip(); if (fx === 'siren') SFX.siren(); if (fx === 'crack') SFX.crack(); if (fx === 'dawn') SFX.dawn(); if (fx === 'white') SFX.thump(.6);
        this.cur = i; this.nextBeat = 0;
      }
      const nar = narrow(), cx = W / 2, cy = H * (nar ? .42 : .44);
      const big = txt(cut.querySelector('b')), cap = txt(cut.querySelector('span'));
      let bg = '#0b0c10', ink = INK, capC = '#d8d5ce', bigS = 1, jx = 0, jy = 0;
      droneSet(.12, 49, 260);
      if (fx === 'pulse') { const bt = (t * 1.25) % 1, b = Math.exp(-bt * 7) + .6 * Math.exp(-Math.max(0, bt - .18) * 8) * (bt > .18); bg = `rgb(${18 + 50 * b | 0},${6 + 4 * b | 0},${6 + 4 * b | 0})`; bigS = 1 + .04 * b * (RM ? .3 : 1); ink = '#ff6a5c'; f.vg = .7 + .3 * b; if (T > this.nextBeat) { SFX.beat(.8); this.nextBeat = T + .8; } droneSet(.2, 41, 300); }
      if (fx === 'white') { const w = eo(u); bg = `rgb(${lerp(16, 196, w) | 0},${lerp(16, 194, w) | 0},${lerp(18, 190, w) | 0})`; ink = '#fff'; capC = w > .45 ? '#151412' : '#d8d5ce'; f.blm = .7 + w * .7; f.br = 1 + w * .12; f.scl = .55 - w * .3; f.msk = .28 - w * .15; droneSet(.1, 49, 2000, w); }
      if (fx === 'shake') { const k = RM ? .25 : 1, e = Math.max(.35, 1 - u); jx = (hash(Math.floor(t * 40)) - .5) * U * 6 * k * e; jy = (hash(Math.floor(t * 40) + 5) - .5) * U * 4 * k * e; f.jt = 2.5 * k * e; f.abr = 1 + 3 * k * e; f.shx = (hash(Math.floor(t * 30)) - .5) * .012 * k * e; f.shy = (hash(Math.floor(t * 30) + 2) - .5) * .008 * k * e; bg = '#140707'; ink = '#fff'; droneSet(.3, 41, 900); }
      if (fx === 'siren') { const s = (t * 1.6) % 1, red = s < .5; bg = '#07070a'; f.tint = red ? [1.15, .85, .85] : [.85, .9, 1.2]; droneSet(.1, 55, 300); }
      if (fx === 'crack') { bg = '#0c0c0e'; }
      if (fx === 'calm' && i > 0) { bg = '#08090b'; ink = '#9c9a94'; f.sat = .3; f.br = .8; f.rl = .9; droneSet(.05, 41, 150); }
      if (fx === 'dawn') { bg = '#120f0c'; f.tint = [1.05, 1, .92]; droneSet(.04, 65, 400); }
      clear(bg);
      if (fx === 'siren') { const s = (t * 1.6) % 1, x = (s < .5 ? s * 2 : (s - .5) * 2) * W * 1.6 - W * .3; const gr = g.createRadialGradient(x, cy, 0, x, cy, W * .55); gr.addColorStop(0, s < .5 ? 'rgba(255,40,40,.55)' : 'rgba(40,90,255,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
      if (fx === 'dawn') { const gr = g.createLinearGradient(0, H, 0, 0); gr.addColorStop(0, `rgba(240,170,110,${.55 * eo(u)})`); gr.addColorStop(.6, `rgba(120,80,60,${.25 * eo(u)})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
      if (fx === 'crack') { /* 금 간 화면 */ const a = eo(inv(0, .08, u)); g.strokeStyle = '#f3f1ea'; g.lineCap = 'round'; cracks.forEach(([x0, y0, x1, y1, dd]) => { g.globalAlpha = a * (1 - dd * .25); g.lineWidth = Math.max(1, U * (.5 - dd * .15)); g.beginPath(); g.moveTo(x0 * W, y0 * H); g.lineTo(x1 * W, y1 * H); g.stroke(); }); g.globalAlpha = 1; f.abr = 1.4; }
      /* 번호 */
      font(nar ? 3.4 * U : 2.3 * U, 800); text(`${i + 1} / ${n}`, cx, H * .1, '#7f7c75');
      /* 큰 낱말 */
      const bs = fit(big, W * (nar ? .84 : .7), (nar ? 30 : 26) * U, 900) * bigS; font(bs, 900); text(big, cx + jx, cy + jy, ink);
      /* 설명 */
      const sz = nar ? 4.8 * U : 3.2 * U; font(sz, 600, SERIF);
      if (fx === 'crack') { const n2 = wrap(cap, nar ? W * .86 : W * .6).length; g.fillStyle = 'rgba(12,12,14,.88)'; g.fillRect(0, cy + bs * .75 + sz * .4, W, n2 * sz * 1.55 + sz * .8); font(sz, 600, SERIF); }
      wrap(cap, nar ? W * .86 : W * .6).forEach((s, k) => text(s, cx + jx * .5, cy + bs * .75 + sz * 1.2 + k * sz * 1.55, capC, inv(0, .12, u)));
      if (fx === 'shake') tear(.5 * Math.max(.15, 1 - u) * (RM ? .3 : 1), t);
      f.br *= 1 - inv(.985, 1, p);
    }
  };

  /* 가설 5 · 반전 — 지난 장면이 스쳐 가고, 화면이 꺼졌다 켜진다 */
  SC.army = {
    stops: [.41, .8],
    cues: [[.46, () => SFX.off()], [.58, () => { SFX.on(); }], [.62, () => { SFX.thump(1.2); SFX.sting(); spike(1.3); }]],
    draw(el, p, t, f) {
      clear('#030303');
      const nar = narrow(), cx = W / 2, cy = H / 2;
      const ghosts = [...document.querySelectorAll('.tube-track[data-tube="ied"] .tube-script [data-k="cut"] b')].map(b => b.textContent.trim());
      droneSet(p < .46 ? .15 : p < .58 ? 0 : .2, 49, 300);
      if (p < .46) {
        /* 지난 여덟 컷이 유령처럼 스친다 */
        if (ghosts.length) { const gi = Math.floor(inv(.04, .3, p) * ghosts.length * 1.999) % ghosts.length; const a = .1 + .1 * Math.sin(t * 9); const gs = fit(ghosts[gi], W * .8, 30 * U, 900); font(gs, 900); text(ghosts[gi], cx + (hash(gi) - .5) * W * .1, cy + (hash(gi + 3) - .5) * H * .2, '#6b6862', inv(.02, .06, p) * a * (1 - inv(.3, .36, p)) * 2.2); }
        const A = lines(one(el, 'a')), sz = nar ? 6.4 * U : 4.6 * U; font(sz, 600, SERIF); const n = Math.floor(inv(.3, .4, p) * [...A].length);
        text([...A].slice(0, n).join(''), cx, cy, INK, 1);
        if (p < .46 && (t * 2 % 1) < .5 && inv(.3, .4, p) > 0) { const w = g.measureText([...A].slice(0, n).join('')).width; g.fillStyle = INK; g.fillRect(cx + w / 2 + U, cy - sz * .5, sz * .45, sz); }
        if (p > .42) { const u = inv(.43, .46, p); f.lid = Math.max(.004, lerp(1, .004, eo(u))); f.glw = bell(.43, .5, p) * 1.3; }
        return;
      }
      if (p < .58) { f.lid = .004; f.glw = Math.max(0, 1.3 * (1 - inv(.46, .5, p))); f.br = p < .5 ? 1 : 0; return; }
      /* 다시 켜지면 */
      const u = inv(.58, .62, p); f.lid = Math.max(.004, lerp(.004, 1.2, eo(u))); f.glw = (1 - u) * 1.2;
      const B = lines(one(el, 'b')), bs = fit(B.replace(/\n/g, ''), W * (nar ? .88 : .78), (nar ? 9 : 8) * U, 800, SERIF);
      font(bs, 800, SERIF); const ls = nar ? wrap(B, W * .88) : [B.replace(/\n/g, ' ')];
      ls.forEach((s, i) => text(s, cx, cy + (i - (ls.length - 1) / 2) * bs * 1.4, '#fff', inv(.6, .64, p)));
      f.blm = 1 + bell(.6, .72, p) * 1.2; f.br = (1 + bell(.6, .66, p) * .5) * (1 - inv(.97, 1, p));
    }
  };

  /* ── 루프 ── */
  const state = new Map(tracks.map(el => [el, { last: -1 }]));
  let active = null, raf = 0, vis = new Set();
  function place(el) { if (active === el) return; active = el; if (el) el.querySelector('.tube-sticky').append(crtEl); }
  function frame(now) {
    raf = 0; T = now / 1000;
    const vh = innerHeight;
    let el = null, pr = 0;
    for (const tr of vis) { const r = tr.getBoundingClientRect(); if (r.top <= vh * .5 && r.bottom >= vh * .5) { el = tr; pr = clamp(-r.top / Math.max(1, r.height - vh)); break; } }
    if (!el) { droneSet(0); droneApply(); if (vis.size) raf = requestAnimationFrame(frame); return; }
    place(el);
    const sc = SC[el.dataset.tube], st = state.get(el);
    if (sc) {
      if (st.last >= 0 && pr > st.last) (sc.cues || []).forEach(([c, fn]) => { if (st.last < c && pr >= c) fn(); });
      st.last = pr;
      const f = { ...FX0, tint: [1, 1, 1] };
      g.save(); sc.draw(el, pr, T, f); g.restore();
      const s = spikeV() * (RM ? .3 : 1); f.jt += s * 4; f.abr += s * 3; f.nse += s * .15; f.rl += s;
      if (RM) { f.jt = Math.min(f.jt, .5); f.abr = Math.min(f.abr, 1.2); f.shx = f.shy = 0; f.br = Math.min(f.br, 1.05); f.glw = Math.min(f.glw, .5); }
      present(f, T);
    }
    droneApply();
    raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  const io = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? vis.add(e.target) : vis.delete(e.target)); kick(); }, { rootMargin: '20% 0px' });
  tracks.forEach(t => io.observe(t));
  addEventListener('resize', () => { resize(); SC.dep.lay = null; kick(); });
  /* 자석 — 스크롤이 멈추면 가장 가까운 단계로 착 붙는다 */
  let snapT = 0, touching = false, snapping = 0;
  function snap() {
    if (touching || RM) return;
    const now = performance.now(); if (now < snapping) { clearTimeout(snapT); snapT = setTimeout(snap, snapping - now + 40); return; }
    const vh = innerHeight;
    for (const tr of vis) {
      const r = tr.getBoundingClientRect(); if (r.top > vh * .5 || r.bottom < vh * .5) continue;
      const sc = SC[tr.dataset.tube], st = sc && sc.stops; if (!st || !st.length) return;
      const span = r.height - vh; if (span <= 0) return;
      const pr = -r.top / span; if (pr < st[0] - .02 || pr > st[st.length - 1] + .02) return;
      const s = st.reduce((a, b) => Math.abs(b - pr) < Math.abs(a - pr) ? b : a), dy = (s - pr) * span;
      if (Math.abs(dy) < 2 || Math.abs(dy) > vh * 1.2) return;
      const y = scrollY + dy; snapping = now + 650;
      if (window.lenis) window.lenis.scrollTo(y, { duration: .55, easing: u => 1 - (1 - u) ** 4 }); else scrollTo({ top: y, behavior: 'smooth' });
      return;
    }
  }
  const armSnap = () => { clearTimeout(snapT); snapT = setTimeout(snap, 180); };
  addEventListener('touchstart', () => { touching = true; clearTimeout(snapT); }, { passive: true });
  addEventListener('touchend', () => { touching = false; armSnap(); }, { passive: true });
  addEventListener('scroll', () => { kick(); armSnap(); }, { passive: true });
  resize();
  if (document.fonts && document.fonts.load) Promise.all([document.fonts.load(`700 20px ${SANS}`), document.fonts.load(`900 20px ${SANS}`), document.fonts.load(`600 20px ${SERIF}`)]).then(() => { SC.dep.lay = null; kick(); }).catch(() => {});
})();
