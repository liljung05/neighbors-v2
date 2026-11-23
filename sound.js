/* 효과음 — 장면의 행동에 맞춰 짧게. 오른쪽 아래 버튼으로 켜고 끈다(기본 켬, 선택은 이 브라우저에만 저장).
   출처: myinstants(과제용, 출처 표기). 브라우저 정책상 첫 클릭·터치 전에는 소리가 나지 않는다. */
(() => {
  'use strict';
  const FILES = { whisper: 'whisper.mp3', shutter: 'shutter.mp3', murmur: 'murmur.mp3', gasp: 'gasp.mp3', heartbeat: 'heartbeat.mp3', sting: 'sting.mp3' };
  const VOL = { whisper: .35, shutter: .5, murmur: .3, gasp: .45, heartbeat: .6, sting: .5 };
  let on = true;
  try { on = localStorage.getItem('neighbors-sound') !== 'off'; } catch (e) {}
  const pool = {};
  const get = k => pool[k] || (pool[k] = Object.assign(new Audio('assets/sound/' + FILES[k] + '?v=1'), { preload: 'auto', volume: VOL[k] }));
  const loops = new Set();
  const api = {
    play(k, { vol, rate = 1 } = {}) { if (!on) return; const a = get(k).cloneNode(); a.volume = vol ?? VOL[k]; a.playbackRate = rate; a.play().catch(() => {}); return a; },
    loop(k, want) { const a = get(k); a.loop = true; if (want && on) { if (a.paused) a.play().catch(() => {}); loops.add(k); } else { a.pause(); loops.delete(k); } },
    get on() { return on; }
  };
  window.neighborsSound = api;
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'sound-toggle';
  const paint = () => { btn.textContent = on ? '소리 켜짐' : '소리 꺼짐'; btn.setAttribute('aria-pressed', String(on)); };
  btn.addEventListener('click', () => { on = !on; try { localStorage.setItem('neighbors-sound', on ? 'on' : 'off'); } catch (e) {} if (!on) Object.values(pool).forEach(a => a.pause()); paint(); });
  paint(); document.body.append(btn);
  document.addEventListener('visibilitychange', () => { if (document.hidden) Object.values(pool).forEach(a => a.pause()); });
})();
