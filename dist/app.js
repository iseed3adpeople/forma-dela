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

// A stippled relief printed in three slightly offset sections.
function landscape(){
  const ctx=byId('volcano').getContext('2d');
  let seed=104729;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const ridge=x=>Math.abs(x-725);
  function elevation(x){
    const d=ridge(x);
    return 222+Math.pow(Math.max(0,d-55),.78)*3.65+9*Math.sin(x/22)+4*Math.cos(x/8)+12*Math.sin(x/59);
  }
  ctx.fillStyle='#d9441c';
  ctx.beginPath();ctx.arc(1030,322,235,0,Math.PI*2);ctx.fill();
  for(let pass=0;pass<2;pass++)for(let x=0;x<1500;x++){
    if((x>485&&x<501)||(x>963&&x<979)){
      ctx.clearRect(x,0,1,1050);
      continue;
    }
    const offset=x<500?52:x<975?0:80;
    const top=elevation(x)+offset;
    if(pass===0){ctx.clearRect(x,top,1,1050);continue;}
    for(let y=top;y<1030;y+=1.8){
      const h=y-top;
      const t=(x-725)/(y-offset-75);
      const u=t*70+Math.sin(y*.025+t*7)*1.5+Math.cos(y*.063)*.32;
      const snow=Math.cos(u*.28)+.47*Math.sin(u)+.38*Math.cos(u*2.35);
      let shade=.37+.24*Math.tanh(t*4)+.17*snow;
      if(h<105+70*snow && t<.24)shade*=.24;
      if(h<5)shade=.8;
      if(y>740+offset+70*Math.sin(x/225)+18*Math.cos(x/50))shade=.77+.14*Math.sin(x*.14);
      const fade=Math.min(1,(1030-y)/210,x/145,(1500-x)/145);
      if(rand()>shade*fade)continue;
      ctx.fillStyle=rand()<.95?'#163e31':'#a03b22';
      const size=.8+rand()*1.7;
      ctx.fillRect(x+rand()*3,y+rand()*4,size,size);
    }
  }
}
landscape();
