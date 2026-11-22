document.querySelector('form').onsubmit = async event => {
  event.preventDefault();
  const lines = [byId('direction').value, byId('task').value.trim(), 'Срок: ' + (byId('deadline').value.trim() || 'обсудим')];
  const brief = lines.join('\n');
  const manual = byId('manual');
  try {
    await navigator.clipboard.writeText(brief);
    manual.hidden = true;
    byId('feedback').textContent = 'Бриф скопирован.';
  } catch {
    manual.hidden = false;
    manual.value = brief;
    manual.select();
    byId('feedback').textContent = 'Выделенный бриф готов к копированию.';
  }
};
const byId = id => document.getElementById(id);
const questions = ['Что посетитель должен запомнить после вашего мероприятия?', 'Что сейчас приходится уточнять у клиента вручную?', 'Какую задачу вы хотите решить?'];
function updateQuestion() {
  byId('question').textContent = questions[byId('direction').selectedIndex];
}
byId('direction').onchange = updateQuestion;
document.querySelectorAll('[data-brief]').forEach(link => {
  link.addEventListener('click', () => {
    byId('direction').selectedIndex = Number(link.dataset.brief);
    updateQuestion();
  });
});
const day = byId('day');
const hours = byId('hours');
const times = byId('times');
const request = byId('request');
const suggested = byId('suggested');
suggested.onclick = () => {
  selectedStart = Number(suggested.value);
  renderBooking();
  times.querySelector('[aria-pressed=true]').focus();
};
const starts = Array.from({length: 8}, (_, i) => i + 10);
const busyByDay = [[12, 15], [11, 16], [13, 14], [10, 15], [12, 16], [11, 15], [12, 14]];
const moscowDate = new Intl.DateTimeFormat('sv-SE', {timeZone:'Europe/Moscow'}).format(new Date());
const firstDay = new Date(moscowDate + 'T12:00:00Z');
const dateLabel = new Intl.DateTimeFormat('ru-RU', {weekday:'short', day:'numeric', month:'long', timeZone:'UTC'});
for (let i = 0; i < busyByDay.length; i++) {
  const date = new Date(firstDay);
  date.setUTCDate(date.getUTCDate() + i + 1);
  day.add(new Option(dateLabel.format(date), String(i)));
}
let selectedStart = 14;
const timeLabel = hour => hour + ':00';
function renderBooking() {
  const duration = Number(hours.value);
  const busy = busyByDay[Number(day.value)];
  const available = start => start + duration <= 18 && !busy.some(hour => hour >= start && hour < start + duration);
  const valid = available(selectedStart);
  for (const button of times.children) {
    const start = Number(button.value);
    button.disabled = !available(start);
    button.setAttribute('aria-pressed', String(start === selectedStart && valid));
  }
  const end = selectedStart + duration;
  const price = (duration * 2000).toLocaleString('ru-RU') + ' ₽';
  const interval = timeLabel(selectedStart) + '–' + timeLabel(end);
  let message = interval;
  suggested.hidden = true;
  if (!valid) {
    const conflict = busy.find(hour => hour >= selectedStart && hour < end);
    const next = starts.find(start => start >= selectedStart && available(start));
    message = conflict !== undefined ? 'В ' + timeLabel(conflict) + ' зал занят.' : 'Зал закрывается в 18:00.';
    if (next !== undefined) {
      suggested.value = next;
      suggested.textContent = 'Выбрать ' + timeLabel(next);
      suggested.hidden = false;
    } else {
      message += ' Выберите более раннее время или другую дату.';
    }
  }
  byId('availability').textContent = message;
  byId('appointment').textContent = day.selectedOptions[0].text + ' · ' + interval + ' МСК';
  byId('amount').textContent = price;
  byId('price').textContent = price;
  byId('summary').hidden = true;
  request.setAttribute('aria-expanded', 'false');
  request.disabled = !valid;
}
for (const start of starts) {
  const button = document.createElement('button');
  button.type = 'button';
  button.value = start;
  button.textContent = timeLabel(start);
  button.onclick = () => { selectedStart = start; renderBooking(); };
  times.append(button);
}
day.onchange = hours.onchange = renderBooking;
request.onclick = event => {
  const summary = byId('summary');
  summary.hidden = !summary.hidden;
  request.setAttribute('aria-expanded', String(!summary.hidden));
  summary.classList.toggle('soft-enter', !summary.hidden && event.detail > 0);
};
renderBooking();

