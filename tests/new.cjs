const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const s=await require('./server.cjs')(),b=await chromium.launch();
try{for(const width of [390,1440,320]){
const p=await b.newPage({viewport:{width,height:width===320?568:844},hasTouch:width<500,isMobile:width<500});
p.setDefaultTimeout(3000);
p.on('pageerror',e=>{throw e});
await p.goto(s.url);
await p.click('#pause');await p.click('[data-shape="2"]');
await p.click('summary');
await p.click('#examples button:nth-child(2)');
await p.click('#sample');
assert.match(await p.inputValue('#task'),/приложение/);
await p.fill('#task','Мой сайт');await p.fill('#place','Москва');
await p.click('.pitch a');await p.click('.cover');
await p.locator('.enlarge').first().click();
await p.keyboard.press('ArrowLeft');
assert.match(await p.innerText('#slide'),/Последняя/);
await p.click('#zoom');
assert(await p.locator('.frame').evaluate(f=>f.scrollWidth>f.clientWidth && f.scrollLeft>0));
const origin=await p.locator('.frame').evaluate(el=>el.scrollLeft);
await p.keyboard.press('ArrowRight');
assert(await p.locator('.frame').evaluate((el,x)=>el.scrollLeft>x,origin));
await p.click('#zoom');await p.click('[aria-label="Следующий экран"]');
assert.match(await p.innerText('#slide'),/Выбор/);
await p.keyboard.press('Escape');
assert(await p.locator('.enlarge').first().evaluate(e=>document.activeElement===e));
await p.click('.end .action');
assert.equal(await p.inputValue('#place'),'Москва');
assert.equal(await p.inputValue('#task'),'Мой сайт');
assert(await p.isVisible('#pause.paused'));
assert.equal(await p.getAttribute('[data-shape="2"]','aria-pressed'),'true');
p.once('dialog',d=>d.accept());await p.click('#clear');await p.reload();
assert.equal(await p.inputValue('#task'),'');
console.log(width,'OK');await p.close()}
}finally{await b.close();s.stop()}})()
