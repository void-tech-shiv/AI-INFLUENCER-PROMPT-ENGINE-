import {readFile,writeFile,mkdir} from 'node:fs/promises';
const names=['index.html','style.css','app.js','engine.js','catalog.js','adapters.js','social.js','storage.js','trends.js','robots.txt','sitemap.xml','guides/ai-influencer-prompt-examples.html','guides/consistent-ai-influencer.html','guides/guide.css','owner/index.html','owner/owner.css','owner/owner.js'];
const assets=Object.fromEntries(await Promise.all(names.map(async p=>[p,await readFile(new URL('../public/'+p,import.meta.url),'utf8')])));
const lookbookNames=[...new Set([...assets['index.html'].matchAll(/src="(\/lookbook\/c0590641\/[a-z0-9-]+\.webp)"/g)].map(m=>m[1]))];
if(!lookbookNames.length)throw new Error('Lookbook has no published images');
const ownerLookbookPhotos=lookbookNames.map(path=>{
  const file=path.split('/').at(-1);
  const title=assets['index.html'].split('src="'+path+'"')[1]?.split('>')[0].match(/alt="(?:Aira Mehra: )?([^"]+)"/)?.[1] || file;
  return {file,title:title.replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&#39;',"'")};
});
const wall=(await readFile(new URL('../public/fashion-wall.webp',import.meta.url))).toString('base64');
const analytics=(await readFile(new URL('./owner-analytics.js',import.meta.url),'utf8')).replace(/^export /gm,'');
const owner=await readFile(new URL('./owner-worker.js',import.meta.url),'utf8');
const template=await readFile(new URL('./worker-template.js',import.meta.url),'utf8');
await mkdir(new URL('../dist/',import.meta.url),{recursive:true});
await writeFile(new URL('../dist/worker.mjs',import.meta.url),'const assets='+JSON.stringify(assets)+';\nconst fashionWall='+JSON.stringify(wall)+';\nconst lookbookNames=new Set('+JSON.stringify(lookbookNames)+');\nconst ownerLookbookPhotos='+JSON.stringify(ownerLookbookPhotos)+';\n'+analytics+'\n'+owner+'\n'+template);
