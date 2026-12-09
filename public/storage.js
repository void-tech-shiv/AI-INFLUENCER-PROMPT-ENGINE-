import {validateTrend} from './trends.js';

export const profileKey=name=>String(name).trim().toLowerCase();
export function validateBackup(raw){
if(!raw||![1,2].includes(raw.schema)||!Array.isArray(raw.history)||raw.history.length>5000||!raw.profiles||typeof raw.profiles!=='object'||Array.isArray(raw.profiles))throw Error('Invalid backup');
const history=raw.history.map(h=>{if(!h||typeof h.name!=='string'||typeof h.prompt!=='string'||h.prompt.length>20000||!['outfit','pose','location'].every(k=>typeof h[k]==='string'))throw Error('Invalid history item');return Object.fromEntries(Object.entries(h).filter(([k,v])=>['name','prompt','outfit','pose','location','expression','lighting','lens','hair','platform','ratio','mode','negative','trend','caption','hashtags','altText','storyText','disclosure','framing','angle','accessories','headDirection','gaze'].includes(k)&&typeof v==='string'))});
const entries=Object.entries(raw.profiles);if(entries.length>200||entries.some(([k,v])=>!k.trim()||k.length>200||typeof v!=='string'||v.length>10000))throw Error('Invalid profiles');
const result={schema:raw.schema,history,profiles:Object.fromEntries(entries)};
if(raw.schema===2){
  if(!Array.isArray(raw.research)||raw.research.length>100)throw Error('Invalid research notebook');
  result.research=raw.research.map((record,index)=>{
    if(!record||!['title','brief','date','source'].every(key=>typeof record[key]==='string'))throw Error('Invalid research record '+(index+1));
    try{return validateTrend(record)}catch(error){throw Error('Invalid research record '+(index+1)+': '+error.message)}
  });
}
return result;
}
function db(){return new Promise((resolve,reject)=>{const r=indexedDB.open('aip-references',1);r.onupgradeneeded=()=>r.result.createObjectStore('images');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Reference database blocked'))})}
async function transaction(mode,action){const d=await db();try{return await new Promise((resolve,reject)=>{const t=d.transaction('images',mode);const r=action(t.objectStore('images'));t.oncomplete=()=>resolve(r.result);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error||Error('Transaction aborted'));})}finally{d.close()}}
export const saveReference=(name,blob)=>transaction('readwrite',s=>s.put(blob,profileKey(name)));
export const getReference=name=>transaction('readonly',s=>s.get(profileKey(name)));
export const deleteReference=name=>transaction('readwrite',s=>s.delete(profileKey(name)));
