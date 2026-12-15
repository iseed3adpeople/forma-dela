document.querySelector('form').onsubmit = async event => {
  event.preventDefault();
  const brief = buildBrief();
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
const questions = ['Что посетитель должен запомнить после вашего мероприятия?', 'Что сейчас приходится уточнять у клиента вручную?', 'Для какого события нужны открытки и что гости смогут менять?', 'Какую задачу вы хотите решить?'];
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

const pulse=byId('pulse'), result=byId('progress');
for(let i=0;i<24;i++){
  const ray=document.createElementNS('http://www.w3.org/2000/svg','rect');
  Object.entries({x:-5,y:-101,width:10,height:65,rx:5,transform:'rotate('+i*15+')'}).forEach(([k,v])=>ray.setAttribute(k,v));
  byId('rays').append(ray);
}
let timer, shown, best=Infinity;
function state(name,title){
  pulse.dataset.state=name;
  pulse.querySelector('strong').textContent=title;
}
function cancelRound(){
  if(['go','wait'].includes(pulse.dataset.state)){
    clearTimeout(timer);
    state('idle','Начать игру');
    result.textContent='Попытка прервана.';
  }
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelRound()});
window.addEventListener('blur',cancelRound);
function press(){
  if(pulse.dataset.state==='wait'){
    clearTimeout(timer);
    state('end','Попробовать снова');
    result.textContent='Слишком рано! Дождитесь вспышки.';
  }else if(pulse.dataset.state==='go'){
    const ms=Math.round(performance.now()-shown);
    best=Math.min(best,ms);
    state('end','Ещё раз');
    result.textContent='Реакция — '+ms+' мс. Лучшее время — '+best+' мс.';
  }else{
    state('wait','Ждите…');
    result.textContent='Нажмите, когда поле станет оранжевым.';
    timer=setTimeout(()=>{
      state('go','Жмите!');
      shown=performance.now();
    },1500+Math.random()*3000);
  }
}
pulse.onpointerdown=e=>{if(e.isPrimary && e.button===0){pulse.focus({preventScroll:true});press()}};
pulse.onkeydown=e=>{
  if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)press()}
};
pulse.onclick=e=>{if(e.detail===0)press()};

const canvas=byId('art'), ctx=canvas.getContext('2d');
const palettes=[
 ['#ffc185','#fff0bf','#ec7645','#ac3d29','#702c25','#351d1b'],
 ['#d3dfbe','#fff6cf','#91aa83','#507c63','#275446','#102d28'],
 ['#e7ded0','#f46233','#aaa197','#746f67','#474741','#1b1b19']
];
let seed=27;
function paint(){
  let n=seed;
  const rand=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
  const c=palettes[byId('palette').selectedIndex];
  ctx.fillStyle=c[0];ctx.fillRect(0,0,1500,1200);
  ctx.fillStyle=c[1];ctx.beginPath();ctx.arc(270+rand()*960,330,204,0,Math.PI*2);ctx.fill();
  for(let layer=0;layer<4;layer++){
    const peak=250+rand()*1000,phase=rand()*6.28;
    ctx.fillStyle=c[layer+2];ctx.beginPath();ctx.moveTo(0,1200);
    for(let x=0;x<=1500;x+=3){
      const ridge=layer<2?Math.min(295,Math.abs(x-peak)*.84):80;
      const y=275+layer*170+ridge+55*Math.sin(x/178+phase)+19*Math.sin(x/43+phase)+6*Math.sin(x/12)+rand()*8;
      ctx.lineTo(x,y);
    }
    ctx.lineTo(1500,1200);ctx.fill();
  }
  ctx.fillStyle='#ffefd5';ctx.globalAlpha=.13;
  for(let i=0;i<55000;i++)ctx.fillRect(rand()*1500,rand()*1200,2,2);
  ctx.globalAlpha=1;
  const title=byId('caption').value.trim();
  ctx.textAlign='center';ctx.font='560 112px Golos, sans-serif';
  const size=Math.min(112,112*1320/Math.max(1,ctx.measureText(title).width));
  ctx.font='560 '+size+'px Golos, sans-serif';
  ctx.fillText(title,750,1060,1320);
  canvas.setAttribute('aria-label','Горный пейзаж. '+title);
}
byId('caption').oninput=byId('palette').onchange=paint;
byId('shuffle').onclick=()=>{seed+=1973;paint()};
byId('save').onclick=()=>{
  const link=document.createElement('a');
  link.download='otkrytka.png';
  link.href=canvas.toDataURL('image/png');
  link.click();
};
paint();document.fonts.ready.then(paint);
document.querySelectorAll('[data-panel]').forEach(button => {
  button.onclick = event => {
    if (button.getAttribute('aria-pressed') === 'true') return;
    cancelRound();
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
function buildBrief(){
  const lines = [byId('direction').value, byId('task').value.trim(), 'Срок: ' + (byId('deadline').value.trim() || 'обсудим')];
  const brief = lines.join('\n');
  return brief;
}
byId('task').oninput = e => e.target.setCustomValidity(e.target.value.trim() ? '' : 'Опишите задачу');
byId('download').onclick = () => {
  if(!document.querySelector('form').reportValidity())return;
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([buildBrief()],{type:'text/plain;charset=utf-8'}));
  a.download='Бриф — Форма дела.txt';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),10000);
};
function menu(open){
  byId('burger').setAttribute('aria-expanded',String(open));
  byId('menu').classList.toggle('open',open);
}
document.addEventListener('click',e=>menu(e.target.closest('#burger') && !byId('menu').classList.contains('open') ? true:false));
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
document.querySelector('form').addEventListener('input',()=>{
  byId('feedback').textContent='';
  byId('manual').hidden=true;
});
