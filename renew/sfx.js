/* 합성음. 파일 없이 Web Audio로 만든다.
   key 타자 · on/off 브라운관 전원 · hum 고주파 윙 · stat 치지직 · wrong 오답 비프 · alarm 경보 · boom 타이틀 카드 · ping 오류창 · tick 장면 전환 */
window.SFX = (() => {
  'use strict';
  let ctx = null, out = null, noise = null, muted = false;
  try { muted = localStorage.getItem('nb:mute') === '1'; } catch {}
  const live = new Set();

  function ac() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 6; comp.attack.value = .003; comp.release.value = .2;
      out = ctx.createGain(); out.gain.value = muted ? 0 : .9;
      out.connect(comp); comp.connect(ctx.destination);
      const len = ctx.sampleRate * 2; noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const unlock = () => ac();
  addEventListener('pointerdown', unlock, { once: true, capture: true });
  addEventListener('keydown', unlock, { once: true, capture: true });

  const now = () => ctx.currentTime;
  function env(g, t, a, peak, d, end = .0001) {
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(end, t + a + d);
  }
  function osc(type, f, t, dur, vol, dest = out) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    o.connect(g); g.connect(dest); env(g, t, .004, vol, dur);
    o.start(t); o.stop(t + dur + .05); return o;
  }
  function nsrc(t, dur) { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; s.start(t, Math.random() * 1.5); s.stop(t + dur + .05); return s; }
  function filt(type, f, q = 1) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
  function shaper(k = 40) { const ws = ctx.createWaveShaper(), n = 1024, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i * 2 / n - 1; c[i] = (1 + k) * x / (1 + k * Math.abs(x)); } ws.curve = c; return ws; }
  const ok = () => !!ac();

  const api = {
    get muted() { return muted; },
    setMuted(m) { muted = m; try { localStorage.setItem('nb:mute', m ? '1' : '0'); } catch {} if (ctx) out.gain.setTargetAtTime(m ? 0 : .9, now(), .05); if (m) speechSynthesis?.cancel?.(); },
    unlock,
    key() { if (!ok()) return; const t = now(); const s = nsrc(t, .03), b = filt('bandpass', 2600 + Math.random() * 1600, 3), g = ctx.createGain(); s.connect(b); b.connect(g); g.connect(out); env(g, t, .001, .22, .028); osc('square', 1400 + Math.random() * 500, t, .025, .025); },
    enter() { if (!ok()) return; const t = now(); osc('square', 880, t, .06, .05); osc('square', 1320, t + .07, .09, .05); },
    snap() {
      if (!ok()) return;
      const t = now(), noise = nsrc(t, .055), band = filt('bandpass', 1650, .9), gain = ctx.createGain();
      noise.connect(band); band.connect(gain); gain.connect(out); env(gain,t,.001,.82,.046);
      osc('triangle', 240, t, .036, .22);
    },
    tick() { if (!ok()) return; const t = now(); const s = nsrc(t, .02), b = filt('highpass', 5000), g = ctx.createGain(); s.connect(b); b.connect(g); g.connect(out); env(g, t, .001, .09, .02); osc('sine', 180, t, .08, .06); },
    on() {
      if (!ok()) return; const t = now();
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(34, t + .35); o.connect(g); g.connect(out); env(g, t, .005, .7, .4); o.start(t); o.stop(t + .5);
      const s = nsrc(t, .5), b = filt('bandpass', 900, .7), g2 = ctx.createGain(); b.frequency.setValueAtTime(300, t); b.frequency.exponentialRampToValueAtTime(6000, t + .45); s.connect(b); b.connect(g2); g2.connect(out); env(g2, t, .01, .25, .45);
    },
    off() {
      if (!ok()) return; const t = now();
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(1400, t); o.frequency.exponentialRampToValueAtTime(40, t + .32); o.connect(g); g.connect(out); env(g, t, .003, .3, .34); o.start(t); o.stop(t + .4);
      const s = nsrc(t, .08), g2 = ctx.createGain(); s.connect(g2); g2.connect(out); env(g2, t, .001, .5, .07);
    },
    hum(on = true) {
      if (!ok()) return;
      if (!on) { live.forEach(n => { if (n.hum) { n.g.gain.setTargetAtTime(.0001, now(), .08); n.o.stop(now() + .5); live.delete(n); } }); return; }
      const t = now(), o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = 15734; o.connect(g); g.connect(out); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.012, t + .4); o.start(t);
      const o2 = ctx.createOscillator(), g3 = ctx.createGain(); o2.type = 'sawtooth'; o2.frequency.value = 60; const lp = filt('lowpass', 180); o2.connect(lp); lp.connect(g3); g3.connect(g); g3.gain.value = 1.4; o2.start(t);
      live.add({ hum: true, o, g }); live.add({ hum: true, o: o2, g: g3 });
    },
    /* 치지직: 잡음을 무작위로 끊어 긁는 소리로 */
    stat(dur = 1, vol = .5) {
      if (!ok()) return; const t = now();
      const s = nsrc(t, dur), b = filt('bandpass', 2400, .5), g = ctx.createGain(), ws = shaper(20);
      s.connect(b); b.connect(ws); ws.connect(g); g.connect(out);
      g.gain.setValueAtTime(.0001, t);
      for (let x = 0; x < dur; x += .018 + Math.random() * .05) {
        const v = Math.random() < .25 ? .0001 : vol * (.35 + Math.random() * .65);
        g.gain.setValueAtTime(v, t + x);
        b.frequency.setValueAtTime(600 + Math.random() * 5000, t + x);
      }
      g.gain.setValueAtTime(.0001, t + dur);
      // 낮은 웅 소리가 겹친다
      const o = ctx.createOscillator(), g2 = ctx.createGain(); o.type = 'square'; o.frequency.setValueAtTime(50 + Math.random() * 40, t); const lp = filt('lowpass', 400); o.connect(lp); lp.connect(g2); g2.connect(out); env(g2, t, .01, vol * .35, dur); o.start(t); o.stop(t + dur + .1);
    },
    /* 뜬! — 화면이 한 번 덜컥 */
    thud(v = 1) {
      if (!ok()) return; const t = now();
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(38, t + .25); o.connect(g); g.connect(out); env(g, t, .002, v, .5); o.start(t); o.stop(t + .6);
      const s = nsrc(t, .2), lp = filt('lowpass', 900), g2 = ctx.createGain(); s.connect(lp); lp.connect(g2); g2.connect(out); env(g2, t, .001, .6 * v, .18);
    },
    /* wrong wrong error */
    wrong(times = 3) {
      if (!ok()) return; const t = now();
      for (let i = 0; i < times; i++) {
        const t0 = t + i * .42;
        osc('square', 392, t0, .16, .12); osc('square', 196, t0, .16, .1);
        osc('square', 370, t0 + .19, .2, .12); osc('square', 185, t0 + .19, .2, .1);
      }
      try {
        if (!muted && 'speechSynthesis' in window) {
          speechSynthesis.cancel();
          ['wrong', 'wrong', 'error'].forEach((w, i) => { const u = new SpeechSynthesisUtterance(w); u.lang = 'en-US'; u.rate = i === 2 ? .7 : 1.15; u.pitch = .1; u.volume = 1; speechSynthesis.speak(u); });
        }
      } catch {}
    },
    /* 경보: 두 음이 번갈아 우는 사이렌 */
    alarm(dur = 2) {
      if (!ok()) return; const t = now();
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), lp = filt('lowpass', 2600), ws = shaper(8);
      o.type = 'sawtooth'; o2.type = 'square'; o2.detune.value = 9;
      for (let x = 0; x < dur; x += .5) { o.frequency.setValueAtTime(960, t + x); o.frequency.setValueAtTime(720, t + x + .25); o2.frequency.setValueAtTime(960, t + x); o2.frequency.setValueAtTime(720, t + x + .25); }
      o.connect(ws); o2.connect(ws); ws.connect(lp); lp.connect(g); g.connect(out);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.16, t + .03); g.gain.setValueAtTime(.16, t + dur - .05); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.start(t); o2.start(t); o.stop(t + dur + .05); o2.stop(t + dur + .05);
    },
    /* 타이틀 카드처럼 둔탁한 한 방 */
    boom(vol = 1) {
      if (!ok()) return; const t = now();
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(28, t + 1.2); o.connect(g); g.connect(out); env(g, t, .004, vol, 1.6); o.start(t); o.stop(t + 1.8);
      const s = nsrc(t, .6), lp = filt('lowpass', 500), g2 = ctx.createGain(); lp.frequency.setValueAtTime(2400, t); lp.frequency.exponentialRampToValueAtTime(120, t + .5); s.connect(lp); lp.connect(g2); g2.connect(out); env(g2, t, .002, vol * .7, .55);
      const o3 = ctx.createOscillator(), g3 = ctx.createGain(); o3.type = 'triangle'; o3.frequency.value = 55; o3.connect(g3); g3.connect(out); env(g3, t, .01, vol * .3, 2.2); o3.start(t); o3.stop(t + 2.4);
    },
    /* 오류 창 하나 */
    ping(i = 0) {
      if (!ok()) return; const t = now(), f = [523, 659, 587, 784][i % 4] * (1 + (i % 7) * .015);
      osc('triangle', f, t, .09, .06); osc('square', f / 2, t, .05, .02);
    },
    /* 사진 위 커서 */
    soft(f = 440) { if (!ok()) return; const t = now(); osc('sine', f, t, .5, .05); osc('sine', f * 1.5, t + .02, .4, .025); },
    beat() { if (!ok()) return; const t = now(); [0, .22].forEach((d, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(70 - i * 8, t + d); o.frequency.exponentialRampToValueAtTime(40, t + d + .15); o.connect(g); g.connect(out); env(g, t + d, .004, .6 - i * .2, .2); o.start(t + d); o.stop(t + d + .3); }); },
    /* 원이 확 다가오는 소리 */
    whoosh(dur = .5) {
      if (!ok()) return; const t = now();
      const s = nsrc(t, dur + .2), b = filt('bandpass', 400, 1.2), g = ctx.createGain(); b.frequency.setValueAtTime(300, t); b.frequency.exponentialRampToValueAtTime(5200, t + dur); s.connect(b); b.connect(g); g.connect(out);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.5, t + dur * .9); g.gain.exponentialRampToValueAtTime(.0001, t + dur + .15);
      const o = ctx.createOscillator(), g2 = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(60, t); o.frequency.exponentialRampToValueAtTime(260, t + dur); o.connect(g2); g2.connect(out); env(g2, t, dur * .8, .35, .25); o.start(t); o.stop(t + dur + .3);
    },
    /* 픽셀 사람 위에 원이 닿을 때 */
    blip(f = 660) { if (!ok()) return; const t = now(); osc('square', f, t, .045, .035); osc('square', f * 2, t + .045, .05, .025); },
    stopAll() { api.hum(false); try { speechSynthesis.cancel(); } catch {} }
  };
  return api;
})();
