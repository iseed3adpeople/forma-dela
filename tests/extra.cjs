const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const s=await require('./server.cjs')(),b=await chromium.launch();
try{for (const width of [320,390,1440]){
const p=await b.newPage({viewport:{width,height:width===320?568:844},isMobile:width<500,hasTouch:width<500});
p.setDefaultTimeout(3500);
const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.goto(s.url,{waitUntil:'networkidle'});
await p.keyboard.press('Tab');assert(await p.locator('.skip').evaluate(el=>el===document.activeElement));
await p.keyboard.press('Enter');assert(await p.locator('main').evaluate(el=>el===document.activeElement));
await p.click('summary');await p.click('#download');
assert(await p.isVisible('#task-error'));assert.equal(await p.getAttribute('#task','aria-invalid'),'true');
await p.fill('#task','x'.repeat(1500));
await p.click('#review button');
assert(await p.isVisible('#message'));
assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
await p.fill('#task','Сайт');await p.fill('#place','Браузер');
assert.equal(await p.textContent('#message'),'Задача — Сайт\nПлощадка — Браузер\nСрок — обсудим');
assert(await p.isHidden('#task-error'));
await p.goto(s.url+'projects.html');await p.waitForSelector('.contour',{state:'attached'});
assert(await p.evaluate(()=>document.getAnimations().length>0));
await p.click('.cover');
await p.evaluate(()=>scrollTo({top:document.documentElement.scrollHeight/2,behavior:'instant'}));
await p.waitForFunction(()=>getComputedStyle(document.querySelector('.reading')).transform.startsWith('matrix'));
console.log(width,await p.evaluate(()=>getComputedStyle(document.querySelector('.reading')).transform));
await p.emulateMedia({reducedMotion:'reduce'});
await p.waitForFunction(()=>document.getAnimations().length===0);
assert.equal(await p.locator('.reading').evaluate(el=>getComputedStyle(el).opacity),'0');
assert.deepEqual(errors,[]);await p.close();
}}finally{await b.close();s.stop()}})()
