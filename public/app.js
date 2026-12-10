import {validateTrend} from './trends.js';
import {validateBackup,saveReference,getReference,deleteReference,profileKey} from './storage.js';
import {generate,planBatch,canonical,lookKey,physicalPose,headDirections,gazes,platforms,formats,outfits,poses,locations,expressions,lighting,lenses,hair,moods} from './engine.js';
const $=id=>document.getElementById(id), form=$('form'), status=$('status');let current=null,history=[];
try{const parsed=JSON.parse(localStorage.getItem('aip-history')||'[]');if(Array.isArray(parsed))history=parsed.filter(x=>x&&typeof x.name==='string'&&typeof x.prompt==='string');}catch{}
function options(select,items){for(const value of items){const o=document.createElement('option');o.value=o.textContent=value;select.append(o)}}
options(form.elements.headDirection,['Random',...headDirections]);options(form.elements.gaze,['Random',...gazes]);options(form.elements.mood,moods);options(form.elements.platform,platforms);options(form.elements.ratio,formats);
for(const [key,items] of Object.entries({outfit:outfits,pose:[...new Set(poses.map(physicalPose))],location:locations,expression:expressions,lighting,lens:lenses,hair})){const label=document.createElement('label');label.textContent=key;const select=document.createElement('select');select.name=key;options(select,['Random',...items]);label.append(select);if(items.length>50){const search=document.createElement('input');search.type='search';search.placeholder='Search '+key+' catalog';search.setAttribute('aria-label','Search '+key+' catalog');search.oninput=()=>{const selected=select.value;const q=search.value.trim().toLowerCase();const matches=items.filter(x=>x.toLowerCase().includes(q));select.replaceChildren();options(select,['Random',...new Set([...matches,...(selected&&selected!=='Random'?[selected]:[])])]);select.value=selected||'Random';};$('choices').append(search)}$('choices').append(label)}
if(matchMedia('(max-width:760px)').matches)$('creative-options').open=false;
const outputActions=['copy','save','export','copy-social'];
function renderOutput(draft, message=''){
  current=draft;
  $('output').value=draft?draft.prompt+(draft.negative?'\nNegative prompt: '+draft.negative:''):'';
  $('social').textContent=draft?[draft.caption,draft.hashtags].filter(Boolean).join(' '):'';
  $('accessibility').textContent=draft?[draft.altText,draft.disclosure].filter(Boolean).join(' '):'';
  for(const id of outputActions) $(id).disabled=!draft;
  $('quick-result').hidden=!draft;
  status.textContent=message;
}
renderOutput(null);
function refresh(){ $('history').textContent=history.length+' saved prompts';const list=$('history-list');list.replaceChildren();const hasHistory=history.length>0;
$('history-empty').hidden=hasHistory;$('history-controls').hidden=!hasHistory;$('history').hidden=!hasHistory;if(!hasHistory)$('history-search').value='';
const matches=history.filter(h=>[h.name,h.outfit,h.location,h.pose].some(v=>canonical(v).includes(canonical($('history-search').value)))).slice(-50).reverse();
$('history-no-matches').hidden=!hasHistory||matches.length>0;
for(const h of matches){const li=document.createElement('li');li.textContent=h.name+' — '+h.outfit+' / '+h.location;const b=document.createElement('button');b.textContent='View prompt';b.onclick=()=>{navigateScreen('create');renderOutput(h,'History: '+h.name);requestAnimationFrame(()=>{$('result-heading').focus({preventScroll:true});$('result-heading').scrollIntoView({block:'start'})})};li.append(b);list.append(li)}}
$('history-search').addEventListener('input',refresh);
function persist(){try{localStorage.setItem('aip-history',JSON.stringify(history));refresh();return true}catch{status.textContent='Browser storage unavailable';return false}}
form.addEventListener('submit',e=>{
  e.preventDefault();
  try{
    const data=Object.fromEntries(new FormData(form));
    data.name=data.name.trim();
    renderOutput(generate(data,history.filter(h=>canonical(h.name)===canonical(data.name))),'Prompt ready');
    if(matchMedia('(max-width:760px)').matches){
      const heading=$('result-heading');
      heading.focus({preventScroll:true});heading.scrollIntoView({block:'start',behavior:'auto'});
    }
  }catch(err){renderOutput(null,err.message)}
});
$('copy').onclick=async()=>{if(!current)return;try{await navigator.clipboard.writeText($('output').value);status.textContent='Copied'}catch{$('output').select();status.textContent='Select and copy manually'}};
$('save').onclick=()=>{if(!current)return;if(history.some(h=>canonical(h.name)===canonical(current.name)&&lookKey(h)===lookKey(current))){status.textContent='This outfit, pose and location combination is already saved';return}history.push(current);if(persist())status.textContent='Saved';else history.pop()};
$('export').onclick=()=>{if(!current)return;const url=URL.createObjectURL(new Blob([JSON.stringify(current,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='influencer-prompt.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$('clear').onclick=()=>{if(confirm('Clear local prompt history?')){const previous=history;history=[];if(!persist())history=previous}};refresh();
let profiles={};let selectedReference=null,referenceOwner='',referenceEpoch=0,hasSavedReference=false;try{const p=JSON.parse(localStorage.getItem('aip-profiles')||'{}');if(p&&typeof p==='object'&&!Array.isArray(p))profiles=p}catch{}
function renderProfiles(){const s=$('profiles');s.replaceChildren();options(s,['Select saved profile',...Object.keys(profiles).filter(k=>typeof profiles[k]==='string')]);}
$('profile-save').onclick=()=>{const n=form.elements.name.value.trim(),i=form.elements.identity.value.trim();if(!n||!i)return;try{const next={...profiles,[n]:i};localStorage.setItem('aip-profiles',JSON.stringify(next));profiles=next;renderProfiles();status.textContent='Profile saved locally'}catch{status.textContent='Cannot save profile'}};
$('profiles').onchange=()=>{const n=$('profiles').value;if(Object.hasOwn(profiles,n)&&typeof profiles[n]==='string'){form.elements.name.value=n;form.elements.identity.value=profiles[n];invalidateIdentity();loadReference()}};
function updateAssetActions(){
  const name=form.elements.name.value.trim(),matches=referenceOwner===profileKey(name);
  $('reference').disabled=!name;
  $('reference-save').disabled=!(name&&matches&&selectedReference);
  $('reference-download').disabled=!(name&&matches&&selectedReference);
  $('reference-delete').disabled=!(name&&matches&&hasSavedReference);
}
function showReference(blob){const img=$('preview');if(img.dataset.url)URL.revokeObjectURL(img.dataset.url);delete img.dataset.url;img.removeAttribute('src');img.hidden=true;selectedReference=blob||null;if(blob){img.dataset.url=URL.createObjectURL(blob);img.src=img.dataset.url;img.hidden=false}updateAssetActions()}
async function loadReference(){const epoch=++referenceEpoch;const n=form.elements.name.value.trim();referenceOwner='';hasSavedReference=false;showReference(null);$('reference').value='';if(!n)return;try{const blob=await getReference(n);if(epoch!==referenceEpoch||profileKey(n)!==profileKey(form.elements.name.value))return;referenceOwner=profileKey(n);hasSavedReference=Boolean(blob);showReference(blob)}catch{if(epoch===referenceEpoch)$('asset-status').textContent='Reference storage unavailable'}}
$('reference').onchange=()=>{++referenceEpoch;const f=$('reference').files[0];showReference(null);referenceOwner='';if(!f)return;if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>10*1024*1024){$('asset-status').textContent='Choose a JPG, PNG or WebP under 10 MB';return}referenceOwner=profileKey(form.elements.name.value);showReference(f);$('asset-status').textContent='Preview ready. Save locally to retain this reference.'};
$('reference-save').onclick=async()=>{const name=form.elements.name.value.trim();if(!name||!selectedReference||referenceOwner!==profileKey(name)){$('asset-status').textContent='Select a reference for this influencer first';return}try{await saveReference(name,selectedReference);if(profileKey(name)===profileKey(form.elements.name.value)){hasSavedReference=true;updateAssetActions()}$('asset-status').textContent='Reference saved on this device'}catch{$('asset-status').textContent='Could not save reference'}};
$('reference-delete').onclick=async()=>{const name=form.elements.name.value.trim();if(!name||!confirm('Delete saved reference for this influencer?'))return;try{await deleteReference(name);await loadReference();$('asset-status').textContent='Saved reference removed'}catch{$('asset-status').textContent='Could not remove reference'}};
function invalidateIdentity(){updateAssetActions();updatePlanner(); $('asset-profile').textContent=form.elements.name.value.trim()||'No influencer selected'; renderOutput(null,'Identity changed. Generate a new prompt.');resetBatch()}
for(const key of ['name','identity'])form.elements[key].addEventListener('input',invalidateIdentity);
form.elements.name.addEventListener('change',loadReference);
$('reference-download').onclick=()=>{if(!selectedReference||referenceOwner!==profileKey(form.elements.name.value)){$('asset-status').textContent='Select a reference first';return}const url=URL.createObjectURL(selectedReference);const a=document.createElement('a');a.href=url;a.download='identity-reference.'+({'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[selectedReference.type]||'img');a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
form.elements.mode.onchange=()=>{form.elements.ratio.value=form.elements.mode.value==='Feed'?'4:5':'9:16'};
$('history-export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(history,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='prompt-history.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
renderProfiles();
$('copy-social').onclick=async()=>{if(!current)return;try{await navigator.clipboard.writeText(current.caption+'\n'+current.hashtags+'\n'+(current.disclosure||'AI-generated fictional influencer content'));status.textContent='Social copy copied'}catch{status.textContent='Clipboard unavailable; select the text manually'}};

$('backup-export').onclick=()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify({schema:2,history,profiles,research},null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='influencer-studio-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
$('backup-import').onchange=async()=>{
  const input=$('backup-import'),file=input.files[0];if(!file)return;
  try{
    if(file.size>10*1024*1024)throw Error('Backup exceeds 10 MB');
    const data=validateBackup(JSON.parse(await file.text()));
    const scope=Object.hasOwn(data,'research')?'profiles, prompt history and research notes':'profiles and prompt history (research notes will stay)';
    if(!confirm('Replace local '+scope+' with this backup? Reference photos are not changed.'))return;
    const entries=[['aip-history',data.history],['aip-profiles',data.profiles]];
    if(Object.hasOwn(data,'research'))entries.push(['aip-research',data.research]);
    const old=entries.map(([key])=>[key,localStorage.getItem(key)]);
    try{for(const [key,value] of entries)localStorage.setItem(key,JSON.stringify(value))}
    catch(e){for(const [key,value] of old){try{if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value)}catch{}}throw e}
    history=data.history;profiles=data.profiles;if(Object.hasOwn(data,'research'))research=data.research;
    renderOutput(null);$('backup-status').textContent='Backup restored';resetBatch();refresh();renderProfiles();renderResearch();
    form.elements.trend.value='';$('trend-info').textContent='';
  }catch(e){$('backup-status').textContent='Import failed: '+e.message}finally{input.value=''}
};
loadReference();

const theme=$('theme');function setTheme(value){document.documentElement.dataset.theme=value;theme.textContent=value==='light'?'Switch to dark mode':'Switch to light mode';theme.setAttribute('aria-pressed',String(value==='light'))}let initialTheme='dark';try{initialTheme=localStorage.getItem('aip-theme')==='light'?'light':'dark'}catch{}setTheme(initialTheme);theme.onclick=()=>{const next=document.documentElement.dataset.theme==='light'?'dark':'light';setTheme(next);try{localStorage.setItem('aip-theme',next)}catch{}};

let research=[];try{const x=JSON.parse(localStorage.getItem('aip-research')||'[]');if(Array.isArray(x))research=x.map(r=>{try{return validateTrend(r)}catch{return null}}).filter(Boolean)}catch{}
function renderResearch(){const s=$('trend-library');s.replaceChildren();const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent='Choose a saved brief';s.append(placeholder);research.forEach((r,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=r.title+' — '+r.date;s.append(o)})}
function storeResearch(next){localStorage.setItem('aip-research',JSON.stringify(next));research=next;renderResearch()}
$('trend-save').onclick=()=>{try{const r=validateTrend({title:$('trend-title').value,source:$('trend-source').value,date:$('trend-date').value,brief:form.elements.trend.value});storeResearch([...research,r].slice(-100));$('trend-info').textContent='Research saved locally. '+r.verification}catch(e){$('trend-info').textContent=e.message}};
$('trend-apply').onclick=()=>{const i=$('trend-library').value;if(i==='')return;try{const r=validateTrend(research[Number(i)]);form.elements.trend.value=r.brief;$('trend-info').textContent=r.title+' | '+r.ageDays+' days old | '+r.source+' | '+r.verification}catch(e){$('trend-info').textContent=e.message}};
$('trend-remove').onclick=()=>{const i=$('trend-library').value;if(i!==''&&confirm('Remove this research record?'))try{storeResearch(research.filter((_,j)=>j!==Number(i)));$('trend-info').textContent='Removed'}catch(e){$('trend-info').textContent=e.message}};
renderResearch();

const navLinks=[...document.querySelectorAll('.nav a')];
const screenNames=['create','history','backup','assets'];
function renderScreen({moveFocus=false}={}){
  const raw=location.hash.slice(1);
  const legacy={'history-panel':'history','backup-panel':'backup','identity-panel':'assets'};
  const name=screenNames.includes(raw)?raw:legacy[raw]||'create';
  const screen=$(`${name}-screen`);
  for(const key of screenNames)$(`${key}-screen`).hidden=key!==name;
  document.body.dataset.screen=name;
  const intro={
    create:['CREATE / WORKSPACE','Create a prompt','Set the identity, choose a format, and get a prompt ready to copy.'],
    assets:['ASSETS / REFERENCES','Reference library','Browse Aira’s lookbook or manage private references for your active influencer.'],
    history:['HISTORY / SAVED WORK','Saved prompts','Find and reuse prompts you saved on this device.'],
    backup:['BACKUP / LOCAL DATA','Backup and restore','Move your text workspace between browsers or keep a local copy.']
  }[name];
  [$('view-kicker').textContent,$('view-title').textContent,$('view-description').textContent]=intro;

  for(const link of navLinks){const active=link.hash==='#'+name;link.classList.toggle('active',active);if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current')}
  if(name==='assets')$('asset-profile').textContent=form.elements.name.value.trim()||'No influencer selected';
  if(moveFocus){window.scrollTo({top:0,behavior:'instant'});const title=$('view-title');title.tabIndex=-1;title.focus({preventScroll:true})}
}
function navigateScreen(name){
  if(location.hash!=='#'+name)window.history.pushState(null,'','#'+name);
  renderScreen({moveFocus:true});
}
for(const link of navLinks)link.addEventListener('click',e=>{
  if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  e.preventDefault();navigateScreen(link.hash.slice(1));
});
$('quick-result').addEventListener('click',event=>{
  if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  event.preventDefault();
  const heading=$('result-heading');
  heading.focus({preventScroll:true});
  heading.scrollIntoView({block:'start'});
});
function onScreenNavigation(){renderScreen({moveFocus:true})}
window.addEventListener('popstate',onScreenNavigation);
window.addEventListener('hashchange',onScreenNavigation);
renderScreen();


let batch=[];const batchList=$('batch-list');
function identityReady(){return Boolean(form.elements.name.value.trim()&&form.elements.identity.value.trim())}
function updatePlanner(){$('batch-generate').disabled=!identityReady();$('batch-hint').hidden=identityReady()}
updatePlanner();
function resetBatch(){batch=[];batchList.replaceChildren();$('batch-status').textContent='';$('batch-export').disabled=true}
resetBatch();
$('batch-generate').onclick=()=>{if(!identityReady())return;resetBatch();try{const data=Object.fromEntries(new FormData(form));data.name=data.name.trim();const count=Number($('batch-count').value);batch=planBatch(data,history.filter(h=>canonical(h.name)===canonical(data.name)),count);for(const [i,h] of batch.entries()){const li=document.createElement('li');li.textContent='Post '+(i+1)+' — '+h.outfit+' / '+h.location;const b=document.createElement('button');b.textContent='View draft';b.onclick=()=>{renderOutput(h,'Draft for '+h.name);$('output').scrollIntoView({block:'center'})};li.append(b);batchList.append(li)}$('batch-export').disabled=false;$('batch-status').textContent=batch.length+' distinct drafts generated. Not saved or published.'}catch(e){$('batch-status').textContent=e.message}};
$('batch-export').onclick=()=>{if(!batch.length)return;const url=URL.createObjectURL(new Blob([JSON.stringify(batch,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='content-plan.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
