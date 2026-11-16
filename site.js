(() => {
  const update = () => document.body.classList.toggle('at-end', window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4);
  addEventListener('scroll',update,{passive:true});
  addEventListener('resize',update);
  addEventListener('load',update);
  update();
})();
