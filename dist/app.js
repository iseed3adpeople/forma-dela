(() => {
  const header = document.querySelector('header');
  const menu = header.querySelector('.menu');
  const expanded = () => menu.getAttribute('aria-expanded') === 'true';
  const closeMenu = () => menu.setAttribute('aria-expanded', 'false');

  menu.hidden = false;
  menu.addEventListener('click', () => menu.setAttribute('aria-expanded', String(!expanded())));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target) && expanded()) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && expanded()) {
      closeMenu();
      menu.focus();
    }
  });
  header.addEventListener('focusout', event => {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) closeMenu();
  });

  const brief = document.querySelector('#brief');
  if (!brief) return;

  function showBrief() {
    brief.open = true;
    brief.querySelector('summary').focus({ preventScroll: true });
    brief.scrollIntoView();
  }
  function followHash() {
    if (location.hash === '#case') location.replace('projects.html');
    if (location.hash === '#brief' && !brief.open) showBrief();
  }
  header.querySelector('[href="#brief"]').addEventListener('click', showBrief);
  window.addEventListener('hashchange', followHash);
  followHash();

  const form = brief.querySelector('form');
  const task = form.querySelector('#task');
  const place = form.querySelector('#place');
  const deadline = form.querySelector('#deadline');
  const feedback = form.querySelector('#feedback');
  const manual = form.querySelector('#manual');

  function buildBrief() {
    return [
      'Задача — ' + task.value.trim(),
      'Площадка — ' + (place.value.trim() || 'обсудим'),
      'Срок — ' + (deadline.value.trim() || 'обсудим')
    ].join('\n');
  }

  form.addEventListener('input', () => {
    task.setCustomValidity(task.value.trim() ? '' : 'Опишите задачу');
    feedback.textContent = '';
    manual.hidden = true;
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const text = buildBrief();
    try {
      await navigator.clipboard.writeText(text);
      manual.hidden = true;
      feedback.textContent = 'Бриф скопирован';
    } catch {
      feedback.textContent = 'Скопируйте выделенный текст';
      manual.hidden = false;
      manual.value = text;
      manual.focus();
      manual.select();
    }
  });

  form.querySelector('#download').addEventListener('click', () => {
    if (!form.reportValidity()) return;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([buildBrief()], { type: 'text/plain;charset=utf-8' }));
    link.download = 'Бриф — Форма дела.txt';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  });
})();
