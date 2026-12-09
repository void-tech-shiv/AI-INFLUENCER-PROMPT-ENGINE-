import test from 'node:test';import assert from 'node:assert/strict';import {validateBackup,profileKey} from '../public/storage.js';import {generate as rawGenerate} from '../public/engine.js';
const identityFixture={name:'Aira Mehra',identity:'Fictional adult model'};
const generate=(input={},...args)=>rawGenerate({...identityFixture,...input},...args);
test('valid backup roundtrip',()=>{const h=generate({},[],()=>0);const b={schema:1,history:[h],profiles:{Aira:'Fictional adult'}};assert.equal(validateBackup(JSON.parse(JSON.stringify(b))).history[0].prompt,h.prompt)});
test('invalid schema and malformed history rejected',()=>{for(const b of [null,{schema:2,history:[],profiles:{}},{schema:1,history:[{}],profiles:{}},{schema:1,history:[],profiles:{Aira:4}}])assert.throws(()=>validateBackup(b))});
test('normalized reference keys',()=>assert.equal(profileKey(' AIRA Mehra '),'aira mehra'));
test('backup strips unknown fields',()=>{const h={...generate({},[],()=>0),untrusted:'value'};assert.equal(validateBackup({schema:1,history:[h],profiles:{}}).history[0].untrusted,undefined)});

const researchBrief={title:'Winter layering',brief:'Use a textured wool coat',date:'2024-01-15',source:'https://example.com/style'};
test('schema 2 roundtrip preserves research and face direction fields',()=>{
  const item={...generate({},[],()=>0),headDirection:'Left three-quarter',gaze:'Off-camera'};
  const backup={schema:2,history:[item],profiles:{Aira:'Fictional adult'},research:[{...researchBrief,verification:'Verified',ageDays:0,extra:'strip me'}]};
  const restored=validateBackup(JSON.parse(JSON.stringify(backup)));
  assert.equal(restored.schema,2);
  assert.equal(restored.history[0].headDirection,item.headDirection);
  assert.equal(restored.history[0].gaze,item.gaze);
  const {date,title,brief,source,verification}=restored.research[0];
  assert.deepEqual({date,title,brief,source},researchBrief);
  assert.match(verification,/not independently verified/);
  assert.equal(restored.research[0].extra,undefined);
});
test('old text backups omit research while a v2 empty notebook is explicit',()=>{
  const old={schema:1,history:[],profiles:{}};
  assert.equal(Object.hasOwn(validateBackup(old),'research'),false);
  assert.deepEqual(validateBackup({...old,schema:2,research:[]}).research,[]);
});
test('unsupported schemas and malformed research fail before restore',()=>{
  const backup={schema:2,history:[],profiles:{}};
  assert.throws(()=>validateBackup({...backup,schema:3,research:[]}),/Invalid backup/);
  for(const research of [undefined,{},Array(101).fill(researchBrief),[null],[{...researchBrief,brief:42}],[{...researchBrief,source:'http://example.com/'}],[{...researchBrief,date:'2024-02-30'}]])assert.throws(()=>validateBackup({...backup,research}),/Invalid research/);
});
