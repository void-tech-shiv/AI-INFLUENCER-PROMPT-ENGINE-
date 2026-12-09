import {readFile,writeFile,mkdir} from 'node:fs/promises';
const names=['index.html','style.css','app.js','engine.js','catalog.js','adapters.js','social.js','storage.js','trends.js'];
const assets=Object.fromEntries(await Promise.all(names.map(async p=>[p,await readFile(new URL('../public/'+p,import.meta.url),'utf8')])));
const wall=(await readFile(new URL('../public/fashion-wall.webp',import.meta.url))).toString('base64');
const template=await readFile(new URL('./worker-template.js',import.meta.url),'utf8');
await mkdir(new URL('../dist/',import.meta.url),{recursive:true});
await writeFile(new URL('../dist/worker.mjs',import.meta.url),'const assets='+JSON.stringify(assets)+';\nconst fashionWall='+JSON.stringify(wall)+';\n'+template);
