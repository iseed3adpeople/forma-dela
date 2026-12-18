(() => {
  const canvas = document.getElementById('volcano');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // The mountain is a three-part print. A fixed seed keeps its relief consistent.
  let seed = 104729;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const { width, height } = canvas;
  const { abs, sin, cos, max, min } = Math;

  ctx.fillStyle = '#eb5026';
  ctx.beginPath();
  ctx.arc(552, 422, 316, 0, Math.PI * 2);
  ctx.fill();

  function elevation(x) {
    const d = max(0, abs(x - 432) - 48);
    return 345 + (d ** .8) * 2.9 + 12 * sin(x / 37) + 6 * cos(x / 13) + 3 * sin(x / 5);
  }
  for (let x = 0; x < width; x++) {
    // Two narrow gaps in the print, echoing the original cover.
    if (x === 276 || x === 712) {
      ctx.clearRect(x, 0, 12, height);
      x += 11;
      continue;
    }
    const offset = x < 276 ? 64 : x < 712 ? 0 : 44;
    const top = elevation(x) + offset;
    ctx.clearRect(x, top, 1, height);
    for (let y = top; y < height; y += 1.6) {
      const t = (x - 432) / (y - offset - 154);
      const u = t * 90 + sin(y * .025 + t * 7) * 1.5 + cos(y * .063) * .32;
      const ridge = cos(u * .28) + .47 * sin(u) + .38 * cos(u * 2.35);
      const snow = y - top < 128 + 72 * ridge && t < .25;
      let shade = .2 - .18 * Math.tanh(t * 4) + .16 * ridge;
      if (snow) shade += .28;
      if (y - top < 5) shade = .95;
      if (y > 822 + offset + 64 * sin(x / 225) + 18 * cos(x / 50)) shade = .24 + .12 * sin(x * .14);
      const fade = min(1, (height - y) / 280, (1060 - x) / 300);
      if (rand() > shade * fade) continue;
      ctx.fillStyle = t > .2 && rand() < .46 ? '#d74c2a' : snow ? '#e5e2dc' : '#9a9897';
      const size = .8 + rand() * 1.6;
      ctx.fillRect(x + rand() * 2, y + rand() * 3, size, size);
    }
  }
})();
