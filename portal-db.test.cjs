'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {PGlite}=require('@electric-sql/pglite');
const {createServer}=require('./server.cjs');
const {createPortalStore}=require('./portal-store.cjs');

test('portal store creates PostgreSQL tables on startup and falls back to JSON without DATABASE_URL',async()=>{
  const db=new PGlite();
  const store=await createPortalStore({db,connectionString:''});
  assert.equal(store.kind,'postgres');
  const tables=(await db.query("SELECT tablename FROM pg_tables WHERE tablename LIKE 'portal_%' ORDER BY tablename")).rows.map(r=>r.tablename);
  assert.deepEqual(tables,['portal_game_stats','portal_player_plays','portal_votes']);
  await store.close();await db.close();
  const file=path.join(os.tmpdir(),'calypso-portal-fallback-'+process.pid+'.json');
  const json=await createPortalStore({connectionString:'',file});
  assert.equal(json.kind,'json');
  await json.close();
  try{fs.unlinkSync(file);}catch{}
});

test('accounts, votes, play counts and rankings work end to end on PostgreSQL',async()=>{
  const db=new PGlite();
  const app=createServer({socialDb:db});
  const addr=await app.listen(0,'127.0.0.1');
  const origin='http://127.0.0.1:'+addr.port;
  const post=(route,body,headers={})=>fetch(origin+route,{method:'POST',headers:{'Content-Type':'application/json',Origin:origin,...headers},body:JSON.stringify(body)});
  try{
    const config=await (await fetch(origin+'/social/config')).json();
    assert.equal(config.enabled,true);
    const created=await post('/social/register',{name:'ArcadeAce',username:'arcadeace',password:'long-enough-password',avatar:0,publicProfile:true,ageConfirmed:true});
    assert.equal(created.status,201);
    const session=await created.json();
    assert.equal(typeof session.token,'string');
    const login=await post('/social/login',{identifier:'arcadeace',password:'long-enough-password'});
    assert.equal(login.status,200);
    const boot=await fetch(origin+'/api/portal/bootstrap');
    const cookie=(boot.headers.get('set-cookie')||'').split(';')[0];
    const vote=await post('/api/portal/vote',{game:'schrottflitzer',vote:'like'},{Cookie:cookie});
    assert.equal(vote.status,200);
    assert.equal((await vote.json()).stats.likes,1);
    const play=await post('/api/portal/play',{game:'schrottflitzer',durationMs:1200,countPlay:true},{Cookie:cookie});
    assert.equal((await play.json()).stats.plays,1);
    const rankings=await (await fetch(origin+'/api/portal/rankings')).json();
    const row=rankings.topRated.find(g=>g.id==='schrottflitzer');
    assert.equal(row.likes,1);
    assert.equal(rankings.mostPlayed.find(g=>g.id==='schrottflitzer').plays,1);
    const tables=(await db.query("SELECT tablename FROM pg_tables WHERE tablename IN ('social_accounts','portal_game_stats','arcade_bests') ORDER BY tablename")).rows.map(r=>r.tablename);
    assert.ok(tables.includes('social_accounts'));
    assert.ok(tables.includes('portal_game_stats'));
  }finally{
    await app.close();
    await db.close();
  }
});
