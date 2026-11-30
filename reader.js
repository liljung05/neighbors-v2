/* 독자 참여 — 1) 떠오르는 단어 고르기 → 배경 단어 사이로 합류  2) 마무리에서 되돌려 주기
   독자의 선택은 이 페이지 안에서만 쓰며 저장하거나 보내지 않는다. 연구 수치는 isotype.js와 같은 원 값. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const state = { words: [], acts: {} };
  state.act = (key, text) => { if (state.acts[key]) return; state.acts[key] = text; renderMirror(); };
  window.neighborsReader = state;

  /* ── 1. 단어 고르기 ── */
  const pick = $('.reader-pick');
  if (pick) {
    const one = pick.hasAttribute('data-one');
    $$('.chip', pick).forEach(c => c.addEventListener('click', () => {
      const on = c.getAttribute('aria-pressed') !== 'true';
      if (one) $$('.chip', pick).forEach(x => x.setAttribute('aria-pressed', 'false'));
      c.setAttribute('aria-pressed', String(on));
      if (one) {
        state.words = on ? [c.textContent.trim()] : [];
        const n = $('.reader-pick-note', pick);
        if (n) n.textContent = on ? `“${state.words[0]}”. 이 답은 마지막에 다시 보여 준다. 저장하거나 보내지 않는다.` : '고른 답은 마지막에 다시 보여 준다. 저장하거나 보내지 않는다.';
        renderMirror(); return;
      }
      state.words = $$('.chip[aria-pressed="true"]', pick).map(x => x.textContent.trim());
      window.neighborsField?.setWords(state.words);
      if (on) window.neighborsSound?.play('whisper', { vol: .5, rate: .85 });
      const n = $('.reader-pick-note', pick);
      if (n) n.textContent = state.words.length ? `당신이 고른 단어 ${state.words.length}개가 배경의 단어들 사이로 들어갔다. 빨간 단어를 찾아보자.` : '고른 단어는 배경의 단어들 사이로 들어간다. 저장하거나 보내지 않는다.';
      renderMirror();
    }));
  }

  /* ── 3. 마무리: 되돌려 주기 ── */
  const mirror = $('.reader-mirror');
  function renderMirror() {
    if (!mirror) return;
    const ORDER = ['look', 'crowd', 'poster', 'blame'], keys = ORDER.filter(k => state.acts[k]);
    mirror.hidden = !state.words.length && !keys.length;
    $('.m-words', mirror).innerHTML = state.words.length ? state.words.map((w, i) => `<span style="--r:${(i % 2 ? 3 : -4) + i}deg">${w}</span>`).join('') : '<em>고르지 않음</em>';
    $('.m-guess', mirror).innerHTML = keys.map(k => `<li><span>${state.acts[k]}</span></li>`).join('');
    $('.m-guess-wrap', mirror).hidden = !keys.length;
    $('.m-words-wrap', mirror).hidden = !state.words.length;
  }
  if (mirror) {
    renderMirror();
    new IntersectionObserver((es, io) => es.forEach(e => { if (!e.isIntersecting) return; io.disconnect(); setTimeout(() => mirror.classList.add('is-fading'), reduced ? 0 : 3200); }), { threshold: .6 }).observe(mirror);
  }
})();
