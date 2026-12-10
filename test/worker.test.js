import test from 'node:test';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';
execFileSync(process.execPath,['scripts/build-worker.mjs']);
const {default:worker}=await import('../dist/worker.mjs');
const req=(path,method='GET')=>worker.fetch(new Request('https://example.test'+path,{method}));
test('all public assets served with CSP',async()=>{for(const p of ['/','/app.js','/engine.js','/catalog.js','/adapters.js','/social.js','/storage.js','/trends.js','/style.css']){const r=await req(p);assert.equal(r.status,200);assert.match(r.headers.get('content-security-policy'),/frame-ancestors 'none'/);assert.ok((await r.text()).length>0)}});
test('health, HEAD, missing paths and invalid methods',async()=>{assert.equal((await (await req('/health')).json()).version,'0.16.0');assert.equal(await (await req('/','HEAD')).text(),'');assert.equal((await req('/missing')).status,404);assert.equal((await req('/','POST')).status,405)});

test('fashion wall is served as a WebP binary',async()=>{const r=await req('/fashion-wall.webp');assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'image/webp');const b=new Uint8Array(await r.arrayBuffer());assert.equal(Buffer.from(b.slice(8,12)).toString(),'WEBP');assert.equal(await (await req('/fashion-wall.webp','HEAD')).text(),'')});

test('published lookbook assets are served directly; other bucket keys stay private',async()=>{
  const keys=[];const bytes=await (await req('/fashion-wall.webp')).arrayBuffer();
  const bucket={async get(key){keys.push(key);return {body:bytes,size:bytes.byteLength,httpEtag:'"stored"'}},async head(key){keys.push(key);return {size:bytes.byteLength,httpEtag:'"stored"'}}};
  const get=(path,method='GET')=>worker.fetch(new Request('https://example.test'+path,{method}),{LOOKBOOK:bucket});
  const path='/lookbook/c0590641/post-44.webp';
  const image=await get(path);assert.equal(image.status,200);assert.equal(image.headers.get('content-type'),'image/webp');
  assert.equal(image.headers.get('etag'),'"stored"');assert.equal(Buffer.from(await image.arrayBuffer()).subarray(8,12).toString(),'WEBP');
  assert.equal(await (await get(path,'HEAD')).text(),'');
  for(const path of ['/lookbook/c0590641/post-43.webp','/lookbook/bucket-secret.webp','/lookbook/other/post-44.webp'])assert.equal((await get(path)).status,404);
  assert.deepEqual(keys,Array(2).fill('prompt-studio/c0590641/post-44.webp'));
});
