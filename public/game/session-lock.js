// A held origin-scoped Web Lock serializes active game sessions. On older
// browsers the storage module still rejects stale writes optimistically.
export const SESSION_LOCK='rpsls-arena-v1-writer';
export function acquireSessionLock(locks){
  if(!locks?.request)return Promise.resolve('optimistic');
  return new Promise(resolve=>{
    try{
      locks.request(SESSION_LOCK,{mode:'exclusive',ifAvailable:true},lock=>{
        if(!lock){resolve('read-only');return;}
        resolve('exclusive');
        // The document owns the lock until its execution context is destroyed.
        return new Promise(()=>{});
      }).catch(()=>resolve('optimistic'));
    }catch{resolve('optimistic');}
  });
}
