import {createServer} from 'node:http';
import {readFile,readdir} from 'node:fs/promises';
import {extname} from 'node:path';

const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const assets=new Map();
for(const file of await readdir('dist',{recursive:true})){
  const type=types[extname(file)];
  if(type) assets.set(file,{type,body:await readFile('dist/'+file)});
}

function option(name,fallback){
  const index=process.argv.indexOf(name);
  return index===-1?fallback:process.argv[index+1];
}
const host=option('--host','127.0.0.1');
const port=Number(option('--port',process.env.PORT??'5173'));
const base='/'+option('--base','').replace(/^\/+|\/+$/g,'');
const prefix=base==='/'?base:base+'/';

createServer((req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  const file=path.startsWith(prefix)?path.slice(prefix.length)||'index.html':null;
  const asset=assets.get(file);
  if(!asset||!['GET','HEAD'].includes(req.method)){
    res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});
    return res.end('Seite nicht gefunden');
  }
  res.writeHead(200,{'Content-Type':asset.type,'Cache-Control':'no-store'});
  res.end(req.method==='HEAD'?undefined:asset.body);
}).listen(port,host,()=>console.log('Arena Preview: http://'+host+':'+port+prefix));
