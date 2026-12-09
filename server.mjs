const dbQuery=(env,sql,...params)=>env.DB.prepare(sql).bind(...params);
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const error=(message,status)=>json({error:message},status);
const RUN_LENGTH=12;
const validToken=/^[a-f0-9]{64}$/;
const validAlias=/^[\p{L}\p{N}][\p{L}\p{N} _.-]{1,19}$/u;
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
const randomToken=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const digest=async value=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))));
const random=()=>crypto.getRandomValues(new Uint32Array(1))[0]/4294967296;
async function body(request,max=40000) {
  if(!request.headers.get('content-type')?.startsWith('application/json')) throw new TypeError();
  const stream=request.body?.getReader();
  if(!stream) throw new TypeError();
  const decoder=new TextDecoder();
  let total=0, contents='';
  for(;;){
    const {value,done}=await stream.read();
    if(done) break;
    total+=value.byteLength;
    if(total>max){await stream.cancel();throw new TypeError();}
    contents+=decoder.decode(value,{stream:true});
  }
  const parsed=JSON.parse(contents+decoder.decode());
  if(!parsed || typeof parsed!=='object' || Array.isArray(parsed)) throw new TypeError();
  return parsed;
}
function viewRun(run) {
  if(!run) return null;
  const {id,history,wins,draws,finished,last}=run;
  return {id,round:history.length,wins,draws,finished,last,length:RUN_LENGTH,points:wins*2+draws};
}
async function createProfile(request,env) {
  const {value:salt}=await dbQuery(env,"INSERT INTO arena_config (key,value) VALUES ('salt',?) ON CONFLICT(key) DO UPDATE SET value=value RETURNING value",randomToken()).first();
  const day=Math.floor(Date.now()/86400000);
  const bucket=await digest(salt+'|'+day+'|'+(request.headers.get('CF-Connecting-IP')??'local'));
  const allowance=await dbQuery(env,'INSERT INTO profile_limits VALUES (?, ?, 1) ON CONFLICT(bucket) DO UPDATE SET count=count+1 WHERE count<8 RETURNING count',bucket,day).first();
  if(!allowance) return error('Für diesen Anschluss sind heute keine weiteren Profile möglich.',429);
  if(random()<.05) await dbQuery(env,'DELETE FROM profile_limits WHERE day<?',day-1).run();
  const token=randomToken();
  await dbQuery(env,'INSERT INTO profiles (id) VALUES (?)',await digest(token)).run();
  return json({token},201);
}
async function handleApi(request,env,path) {
  const method=request.method;
  if(method!=='GET' && request.headers.has('origin') && request.headers.get('origin')!==new URL(request.url).origin) return error('Anfrage abgelehnt.',403);
  if(path==='/api/ranks' && method==='GET'){
    const {results}=await dbQuery(env,'SELECT label,best_points AS points,best_wins AS wins FROM profiles WHERE best_points IS NOT NULL AND label IS NOT NULL ORDER BY best_points DESC,best_wins DESC,best_at ASC LIMIT 25').all();
    return json({entries:results});
  }
  if(path==='/api/profile' && method==='POST'){
    await body(request,1024);
    return createProfile(request,env);
  }
  const token=request.headers.get('authorization')?.replace(/^Bearer /,'');
  if(!validToken.test(token??'')) return error('Online-Profil fehlt.',401);
  const id=await digest(token);
  const profile=await dbQuery(env,'SELECT * FROM profiles WHERE id=?',id).first();
  if(!profile) return error('Online-Profil wurde nicht gefunden.',404);
  const run=profile.run ? JSON.parse(profile.run) : null;
  if(path==='/api/profile' && method==='GET') return json({label:profile.label,rev:profile.save_rev,run:viewRun(run)});
  if(path==='/api/profile' && method==='DELETE'){
    await dbQuery(env,'DELETE FROM profiles WHERE id=?',id).run();
    return json({deleted:true});
  }
  if(path==='/api/save' && method==='GET') return json({save:profile.save?JSON.parse(profile.save):null,rev:profile.save_rev});
  if(path==='/api/save' && method==='PUT'){
    const {save,rev}=await body(request);
    if(!Number.isSafeInteger(rev)) return error('Ungültige Spielstand-Version.',400);
    const normalized=restore(save);
    const updated=await dbQuery(env,'UPDATE profiles SET save=?,save_rev=save_rev+1 WHERE id=? AND save_rev=? RETURNING save_rev',JSON.stringify(normalized),id,rev).first();
    return updated?json({rev:updated.save_rev}):error('Die Online-Sicherung ist neuer. Lade sie vor dem nächsten Speichern.',409);
  }
  if(path==='/api/run' && method==='POST'){
    const {label}=await body(request,1024);
    const name=typeof label==='string'?label.trim().normalize('NFC'):'';
    if(!validAlias.test(name)) return error('Wähle einen Namen mit 2–20 Zeichen. Erlaubt sind Buchstaben, Ziffern, Leerzeichen, Punkt, Bindestrich und Unterstrich.',400);
    if(run && !run.finished) return error('Dein laufendes Duell wartet in der Arena.',409);
    const next={id:randomToken().slice(0,24),history:[],wins:0,draws:0,bot:chooseRival(3,[],random),finished:false};
    const updated=await dbQuery(env,'UPDATE profiles SET run=?,run_id=?,run_round=0,label=? WHERE id=? AND run_id IS ? RETURNING run_id',JSON.stringify(next),next.id,name,id,profile.run_id).first();
    return updated?json({label:name,run:viewRun(next)}):error('Ein Duell läuft bereits.',409);
  }
  if(path==='/api/move' && method==='POST'){
    const {round,move,runId}=await body(request,1024);
    if(!Number.isInteger(move)||move<0||move>4) return error('Ungültige Figur.',400);
    if(!run || run.finished || run.id!==runId || round!==run.history.length) return error('Diese Runde wurde bereits abgeschlossen.',409);
    const now=Date.now();
    if(now-profile.last_move<650) return error('Warte kurz, bevor du den nächsten Zug spielst.',429);
    const result=outcome(move,run.bot);
    run.last={player:move,bot:run.bot,result};
    run.history.push(move);
    if(result===1) run.wins++;
    if(result===0) run.draws++;
    run.finished=run.history.length===RUN_LENGTH;
    run.bot=run.finished?null:chooseRival(3,run.history,random);
    const points=run.wins*2+run.draws;
    const record=run.finished && (profile.best_points===null || points>profile.best_points || (points===profile.best_points && run.wins>profile.best_wins));
    const updated=await dbQuery(env,'UPDATE profiles SET run=?,run_round=?,last_move=?,best_points=?,best_wins=?,best_at=? WHERE id=? AND run_id=? AND run_round=? RETURNING run_id',
      JSON.stringify(run),run.history.length,now,record?points:profile.best_points,record?run.wins:profile.best_wins,record?now:profile.best_at,id,runId,round).first();
    return updated?json({run:viewRun(run),record}):error('Diese Runde wurde bereits abgeschlossen.',409);
  }
  return error('Unbekannter Endpunkt.',404);
}
export default {
  async fetch(request,env) {
    const path=new URL(request.url).pathname;
    if(path.startsWith('/api/')){
      if(!env.DB) return error('Online-Dienste sind gerade nicht erreichbar.',503);
      try {return await handleApi(request,env,path);}
      catch(e){
        if(e instanceof SyntaxError || e instanceof TypeError || e?.message?.startsWith('Das Dateiformat')) return error('Die Anfrage enthält ungültige Daten.',400);
        console.error('Arena API:',e?.message);
        return error('Online-Dienste sind gerade nicht erreichbar.',503);
      }
    }
    const asset=ASSETS[path==='/'?'/index.html':path];
    if(!asset || !['GET','HEAD'].includes(request.method)) return new Response('Seite nicht gefunden',{status:404});
    const [type,data]=asset;
    return new Response(request.method==='HEAD'?null:Uint8Array.from(atob(data),char=>char.charCodeAt(0)),{headers:{
      'Content-Type':type, 'Cache-Control':type.startsWith('text/')?'no-cache':'public, max-age=3600',
      'X-Content-Type-Options':'nosniff', 'Referrer-Policy':'no-referrer',
      'Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; object-src 'none'"
    }});
  }
};
