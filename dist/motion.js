(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const hero = document.querySelector('#light');
  const cover = document.querySelector('.cover');
  const story = document.querySelector('.story');
  const brief = document.querySelector('#brief');
  const active = new Set();
  const easing = 'cubic-bezier(.22,1,.36,1)';

  function syncPause() {
    if (hero) return;
    try { root.classList.toggle('paused-motion', sessionStorage.getItem('forma.paused') === 'true'); }
    catch { /* Motion also works when browser storage is disabled. */ }
  }
  syncPause();
  window.addEventListener('pageshow', syncPause);

  const stopped = () => reduce.matches || root.classList.contains('paused-motion');
  function stopEffects() {
    if (stopped()) active.forEach(animation => animation.cancel());
  }
  reduce.addEventListener('change', stopEffects);
  new MutationObserver(stopEffects).observe(root, { attributes: true, attributeFilter: ['class'] });

  function play(node, frames, duration, delay = 0) {
    if (!node || stopped() || !node.animate) return;
    const animation = node.animate(frames, { duration, easing, delay, fill: 'backwards' });
    active.add(animation);
    animation.onfinish = animation.oncancel = () => active.delete(animation);
  }

  // A single pass of light travels along the existing section rule.
  function trace(section) {
    const line = document.createElement('span');
    line.className = 'trace';
    line.setAttribute('aria-hidden', 'true');
    section.prepend(line);
    play(line, [
      { transform: 'scaleX(0)', opacity: 1 },
      { transform: 'scaleX(.7)', opacity: .78, offset: .66 },
      { transform: 'scaleX(1)', opacity: 0 }
    ], 1050);
  }

  if (brief) {
    const spread = brief.querySelector('.spread');
    brief.addEventListener('toggle', () => {
      if (!brief.open || stopped()) return;
      play(spread, [{ opacity: .55, transform: 'translateY(-10px)' },
        { opacity: 1, transform: 'none' }], 340);
    });
  }

  if (cover) {
    // The static artwork remains visible underneath three travelling bands.
    cover.querySelector('img').decode().then(() => {
      if (stopped()) return;
      for (let i = 0; i < 3; i++) {
        const band = document.createElement('span');
        band.className = 'contour';
        band.setAttribute('aria-hidden', 'true');
        band.style.clipPath = 'inset(' + i * 33 + '% 0 ' + (2 - i) * 33 + '% 0)';
        cover.append(band);
        play(band, [
          { transform: 'translateY(7%)', opacity: 0 },
          { transform: 'translateY(2%)', opacity: .7, offset: .38 },
          { transform: 'none', opacity: 0 }
        ], 920, (2 - i) * 135);
      }
    }).catch(() => {});
  }

  if (story) {
    const meter = document.createElement('div');
    meter.className = 'reading';
    meter.setAttribute('aria-hidden', 'true');
    document.body.append(meter);
  }

  if (!('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const section = entry.target;
      observer.unobserve(section);
      if (stopped()) continue;
      trace(section);
      section.querySelectorAll('.index i').forEach((stroke, index) => {
        play(stroke, [{ transform: 'translate(16px,-8px)', opacity: .2 },
          { transform: 'none', opacity: 1 }], 500, index * 95);
      });
    }
  }, { rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('.step,.project,.end,.console,.services,.process').forEach(node => observer.observe(node));
})();
