import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
export function makeDB(){
  const db=new DatabaseSync(':memory:');
  db.exec(readFileSync('drizzle/0001_arena.sql','utf8'));
  return {prepare:sql=>({bind:(...args)=>({
    first:async()=>db.prepare(sql).get(...args)??null,
    all:async()=>({results:db.prepare(sql).all(...args)}),
    run:async()=>db.prepare(sql).run(...args)
  })})};
}
