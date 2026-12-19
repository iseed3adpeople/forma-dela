const { chromium }=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const serve=require('./server.cjs');
const widths=[[320,568],[360,740],[375,667],[390,844],[412,915],[480,800],[540,800],[667,375],[760,920],[768,1024],[768,900],[820,1180],[844,390],[960,768],[992,720],[1024,768],[1120,840],[1200,820],[1280,720],[1366,768],[1440,900],[1600,900],[1920,1080],[2560,1440]];
const errors=[];
function check(condition,label) { if (!condition) errors.push(label); }
function track(page){
  page.setDefaultTimeout(5000);
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text())});
  page.on('request',req=>{if(!req.url().startsWith('http://127.0.0.1:')&&!req.url().startsWith('blob:'))errors.push('External resource '+req.url())});
  page.on('response',res=>{if(res.status()>=400)errors.push('HTTP: '+res.status()+' '+res.url())});
}
async function inspectLayout(browser,url){
  const page=await browser.newPage({reducedMotion:'reduce'});
  track(page);
  for(const name of ['index','projects','iskra-kamchatki','prosvet','light-room']){
    await page.goto(url+name+'.html');
    await page.evaluate(async()=>{ await document.fonts.ready; await Promise.all([...document.images].map(img=>img.decode()));});
    const wrap=[];
    for(const [width,height] of widths){
      await page.setViewportSize({width,height});
      const issues=await page.evaluate(()=>{
        const $=s=>document.querySelector(s), b=el=>el.getBoundingClientRect();
        const results=[];
        if(document.documentElement.scrollWidth>innerWidth)results.push('overflow '+document.documentElement.scrollWidth);
        if(!document.fonts.check('16px Golos'))results.push('font');
        const title=$('h1'),r=b(title);
        if(r.right>innerWidth-8)results.push('title too far right '+r.right);
        if($('#light')){
          if(r.bottom>b($('#light')).top+8&&r.top<b($('#light')).bottom&&r.right>b($('#light')).left+b($('#light')).width*.04)results.push('check headline '+Math.round(r.right-b($('#light')).left));
          const hint=$('.hint');
          if(!$('.scenes [aria-pressed=true]')||!b(hint).height||!b($('.stopped')).height)results.push('reduced motion');
          if(b($('#pause')).right>innerWidth-8)results.push('pause clipped');
          $('details').open=true;
          if(document.documentElement.scrollWidth>innerWidth)results.push('open form overflow');
          if(b($('#manual')).width>0)results.push('hidden field');
          $('details').open=false;
        }
        for(const target of document.querySelectorAll('a,button,summary,h1,h2,input,textarea,.intro,nav')){
          const box=b(target);
          if(box.width===0||!box.height)continue;
          if(box.x<-1||box.right>innerWidth+1)results.push(target.tagName+': '+target.className+' outside viewport');
          if(target.scrollWidth>target.clientWidth+4 && target.clientWidth)results.push(target.tagName+': '+target.className+' body clipped');
        }
        return {results,lines:Math.round((r.height-parseFloat(getComputedStyle(title).paddingBlockStart)-parseFloat(getComputedStyle(title).paddingBlockEnd))/parseFloat(getComputedStyle(title).lineHeight))};
      });
      if(issues.results.length)errors.push(name+' '+width+'x'+height+' '+issues.results.join(', '));
      if(issues.lines!==(name==='index'?3:1))wrap.push(width);
    }
    console.log(name, widths.length, 'viewports, alternative title wrap',wrap);
  }
  await page.close();
}
async function actions(browser,url,mobile){
  const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:900},isMobile:mobile,hasTouch:mobile, reducedMotion:'no-preference',acceptDownloads:true});
  track(p);
  await p.addInitScript(()=>{
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{
      if(window.deny)throw Error('no permission');
      window.copied=text;
    }}});
  });
  const click=selector=>mobile?p.locator(selector).tap():p.locator(selector).click();
  const hash=()=>p.locator('#light').evaluate(c=>{
    const pix=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    let key=0;for(let i=0;i<pix.length;i+=116)key=(Math.imul(key,17)+pix[i])|0;
    return key;
  });
  const hidden=()=>p.locator('#manual').isHidden();
  const pause=p.locator('#pause');
  await p.goto(url);
  const a=await hash();
  await p.waitForTimeout(140);
  assert.notEqual(a,await hash(),'animation runs');
  assert.ok(await p.locator(mobile?'.touch':'.mouse').isVisible());
  if(mobile){
    await click('.menu');
    assert.ok(await p.locator('nav').isVisible());
    await p.keyboard.press('Escape');
    assert.ok(await p.locator('nav').isHidden());
    await click('.menu');
    await p.touchscreen.tap(188,316);
    assert.ok(await p.locator('nav').isHidden());
    await p.locator('#light').tap();
  }else{
    await p.locator('#light').hover();
  }
  await click('#pause');
  assert.equal(await pause.getAttribute('aria-label'),'Включить анимацию');
  const current=await hash();
  await p.waitForTimeout(150);
  assert.equal(current,await hash(),'pause stable');
  const shapes=new Set();
  for (const n of [1,2,0]) {
    const sel='[data-shape="'+n+'"]';
    await click(sel);
    assert.equal(await p.locator(sel).getAttribute('aria-pressed'),'true');
    assert.equal(await p.locator('.scenes [aria-pressed=true]').count(),1);
    shapes.add(await hash());
  }
  assert.equal(shapes.size,3,'shape changes on pause');
  await click('#pause');
  assert.equal(await pause.getAttribute('aria-label'),'Пауза');
  await click('[data-shape="1"]');
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.locator('#pause.paused').waitFor();
  assert.ok(await p.locator('.stopped').isVisible());
  await click('.pitch a');
  await p.waitForURL('**/projects.html');
  await click('.cover');
  await p.waitForURL('**/iskra-kamchatki.html');
  assert.equal(await p.locator('.step img').count(),3);
  assert.ok(await p.evaluate(()=>Array.from(document.querySelectorAll('.step img')).every(i=>i.complete && i.naturalWidth===1440)));
  await click('.back');
  await p.waitForURL('**/projects.html');
  await click('#iskra-kamchatki .action');
  await p.waitForURL('**/iskra-kamchatki.html');
  await click('.end .action');
  await p.waitForURL('**/index.html#brief');
  await p.locator('details[open]').waitFor();
  const top=await p.locator('details').evaluate(d=>d.getBoundingClientRect().top);
  check(Math.abs(top)<2,'brief top '+top);
  assert.ok(await hidden());
  await p.locator('#task').fill('   ');
  await click('#download');
  assert.equal(await p.locator('form').evaluate(f=>f.checkValidity()),false);
  await p.locator('#task').fill('  Игра для выставки  ');
  await click('form .action');
  assert.equal(await p.evaluate(()=>window.copied),'Задача — Игра для выставки\nПлощадка — обсудим\nСрок — обсудим');
  assert.ok(await hidden());
  await p.locator('#place').fill('Сенсорный стенд');
  await p.locator('#deadline').fill('К открытию');
  const text='Задача — Игра для выставки\nПлощадка — Сенсорный стенд\nСрок — К открытию';
  await p.evaluate(()=>window.deny=true);
  await click('form .action');
  await p.locator('#manual').waitFor();
  assert.equal(await p.locator('#manual').inputValue(),text);
  const dl=p.waitForEvent('download');
  await click('#download');
  const file=await dl;
  assert.equal(file.suggestedFilename(),'Бриф — Форма дела.txt');
  assert.equal(await fs.readFile(await file.path(),'utf8'),text);
  await p.locator('#task').fill('Другая игра');
  assert.ok(await hidden());
  await click('summary');
  assert.ok(await p.locator('form').isHidden());
  await click('footer .link');
  if(mobile)await click('.menu');
  await click('header .outline');
  await p.waitForURL('**/index.html#brief');
  assert.ok(await p.locator('form').isVisible());
  assert.equal(await p.locator('#task').inputValue(),'Другая игра');
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  await Promise.all([
    p.waitForURL('**/projects.html'),
    p.evaluate(()=>{location.hash='case'})
  ]);
  await p.goto(url+'index.html#case');
  await p.waitForURL('**/projects.html');
  if(mobile)await click('.menu');
  await click('header .outline');
  await p.waitForURL('**/index.html#brief');
  await p.locator('details[open]').waitFor();
  console.log(mobile?'touch':'desktop','navigation, motion, modes, brief validation, clipboard and denial, TXT, hash links OK');
  await p.close();
}
(async()=>{
  const server=await serve();
  const browser=await chromium.launch();
  try{
    await inspectLayout(browser,server.url);
    for(const mobile of [false,true]){
      try{await actions(browser,server.url,mobile)}
      catch(err){errors.push([mobile?'touch':'desktop',err.stack])}
    }
    if(errors.length){console.log(errors);process.exitCode=1}
    else console.log('All checks passed');
  }finally{await browser.close();server.stop()}
})().catch(err=>{console.error(err);process.exit(1)});
