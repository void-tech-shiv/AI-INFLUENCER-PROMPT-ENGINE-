import test from 'node:test';import assert from 'node:assert/strict';import {generate as rawGenerate,planBatch as rawBatch,platforms,formats,outfits,poses,locations,headDirections,gazes,lookKey} from '../public/engine.js';
const identityFixture={name:'Aira Mehra',identity:'Fictional adult model'};
const generate=(input={},...args)=>rawGenerate({...identityFixture,...input},...args);
const planBatch=(input={},...args)=>rawBatch({...identityFixture,...input},...args);
test('all adapters and formats',()=>{for(const platform of platforms)for(const ratio of formats){const p=generate({platform,ratio},[],()=>0);assert.ok(p.prompt.includes(ratio));assert.ok(p.prompt.includes('Aira Mehra'))}});
test('invalid platform',()=>assert.throws(()=>generate({platform:'bad'})));
test('custom identity',()=>assert.ok(generate({name:'Custom',identity:'Adult model'}).prompt.includes('Adult model')));

test('catalog scale and unique descriptions',()=>{for(const [a,n] of [[outfits,500],[poses,500],[locations,200]]){assert.ok(a.length>=n);assert.equal(new Set(a).size,a.length)}});

test('each adapter uses distinct leading instructions',()=>{assert.equal(new Set(platforms.map(platform=>generate({platform},[],()=>0).prompt.split('\n')[0])).size,platforms.length)});
test('video concept is explicit',()=>assert.match(generate({mode:'Reel',ratio:'9:16'}).prompt,/Video concept/));

test('social output includes five hashtags and disclosure',()=>{for(const mood of ['Editorial','Playful','Minimal','Hinglish']){const p=generate({mood},[],()=>0);assert.equal(p.hashtags.split(' ').length,5);assert.match(p.disclosure,/AI-generated/);assert.ok(p.altText.includes(p.outfit))}});
test('trend brief bounded and included',()=>{const p=generate({trend:'x'.repeat(700)},[],()=>0);assert.equal(p.trend.length,600);assert.ok(p.prompt.includes(p.trend))});
test('invalid mode rejected',()=>assert.throws(()=>generate({mode:'invalid'})));

test('random photography choices rotate across consecutive saved looks',()=>{const a=generate({},[],()=>0),b=generate({},[a],()=>0);for(const k of ['expression','lighting','lens','hair'])assert.notEqual(a[k],b[k])});
test('identity validation and export dimensions',()=>{assert.throws(()=>generate({name:' '}));assert.match(generate({ratio:'4:5'}).prompt,/1080 × 1350/);assert.match(generate({ratio:'9:16'}).prompt,/1080 × 1920/)});

test('single or paired dimensions may repeat in a different look',()=>{const first=generate({outfit:outfits[0],pose:poses[0],location:locations[0]},[],()=>0);const second=generate({outfit:first.outfit,location:first.location},[first],()=>0);assert.equal(second.outfit,first.outfit);assert.equal(second.location,first.location);assert.notEqual(second.pose,first.pose);});
test('fully specified duplicate is rejected even with normalization',()=>{const first=generate({},[],()=>0);const again=Object.fromEntries(['outfit','pose','location'].map(key=>[key,'  '+first[key].toUpperCase()+'  ']));assert.throws(()=>generate(again,[first],()=>0),/Already used/);});
test('all matching combinations exhausted returns a clear error',()=>{const outfit=outfits[0],pose=poses[0];const history=locations.map(location=>({outfit,pose,location}));assert.throws(()=>generate({outfit,pose},history,()=>0),/No unused look matches/);});
test('selects the last unblocked combination without retries',()=>{const outfit=outfits[0],pose=poses[0];const history=locations.slice(0,-1).map(location=>({outfit,pose,location}));assert.equal(generate({outfit,pose},history,()=>0).location,locations.at(-1));});
test('batch allows a fixed outfit and location while keeping full combinations distinct',()=>{const history=[generate({},[],()=>0)];const fixed={outfit:history[0].outfit,location:history[0].location};const batch=planBatch(fixed,history,30,()=>0);assert.equal(new Set([...history,...batch].map(lookKey)).size,31);for(const post of batch){assert.equal(post.outfit,fixed.outfit);assert.equal(post.location,fixed.location);}});
test('batch validates size and rejects duplicate fully fixed looks',()=>{assert.throws(()=>planBatch({},[],31));assert.throws(()=>planBatch({outfit:outfits[0],pose:poses[0],location:locations[0]},[],2),/Already used/);});
test('head direction and gaze independently rotate across the previous three looks',()=>{const history=[];for(let i=0;i<8;i++){const next=generate({headDirection:'Auto',gaze:'Random'},history,()=>0);for(const previous of history.slice(-3)){assert.notEqual(next.headDirection,previous.headDirection);assert.notEqual(next.gaze,previous.gaze);}history.push(next);}});
test('explicit head direction and gaze are included and override legacy pose gaze',()=>{const pose=poses.find(p=>p.endsWith(', looking directly at camera'));assert.ok(pose);const converted=generate({pose,headDirection:headDirections[1],gaze:gazes[4]},[],()=>0);assert.equal(converted.headDirection,headDirections[1]);assert.equal(converted.gaze,gazes[4]);assert.ok(converted.prompt.includes('Head direction: '+headDirections[1]));assert.ok(converted.prompt.includes('Gaze: '+gazes[4]));assert.doesNotMatch(converted.prompt,/looking directly at camera/i);assert.equal(lookKey(converted),lookKey({...converted,pose:pose.replace(', looking directly at camera',', looking right past camera')}));});
test('no production identity defaults',()=>assert.throws(()=>rawGenerate({}),/Invalid influencer identity/));

test('automatic light respects clear outdoor and indoor locations without overriding manual light',()=>{
  for(const location of ['City street','Goa beach','Outdoor cafe','softly lit evening rooftop','lush green botanical garden']){
    const lights=new Set(Array.from({length:20},(_,i)=>generate({location},[],()=>i/20).lighting));
    assert.ok(!lights.has('Soft window light')&&!lights.has('Large diffused studio softbox'),location);
  }
  for(const location of ['Minimalist studio','warm neutral-toned hotel lobby']){
    const lights=new Set(Array.from({length:20},(_,i)=>generate({location},[],()=>i/20).lighting));
    assert.ok(!lights.has('Open shade')&&!lights.has('Golden hour'),location);
  }
  assert.equal(generate({location:'Outdoor cafe',lighting:'Soft window light'}).lighting,'Soft window light');
});
test('identity references do not override the selected wardrobe or scene',()=>{
  for(const platform of platforms) assert.match(generate({platform,outfit:'Ivory linen co-ord'}).prompt,/Do not copy clothing, accessories, pose, lighting or background from the reference.*Outfit: Ivory linen co-ord/);
});
