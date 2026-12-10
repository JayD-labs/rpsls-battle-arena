import {fresh,restore} from '../engine.js';

export const KEY='rpsls-arena-v1';
export const BACKUP_KEY=KEY+'-backup';
export const RECOVERY_KEY=KEY+'-recovery';
export const MIGRATION_BACKUP_KEY=KEY+'-pre-v2';
export const PRESTIGE_BACKUP_KEY=KEY+'-pre-prestige';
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
export function writeSave(storage,state,expected,{replace=false,prestigeBackup=null,migrationBackup=null}={}){
  const current=storage.getItem(KEY)??'';
  if(current!==expected)return {ok:false,conflict:true};
  const snapshot=JSON.stringify(state);
  if(prestigeBackup!==null){parseSave(prestigeBackup);storage.setItem(PRESTIGE_BACKUP_KEY,prestigeBackup);}
  if(migrationBackup!==null){parseSave(migrationBackup);if(!storage.getItem(MIGRATION_BACKUP_KEY))storage.setItem(MIGRATION_BACKUP_KEY,migrationBackup);}
  if(current===snapshot)return {ok:true,raw:snapshot};
  if(current){
    let valid=true;
    try{parseSave(current);}catch{valid=false;}
    if(!valid&&!replace)return {ok:false,corrupt:true};
    if(valid){
      if(JSON.parse(current).version===1&&state.version===2&&!storage.getItem(MIGRATION_BACKUP_KEY))storage.setItem(MIGRATION_BACKUP_KEY,current);
      storage.setItem(BACKUP_KEY,current);
    }
    else storage.setItem(RECOVERY_KEY,current);
  }
  storage.setItem(KEY,snapshot);
  return {ok:true,raw:snapshot};
}
export function readBackup(storage,now=Date.now(),key=BACKUP_KEY){
  const raw=storage.getItem(key);
  if(!raw)throw new Error('Keine lokale Sicherung verfügbar.');
  return parseSave(raw,now);
}
