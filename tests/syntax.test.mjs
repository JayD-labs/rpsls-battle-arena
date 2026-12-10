import test from 'node:test';
import {readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
test('syntax check every shipped JavaScript module and script',()=>{
  for(const dir of ['public','scripts','tests'])for(const name of readdirSync(dir,{recursive:true}).filter(x=>/\.(?:js|mjs)$/.test(x))){
    execFileSync(process.execPath,['--check',resolve(dir,name)],{stdio:'pipe'});
  }
});
