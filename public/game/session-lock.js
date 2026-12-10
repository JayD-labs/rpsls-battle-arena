// Only a confirmed origin-scoped Web Lock may write a shared local save.
// Without Web Locks fail closed; an optimistic check is not atomic.
export const SESSION_LOCK='rpsls-arena-v1-writer';
export function acquireSessionLock(locks){
  if(!locks?.request)return Promise.resolve('unsupported');
  return new Promise(resolve=>{
    try{
      locks.request(SESSION_LOCK,{mode:'exclusive',ifAvailable:true},lock=>{
        if(!lock){resolve('read-only');return;}
        resolve('exclusive');
        return new Promise(()=>{});
      }).catch(()=>resolve('unsupported'));
    }catch{resolve('unsupported');}
  });
}
