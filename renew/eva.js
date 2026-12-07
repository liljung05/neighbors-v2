/* 에반게리온 타이틀 카드식 글자 덩어리.
   .eva 안의 .ln 한 줄 한 줄을 덩어리 폭에 꼭 맞게 키운다(왼쪽·오른쪽 끝이 정확히 맞는다).
   그래서 짧은 줄은 커지고 긴 줄은 작아져, 줄마다 크기가 다른 빽빽한 덩어리가 된다. */
window.EVA = (() => {
  'use strict';
  function fit(root = document) {
    root.querySelectorAll('.eva').forEach(el => {
      el.style.width = '';
      let W = el.clientWidth; if (!W) return;
      const lns = [...el.querySelectorAll('.ln')];
      const size = () => lns.forEach(ln => {
        ln.style.fontSize = '100px'; ln.style.display = 'inline-block';
        const w = ln.getBoundingClientRect().width || 1, k = +(ln.dataset.w || 1);
        ln.style.display = ''; ln.style.fontSize = (100 * W * k / w).toFixed(2) + 'px';
      });
      size();
      /* 덩어리가 화면 높이를 넘으면 폭을 줄여 다시 맞춘다 */
      const maxH = innerHeight * +(el.dataset.maxh || .74), h = el.getBoundingClientRect().height;
      if (h > maxH) { W = Math.floor(W * maxH / h); el.style.width = W + 'px'; size(); }
      el.classList.add('fit');
    });
  }
  let t = 0;
  addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => fit(), 120); });
  document.fonts && document.fonts.ready.then(() => fit());
  return { fit };
})();
