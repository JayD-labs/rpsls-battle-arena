import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from '../public/engine.js';
import {KEY,BACKUP_KEY,RECOVERY_KEY,readSave,writeSave,readBackup} from '../public/game/storage.js';
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};};
test('old saves keep the key and previous valid snapshot',()=>{
  const storage=memory(), s=fresh(1000);
  const a=writeSave(storage,s,'');assert.equal(a.ok,true);
  s.coins=12;const b=writeSave(storage,s,a.raw);assert.equal(b.ok,true);
  assert.equal(readSave(storage,1000).state.coins,12);
  assert.equal(readBackup(storage,1000).coins,0);
});
test('corrupt primary is preserved until explicit replacement',()=>{
  const storage=memory();storage.setItem(KEY,'broken');
  storage.setItem(BACKUP_KEY,JSON.stringify(fresh(1000)));
  const loaded=readSave(storage,1000);assert.equal(loaded.blocked,true);
  assert.equal(writeSave(storage,loaded.state,loaded.raw).ok,false);
  assert.equal(storage.getItem(KEY),'broken');
  assert.equal(writeSave(storage,loaded.state,loaded.raw,{replace:true}).ok,true);
  assert.equal(storage.getItem(RECOVERY_KEY),'broken');
});
test('stale tab cannot overwrite a newer snapshot',()=>{
  const storage=memory(),s=fresh(1000);
  const a=writeSave(storage,s,'');s.coins=5;writeSave(storage,s,a.raw);
  s.coins=99;assert.equal(writeSave(storage,s,a.raw).conflict,true);
  assert.equal(readSave(storage,1000).state.coins,5);
});
