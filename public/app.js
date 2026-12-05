import {generate,platforms,formats,outfits,poses,locations,expressions} from './engine.js';
const $=id=>document.getElementById(id), form=$('form'), status=$('status');let current=null,history=[];
try{const parsed=JSON.parse(localStorage.getItem('aip-history')||'[]');if(Array.isArray(parsed))history=parsed.filter(x=>x&&typeof x==='object');}catch{}
function options(select,items){for(const value of items){const o=document.createElement('option');o.value=o.textContent=value;select.append(o)}}
options(form.elements.platform,platforms);options(form.elements.ratio,formats);
for(const [key,items] of Object.entries({outfit:outfits,pose:poses,location:locations,expression:expressions})){const label=document.createElement('label');label.textContent=key;const select=document.createElement('select');select.name=key;options(select,['Random',...items]);label.append(select);$('choices').append(label)}
function refresh(){ $('history').textContent=history.length+' saved prompts';}
function persist(){try{localStorage.setItem('aip-history',JSON.stringify(history));refresh();return true}catch{status.textContent='Browser storage unavailable';return false}}
form.addEventListener('submit',e=>{e.preventDefault();try{const data=Object.fromEntries(new FormData(form));current=generate(data,history.filter(h=>h.name===data.name));$('output').value=current.prompt+(current.negative?'\nNegative prompt: '+current.negative:'');$('social').textContent=current.caption+' '+current.hashtags;status.textContent='Prompt ready'}catch(err){status.textContent=err.message}});
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('output').value);status.textContent='Copied'}catch{$('output').select();status.textContent='Select and copy manually'}};
$('save').onclick=()=>{if(!current)return;if(history.some(h=>h.prompt===current.prompt)){status.textContent='Already saved';return}history.push(current);if(persist())status.textContent='Saved'};
$('export').onclick=()=>{if(!current)return;const url=URL.createObjectURL(new Blob([JSON.stringify(current,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='influencer-prompt.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$('clear').onclick=()=>{if(confirm('Clear local prompt history?')){history=[];persist()}};refresh();