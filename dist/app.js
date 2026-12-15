if(location.hash==='#case')location.replace('projects.html');
const byId=id=>document.getElementById(id);
const form=document.querySelector('form');
const brief=byId('brief');
function openBrief(){
  brief.open=true;
  brief.scrollIntoView();
}
document.querySelector('nav a[href="#brief"]').onclick=openBrief;
if(location.hash==='#brief')openBrief();
window.addEventListener('hashchange',()=>{if(location.hash==='#brief')openBrief()});
function buildBrief(){
  return ['Задача — '+byId('task').value.trim(),
    'Площадка — '+(byId('place').value.trim()||'обсудим'),
    'Срок — '+(byId('deadline').value.trim()||'обсудим')].join('\n');
}
form.onsubmit=async event=>{
  event.preventDefault();
  const text=buildBrief();
  const manual=byId('manual');
  try{
    await navigator.clipboard.writeText(text);
    manual.hidden=true;
    byId('feedback').textContent='Бриф скопирован.';
  }catch{
    manual.hidden=false;
    manual.value=text;
    manual.select();
    byId('feedback').textContent='Скопируйте выделенный текст.';
  }
};
byId('task').oninput=e=>e.target.setCustomValidity(e.target.value.trim()?'':'Опишите задачу');
byId('download').onclick=()=>{
  if(!form.reportValidity())return;
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([buildBrief()],{type:'text/plain;charset=utf-8'}));
  a.download='Бриф — Форма дела.txt';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),10000);
};
form.oninput=()=>{
  byId('feedback').textContent='';
  byId('manual').hidden=true;
};
