(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const selector = [
    '.tabs', '.examples .preview', '.copy > :not([hidden])',
    '#case > div', '#brief > div > *', '#brief form > label', '#brief form > button',
    '.case-page figure img', '.case-page figcaption', '.episodes section > *'
  ].join(',');
  const pending = new Map(Array.from(document.querySelectorAll(selector), el => [el, 0]));
  let scheduled = false;

  function finish(el) {
    el.classList.remove('scroll-detail');
    el.style.removeProperty('--reveal');
    pending.delete(el);
  }

  function update() {
    scheduled = false;
    const distance = Math.min(145, innerHeight * .2);
    const updates = [];
    for (const [el, previous] of pending) {
      const rect = el.getBoundingClientRect();
      if (!rect.height) continue;
      const offset = el.classList.contains('scroll-detail') ? (1 - previous) * 12 : 0;
      const progress = Math.max(previous, Math.min(1, (innerHeight - rect.top + offset) / distance));
      updates.push([el, progress]);
    }
    for (const [el, progress] of updates) {
      if (progress === 1 || el.closest(':target') && location.hash !== '#top' && location.hash !== '#services') {
        finish(el);
      } else {
        pending.set(el, progress);
        el.style.setProperty('--reveal', progress.toFixed(3));
        el.classList.add('scroll-detail');
      }
    }
  }
  function schedule() {
    if (scheduled || !pending.size) return;
    scheduled = true;
    requestAnimationFrame(update);
  }
  addEventListener('scroll', schedule, {passive:true});
  addEventListener('resize', schedule);
  document.addEventListener('click', schedule);
  document.addEventListener('focusin', event => {
    for (const el of pending.keys()) if (el.contains(event.target)) finish(el);
  });
  document.fonts.ready.then(schedule);
  update();
})();
