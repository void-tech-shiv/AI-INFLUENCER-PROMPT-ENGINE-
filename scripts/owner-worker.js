const STUDIO_HOST='prompt.codedev.co.in';
const STUDIO_ORIGIN='https://'+STUDIO_HOST;
const LOOKBOOK_REPO='void-tech-shiv/AI-INFLUENCER-PROMPT-ENGINE-';
const LOOKBOOK_BRANCH='aira-lookbook-v1';
const MAX_UPLOAD=3*1024*1024;
const PRIVATE_HEADERS={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff'};
const OWNER_ASSETS={'/owner':'owner/index.html','/owner/':'owner/index.html','/owner/owner.css':'owner/owner.css','/owner/owner.js':'owner/owner.js'};
let ownerKeys;
const jsonOwner=(value,status=200)=>Response.json(value,{status,headers:PRIVATE_HEADERS});
function b64url(value){
  if(typeof value!=='string'||!/^[A-Za-z0-9_-]+$/.test(value))throw Error('invalid token');
  return Uint8Array.from(atob(value.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
}
const tokenJSON=value=>JSON.parse(new TextDecoder().decode(b64url(value)));
async function getOwnerKeys(issuer,force=false){
  if(!force&&ownerKeys?.issuer===issuer&&ownerKeys.until>Date.now())return ownerKeys.keys;
  const r=await fetch(issuer+'/cdn-cgi/access/certs',{redirect:'error',signal:AbortSignal.timeout(4500)});
  if(!r.ok)throw Error('issuer keys unavailable');
  const {keys}=await r.json();
  if(!Array.isArray(keys))throw Error('issuer keys unavailable');
  ownerKeys={issuer,keys,until:Date.now()+300000};
  return keys;
}
async function authorizedOwner(req,env,ctx){
  if(new URL(req.url).origin!==STUDIO_ORIGIN || !env?.OWNER_EMAIL || !env?.ACCESS_AUD || !/^[a-z0-9-]+\.cloudflareaccess\.com$/.test(env.ACCESS_TEAM||''))return false;
  const expectedEmail=env.OWNER_EMAIL.toLowerCase();
  // Use the runtime's verified Access context for a browser login when available.
  // The audience and exact owner email still have to match this application.
  if(ctx?.access?.aud===env.ACCESS_AUD){
    try{
      const identity=await ctx.access.getIdentity();
      if(typeof identity?.email==='string' && identity.email.toLowerCase()===expectedEmail)return true;
    }catch{/* Fall back to a cryptographically verified application token. */}
  }
  const fromHeader=req.headers.get('Cf-Access-Jwt-Assertion');
  const fromCookie=(req.headers.get('Cookie')||'').match(/(?:^|;\s*)CF_Authorization=([A-Za-z0-9_.-]+)(?=;|$)/)?.[1];
  for(const raw of new Set([fromHeader,fromCookie]))if(await verifyOwnerToken(raw,env,expectedEmail))return true;
  return false;
}
async function verifyOwnerToken(raw,env,expectedEmail){
  if(!raw||raw.length>8192)return false;
  const p=raw.split('.');if(p.length!==3)return false;
  try{
    const [head,payload,signature]=p;
    const h=tokenJSON(head), c=tokenJSON(payload), now=Math.floor(Date.now()/1000), issuer='https://'+env.ACCESS_TEAM;
    if(h.alg!=='RS256'||typeof h.kid!=='string'||c.iss!==issuer||
       ![c.aud].flat().includes(env.ACCESS_AUD)||typeof c.email!=='string'||c.email.toLowerCase()!==expectedEmail||
       typeof c.exp!=='number'||c.exp<=now||(c.nbf!=null&&(typeof c.nbf!=='number'||c.nbf>now)))return false;
    let key=(await getOwnerKeys(issuer)).find(j=>j.kid===h.kid&&j.kty==='RSA'&&(!j.alg||j.alg==='RS256'));
    // Refresh once for rotation, throttled by the cache duration on subsequent valid keys.
    if(!key&&(!ownerKeys?.refreshed||ownerKeys.refreshed+30000<Date.now())){
      const keys=await getOwnerKeys(issuer,true);ownerKeys.refreshed=Date.now();
      key=keys.find(j=>j.kid===h.kid&&j.kty==='RSA'&&(!j.alg||j.alg==='RS256'));
    }
    if(!key)return false;
    const pub=await crypto.subtle.importKey('jwk',key,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
    return await crypto.subtle.verify('RSASSA-PKCS1-v1_5',pub,b64url(signature),new TextEncoder().encode(head+'.'+payload));
  }catch{return false;}
}
async function readPhoto(req){
  const header=req.headers.get('Content-Length');
  if(header&&Number(header)>MAX_UPLOAD)throw Error('Photo exceeds 3 MB.');
  if(req.headers.get('Content-Type')!=='image/webp'||!req.body)throw Error('Choose a valid WebP image.');
  const stream=req.body.getReader(),chunks=[];
  let total=0;
  for(;;){
    const {done,value}=await stream.read();if(done)break;
    total+=value.byteLength;if(total>MAX_UPLOAD){await stream.cancel();throw Error('Photo exceeds 3 MB.');}
    chunks.push(value);
  }
  const data=new Uint8Array(total);let offset=0;
  for(const c of chunks){data.set(c,offset);offset+=c.length}
  const read=(i,n)=>String.fromCharCode(...data.subarray(i,i+n));
  // Canvas output is a RIFF WebP. Reject non-image uploads and mismatched framing.
  if(total<20||read(0,4)!=='RIFF'||read(8,4)!=='WEBP'||!['VP8 ','VP8L','VP8X'].includes(read(12,4))||
    new DataView(data.buffer).getUint32(4,true)+8!==total)throw Error('Choose a valid WebP image.');
  let binary='';for(let i=0;i<data.length;i+=8192)binary+=String.fromCharCode(...data.subarray(i,i+8192));
  return btoa(binary);
}
async function saveLookbookPhoto(req,url,env){
  if(req.headers.get('Origin')!==STUDIO_ORIGIN||req.headers.get('X-Public-Lookbook-Upload')!=='yes')return jsonOwner({error:'Open the owner dashboard to save.'},403);
  if(!env.GITHUB_LOOKBOOK_TOKEN)return jsonOwner({error:'GitHub is not connected yet.'},503);
  const file=url.searchParams.get('file')||'';
  if(!ownerLookbookPhotos.some(x=>x.file===file))return jsonOwner({error:'This is not an existing public lookbook photo.'},400);
  let content;
  try{content=await readPhoto(req)}catch(e){return jsonOwner({error:e.message},400)}
  const remote='https://api.github.com/repos/'+LOOKBOOK_REPO+'/contents/'+encodeURIComponent(file);
  const headers={Authorization:'Bearer '+env.GITHUB_LOOKBOOK_TOKEN,Accept:'application/vnd.github.object+json','User-Agent':'Prompt-Studio-Owner','X-GitHub-Api-Version':'2022-11-28'};
  try{
    const source=await fetch(remote+'?ref='+LOOKBOOK_BRANCH,{headers,redirect:'error',signal:AbortSignal.timeout(8000)});
    if(!source.ok)return jsonOwner({error:'GitHub could not read this lookbook photo. Check the repo-scoped credential.'},502);
    const item=await source.json();
    if(item.type!=='file'||!/^[a-f0-9]{40}$/.test(item.sha||'')||item.path!==file)return jsonOwner({error:'The target file could not be verified.'},409);
    const write=await fetch(remote,{method:'PUT',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({message:'Update Aira lookbook photo: '+file,content,sha:item.sha,branch:LOOKBOOK_BRANCH}),redirect:'error',signal:AbortSignal.timeout(15000)});
    if(write.status===409||write.status===422)return jsonOwner({error:'The archive changed or GitHub rejected the upload. Reload and try again.'},409);
    if(!write.ok)return jsonOwner({error:'GitHub rejected the save. Check Contents write access.'},502);
    const result=await write.json(),sha=result?.commit?.sha;
    if(!/^[a-f0-9]{40}$/.test(sha||''))return jsonOwner({error:'GitHub did not return a verified commit. Check the archive before retrying.'},502);
    return jsonOwner({saved:true,commitUrl:'https://github.com/'+LOOKBOOK_REPO+'/commit/'+sha});
  }catch{return jsonOwner({error:'GitHub could not confirm the save. Check the archive before retrying.'},502);}
}
async function serveOwner(request,url,env,ctx){
  if(!await authorizedOwner(request,env,ctx)){
    if(request.method==='GET'&&(url.pathname==='/owner'||url.pathname==='/owner/')){
      return new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Owner sign-in | Prompt Studio</title><h1>Owner sign-in required</h1><p>Use the one-time code sent to your approved email. There is no password.</p><p>If you just signed in, <a href="/cdn-cgi/access/logout">sign out</a> and open <a href="/owner">Owner dashboard</a> again.</p>',{status:403,headers:{...publicHeaders('owner/index.html'),...PRIVATE_HEADERS}});
    }
    return jsonOwner({error:'Owner sign-in required.'},403);
  }
  if(url.pathname==='/owner/api/stats'&&request.method==='GET'){
    if(!env.ANALYTICS)return jsonOwner({error:'Visits are not configured yet.'},503);
    try{return jsonOwner(await dailyStats(env.ANALYTICS));}catch{return jsonOwner({error:'Visits temporarily unavailable.'},503);}
  }
  if(url.pathname==='/owner/api/photos'&&request.method==='GET')return jsonOwner({configured:Boolean(env.GITHUB_LOOKBOOK_TOKEN),photos:ownerLookbookPhotos});
  if(url.pathname==='/owner/api/save'&&request.method==='POST')return saveLookbookPhoto(request,url,env);
  const entry=Object.hasOwn(OWNER_ASSETS,url.pathname)?OWNER_ASSETS[url.pathname]:null;
  if(entry&&['GET','HEAD'].includes(request.method))return new Response(request.method==='HEAD'?null:assets[entry],{headers:{...publicHeaders(entry),...PRIVATE_HEADERS}});
  return jsonOwner({error:'Not found.'},404);
}
