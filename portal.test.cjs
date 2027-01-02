'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),http=require('node:http');
const {createServer}=require('./server.cjs');
const Catalog=require('./portal-catalog.js');
const Recommend=require('./portal-recommend.js');

test('recommendation engine ranks liked genres higher and hides disliked games',()=>{
  const stats=Object.fromEntries(Catalog.games.map(game=>[game.id,{plays:10,likes:8,dislikes:1}]));
  stats['neon-galaxy-pinball']={plays:40,likes:30,dislikes:2};
  const profile=Recommend.recordVote(Recommend.recordPlay(Recommend.emptyProfile(),'neon-galaxy-pinball',120000),'neon-galaxy-pinball','like');
  const ranked=Recommend.rank(Catalog.games,{profile,stats,current:'snake'});
  assert.equal(ranked.some(row=>row.game.id==='snake'),false);
  const pinball=ranked.findIndex(row=>row.game.id==='neon-galaxy-pinball');
  const fishing=ranked.findIndex(row=>row.game.id==='neon-harbor-fishing');
  assert.ok(pinball>=0&&pinball<fishing);
  const disliked=Recommend.recordVote(profile,'neon-paintball-arena','dislike');
  const after=Recommend.rank(Catalog.games,{profile:disliked,stats});
  assert.ok(after.findIndex(row=>row.game.id==='neon-paintball-arena')>after.length/2);
});

test('portal pages, html5 games, votes, rankings and legal routes respond cleanly',async()=>{
  const file=path.join(os.tmpdir(),'calypso-portal-'+process.pid+'.json');
  try{fs.unlinkSync(file);}catch{}
  const app=createServer({portalStoreFile:file});
  const addr=await app.listen(0,'127.0.0.1');
  const origin='http://127.0.0.1:'+addr.port;
  const get=route=>fetch(origin+route);
  try{
    for(const route of ['/','/rankings','/profile','/lobby','/achievements','/play/snake','/play/schrottflitzer','/play/neon-galaxy-pinball','/hub','/online','/impressum','/datenschutz','/nutzungsbedingungen','/kontakt','/spiele/snake','/spiele/schrottflitzer','/spiele/neon-monster-truck-stunt/','/spiele/neon-galaxy-pinball/game.js','/portal/portal.css','/portal/covers/neon-rhythm-drums.png','/audio/sfx/ui_click.ogg','/audio/music/01_calypso_hub_theme.ogg','/music/hub.mp3','/online-config.json']){
      const res=await get(route);
      assert.equal(res.status,200,route);
    }
    const home=await (await get('/')).text();
    assert.match(home,/Recommended For You/);
    assert.match(home,/Multiplayer &amp; Classics/);
    assert.match(home,/Genre Discovery/);
    assert.match(home,/allowfullscreen/);
    const royal=await get('/portal/covers/royal.png');
    const salvage=await get('/portal/covers/salvage.png');
    assert.equal(royal.status,200);
    assert.equal(salvage.status,200);
    assert.ok(Number(royal.headers.get('content-length')||0)>20000);
    assert.ok(Number(salvage.headers.get('content-length')||0)>20000);
    assert.match(home,/Like/);
    assert.match(home,/Light mode/);
    assert.match(home,/data-theme="dark"/);
    assert.match(home,/Account &amp; Profile/);
    assert.doesNotMatch(home,/qa-review/);
    const qaPage=await get('/qa-review');
    assert.equal(qaPage.status,200);
    assert.match(await qaPage.text(),/QA-Review/);
    const qaLocal=await get('/api/qa-bugs');
    assert.equal(qaLocal.status,200);
    const qaRemote=await new Promise((resolve,reject)=>{
      const req=http.get({hostname:'127.0.0.1',port:addr.port,path:'/api/qa-bugs',headers:{Host:'calypso-games.onrender.com'}},res=>{res.resume();resolve(res.statusCode);});
      req.on('error',reject);
    });
    assert.equal(qaRemote,403);
    const bootRes=await get('/api/portal/bootstrap');
    const boot=await bootRes.json();
    assert.equal(boot.catalog.length,Catalog.games.length);
    const cookie=bootRes.headers.get('set-cookie')||'';
    assert.match(cookie,/calypso_portal=/);
    const vote=await fetch(origin+'/api/portal/vote',{method:'POST',headers:{'Content-Type':'application/json',Origin:origin,Cookie:cookie.split(';')[0]},body:JSON.stringify({game:'neon-galaxy-pinball',vote:'like'})});
    assert.equal(vote.status,200);
    const voted=await vote.json();
    assert.equal(voted.stats.likes,1);
    const again=await fetch(origin+'/api/portal/vote',{method:'POST',headers:{'Content-Type':'application/json',Origin:origin,Cookie:cookie.split(';')[0]},body:JSON.stringify({game:'neon-galaxy-pinball',vote:'like'})});
    assert.equal((await again.json()).stats.likes,1);
    const play=await fetch(origin+'/api/portal/play',{method:'POST',headers:{'Content-Type':'application/json',Origin:origin,Cookie:cookie.split(';')[0]},body:JSON.stringify({game:'snake',durationMs:0,countPlay:true})});
    assert.equal((await play.json()).stats.plays,1);
    const rankings=await (await get('/api/portal/rankings')).json();
    assert.ok(rankings.topRated.length>=26);
    assert.ok(rankings.mostPlayed[0].plays>=1);
    const recs=await (await get('/api/portal/recommend?current=snake&limit=8')).json();
    assert.equal(recs.items.length,8);
    for(const id of Catalog.html5Ids){
      const res=await get('/spiele/'+id+'/');
      assert.equal(res.status,200,id);
      assert.match(res.headers.get('content-type')||'',/text\/html/);
    }
    for(const id of Catalog.hubIds){
      const res=await get('/spiele/'+id);
      assert.equal(res.status,200,id);
    }
  }finally{
    await app.close();
    try{fs.unlinkSync(file);}catch{}
  }
});
