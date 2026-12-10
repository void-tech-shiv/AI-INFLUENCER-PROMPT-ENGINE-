const types={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8'};
export default {async fetch(request,env,ctx){const u=new URL(request.url);if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405,headers:{Allow:'GET, HEAD'}});if(u.pathname.startsWith('/lookbook/'))return serveLookbook(request,u,env,ctx);if(u.pathname==='/health')return new Response(request.method==='HEAD'?null:JSON.stringify({ok:true,version:'0.15.5'}),{headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});if(u.pathname==='/fashion-wall.webp')return new Response(request.method==='HEAD'?null:Uint8Array.from(atob(fashionWall),c=>c.charCodeAt(0)),{headers:{'Content-Type':'image/webp','Cache-Control':'public, max-age=86400','X-Content-Type-Options':'nosniff'}});const key=u.pathname==='/'?'index.html':u.pathname.slice(1);if(!Object.hasOwn(assets,key))return new Response('Not found',{status:404});return new Response(request.method==='HEAD'?null:assets[key],{headers:{'Content-Type':types[key.split('.').pop()],'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Permissions-Policy':'camera=(), microphone=(), geolocation=()','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' blob: data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; connect-src 'self'; form-action 'self'"}})}};

// The public route exposes only these build-time allowlisted lookbook paths, not the bucket.
async function serveLookbook(request,url,env,ctx){
  const isHead=request.method==='HEAD';
  if(!lookbookNames.has(url.pathname))return new Response(isHead?null:'Not found',{status:404});
  let cache,cacheKey;
  if(!isHead&&ctx&&globalThis.caches?.default){
    cache=globalThis.caches.default;
    cacheKey=new Request(url.origin+url.pathname);
    try{const hit=await cache.match(cacheKey);if(hit)return hit}catch{/* cache is optional */}
  }
  if(!env?.LOOKBOOK)return new Response(isHead?null:'Media unavailable',{status:503});
  const key='prompt-studio'+url.pathname.slice('/lookbook'.length);
  let object;
  try{object=await (isHead?env.LOOKBOOK.head(key):env.LOOKBOOK.get(key))}catch{
    return new Response(isHead?null:'Media unavailable',{status:503});
  }
  if(!object)return new Response(isHead?null:'Not found',{status:404});
  const headers={'Content-Type':'image/webp','Content-Length':String(object.size),
    'X-Content-Type-Options':'nosniff','Cache-Control':'public, max-age=604800, immutable'};
  if(object.httpEtag)headers.ETag=object.httpEtag;
  const response=new Response(isHead?null:object.body,{headers});
  if(cache)ctx.waitUntil(cache.put(cacheKey,response.clone()).catch(()=>{}));
  return response;
}