const canvas = byId('art');
const ctx = canvas.getContext('2d');
const {width, height} = canvas;
function layer() {
  const surface = document.createElement('canvas');
  surface.width = width;
  surface.height = height;
  return surface;
}
const ink = layer();
const mask = ink.getContext('2d');
const lettering = layer();
const face = lettering.getContext('2d');
const waves = layer();
const paper = waves.getContext('2d');
paper.fillStyle = '#ebeae4';
paper.fillRect(0, 0, width, height);
paper.strokeStyle = '#242522';
paper.lineWidth = 3;
for (let y = -120; y < height + 120; y += 9) {
  paper.beginPath();
  for (let x = 0; x <= width; x += 5) {
    paper.lineTo(x, y + 60*Math.sin(x/95+y/100) + 44*Math.cos(x/126-y/140));
  }
  paper.stroke();
}
let last = null;
let sample = 0;
function paint(point) {
  face.globalCompositeOperation = 'source-over';
  face.fillStyle = '#1b1c1a';
  face.fillRect(0,0,width,height);
  face.fillStyle = '#f4f3ee';
  face.font = '28px Golos, sans-serif';
  face.fillText('Фестиваль звука', 45, 62);
  face.fillRect(45, 89, width-90, 2);
  face.font = '800 432px Golos, sans-serif';
  const letters = [...'ШУМ'];
  const widths = letters.map(letter => face.measureText(letter).width);
  const scale = (width - 76) / widths.reduce((sum, value) => sum + value, 0);
  let left = 38;
  letters.forEach((letter, i) => {
    const size = widths[i] * scale;
    const offset = point ? left + size/2 - point.x : 0;
    const drift = point ? Math.sign(offset) * 20 * Math.max(0,1-Math.abs(offset)/260) : 0;
    face.save();
    face.translate(left + drift, 493);
    face.scale(scale, 1);
    face.fillText(letter, 0, 0);
    face.restore();
    left += size;
  });
  face.globalCompositeOperation = 'destination-out';
  face.drawImage(ink,0,0);
  ctx.drawImage(waves,0,0);
  ctx.drawImage(lettering,0,0);
}
function mark(a,b) {
  byId('posterHint').hidden = true;
  byId('save').hidden = false;
  byId('clear').hidden = false;
  mask.lineWidth = 84;
  mask.lineCap = 'round';
  mask.beginPath();
  mask.moveTo(a.x,a.y);
  mask.lineTo(b.x+.01,b.y);
  mask.stroke();
}
function locationOnPoster(event) {
  const box = canvas.getBoundingClientRect();
  return {x:(event.clientX-box.left)*width/box.width,y:(event.clientY-box.top)*height/box.height};
}
canvas.onpointerdown = event => {
  if (!event.isPrimary) return;
  canvas.setPointerCapture(event.pointerId);
  last = locationOnPoster(event);
  mark(last,last);
  paint(last);
};
canvas.onpointermove = event => {
  if (!last || !canvas.hasPointerCapture(event.pointerId)) return;
  const next = locationOnPoster(event);
  mark(last,next);
  last = next;
  paint(next);
};
canvas.onlostpointercapture = () => {last = null;paint();};
byId('stroke').onclick = () => {
  const y = 225 + (sample++ % 3)*90;
  for (let x = 70; x < 755; x += 5) {
    mark({x,y:y+75*Math.sin(x/125)}, {x:x+5,y:y+75*Math.sin((x+5)/125)});
  }
  paint();
};
byId('clear').onclick = () => {
  mask.clearRect(0, 0, width, height);
  sample = 0;
  paint();
  byId('posterHint').hidden = false;
  byId('save').hidden = byId('clear').hidden = true;
};
byId('save').onclick = () => {
  const link = document.createElement('a');
  link.download = 'shum-poster.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
};
paint();

document.fonts.ready.then(() => paint());
document.querySelectorAll('[data-panel]').forEach(button => {
  button.onclick = event => {
    if (button.getAttribute('aria-pressed') === 'true') return;
    document.querySelector('.examples').dataset.active = button.dataset.panel;
    document.querySelectorAll('[data-panel]').forEach(tab => {
      tab.setAttribute('aria-pressed', String(tab === button));
      byId(tab.dataset.panel).classList.remove('panel-enter');
    });
    if (event.detail > 0) byId(button.dataset.panel).classList.add('panel-enter');
  };
});

if (new URLSearchParams(location.search).get('service') === 'event') {
  byId('direction').selectedIndex = 0;
  updateQuestion();
}

const scrollMotion = matchMedia('(prefers-reduced-motion: no-preference)');
if ('IntersectionObserver' in window && scrollMotion.matches) {
  const sections = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      sections.unobserve(target);
      target.classList.remove('section-pending');
      if (scrollMotion.matches && !target.matches(':target, :focus-within')) {
        target.classList.add('section-enter');
      }
    }
  }, {rootMargin: '0px 0px -42px 0px'});
  const blocks = document.querySelectorAll('.tabs, .examples .preview, .examples .copy, #case, #brief');
  for (const block of blocks) {
    block.classList.add('section-pending');
    block.addEventListener('animationend', event => {
      if (event.target === block && event.animationName === 'scroll-enter') {
        block.classList.remove('section-enter');
      }
    });
    block.addEventListener('focusin', () => {
      sections.unobserve(block);
      block.classList.remove('section-pending', 'section-enter');
    }, {once: true});
    sections.observe(block);
  }
}
