const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const s=await require('./server.cjs')(),b=await chromium.launch();
try{
for(const mode of ['empty','configured','blocked']){
 const p=await b.newPage({viewport:{width:320,height:568},reducedMotion:'reduce'});
 p.setDefaultTimeout(3000);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('request',r=>{if(!r.url().startsWith(s.url))errors.push(r.url())});
 await p.addInitScript(mode=>{
 Object.defineProperty(navigator,'share',{value:async data=>{window.shared=data.text;throw new DOMException('cancelled','AbortError')}});
 if(mode==='blocked')Object.defineProperty(window,'sessionStorage',{get(){throw Error('disabled')}});
 },mode);
 if(mode==='configured')await p.route('**/index.html',async route=>{
 const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('name="studio-email" content=""','name="studio-email" content="test@example.invalid"')});
 });
 await p.goto(s.url+'index.html#brief');
 await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 const press=async (sel,k='Enter')=>{await p.locator(sel).first().press(k)};
 assert.equal(await p.locator('#contact a').count(),mode==='configured'?1:0);
 await press('#share');
 await p.waitForTimeout(100);
 assert.equal(await p.evaluate(()=>document.activeElement.id),'task');
 await p.fill('#task','Сайт & приложение');
 if(mode==='configured')assert.match(decodeURIComponent(await p.getAttribute('#contact a','href')),/Сайт & приложение/);
 if(mode==='blocked')assert.match(await p.innerText('#saved'),/недоступно/);
 await press('#share');
 await p.waitForTimeout(100);
 assert.match(await p.innerText('#feedback'),/отменён/);
 assert.match(await p.evaluate(()=>window.shared),/Сайт & приложение/);
 await p.context().grantPermissions(['clipboard-read','clipboard-write']);
 await press('form .action');
 await p.waitForFunction(()=>document.querySelector('#feedback').textContent.includes('скопирован'));
 assert(await p.locator('#feedback').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight));
 await p.fill('#deadline','май');assert.equal(await p.innerText('#feedback'),'');
 p.once('dialog',d=>d.dismiss());await press('#clear');assert.equal(await p.inputValue('#deadline'),'май');
 await press('.menu');await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.textContent.trim()),'Проекты');
 await p.keyboard.press('Enter');await p.waitForURL('**/projects.html');
 await press('.cover');await p.waitForURL('**/iskra-kamchatki.html');
 await press('.enlarge');await p.keyboard.press('ArrowRight');await p.keyboard.press('Escape');
 assert(await p.locator('.enlarge').first().evaluate(el=>el===document.activeElement));
 await press('.end .action');await p.waitForURL('**/index.html#brief');
 if(mode!=='blocked')assert.equal(await p.inputValue('#deadline'),'май');
 assert.deepEqual(errors,[]);console.log(mode,'OK');await p.close();
}
}finally{await b.close();s.stop()}})()
