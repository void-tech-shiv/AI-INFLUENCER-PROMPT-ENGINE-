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
api('stats').then(({days})=>{
  $('today').textContent=format(days.at(-1).visits);
  $('week').textContent=format(days.slice(-7).reduce((sum,x)=>sum+x.visits,0));
  $('total').textContent=format(days.reduce((sum,x)=>sum+x.visits,0));
  for(const {date,visits} of [...days].reverse()){
    const row=document.createElement('tr');
    for(const text of [date,format(visits)]){const cell=document.createElement('td');cell.textContent=text;row.append(cell)}
    $('daily-rows').append(row);
  }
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
