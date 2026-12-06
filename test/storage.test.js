import test from 'node:test';import assert from 'node:assert/strict';import {validateBackup,profileKey} from '../public/storage.js';import {generate} from '../public/engine.js';
test('valid backup roundtrip',()=>{const h=generate({},[],()=>0);const b={schema:1,history:[h],profiles:{Aira:'Fictional adult'}};assert.equal(validateBackup(JSON.parse(JSON.stringify(b))).history[0].prompt,h.prompt)});
test('invalid schema and malformed history rejected',()=>{for(const b of [null,{schema:2,history:[],profiles:{}},{schema:1,history:[{}],profiles:{}},{schema:1,history:[],profiles:{Aira:4}}])assert.throws(()=>validateBackup(b))});
test('normalized reference keys',()=>assert.equal(profileKey(' AIRA Mehra '),'aira mehra'));
test('backup strips unknown fields',()=>{const h={...generate({},[],()=>0),untrusted:'value'};assert.equal(validateBackup({schema:1,history:[h],profiles:{}}).history[0].untrusted,undefined)});
