import {cp,rm,readdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

await rm('dist',{recursive:true,force:true});
await cp('public','dist',{recursive:true});

// Cache every shipped static asset, with a content-derived release key.
const files=(await readdir('dist',{recursive:true})).filter(f=>/\.(html|css|js|png|webp|svg|webmanifest|json|woff2?)$/.test(f)&&f!=='sw.js').sort();
const hash=createHash('sha256');
for(const f of files){hash.update(f);hash.update(await readFile('dist/'+f));}
const template=await readFile('dist/sw.js','utf8');hash.update(template);
const worker=template.replace(/const CACHE=.*?;/,"const CACHE='rpsls-arena-"+hash.digest('hex').slice(0,16)+"-'+encodeURIComponent(self.registration.scope);").replace(/const shell=.*?;/,'const shell='+JSON.stringify(['./',...files.map(f=>'./'+f)])+';');
await writeFile('dist/sw.js',worker);
