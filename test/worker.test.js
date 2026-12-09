import test from 'node:test';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';
execFileSync(process.execPath,['scripts/build-worker.mjs']);
const {default:worker}=await import('../dist/worker.mjs');
const req=(path,method='GET')=>worker.fetch(new Request('https://example.test'+path,{method}));
test('all public assets served with CSP',async()=>{for(const p of ['/','/app.js','/engine.js','/catalog.js','/adapters.js','/social.js','/storage.js','/trends.js','/style.css']){const r=await req(p);assert.equal(r.status,200);assert.match(r.headers.get('content-security-policy'),/frame-ancestors 'none'/);assert.ok((await r.text()).length>0)}});
test('health, HEAD, missing paths and invalid methods',async()=>{assert.equal((await (await req('/health')).json()).version,'0.12.1');assert.equal(await (await req('/','HEAD')).text(),'');assert.equal((await req('/missing')).status,404);assert.equal((await req('/','POST')).status,405)});
