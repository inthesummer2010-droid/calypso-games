'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const Catalog=require('./portal-catalog.js');
const Recommend=require('./portal-recommend.js');

const SCHEMA=`
CREATE TABLE IF NOT EXISTS portal_game_stats (
  game TEXT PRIMARY KEY,
  plays BIGINT NOT NULL DEFAULT 0,
  likes BIGINT NOT NULL DEFAULT 0,
  dislikes BIGINT NOT NULL DEFAULT 0,
  play_ms BIGINT NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS portal_votes (
  voter TEXT NOT NULL,
  game TEXT NOT NULL,
  vote TEXT NOT NULL CHECK (vote IN ('like','dislike')),
  updated_at BIGINT NOT NULL,
  PRIMARY KEY (voter, game)
);
CREATE TABLE IF NOT EXISTS portal_player_plays (
  voter TEXT NOT NULL,
  game TEXT NOT NULL,
  plays BIGINT NOT NULL DEFAULT 0,
  last_at BIGINT NOT NULL,
  duration_ms BIGINT NOT NULL DEFAULT 0,
  PRIMARY KEY (voter, game)
);
`;

function emptyStats(){
  const stats={};
  for(const game of Catalog.games)stats[game.id]={plays:0,likes:0,dislikes:0,playMs:0,wilson:Recommend.wilson(0,0)};
  return stats;
}

function decorate(stats){
  const out=emptyStats();
  for(const [id,row] of Object.entries(stats||{})){
    if(!Catalog.valid(id))continue;
    const likes=Math.max(0,Number(row.likes)||0),dislikes=Math.max(0,Number(row.dislikes)||0);
    out[id]={plays:Math.max(0,Number(row.plays)||0),likes,dislikes,playMs:Math.max(0,Number(row.playMs||row.play_ms)||0),wilson:Recommend.wilson(likes,dislikes)};
  }
  return out;
}

function createJsonStore(file){
  let data={stats:{},votes:{},plays:{}};
  function load(){
    try{data=JSON.parse(fs.readFileSync(file,'utf8'));}catch{data={stats:{},votes:{},plays:{}};}
    data.stats=data.stats&&typeof data.stats==='object'?data.stats:{};
    data.votes=data.votes&&typeof data.votes==='object'?data.votes:{};
    data.plays=data.plays&&typeof data.plays==='object'?data.plays:{};
  }
  function save(){
    fs.mkdirSync(path.dirname(file),{recursive:true});
    const tmp=file+'.tmp';
    fs.writeFileSync(tmp,JSON.stringify(data));
    fs.renameSync(tmp,file);
  }
  load();
  return {
    kind:'json',
    async ready(){return true;},
    async snapshot(){return decorate(data.stats);},
    async voterState(voter){
      const votes=data.votes[voter]||{};
      const plays=data.plays[voter]||{};
      return {votes:{...votes},plays:{...plays}};
    },
    async recordPlay(voter,game,durationMs,now,countPlay=true){
      const stats=data.stats[game]||{plays:0,likes:0,dislikes:0,playMs:0};
      if(countPlay)stats.plays+=1;stats.playMs+=durationMs;data.stats[game]=stats;
      data.plays[voter]=data.plays[voter]||{};
      const row=data.plays[voter][game]||{plays:0,lastAt:0,durationMs:0};
      if(countPlay)row.plays+=1;row.lastAt=now;row.durationMs+=durationMs;data.plays[voter][game]=row;
      save();
      return decorate(data.stats)[game];
    },
    async recordVote(voter,game,vote,now){
      data.votes[voter]=data.votes[voter]||{};
      const previous=data.votes[voter][game]||null;
      const stats=data.stats[game]||{plays:0,likes:0,dislikes:0,playMs:0};
      if(previous==='like')stats.likes=Math.max(0,stats.likes-1);
      if(previous==='dislike')stats.dislikes=Math.max(0,stats.dislikes-1);
      if(vote==null)delete data.votes[voter][game];
      else{
        data.votes[voter][game]=vote;
        if(vote==='like')stats.likes+=1;
        if(vote==='dislike')stats.dislikes+=1;
      }
      data.stats[game]=stats;
      save();
      return {game:decorate(data.stats)[game],vote:vote||null,previous};
    },
    async close(){}
  };
}

