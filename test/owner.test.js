import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {isPublicVisit,visitDate,dailyStats} from '../scripts/owner-analytics.js';
execFileSync(process.execPath,['scripts/build-worker.mjs']);
const {default:worker}=await import('../dist/worker.mjs');
const origin='https://prompt.codedev.co.in';
const issuer='https://studio-test.cloudflareaccess.com';
const e={ACCESS_TEAM:'studio-test.cloudflareaccess.com',ACCESS_AUD:'studio-audience',OWNER_EMAIL:'owner@example.com',GITHUB_LOOKBOOK_TOKEN:'test-only-no-real-token'};
const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048});
const jwk={...publicKey.export({format:'jwk'}),kid:'studio-test-key',alg:'RS256'};
const pack=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
const jwt=(overrides={},mutate=false)=>{
 const unsigned=pack({alg:'RS256',kid:jwk.kid})+'.'+pack({iss:issuer,aud:[e.ACCESS_AUD],email:e.OWNER_EMAIL,exp:Date.now()/1000+300,...overrides});
 const sig=sign('sha256',Buffer.from(unsigned),privateKey);
 if(mutate)sig[0]^=1;
 return unsigned+'.'+sig.toString('base64url');
};
const req=(path,{token='',host=origin,method='GET',headers={},body}={},env=e,ctx)=>worker.fetch(new Request(host+path,{method,body,headers:{...(token?{'Cf-Access-Jwt-Assertion':token}:{}),...headers}}),env,ctx);
test('public site and SEO guides stay public while owner routes require a verified owner',async t=>{
 t.mock.method(globalThis,'fetch',async url=>{assert.equal(url,issuer+'/cdn-cgi/access/certs');return Response.json({keys:[jwk]})});
 for(const p of ['/','/robots.txt','/sitemap.xml','/guides/ai-influencer-prompt-examples.html','/guides/consistent-ai-influencer.html'])assert.equal((await req(p)).status,200,p);
 assert.equal((await req('/owner')).status,403);
 assert.equal((await req('/owner/api/stats')).status,403);
 for(const token of [jwt({email:'someone-else@example.com'}),jwt({aud:['wrong']}),jwt({exp:10}),jwt({},true)])assert.equal((await req('/owner',{token})).status,403);
 assert.equal((await req('/owner',{token:jwt(),host:'https://studio.workers.dev'})).status,403);
 const page=await req('/owner',{token:jwt()});assert.equal(page.status,200);
 assert.match(page.headers.get('x-robots-tag'),/noindex/);
 assert.match(page.headers.get('cache-control'),/no-store/);
 assert.match(await page.text(),/Daily visits/);
});
test('photos save only to existing public allowlisted paths using the current GitHub SHA',async t=>{
 const sha='a'.repeat(40),commit='b'.repeat(40);const calls=[];
 t.mock.method(globalThis,'fetch',async (url,opts)=>{
  if(url===issuer+'/cdn-cgi/access/certs')return Response.json({keys:[jwk]});
  assert.match(url,/^https:\/\/api.github.com\/repos\/void-tech-shiv\/AI-INFLUENCER-PROMPT-ENGINE-\/contents\/post-44\.webp/);
  assert.equal(opts.headers.Authorization,'Bearer '+e.GITHUB_LOOKBOOK_TOKEN);calls.push(opts.method??'GET');
  return opts.method==='PUT'?(
    assert.deepEqual(((o)=>[o.branch,o.sha])(JSON.parse(opts.body)),['aira-lookbook-v1',sha]),
    Response.json({commit:{sha:commit}})
  ):Response.json({path:'post-44.webp',type:'file',sha});
 });
 const good={method:'POST',token:jwt(),headers:{Origin:origin,'X-Public-Lookbook-Upload':'yes','Content-Type':'image/webp'}};
 const original=await (await req('/fashion-wall.webp')).arrayBuffer();
 assert.equal((await req('/owner/api/save?file=.github%2Fworkflows%2Fci.yml',{...good,body:original})).status,400);
 assert.equal((await req('/owner/api/save?file=post-43.webp',{...good,body:original})).status,400);
 assert.equal((await req('/owner/api/save?file=post-44.webp',{...good,headers:{...good.headers,Origin:'https://other.example'},body:original})).status,403);
 assert.equal((await req('/owner/api/save?file=post-44.webp',{...good,body:'not a webp'})).status,400);
 assert.equal((await req('/owner/api/save?file=post-44.webp',{...good,body:original},{...e,GITHUB_LOOKBOOK_TOKEN:''})).status,503);
 const r=await req('/owner/api/save?file=post-44.webp',{...good,body:original});assert.equal(r.status,200);
 assert.equal((await r.json()).commitUrl,'https://github.com/void-tech-shiv/AI-INFLUENCER-PROMPT-ENGINE-/commit/'+commit);
 assert.deepEqual(calls,['GET','PUT']);
});
test('analytics rolls daily in IST, filters non-visits, and zero-fills 14 days',async()=>{
 assert.equal(visitDate(new Date('2026-12-10T18:29:59Z')),'2026-12-10');
 assert.equal(visitDate(new Date('2026-12-10T18:30:00Z')),'2026-12-11');
 const browser={headers:{'User-Agent':'Mozilla/5.0 Chrome/133','Sec-Fetch-Mode':'navigate','Sec-Fetch-Dest':'document'}};
 assert.equal(isPublicVisit(new Request(origin+'/',browser)),true);
 assert.equal(isPublicVisit(new Request(origin+'/owner',browser)),false);
 assert.equal(isPublicVisit(new Request(origin+'/',{headers:{...browser.headers,'User-Agent':'Googlebot'}})),false);
 let writes=0;
 const db={prepare(q){return {bind(){return {async all(){return {results:[{day:'2026-12-11',visits:7}]}},async run(){assert.match(q,/ON CONFLICT/);writes++}}}}}};
 const days=(await dailyStats(db,new Date('2026-12-10T18:30:00Z'))).days;assert.equal(days.length,14);
 assert.deepEqual(days[0],{date:'2026-11-28',visits:0});assert.deepEqual(days.at(-1),{date:'2026-12-11',visits:7});
 const pending=[];assert.equal((await req('/',browser,{ANALYTICS:db},{waitUntil:p=>pending.push(p)})).status,200);
 await Promise.all(pending);assert.equal(writes,1);
});

