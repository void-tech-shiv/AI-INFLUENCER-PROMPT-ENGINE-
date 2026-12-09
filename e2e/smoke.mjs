import {chromium} from 'playwright';import assert from 'node:assert/strict';import {spawn} from 'node:child_process';
const server=spawn('python3',['-m','http.server','8765','--bind','127.0.0.1','--directory','public'],{stdio:'ignore'});let browser;
try{for(let i=0;i<50;i++){try{if((await fetch('http://127.0.0.1:8765')).ok)break}catch{}await new Promise(r=>setTimeout(r,100))}browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});const page=await browser.newPage({viewport:{width:390,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:8765');await page.getByRole('button',{name:'Generate prompt'}).click();assert.match(await page.locator('#output').inputValue(),/Aira Mehra/);await page.locator('#save').click();assert.match(await page.locator('#history').textContent(),/1 saved/);await page.reload();assert.match(await page.locator('#history').textContent(),/1 saved/);await page.getByRole('searchbox',{name:'Search outfit catalog'}).fill('bikini');assert.ok(await page.locator('select[name=outfit] option').count()>1);await page.locator('select[name=platform]').selectOption('Gemini');await page.locator('select[name=mode]').selectOption('Story');assert.equal(await page.locator('select[name=ratio]').inputValue(),'9:16');await page.getByRole('button',{name:'Generate prompt'}).click();assert.match(await page.locator('#output').inputValue(),/9:16/);await page.locator('#theme').click();assert.equal(await page.locator('html').getAttribute('data-theme'),'light');await page.reload();assert.equal(await page.locator('html').getAttribute('data-theme'),'light');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await page.locator('#profile-save').click();assert.ok(await page.locator('#profiles option').count()>1);await page.locator('details summary').click();await page.locator('#trend-title').fill('Research test');await page.locator('#trend-source').fill('https://example.com/fashion');await page.locator('#trend-date').fill('2025-01-01');await page.locator('textarea[name=trend]').fill('Tailored silhouettes');await page.locator('#trend-save').click();await page.locator('#trend-library').selectOption('0');await page.locator('#trend-apply').click();assert.match(await page.locator('#trend-info').textContent(),/not independently verified/);await page.getByRole('link',{name:'History',exact:true}).click();assert.equal(await page.getByRole('link',{name:'History',exact:true}).getAttribute('class'),'active');await page.setViewportSize({width:1100,height:900});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await page.locator('#history-search').fill('not a real match');assert.equal(await page.locator('#history-list li').count(),0);await page.locator('#history-search').fill('');assert.equal(await page.locator('#history-list li').count(),1);await page.locator('#batch-generate').click();assert.equal(await page.locator('#batch-list li').count(),7);// A fixed outfit is valid across a batch of distinct looks.
await page.locator('select[name=outfit]').selectOption({index:1});
await page.locator('#batch-generate').click();
assert.equal(await page.locator('#batch-list li').count(),7);
// Identity switches invalidate generated prompts, captions and batch exports.
await page.locator('input[name=name]').fill('Vani Sharma');
await page.locator('#profile-save').click();
await page.getByRole('button',{name:'Generate prompt'}).click();
assert.match(await page.locator('#output').inputValue(),/Vani Sharma/);
await page.locator('#profiles').selectOption('Aira Mehra');
assert.equal(await page.locator('#output').inputValue(),'');
assert.equal(await page.locator('#social').textContent(),'');
for(const id of ['copy','save','export','copy-social','batch-export'])assert.equal(await page.locator('#'+id).isDisabled(),true);
await page.locator('select[name=headDirection]').selectOption({index:1});
await page.locator('select[name=gaze]').selectOption({index:1});
const dir=await page.locator('select[name=headDirection]').inputValue(),gaze=await page.locator('select[name=gaze]').inputValue();
await page.getByRole('button',{name:'Generate prompt'}).click();
const prompt=await page.locator('#output').inputValue();
assert.ok(prompt.includes(dir)&&prompt.includes(gaze));
// A real downloaded backup restores research notes after a deliberate deletion.
const pendingDownload=page.waitForEvent('download');
await page.locator('#backup-export').click();
const download=await pendingDownload;
await page.locator('#trend-library').selectOption('0');
page.once('dialog',d=>d.accept());
await page.locator('#trend-remove').click();
assert.equal(await page.locator('#trend-library option').count(),1);
page.once('dialog',d=>d.accept());
await page.locator('#backup-import').setInputFiles(await download.path());
await page.waitForFunction(()=>document.querySelector('#status').textContent==='Backup restored');
assert.equal(await page.locator('#trend-library option').count(),2);
assert.equal(await page.locator('#output').inputValue(),'');
await page.setViewportSize({width:360,height:800});
await page.goto('http://127.0.0.1:8765');
const quick=page.getByRole('button',{name:'Quick generate'});
assert.equal(await quick.isVisible(),true);
assert.equal(await quick.evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight),true);
assert.equal(await page.locator('#quick-result').isHidden(),true);
await quick.click();
assert.match(await page.locator('#output').inputValue(),/Aira Mehra/);
assert.equal(await page.locator('#quick-result').isVisible(),true);
assert.equal(await page.locator('#result-heading').evaluate(el=>document.activeElement===el),true);
await page.setViewportSize({width:1100,height:900});
assert.equal(await quick.isHidden(),true);
if(process.env.REVIEW_CAPTURE){
  await page.goto('http://127.0.0.1:8765');
  await page.screenshot({path:'/tmp/prompt-desktop.png',fullPage:true});
  await page.setViewportSize({width:360,height:800});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.screenshot({path:'/tmp/prompt-mobile.png',fullPage:true});
  console.log('Layout:',await page.evaluate(()=>({width:innerWidth,createY:Math.round(document.querySelector('#create').getBoundingClientRect().top),generateY:Math.round(document.querySelector('.generate').getBoundingClientRect().top)})));
}
assert.deepEqual(errors,[]);console.log('Browser smoke test passed');}finally{if(browser)await browser.close();server.kill()}
