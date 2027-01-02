(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.CalypsoRecommend=api;
})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';

  function wilson(likes,dislikes){
    const n=Math.max(0,Number(likes)||0)+Math.max(0,Number(dislikes)||0);
    if(!n)return 0.5;
    const z=1.96,p=(Number(likes)||0)/n;
    const denom=1+z*z/n;
    const centre=p+z*z/(2*n);
    const margin=z*Math.sqrt((p*(1-p)+z*z/(4*n))/n);
    return Math.max(0,Math.min(1,(centre-margin)/denom));
  }

  function emptyProfile(){
    return {plays:{},votes:{},recent:[],updatedAt:0};
  }

  function normalizeProfile(raw){
    const profile=emptyProfile();
    if(!raw||typeof raw!=='object')return profile;
    if(raw.plays&&typeof raw.plays==='object'){
      for(const [id,row] of Object.entries(raw.plays)){
        if(!row||typeof row!=='object')continue;
        profile.plays[id]={
          count:Math.max(0,Math.floor(Number(row.count)||0)),
          durationMs:Math.max(0,Math.floor(Number(row.durationMs)||0)),
          lastAt:Math.max(0,Math.floor(Number(row.lastAt)||0))
        };
      }
    }
    if(raw.votes&&typeof raw.votes==='object'){
      for(const [id,vote] of Object.entries(raw.votes)){
        if(vote==='like'||vote==='dislike')profile.votes[id]=vote;
      }
    }
    if(Array.isArray(raw.recent))profile.recent=raw.recent.filter(id=>typeof id==='string').slice(0,24);
    profile.updatedAt=Math.max(0,Math.floor(Number(raw.updatedAt)||0));
    return profile;
  }

  function affinity(catalog,profile){
    const genre={},tag={};
    const bump=(map,key,amount)=>{map[key]=(map[key]||0)+amount;};
    for(const game of catalog){
      const play=profile.plays[game.id];
      const vote=profile.votes[game.id];
      let weight=0;
      if(play){
        weight+=Math.min(4,play.count)*0.7;
        weight+=Math.min(1,play.durationMs/180000)*1.1;
        const ageH=play.lastAt?Math.max(0,(Date.now()-play.lastAt)/36e5):72;
        weight+=Math.max(0,1.4-ageH/48);
      }
      if(vote==='like')weight+=2.4;
      if(vote==='dislike')weight-=3.2;
      if(!weight)continue;
      bump(genre,game.genre,weight);
      for(const t of game.tags)bump(tag,t,weight);
    }
    return {genre,tag};
  }

  function scoreGame(game,ctx){
    const stats=ctx.stats[game.id]||{plays:0,likes:0,dislikes:0};
    const play=ctx.profile.plays[game.id];
    const vote=ctx.profile.votes[game.id];
    const aff=ctx.affinity;
    const genreScore=Math.tanh((aff.genre[game.genre]||0)/4);
    let tagScore=0;
    for(const t of game.tags)tagScore+=aff.tag[t]||0;
    tagScore=Math.tanh(tagScore/(game.tags.length*3||1));
    const quality=wilson(stats.likes,stats.dislikes);
    const popularity=Math.tanh(Math.log10(1+(stats.plays||0))/2);
    const novelty=play?Math.max(0,0.55-Math.min(0.55,play.count*0.12)):0.72;
    const justPlayed=ctx.profile.recent[0]===game.id?0.55:ctx.profile.recent.slice(0,3).includes(game.id)?0.28:0;
    const dislike=vote==='dislike'?1.4:0;
    const like=vote==='like'?0.18:0;
    const explore=((ctx.seed+hash(game.id))%1000)/1000*0.08;
    const current=ctx.current===game.id?-10:0;
    return (
      0.26*genreScore+
      0.18*tagScore+
      0.22*quality+
      0.12*popularity+
      0.14*novelty+
      like+
      explore+
      current-
      justPlayed-
      dislike
    );
  }

  function hash(text){
    let h=2166136261;
    for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619);}
    return h>>>0;
  }

  function rank(catalog,options={}){
    const profile=normalizeProfile(options.profile);
    const stats=options.stats&&typeof options.stats==='object'?options.stats:{};
    const current=options.current||null;
    const exclude=new Set(options.exclude||[]);
    if(current)exclude.add(current);
    const seed=Number.isFinite(options.seed)?options.seed:Date.now()/36e5|0;
    const ctx={profile,stats,affinity:affinity(catalog,profile),current,seed};
    return catalog
      .filter(game=>!exclude.has(game.id))
      .map(game=>({game,score:scoreGame(game,ctx),wilson:wilson((stats[game.id]||{}).likes,(stats[game.id]||{}).dislikes)}))
      .sort((a,b)=>b.score-a.score||a.game.title.localeCompare(b.game.title));
  }

  function recordPlay(profile,gameId,durationMs=0,now=Date.now()){
    const next=normalizeProfile(profile);
    const row=next.plays[gameId]||{count:0,durationMs:0,lastAt:0};
    row.count+=1;
    row.durationMs+=Math.max(0,Math.floor(durationMs)||0);
    row.lastAt=now;
    next.plays[gameId]=row;
    next.recent=[gameId,...next.recent.filter(id=>id!==gameId)].slice(0,24);
    next.updatedAt=now;
    return next;
  }

  function recordVote(profile,gameId,vote){
    const next=normalizeProfile(profile);
    if(vote==='like'||vote==='dislike')next.votes[gameId]=vote;
    else delete next.votes[gameId];
    next.updatedAt=Date.now();
    return next;
  }

  return {wilson,emptyProfile,normalizeProfile,rank,recordPlay,recordVote,affinity};
});
