import test from 'node:test';import assert from 'node:assert/strict';import {generate,planBatch,platforms,formats,outfits,poses,locations} from '../public/engine.js';
test('all adapters and formats',()=>{for(const platform of platforms)for(const ratio of formats){const p=generate({platform,ratio},[],()=>0);assert.ok(p.prompt.includes(ratio));assert.ok(p.prompt.includes('Aira Mehra'))}});
test('saved outfit pose location excluded',()=>{const a=generate({},[],()=>0),b=generate({},[a],()=>0);for(const k of ['outfit','pose','location'])assert.notEqual(a[k],b[k])});
test('exhaustion explicit',()=>assert.throws(()=>generate({},outfits.map(outfit=>({outfit}))),/exhausted/));
test('invalid platform',()=>assert.throws(()=>generate({platform:'bad'})));
test('custom identity',()=>assert.ok(generate({name:'Custom',identity:'Adult model'}).prompt.includes('Adult model')));

test('catalog scale and unique descriptions',()=>{for(const [a,n] of [[outfits,500],[poses,500],[locations,200]]){assert.ok(a.length>=n);assert.equal(new Set(a).size,a.length)}});
test('manual duplicate blocked',()=>{const a=generate({},[],()=>0);assert.throws(()=>generate({outfit:a.outfit},[a]),/Already used/)});
test('100 consecutive distinct saved looks',()=>{const h=[];for(let i=0;i<100;i++)h.push(generate({},h,()=>0));for(const k of ['outfit','pose','location'])assert.equal(new Set(h.map(x=>x[k])).size,100)});

test('each adapter uses distinct leading instructions',()=>{assert.equal(new Set(platforms.map(platform=>generate({platform},[],()=>0).prompt.split('\n')[0])).size,platforms.length)});
test('video concept is explicit',()=>assert.match(generate({mode:'Reel',ratio:'9:16'}).prompt,/Video concept/));

test('social output includes five hashtags and disclosure',()=>{for(const mood of ['Editorial','Playful','Minimal','Hinglish']){const p=generate({mood},[],()=>0);assert.equal(p.hashtags.split(' ').length,5);assert.match(p.disclosure,/AI-generated/);assert.ok(p.altText.includes(p.outfit))}});
test('trend brief bounded and included',()=>{const p=generate({trend:'x'.repeat(700)},[],()=>0);assert.equal(p.trend.length,600);assert.ok(p.prompt.includes(p.trend))});
test('invalid mode rejected',()=>assert.throws(()=>generate({mode:'invalid'})));

test('normalized duplicate protection',()=>{const a=generate({},[],()=>0);assert.throws(()=>generate({outfit:' '+a.outfit.toUpperCase()+' '},[a]),/Already used/)});
test('random photography choices rotate across consecutive saved looks',()=>{const a=generate({},[],()=>0),b=generate({},[a],()=>0);for(const k of ['expression','lighting','lens','hair'])assert.notEqual(a[k],b[k])});
test('identity validation and export dimensions',()=>{assert.throws(()=>generate({name:' '}));assert.match(generate({ratio:'4:5'}).prompt,/1080 × 1350/);assert.match(generate({ratio:'9:16'}).prompt,/1080 × 1920/)});

test('batch has distinct outfit pose and location',()=>{const h=planBatch({},[],30,()=>0);assert.equal(h.length,30);for(const k of ['outfit','pose','location'])assert.equal(new Set(h.map(x=>x[k])).size,30)});
test('batch validates size and rejects repeated fixed choices',()=>{assert.throws(()=>planBatch({},[],31));assert.throws(()=>planBatch({outfit:outfits[0]},[],2),/Already used/)});
