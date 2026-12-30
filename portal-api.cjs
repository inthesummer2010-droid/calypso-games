'use strict';
const Catalog=require('./portal-catalog.js');
const Recommend=require('./portal-recommend.js');
const {newVoterId}=require('./portal-store.cjs');

const COOKIE='calypso_portal';
const GAME_RE=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function readCookie(req,name){
  const raw=String(req.headers.cookie||'');
  const match=raw.match(new RegExp('(?:^|;\\s*)'+name+'=([a-f0-9]{32})(?:;|$)'));
  return match?match[1]:null;
}

function cookieHeader(id,secure){
  return COOKIE+'='+id+'; Path=/; Max-Age=31536000; SameSite=Lax; HttpOnly'+(secure?'; Secure':'');
}

function readBody(req,limit=4096){
  return new Promise((resolve,reject)=>{
    let raw='',size=0,done=false;
    req.on('data',chunk=>{
      size+=chunk.length;
      if(size>limit){if(!done){done=true;reject(Object.assign(new Error('invalid_input'),{status:413}));}return;}
      raw+=chunk;
    });
    req.on('error',()=>{if(!done){done=true;reject(Object.assign(new Error('invalid_input'),{status:400}));}});
    req.on('end',()=>{
      if(done)return;
      if(!raw){resolve({});return;}
      try{resolve(JSON.parse(raw));}catch{reject(Object.assign(new Error('invalid_input'),{status:400}));}
    });
  });
}

function createPortalApi({store,originAllowed,clientAddress,secureCookies=false,now=Date.now}={}){
  const attempts=new Map();
  function rate(key,max,windowMs){
    const t=now(),old=attempts.get(key);
    if(!old||t>=old.end){attempts.set(key,{count:1,end:t+windowMs});return true;}
    return ++old.count<=max;
  }
  function json(res,status,value,extra={}){
    if(res.writableEnded)return;
    res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...extra});
    res.end(JSON.stringify(value));
  }
  function voter(req,res){
    let id=readCookie(req,COOKIE);
    if(!id){id=newVoterId();res.setHeader('Set-Cookie',cookieHeader(id,secureCookies&&String(req.headers.origin||'').startsWith('https:')));}
    return id;
  }
  async function handle(req,res,url){
    if(!url.pathname.startsWith('/api/portal/'))return false;
    const origin=req.headers.origin;
    if(origin&&!originAllowed(origin)){json(res,403,{error:'forbidden'});return true;}
    if(req.method==='OPTIONS'){res.writeHead(204,{'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type'});res.end();return true;}
    const ip=clientAddress(req);
    try{
      if(req.method==='GET'&&url.pathname==='/api/portal/bootstrap'){
        const id=voter(req,res);
        const stats=await store.snapshot();
        const player=await store.voterState(id);
        json(res,200,{catalog:Catalog.games,genres:Catalog.genres,stats,player,storage:store.kind});
        return true;
      }
      if(req.method==='GET'&&url.pathname==='/api/portal/recommend'){
        const id=voter(req,res);
        const stats=await store.snapshot();
        const player=await store.voterState(id);
        const profile=Recommend.normalizeProfile({
          votes:player.votes,
          plays:Object.fromEntries(Object.entries(player.plays).map(([game,row])=>[game,{count:row.plays,durationMs:row.durationMs,lastAt:row.lastAt}])),
          recent:[]
        });
        const ranked=Recommend.rank(Catalog.games,{profile,stats,current:url.searchParams.get('current'),seed:Number(url.searchParams.get('seed'))||undefined});
        json(res,200,{items:ranked.slice(0,Math.min(24,Number(url.searchParams.get('limit'))||12)).map(row=>({id:row.game.id,score:row.score,wilson:row.wilson}))});
        return true;
      }
      if(req.method==='GET'&&url.pathname==='/api/portal/rankings'){
        const stats=await store.snapshot();
        const games=Catalog.games.map(game=>({id:game.id,title:game.title,genre:game.genre,cover:game.cover,...stats[game.id]}));
        const topRated=[...games].sort((a,b)=>b.wilson-a.wilson||b.likes-a.likes||b.plays-a.plays);
        const mostPlayed=[...games].sort((a,b)=>b.plays-a.plays||b.likes-a.likes);
        const highScores=typeof store.highScores==='function'?await store.highScores():[];
        json(res,200,{topRated,mostPlayed,highScores,storage:store.kind});
        return true;
      }
      if(req.method==='POST'&&(url.pathname==='/api/portal/play'||url.pathname==='/api/portal/vote')){
        if(!String(req.headers['content-type']||'').startsWith('application/json')){json(res,400,{error:'invalid_input'});return true;}
        if(!rate('portal:'+ip,80,60000)){json(res,429,{error:'rate'});return true;}
        const body=await readBody(req);
        const game=typeof body.game==='string'?body.game:'';
        if(!GAME_RE.test(game)||!Catalog.valid(game)){json(res,400,{error:'invalid_input'});return true;}
        const id=voter(req,res);
        if(url.pathname==='/api/portal/play'){
          const durationMs=Math.max(0,Math.min(6*60*60*1000,Math.floor(Number(body.durationMs)||0)));
          const countPlay=body.countPlay!==false;
          const stats=await store.recordPlay(id,game,durationMs,now(),countPlay);
          json(res,200,{ok:true,game,stats});
          return true;
        }
        const vote=body.vote===null||body.vote===undefined?null:body.vote;
        if(vote!==null&&vote!=='like'&&vote!=='dislike'){json(res,400,{error:'invalid_input'});return true;}
        const result=await store.recordVote(id,game,vote,now());
        json(res,200,{ok:true,game,vote:result.vote,stats:result.game});
        return true;
      }
      json(res,404,{error:'not_found'});
      return true;
    }catch(error){
      json(res,error.status||503,{error:error.status===400||error.status===413?'invalid_input':'unavailable'});
      return true;
    }
  }
  return {handle};
}

module.exports={createPortalApi};
