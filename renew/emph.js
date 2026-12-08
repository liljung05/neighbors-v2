/* 설정 모드(O키)의 '글자 크기 키우기'.
   본문(data-emph가 붙은 문단)에서 글자를 드래그해 고르면 그 글자만 커진다. 크기는 문단 글자 대비 %.
   이 브라우저에 저장되고, '프롬프트 복사'로 다른 작업자(나 AI)에게 그대로 고쳐 달라고 보낼 수 있다. */
(() => {
  'use strict';
  const KEY = 'neighbors-v2:emph:1';
  const nodes = [...document.querySelectorAll('[data-emph]')];
  const original = new Map(nodes.map(n => [n.dataset.emph, n.innerHTML]));
  const label = n => n.dataset.edit || n.closest('[data-edit]')?.dataset.edit || n.dataset.emph;
  let marks = {}; // id → [{start,end,scale,text}]
  try { marks = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { marks = {}; }
  let on = false, sel = null; // sel = {id, i}

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(marks)); } catch {} };

  function textNodes(el) { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); const out = []; let n; while ((n = w.nextNode())) out.push(n); return out; }
  function locate(el, off) { let acc = 0; for (const t of textNodes(el)) { const L = t.nodeValue.length; if (off <= acc + L) return [t, off - acc]; acc += L; } const ts = textNodes(el), last = ts[ts.length - 1]; return [last, last.nodeValue.length]; }
  function offsetOf(el, node, off) { let acc = 0; for (const t of textNodes(el)) { if (t === node) return acc + off; acc += t.nodeValue.length; } return acc; }

  function render(id) {
    const el = nodes.find(n => n.dataset.emph === id); if (!el) return;
    el.innerHTML = original.get(id);
    const list = (marks[id] || []).slice().sort((a, b) => b.start - a.start);
    list.forEach(m => {
      const r = document.createRange(); const [a, ao] = locate(el, m.start), [b, bo] = locate(el, m.end);
      r.setStart(a, ao); r.setEnd(b, bo);
      const span = document.createElement('span'); span.className = 'emph'; span.style.fontSize = m.scale + '%'; span.dataset.k = (marks[id] || []).indexOf(m);
      span.append(r.extractContents()); r.insertNode(span);
    });
    if (sel && sel.id === id) el.querySelector(`.emph[data-k="${sel.i}"]`)?.classList.add('is-sel');
  }
  nodes.forEach(n => render(n.dataset.emph));

  /* 패널 */
  const panel = document.createElement('aside'); panel.className = 'emph-panel'; panel.hidden = true; panel.setAttribute('aria-label', '글자 크기 키우기');
  panel.innerHTML = `<header><b>글자 크기 키우기</b><button type="button" data-a="close" aria-label="닫기">×</button></header>
  <p class="emph-help">본문에서 키울 글자를 드래그하세요. 고른 글자를 누르면 다시 고칠 수 있습니다.</p>
  <div class="emph-cur" hidden><p class="emph-what"></p><label>크기 <input type="range" min="60" max="500" step="5" data-a="range"> <output></output>%</label><div class="emph-row"><button type="button" data-a="minus">−10</button><button type="button" data-a="plus">+10</button><button type="button" data-a="del">이 글자 되돌리기</button></div></div>
  <ol class="emph-list"></ol>
  <div class="emph-row"><button type="button" data-a="copy">프롬프트 복사</button><button type="button" data-a="clear">전부 지우기</button></div>
  <textarea class="emph-out" readonly rows="6" aria-label="내보낼 프롬프트"></textarea>
  <output class="emph-status" aria-live="polite"></output>`;
  document.body.append(panel);
  const $ = s => panel.querySelector(s);
  const range = $('[data-a="range"]'), outv = $('.emph-cur output');

  function current() { return sel && marks[sel.id] && marks[sel.id][sel.i]; }
  function paint() {
    const m = current();
    $('.emph-cur').hidden = !m;
    if (m) { $('.emph-what').textContent = `“${m.text}” · ${label(nodes.find(n => n.dataset.emph === sel.id))}`; range.value = m.scale; outv.textContent = m.scale; }
    const items = [];
    Object.entries(marks).forEach(([id, list]) => list.forEach((m2, i) => items.push(`<li><button type="button" data-id="${id}" data-i="${i}">“${m2.text.replace(/[<>&]/g, '')}” ${m2.scale}%</button></li>`)));
    $('.emph-list').innerHTML = items.join('') || '<li class="none">아직 없음</li>';
    $('.emph-out').value = prompt();
  }
  function setScale(v) { const m = current(); if (!m) return; m.scale = Math.max(60, Math.min(500, Math.round(v))); render(sel.id); save(); paint(); }
  function context(id, m) { const t = nodes.find(n => n.dataset.emph === id).textContent; const a = Math.max(0, m.start - 18), b = Math.min(t.length, m.end + 18); return (a > 0 ? '…' : '') + t.slice(a, m.start) + '[' + t.slice(m.start, m.end) + ']' + t.slice(m.end, b) + (b < t.length ? '…' : ''); }
  function prompt() {
    const lines = []; let k = 0;
    Object.entries(marks).forEach(([id, list]) => {
      const el = nodes.find(n => n.dataset.emph === id); if (!el || !list.length) return;
      list.slice().sort((a, b) => a.start - b.start).forEach(m => {
        k++; lines.push(`${k}. ${label(el)} (index.html, data-emph="${id}")\n   글자: “${m.text}” → 문단 글자 대비 ${m.scale}%\n   문맥: ${context(id, m)}`);
      });
    });
    if (!k) return '';
    const json = JSON.stringify(Object.fromEntries(Object.entries(marks).filter(([, l]) => l.length).map(([id, l]) => [id, l.map(({ text, scale }) => ({ text, scale }))])));
    return `[neighbors-v2 · 본문 글자 크기 변경 요청]\n아래 표시한 글자만 크기를 바꿔 줘. 나머지 글자, 행간, 배치, 문장은 그대로 둔다. 크기는 그 문단 본문 글자 크기 대비 %이며, 해당 글자를 <span class="emph" style="font-size:N%">로 감싸 반영한다. 폰(390px)에서 줄이 넘치면 알려 줘.\n\n${lines.join('\n\n')}\n\n설정값(JSON): ${json}`;
  }

  panel.addEventListener('click', e => {
    const a = e.target.closest('[data-a]')?.dataset.a, li = e.target.closest('[data-id]');
    if (li) { sel = { id: li.dataset.id, i: +li.dataset.i }; nodes.forEach(n => render(n.dataset.emph)); paint(); return; }
    if (a === 'close') toggle(false);
    if (a === 'minus') setScale(current().scale - 10);
    if (a === 'plus') setScale(current().scale + 10);
    if (a === 'del') { marks[sel.id].splice(sel.i, 1); if (!marks[sel.id].length) delete marks[sel.id]; const id = sel.id; sel = null; render(id); save(); paint(); }
    if (a === 'clear') { if (!confirm('키운 글자를 모두 되돌릴까요?')) return; const ids = Object.keys(marks); marks = {}; sel = null; ids.forEach(render); save(); paint(); }
    if (a === 'copy') { const t = prompt(); if (!t) { $('.emph-status').textContent = '키운 글자가 없습니다.'; return; } navigator.clipboard?.writeText(t).then(() => { $('.emph-status').textContent = '프롬프트를 복사했습니다.'; }, () => { $('.emph-out').select(); $('.emph-status').textContent = '아래 칸을 직접 복사하세요.'; }); }
  });
  range.addEventListener('input', () => setScale(range.valueAsNumber));

  /* 본문에서 고르기 */
  document.addEventListener('mouseup', pick); document.addEventListener('touchend', () => setTimeout(pick, 30));
  function pick() {
    if (!on) return;
    const s = getSelection(); if (!s || s.isCollapsed || !s.rangeCount) return;
    const r = s.getRangeAt(0);
    const el = (r.commonAncestorContainer.nodeType === 1 ? r.commonAncestorContainer : r.commonAncestorContainer.parentElement).closest('[data-emph]');
    if (!el) return;
    const id = el.dataset.emph;
    const start = offsetOf(el, r.startContainer.nodeType === 3 ? r.startContainer : locate(el, 0)[0], r.startContainer.nodeType === 3 ? r.startOffset : 0);
    const end = offsetOf(el, r.endContainer.nodeType === 3 ? r.endContainer : locate(el, 0)[0], r.endContainer.nodeType === 3 ? r.endOffset : 0);
    if (end <= start) return;
    const text = el.textContent.slice(start, end);
    if (!text.trim()) return;
    const list = (marks[id] ||= []);
    // 겹치는 표시는 새 것으로 바꾼다
    for (let i = list.length - 1; i >= 0; i--) if (list[i].start < end && list[i].end > start) list.splice(i, 1);
    list.push({ start, end, scale: 150, text });
    sel = { id, i: list.length - 1 };
    s.removeAllRanges(); render(id); save(); paint();
  }
  document.addEventListener('click', e => {
    if (!on) return; const sp = e.target.closest('.emph'); if (!sp) return;
    const id = sp.closest('[data-emph]').dataset.emph; sel = { id, i: +sp.dataset.k }; nodes.forEach(n => render(n.dataset.emph)); paint();
  });

  function toggle(v) { on = v; panel.hidden = !v; document.documentElement.classList.toggle('emph-on', v); if (v) paint(); else { sel = null; nodes.forEach(n => render(n.dataset.emph)); } }
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || !['KeyO','KeyM'].includes(e.code) || e.target.closest?.('input,textarea,select,[contenteditable=true]')) return;
    toggle(!on);
  }, true);
})();
