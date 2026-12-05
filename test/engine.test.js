import test from 'node:test';import assert from 'node:assert/strict';import {generate,platforms,formats,outfits} from '../public/engine.js';
test('all adapters and formats',()=>{for(const platform of platforms)for(const ratio of formats){const p=generate({platform,ratio},[],()=>0);assert.ok(p.prompt.includes(ratio));assert.ok(p.prompt.includes('Aira Mehra'))}});
test('saved outfit pose location excluded',()=>{const a=generate({},[],()=>0),b=generate({},[a],()=>0);for(const k of ['outfit','pose','location'])assert.notEqual(a[k],b[k])});
test('exhaustion explicit',()=>assert.throws(()=>generate({},outfits.map(outfit=>({outfit}))),/exhausted/));
test('invalid platform',()=>assert.throws(()=>generate({platform:'bad'})));
test('custom identity',()=>assert.ok(generate({name:'Custom',identity:'Adult model'}).prompt.includes('Adult model')));
