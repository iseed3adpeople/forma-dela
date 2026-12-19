const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const serve = require('./server.cjs');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const fs = require('node:fs/promises');

async function exercise(browser, base, width) {
  const mobile = width < 600;
  const page = await browser.newPage({
    viewport: {width, height: mobile ? 740 : 900},
    isMobile: mobile, hasTouch: mobile, reducedMotion: mobile ? 'reduce' : 'no-preference'
  });
  const errors = [];
  page.setDefaultTimeout(4000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', req => { if (!req.url().startsWith(base) && !req.url().startsWith("blob:")) errors.push(req.url()); });
  const click = selector => mobile ? page.tap(selector) : page.click(selector);
  await page.goto(base+'index.html', {waitUntil:'networkidle'});
  await click('summary');
  await page.fill('#task','Новая задача');
  await click('.direction[href$="#prosvet"]');
  await page.waitForURL('**/projects.html#prosvet');
  await click('#prosvet .action');
  await page.waitForURL('**/prosvet.html');
  await page.locator('.hero .primary').press('Enter');
  await page.locator('.filters button').last().press('Enter');
  assert.equal(await page.locator('.shelf article:visible').count(),3);
  await page.locator('.shelf article:visible a.pick').first().press('Enter');
  await page.waitForSelector('#choice');
  assert.equal(await page.inputValue('#model'),'yld7ujjPRF8');
  assert.match(await page.getAttribute('#credit','href'),/yld7ujjPRF8/);
  await click('#add');
  assert.equal(await page.locator('.line').count(),0);
  assert(await page.isVisible('#room-error'));
  assert(await page.isHidden('#download'));
  assert.equal(await page.evaluate(()=>document.activeElement.id),'room');
  await page.fill('#room','Кухня');
  await page.fill('#qty','100');
  await click('#add');
  assert(await page.isVisible('#qty-error'));
  await page.fill('#qty','2');
  await page.fill('#memo','Над столом');
  await click('#add');
  await page.selectOption('#model',{index:0});
  assert.match(await page.getAttribute('#scene','src'),/KP7p0-DRGbg/);
  await page.fill('#room','Спальня');
  await page.fill('#memo','Два подвеса');
  await click('#add');
  await page.reload({waitUntil:'networkidle'});
  assert.equal(await page.locator('.line').count(),2);
  await page.locator('.line input').first().fill('3');
  await page.keyboard.press('Tab');
  assert.equal(await page.textContent('#count'),'5');
  await page.locator('.line input').first().fill('0');
  await page.keyboard.press('Tab');
  assert.match(await page.textContent('#total'),/5$/);
  assert(await page.locator('.line .error').first().isVisible());
  assert.equal(await page.locator('.line input').first().inputValue(),'3');
  const file = page.waitForEvent('download');
  await click('#download');
  const text = await fs.readFile(await (await file).path(),'utf8');
  assert.match(text,/Кухня — Разные высоты — 3/);
  assert.match(text,/Спальня — Глубокий купол — 2/);
  assert.match(text,/Над столом/);
  assert.match(text,/yld7ujjPRF8/);
  await page.emulateMedia({media:'print'});
  assert(await page.isHidden('#choice'));
  assert(await page.isVisible('#items'));
  assert.equal(await page.locator('.line img:visible').count(),2);
  const pdf=await page.pdf({format:'A4'});
  assert(pdf.length>10000);
  await page.emulateMedia({media:'screen'});
  page.once('dialog', d=>d.accept());
  await page.locator('.line button').first().press('Enter');
  assert.equal(await page.textContent('#count'),'2');
  await page.locator('.line a').first().press('Enter');
  await page.waitForSelector('#model');
  assert.equal(await page.inputValue('#model'),'KP7p0-DRGbg');
  await click('.back');
  await page.waitForSelector('.filters');
  assert.equal(await page.locator('.filters button').last().getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('.shelf article:visible').count(),3);
  await click('footer a:last-child');
  await page.waitForURL('**/projects.html#prosvet');
  await click('.end .action');
  await page.waitForSelector('#brief[open]');
  assert.equal(await page.inputValue('#task'),'Новая задача');
  assert.deepEqual(errors,[]);
  console.log(width,base.split(':')[0],'photos, filters, shortlist, TXT, print and draft OK');
  await page.close();
}

(async()=>{
  const server = await serve();
  const browser = await chromium.launch();
  try {
    await exercise(browser,server.url,1440);
    await exercise(browser,server.url,320);
    await exercise(browser,pathToFileURL(path.resolve('dist')).href+'/',390);
  } finally {await browser.close();server.stop();}
})();
