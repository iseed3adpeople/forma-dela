const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
(async()=>{
 const server=await require('./server.cjs')(),browser=await chromium.launch();
 try {
  for(const width of [320,390,768,1440]){
   const page=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce',hasTouch:width<500,isMobile:width<500});
   page.setDefaultTimeout(3000);
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('request',r=>{if(!r.url().startsWith(server.url)&&!r.url().startsWith('blob:'))errors.push(r.url())});
   await page.context().grantPermissions(['clipboard-read','clipboard-write']);
   await page.goto(server.url+'index.html#brief',{waitUntil:'networkidle'});
   const press=sel=>page.locator(sel).press('Enter');
   const snap=async name=>{
     if(process.env.SNAP && [390,1440].includes(width)){
       await page.mouse.move(0,0);
       await page.locator('#brief').screenshot({path:'previews/'+name+width+'.jpg',quality:90});
     }
   };
   await snap('blank');
   await press('form .action');
   assert(await page.isVisible('#task-error'));
   assert.equal(await page.evaluate(()=>document.activeElement.id),'task');
   await page.fill('#reply','bad@');
   await press('#download');
   assert.equal(await page.evaluate(()=>document.activeElement.id),'task');
   await press('#examples button:nth-child(1)');
   await press('#sample');
   await page.fill('#place','Каталог');
   await press('form .action');
   assert.equal(await page.evaluate(()=>document.activeElement.id),'reply');
   assert(await page.isVisible('#reply-error'));
   await page.fill('#task','Нужна запись на занятия');
   await press('#examples button:nth-child(3)');
   assert.equal(await page.inputValue('#place'),'');
   await page.fill('#place','Стенд');
   await press('#examples button:nth-child(2)');
   assert.match(await page.innerText('#question'),/устройствах/);
   await press('#examples button:nth-child(1)');
   assert.equal(await page.inputValue('#place'),'Каталог');
   assert.equal(await page.inputValue('#task'),'Нужна запись на занятия');
   await page.fill('#reply','review@example.invalid');
   await page.fill('#deadline','К началу сентября');
   await page.reload({waitUntil:'networkidle'});
   assert.equal(await page.inputValue('#reply'),'review@example.invalid');
   await press('#review button');
   const text=await page.textContent('#message');
   assert.match(text,/Проект — Сайт/);
   assert.match(text,/Каталог/);
   assert.doesNotMatch(text,/Стенд/);
   assert.match(text,/review@example.invalid/);
   await press('form .action');
   await page.waitForFunction(()=>document.querySelector('#feedback').textContent.includes('не отправлен'));
   assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),text);
   const download=page.waitForEvent('download');
   await press('#download');
   assert.equal(await fs.readFile(await (await download).path(),'utf8'),text);
   await page.fill('#reply','@studio_demo');
   assert(await page.locator('form').evaluate(f=>f.checkValidity()));
   await page.fill('#task','Нужен сайт мастерской с каталогом работ и записью на занятия.');
   await page.fill('#place','Каталог и календарь занятий');
   await page.fill('#reply','demo@example.invalid');
   await page.locator('#reply').blur();
   await snap('brief');
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   page.once('dialog',d=>d.accept());
   await press('#clear');
   assert.equal(await page.inputValue('#reply'),'');
   assert.equal(await page.evaluate(()=>sessionStorage.getItem('forma.brief.v1')),null);
   assert.deepEqual(errors,[]);
   console.log('brief OK',width);
   await page.close();
  }
 }finally{await browser.close();server.stop()}
})();