function createPgStore(db){
  let readyPromise=null;
  async function ready(){
    if(!readyPromise)readyPromise=(async()=>{for(const sql of SCHEMA.split(';').map(s=>s.trim()).filter(Boolean))await db.query(sql);return true;})();
    return readyPromise;
  }
  async function snapshot(){
    await ready();
    const rows=(await db.query('SELECT game,plays,likes,dislikes,play_ms FROM portal_game_stats')).rows;
    const stats={};
    for(const row of rows)stats[row.game]=row;
    return decorate(stats);
  }
  return {
    kind:'postgres',
    ready,
    snapshot,
    async voterState(voter){
      await ready();
      const votes={},plays={};
      for(const row of (await db.query('SELECT game,vote FROM portal_votes WHERE voter=$1',[voter])).rows)votes[row.game]=row.vote;
      for(const row of (await db.query('SELECT game,plays,last_at,duration_ms FROM portal_player_plays WHERE voter=$1',[voter])).rows){
        plays[row.game]={plays:Number(row.plays)||0,lastAt:Number(row.last_at)||0,durationMs:Number(row.duration_ms)||0};
      }
      return {votes,plays};
    },
    async recordPlay(voter,game,durationMs,now,countPlay=true){
      await ready();
      if(countPlay){
        await db.query('INSERT INTO portal_game_stats(game,plays,play_ms) VALUES($1,1,$2) ON CONFLICT (game) DO UPDATE SET plays=portal_game_stats.plays+1, play_ms=portal_game_stats.play_ms+EXCLUDED.play_ms',[game,durationMs]);
        await db.query('INSERT INTO portal_player_plays(voter,game,plays,last_at,duration_ms) VALUES($1,$2,1,$3,$4) ON CONFLICT (voter,game) DO UPDATE SET plays=portal_player_plays.plays+1, last_at=EXCLUDED.last_at, duration_ms=portal_player_plays.duration_ms+EXCLUDED.duration_ms',[voter,game,now,durationMs]);
      }else{
        await db.query('INSERT INTO portal_game_stats(game,play_ms) VALUES($1,$2) ON CONFLICT (game) DO UPDATE SET play_ms=portal_game_stats.play_ms+EXCLUDED.play_ms',[game,durationMs]);
        await db.query('INSERT INTO portal_player_plays(voter,game,plays,last_at,duration_ms) VALUES($1,$2,0,$3,$4) ON CONFLICT (voter,game) DO UPDATE SET last_at=EXCLUDED.last_at, duration_ms=portal_player_plays.duration_ms+EXCLUDED.duration_ms',[voter,game,now,durationMs]);
      }
      return (await snapshot())[game];
    },
    async recordVote(voter,game,vote,now){
      await ready();
      const previous=(await db.query('SELECT vote FROM portal_votes WHERE voter=$1 AND game=$2',[voter,game])).rows[0]?.vote||null;
      await db.query('INSERT INTO portal_game_stats(game) VALUES($1) ON CONFLICT DO NOTHING',[game]);
      if(previous==='like')await db.query('UPDATE portal_game_stats SET likes=GREATEST(0,likes-1) WHERE game=$1',[game]);
      if(previous==='dislike')await db.query('UPDATE portal_game_stats SET dislikes=GREATEST(0,dislikes-1) WHERE game=$1',[game]);
      if(vote==null)await db.query('DELETE FROM portal_votes WHERE voter=$1 AND game=$2',[voter,game]);
      else{
        await db.query('INSERT INTO portal_votes(voter,game,vote,updated_at) VALUES($1,$2,$3,$4) ON CONFLICT (voter,game) DO UPDATE SET vote=EXCLUDED.vote, updated_at=EXCLUDED.updated_at',[voter,game,vote,now]);
        if(vote==='like')await db.query('UPDATE portal_game_stats SET likes=likes+1 WHERE game=$1',[game]);
        if(vote==='dislike')await db.query('UPDATE portal_game_stats SET dislikes=dislikes+1 WHERE game=$1',[game]);
      }
      return {game:(await snapshot())[game],vote:vote||null,previous};
    },
    async highScores(){
      try{
        const rows=(await db.query(`
          SELECT c.game, a.name, b.value, b.verification
          FROM arcade_bests_by_trust b
          JOIN arcade_categories c ON c.id=b.category
          JOIN social_accounts a ON a.code=b.code
          WHERE a.public_profile=TRUE
            AND NOT EXISTS(SELECT 1 FROM social_player_access pa WHERE pa.code=b.code AND pa.ranking_blocked=TRUE)
          ORDER BY b.value DESC, b.achieved_at ASC
          LIMIT 40`)).rows;
        return rows.map((row,i)=>({rank:i+1,game:row.game,name:row.name,value:Number(row.value)||0,verification:row.verification}));
      }catch{return [];}
    },
    async close(){if(typeof db.end==='function')await db.end();}
  };
}

async function createPortalStore({connectionString=process.env.DATABASE_URL,db,file}={}){
  if(db){
    const store=createPgStore(db);
    try{await store.ready();return store;}catch{/* fall through */}
  }
  if(connectionString){
    try{
      const {Pool}=require('pg');
      const pool=new Pool({connectionString,max:2,connectionTimeoutMillis:2500,idleTimeoutMillis:10000});
      const store=createPgStore(pool);
      await store.ready();
      store.close=async()=>{await pool.end();};
      return store;
    }catch{/* JSON fallback */}
  }
  const jsonFile=file||path.join(__dirname,'data','portal-stats.json');
  return createJsonStore(jsonFile);
}

function newVoterId(){return crypto.randomBytes(16).toString('hex');}

module.exports={createPortalStore,createJsonStore,SCHEMA,newVoterId,decorate};
