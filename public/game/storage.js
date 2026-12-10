import {fresh,restore} from '../engine.js';

export const KEY='rpsls-arena-v1';
export const BACKUP_KEY=KEY+'-backup';
export const RECOVERY_KEY=KEY+'-recovery';
export const parseSave=(raw,now=Date.now())=>restore(JSON.parse(raw),now);

// Never replace unreadable data automatically. A user must explicitly import,
// restore a backup, or reset. Keep the primary raw payload available for export.
export function readSave(storage,now=Date.now()){
  let raw='';
  try{
    raw=storage.getItem(KEY)??'';
    if(!raw)return {state:fresh(now),raw,blocked:false,warning:''};
    return {state:parseSave(raw,now),raw,blocked:false,warning:''};
  }catch{
    let backup=null;
    try{const b=storage.getItem(BACKUP_KEY);if(b)backup=parseSave(b,now);}catch{}
    return {state:backup??fresh(now),raw,blocked:true,warning:backup?'Spielstand beschädigt. Eine Sicherung ist verfügbar. Bitte in den Einstellungen wiederherstellen.':'Spielstand konnte nicht gelesen werden. Automatisches Speichern pausiert.'};
  }
}

// Optimistic stale-write guard. Does not provide a cross-process atomic lock.
export function writeSave(storage,state,expected,{replace=false}={}){
  const current=storage.getItem(KEY)??'';
  if(current!==expected)return {ok:false,conflict:true};
  const snapshot=JSON.stringify(state);
  if(current===snapshot)return {ok:true,raw:snapshot};
  if(current){
    let valid=true;
    try{parseSave(current);}catch{valid=false;}
    if(!valid&&!replace)return {ok:false,corrupt:true};
    if(valid)storage.setItem(BACKUP_KEY,current);
    else storage.setItem(RECOVERY_KEY,current);
  }
  storage.setItem(KEY,snapshot);
  return {ok:true,raw:snapshot};
}
export function readBackup(storage,now=Date.now()){
  const raw=storage.getItem(BACKUP_KEY);
  if(!raw)throw new Error('Keine lokale Sicherung verfügbar.');
  return parseSave(raw,now);
}
