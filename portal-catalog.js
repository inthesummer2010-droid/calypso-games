(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.CalypsoCatalog=api;
})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  const games=[
    {id:'arena',title:'Ultimate Arena',genre:'Action',tags:['action','arena','multiplayer'],cover:'/portal/covers/arena.webp',playUrl:'/spiele/arena',kind:'hub',blurb:'Dodge, chase, and collect in the neon arena.'},
    {id:'snake',title:'Snake',genre:'Arcade',tags:['arcade','classic','snake'],cover:'/portal/covers/snake.webp',playUrl:'/spiele/snake',kind:'hub',blurb:'Eat, grow, and survive the classic grid.'},
    {id:'breaker',title:'Neon Breaker',genre:'Arcade',tags:['arcade','physics','classic'],cover:'/portal/covers/breaker.webp',playUrl:'/spiele/breaker',kind:'hub',blurb:'Bounce the ball and smash every brick.'},
    {id:'rally',title:'Neon Rally',genre:'Sports',tags:['sports','arcade','multiplayer'],cover:'/portal/covers/rally.webp',playUrl:'/spiele/rally',kind:'hub',blurb:'Fast paddle rallies to seven points.'},
    {id:'orbit',title:'Orbit Dash',genre:'Arcade',tags:['arcade','space','reflex'],cover:'/portal/covers/orbit.webp',playUrl:'/spiele/orbit',kind:'hub',blurb:'Dash through space, grab stars, dodge rocks.'},
    {id:'salvage',title:'Neon Salvage',genre:'Shooter',tags:['shooter','space','coop'],cover:'/portal/covers/salvage.png',playUrl:'/spiele/salvage',kind:'hub',blurb:'Break asteroids and survive the void.'},
    {id:'prism',title:'Prism Merge',genre:'Puzzle',tags:['puzzle','merge','brain'],cover:'/portal/covers/prism.webp',playUrl:'/spiele/prism',kind:'hub',blurb:'Slide matching numbers into bigger prisms.'},
    {id:'cloud',title:'Cloud Hop',genre:'Platform',tags:['platform','arcade','jump'],cover:'/portal/covers/cloud.webp',playUrl:'/spiele/cloud',kind:'hub',blurb:'Hop cloud to cloud without falling.'},
    {id:'tower',title:'Tower Bastion',genre:'Strategy',tags:['strategy','tower-defense','tactics'],cover:'/portal/covers/tower.webp',playUrl:'/spiele/tower',kind:'hub',blurb:'Place towers and hold the path.'},
    {id:'crystalrun',title:'Crystal Run 3D',genre:'Runner',tags:['runner','3d','reflex'],cover:'/portal/covers/crystalrun.webp',playUrl:'/spiele/crystalrun',kind:'hub',blurb:'Switch lanes and collect crystals.'},
    {id:'newyork',title:'New York Rush',genre:'Runner',tags:['runner','city','reflex'],cover:'/portal/covers/newyork.webp',playUrl:'/spiele/newyork',kind:'hub',blurb:'Sprint the city and dodge traffic.'},
    {id:'minigolf',title:'Minigolf Cup',genre:'Sports',tags:['sports','physics','golf'],cover:'/portal/covers/minigolf.webp',playUrl:'/spiele/minigolf',kind:'hub',blurb:'Aim, putt, and sink the cup.'},
    {id:'royal',title:'Royal Cards',genre:'Cards',tags:['cards','strategy','classic'],cover:'/portal/covers/royal.png',playUrl:'/spiele/royal',kind:'hub',blurb:'Classic card tables with a royal finish.'},
    {id:'schrottflitzer',title:'Schrottflitzer',genre:'Racing',tags:['racing','physics','arena'],cover:'/portal/covers/schrottflitzer.webp',playUrl:'/spiele/schrottflitzer',kind:'hub',blurb:'Crash, boost, and scrap rivals in the arena.'},
    {id:'neon-monster-truck-stunt',title:'Neon Monster Truck Stunt',genre:'Racing',tags:['racing','physics','stunt'],cover:'/portal/covers/neon-monster-truck-stunt.png',playUrl:'/spiele/neon-monster-truck-stunt/',kind:'html5',blurb:'Flip, boost, and crush a neon stunt course.'},
    {id:'neon-galaxy-pinball',title:'Neon Galaxy Pinball',genre:'Arcade',tags:['arcade','physics','pinball'],cover:'/portal/covers/neon-galaxy-pinball.png',playUrl:'/spiele/neon-galaxy-pinball/',kind:'html5',blurb:'Cosmic pinball with multiball and warp ramps.'},
    {id:'neon-paintball-arena',title:'Neon Paintball Arena',genre:'Action',tags:['action','shooter','arena'],cover:'/portal/covers/neon-paintball-arena.png',playUrl:'/spiele/neon-paintball-arena/',kind:'html5',blurb:'Dash, splat, and capture the neon flag.'},
    {id:'neon-helicopter-rescue',title:'Neon Helicopter Rescue',genre:'Action',tags:['action','rescue','arcade'],cover:'/portal/covers/neon-helicopter-rescue.png',playUrl:'/spiele/neon-helicopter-rescue/',kind:'html5',blurb:'Fly rescues through a glowing night sky.'},
    {id:'neon-sniper-range',title:'Neon Sniper Range',genre:'Shooter',tags:['shooter','precision','arcade'],cover:'/portal/covers/neon-sniper-range.png',playUrl:'/spiele/neon-sniper-range/',kind:'html5',blurb:'Hold breath, pick targets, clear the range.'},
    {id:'neon-harbor-fishing',title:'Neon Harbor Fishing',genre:'Casual',tags:['casual','relax','fishing'],cover:'/portal/covers/neon-harbor-fishing.png',playUrl:'/spiele/neon-harbor-fishing/',kind:'html5',blurb:'Cast, wait, and reel rare harbor catches.'},
    {id:'neon-minigolf-cosmos',title:'Neon Mini-Golf Cosmos',genre:'Sports',tags:['sports','physics','golf'],cover:'/portal/covers/neon-minigolf-cosmos.png',playUrl:'/spiele/neon-minigolf-cosmos/',kind:'html5',blurb:'Putt through portals on cosmic greens.'},
    {id:'neon-tower-defense',title:'Neon Tower Defense',genre:'Strategy',tags:['strategy','tower-defense','tactics'],cover:'/portal/covers/neon-tower-defense.png',playUrl:'/spiele/neon-tower-defense/',kind:'html5',blurb:'Upgrade neon towers against 30 waves.'},
    {id:'neon-survivors',title:'Neon Survivors',genre:'Action',tags:['action','survivors','arcade'],cover:'/portal/covers/neon-survivors.png',playUrl:'/spiele/neon-survivors/',kind:'html5',blurb:'Auto-fire, level up, and outlast the swarm.'},
    {id:'neon-snake-royale',title:'Neon Snake Royale',genre:'Arcade',tags:['arcade','snake','royale'],cover:'/portal/covers/neon-snake-royale.png',playUrl:'/spiele/neon-snake-royale/',kind:'html5',blurb:'Grow, boost, and last in a shrinking arena.'},
    {id:'neon-billiards-8ball',title:'Neon Billiards 8-Ball',genre:'Sports',tags:['sports','physics','billiards'],cover:'/portal/covers/neon-billiards-8ball.png',playUrl:'/spiele/neon-billiards-8ball/',kind:'html5',blurb:'Break, bank, and sink the 8-ball.'},
    {id:'neon-rhythm-drums',title:'Neon Rhythm Drums',genre:'Music',tags:['music','rhythm','arcade'],cover:'/portal/covers/neon-rhythm-drums.png',playUrl:'/spiele/neon-rhythm-drums/',kind:'html5',blurb:'Hit the beat across neon drum tracks.'}
  ];
  const byId=Object.fromEntries(games.map(g=>[g.id,g]));
  const genres=[...new Set(games.map(g=>g.genre))];
  const html5Ids=games.filter(g=>g.kind==='html5').map(g=>g.id);
  const hubIds=games.filter(g=>g.kind==='hub').map(g=>g.id);
  function get(id){return byId[id]||null;}
  function valid(id){return Object.prototype.hasOwnProperty.call(byId,id);}
  return {games,byId,genres,html5Ids,hubIds,get,valid};
});
