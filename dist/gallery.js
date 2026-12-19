(() => {
  const dialog = document.querySelector('#gallery');
  if (!dialog.showModal) return;
  const screens = [...document.querySelectorAll('.step img')];
  const [close, prev, zoom, next] = dialog.querySelectorAll('button');
  const frame = dialog.querySelector('.frame');
  const preview = frame.querySelector('img');
  let current = 0;

  function setZoom(active) {
    frame.classList.toggle('large', active);
    zoom.textContent = active ? 'Уместить' : 'Увеличить';
    zoom.setAttribute('aria-label', active ? 'Уместить изображение. Стрелки перемещают увеличенный снимок' : 'Увеличить');
    frame.scrollLeft = (frame.scrollWidth - frame.clientWidth) / 2;
    frame.scrollTop = (frame.scrollHeight - frame.clientHeight) / 2;
  }

  function show(index) {
    current = (index + screens.length) % screens.length;
    const screen = screens[current];
    preview.src = screen.src;
    preview.alt = screen.alt;
    const title = screen.closest('.step').querySelector('h2').textContent;
    dialog.querySelector('#slide').textContent = (current + 1) + ' / ' + screens.length + '　' + title;
    setZoom(false);
  }

  screens.forEach((screen, index) => {
    const trigger = document.createElement('button');
    trigger.className = 'enlarge';
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-label', 'Увеличить снимок. ' + screen.alt);
    trigger.innerHTML = '<span><svg viewBox="0 0 18 18" aria-hidden="true"><path d="M2 7V2h5m4 0h5v5m0 4v5h-5m-4 0H2v-5"/></svg>Увеличить снимок</span>';
    screen.replaceWith(trigger);
    trigger.prepend(screen);
    trigger.onclick = () => {
      show(index);
      dialog.showModal();
    };
  });
  close.onclick = () => dialog.close();
  prev.onclick = () => show(current - 1);
  next.onclick = () => show(current + 1);
  zoom.onclick = () => setZoom(!frame.classList.contains('large'));
  preview.onclick = zoom.onclick;
  dialog.onkeydown = event => {
    if (frame.classList.contains('large')) {
      const offsets = { ArrowLeft: [-80,0], ArrowRight: [80,0], ArrowUp: [0,-80], ArrowDown: [0,80] };
      const delta = offsets[event.key];
      if (delta) {
        event.preventDefault();
        frame.scrollBy(...delta);
      }
      return;
    }
    if (event.key === 'ArrowRight') next.click();
    if (event.key === 'ArrowLeft') prev.click();
  };
  dialog.onclick = event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  };
})();
