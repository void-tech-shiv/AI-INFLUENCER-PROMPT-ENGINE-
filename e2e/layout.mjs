import {chromium,firefox,webkit} from 'playwright';
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
execFileSync(process.execPath,['scripts/build-worker.mjs']);
const {default:worker}=await import('../dist/worker.mjs');
const sample=readFileSync(new URL('../public/fashion-wall.webp',import.meta.url));
const env={LOOKBOOK:{async get(){return {body:sample,size:sample.length}},async head(){return {size:sample.length}}}};
const server=http.createServer(async (req,res)=>{
  const r=await worker.fetch(new Request('http://127.0.0.1'+req.url,{method:req.method}),env);
  res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const name=process.env.BROWSER_ENGINE||'chromium';
let browser;
try{
  browser=await ({chromium,firefox,webkit}[name]).launch();
  const p=await browser.newPage({viewport:{width:320,height:650}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'domcontentloaded'});
  const nav=p.getByRole('navigation',{name:'Studio navigation'});
  await p.locator('#create-screen').waitFor({state:'visible'});
  assert.equal(await p.locator('body').getAttribute('data-studio-version'),'0.16.0');
  assert.equal(await p.locator('.studio-sidebar').isVisible(),true);
  const titles={Create:'Create a prompt',Assets:'Reference library',History:'Saved prompts',Backup:'Backup and restore'};

  assert.equal(await p.locator('#creative-options').getAttribute('open'),null);
  assert.equal(await p.locator('#batch-generate').isDisabled(),true);
  for(const [width,columns] of [[320,1],[390,1],[768,2],[1024,2],[1280,3],[1919,3],[2560,4]]){
    await p.setViewportSize({width,height:900});
    const rail=await p.locator('.studio-sidebar').boundingBox();
    const main=await p.locator('#studio-main').boundingBox();
    assert.ok(rail&&main);
    if(width>=1024){
      assert.ok(Math.abs(rail.width-Math.min(240,Math.max(196,width*.125)))<1,width+'px rail width');
      assert.ok(main.x>=rail.x+rail.width-1,width+'px side-by-side');
    }else{
      assert.ok(main.y>=rail.y+rail.height-1,width+'px top navigation');
    }
    for(const screen of ['Assets','History','Backup','Create']){
      await nav.getByRole('link',{name:screen,exact:true}).click();
      await p.locator('#'+screen.toLowerCase()+'-screen').waitFor({state:'visible'});
      assert.equal(await p.locator('section[id$="-screen"]:visible').count(),1);
      assert.equal(await p.locator('#view-title').textContent(),titles[screen]);
      if(screen==='Assets'){
        assert.equal(await p.locator('.aira-look img').count(),60);
        assert.equal(await p.locator('.aira-look img[src$="/post-43.webp"]').count(),0);
        assert.equal(await p.locator('.aira-look figcaption span').filter({hasText:/^Post \d+$/}).count(),0);
        assert.equal(await p.getByText('Rainy city walk',{exact:true}).isVisible(),true);
        assert.equal(await p.getByText('Market street',{exact:true}).isVisible(),true);
        assert.equal(await p.locator('.aira-archive .aira-look').count(),39);
        if(width===390){
          const images=await p.locator('.aira-look img').evaluateAll(async imgs=>Promise.all(imgs.map(async img=>{
            img.loading='eager';await img.decode();
            return img.naturalWidth>0&&new URL(img.currentSrc).origin===location.origin;
          })));
          assert.ok(images.every(Boolean),'all 60 gallery images decode on-site');
        }
        assert.match(await p.getByRole('link',{name:'Download all 60 · ZIP'}).getAttribute('href'),/aira-lookbook-v1\.zip$/);
      }
      if(screen==='Assets'&&width===390)for(const id of ['reference','reference-save','reference-delete','reference-download'])assert.equal(await p.locator('#'+id).isDisabled(),true);
      if(screen==='History'&&width===390){assert.equal(await p.locator('#history-empty').isVisible(),true);assert.equal(await p.locator('#history-controls').isHidden(),true)}
      if(screen==='Backup'&&width===390)assert.equal(await p.locator('.backup-actions .utility-card').count(),2);
      const dimensions=await p.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,columns:getComputedStyle(document.querySelector('#create-screen')).gridTemplateColumns.split(' ').length}));
      assert.equal(dimensions.overflow,false,width+'px '+screen+' overflow');
      if(screen==='Create')assert.equal(dimensions.columns,columns,width+'px columns');
    }
  }
  await p.setViewportSize({width:360,height:640});
  await p.locator('input[name=name]').fill('Test influencer');
  await p.locator('textarea[name=identity]').fill('Fictional adult fashion model');
  assert.equal(await p.locator('#batch-generate').isEnabled(),true);
  const quick=p.getByRole('button',{name:'Quick generate'});
  const box=await quick.boundingBox();
  assert.ok(box&&box.y+box.height<=641);
  await quick.click();
  assert.match(await p.locator('#output').inputValue(),/Test influencer/);
  await p.evaluate(()=>scrollTo(0,0));
  await p.getByRole('link',{name:'View result'}).click();
  assert.equal(await p.locator('#result-heading').evaluate(el=>el===document.activeElement),true);
  const resultTop=await p.locator('#result-heading').evaluate(el=>el.getBoundingClientRect().top);
  assert.ok(resultTop>=0&&resultTop<120,'mobile View result navigates to the visible prompt');
  assert.equal(new URL(p.url()).hash,'#create');
  assert.deepEqual(errors,[]);
  console.log(name+': 7 widths, 4 screens, mobile Generate passed');
}finally{if(browser)await browser.close();server.close()}
