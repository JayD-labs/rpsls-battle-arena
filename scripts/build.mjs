import {readFile,mkdir,writeFile,readdir,cp} from 'node:fs/promises';
const types={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',mjs:'text/javascript; charset=utf-8',png:'image/png',webp:'image/webp'};
const assets={};
for(const entry of await readdir('public',{recursive:true,withFileTypes:true})){
  if(!entry.isFile()) continue;
  const file=entry.parentPath+'/'+entry.name;
  assets['/'+file.slice(7)]=[types[entry.name.split('.').at(-1)],(await readFile(file)).toString('base64')];
}
const engine=(await readFile('public/engine.mjs','utf8')).replace(/^export /gm,'');
const worker=await readFile('server.mjs','utf8');
await mkdir('dist/server',{recursive:true});
await mkdir('dist/.openai',{recursive:true});
await cp('.openai/hosting.json','dist/.openai/hosting.json');
await writeFile('dist/server/index.js','const ASSETS=Object.assign(Object.create(null),'+JSON.stringify(assets)+');\n'+engine+'\n'+worker);
