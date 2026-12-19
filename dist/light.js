(() => {
  const canvas = document.getElementById('light');
  const stage = canvas.parentElement;
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) return;

  const pause = document.getElementById('pause');
  const controls = document.querySelectorAll('[data-shape]');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const { sin, cos, exp, PI, min, max } = Math;
  const strands = 56;
  const segments = 180;
  const sparkSpacing = 15;
  const weights = [1, 0, 0];
  const pointer = { x: 0, y: 0, strength: 0 };
  const target = { x: 0, y: 0, strength: 0 };
  let paused = motion.matches, visible = true, mode = 0;
  let travel = 0;
  let frame = 0, last = 0, time = 0;
  let width, height, scaleX, scaleY, exposure, image, pixels;

  // Accumulate light first. The same copper-to-white exposure curve is used
  // on every device, even when GPU drawing is unavailable.
  const colors = new Uint8ClampedArray(8192 * 4);
  const palette = new Uint32Array(colors.buffer);
  for (let i = 0; i < palette.length; i++) {
    const light = i / 512;
    colors[4 * i]     = 16 + 239 * (1 - exp(-light * 5.2));
    colors[4 * i + 1] = 16 + 239 * (1 - exp(-light * .46));
    colors[4 * i + 2] = 17 + 231 * (1 - exp(-light * .15));
    colors[4 * i + 3] = 255;
  }

  // Seed once, so the strands and their particles stay in place on resize.
  let seed = 127;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const lines = Array.from({ length: 3 * strands }, (_, i) => {
    const offset = (i % strands + .22 * random()) * 2 / (strands - 1) - 1;
    const light = (.14 + .42 * random() + 2.1 * random() ** 16) * (1 + .5 * offset ** 6);
    return { band: Math.floor(i / strands) - 1, offset, light, start: (i * 7) % sparkSpacing };
  });
  const sparks = Float32Array.from({ length: lines.length * (segments / sparkSpacing) * 2 }, random);

  // Deposit each sample into the four neighbouring pixels for subpixel lines.
  function point(x, y, light) {
    if (x < 0 || y < 0 || x >= width - 1 || y >= height - 1) return;
    const col = x | 0, row = y | 0;
    const dx = x - col, dy = y - row, i = row * width + col;
    exposure[i]             += light * (1 - dx) * (1 - dy);
    exposure[i + 1]         += light * dx * (1 - dy);
    exposure[i + width]     += light * (1 - dx) * dy;
    exposure[i + width + 1] += light * dx * dy;
  }

  function draw() {
    const size = min(width, height);
    const intensity = 2.3 * size / segments * min(1.48, max(.74, size / 620));
    const [flow, orbit, wave] = weights;
    const bend = sin(time + travel * 2.4), drift = sin(time * .82 + travel);
    let spark = 0;
    exposure.fill(0);

    // All modes project the same three bands. Each strand keeps its identity
    // when the visitor switches modes, including during a previous transition.
    for (const { band, offset, light, start } of lines) {
      const tilt = band * PI / 3 - .6 + .32 * bend - .51 * offset;
      const ct = cos(tilt), st = sin(tilt);
      // Each strand turns about the centre as the page moves past the stage.
      const angle = travel * (.56 + band * .14 + offset * .10);
      const axisX = cos(angle) * (1 - .18 * travel);
      const axisY = sin(angle) * (1 - .18 * travel);
      let prevX, prevY;
      for (let i = 0; i <= segments; i++) {
        const t = i / segments, u = 2 * PI * t;
        const c = cos(u), s = sin(u);
        let x = 0, y = 0, power = 0;

        if (flow) {
          const twist = 2 * u - .53 + band * .42 + .30 * bend;
          const radius = .82 + .17 * offset * cos(twist) + .089 * sin(2 * u + band * .45 + .55 * drift);
          const dx = radius * c + .015 * band;
          x += flow * dx;
          y += flow * (-.38 * dx + .39 * band - .24 * s + .18 * offset * sin(twist)
            + .084 * sin(2 * u + .4 * band + .6 * drift) - .035);
          power += flow * (.58 - .49 * s) * (.81 + .38 * cos(offset * 4 + u * 2 + time));
        }
        if (orbit) {
          const major = (.885 + .052 * cos(2 * u + band) + .024 * offset) * c;
          const minor = (.46 + .11 * offset) * s;
          x += orbit * (major * ct - minor * st);
          y += orbit * (major * st + minor * ct);
          power += orbit * (.59 + .43 * sin(u + band)) * (.68 + .37 * cos(offset * 4 + u * 2 + time));
        }
        if (wave) {
          const dx = (t - .5) * 2.1;
          const phase = 5 * dx + travel * 3 + time * 1.6 + .85 * band + .67 * offset;
          x += wave * dx;
          y += wave * (.4 * sin(phase) + .16 * offset + .22 * band - .23 * dx);
          power += wave * (.64 + .28 * cos(2 * phase + offset * 3)) * sin(PI * t) ** .8;
        }

        if (travel) {
          const rotated = axisX * x - axisY * y;
          y = axisY * x + axisX * y;
          x = rotated;
        }
        if (pointer.strength) {
          const dx = x - pointer.x, dy = y - pointer.y;
          const push = pointer.strength * exp(-9 * (dx * dx + dy * dy));
          x += (dx - .32 * dy) * push;
          y += (dy + .32 * dx) * push;
          power += .26 * push;
        }
        x = width / 2 + x * scaleX;
        y = height / 2 + y * scaleY;

        if (i > 0) {
          const dx = x - prevX, dy = y - prevY;
          const n = Math.ceil(max(Math.abs(dx), Math.abs(dy)) * 1.35) || 1;
          const energy = power * intensity * light / n;
          for (let k = 0; k < n; k++) point(x - dx * (k / n), y - dy * (k / n), energy);
          if (i % sparkSpacing === start) {
            const a = sparks[spark++], b = sparks[spark++];
            const radius = size * .058 * a * a;
            const angle = b * 90 + time;
            point(x + radius * cos(angle), y + radius * sin(angle), power * (.22 + b * b * 2));
          }
        }
        prevX = x;
        prevY = y;
      }
    }
    for (let i = 0; i < pixels.length; i++) {
      pixels[i] = palette[min(8191, exposure[i] * 512 | 0)];
    }
    context.putImageData(image, 0, 0);
  }

  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    const density = min(max(window.devicePixelRatio || 1, 1.25), 2, 1120 / max(w, h));
    if (width === Math.round(w * density) && height === Math.round(h * density)) return;
    width = canvas.width = Math.round(w * density);
    height = canvas.height = Math.round(h * density);
    scaleX = min(width * .427, height * .50);
    scaleY = min(height * .412, width * .42);
    exposure = new Float32Array(width * height);
    image = context.createImageData(width, height);
    pixels = new Uint32Array(image.data.buffer);
    draw();
  }

  function tick(now) {
    if (now - last >= 1000 / 40) {
      const dt = min(.06, (now - last) / 1000);
      last = now;
      time += dt * .56;
      const ease = 1 - exp(-dt * 9);
      const progress = motion.matches ? 0 : min(1, max(0, scrollY / innerHeight));
      travel += (progress - travel) * ease;
      for (const key of ['x', 'y', 'strength']) {
        pointer[key] += (target[key] - pointer[key]) * ease;
      }
      if (pointer.strength < .001) pointer.strength = 0;
      weights.forEach((value, i) => {
        const wanted = Number(i === mode);
        weights[i] = Math.abs(value - wanted) < .001 ? wanted : value + (wanted - value) * ease;
      });
      draw();
    }
    frame = requestAnimationFrame(tick);
  }

  function play() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    document.documentElement.classList.toggle('paused-motion', paused);
    pause.classList.toggle('paused', paused);
    pause.setAttribute('aria-label', paused ? 'Включить анимацию' : 'Пауза');
    document.querySelector('.console').classList.toggle('is-paused', paused);
    if (visible && !paused && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function select(index) {
    mode = index;
    try { sessionStorage.setItem('forma.shape', String(mode)); } catch {}
    controls.forEach((button, i) => button.setAttribute('aria-pressed', String(mode === i)));
    if (paused || !visible) {
      weights.forEach((_, i) => weights[i] = Number(mode === i));
      pointer.strength = 0;
      draw();
    }
  }
  function move(event) {
    if (paused) return;
    const box = stage.getBoundingClientRect();
    target.x = ((event.clientX - box.left) / box.width - .5) * width / scaleX;
    target.y = ((event.clientY - box.top) / box.height - .5) * height / scaleY;
    target.strength = 1;
    // A quick tap can end before the next frame. Keep the impulse and let it decay.
    if (event.type === 'pointerdown') Object.assign(pointer, target);
  }
  function release() { target.strength = 0 }

  controls.forEach(button => button.addEventListener('click', () => select(Number(button.dataset.shape))));
  pause.addEventListener('click', () => {
    paused = !paused;
    try { sessionStorage.setItem('forma.paused', String(paused)); } catch {}
    play();
  });
  motion.addEventListener('change', () => {
    paused = motion.matches;
    try { paused ||= sessionStorage.getItem('forma.paused') === 'true'; } catch {}
    play();
  });
  stage.addEventListener('pointermove', move);
  stage.addEventListener('pointerdown', move);
  for (const name of ['pointerleave', 'pointerup', 'pointercancel']) stage.addEventListener(name, release);
  document.addEventListener('visibilitychange', play);
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .1;
    play();
  }, { threshold: .1 }).observe(stage);
  new ResizeObserver(resize).observe(stage);
  document.querySelector('.console').hidden = false;
  resize();
  try {
    paused ||= sessionStorage.getItem('forma.paused') === 'true';
    const preferred = Number(sessionStorage.getItem('forma.shape'));
    if (controls[preferred]) select(preferred);
  } catch { /* Storage is optional. */ }
  stage.querySelector('.still').hidden = true;
  play();
})();
