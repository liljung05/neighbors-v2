/* 5·7·9번 근거 그래프 — 아이소타입. 사람 기호 하나가 정해진 값을 나타내고, 모든 행이 같은 칸 간격을 쓴다.
   수치는 원 연구 값 그대로이며, 부분 값은 기호를 비율만큼만 채운다. */
(() => {
  'use strict';
  let uid = 0;
  // kind: solid(값) · ghost(범위·상한) · hatch(가해) · ref(기준)
  function person(kind, fill = 1, k = 0) {
    const id = 'iso-c' + (++uid);
    const body = 'M1.3 16V10.6Q1.3 7.7 5 7.7Q8.7 7.7 8.7 10.6V16Z';
    const shape = `<circle cx="5" cy="3.5" r="3"/><path d="${body}"/>`;
    const base = `<g class="iso-empty">${shape}</g>`;
    const top = fill > 0 ? `<clipPath id="${id}"><rect width="${(10 * Math.min(1, fill)).toFixed(2)}" height="16"/></clipPath><g class="iso-${kind}" clip-path="url(#${id})">${shape}</g>` : '';
    if (kind === 'wheel') return `<svg class="iso-i iso-wheel" viewBox="0 0 10 16" style="--k:${k}" aria-hidden="true"><circle cx="3.9" cy="2.9" r="2.3"/><path d="M2.5 5.9h2.6v3.9h3.1q.6 0 .8.6l1 3.5-1.3.4-.9-3.1H3.4q-.9 0-.9-.9Z"/><circle cx="4.6" cy="12.1" r="3.2" fill="none" stroke-width="1.05"/><circle cx="4.6" cy="12.1" r=".6"/></svg>`;
    return `<svg class="iso-i" viewBox="0 0 10 16" style="--k:${k}" aria-hidden="true">${kind === 'ghost' ? `<g class="iso-ghost">${shape}</g>` : base + top}</svg>`;
  }
  const row = (icons, cls = '') => `<span class="iso-row ${cls}">${icons.join('')}</span>`;

  // 5번: 다른 장애집단 1명 기준 → 정신장애인 승산(최솟값은 채움, 최댓값까지는 윤곽)
  function odds(el) {
    const data = [['소득 · 근로 · 주거', 2, 11], ['관계망 · 사회참여 · 차별 경험', 6, 10]];
    const html = [`<div class="iso-line iso-ref"><span class="iso-label">다른 장애집단</span>${row([person('wheel', 1, 0)])}<b class="iso-value">1</b></div>`];
    data.forEach(([label, lo, hi], r) => {
      const icons = Array.from({ length: 12 }, (_, i) => i < lo ? person('solid', 1, i + r * 12) : i < hi ? person('ghost', 1, i + r * 12) : '<span class="iso-slot"></span>');
      html.push(`<div class="iso-line"><span class="iso-label">${label}</span>${row(icons)}<b class="iso-value">${lo}–${hi}배</b></div>`);
    });
    html.push(`<p class="iso-key">${person('wheel')} 다른 장애집단의 승산 1 　${person('solid')} 최소 배수 　${person('ghost')} 비교 대상에 따라 최대 배수까지</p>`);
    el.innerHTML = html.join('');
  }
  // 7번: 기호 하나 = 응답자의 5%, 0–60% 같은 칸
  function harm(el) {
    const data = [['일상 어려움 집단', 5.9], ['차별·회피 집단', 7.1], ['피해·가해 집단', 50.1, true]];
    let k = 0;
    el.innerHTML = data.map(([label, vic, hot]) => `<div class="iso-group${hot ? ' is-hot' : ''}"><span class="iso-label">${hot ? `<b>${label}</b>` : label}</span>
      <div class="iso-pair"><div class="iso-line">${row(Array.from({ length: 12 }, (_, i) => person(hot ? 'hot' : 'solid', (vic - i * 5) / 5, k++)))}<b class="iso-value">${vic}%</b></div></div></div>`).join('')
      + `<p class="iso-key">${person('solid')} 개인 대상 범죄 피해를 겪은 응답자 　· 기호 하나 = 집단 응답자의 5%</p>`;
  }
  // 9번: 불안장애 사례 100명 중 — 추정 24명은 채움, 신뢰구간 상한 34명까지 윤곽
  function fraction(el) {
    const icons = Array.from({ length: 100 }, (_, i) => person(i < 24 ? 'solid' : i < 34 ? 'ghost' : 'dim', 1, i));
    el.innerHTML = `<div class="iso-grid" role="img" aria-label="불안장애 사례 100명 중 24명(95% 신뢰구간 13–34명)">${icons.join('')}</div>
      <p class="iso-key">${person('solid')} 아동기 학대·방임에 기인한 것으로 추정 24명 　${person('ghost')} 신뢰구간 상한(34명)까지 · 하한은 13명 　${person('dim')} 그 밖의 사례</p>`;
  }
  // 가해(빗금) 채움 패턴 — 기존 막대 범례와 같은 빗금
  document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><pattern id="iso-hatch-fill" width="2.2" height="2.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2.2" height="2.2" fill="#3c3c38"/><rect width="1.1" height="2.2" fill="#b4b4ad"/></pattern></defs></svg>');
  // 9번: 본인이 고르지 않은 원인 — 유전율(기호 하나 = 10%)과 아동기 학대·방임의 몫
  function causes(el) {
    const genes = [['ADHD', 74, 74, '74%'], ['양극성장애', 60, 85, '60–85%'], ['공황장애', 43, 43, '43%'], ['주요우울장애', 37, 37, '37%'], ['범불안장애', 32, 32, '32%']];
    let k = 0;
    const line = (lo, hi, kind) => row(Array.from({ length: 10 }, (_, i) => { const f = (lo - i * 10) / 10; return f > 0 ? person(kind, f, k++) : (hi - i * 10) > 0 ? person('ghost', 1, k++) : person('dim', 0, k++); }));
    el.innerHTML = `<p class="iso-sub">타고난 유전의 몫 <span>· 유전율</span></p>`
      + genes.map(([n, lo, hi, v]) => `<div class="iso-line"><span class="iso-label">${n}</span>${line(lo, hi, 'solid')}<b class="iso-value">${v}</b></div>`).join('')
      + `<p class="iso-sub">어린 시절 겪은 일 <span>· 불안장애 중 아동기 학대·방임에 기인한 몫</span></p>`
      + `<div class="iso-line"><span class="iso-label">아동기 학대·방임</span>${line(24, 34, 'env')}<b class="iso-value">24%</b></div>`
      + `<p class="iso-key">${person('solid')} 유전으로 설명되는 몫 　${person('env')} 어린 시절 경험에 기인한 몫 　${person('ghost')} 연구에 따른 범위 · 기호 하나 = 10%</p>`;
  }
  const map = { odds, harm, fraction, causes };
  document.querySelectorAll('[data-iso]').forEach(el => map[el.dataset.iso]?.(el));
})();
