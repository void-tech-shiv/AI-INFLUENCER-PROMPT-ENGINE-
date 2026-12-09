import test from 'node:test';import assert from 'node:assert/strict';import {validateTrend} from '../public/trends.js';import {generate as rawGenerate} from '../public/engine.js';
const identityFixture={name:'Aira Mehra',identity:'Fictional adult model'};
const generate=(input={},...args)=>rawGenerate({...identityFixture,...input},...args);
const r={title:'Editorial research',brief:'Tailored silhouettes',source:'https://example.com/fashion',date:'2025-01-01'};const now=Date.parse('2025-01-03T00:00:00Z');
test('research freshness and attribution',()=>{const p=validateTrend(r,now);assert.equal(p.ageDays,2);assert.match(p.verification,/not independently verified/)});
test('invalid source and dates rejected',()=>{for(const update of [{source:'javascript:alert(1)'},{date:'2025-02-30'},{date:'2026-01-01'},{source:'https://user:pass@example.com'}])assert.throws(()=>validateTrend({...r,...update},now))});
test('advanced controls included',()=>{const p=generate({framing:'Close-up beauty portrait',angle:'Eye-level',accessories:'No accessories'});assert.match(p.prompt,/Close-up beauty portrait/);assert.match(p.prompt,/No accessories/)});