test('verified browser Access context and signed cookie work; unverified claims do not',async t=>{
 t.mock.method(globalThis,'fetch',async url=>{assert.equal(url,issuer+'/cdn-cgi/access/certs');return Response.json({keys:[jwk]})});
 const ctx=(aud=e.ACCESS_AUD,email=e.OWNER_EMAIL)=>({access:{aud,async getIdentity(){return{email}}}});
 assert.equal((await req('/owner',{},e,ctx())).status,200);
 assert.equal((await req('/owner/api/photos',{},e,ctx())).status,200);
 assert.equal((await req('/owner',{host:'https://studio.workers.dev'},e,ctx())).status,403);
 assert.equal((await req('/owner',{},e,ctx('wrong'))).status,403);
 assert.equal((await req('/owner',{},e,ctx(e.ACCESS_AUD,'other@example.com'))).status,403);
 assert.equal((await req('/owner',{headers:{Cookie:'x=1; CF_Authorization='+jwt()}})).status,200);
 assert.equal((await req('/owner',{token:jwt({},true),headers:{Cookie:'CF_Authorization='+jwt()}})).status,200);
 assert.equal((await req('/owner',{headers:{Cookie:'CF_Authorization='+jwt({},true)}})).status,403);
 assert.equal((await req('/owner',{headers:{'Cf-Access-Authenticated-User-Email':e.OWNER_EMAIL}})).status,403);
});
