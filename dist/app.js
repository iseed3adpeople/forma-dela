(() => {
  const header = document.querySelector('header');
  const menu = header.querySelector('.menu');
  const expanded = () => menu.getAttribute('aria-expanded') === 'true';
  const closeMenu = () => menu.setAttribute('aria-expanded', 'false');
  window.addEventListener('pagehide', closeMenu);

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

  const summary = brief.querySelector('summary');
  const focusSummary = () => summary.focus({ preventScroll: true });
  header.querySelector('[href="#brief"]').addEventListener('click', event => {
    if (!event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey) showBrief();
  });
  function showBrief() {
    brief.open = true;
    focusSummary();
    brief.scrollIntoView();
  }
  function followHash() {
    if (location.hash === '#case') location.replace('projects.html');
    if (location.hash === '#brief') showBrief();
  }
  window.addEventListener('pageshow', event => {
    if (!event.persisted && location.hash === '#brief') {
      requestAnimationFrame(() => {
        if (document.activeElement === document.body) focusSummary();
      });
    }
  });
  brief.addEventListener('toggle', () => {
    if (!brief.open && location.hash === '#brief') {
      history.replaceState(null, '', location.pathname + location.search);
    }
  });
  window.addEventListener('hashchange', followHash);
  followHash();

  const form = brief.querySelector('form');
  const task = form.querySelector('#task');
  const place = form.querySelector('#place');
  const deadline = form.querySelector('#deadline');
  const feedback = form.querySelector('#feedback');
  const manual = form.querySelector('#manual');

  const reply = form.querySelector('#reply');
  const replyError = form.querySelector('#reply-error');
  const sample = form.querySelector('#sample');
  const question = form.querySelector('#question');
  const examples = brief.querySelector('#examples');
  const kinds = [...examples.querySelectorAll('button')];
  const options = [
    ['Сайт', 'Какие разделы или функции нужны?', 'Например, каталог и форма заявки', 'Разделы и функции',
      'Нужен сайт для мастерской. Хотим показать работы и принимать заявки на расчёт стоимости.'],
    ['Приложение', 'На каких устройствах будут работать?', 'Например, на iPhone и Android', 'Устройства',
      'Нужно приложение для записи на занятия. Клиенты смогут выбрать время и перенести запись.'],
    ['Игра', 'Где и как будут играть?', 'Например, по очереди на сенсорном стенде', 'Формат игры',
      'Нужна игра для выставочного стенда. Гости собирают пазл за минуту и узнают факт о продукте.'],
    ['', 'Где это будет работать?', 'Например, в браузере или на стенде', 'Площадка',
      'Хотим упростить запись в студию. Сейчас посетителям приходится звонить, чтобы узнать свободное время.']
  ];
  const unknown = options.length - 1;
  let kind = unknown;
  let answers = options.map(() => '');

  function buildBrief() {
    const [name, , , label] = options[kind];
    return [
      name && 'Проект — ' + name,
      'Задача — ' + task.value.trim(),
      label + ' — ' + (place.value.trim() || 'обсудим'),
      'Срок — ' + (deadline.value.trim() || 'обсудим'),
      reply.value.trim() && 'Для ответа — ' + reply.value.trim()
    ].filter(Boolean).join('\n');
  }

  const contact = form.querySelector('#contact');
  const instructions = form.querySelector('#instructions');
  // Optional manual handoff only. See BRIEF.md before enabling delivery.
  const email = document.querySelector('meta[name="studio-email"]').content.trim();
  const emailLink = document.createElement('a');
  const configured = /^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email);
  const subject = encodeURIComponent('Бриф для студии «Форма дела»');
  if (configured) {
    delete contact.dataset.placeholder;
    emailLink.textContent = email;
    contact.replaceChildren('Почта студии — ', emailLink);
    instructions.textContent = 'Нажмите на адрес, чтобы открыть письмо с брифом. Проверьте текст и отправьте письмо в почтовом приложении.';
  }

  const share = form.querySelector('#share');
  share.hidden = typeof navigator.share !== 'function';
  let revision = 0;
  share.addEventListener('click', async () => {
    if (!form.reportValidity()) return;
    const id = ++revision;
    feedback.textContent = '';
    manual.hidden = true;
    try {
      await navigator.share({ title: 'Бриф для студии «Форма дела»', text: buildBrief() });
    } catch (error) {
      if (id !== revision) return;
      feedback.textContent = error.name === 'AbortError'
        ? 'Выбор получателя отменён. Бриф остался в форме.'
        : 'Не удалось открыть меню. Скопируйте бриф или скачайте TXT.';
    }
  });

  // Keep the next step visible when the action sits near the viewport edge.
  new MutationObserver(() => {
    if (feedback.textContent && manual.hidden) {
      feedback.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
  }).observe(feedback, { childList: true });

  const review = form.querySelector('#review');
  const toggle = review.querySelector('button');
  const message = review.querySelector('#message');
  toggle.addEventListener('click', () => {
    message.hidden = !message.hidden;
    toggle.setAttribute('aria-expanded', String(!message.hidden));
  });

  const error = form.querySelector('#task-error');
  for (const [field, hint] of [[task, error], [reply, replyError]]) {
    field.addEventListener('invalid', event => {
      event.preventDefault();
      hint.hidden = false;
      field.setAttribute('aria-invalid', 'true');
      if (field === task || task.validity.valid) {
        field.focus();
        field.scrollIntoView({ block: 'center', behavior: 'instant' });
      }
    });
  }

  const draft = form.querySelector('.draft');
  const saved = form.querySelector('#saved');
  const key = 'forma.brief.v1';

  function setKind(index) {
    kind = index;
    const [, prompt, example] = options[kind];
    question.textContent = prompt;
    place.placeholder = example;
    place.value = answers[kind];
    kinds.forEach((button, i) => button.setAttribute('aria-pressed', String(i === kind)));
  }

  function update() {
    revision++;
    answers[kind] = place.value;
    const address = reply.value.trim();
    const validAddress = !address || /^@[a-z0-9_]{5,32}$/i.test(address) ||
      /^[^\s@.]+(?:\.[^\s@.]+)*@(?:[a-zа-яё0-9](?:[a-zа-яё0-9-]*[a-zа-яё0-9])?\.)+[a-zа-яё]{2,}$/i.test(address);
    task.setCustomValidity(task.value.trim() ? '' : 'Опишите задачу');
    reply.setCustomValidity(validAddress ? '' : replyError.textContent);
    for (const [field, hint] of [[task, error], [reply, replyError]]) {
      if (field.validity.valid || !field.value) {
        hint.hidden = true;
        field.removeAttribute('aria-invalid');
      }
    }
    const text = buildBrief();
    if (configured) {
      const body = task.value.trim() && validAddress ? '&body=' + encodeURIComponent(text) : '';
      emailLink.href = 'mailto:' + email + '?subject=' + subject + body;
    }
    sample.hidden = Boolean(task.value.trim());
    review.hidden = !task.value.trim();
    message.textContent = review.hidden ? '' : text;
    if (review.hidden) {
      message.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
    }
    draft.hidden = kind === unknown && !answers.some(Boolean) && !task.value && !deadline.value && !reply.value;
    let status = 'Черновик сохранён в этой вкладке';
    try {
      if (draft.hidden) sessionStorage.removeItem(key);
      else sessionStorage.setItem(key, JSON.stringify({
        kind, answers, task: task.value, deadline: deadline.value, reply: reply.value
      }));
    } catch {
      status = 'Автосохранение недоступно';
    }
    if (saved.textContent !== status) saved.textContent = status;
    feedback.textContent = '';
    manual.hidden = true;
    manual.value = '';
  }

  function reset() {
    form.reset();
    answers = options.map(() => '');
    setKind(unknown);
  }

  function restore(fromHistory = false) {
    try {
      const value = JSON.parse(sessionStorage.getItem(key));
      if (fromHistory && !value) reset();
      if (Array.isArray(value)) {
        // Preserve three-field drafts created by the previous brief.
        [task.value, answers[unknown], deadline.value] = value;
        setKind(unknown);
      } else if (value && Number.isInteger(value.kind) && options[value.kind] &&
          Array.isArray(value.answers) && value.answers.length === options.length) {
        answers = value.answers;
        task.value = value.task;
        deadline.value = value.deadline;
        reply.value = value.reply;
        setKind(value.kind);
      }
    } catch { /* The form remains usable without browser storage. */ }
    update();
  }

  examples.hidden = false;
  setKind(unknown);
  restore();
  window.addEventListener('pageshow', event => {
    if (event.persisted) restore(true);
  });
  form.addEventListener('input', update);
  kinds.forEach((button, i) => button.addEventListener('click', () => {
    if (i === kind) return;
    if (task.value === options[kind][4]) task.value = options[i][4];
    setKind(i);
    update();
  }));
  sample.addEventListener('click', () => {
    task.value = options[kind][4];
    update();
    task.focus();
    task.setSelectionRange(task.value.length, task.value.length);
  });
  form.querySelector('#clear').addEventListener('click', () => {
    if (!confirm('Очистить бриф вместе с контактом и ответами для всех типов проектов?')) return;
    reset();
    update();
    task.focus();
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const id = ++revision;
    const text = buildBrief();
    feedback.textContent = '';
    try {
      await navigator.clipboard.writeText(text);
      if (id !== revision) return;
      manual.hidden = true;
      feedback.textContent = configured
        ? 'Бриф скопирован. Вставьте его в письмо на ' + email + ' и отправьте.'
        : 'Бриф скопирован, но не отправлен. Вставьте текст в переписку со студией или сохраните TXT.';
    } catch {
      if (id !== revision) return;
      feedback.textContent = configured
        ? 'Скопируйте выделенный текст вручную и отправьте на ' + email + '.'
        : 'Скопируйте выделенный текст вручную и вставьте в чат со студией. Если чата нет, скачайте TXT.';
      manual.hidden = false;
      manual.value = text;
      manual.focus();
      manual.select();
    }
  });

  form.querySelector('#download').addEventListener('click', () => {
    if (!form.reportValidity()) return;
    revision++;
    manual.hidden = true;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([buildBrief()], { type: 'text/plain;charset=utf-8' }));
    link.download = 'Бриф — Форма дела.txt';
    link.click();
    feedback.textContent = configured
      ? 'Прикрепите скачанный файл к письму на ' + email + '.'
      : 'Файл подготовлен. Сайт ничего не отправил. Прикрепите TXT к сообщению или сохраните на будущее.';
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  });
  form.hidden = false;
})();
