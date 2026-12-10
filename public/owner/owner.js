const $=id=>document.getElementById(id);
const target=$('owner-target'),file=$('owner-file'),confirmPublic=$('owner-public'),save=$('owner-save');
let previewURL, ready=false;
async function api(path, options) {
  const r=await fetch('/owner/api/'+path,{...options,headers:{Accept:'application/json',...options?.headers}});
  if(r.redirected||!r.headers.get('content-type')?.includes('application/json'))throw Error('Your login expired. Reload and sign in again.');
  const data=await r.json();
  if(!r.ok)throw Error(data.error||'Please try again.');
  return data;
}
function refreshSave(){save.disabled=!(ready&&target.value&&file.files.length&&confirmPublic.checked);}
function format(n){return new Intl.NumberFormat('en-IN').format(n);}
const shortDate=new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',timeZone:'UTC'});
const displayDate=date=>shortDate.format(new Date(date+'T00:00:00Z'));
function svgNode(tag,attributes){
  const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [key,value] of Object.entries(attributes))node.setAttribute(key,String(value));
  return node;
}
function renderVisitChart(days){
  const total=days.reduce((acc,d)=>acc+d.visits,0);
  const max=Math.max(1,...days.map(d=>d.visits)), svg=$('visit-bars'), slot=560/days.length;
  svg.setAttribute('aria-label','Daily page visits from '+displayDate(days[0].date)+' to '+displayDate(days.at(-1).date)+'. '+format(total)+' total. Open View details for daily counts.');
  $('visit-scale-max').textContent=format(max);
  for(const y of [1,50,99])svg.append(svgNode('line',{x1:0,x2:560,y1:y,y2:y,class:'visit-guideline'}));
  for(const [i,{date,visits}] of days.entries()){
    const h=visits/max*98;
    const bar=svgNode('rect',{x:i*slot+slot*.18,y:99-h,width:slot*.64,height:h,rx:3,class:i===days.length-1?'visit-bar visit-bar-today':'visit-bar'});
    const tooltip=svgNode('title',{});tooltip.textContent=displayDate(date)+': '+format(visits)+' visits';bar.append(tooltip);svg.append(bar);
  }
  for(const i of [...new Set([0,Math.floor(days.length/2),days.length-1])]){
    const tick=document.createElement('span');tick.textContent=displayDate(days[i].date);$('visit-dates').append(tick);
  }
  $('visit-chart').hidden=false;$('visit-details').hidden=false;
}

api('stats').then(({days})=>{
  $('today').textContent=format(days.at(-1).visits);
  $('week').textContent=format(days.slice(-7).reduce((sum,x)=>sum+x.visits,0));
  $('total').textContent=format(days.reduce((sum,x)=>sum+x.visits,0));
  for(const {date,visits} of [...days].reverse()){
    const row=document.createElement('tr');
    for(const text of [date,format(visits)]){const cell=document.createElement('td');cell.textContent=text;row.append(cell)}
    $('daily-rows').append(row);
  }
  if(days.length)renderVisitChart(days);
  $('visits-status').textContent='';
}).catch(e=>{$('visits-status').textContent=e.message});
api('photos').then(({configured,photos})=>{
  for(const {file,title} of photos)target.add(new Option(title,file));
  ready=configured;target.disabled=file.disabled=confirmPublic.disabled=!configured;
  $('owner-status').textContent=configured?'Select an edited image to preview it.':'GitHub is not connected yet. Add the GITHUB_LOOKBOOK_TOKEN secret in this Worker’s Cloudflare settings.';
  refreshSave();
}).catch(e=>{$('owner-status').textContent=e.message});
file.addEventListener('change',()=>{
  if(previewURL)URL.revokeObjectURL(previewURL);
  const f=file.files[0];const p=$('owner-preview');
  p.hidden=!f;
  if(f){previewURL=URL.createObjectURL(f);p.src=previewURL;}
  else p.removeAttribute('src');
  confirmPublic.checked=false;refreshSave();
});
confirmPublic.addEventListener('change',refreshSave);
target.addEventListener('change',()=>{confirmPublic.checked=false;refreshSave()});
async function encodeWebp(f){
  if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>10*1024*1024)throw Error('Choose a JPG, PNG or WebP up to 10 MB.');
  const image=await createImageBitmap(f);
  const c=document.createElement('canvas'),s=Math.min(1,1920/Math.max(image.width,image.height));
  c.width=Math.max(1,Math.round(image.width*s));c.height=Math.max(1,Math.round(image.height*s));
  c.getContext('2d').drawImage(image,0,0,c.width,c.height);image.close();
  const blob=await new Promise(resolve=>c.toBlob(resolve,'image/webp',.92));
  if(!blob||blob.type!=='image/webp'||blob.size>3*1024*1024)throw Error('Could not prepare a WebP under 3 MB.');
  return blob;
}
$('owner-save-form').addEventListener('submit',async event=>{
  event.preventDefault();
  if(save.disabled)return;
  const photo=target.value, image=file.files[0];
  ready=false;refreshSave();target.disabled=file.disabled=confirmPublic.disabled=true;
  $('commit-link').hidden=true;$('owner-status').textContent='Saving an edited copy…';
  try{
    const blob=await encodeWebp(image);
    const result=await api('save?file='+encodeURIComponent(photo),{method:'POST',headers:{'Content-Type':'image/webp','X-Public-Lookbook-Upload':'yes'},body:blob});
    $('commit-link').href=result.commitUrl;$('commit-link').hidden=false;
    $('owner-status').textContent='Saved to GitHub. The live gallery is unchanged.';
    confirmPublic.checked=false;
  }catch(e){$('owner-status').textContent=e.message;}
  finally{ready=true;target.disabled=file.disabled=confirmPublic.disabled=false;refreshSave();}
});
