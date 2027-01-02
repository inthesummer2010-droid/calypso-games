/* Original puzzle and platform game. No network, external assets or timers in the models. */
(function(root){
  'use strict';
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),CLOUD_FOOT=22;
  class Prism {
    sound(n){try{this.options.onSound?.(n);}catch{}}
    constructor(options={}){this.options=options;this.random=options.random||Math.random;this.phase='menu';this.board=Array(16).fill(0);this.score=0;this.moves=0;this.merges=0;this.undos=3;this.animation=0;this.maxTile=0;this.mergeCells=[];this.timeAttack=Boolean(options.timeAttack);const selected=typeof options.world==='function'?options.world():options.world;this.worldId=prismWorld(selected||'workshop').id;}
    start(){this.phase='playing';this.board=Array(16).fill(0);this.score=0;this.moves=0;this.merges=0;this.undos=3;this.previous=null;this.reported=false;this.animation=0;this.elapsed=0;this.timeLeft=this.timeAttack?120:null;this.mergeCells=[];this.spawn();this.spawn();this.maxTile=Math.max(...this.board);this.sound('start');}
    spawn(){const free=this.board.map((v,i)=>v===0?i:-1).filter(i=>i>=0);if(!free.length)return false;this.newTile=free[Math.min(free.length-1,Math.floor(this.random()*free.length))];this.board[this.newTile]=this.random()<.9?2:4;return true;}
    static line(values){const full=values.filter(Boolean),out=[],merged=[];let score=0,merges=0;for(let i=0;i<full.length;i++){if(full[i]===full[i+1]){const v=full[i]*2;merged.push(out.length);out.push(v);score+=v;merges++;i++;}else out.push(full[i]);}while(out.length<4)out.push(0);return {values:out,score,merges,merged};}
    canMove(){return this.board.some(v=>!v)||this.board.some((v,i)=>(i%4<3&&v===this.board[i+1])||(i<12&&v===this.board[i+4]));}
    move(direction){
      if(this.phase!=='playing'||this.animation>0||!['left','right','up','down'].includes(direction))return false;
      const before={board:[...this.board],score:this.score,moves:this.moves,merges:this.merges,maxTile:this.maxTile},next=[...this.board],mergedCells=[];let score=0,merges=0;
      for(let line=0;line<4;line++){const ids=Array.from({length:4},(_,n)=>direction==='left'?line*4+n:direction==='right'?line*4+3-n:direction==='up'?n*4+line:(3-n)*4+line),result=Prism.line(ids.map(i=>this.board[i]));ids.forEach((id,i)=>next[id]=result.values[i]);for(const i of result.merged)mergedCells.push(ids[i]);score+=result.score;merges+=result.merges;}
      if(next.every((v,i)=>v===this.board[i])){if(!this.canMove())this.finish(false);return false;}
      this.previous=before;this.board=next;this.mergeCells=mergedCells;this.score+=score;this.merges+=merges;this.moves++;this.spawn();this.maxTile=Math.max(...this.board);this.animation=.24;this.sound(merges?'prism_merge':'prism_slide');
      if(this.maxTile>=2048)this.finish(true);else if(!this.canMove())this.finish(false);return true;
    }
    undo(){if(this.phase!=='playing'||!this.previous||this.undos<=0)return false;const old=this.previous;this.board=[...old.board];for(const k of ['score','moves','merges','maxTile'])this[k]=old[k];this.previous=null;this.mergeCells=[];this.undos--;this.animation=.12;this.sound('back');return true;}
    pause(){if(this.phase==='playing'){this.phase='paused';this.sound('pause');}}
    resume(){if(this.phase==='paused'){this.phase='playing';this.sound('resume');}}
    update(dt){if(this.phase==='playing'){dt=clamp(dt,0,.05);this.elapsed=(this.elapsed||0)+dt;if(this.timeAttack){this.timeLeft=Math.max(0,this.timeLeft-dt);if(this.timeLeft<=0){this.finish(false);return;}}this.animation=Math.max(0,this.animation-dt);if(!this.animation)this.mergeCells=[];}}
    finish(won){if(this.reported)return;this.reported=true;this.phase=won?'won':'over';this.sound(won?'win':'gameover');this.options.onRoundEnd?.({score:this.score,tile:this.maxTile,merges:this.merges,moves:this.moves,won,timeAttack:this.timeAttack,elapsed:this.elapsed||0});}
  }
  const CLOUD_WORLDS=[
    {id:'sky',names:['Wolkenhain','Sky garden','Jardin des nuages','Jardín de nubes'],unlock:null,sky:['#28344f','#716b93'],sun:'#f7e6bd',platform:'#a5ddc1',highlight:'#f8fff9',rock:'#77979d',rockDark:'#3c596f',fragile:'#e5b99d',moving:'#c7bdf6',spring:'#f7b85b',star:'#ffe4a0'},
    {id:'sunset',names:['Abendglut','Sunset glow','Lueur du soir','Resplandor del atardecer'],unlock:{key:'cloud_height',value:250},sky:['#4b315a','#d88978'],sun:'#ffd18b',platform:'#f3c08c',highlight:'#fff4ce',rock:'#a96f78',rockDark:'#5d3f68',fragile:'#e4a184',moving:'#e8a8ce',spring:'#ffda67',star:'#fff0ad'},
    {id:'aurora',names:['Polarlicht','Aurora','Aurore','Aurora'],unlock:{key:'cloud_stars',value:25},sky:['#102d52','#2c8b89'],sun:'#b7f3dc',platform:'#8bd9c8',highlight:'#e6fff4',rock:'#477f91',rockDark:'#173d67',fragile:'#c89ac8',moving:'#91b9f3',spring:'#f5e06c',star:'#d7fff0'},
    {id:'candy',names:['Zuckerwolken','Candy clouds','Nuages sucrés','Nubes de caramelo'],unlock:{key:'cloud_bounces',value:60},sky:['#3e3c78','#e994c5'],sun:'#ffe2f0',platform:'#f3b6d5',highlight:'#fff5fb',rock:'#a16f9d',rockDark:'#543f79',fragile:'#efb08f',moving:'#b5c5ff',spring:'#ffe477',star:'#fff1ac'},
    {id:'starlight',names:['Sternenstrom','Starlight Stream','Courant stellaire','Corriente estelar'],unlock:{key:'cloud_height',value:900},sky:['#13264c','#387ca0'],sun:'#b8efff',platform:'#92c9f4',highlight:'#effaff',rock:'#517b9a',rockDark:'#29496f',fragile:'#d7a1b5',moving:'#aadce8',spring:'#ffda86',star:'#e5f6ff'},
    {id:'volcano',names:['Glutinseln','Ember Isles','Îles ardentes','Islas de brasas'],unlock:{key:'cloud_bounces',value:160},sky:['#4c2435','#df784b'],sun:'#ffe0a0',platform:'#f1aa75',highlight:'#fff0cf',rock:'#9c5557',rockDark:'#593544',fragile:'#d98e78',moving:'#e6a28a',spring:'#ffe27e',star:'#fff0b8'}
  ];
  const cloudWorld=(id)=>CLOUD_WORLDS.find(w=>w.id===id)||CLOUD_WORLDS[0];
  const cloudWorldName=(id,language='de')=>{const w=cloudWorld(id),index=((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:0,en:1,fr:2,es:3})[language]??0;return w.names[index]||w.names[0];};
  const PRISM_WORLDS=[
    {id:'workshop',names:['Prismenwerkstatt','Prism Workshop','Atelier des prismes','Taller de prismas'],unlock:null,sky:['#292143','#121b30'],board:['#384665','#222f49','#172238'],well:['#253450','#1a273e'],tiles:null,edges:null},
    {id:'deepsea',names:['Tiefsee','Deep Sea','Grand fond','Mar profundo'],unlock:{key:'prism_merges',value:35},sky:['#102e43','#081a2c'],board:['#1d5360','#143746','#0d2634'],well:['#19404d','#102e3a'],tiles:['#bcf0d7','#7ce2d4','#67cddd','#76b7ef','#9f9cf5','#cf9fe9','#ffb3c5','#ffd17a','#b6e88b','#5ce3ba','#f4e18c'],edges:['#398672','#247c80','#2d7383','#4067a0','#665aab','#8a4f94','#a95379','#9f773a','#678b48','#258777','#a18d45']},
    {id:'sunforge',names:['Sonnenschmiede','Sunforge','Forge solaire','Forja solar'],unlock:{key:'prism_tile',value:512},sky:['#593829','#291b2d'],board:['#79533d','#523842','#352840'],well:['#4b3835','#382d36'],tiles:['#ffe8a6','#ffd36f','#ffb660','#f49762','#ed7a83','#d477b5','#b78ae5','#85a7ed','#79d7d2','#a6e5a0','#fff0b2'],edges:['#a17a3b','#aa7730','#aa6631','#a7543a','#a3475b','#974e84','#735da2','#526ca4','#398b89','#628a4f','#a28a39']},
    {id:'moonlight',names:['Mondlicht','Moonlight','Clair de lune','Luz de luna'],unlock:{key:'prism_games',value:12},sky:['#1a3150','#11172f'],board:['#3b4d70','#273653','#1c2940'],well:['#293c5d','#1d2d49'],tiles:['#dcecff','#b9d8ff','#90c7ff','#9cafff','#c2a5ff','#e7a5fa','#ffb0df','#ffc5a0','#f6df9b','#9de7d0','#efe8bb'],edges:['#607ca5','#4b7bad','#416e9e','#596bb5','#765ca5','#965eae','#aa5d91','#aa755c','#a18b4e','#4c927c','#9b9253']}
  ];
  Prism.WORLDS=PRISM_WORLDS;
  const prismWorld=id=>PRISM_WORLDS.find(w=>w.id===id)||PRISM_WORLDS[0];
  const worldName=(world,language='de')=>{const index=((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:0,en:1,fr:2,es:3})[language]??0;return world.names[index]||world.names[0];};
  const worldIsUnlocked=(world,stats={})=>!world?.unlock||Number(stats[world.unlock.key])>=world.unlock.value;
  class Cloud {
    constructor(options={}){this.options=options;this.random=options.random||Math.random;this.phase='menu';this.w=600;this.h=800;this.player={x:300,y:640,vx:0,vy:0};this.camera=0;this.platforms=[];this.gems=[];this.score=0;this.height=0;this.stars=0;this.time=0;this.cooldown=0;const selectedWorld=typeof options.world==='function'?options.world():options.world;this.worldId=cloudWorld(selectedWorld||'sky').id;}
    sound(n){try{this.options.onSound?.(n);}catch{}}
    start(){this.phase='playing';this.reported=false;this.player={x:300,y:672,vx:0,vy:-880};this.camera=0;this.platforms=[{x:180,y:720,w:240,kind:'normal',base:180,phase:0,level:0,route:true}];this.gems=[];this.top=720;this.topCenter=300;this.laneIndex=2;this.generated=0;this.height=0;this.score=0;this.stars=0;this.bounces=0;this.time=0;this.cooldown=0;this.generate();this.sound('start');}
    generate(){while(this.top>this.camera-180){this.top-=102+this.random()*14;const lanes=[100,200,300,400,500];let nextLane=Math.floor(this.random()*lanes.length);if(nextLane===this.laneIndex)nextLane=(nextLane+1+Math.floor(this.random()*(lanes.length-1)))%lanes.length;this.laneIndex=nextLane;this.topCenter=clamp(lanes[nextLane]+(this.random()-.5)*48,75,this.w-75);this.generated++;const level=this.generated,width=Math.max(102,146-level*.32),x=clamp(this.topCenter-width/2,16,this.w-width-16),kind=level>4&&level%7===0?'spring':level>12&&level%6===0?'moving':level>8&&level%5===0?'fragile':'normal';this.platforms.push({x,y:this.top,w:width,kind,base:x,phase:this.random()*6.28,level,route:true});
        const variety=this.random(),extraCount=level<3?0:variety<.7?0:variety<.95?1:2,sideWidth=Math.max(84,width-20),placed=[];for(let side=0;side<extraCount;side++){let sideX=null;for(let attempt=0;attempt<24;attempt++){const candidate=16+this.random()*(this.w-sideWidth-32),centerGap=Math.abs(candidate+sideWidth/2-(x+width/2));if(centerGap<Math.max(120,(width+sideWidth)/2+16))continue;if(placed.some(other=>candidate+sideWidth+16>other.x&&other.x+sideWidth+16>candidate))continue;sideX=candidate;break;}if(sideX===null)continue;const sideY=this.top+(this.random()-.5)*12;this.platforms.push({x:sideX,y:sideY,w:sideWidth,kind:'side',base:sideX,phase:this.random()*6.28,level,route:false});placed.push({x:sideX});}
        if(level%3===0)this.gems.push({x:x+width/2,y:this.top-42,angle:this.random()*6.28});}}
    boost(){if(this.phase!=='playing'||this.cooldown>0)return false;this.player.vy=-1120;this.cooldown=8;this.sound('cloud_boost');return true;}
    pause(){if(this.phase==='playing'){this.phase='paused';this.sound('pause');}}
    resume(){if(this.phase==='paused'){this.phase='playing';this.sound('resume');}}
    update(dt,input={}){if(this.phase!=='playing')return;dt=clamp(dt,0,.05);const count=Math.ceil(dt*120);for(let i=0;i<count&&this.phase==='playing';i++)this.step(dt/count,input);}
    step(dt,input){
      this.time+=dt;this.cooldown=Math.max(0,this.cooldown-dt);const p=this.player,oldY=p.y;let axis=clamp(input.axis||0,-1,1);
      if(Number.isFinite(input.target)&&!axis)axis=clamp((input.target-p.x)/42,-1,1);p.vx=axis*380;p.x=clamp(p.x+p.vx*dt,18,this.w-18);p.vy+=1400*dt;p.y+=p.vy*dt;
      for(const island of this.platforms){if(island.kind==='moving')island.x=clamp(island.base+Math.sin(this.time*1.5+island.phase)*25,12,this.w-island.w-12);
        if(!island.dead&&p.vy>0&&oldY+CLOUD_FOOT<=island.y&&p.y+CLOUD_FOOT>=island.y&&p.x+17>island.x&&p.x-17<island.x+island.w){p.y=island.y-CLOUD_FOOT;p.vy=island.kind==='spring'?-980:-880;this.bounces++;if(island.kind==='fragile')island.dead=true;this.sound(island.kind==='spring'?'cloud_boost':'cloud_land');break;}}
      for(const gem of this.gems)if(!gem.dead&&Math.hypot(gem.x-p.x,gem.y-p.y)<32){gem.dead=true;this.stars++;this.sound('cloud_star');}
      this.height=Math.max(this.height,Math.floor((672-p.y)/5));this.score=this.height+this.stars*25;this.camera=Math.min(this.camera,p.y-345);this.generate();
      this.platforms=this.platforms.filter(a=>!a.dead&&a.y<this.camera+this.h+100);this.gems=this.gems.filter(a=>!a.dead&&a.y<this.camera+this.h+100);
      if(p.y>this.camera+this.h+35)this.finish();
    }
    finish(){if(this.reported)return;this.reported=true;this.phase='over';this.sound('gameover');this.options.onRoundEnd?.({score:this.score,height:this.height,stars:this.stars,bounces:this.bounces});}
  }
  Cloud.WORLDS=CLOUD_WORLDS;
  const TD_W=900,TD_H=600;
  const TD_MAPS=[
    {id:'meadow',names:['Grüne Festung','Green Keep','Forteresse verte','Fortaleza verde'],sky:['#769eaf','#a6c486','#598d5d'],ground:'#4f8b5c55',pathColor:'#c39468',edge:'#1d392f',highlight:'#e4c28b',path:[{x:-70,y:104},{x:165,y:104},{x:265,y:190},{x:410,y:190},{x:510,y:100},{x:704,y:100},{x:858,y:185},{x:742,y:300},{x:558,y:300},{x:444,y:430},{x:190,y:430},{x:42,y:528},{x:-70,y:555}],spots:[{x:90,y:200},{x:204,y:324},{x:348,y:94},{x:400,y:300},{x:603,y:212},{x:710,y:410},{x:520,y:500},{x:820,y:350},{x:284,y:510},{x:680,y:50},{x:122,y:412}]},
    {id:'pine',names:['Tannenpass','Pine Pass','Col des pins','Paso de pinos'],sky:['#597f92','#a7c6ae','#436b5e'],ground:'#2f5d5b66',pathColor:'#8e8e98',edge:'#263744',highlight:'#d2d0bd',path:[{x:-70,y:500},{x:142,y:500},{x:250,y:400},{x:360,y:470},{x:470,y:360},{x:580,y:430},{x:690,y:270},{x:820,y:340},{x:970,y:118}],spots:[{x:88,y:410},{x:190,y:340},{x:300,y:310},{x:365,y:550},{x:420,y:275},{x:545,y:520},{x:635,y:180},{x:810,y:440},{x:300,y:530},{x:710,y:165}]},
    {id:'canyon',names:['Sonnenklamm','Sun Canyon','Canyon solaire','Cañón solar'],sky:['#6e4e57','#d28a67','#c16b4f'],ground:'#8d594b66',pathColor:'#b87850',edge:'#5f3c3b',highlight:'#e3b477',path:[{x:-70,y:130},{x:210,y:130},{x:290,y:230},{x:420,y:230},{x:520,y:130},{x:690,y:130},{x:858,y:260},{x:742,y:390},{x:570,y:390},{x:470,y:500},{x:250,y:500},{x:-70,y:390}],spots:[{x:100,y:220},{x:230,y:315},{x:300,y:115},{x:360,y:340},{x:500,y:330},{x:610,y:230},{x:760,y:70},{x:810,y:450},{x:600,y:510},{x:320,y:560}]},
    {id:'frostline',names:['Eisgrat','Frostline','Crête glacée','Cresta helada'],unlock:{key:'tower_games',value:5},sky:['#506b89','#b9d6d8','#658c9b'],ground:'#43777d55',pathColor:'#9bbdcc',edge:'#314657',highlight:'#e4f2e8',path:[{x:-70,y:480},{x:130,y:480},{x:250,y:370},{x:410,y:370},{x:520,y:470},{x:690,y:470},{x:790,y:320},{x:970,y:320}],spots:[{x:60,y:382},{x:182,y:548},{x:328,y:285},{x:465,y:548},{x:604,y:380},{x:740,y:548},{x:824,y:222},{x:550,y:270}]},
    {id:'skybridge',names:['Himmelsbrücke','Skybridge','Pont céleste','Puente celeste'],unlock:{key:'tower_waves',value:12},sky:['#4a5f99','#9fb4dd','#e3c49a'],ground:'#677cb155',pathColor:'#d9c58d',edge:'#343c63',highlight:'#fff0c1',path:[{x:-70,y:160},{x:145,y:160},{x:260,y:275},{x:410,y:275},{x:520,y:150},{x:700,y:150},{x:835,y:290},{x:720,y:430},{x:520,y:430},{x:400,y:530},{x:210,y:530},{x:-80,y:400}],spots:[{x:56,y:250},{x:198,y:90},{x:324,y:355},{x:445,y:205},{x:572,y:325},{x:652,y:78},{x:774,y:510},{x:850,y:190},{x:330,y:585}]}
  ];
  const TD_PATH=TD_MAPS[0].path;
  const TD_SPOTS=TD_MAPS[0].spots;
  const TD_TYPES={
    archer:{cost:80,range:142,cooldown:.52,damage:16,color:'#a8e580',dark:'#376e4d',shot:'#ffe4a3'},
    cannon:{cost:120,range:116,cooldown:1.35,damage:47,splash:48,color:'#f2a16b',dark:'#86483f',shot:'#ffb276'},
    mage:{cost:150,range:158,cooldown:.9,damage:25,slow:.52,color:'#c7adff',dark:'#5d4b9e',shot:'#e7d5ff'},
    frost:{cost:135,range:136,cooldown:1.05,damage:13,slow:1.8,slowSplash:true,splash:54,splashMultiplier:.5,color:'#8fe6ed',dark:'#347b91',shot:'#d8fbff'},
    storm:{cost:190,range:172,cooldown:1.08,damage:21,chain:3,chainRange:82,color:'#f2dc75',dark:'#7a6534',shot:'#fff2a1'},
    ballista:{cost:220,range:236,cooldown:1.65,damage:76,speed:650,bossBonus:1.45,color:'#e6aa72',dark:'#744a36',shot:'#ffe0a3'},
    alchemist:{cost:250,range:150,cooldown:.92,damage:14,splash:24,splashMultiplier:.32,poisonDps:12,poisonDuration:3,color:'#8bd39b',dark:'#356e5c',shot:'#caff87'},
    sunlance:{cost:270,range:252,cooldown:1.48,damage:68,speed:820,pierce:3,bossBonus:1.2,color:'#ffc96c',dark:'#9b542d',shot:'#fff1a2',cadence:.15},
    engineer:{cost:300,range:145,cooldown:.78,damage:19,color:'#8ec9bd',dark:'#365b61',shot:'#b8fff0',fireAura:1.22,auraRange:128,cadence:-.12},
    oracle:{cost:330,range:190,cooldown:1.16,damage:31,color:'#dba7ef',dark:'#68477f',shot:'#f3d5ff',markDuration:2.8,cadence:-.08}
  };
  const TD_TOWER_UNLOCKS={archer:0,cannon:0,mage:0,frost:3,storm:6,ballista:10,alchemist:14,sunlance:18,engineer:22,oracle:26};
  const TD_CHALLENGES=[
    {id:'balanced',gold:320,lives:20,hp:1,reward:1},
    {id:'siege',gold:250,lives:15,hp:1.22,reward:1.05},
    {id:'bounty',gold:280,lives:20,hp:1,reward:1.35},
    {id:'boss_rush',gold:300,lives:18,hp:1.08,reward:1.1}
  ];
  const TOWER_COPY=((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{
    de:{mode:'Modus',campaign:'Kampagne',endless:'Unendlich',endlessHelp:'Der Unendlich-Modus endet nie. Jede Welle wird schneller, zäher und bringt mehr Elite-Gegner.',endlessTower:'Baue clever, denn die Wellen werden ohne Endpunkt immer gefährlicher.'},
    en:{mode:'Mode',campaign:'Campaign',endless:'Endless',endlessHelp:'Endless never stops. Every wave becomes faster, tougher and adds more elite enemies.',endlessTower:'Build carefully: the waves keep getting more dangerous with no final round.'},
    fr:{mode:'Mode',campaign:'Campagne',endless:'Infini',endlessHelp:'Le mode infini ne s’arrête jamais. Chaque vague devient plus rapide et plus coriace.',endlessTower:'Construisez avec soin : les vagues deviennent toujours plus dangereuses.'},
    es:{mode:'Modo',campaign:'Campaña',endless:'Infinito',endlessHelp:'El modo infinito nunca termina. Cada oleada es más rápida, resistente y llena de élites.',endlessTower:'Construye con cuidado: las oleadas se vuelven cada vez más peligrosas.'}
  });
  Object.assign(TOWER_COPY.de,{archer:'Bogenschütze',archerDesc:'Schnelle, günstige Einzelschüsse.',cannon:'Kanone',cannonDesc:'Langsame Granaten treffen mehrere Monster.',mage:'Magier',mageDesc:'Reichweite und magische Verlangsamung.',frost:'Frostwächter',frostDesc:'Eis trifft eine Gruppe und bremst sie deutlich.',storm:'Sturmspule',stormDesc:'Blitze springen auf bis zu drei weitere Ziele.',ballista:'Balliste',ballistaDesc:'Weitreichender Durchschuss mit extra Boss-Schaden.',towerRoster:'Turmauswahl · {count}/5',towerRosterHelp:'Zu Beginn stehen drei Türme bereit. Weitere werden nach 3, 6 und 10 abgeschlossenen Runden freigeschaltet. Wähle bis zu fünf für die nächste Partie.',unlockedAfter:'Freischaltung nach',rounds:'Runden',sell:'Turm verkaufen',refund:'Rückerstattung',loadoutFull:'Du kannst höchstens fünf Türme mitnehmen.',keepOne:'Mindestens ein Turm muss ausgewählt bleiben.',sellSound:'Turm verkauft · {gold} Gold zurück',sellInfo:'Verkauf',saleRate:'70 % der investierten Goldkosten',readyMessage:'Bereit',endlessReady:'Endlos bereit',lockedMessage:'Noch gesperrt',waveMessage:'Welle',endlessWaveMessage:'Endlos · Welle',goldNeeded:'Gold benötigt',builtMessage:'Geschütz gebaut',upgradedMessage:'Verbessert',maxLevel:'Maximale Stufe',bossLeak:'Der Boss ist durchgebrochen!',enemyLeak:'Ein Monster ist durchgebrochen',wonMessage:'Alle Wellen geschafft!',lostMessage:'Die Burg ist gefallen',selectMax:'Wähle einen MAX-Turm',needOriginalMax:'Wähle drei verschiedene MAX-Türme',selectLoadoutHint:'Wähle im Menü bis zu fünf Türme für deine nächste Verteidigung.'});
  Object.assign(TOWER_COPY.en,{archer:'Archer',archerDesc:'Fast, affordable single shots.',cannon:'Cannon',cannonDesc:'Slow shells hit a group of monsters.',mage:'Magier',mageDesc:'Long reach and magical slowing.',frost:'Frost Warden',frostDesc:'Ice bursts hit a group and slow them down.',storm:'Storm Coil',stormDesc:'Lightning jumps to up to three extra targets.',ballista:'Ballista',ballistaDesc:'Long-range piercing shots deal extra boss damage.',towerRoster:'Tower roster · {count}/5',towerRosterHelp:'Three towers are ready at first. More unlock after 3, 6 and 10 completed rounds. Choose up to five for your next game.',unlockedAfter:'Unlocks after',rounds:'rounds',sell:'Sell tower',refund:'Refund',loadoutFull:'You can bring up to five towers.',keepOne:'Keep at least one tower selected.',sellSound:'Tower sold · {gold} gold refunded',sellInfo:'Sell value',saleRate:'70% of invested gold',readyMessage:'Ready',endlessReady:'Endless ready',lockedMessage:'Still locked',waveMessage:'Wave',endlessWaveMessage:'Endless · Wave',goldNeeded:'Gold needed',builtMessage:'Tower built',upgradedMessage:'Upgraded',maxLevel:'Maximum level',bossLeak:'A boss has broken through!',enemyLeak:'A monster has broken through',wonMessage:'All waves cleared!',lostMessage:'The keep has fallen',selectMax:'Select a MAX tower',needOriginalMax:'Choose three different MAX towers',selectLoadoutHint:'Choose up to five towers in the menu for your next defense.'});
  Object.assign(TOWER_COPY.fr,{archer:'Archer',archerDesc:'Tirs rapides et économiques sur une cible.',cannon:'Canon',cannonDesc:'Des obus lents touchent plusieurs monstres.',mage:'Magier',mageDesc:'Longue portée et ralentissement magique.',frost:'Gardien du givre',frostDesc:'La glace frappe un groupe et le ralentit.',storm:'Bobine-tempête',stormDesc:'La foudre rebondit sur trois cibles supplémentaires.',ballista:'Baliste',ballistaDesc:'Tirs transperçants à longue portée, bonus contre les boss.',towerRoster:'Choix des tours · {count}/5',towerRosterHelp:'Trois tours sont disponibles au départ. Les autres se débloquent après 3, 6 et 10 parties terminées. Choisissez jusqu’à cinq tours.',unlockedAfter:'Débloqué après',rounds:'parties',sell:'Vendre la tour',refund:'Remboursement',loadoutFull:'Vous pouvez emporter cinq tours au maximum.',keepOne:'Gardez au moins une tour sélectionnée.',sellSound:'Tour vendue · {gold} pièces rendues',sellInfo:'Valeur de vente',saleRate:'70 % de l’or investi',readyMessage:'Prêt',endlessReady:'Défense infinie prête',lockedMessage:'Encore verrouillé',waveMessage:'Vague',endlessWaveMessage:'Infini · Vague',goldNeeded:'pièces d’or nécessaires',builtMessage:'Tour construite',upgradedMessage:'Améliorée',maxLevel:'Niveau maximal',bossLeak:'Un boss a franchi la défense !',enemyLeak:'Un monstre a franchi la défense',wonMessage:'Toutes les vagues sont repoussées !',lostMessage:'Le château est tombé',selectMax:'Choisissez une tour MAX',needOriginalMax:'Choisissez trois tours MAX différentes',selectLoadoutHint:'Choisissez jusqu’à cinq tours dans le menu pour votre prochaine défense.'});
  Object.assign(TOWER_COPY.es,{archer:'Arquero',archerDesc:'Disparos rápidos y económicos a un objetivo.',cannon:'Cañón',cannonDesc:'Proyectiles lentos dañan a varios monstruos.',mage:'Mago',mageDesc:'Gran alcance y ralentización mágica.',frost:'Guardián de escarcha',frostDesc:'El hielo alcanza a un grupo y lo ralentiza.',storm:'Bobina de tormenta',stormDesc:'El rayo salta a tres objetivos adicionales.',ballista:'Ballesta',ballistaDesc:'Disparos perforantes de largo alcance con daño extra a jefes.',towerRoster:'Torres elegidas · {count}/5',towerRosterHelp:'Al principio hay tres torres. Desbloquea más tras completar 3, 6 y 10 partidas. Elige hasta cinco para la próxima partida.',unlockedAfter:'Se desbloquea tras',rounds:'partidas',sell:'Vender torre',refund:'Reembolso',loadoutFull:'Puedes llevar como máximo cinco torres.',keepOne:'Deja al menos una torre seleccionada.',sellSound:'Torre vendida · se devuelven {gold} monedas',sellInfo:'Valor de venta',saleRate:'70 % del oro invertido',readyMessage:'Listo',endlessReady:'Defensa infinita lista',lockedMessage:'Aún bloqueada',waveMessage:'Oleada',endlessWaveMessage:'Infinito · Oleada',goldNeeded:'monedas necesarias',builtMessage:'Geschütz gebaut',upgradedMessage:'Mejorada',maxLevel:'Nivel máximo',bossLeak:'¡Un jefe ha atravesado la defensa!',enemyLeak:'Un monstruo ha atravesado la defensa',wonMessage:'¡Todas las oleadas superadas!',lostMessage:'El castillo ha caído',selectMax:'Elige una torre MAX',needOriginalMax:'Elige tres torres MAX diferentes',selectLoadoutHint:'Elige hasta cinco torres en el menú para tu próxima defensa.'});
  Object.assign(TOWER_COPY.de,{alchemist:'Alchemist',alchemistDesc:'Giftige Phiolen schwächen Gegner auch nach dem Treffer.',sunlance:'Sonnenlanze',sunlanceDesc:'Ein präziser Lichtstrahl durchbohrt mehrere Gegner.',towerRosterHelp:'Zu Beginn stehen drei Türme bereit. Weitere werden nach 3, 6, 10, 14 und 18 abgeschlossenen Runden freigeschaltet. Wähle bis zu fünf für die nächste Partie.'});
  Object.assign(TOWER_COPY.en,{mage:'Mage',alchemist:'Alchemist',alchemistDesc:'Toxic vials keep draining enemy health after impact.',sunlance:'Sunlance',sunlanceDesc:'A precise beam pierces several enemies in a line.',towerRosterHelp:'Three towers are ready at first. More unlock after 3, 6, 10, 14 and 18 completed rounds. Choose up to five for your next game.'});
  Object.assign(TOWER_COPY.fr,{mage:'Mage',alchemist:'Alchimiste',alchemistDesc:'Des fioles toxiques continuent d’affaiblir les ennemis.',sunlance:'Lance solaire',sunlanceDesc:'Un rayon précis transperce plusieurs ennemis alignés.',towerRosterHelp:'Trois tours sont disponibles au départ. Les autres se débloquent après 3, 6, 10, 14 et 18 parties terminées. Choisissez jusqu’à cinq tours.'});
  Object.assign(TOWER_COPY.es,{alchemist:'Alquimista',alchemistDesc:'Los viales tóxicos siguen debilitando a los enemigos.',sunlance:'Lanza solar',sunlanceDesc:'Un rayo preciso atraviesa a varios enemigos alineados.',towerRosterHelp:'Al principio hay tres torres. Desbloquea más tras 3, 6, 10, 14 y 18 partidas. Elige hasta cinco para la próxima partida.'});
  Object.assign(TOWER_COPY.de,{engineer:'Ingenieur',engineerDesc:'Ein Technikfeld beschleunigt verbündete Türme in Reichweite.',oracle:'Orakel',oracleDesc:'Markiert Ziele; Treffer anderer Türme verursachen mehr Schaden.',towerRosterHelp:'Zu Beginn stehen drei Türme bereit. Weitere werden nach 3, 6, 10, 14, 18, 22 und 26 Runden freigeschaltet. Wähle bis zu fünf.',challenge:'Herausforderung',balanced:'Ausgewogen',balancedDesc:'Standardstart ohne zusätzliche Regel.',siege:'Belagerung',bounty:'Kopfgeld',boss_rush:'Boss-Sturm',siegeDesc:'Weniger Leben und Startgold, dafür stärkere Gegner.',bountyDesc:'Gegner lassen deutlich mehr Gold fallen.',boss_rushDesc:'Zusätzliche Bosse, dafür bessere Belohnungen.',morphHelp:'Wähle drei unterschiedliche MAX-Türme. Zehn Typen ergeben 120 Morph-Kombinationen mit verschiedenen Feuer-Rhythmen und Spezialeffekten.'});
  Object.assign(TOWER_COPY.en,{engineer:'Engineer',engineerDesc:'A gear field speeds up allied towers in range.',oracle:'Oracle',oracleDesc:'Marks targets so other towers deal bonus damage.',towerRosterHelp:'Three towers are ready at first. More unlock after 3, 6, 10, 14, 18, 22 and 26 rounds. Choose up to five.',challenge:'Challenge',balanced:'Balanced',balancedDesc:'Standard start with no extra rules.',siege:'Siege',bounty:'Bounty',boss_rush:'Boss Rush',siegeDesc:'Start with fewer lives and gold against tougher enemies.',bountyDesc:'Enemies drop substantially more gold.',boss_rushDesc:'Extra bosses arrive, with better rewards.',morphHelp:'Choose three different MAX towers. Ten types make 120 morph recipes with distinct firing rhythms and abilities.'});
  Object.assign(TOWER_COPY.fr,{engineer:'Ingénieur',engineerDesc:'Un champ mécanique accélère les tours alliées proches.',oracle:'Oracle',oracleDesc:'Marque les cibles pour que les autres tours infligent plus de dégâts.',towerRosterHelp:'Trois tours sont disponibles au départ. Les autres se débloquent après 3, 6, 10, 14, 18, 22 et 26 parties. Choisissez-en cinq.',challenge:'Défi',balanced:'Équilibré',balancedDesc:'Départ standard sans règle supplémentaire.',siege:'Siège',bounty:'Prime',boss_rush:'Ruée de boss',siegeDesc:'Moins de vies et d’or au départ, ennemis plus résistants.',bountyDesc:'Les ennemis rapportent beaucoup plus d’or.',boss_rushDesc:'Des boss supplémentaires apparaissent pour de meilleures récompenses.',morphHelp:'Choisissez trois tours MAX différentes. Dix types créent 120 morphs aux cadences et effets distincts.'});
  Object.assign(TOWER_COPY.es,{engineer:'Ingeniero',engineerDesc:'Un campo mecánico acelera las torres aliadas cercanas.',oracle:'Oráculo',oracleDesc:'Marca objetivos para que otras torres causen más daño.',towerRosterHelp:'Hay tres torres al principio. Desbloquea más tras 3, 6, 10, 14, 18, 22 y 26 partidas. Elige hasta cinco.',challenge:'Desafío',balanced:'Equilibrado',balancedDesc:'Inicio estándar sin reglas adicionales.',siege:'Asedio',bounty:'Recompensas',boss_rush:'Oleada de jefes',siegeDesc:'Empieza con menos vidas y oro contra enemigos más fuertes.',bountyDesc:'Los enemigos dejan mucho más oro.',boss_rushDesc:'Llegan jefes adicionales con mejores recompensas.',morphHelp:'Elige tres torres MAX distintas. Diez tipos crean 120 morphs con ritmos y habilidades diferentes.'});
  Object.assign(TOWER_COPY.de,{fusionName:'Morph · {types}',morphProgress:'Morph-Auswahl · {count}/3',morphConfirm:'Morph erschaffen',morphCancel:'Auswahl abbrechen',morphPick:'Wähle drei unterschiedliche MAX-Türme · {count}/3',morphReady:'Drei unterschiedliche MAX-Türme gewählt.',morphNeedMax:'Für einen Morph brauchst du drei MAX-Türme verschiedener Typen.',morphRepeat:'Wähle einen anderen Turmtyp.',fusionResult:'Verschmolzen: {name}',morphHelp:'Wähle drei unterschiedliche MAX-Türme. Die sechs Typen ergeben 20 einzigartige Morph-Kombinationen.',morphSummary:'{count} Morphs erschaffen: {types}'});
  Object.assign(TOWER_COPY.en,{fusionName:'Morph · {types}',morphProgress:'Morph selection · {count}/3',morphConfirm:'Create morph',morphCancel:'Cancel selection',morphPick:'Choose three different MAX towers · {count}/3',morphReady:'Three different MAX towers selected.',morphNeedMax:'A morph needs three MAX towers of different types.',morphRepeat:'Choose a different tower type.',fusionResult:'Forged: {name}',morphHelp:'Choose three different MAX towers. The six types make 20 unique morph combinations.',morphSummary:'{count} morphs created: {types}'});
  Object.assign(TOWER_COPY.fr,{fusionName:'Morph · {types}',morphProgress:'Choix du morph · {count}/3',morphConfirm:'Créer le morph',morphCancel:'Annuler le choix',morphPick:'Choisissez trois tours MAX différentes · {count}/3',morphReady:'Trois tours MAX différentes sélectionnées.',morphNeedMax:'Un morph nécessite trois tours MAX de types différents.',morphRepeat:'Choisissez un autre type de tour.',fusionResult:'Fusion créée : {name}',morphHelp:'Choisissez trois tours MAX de types différents. Les six types offrent 20 combinaisons uniques.',morphSummary:'{count} morphs créés : {types}'});
  Object.assign(TOWER_COPY.es,{fusionName:'Morph · {types}',morphProgress:'Selección de morph · {count}/3',morphConfirm:'Crear morph',morphCancel:'Cancelar selección',morphPick:'Elige tres torres MAX diferentes · {count}/3',morphReady:'Tres torres MAX diferentes seleccionadas.',morphNeedMax:'Un morph requiere tres torres MAX de tipos diferentes.',morphRepeat:'Elige otro tipo de torre.',fusionResult:'¡Fusión creada: {name}!',morphHelp:'Elige tres torres MAX de tipos diferentes. Los seis tipos ofrecen 20 combinaciones únicas.',morphSummary:'{count} morphs creados: {types}'});
  Object.assign(TOWER_COPY.de,{morphHelp:'Acht Turmtypen ergeben 56 einzigartige Morph-Kombinationen aus je drei verschiedenen MAX-Türmen.'});
  Object.assign(TOWER_COPY.en,{morphHelp:'Eight tower types make 56 unique morph combinations from three different MAX towers.'});
  Object.assign(TOWER_COPY.fr,{morphHelp:'Huit types de tours offrent 56 morphs uniques à partir de trois tours MAX différentes.'});
  Object.assign(TOWER_COPY.es,{morphHelp:'Ocho tipos de torre ofrecen 56 morphs únicos al combinar tres torres MAX distintas.'});
  const TD_BASE_TYPES=Object.keys(TD_TOWER_UNLOCKS);
  const TD_FUSIONS={};
  function tdCombinations(values,size,start=0,picked=[],out=[]){if(picked.length===size){out.push([...picked]);return out;}for(let i=start;i<=values.length-(size-picked.length);i++){picked.push(values[i]);tdCombinations(values,size,i+1,picked,out);picked.pop();}return out;}
  function tdFusionId(types){return 'fusion_'+TD_BASE_TYPES.filter(type=>types.includes(type)).join('_');}
  function tdIsFusion(type){return type==='fusion'||Boolean(TD_FUSIONS[type]);}
  // Normalise drawing colours once; unsupported CSS colours use a quiet fallback.
  const artColors=new Map();
  function artColor(value){
    if(typeof value!=='string')return '#d4e7efff';
    const cached=artColors.get(value);if(cached)return cached;
    const text=value.trim();let hex='#d4e7efff';
    if(/^#[\da-f]{3}$/i.test(text))hex='#'+text[1]+text[1]+text[2]+text[2]+text[3]+text[3]+'ff';
    else if(/^#[\da-f]{6}(?:[\da-f]{2})?$/i.test(text))hex=text.length===7?text+'ff':text;
    else if(/^rgba?\(/i.test(text)&&text.endsWith(')')){
      const parts=text.slice(text.indexOf('(')+1,-1).trim().split(/[\s,/]+/);
      if((parts.length===3||parts.length===4)&&parts.every(part=>/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)%?$/.test(part))){
        hex='#';for(let i=0;i<4;i++){const part=parts[i],percent=part?.endsWith('%'),number=part===undefined?1:parseFloat(part),limit=i===3?1:255;
          const channel=clamp(percent?number*limit/100:number,0,limit);hex+=Math.round(i===3?channel*255:channel).toString(16).padStart(2,'0');}
      }
    }
    if(artColors.size>=1024)artColors.clear();artColors.set(value,hex);return hex;
  }
  // Alpha is a byte (0..255), multiplied by the colour's existing opacity.
  function artAlpha(value,alpha){const color=artColor(value);return color.slice(0,7)+Math.round(parseInt(color.slice(7),16)*clamp(alpha,0,255)/255).toString(16).padStart(2,'0');}
  function tdMixHex(values){const channels=[0,2,4].map(i=>Math.round(values.reduce((sum,value)=>sum+parseInt(artColor(value).slice(1+i,3+i),16),0)/values.length));return '#'+channels.map(value=>value.toString(16).padStart(2,'0')).join('');}
  function tdFusionType(types){
    const unique=TD_BASE_TYPES.filter(type=>types.includes(type));
    if(unique.length!==3)return null;
    const id=tdFusionId(unique),parts=unique.map(type=>TD_TYPES[type]),average=key=>parts.reduce((sum,part)=>sum+part[key],0)/parts.length;
    const has=(type)=>unique.includes(type),slow=has('frost')?(has('mage')?1.25:1):has('mage')?.58:0;
    const cadence=parts.reduce((sum,part)=>sum+(part.cadence||0),0)/parts.length;
    const meta={id,types:unique,cost:0,range:Math.round(Math.min(270,Math.max(...parts.map(part=>part.range))*1.08)),cooldown:Math.max(.3,Math.min(1.8,average('cooldown')*.72+cadence)),damage:Math.round(average('damage')*2.65*1.8),splash:Math.round(Math.max(0,...parts.map(part=>part.splash||0))*(has('frost')?1.22:1)),splashMultiplier:has('cannon')?.58:.44,slow,slowSplash:has('frost'),chain:has('storm')?3:0,chainRange:has('storm')?94:0,bossBonus:has('ballista')?1.55:1,speed:has('ballista')?670:560,poisonDps:has('alchemist')?12:0,poisonDuration:has('alchemist')?3:0,pierce:has('sunlance')?2:0,fireAura:has('engineer')?1.16:0,auraRange:has('engineer')?132:0,markDuration:has('oracle')?2.8:0,color:tdMixHex(parts.map(part=>part.color)),dark:tdMixHex(parts.map(part=>part.dark)),shot:tdMixHex(parts.map(part=>part.shot)),fusionTypes:unique};
    TD_FUSIONS[id]=meta;TD_TYPES[id]=meta;return meta;
  }
  for(const types of tdCombinations(TD_BASE_TYPES,3))tdFusionType(types);
  const TD_DEFAULT_FUSION=tdFusionId(['archer','cannon','mage']);TD_TYPES.fusion=TD_FUSIONS[TD_DEFAULT_FUSION];
  for(const [lang,words]of Object.entries(((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:{gold:'Gold',builtMessage:'Geschütz gebaut'},en:{gold:'gold',builtMessage:'Tower built'},fr:{gold:'or',builtMessage:'Tour construite'},es:{gold:'oro',builtMessage:'Torre construida'}})))Object.assign(TOWER_COPY[lang],words);
  function tdFusionName(type,language='de'){
    const meta=TD_FUSIONS[type]||(type==='fusion'?TD_FUSIONS[TD_DEFAULT_FUSION]:null);if(!meta)return null;
    const copy=TOWER_COPY[language]||TOWER_COPY.de,names=meta.types.map(id=>copy[id]||TOWER_COPY.de[id]);
    return (copy.fusionName||TOWER_COPY.de.fusionName).replace('{types}',names.join(' + '));
  }
  const TD_ENEMIES={
    grunt:{hp:72,speed:54,reward:12,color:'#d8e0e4',dark:'#697783',scale:1},
    runner:{hp:52,speed:96,reward:14,color:'#f3d481',dark:'#a66c43',scale:.78},
    brute:{hp:265,speed:34,reward:27,color:'#e58f80',dark:'#8d3f4d',scale:1.28},
    boss:{hp:900,speed:25,reward:130,color:'#c59aff',dark:'#5c3f8c',scale:1.72}
  };
  function tdMeasure(path){const segments=[];let total=0;for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],len=Math.hypot(b.x-a.x,b.y-a.y);segments.push({start:total,len});total+=len;}return {segments,total};}
  function tdPoint(path,measure,distance){let d=Math.max(0,Math.min(measure.total,distance));for(let i=1;i<path.length;i++){const seg=measure.segments[i-1];if(d<=seg.start+seg.len||i===path.length-1){const a=path[i-1],b=path[i],q=seg.len?Math.max(0,Math.min(1,(d-seg.start)/seg.len)):0;return {x:a.x+(b.x-a.x)*q,y:a.y+(b.y-a.y)*q};}}return {...path.at(-1)};}
  function tdWave(wave){const queue=[],count=Math.min(44,5+wave*2+Math.floor(wave/8)*3);for(let i=0;i<count;i++){let type='grunt';const boss=(wave%5===0&&i===count-1)||(wave>=15&&wave%4===0&&i===count-4);if(boss)type='boss';else if(wave>=4&&((i+wave)%6===0||wave>=12&&i%9===0))type='brute';else if(wave>=2&&(i*2+wave)%5===1)type='runner';queue.push(type);}return queue;}
  class TowerDefense {
    constructor(options={}){this.options=options;this.random=options.random||Math.random;this.w=TD_W;this.h=TD_H;this.phase='menu';this.endless=Boolean(options.endless);this.challengeId=TD_CHALLENGES.some(c=>c.id===options.challengeId)?options.challengeId:'balanced';this.selectedTower=null;this.morphSelection=[];this.fusionTypesUsed=new Set();this.towers=[];this.enemies=[];this.projectiles=[];this.effects=[];this.particles=[];this.loadout=this.cleanLoadout(this.savedLoadout());this.selectedType=this.loadout[0]||'archer';this.wave=0;this.maxWaves=12;this.waveActive=false;this.waveCooldown=0;this.spawnQueue=[];this.spawnTimer=0;this.gold=0;this.lives=0;this.score=0;this.kills=0;this.built=0;this.upgrades=0;this.sold=0;this.bosses=0;this.morphs=0;this.maxGold=0;this.maxTowerTypes=0;this.specialHits=0;this.time=0;this.message='';this.reported=false;const wanted=typeof options.map==='function'?options.map():options.map;this.setMap(wanted||'meadow');}
    stats(){try{return this.options.stats?.()||{};}catch{return {};}}
    savedLoadout(){const value=this.stats().tower_loadout;return Array.isArray(value)?value:['archer','cannon','mage'];}
    completedRounds(){return Math.max(0,Number(this.stats().tower_games)||0);}
    availableTypes(){const rounds=this.completedRounds();return Object.keys(TD_TOWER_UNLOCKS).filter(type=>rounds>=TD_TOWER_UNLOCKS[type]);}
    cleanLoadout(value){const valid=this.availableTypes(),chosen=[...new Set((Array.isArray(value)?value:[]).filter(type=>valid.includes(type)))].slice(0,5);return chosen.length?chosen:['archer','cannon','mage'].filter(type=>valid.includes(type));}
    setLoadout(value){const next=this.cleanLoadout(value);if(!next.length)return false;this.loadout=next;if(!this.loadout.includes(this.selectedType))this.selectedType=next[0];this.selectedTower=null;this.options.onLoadoutChange?.([...next]);return true;}
    toggleLoadout(type){if(!this.availableTypes().includes(type)){this.message=`${this.tr(type)} · ${this.tr('lockedMessage')}`;return false;}if(this.loadout.includes(type)){if(this.loadout.length===1){this.message=this.tr('keepOne');return false;}return this.setLoadout(this.loadout.filter(item=>item!==type));}if(this.loadout.length>=5){this.message=this.tr('loadoutFull');return false;}return this.setLoadout([...this.loadout,type]);}
    tr(key){const language=this.options.language?.()||'de';return tdFusionName(key,language)||TOWER_COPY[language]?.[key]||TOWER_COPY.de[key]||key;}
    setMap(id){const map=TD_MAPS.find(item=>item.id===id)||TD_MAPS[0];this.map=map;this.mapId=map.id;this.path=map.path;this.spots=map.spots;this.pathMeasure=tdMeasure(this.path);this.pathLength=this.pathMeasure.total;return map;}
    sound(n){try{this.options.onSound?.(n);}catch{}}
    start(){const challenge=TD_CHALLENGES.find(c=>c.id===this.challengeId)||TD_CHALLENGES[0];this.phase='playing';this.loadout=this.cleanLoadout(this.loadout);this.selectedType=this.loadout[0]||'archer';this.selectedTower=null;this.morphSelection=[];this.fusionTypesUsed.clear();this.towers=[];this.enemies=[];this.projectiles=[];this.effects=[];this.particles=[];this.wave=0;this.maxWaves=this.endless?Infinity:12;this.waveActive=false;this.waveCooldown=1.1;this.spawnQueue=[];this.spawnTimer=0;this.gold=challenge.gold;this.lives=challenge.lives;this.startingLives=challenge.lives;this.score=0;this.kills=0;this.built=0;this.upgrades=0;this.sold=0;this.bosses=0;this.morphs=0;this.maxGold=challenge.gold;this.maxTowerTypes=0;this.specialHits=0;this.time=0;this.message=this.endless?this.tr('endlessReady'):this.tr('readyMessage');this.reported=false;this.sound('tower_start');}
    setChallenge(id){if(!TD_CHALLENGES.some(c=>c.id===id))return false;this.challengeId=id;return true;}
    selectType(type){if(this.loadout.includes(type)){if(this.morphSelection.length)this.cancelMorph();this.selectedType=type;this.selectedTower=null;this.sound('tower_select');}}
    startWave(){if(this.phase!=='playing'||this.waveActive||this.wave>=this.maxWaves)return false;this.wave++;this.waveActive=true;this.spawnQueue=tdWave(this.wave);if(this.challengeId==='boss_rush'&&this.wave%4===0)this.spawnQueue.push('boss');this.spawnTimer=0;this.waveCooldown=0;this.message=`${this.endless?this.tr('endlessWaveMessage'):this.tr('waveMessage')} ${this.wave}`;this.sound('tower_wave');return true;}
    spotAt(x,y){let best=null,dist=Infinity;for(const spot of this.spots){const d=Math.hypot(x-spot.x,y-spot.y);if(d<dist){best=spot;dist=d;}}return dist<=34?best:null;}
    towerAt(x,y){return this.towers.find(t=>Math.hypot(x-t.x,y-t.y)<28)||null;}
    upgradeCost(tower){if(!tower||tower.level>=4)return 0;const kind=TD_TYPES[tower.type];return Math.floor(kind.cost*(.7+tower.level*.5));}
    refund(tower=this.selectedTower){return tower?Math.floor((tower.invested||TD_TYPES[tower.type]?.cost||0)*.7):0;}
    sell(tower=this.selectedTower){if(this.phase!=='playing'||!tower||!this.towers.includes(tower))return false;if(this.morphSelection.length)this.cancelMorph();const refund=this.refund(tower);this.gold+=refund;this.maxGold=Math.max(this.maxGold,this.gold);this.towers=this.towers.filter(item=>item!==tower);this.selectedTower=null;this.sold++;this.message=this.tr('sellSound').replace('{gold}',String(refund));this.sound('tower_sell');return true;}
    morphableSets(anchor=null){const eligible=this.towers.filter(t=>t.level>=4&&!tdIsFusion(t.type)&&TD_BASE_TYPES.includes(t.type)),sets=[];for(let a=0;a<eligible.length;a++)for(let b=a+1;b<eligible.length;b++)for(let c=b+1;c<eligible.length;c++){const set=[eligible[a],eligible[b],eligible[c]];if(new Set(set.map(t=>t.type)).size!==3||anchor&&!set.includes(anchor))continue;sets.push(set);}return sets;}
    canMorph(){return this.morphableSets().length>0;}
    canStartMorph(tower=this.selectedTower){return Boolean(tower&&this.phase==='playing'&&tower.level>=4&&!tdIsFusion(tower.type)&&TD_BASE_TYPES.includes(tower.type)&&this.morphableSets(tower).length);}
    beginMorph(tower=this.selectedTower){if(!this.canStartMorph(tower)){this.message=this.tr('morphNeedMax');return false;}this.morphSelection=[tower];this.selectedTower=tower;this.message=this.tr('morphPick').replace('{count}','1');return true;}
    selectMorphTower(tower){if(!this.morphSelection.length)return false;if(!tower||tower.level<4||tdIsFusion(tower.type)||!TD_BASE_TYPES.includes(tower.type)){this.message=this.tr('morphNeedMax');return false;}const picked=this.morphSelection.indexOf(tower);if(picked>=0){this.morphSelection.splice(picked,1);if(!this.morphSelection.length){this.selectedTower=tower;this.message='';return true;}this.selectedTower=this.morphSelection.at(-1);this.message=this.tr('morphPick').replace('{count}',String(this.morphSelection.length));return true;}if(this.morphSelection.some(part=>part.type===tower.type)){this.message=this.tr('morphRepeat');return false;}if(this.morphSelection.length>=3)return false;this.morphSelection.push(tower);this.selectedTower=tower;this.message=this.morphSelection.length===3?this.tr('morphReady'):this.tr('morphPick').replace('{count}',String(this.morphSelection.length));return true;}
    cancelMorph(){this.morphSelection=[];this.message='';return true;}
    morph(){const parts=[...this.morphSelection];if(this.phase!=='playing'||parts.length!==3||new Set(parts.map(t=>t.type)).size!==3||parts.some(t=>t.level<4||tdIsFusion(t.type)||!this.towers.includes(t))){this.message=this.tr('morphNeedMax');return false;}const types=parts.map(t=>t.type),recipe=tdFusionType(types),tower=parts[0];if(!recipe)return false;tower.invested=parts.reduce((sum,part)=>sum+(part.invested||TD_TYPES[part.type].cost),0);tower.type=recipe.id;tower.fusionTypes=[...recipe.fusionTypes];tower.level=4;tower.cooldown=.1;tower.target=null;tower.shots=0;tower.flash=0;this.towers=this.towers.filter(item=>!parts.includes(item));this.towers.push(tower);this.selectedTower=tower;this.morphSelection=[];this.selectedType=this.loadout[0]||'archer';this.morphs++;this.fusionTypesUsed.add(recipe.id);this.effects.push({type:'morph',x:tower.x,y:tower.y,life:.9,maxLife:.9,color:recipe.color});for(let i=0;i<18;i++){const angle=Math.PI*2*i/18,speed=45+(i%3)*18;this.particles.push({x:tower.x,y:tower.y-12,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-18,color:TD_TYPES[recipe.types[i%3]].shot,size:3+i%3,life:.55,maxLife:.55,shape:i%2});}this.message=this.tr('fusionResult').replace('{name}',tdFusionName(recipe.id,this.options.language?.()||'de'));this.sound('tower_morph');return true;}
    placeAt(x,y){if(this.phase!=='playing')return false;const existing=this.towerAt(x,y);if(existing){if(this.morphSelection.length){this.selectMorphTower(existing);return true;}this.selectedTower=existing;return this.upgrade(existing);}if(this.morphSelection.length){this.message=this.tr('morphNeedMax');return false;}const spot=this.spotAt(x,y),kind=TD_TYPES[this.selectedType];if(!spot||!kind||!this.loadout.includes(this.selectedType)||this.towers.some(t=>t.spot===spot))return false;if(this.gold<kind.cost){this.message=`${kind.cost} ${this.tr('goldNeeded')}`;return false;}this.gold-=kind.cost;const tower={x:spot.x,y:spot.y,spot,type:this.selectedType,level:1,cooldown:.1,shots:0,flash:0,invested:kind.cost};this.towers.push(tower);this.selectedTower=tower;this.built++;this.maxTowerTypes=Math.max(this.maxTowerTypes,new Set(this.towers.map(t=>t.type).filter(type=>TD_BASE_TYPES.includes(type))).size);this.message=this.tr('builtMessage');this.sound('tower_build');return true;}
    upgrade(tower){const kind=TD_TYPES[tower.type],cost=this.upgradeCost(tower);this.selectedTower=tower;if(tower.level>=4){this.message=this.tr('maxLevel');return false;}if(this.gold<cost){this.message=`${cost} ${this.tr('goldNeeded')}`;return false;}this.gold-=cost;tower.invested=(tower.invested||kind.cost)+cost;tower.level++;tower.cooldown=0;this.upgrades++;this.message=`${this.tr('upgradedMessage')} · ${cost} ${this.tr('gold')}`;this.sound('tower_upgrade');return true;}
    spawn(type){const base=TD_ENEMIES[type]||TD_ENEMIES.grunt,challenge=TD_CHALLENGES.find(c=>c.id===this.challengeId)||TD_CHALLENGES[0],level=Math.max(0,this.wave-1),scale=(this.endless?Math.pow(1.095,level):1+level*.12)*challenge.hp,hp=Math.round(base.hp*scale),speed=base.speed*(1+Math.min(.85,level*(this.endless ? .014 : .018))),reward=Math.round(base.reward*(this.endless?1+level*.025:1)*challenge.reward),start=this.path[0];this.enemies.push({type,x:start.x,y:start.y,distance:0,progress:0,hp,maxHp:hp,speed,slow:0,markTime:0,hit:0,healthReveal:0,dead:false,reward});this.sound('tower_spawn');}
    kill(enemy){if(enemy.dead)return;enemy.dead=true;const base=TD_ENEMIES[enemy.type]||TD_ENEMIES.grunt,reward=enemy.reward??base.reward;this.gold+=reward;this.score+=reward*10;this.kills++;if(enemy.type==='boss')this.bosses++;this.maxGold=Math.max(this.maxGold,this.gold);const count=enemy.type==='boss'?16:9,maxLife=enemy.type==='boss'?.7:.45;for(let i=0;i<count;i++)this.particles.push({x:enemy.x,y:enemy.y,vx:(this.random()-.5)*(enemy.type==='boss'?150:105),vy:(this.random()-.5)*(enemy.type==='boss'?150:105),life:maxLife,maxLife,color:i%3===0?'#fff0b0':base.color,shape:i%3,size:2+this.random()*3,spin:this.random()*6.28});this.sound(enemy.type==='boss'?'tower_boss':'tower_hit');}
    fireRateFactor(tower){return this.towers.some(other=>other!==tower&&TD_TYPES[other.type]?.fireAura&&Math.hypot(other.x-tower.x,other.y-tower.y)<=TD_TYPES[other.type].auraRange)?1.22:1;}
    damage(enemy,amount,slow=0){if(enemy.dead)return;enemy.hp-=amount;enemy.hit=.12;enemy.healthReveal=1.15;if(slow)enemy.slow=Math.max(enemy.slow,slow);if(enemy.hp<=0)this.kill(enemy);}
    poison(enemy,dps,duration){if(enemy.dead||!dps||!duration)return;enemy.poisonDps=Math.max(enemy.poisonDps||0,dps);enemy.poisonTime=Math.max(enemy.poisonTime||0,duration);}
    update(dt){if(this.phase!=='playing')return;dt=clamp(dt,0,.05);this.time+=dt;this.waveCooldown=Math.max(0,this.waveCooldown-dt);if(!this.waveActive&&this.enemies.length===0){if(this.wave===0&&this.waveCooldown<=0)this.startWave();else if(this.wave>0&&this.wave< this.maxWaves&&this.waveCooldown<=0)this.startWave();else if(this.wave>=this.maxWaves)this.finish(true);}
      if(this.waveActive){this.spawnTimer-=dt;if(this.spawnQueue.length&&this.spawnTimer<=0){this.spawn(this.spawnQueue.shift());this.spawnTimer=.62-Math.min(.18,this.wave*.008);}if(!this.spawnQueue.length&&this.enemies.length===0){this.waveActive=false;this.waveCooldown=2;}}
      for(const enemy of this.enemies){if(enemy.dead)continue;enemy.hit=Math.max(0,enemy.hit-dt);enemy.healthReveal=Math.max(0,(enemy.healthReveal||0)-dt);enemy.slow=Math.max(0,enemy.slow-dt);enemy.markTime=Math.max(0,(enemy.markTime||0)-dt);if(enemy.poisonTime>0){this.damage(enemy,enemy.poisonDps*dt);enemy.poisonTime=Math.max(0,enemy.poisonTime-dt);if(enemy.dead)continue;}enemy.distance+=(enemy.speed*(enemy.slow>0?.48:1))*dt;enemy.progress=enemy.distance/this.pathLength;const point=tdPoint(this.path,this.pathMeasure,enemy.distance);enemy.x=point.x;enemy.y=point.y;if(enemy.distance>=this.pathLength){enemy.dead=true;this.lives-=enemy.type==='boss'?3:1;this.message=enemy.type==='boss'?this.tr('bossLeak'):this.tr('enemyLeak');this.sound('tower_leak');if(this.lives<=0){this.finish(false);break;}}}
      for(const tower of this.towers){tower.cooldown=Math.max(0,tower.cooldown-dt*this.fireRateFactor(tower));tower.flash=Math.max(0,(tower.flash||0)-dt);if(tower.cooldown>0)continue;const kind=TD_TYPES[tower.type],range=kind.range*(1+(tower.level-1)*.1),target=this.enemies.filter(e=>!e.dead&&Math.hypot(e.x-tower.x,e.y-tower.y)<=range).sort((a,b)=>(Number(b.markTime>0)-Number(a.markTime>0))||b.progress-a.progress)[0];tower.target=target||null;if(!target)continue;tower.cooldown=kind.cooldown/(1+(tower.level-1)*.12)/this.fireRateFactor(tower);tower.flash=.14;tower.shots++;this.projectiles.push({x:tower.x,y:tower.y,originX:tower.x,originY:tower.y,target,type:tower.type,fusionTypes:tower.fusionTypes||kind.fusionTypes||null,speed:kind.speed||(tower.type==='cannon'?310:390),damage:kind.damage*(1+(tower.level-1)*.55),slow:kind.slow||0,splash:kind.splash||0,splashMultiplier:kind.splashMultiplier||.42,slowSplash:!!kind.slowSplash,chain:kind.chain||0,chainRange:kind.chainRange||0,bossBonus:kind.bossBonus||1,poisonDps:kind.poisonDps||0,poisonDuration:kind.poisonDuration||0,pierce:kind.pierce||0,markDuration:kind.markDuration||0,color:kind.shot,age:0});}
      for(const shot of this.projectiles){shot.age=(shot.age||0)+dt;if(!shot.target||shot.target.dead){shot.dead=true;continue;}const dx=shot.target.x-shot.x,dy=shot.target.y-shot.y,dist=Math.hypot(dx,dy)||1,step=shot.speed*dt;if(dist<=step+5){shot.x=shot.target.x;shot.y=shot.target.y;const primary=shot.target,marked=primary.markTime>0&&!shot.markDuration;this.damage(primary,shot.damage*(marked?1.25:1)*(primary.type==='boss'?shot.bossBonus:1),shot.slow);if(shot.markDuration)primary.markTime=shot.markDuration;if(shot.poisonDps)this.poison(primary,shot.poisonDps,shot.poisonDuration);if(shot.splash){if(shot.slowSplash)this.sound('tower_frost');for(const other of this.enemies)if(other!==primary&&!other.dead&&Math.hypot(other.x-shot.x,other.y-shot.y)<shot.splash){this.damage(other,shot.damage*shot.splashMultiplier,shot.slowSplash?shot.slow:0);if(shot.poisonDps)this.poison(other,shot.poisonDps,shot.poisonDuration);if(shot.slowSplash)this.specialHits++;}this.effects.push({type:'burst',x:shot.x,y:shot.y,radius:shot.splash,life:.24,maxLife:.24,color:shot.color});if(shot.slowSplash)this.specialHits++;}if(shot.pierce){const vx=primary.x-shot.originX,vy=primary.y-shot.originY,len2=vx*vx+vy*vy||1,len=Math.sqrt(len2),targets=this.enemies.filter(other=>other!==primary&&!other.dead).map(other=>{const along=((other.x-shot.originX)*vx+(other.y-shot.originY)*vy)/len2,side=Math.abs((other.x-shot.originX)*vy-(other.y-shot.originY)*vx)/len;return {other,along,side};}).filter(hit=>hit.along>.08&&hit.along<1.02&&hit.side<15).sort((a,b)=>a.along-b.along).slice(0,shot.pierce);for(const {other} of targets){this.damage(other,shot.damage*.68*(other.type==='boss'?shot.bossBonus:1),shot.slow);if(shot.poisonDps)this.poison(other,shot.poisonDps,shot.poisonDuration);}if(targets.length)this.effects.push({type:'pierce',x1:shot.originX,y1:shot.originY,x2:primary.x,y2:primary.y,life:.18,maxLife:.18,color:shot.color});}if(shot.chain){this.sound('tower_storm');const points=[{x:primary.x,y:primary.y}],hit=new Set([primary]);let from=primary;for(let i=0;i<shot.chain;i++){const next=this.enemies.filter(enemy=>!enemy.dead&&!hit.has(enemy)&&Math.hypot(enemy.x-from.x,enemy.y-from.y)<=shot.chainRange).sort((a,b)=>Math.hypot(a.x-from.x,a.y-from.y)-Math.hypot(b.x-from.x,b.y-from.y))[0];if(!next)break;this.damage(next,shot.damage*Math.pow(.7,i+1));hit.add(next);points.push({x:next.x,y:next.y});from=next;this.specialHits++;}if(points.length>1)this.effects.push({type:'chain',points,life:.22,maxLife:.22,color:shot.color});}shot.dead=true;}else{shot.x+=dx/dist*step;shot.y+=dy/dist*step;}}
      this.projectiles=this.projectiles.filter(s=>!s.dead);this.enemies=this.enemies.filter(e=>!e.dead);this.maxGold=Math.max(this.maxGold,this.gold);for(const effect of this.effects)effect.life-=dt;this.effects=this.effects.filter(effect=>effect.life>0);for(const p of this.particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.pow(.08,dt);p.vy*=Math.pow(.08,dt);p.life-=dt;p.spin=(p.spin||0)+dt*5;}this.particles=this.particles.filter(p=>p.life>0);
    }
    finish(won){if(this.reported)return;this.reported=true;this.phase=won?'won':'over';if(won)this.score+=this.lives*20;this.message=this.tr(won?'wonMessage':'lostMessage');this.sound(won?'win':'gameover');this.options.onRoundEnd?.({score:this.score,waves:this.wave,kills:this.kills,lives:this.lives,built:this.built,upgrades:this.upgrades,sold:this.sold,bosses:this.bosses,morphs:this.morphs,maxGold:this.maxGold,elapsed:this.time,maxTowerTypes:this.maxTowerTypes,specialHits:this.specialHits,fusionTypes:[...this.fusionTypesUsed],perfect:won&&this.lives===20,endless:this.endless,won});}
    pause(){if(this.phase==='playing'){this.phase='paused';this.sound('pause');}}
    resume(){if(this.phase==='paused'){this.phase='playing';this.sound('resume');}}
  }
  TowerDefense.TYPES=TD_TYPES;TowerDefense.BASE_TYPES=TD_BASE_TYPES;TowerDefense.FUSIONS=Object.values(TD_FUSIONS);TowerDefense.CHALLENGES=TD_CHALLENGES;TowerDefense.SPOTS=TD_SPOTS;TowerDefense.PATH=TD_PATH;TowerDefense.MAPS=TD_MAPS;
  // Rendering resolution is independent of the 900x600 game and pointer coordinates.
  function towerResolution(width,height,dpr=1){const ratio=Math.min(2,Math.max(1,Number(dpr)||1),Math.sqrt(2400000/Math.max(1,width*height)));return {width:Math.max(1,Math.floor(width*ratio)),height:Math.max(1,Math.floor(height*ratio))};}
  // Drawing-only colour mixing keeps each world recognisable while narrowing contrast.
  function artMix(a,b,u){const ca=artColor(a),cb=artColor(b),x=parseInt(ca.slice(1,7),16),y=parseInt(cb.slice(1,7),16);let out='#';for(let shift=16;shift>=0;shift-=8)out+=Math.round(((x>>shift)&255)*(1-u)+((y>>shift)&255)*u).toString(16).padStart(2,'0');const alpha=Math.round(parseInt(ca.slice(7),16)*(1-u)+parseInt(cb.slice(7),16)*u);return alpha===255?out:out+alpha.toString(16).padStart(2,'0');}
  function artGrain(c,w,h){
    if(!root.document?.createElement)return;
    // Baked into the sky/ground cache, without a second canvas or frame work.
    c.save();
    for(let i=0;i<4096;i++){
      const n=(Math.imul(i+17,374761393)^Math.imul(i+31,668265263))>>>0;
      c.fillStyle=(n&1)?'#ffffff':'#172337';c.globalAlpha=.012+((n>>>8)&7)*.0015;
      c.fillRect(((n&65535)/65536)*w,((n>>>16)/65536)*h,1,1);
    }
    c.restore();
  }
  const cloudSkyCache=new WeakMap();
  function cloudSky(c,theme,w,h){
    let cached=cloudSkyCache.get(c);
    if(!cached||cached.theme!==theme||cached.w!==w||cached.h!==h){
      const a=artMix(theme.sky[0],theme.sky[1],.16),b=artMix(theme.sky[0],theme.sky[1],.78);
      cached={theme,w,h,canvas:null,gradient:null};
      if(root.document?.createElement&&c.canvas){try{const canvas=root.document.createElement('canvas');canvas.width=w;canvas.height=h;const g=canvas.getContext('2d');if(g){const sky=g.createLinearGradient(0,0,0,h);sky.addColorStop(0,artColor(a));sky.addColorStop(1,artColor(b));g.fillStyle=sky;g.fillRect(0,0,w,h);artGrain(g,w,h);cached.canvas=canvas;}}catch{}}
      if(!cached.canvas){const sky=c.createLinearGradient(0,0,0,h);sky.addColorStop(0,artColor(a));sky.addColorStop(1,artColor(b));cached.gradient=sky;}
      cloudSkyCache.set(c,cached);
    }
    if(cached.canvas)c.drawImage(cached.canvas,0,0,w,h);else{c.fillStyle=cached.gradient;c.fillRect(0,0,w,h);}
  }
  const groundDetailCache=new WeakMap();
  function tdGroundDetails(c,m){
    const map=m.map||TD_MAPS[0];let points=groundDetailCache.get(map);
    if(!points){points=[];for(let i=0;i<100;i++){
      const x=20+((Math.sin(i*127.1+19)*43758.5453)%1+1)%1*862,y=90+((Math.sin(i*311.7+71)*19642.349)%1+1)%1*470;
      if(map.spots.some(p=>Math.hypot(x-p.x,y-p.y)<45))continue;
      if(map.path.some((b,j)=>{if(!j)return false;const a=map.path[j-1],dx=b.x-a.x,dy=b.y-a.y,q=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(x-a.x-dx*q,y-a.y-dy*q)<46;}))continue;
      points.push({x,y,flower:i%5===0});
    }groundDetailCache.set(map,points);}
    c.save();for(const {x,y,flower} of points){
      c.strokeStyle=artAlpha(map.edge,0x50);c.lineWidth=1.4;c.beginPath();c.moveTo(x-3,y+3);c.lineTo(x-5,y-2);c.moveTo(x,y+4);c.lineTo(x+1,y-4);c.moveTo(x+3,y+3);c.lineTo(x+6,y);c.stroke();
      if(flower){c.fillStyle=artAlpha(map.highlight,0xb0);c.beginPath();c.arc(x+1,y-4,1.8,0,7);c.fill();}
    }c.restore();
  }
  function tdPath(c,path,width=62,color='#c39468',shadow='#1d392f',highlight='#e4c28b'){
    c.save();c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(path[0].x,path[0].y);for(let i=1;i<path.length;i++)c.lineTo(path[i].x,path[i].y);
    c.strokeStyle=artAlpha(shadow,0x24);c.lineWidth=width+12;c.stroke();c.strokeStyle=artAlpha(shadow,0x38);c.lineWidth=width+8;c.stroke();
    c.strokeStyle=artMix(color,highlight,.56);c.lineWidth=width+3;c.stroke();c.strokeStyle=color;c.lineWidth=width;c.stroke();
    const surface=c.createLinearGradient(0,0,0,600);surface.addColorStop(0,artMix(color,highlight,.32));surface.addColorStop(1,artMix(color,highlight,.12));c.strokeStyle=surface;c.lineWidth=width-5;c.stroke();
    // Quiet wheel marks and small, fixed stones are baked into the ground surface.
    c.lineWidth=1.2;
    for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len;
      for(let side=-1;side<=1;side+=2){const offset=side*width*.16;c.strokeStyle=artAlpha(shadow,0x10);c.beginPath();c.moveTo(a.x+ux*10-uy*offset,a.y+uy*10+ux*offset);c.lineTo(b.x-ux*10-uy*offset,b.y-uy*10+ux*offset);c.stroke();}
      for(let d=16;d<len-10;d+=37){const side=Math.sin(d*.79+i*9)*width*.36,x=a.x+ux*d-uy*side,y=a.y+uy*d+ux*side;
        c.fillStyle=artAlpha(shadow,0x24);c.beginPath();c.ellipse(x,y,2.2,1.25,Math.atan2(dy,dx),0,7);c.fill();c.fillStyle=artAlpha(highlight,0x70);c.beginPath();c.ellipse(x-.4,y-.7,1.5,.65,Math.atan2(dy,dx),0,7);c.fill();
      }
    }c.restore();
  }
  function tdPolygon(c,points){c.beginPath();points.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();}
  function tdMetal(c,x,y,w,h,top,mid,dark,r=8){const g=c.createLinearGradient(x,y,x+w*.5,y+h);g.addColorStop(0,artMix(top,mid,.4));g.addColorStop(.55,artColor(mid));g.addColorStop(1,artMix(mid,dark,.48));c.fillStyle=g;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();c.strokeStyle=dark;c.lineWidth=1.2;c.stroke();c.strokeStyle='#fff4d24a';c.lineWidth=1;c.beginPath();c.moveTo(x+r,y+2);c.lineTo(x+w-r,y+2);c.stroke();}
  function tdCrystal(c,x,y,r,color){
    c.save();c.translate(x,y);const halo=c.createRadialGradient(0,0,r*.3,0,0,r*2.6);halo.addColorStop(0,artAlpha(color,0x48));halo.addColorStop(1,artAlpha(color,0x00));c.fillStyle=halo;c.beginPath();c.arc(0,0,r*2.6,0,7);c.fill();
    const g=c.createLinearGradient(-r,-r,r,r);g.addColorStop(0,artMix(color,'#f4f2ff',.38));g.addColorStop(1,artMix(color,'#655185',.32));
    c.beginPath();c.moveTo(0,-r);c.lineTo(r*.7,-r*.18);c.lineTo(r*.52,r*.72);c.lineTo(0,r);c.lineTo(-r*.52,r*.72);c.lineTo(-r*.7,-r*.18);c.closePath();c.fillStyle=g;c.fill();c.strokeStyle='#fff8e899';c.lineWidth=1;c.stroke();
    c.fillStyle='#ffffff28';tdPolygon(c,[[0,-r],[-r*.7,-r*.18],[0,r],[0,-r*.12]]);c.fill();c.strokeStyle='#ffffff70';c.lineWidth=.8;c.beginPath();c.moveTo(0,-r);c.lineTo(0,r);c.stroke();c.restore();
  }
  function tdTower(c,t,time,selected,motion=true){
    if(!motion)time=0;
    const kind=TD_TYPES[t.type],level=Math.max(1,Math.min(4,t.level||1)),idle=Math.sin(time*2.4+t.x*.017),pulse=selected?1+Math.sin(time*5)*.055:1+idle*.009,angle=t.target?Math.atan2(t.target.y-t.y,t.target.x-t.x):-.38,flash=motion?Math.max(0,t.flash||0):0,recoil=flash/.14*5;
    c.save();c.translate(t.x,t.y+idle*.75);c.scale(pulse,pulse);
    // Each level is assembled from a shared, shaded mount and a distinct moving head.
    const aura=c.createRadialGradient(0,1,4,0,1,51+level*3);aura.addColorStop(0,artAlpha(kind.color,0x36));aura.addColorStop(1,artAlpha(kind.color,0x00));c.fillStyle=aura;c.beginPath();c.arc(0,1,52+level*3,0,7);c.fill();
    c.fillStyle='#081a2aaa';c.beginPath();c.ellipse(0,26,39,14,0,0,7);c.fill();
    c.fillStyle='#142938';c.beginPath();c.ellipse(0,18,36,13,0,0,7);c.fill();c.strokeStyle='#9cb8bb99';c.lineWidth=2;c.stroke();
    tdMetal(c,-31,6,62,17,'#bac9c0','#718787','#455e67',8);
    c.strokeStyle='#344f5b55';c.lineWidth=1;c.beginPath();c.moveTo(-28,14);c.lineTo(28,14);c.moveTo(-12,7);c.lineTo(-12,14);c.moveTo(12,7);c.lineTo(12,14);c.moveTo(0,14);c.lineTo(0,21);c.moveTo(-23,14);c.lineTo(-23,20);c.moveTo(23,14);c.lineTo(23,20);c.stroke();
    const stone=c.createLinearGradient(-20,-15,18,20);stone.addColorStop(0,'#8da6a2');stone.addColorStop(1,'#526f78');c.fillStyle=stone;tdPolygon(c,[[-29,7],[-23,-8],[0,-17],[23,-8],[29,7],[20,20],[-20,20]]);c.fill();c.strokeStyle='#a9c3c588';c.lineWidth=1.8;c.stroke();
    c.strokeStyle='#344f5b40';c.lineWidth=1;c.beginPath();c.moveTo(-23,4);c.lineTo(-8,10);c.lineTo(8,10);c.lineTo(23,4);c.moveTo(-8,10);c.lineTo(-8,17);c.moveTo(8,10);c.lineTo(8,17);c.moveTo(0,-11);c.lineTo(0,-4);c.stroke();
    c.fillStyle='#dff4ee';for(const [x,y] of [[-22,11],[22,11],[0,17]]){c.beginPath();c.arc(x,y,2.1,0,7);c.fill();}
    // Level pips stay visible even when the head is viewed at phone scale.
    for(let i=0;i<level;i++){c.fillStyle=i===level-1&&level===4?'#fff0a0':'#ffe39a';c.beginPath();c.arc(-12+i*8,23,2.5,0,7);c.fill();}
    if(level>=2){c.fillStyle='#e9c078';tdPolygon(c,[[-26,-2],[-19,-12],[-12,-5],[-16,6]]);c.fill();tdPolygon(c,[[26,-2],[19,-12],[12,-5],[16,6]]);c.fill();}
    if(t.type==='archer'){
      tdMetal(c,-17,-24,34,29,'#e5c18a','#a56a42','#593b35',11);
      c.fillStyle=kind.dark;tdPolygon(c,[[-20,-16],[-18,-33],[-8,-27],[0,-39],[8,-27],[18,-33],[20,-15],[12,-7],[-12,-7]]);c.fill();
      c.strokeStyle=artAlpha(kind.color,0x88);c.lineWidth=1.2;c.beginPath();c.moveTo(-16,-24);c.lineTo(-8,-19);c.moveTo(0,-35);c.lineTo(0,-26);c.moveTo(16,-24);c.lineTo(8,-19);c.stroke();
      c.fillStyle='#f3ca8e';c.beginPath();c.ellipse(0,-18,12,10,0,0,7);c.fill();
      c.fillStyle='#263b42';c.beginPath();c.arc(-4,-19,1.7,0,7);c.arc(4,-19,1.7,0,7);c.fill();c.strokeStyle='#805048';c.lineWidth=1.5;c.beginPath();c.moveTo(-3,-13);c.quadraticCurveTo(0,-11,3,-13);c.stroke();
      c.fillStyle=kind.color;tdPolygon(c,[[-15,-11],[0,-3],[15,-11],[12,5],[-12,5]]);c.fill();
      if(level>=3){c.fillStyle='#704f3a';c.beginPath();c.roundRect(13,-27,8,23,3);c.fill();for(let i=0;i<3;i++){c.strokeStyle=['#e88b64','#f5d591','#8fe4a7'][i];c.lineWidth=2;c.beginPath();c.moveTo(16,-25+i*6);c.lineTo(22,-29+i*6);c.stroke();}}
      c.save();c.translate(0,-24);c.rotate(angle);c.strokeStyle='#e7bb72';c.lineWidth=3;c.beginPath();c.arc(10,0,18,-1.18,1.18);c.stroke();c.strokeStyle='#ffecb8';c.lineWidth=1.2;c.beginPath();c.moveTo(10,-18);c.lineTo(10,18);c.stroke();
      c.fillStyle='#65483b';c.fillRect(3-recoil,-2,34,4);c.fillStyle='#e6c279';c.fillRect(31-recoil,-3,8,6);if(level>=3){c.fillStyle='#f7e7b3';c.beginPath();c.moveTo(36-recoil,0);c.lineTo(42-recoil,-3);c.lineTo(42-recoil,3);c.fill();}c.restore();
      if(level>=4){c.strokeStyle='#fff0bb';c.lineWidth=3;c.beginPath();c.arc(0,-37,20,Math.PI,7);c.stroke();c.fillStyle='#f8df98';tdCrystal(c,0,-55,6,'#f3bb5b');}
    }else if(t.type==='cannon'){
      tdMetal(c,-22,-22,44,27,'#e3bd78',kind.color,kind.dark,9);
      c.fillStyle='#a5b9ba';tdPolygon(c,[[-24,-16],[-14,-29],[14,-29],[24,-16],[18,-8],[-18,-8]]);c.fill();c.strokeStyle='#fff0bd';c.lineWidth=2;c.stroke();
      c.save();c.translate(0,-22);c.rotate(angle);const barrels=level>=3?[-8,8]:[0];for(const y of barrels){tdMetal(c,0,y-6,36-recoil,12,'#d5ddd0','#687a81','#303b48',5);c.strokeStyle='#35485488';c.lineWidth=2;c.beginPath();c.moveTo(23-recoil,y-5);c.lineTo(23-recoil,y+5);c.stroke();c.fillStyle='#202e3a';c.beginPath();c.arc(35-recoil,y,5.2,0,7);c.fill();c.strokeStyle='#c8cdb3';c.lineWidth=1.4;c.stroke();c.strokeStyle='#82989b';c.lineWidth=.8;c.beginPath();c.arc(35-recoil,y,3.6,Math.PI,Math.PI*1.75);c.stroke();c.fillStyle='#ffe4a0';c.fillRect(5-recoil,y-3,3,6);}
      if(flash>0){c.globalAlpha=flash/.14;c.fillStyle='#ffd07a';c.beginPath();c.moveTo(37-recoil,-7);c.lineTo(51,-4);c.lineTo(45,0);c.lineTo(52,5);c.lineTo(37-recoil,7);c.closePath();c.fill();}c.restore();
      if(level>=3){c.strokeStyle='#f1c879';c.lineWidth=4;c.beginPath();c.arc(0,-13,28,Math.PI*.08,Math.PI*.92);c.stroke();}
      if(level>=4){for(const x of [-22,22]){c.fillStyle='#f5d984';c.beginPath();c.arc(x,-31,4,0,7);c.fill();}tdMetal(c,-7,-41,14,8,'#fff0b4','#ca8c49','#75513b',4);}
    }else if(t.type==='mage'){
      c.fillStyle=kind.dark;tdPolygon(c,[[-21,5],[-17,-14],[-11,-28],[0,-36],[11,-28],[17,-14],[21,5],[12,10],[-12,10]]);c.fill();
      const robe=c.createLinearGradient(-16,-20,16,7);robe.addColorStop(0,artColor(kind.color));robe.addColorStop(1,artColor(kind.dark));c.fillStyle=robe;tdPolygon(c,[[-17,-9],[-11,-24],[0,-31],[11,-24],[17,-9],[12,5],[-12,5]]);c.fill();
      c.fillStyle='#f2cfaa';c.beginPath();c.ellipse(0,-23,10,9,0,0,7);c.fill();c.fillStyle='#463353';c.beginPath();c.arc(-3,-24,1.5,0,7);c.arc(3,-24,1.5,0,7);c.fill();
      c.fillStyle=kind.dark;tdPolygon(c,[[-15,-26],[-3,-43],[2,-35],[14,-42],[12,-25]]);c.fill();tdCrystal(c,0,-43,6,'#cf9eff');
      c.save();c.translate(0,-24);c.rotate(angle);tdMetal(c,8,-3,27,6,'#e6d9f3','#7056a1','#443257',3);tdCrystal(c,37,0,7,kind.shot);c.restore();
      const orbitCount=level===1?1:level===2?2:level===3?3:4;for(let i=0;i<orbitCount;i++){const a=time*(1.2+level*.12)+i*Math.PI*2/orbitCount;tdCrystal(c,Math.cos(a)*(24+level),-17+Math.sin(a)*(17+level),level>=4?5:3.8,kind.shot);}
      if(level>=2){c.strokeStyle='#efd6ff88';c.lineWidth=2;c.beginPath();c.arc(0,-19,28+Math.sin(time*3)*2,.1,Math.PI*1.8);c.stroke();}
      if(level>=4){c.fillStyle='#fff0b8';star(c,0,-59,7,'#fff0b8');}
    }else if(t.type==='frost'){
      // A winter sentinel raises a crystal focus; new levels add armor and orbiting ice.
      c.fillStyle='#254e69';tdPolygon(c,[[-22,5],[-17,-16],[-13,-29],[0,-36],[13,-29],[17,-16],[22,5],[12,10],[-12,10]]);c.fill();
      const armor=c.createLinearGradient(-15,-26,15,5);armor.addColorStop(0,'#e5ffff');armor.addColorStop(.42,artColor(kind.color));armor.addColorStop(1,artColor(kind.dark));c.fillStyle=armor;tdPolygon(c,[[-16,-11],[-12,-25],[0,-32],[12,-25],[16,-11],[11,5],[-11,5]]);c.fill();
      c.fillStyle='#d9c5a4';c.beginPath();c.ellipse(0,-23,8,-0+8,0,0,7);c.fill();c.fillStyle='#173b56';c.fillRect(-8,-25,16,5);c.fillStyle='#baffff';c.fillRect(-5,-24,3,2);c.fillRect(3,-24,3,2);
      tdPolygon(c,[[-14,-27],[-11,-42],[-4,-34],[0,-48],[5,-34],[12,-42],[14,-27]]);c.fillStyle=kind.color;c.fill();
      c.save();c.translate(0,-22);c.rotate(angle);tdMetal(c,6,-3,24,7,'#d9f7f7','#5c9eae','#28566c',3);tdCrystal(c,34,0,8,kind.shot);c.strokeStyle='#e9ffff';c.lineWidth=2;c.beginPath();c.moveTo(23,-8);c.lineTo(23,8);c.moveTo(17,-5);c.lineTo(29,5);c.moveTo(29,-5);c.lineTo(17,5);c.stroke();c.restore();
      const shards=level>=4?5:level>=3?4:level>=2?2:0;for(let i=0;i<shards;i++){const a=time*(.55+i*.04)+i*Math.PI*2/shards;tdCrystal(c,Math.cos(a)*29,-18+Math.sin(a)*19,level>=4?6:4,kind.shot);}
      if(level>=3){c.strokeStyle='#d8ffffaa';c.lineWidth=2;c.beginPath();c.arc(0,-19,30+Math.sin(time*3)*2,.1,Math.PI*1.9);c.stroke();}
      if(level>=4){for(let i=0;i<6;i++){const a=time*1.4+i*Math.PI/3;star(c,Math.cos(a)*37,-20+Math.sin(a)*25,3,'#f2ffff');}}
    }else if(t.type==='storm'){
      // Copper coils and a charged orb make this support turret read differently from a gun.
      tdMetal(c,-19,-26,38,32,'#d9bd83','#92713c','#51452f',8);c.fillStyle=kind.dark;tdPolygon(c,[[-17,-8],[-15,-28],[0,-37],[15,-28],[17,-8],[9,3],[-9,3]]);c.fill();
      c.save();c.translate(0,-24);c.rotate(angle);c.strokeStyle='#ffe7a0';c.lineWidth=4;c.beginPath();c.ellipse(9,0,7,16,0,0,7);c.stroke();c.beginPath();c.ellipse(19,0,7,16,0,0,7);c.stroke();c.fillStyle='#fff5bb';c.beginPath();c.arc(29,0,6+Math.sin(time*8)*1.5,0,7);c.fill();c.fillStyle=kind.color;c.beginPath();c.arc(29,0,3.5,0,7);c.fill();c.restore();
      for(const side of [-1,1]){const x=side*(level>=3?25:20);tdMetal(c,x-3,-36,6,24,'#f6d77c','#9e773b','#614b35',3);c.fillStyle='#fff0a8';c.beginPath();c.arc(x,-39,3.5,0,7);c.fill();}
      c.fillStyle='#f4df93';for(let i=0;i<level;i++){const a=time*1.8+i*Math.PI*2/level;const x=Math.cos(a)*(22+level),y=-18+Math.sin(a)*(15+level);c.beginPath();c.arc(x,y,2.5,0,7);c.fill();}
      if(level>=2){c.strokeStyle='#f5e38b99';c.lineWidth=2;c.beginPath();c.arc(0,-20,26+Math.sin(time*5)*2,0,7);c.stroke();}
      if(level>=4){for(const side of [-1,1]){c.strokeStyle=kind.shot;c.lineWidth=2;c.beginPath();c.moveTo(side*20,-40);c.lineTo(side*12,-50);c.lineTo(side*17,-56);c.stroke();}}
    }else if(t.type==='ballista'){
      // A timber frame, drawn bow and long bolt give the siege weapon a clear silhouette.
      c.fillStyle='#503d32';tdPolygon(c,[[-21,7],[-14,-26],[0,-38],[14,-26],[21,7],[10,11],[-10,11]]);c.fill();
      const wood=c.createLinearGradient(-13,-28,13,5);wood.addColorStop(0,'#f0c18b');wood.addColorStop(.52,artColor(kind.color));wood.addColorStop(1,artColor(kind.dark));c.fillStyle=wood;tdPolygon(c,[[-15,3],[-10,-25],[0,-34],[10,-25],[15,3],[8,8],[-8,8]]);c.fill();
      c.fillStyle='#ffe3b2';tdPolygon(c,[[-6,-28],[0,-40],[6,-28],[0,-12]]);c.fill();
      c.save();c.translate(0,-23);c.rotate(angle);c.strokeStyle='#573c30';c.lineWidth=5;c.beginPath();c.moveTo(5,-3);c.quadraticCurveTo(14,-27,27,-23);c.quadraticCurveTo(35,-20,38,0);c.quadraticCurveTo(35,20,27,23);c.quadraticCurveTo(14,27,5,3);c.stroke();c.strokeStyle='#efcc91';c.lineWidth=2;c.beginPath();c.moveTo(5,-3);c.lineTo(37,0);c.lineTo(5,3);c.stroke();tdMetal(c,4,-3,39,6,'#e9d1a1','#916040','#503a32',2);c.fillStyle='#fff0c1';tdPolygon(c,[[44,0],[36,-4],[36,4]]);c.fill();c.restore();
      if(level>=2){c.strokeStyle='#e6c58b';c.lineWidth=2;c.beginPath();c.moveTo(-14,-5);c.lineTo(14,-5);c.moveTo(-11,1);c.lineTo(11,1);c.stroke();}
      if(level>=3){tdMetal(c,-25,-24,8,19,'#dbc19a','#795741','#493b32',3);tdMetal(c,17,-24,8,19,'#dbc19a','#795741','#493b32',3);}
      if(level>=4){for(const side of [-1,1]){tdCrystal(c,side*27,-35,6,'#ffe2a3');}c.strokeStyle='#ffe8b3';c.lineWidth=3;c.beginPath();c.arc(0,-22,35,Math.PI*1.1,Math.PI*1.9);c.stroke();}
    }else if(t.type==='alchemist'){
      // The alchemist carries a flask rack and a glowing mixing vessel that gains color with each upgrade.
      c.fillStyle='#263a39';tdPolygon(c,[[-20,6],[-16,-22],[-9,-34],[8,-32],[18,-17],[20,7],[10,11],[-12,11]]);c.fill();
      const robe=c.createLinearGradient(-15,-25,16,9);robe.addColorStop(0,'#dcf2c1');robe.addColorStop(.4,artColor(kind.color));robe.addColorStop(1,artColor(kind.dark));c.fillStyle=robe;tdPolygon(c,[[-15,-9],[-11,-24],[0,-31],[12,-22],[16,-9],[11,5],[-11,5]]);c.fill();
      c.fillStyle='#e9c59b';c.beginPath();c.ellipse(0,-24,9,9,0,0,7);c.fill();c.fillStyle='#28504b';c.fillRect(-7,-26,14,4);c.fillStyle='#eaffbd';c.fillRect(-4,-25,3,2);c.fillRect(2,-25,3,2);
      c.fillStyle='#e4dbba';c.beginPath();c.moveTo(-12,-28);c.lineTo(-8,-38);c.lineTo(-3,-29);c.moveTo(12,-28);c.lineTo(8,-38);c.lineTo(3,-29);c.fill();
      c.save();c.translate(0,-23);c.rotate(angle);tdMetal(c,8,-3,26,6,'#e8f4d0','#618c62','#304f48',3);c.restore();
      const bottleCount=level>=4?4:level>=3?3:level>=2?2:1;for(let i=0;i<bottleCount;i++){const x=-18+i*12,y=-13-(i%2)*3;tdMetal(c,x-4,y-8,8,17,'#f4f2d7',i%2?'#a3f278':'#5cd1a7','#285b51',3);c.fillStyle=i%2?'#d3ff85':'#8dffe0';c.beginPath();c.ellipse(x,y+3,2.8,4,0,0,7);c.fill();c.fillStyle='#e7d7ad';c.fillRect(x-2,y-11,4,4);}
      tdCrystal(c,0,-44,level>=4?9:6,kind.shot);if(level>=3){c.strokeStyle=artAlpha(kind.shot,0xbb);c.lineWidth=2;c.beginPath();c.arc(0,-23,30+Math.sin(time*4)*2,time*.7,time*.7+Math.PI*1.6);c.stroke();}
    }else if(t.type==='sunlance'){
      // The sunlance is a rotating brass optic with a clear, bright aperture and upgraded lens rings.
      tdMetal(c,-23,-24,46,31,'#fff0bb','#d9964d','#753f31',10);c.fillStyle='#7f4c37';tdPolygon(c,[[-21,-7],[-17,-29],[-8,-37],[8,-37],[17,-29],[21,-7],[12,6],[-12,6]]);c.fill();
      const brass=c.createLinearGradient(-15,-30,15,2);brass.addColorStop(0,'#fff2bf');brass.addColorStop(.48,artColor(kind.color));brass.addColorStop(1,artColor(kind.dark));c.fillStyle=brass;tdPolygon(c,[[-14,-11],[-11,-29],[0,-36],[11,-29],[14,-11],[8,3],[-8,3]]);c.fill();
      for(let i=0;i<level;i++){c.strokeStyle=i===level-1?'#fff5bb':'#ffd27b99';c.lineWidth=2.3;c.beginPath();c.ellipse(0,-23,11+i*4,8+i*3,time*.35,0,7);c.stroke();}
      c.save();c.translate(0,-23);c.rotate(angle);tdMetal(c,3,-7,35-recoil,14,'#fff6cf','#ffc76d','#935238',6);tdCrystal(c,39-recoil,0,10,kind.shot);c.globalAlpha=.7;c.fillStyle='#fff9d2';c.beginPath();c.ellipse(42-recoil,0,13,6,0,0,7);c.fill();c.restore();
      c.fillStyle='#fff2b5';for(let i=0;i<level+1;i++){const a=time*(.7+i*.06)+i*Math.PI*2/(level+1);star(c,Math.cos(a)*29,-22+Math.sin(a)*22,2.5+i*.35,'#fff2b5');}
      if(level>=3){c.strokeStyle='#fff0a8';c.globalAlpha=.8;c.lineWidth=2;c.beginPath();c.arc(0,-23,38+Math.sin(time*3)*2,0,7);c.stroke();c.globalAlpha=1;}
    }else if(t.type==='engineer'){
      // A brass field-coil and side gears make the support role readable at a glance.
      tdMetal(c,-22,-24,44,31,'#dcf1d5',kind.color,kind.dark,9);c.fillStyle=kind.dark;tdPolygon(c,[[-20,-6],[-17,-26],[-8,-35],[9,-35],[18,-24],[20,-5],[11,7],[-11,7]]);c.fill();
      tdMetal(c,-13,-28,26,25,'#edfff0','#7ca9a0','#375d66',7);c.save();c.translate(0,-17);c.rotate(time*.55);for(let i=0;i<8;i++){const a=i*Math.PI/4;c.fillStyle=i%2?'#d8b66f':'#edf3ce';c.beginPath();c.ellipse(Math.cos(a)*10,Math.sin(a)*10,5,3,a,0,7);c.fill();}c.fillStyle='#e9fff5';c.beginPath();c.arc(0,0,6,0,7);c.fill();c.restore();
      c.strokeStyle='#d8fff2';c.lineWidth=2;c.beginPath();c.arc(0,-19,35+Math.sin(time*3)*2,time*.4,time*.4+Math.PI*1.6);c.stroke();for(let i=0;i<level;i++){tdMetal(c,-23+i*15,-42,9,8,'#efffdc',kind.color,kind.dark,3);}
    }else if(t.type==='oracle'){
      // The oracle's hooded body and lens-eye animate independently from weapon towers.
      tdMetal(c,-22,-23,44,30,'#f0dff4',kind.color,kind.dark,12);c.fillStyle=kind.dark;tdPolygon(c,[[-21,-7],[-19,-26],[-12,-36],[0,-42],[12,-36],[19,-26],[21,-7],[12,7],[-12,7]]);c.fill();
      const glow=kind.shot;c.strokeStyle=glow;c.lineWidth=3;for(let i=0;i<level;i++){c.beginPath();c.ellipse(0,-22,12+i*5,8+i*3,time*.24,0,7);c.stroke();}c.fillStyle='#fff5ff';c.beginPath();c.ellipse(0,-26,11,7,0,0,7);c.fill();c.fillStyle=glow;c.beginPath();c.arc(Math.sin(time*2)*3,-26,4.5,0,7);c.fill();tdCrystal(c,0,-45,level>=4?9:6,glow);if(level>=3){c.strokeStyle='#f8d8ff';c.beginPath();c.arc(0,-24,37+Math.sin(time*3)*2,0,7);c.stroke();}
    }else{
      // Each recipe keeps three recognizable parts, so every combination gets its own silhouette and colors.
      const recipe=t.fusionTypes||kind.fusionTypes||TD_FUSIONS[TD_DEFAULT_FUSION].types,positions=[[-17,-31],[0,-43],[17,-31]];
      tdMetal(c,-26,-22,52,34,'#e0c88b',kind.color,kind.dark,12);
      c.fillStyle=kind.dark;tdPolygon(c,[[-24,-5],[-21,-25],[-10,-38],[0,-32],[10,-38],[21,-25],[24,-5],[15,4],[-15,4]]);c.fill();
      c.save();c.translate(0,-23);c.rotate(angle);tdMetal(c,5,-5,31-recoil,10,'#f2e3b1',kind.color,kind.dark,5);c.fillStyle='#202b38';c.beginPath();c.arc(35-recoil,0,4.5,0,7);c.fill();c.restore();
      recipe.forEach((type,i)=>{const [x,y]=positions[i],part=TD_TYPES[type];c.save();c.translate(x,y);tdMetal(c,-7,-7,14,15,'#e5d6aa',part.color,part.dark,5);c.strokeStyle=part.shot;c.fillStyle=part.shot;c.lineWidth=2.5;
        if(type==='archer'){c.beginPath();c.arc(2,0,8,-1.18,1.18);c.stroke();c.beginPath();c.moveTo(2,-7);c.lineTo(2,7);c.lineTo(10,0);c.stroke();}
        else if(type==='cannon'){tdMetal(c,-3,-3,13,6,'#e5dfc8',part.color,part.dark,3);c.fillStyle='#202b38';c.beginPath();c.arc(10,0,3,0,7);c.fill();}
        else if(type==='mage'||type==='frost'){tdCrystal(c,2,0,7,part.shot);c.strokeStyle='#ffffffcc';c.beginPath();c.moveTo(2,-10);c.lineTo(2,10);c.moveTo(-4,0);c.lineTo(8,0);c.stroke();}
        else if(type==='storm'){c.beginPath();c.moveTo(-4,-7);c.lineTo(1,-2);c.lineTo(-2,2);c.lineTo(6,8);c.stroke();c.beginPath();c.arc(6,-7,2,0,7);c.fill();}
        else if(type==='alchemist'){c.beginPath();c.moveTo(-3,-9);c.lineTo(3,-9);c.lineTo(3,-4);c.quadraticCurveTo(9,3,4,8);c.lineTo(-4,8);c.quadraticCurveTo(-9,3,-3,-4);c.closePath();c.fill();c.fillStyle='#fff5c8';c.beginPath();c.arc(2,-2,1.5,0,7);c.fill();}
        else if(type==='sunlance'){c.beginPath();c.moveTo(-7,0);c.lineTo(0,-4);c.lineTo(7,0);c.lineTo(0,4);c.closePath();c.fill();c.beginPath();c.arc(0,0,8,-.7,.7);c.stroke();c.beginPath();c.arc(0,0,8,2.4,3.8);c.stroke();}
        else {c.beginPath();c.moveTo(-7,-7);c.lineTo(7,0);c.lineTo(-7,7);c.stroke();c.beginPath();c.moveTo(-5,-9);c.lineTo(7,0);c.lineTo(-5,9);c.stroke();}
        c.restore();});
      tdCrystal(c,0,-19,8,'#fff1bf');for(let i=0;i<3;i++){const a=time*.8+i*Math.PI*2/3;tdCrystal(c,Math.cos(a)*30,-21+Math.sin(a)*17,4.5,TD_TYPES[recipe[i]].shot);}
      c.strokeStyle=artAlpha(kind.color,0xdd);c.lineWidth=3;c.beginPath();c.arc(0,-23,38+Math.sin(time*3)*2,time*.5,time*.5+Math.PI*1.45);c.stroke();
    }
    if(flash>0&&t.type!=='cannon'){c.save();c.translate(0,-24);c.rotate(angle);c.globalAlpha=Math.min(1,flash/.14);c.fillStyle=kind.shot;c.beginPath();c.arc(42,0,8+level,0,7);c.fill();c.strokeStyle='#fff7d0';c.lineWidth=2;c.beginPath();c.moveTo(36,-6);c.lineTo(48,0);c.lineTo(36,6);c.stroke();c.restore();}
    if(motion&&level>=3&&t.type!=='mage'&&!tdIsFusion(t.type)){for(let i=0;i<level-2;i++){const a=time*(1.4+i*.25)+t.x*.01;c.fillStyle=artAlpha(kind.shot,0xdd);c.beginPath();c.arc(Math.cos(a)*(31+i*4),-8+Math.sin(a)*(20+i*3),2.5,0,7);c.fill();}}
    if(kind.fireAura){c.strokeStyle='#c7ffe177';c.lineWidth=2;c.setLineDash([3,7]);c.beginPath();c.arc(0,0,kind.auraRange,0,7);c.stroke();c.setLineDash([]);}
    if(selected){c.strokeStyle=artAlpha(kind.color,0x99);c.lineWidth=2;c.setLineDash([6,8]);c.beginPath();c.arc(0,0,kind.range*(1+(level-1)*.1),0,7);c.stroke();c.setLineDash([]);}
    c.restore();
  }
  function tdEnemy(c,e,time,motion=true){
    const base=TD_ENEMIES[e.type]||TD_ENEMIES.grunt;
    const s=base.scale;
    const phase=motion?time*(e.type==='runner'?13:e.type==='boss'?5:8)+e.distance*.08:0;
    const step=Math.sin(phase),step2=Math.sin(phase+Math.PI);
    const bob=e.type==='brute'?Math.abs(step)*.9:Math.abs(step)*1.8;
    const flash=motion&&e.hit>0;
    const blink=Math.sin(time*1.5+e.distance*.025)>.985;
    c.save();
    c.translate(e.x,e.y);c.save();c.scale(s,s);const shadowY=e.type==='boss'?29:e.type==='brute'?24:21,shadowR=e.type==='runner'?15:e.type==='boss'?31:e.type==='brute'?29:21;
    c.fillStyle='#102b3820';c.beginPath();c.ellipse(1,shadowY,shadowR+4,8,0,0,7);c.fill();c.fillStyle='#102b3838';c.beginPath();c.ellipse(0,shadowY,shadowR,4.5,0,0,7);c.fill();c.restore();c.translate(0,-bob);
    c.scale(s,s);
    if(e.markTime>0){c.strokeStyle=`rgba(239,190,255,${.55+Math.sin(time*10)*.22})`;c.lineWidth=3;c.beginPath();c.ellipse(0,-25,27+Math.sin(time*7)*2,34,0,0,7);c.stroke();c.fillStyle='#f6d4ff';for(let i=0;i<3;i++){const a=time*1.6+i*Math.PI*2/3;c.beginPath();c.arc(Math.cos(a)*33,-25+Math.sin(a)*36,2.2,0,7);c.fill();}}
    if(e.type==='brute'||e.type==='boss')c.scale(1+Math.sin(phase*.5)*.012,1-Math.sin(phase*.5)*.012);
    {const sy=e.type==='boss'?29:e.type==='brute'?24:21,sr=e.type==='runner'?15:e.type==='boss'?31:e.type==='brute'?29:21;
    // Soft contact shadow: two cheap layered ellipses instead of shadowBlur.
    c.fillStyle='#0e243826';c.beginPath();c.ellipse(1,sy+1,sr*1.3,10,0,0,7);c.fill();
    c.fillStyle='#0e24383a';c.beginPath();c.ellipse(0,sy,sr*1.08,8.2,0,0,7);c.fill();
    c.fillStyle='#0e243855';c.beginPath();c.ellipse(0,sy,sr*.78,5.6,0,0,7);c.fill();}

    if(e.type==='runner'){c.save();c.rotate(-.12+step*.035);}
    const coat=c.createLinearGradient(-18,-30,18,22);coat.addColorStop(0,artMix(base.color,'#fff0d8',.2));coat.addColorStop(1,artMix(base.color,base.dark,.32));
    if(e.type==='boss'){
      // The boss is a tall commander with a crown, core and arm cannons.
      c.strokeStyle=`rgba(222,174,255,${.18+Math.sin(time*3)*.06})`;
      c.lineWidth=6;
      c.beginPath();c.arc(0,-9,38+Math.sin(time*3)*4,0,7);c.stroke();
      c.strokeStyle='#fff0b044';c.lineWidth=2;
      c.beginPath();c.arc(0,-9,48+Math.sin(time*2)*3,time*.4,time*.4+Math.PI*1.45);c.stroke();
      c.fillStyle='#562d57';c.beginPath();c.moveTo(-15,-15);c.quadraticCurveTo(-37,4+Math.sin(time*5)*4,-41,26);c.lineTo(-20,19);c.lineTo(-14,8);c.closePath();c.fill();
      c.fillStyle='#a44f72';c.beginPath();c.moveTo(-16,-14);c.quadraticCurveTo(-28,4+Math.sin(time*5)*3,-32,18);c.lineTo(-19,15);c.closePath();c.fill();
      c.fillStyle=base.dark;
      tdPolygon(c,[[-28,22],[-24,-19],[-15,-29],[0,-36],[15,-29],[24,-19],[28,22],[14,30],[-14,30]]);c.fill();
      c.fillStyle=coat;
      c.beginPath();c.roundRect(-19,-25,38,48,13);c.fill();
      c.fillStyle='#f4d9ff';
      tdPolygon(c,[[-20,-25],[-14,-46],[-5,-32],[0,-50],[7,-32],[17,-46],[20,-25]]);c.fill();
      c.fillStyle='#3a275f';
      c.beginPath();c.roundRect(-14,-20,28,11,5);c.fill();
      c.fillStyle='#fff3d0';
      c.fillRect(-9,-17,6,blink?1:3);c.fillRect(3,-17,6,blink?1:3);
      c.fillStyle='#ffe6a8';
      c.beginPath();c.arc(0,-2,11+Math.sin(time*6)*2,0,7);c.fill();
      c.fillStyle='#fffdf1';c.beginPath();c.arc(0,-2,5,0,7);c.fill();
      c.fillStyle=base.dark;
      c.beginPath();c.roundRect(-36,-9+step*1.5,11,27,5);c.fill();c.beginPath();c.roundRect(25,-9+step2*1.5,11,27,5);c.fill();
      c.fillStyle='#f9d58c';c.fillRect(-40,-6,8,8);c.fillRect(32,-6,8,8);
      c.fillStyle='#261f44';c.fillRect(-14,23+step*2,10,9);c.fillRect(4,23+step2*2,10,9);
    }else if(e.type==='brute'){
      // The brute is a wide, four-legged armored golem.
      c.fillStyle=base.dark;
      tdPolygon(c,[[-34,-7],[-43,-19],[-32,-20],[-26,-32],[-15,-24],[0,-29],[15,-24],[26,-32],[32,-20],[43,-19],[34,-7],[34,17],[-34,17]]);c.fill();
      c.fillStyle=coat;
      c.beginPath();c.roundRect(-28,-19,56,39,12);c.fill();
      c.fillStyle='#ffd0a5';
      c.beginPath();c.arc(-27,-8,11,0,7);c.arc(27,-8,11,0,7);c.fill();
      c.fillStyle=base.dark;
      c.beginPath();c.roundRect(-17,-31,34,18,8);c.fill();
      c.fillStyle='#ffe7bf';
      tdPolygon(c,[[-15,-29],[-9,-42],[-3,-31],[5,-42],[15,-29]]);c.fill();
      c.fillStyle='#382333';c.fillRect(-11,-23,7,blink?1:4);c.fillRect(4,-23,7,blink?1:4);
      c.fillStyle='#6f2e3d';c.fillRect(-11,-6,22,7);
      const core=c.createRadialGradient(0,7,1,0,7,13);core.addColorStop(0,'#fff5c7');core.addColorStop(.35,'#ffbd68');core.addColorStop(1,'#e5684a00');c.fillStyle=core;c.beginPath();c.arc(0,7,13,0,7);c.fill();c.fillStyle='#ffd08a';c.beginPath();c.arc(0,7,4,0,7);c.fill();
      c.fillStyle='#2d3d4b';
      c.fillRect(-28,17+step*2,12,11);c.fillRect(-10,19+step2*2,11,10);c.fillRect(8,19+step*2,11,10);c.fillRect(22,17+step2*2,12,11);
      c.strokeStyle='#fff2c066';c.lineWidth=3;c.beginPath();c.arc(0,-1,31,Math.PI*.1,Math.PI*.9);c.stroke();
    }else if(e.type==='runner'){
      // The runner leans forward and leaves bright speed fins behind it.
      c.fillStyle='#4c9b91';c.beginPath();c.moveTo(-3,-15);c.quadraticCurveTo(-19,-16+Math.sin(time*13)*3,-31,-24+Math.sin(time*11)*6);c.lineTo(-26,-12+Math.sin(time*11)*6);c.lineTo(-8,-7);c.closePath();c.fill();
      c.fillStyle='#b3e4bb';c.beginPath();c.moveTo(-8,-13);c.quadraticCurveTo(-18,-12+Math.sin(time*13)*2,-26,-19+Math.sin(time*11)*6);c.lineTo(-23,-15+Math.sin(time*11)*6);c.lineTo(-8,-10);c.closePath();c.fill();
      c.strokeStyle='#fff0a099';c.lineWidth=3;
      for(const y of [-14,0,14]){c.beginPath();c.moveTo(-17,y);c.lineTo(-37,y+step*2);c.stroke();}
      c.fillStyle=base.dark;
      tdPolygon(c,[[-14,-19],[0,-28],[14,-19],[10,18],[-10,18]]);c.fill();
      c.fillStyle=coat;c.beginPath();c.roundRect(-10,-20,20,35,7);c.fill();
      c.fillStyle='#ffe8a6';tdPolygon(c,[[-11,-19],[0,-34],[11,-19]]);c.fill();
      c.fillStyle='#563b38';c.fillRect(-8,-14,16,5);
      c.fillStyle='#fff4c8';c.fillRect(-6,-13,4,blink?1:2);c.fillRect(2,-13,4,blink?1:2);
      c.fillStyle=base.dark;c.fillRect(-9,14,7,18+step*3);c.fillRect(2,14,7,18+step2*3);
      c.fillStyle='#ffe5a0';tdPolygon(c,[[-12,31+step*3],[-2,31+step*3],[-7,37+step*3]]);c.fill();tdPolygon(c,[[2,31+step2*3],[12,31+step2*3],[7,37+step2*3]]);c.fill();
      c.restore();
    }else{
      // The grunt is a compact scout with shield and backpack.
      c.fillStyle=base.dark;
      c.beginPath();c.roundRect(-17,-13,34,31,9);c.fill();
      c.fillStyle=coat;c.beginPath();c.roundRect(-14,-17,28,27,8);c.fill();
      c.fillStyle='#eaf6f2';c.beginPath();c.roundRect(-16,-28,32,12,6);c.fill();
      c.fillStyle='#3b5360';c.fillRect(-11,-24,22,5);
      c.fillStyle='#243845';c.fillRect(-7,-23,4,blink?1:3);c.fillRect(3,-23,4,blink?1:3);
      c.fillStyle=base.dark;c.beginPath();c.roundRect(-27,-7,10,23,4);c.fill();
      c.fillStyle='#d8f2e7';c.beginPath();c.arc(-30,5,12,0,7);c.fill();c.strokeStyle=base.dark;c.lineWidth=3;c.stroke();
      c.fillStyle='#bf9567';star(c,-30,5,5,'#bf9567');
      c.fillStyle=base.dark;c.fillRect(17,-2,10,18);
      c.fillStyle='#2c4250';c.fillRect(-11,15+step*2,8,9);c.fillRect(3,15+step2*2,8,9);
      c.fillStyle='#fff0b8';tdPolygon(c,[[-10,-28],[0,-38],[10,-28]]);c.fill();
    }
    // Small catches of light give the eyes and armour a softer, readable finish.
    if(!blink){c.fillStyle='#ffffffb0';c.beginPath();if(e.type==='grunt'){c.arc(-6,-22.5,.65,0,7);c.arc(4,-22.5,.65,0,7);}else if(e.type==='brute'){c.arc(-8,-22,.9,0,7);c.arc(7,-22,.9,0,7);}else if(e.type==='boss'){c.arc(-7,-16,.75,0,7);c.arc(5,-16,.75,0,7);}c.fill();}
    if(flash){
      c.strokeStyle='#ffffffdd';c.lineWidth=4;c.beginPath();c.arc(0,-5,28+Math.sin(time*40)*3,0,7);c.stroke();
      c.fillStyle='#ffffff55';c.beginPath();c.arc(0,-8,24,0,7);c.fill();
    }
    c.restore();
    if((e.type!=='boss'&&e.type!=='brute'&&!e.healthReveal)||!Number.isFinite(e.hp)||!(e.maxHp>0))return;
    const barW=Math.max(42,base.scale*46),barY=e.y-43*base.scale,ratio=clamp(e.hp/e.maxHp,0,1),boss=e.type==='boss',brute=e.type==='brute',runner=e.type==='runner',barH=boss?9:brute?8:runner?5:6,round=boss?2:brute?1:runner?0:3;
    const hpTop=boss?'#cca5ee':brute?'#f0a08c':runner?'#f2d17c':'#92dcb4',hpBottom=boss?'#ac80d4':brute?'#d77c69':runner?'#d9b35f':'#6dbb96';
    c.fillStyle='#172432ee';c.beginPath();c.roundRect(e.x-barW/2-1,barY-1,barW+2,barH+2,round+1);c.fill();c.strokeStyle=artAlpha(hpTop,0xb0);c.lineWidth=1;c.stroke();
    const hp=c.createLinearGradient(0,barY,0,barY+barH);hp.addColorStop(0,hpTop);hp.addColorStop(1,hpBottom);
    c.save();c.beginPath();c.roundRect(e.x-barW/2,barY,barW,barH,round);c.clip();c.fillStyle=hp;c.fillRect(e.x-barW/2,barY,barW*ratio,barH);c.fillStyle='#ffffff40';c.fillRect(e.x-barW/2,barY+1,barW*ratio,1);
    if(boss||brute){c.fillStyle='#17243266';const segments=boss?4:2;for(let i=1;i<segments;i++)c.fillRect(e.x-barW/2+barW*i/segments-.5,barY,1,barH);}c.restore();
    c.fillStyle='#f4fbff';c.font=`700 ${Math.max(10,Math.round(10*s))}px system-ui`;c.textAlign='center';c.textBaseline='bottom';
    c.fillText(String(Math.ceil(Math.max(0,e.hp))),e.x,barY-2);
  }
  function tdTowerInfo(c,m,tr){const selected=m.selectedTower,kind=TD_TYPES[selected?.type||m.selectedType],x=650,y=84,w=236,h=106;c.save();glassPanel(c,x,y,w,h,13,'#304c60','#132537');c.beginPath();c.roundRect(x,y,w,h,13);c.strokeStyle=selected?kind.color:'#d6e7d0';c.lineWidth=2;c.stroke();c.fillStyle='#eef7ed';c.font='700 15px system-ui';c.textAlign='left';c.textBaseline='top';const name=selected?`${tr(selected.type)} · L${selected.level}`:`${tr(m.selectedType)} · ${tr('build')}`;c.fillText(name,x+12,y+9,w-24);c.fillStyle='#ffdf9a';c.font='700 13px system-ui';const price=selected?(selected.level>=4?tr('max'):`${tr('upgrade')}: ${m.upgradeCost(selected)} ${tr('gold')}`):`${tr('price')}: ${kind.cost} ${tr('gold')}`;c.fillText(price,x+12,y+31,w-24);c.fillStyle='#c9dee0';c.font='12px system-ui';c.fillText(`${tr('range')} ${Math.round(kind.range*(1+((selected?.level||1)-1)*.1))} · ${tr('damage')} ${Math.round(kind.damage*(1+((selected?.level||1)-1)*.55))}`,x+12,y+51,w-24);const detail=selected?`${tr('sellInfo')}: ${m.refund(selected)} ${tr('gold')} · ${tr('saleRate')}`:tr((selected?.type||m.selectedType)+'Desc');c.fillStyle=selected?'#b8edc2':'#d6e5d2';c.font='11px system-ui';c.fillText(detail,x+12,y+72,w-24);c.restore();}
  function tdBackdrop(c,map,time){
    c.save();
    const sun=c.createRadialGradient(752,86,18,752,86,220);sun.addColorStop(0,'#fff4c955');sun.addColorStop(1,'#fff4c900');c.fillStyle=sun;c.fillRect(520,0,380,280);
    c.fillStyle=artAlpha(map.edge,0x24);tdPolygon(c,[[-40,205],[105,126],[248,205],[392,118],[548,203],[704,126],[944,208],[944,340],[-40,340]]);c.fill();
    const trees=map.id==='pine'?[[55,92,1.05],[128,222,.8],[244,80,.7],[356,122,1.1],[520,94,.85],[650,228,.9],[814,82,1.1],[874,286,.75]]:[[54,82,.8],[146,272,.72],[264,72,.68],[382,110,.82],[535,74,.62],[672,254,.72],[818,84,.8],[866,474,.65]];
    for(const [x,y,scale] of trees){const sway=Math.sin(time*1.3+x*.02)*2;c.save();c.translate(x+sway,y);c.scale(scale,scale);c.fillStyle='#183e3155';c.beginPath();c.ellipse(6,33,31,10,-.25,0,7);c.fill();c.fillStyle='#72513e';c.fillRect(-4,8,8,30);
      for(let tier=0;tier<3;tier++){const yy=18-tier*16,ww=29-tier*6;c.fillStyle=map.edge;tdPolygon(c,[[-ww,yy],[0,yy-33],[ww,yy],[10,yy-3],[-10,yy-3]]);c.fill();c.fillStyle=map.id==='canyon'?'#bc835c':map.id==='frostline'?'#a0c8c2':'#5c9671';tdPolygon(c,[[-ww+4,yy-3],[0,yy-30],[1,yy-6],[-9,yy-8]]);c.fill();} c.restore();}
    const stones=[[32,361,18,8],[156,154,12,6],[291,552,17,8],[457,94,13,6],[616,514,19,9],[792,342,15,7],[862,176,12,6]];
    for(const [x,y,rx,ry] of stones){c.fillStyle=artAlpha(map.edge,0x55);c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);c.fill();c.fillStyle=artAlpha(map.highlight,0x44);c.beginPath();c.ellipse(x-3,y-2,rx*.48,ry*.45,0,0,7);c.fill();}
    c.restore();
  }
  function tdAmbient(c,map,time){
    c.save();
    // Slow fireflies and dust motes make the empty parts of the map feel alive.
    for(let i=0;i<28;i++){
      const x=(i*157+Math.sin(time*.32+i*1.7)*18+900)%900;
      const y=86+(i*83)%462+Math.sin(time*1.1+i)*5;
      const r=1.1+(i%3)*.65;
      c.globalAlpha=.12+.13*(.5+.5*Math.sin(time*2.2+i));
      c.fillStyle=i%5===0?'#fff0a6':map.highlight;
      c.beginPath();c.arc(x,y,r,0,7);c.fill();
      if(i%7===0){c.strokeStyle=artAlpha(map.highlight,0x99);c.lineWidth=1.5;c.beginPath();c.moveTo(x-5,y);c.lineTo(x+5,y);c.moveTo(x,y-5);c.lineTo(x,y+5);c.stroke();}
    }
    c.globalAlpha=1;c.restore();
  }
  function tdRouteDetails(c,path,time){c.save();c.lineCap='round';c.lineJoin='round';c.strokeStyle='#fff5cf48';c.lineWidth=2;c.setLineDash([10,36]);c.lineDashOffset=-(time*8%46);c.beginPath();c.moveTo(path[0].x,path[0].y);for(let i=1;i<path.length;i++)c.lineTo(path[i].x,path[i].y);c.stroke();c.setLineDash([]);for(let i=1;i<path.length-1;i+=2){const a=path[i],b=path[i+1],angle=Math.atan2(b.y-a.y,b.x-a.x);c.save();c.translate(a.x,a.y);c.rotate(angle);c.fillStyle='#fff2c844';tdPolygon(c,[[0,-6],[10,0],[0,6],[3,0]]);c.fill();c.restore();}c.restore();}
  // The three starter weapons have different silhouettes, not just different
  // colours. Purely visual: shot positions, targets and hit timing stay intact.
  // Morphs keep the established composite weapon rendering below.
  function tdStarterShot(c,shot,time,motion){
    if(shot.fusionTypes?.length||!['archer','cannon','mage'].includes(shot.type))return false;
    const dx=(shot.target?.x??shot.x)-shot.x,dy=(shot.target?.y??shot.y)-shot.y;
    c.save();c.translate(shot.x,shot.y);c.rotate(Math.atan2(dy,dx));c.lineJoin='round';c.lineCap='round';
    const halo=c.createRadialGradient(0,0,1,0,0,shot.type==='archer'?11:18);halo.addColorStop(0,artAlpha(shot.color,0x66));halo.addColorStop(1,artAlpha(shot.color,0x00));c.fillStyle=halo;c.beginPath();c.arc(0,0,shot.type==='archer'?11:18,0,Math.PI*2);c.fill();
    if(shot.type==='archer'){
      c.strokeStyle='#293a37';c.lineWidth=4;c.beginPath();c.moveTo(-19,0);c.lineTo(0,0);c.stroke();
      c.strokeStyle='#efd49b';c.lineWidth=2;c.stroke();
      c.fillStyle='#d9eee0';tdPolygon(c,[[-19,0],[-23,-5],[-16,-4],[-12,0],[-16,4],[-23,5]]);c.fill();
      c.fillStyle='#f9f3d1';tdPolygon(c,[[6,0],[-3,-4],[-1,0],[-3,4]]);c.fill();
      c.strokeStyle='#405454';c.lineWidth=1;c.stroke();
    }else if(shot.type==='cannon'){
      c.globalAlpha=.32;c.strokeStyle='#efb26d';c.lineWidth=5;c.beginPath();c.moveTo(-9,0);c.lineTo(-23,0);c.stroke();c.globalAlpha=1;
      c.fillStyle='#26343f';c.strokeStyle='#f9db9d';c.lineWidth=1.5;c.beginPath();c.arc(0,0,6,0,Math.PI*2);c.fill();c.stroke();
      c.fillStyle='#8fabb1';c.beginPath();c.arc(-1.8,-2,2.2,0,Math.PI*2);c.fill();
    }else{
      c.globalAlpha=.25;c.strokeStyle=shot.color;c.lineWidth=7;c.beginPath();c.moveTo(-8,0);c.lineTo(-23,0);c.stroke();c.globalAlpha=1;
      // Keep the same direction cue with reduced motion; only facets turn.
      c.rotate(motion?time*2.2+(shot.age||0)*3:0);
      c.fillStyle='#344b79';c.strokeStyle='#e7f4ff';c.lineWidth=1.5;tdPolygon(c,[[9,0],[0,-6],[-9,0],[0,6]]);c.fill();c.stroke();
      c.fillStyle=shot.color;tdPolygon(c,[[7,0],[0,-4],[-2,0],[0,4]]);c.fill();
      c.fillStyle='#fff8dc';tdPolygon(c,[[3,0],[0,-2],[-3,0],[0,2]]);c.fill();
    }
    c.restore();return true;
  }
  function tdPaintGround(c,m,map){const sky=c.createLinearGradient(0,0,0,600);sky.addColorStop(0,artMix(map.sky[0],map.sky[1],.48));sky.addColorStop(.5,artMix(map.sky[1],map.sky[2],.28));sky.addColorStop(1,artMix(map.sky[2],map.sky[1],.35));c.fillStyle=sky;c.fillRect(0,0,900,600);artGrain(c,900,600);tdBackdrop(c,map,0);tdGroundDetails(c,m);c.fillStyle='#ffffff09';for(let i=0;i<18;i++){const x=(i*137)%900,y=94+(i*71)%420;c.beginPath();c.ellipse(x,y,28+(i%3)*13,7,0,0,7);c.fill();}c.fillStyle=map.ground;for(let i=0;i<22;i++){const x=(i*97)%900,y=90+(i*43)%470;c.beginPath();c.arc(x,y,5+(i%3)*2,0,7);c.fill();}tdPath(c,m.path,62,map.pathColor,map.edge,map.highlight);}
  // One background surface per live context. Resize/map changes replace it;
  // a closed game's context and surface can be collected together.
  const towerGroundCache=new WeakMap();
  function tdGround(c,m,map){
    if(!root.document?.createElement||!c.canvas){tdPaintGround(c,m,map);return;}
    const width=c.canvas.width,height=c.canvas.height;let cached=towerGroundCache.get(c);
    if(!cached||cached.map!==map||cached.width!==width||cached.height!==height){
      cached={canvas:null,map,width,height};
      try{const canvas=root.document.createElement('canvas');canvas.width=width;canvas.height=height;const context=canvas.getContext('2d');if(context){context.setTransform(width/900,0,0,height/600,0,0);tdPaintGround(context,m,map);cached.canvas=canvas;}}catch{}
      towerGroundCache.set(c,cached);
    }
    if(cached.canvas)c.drawImage(cached.canvas,0,0,900,600);else tdPaintGround(c,m,map);
  }
  function renderTower(c,m,time,motion,tr,best=0){motion=motion&&visualMotion();if(!motion)time=0;const map=m.map||TD_MAPS[0];tdGround(c,m,map);tdAmbient(c,map,motion?time:0);tdRouteDetails(c,m.path,motion?time:0);for(const spot of m.spots){const occupied=m.towers.find(t=>t.spot===spot);const towerColor=occupied?(TD_TYPES[occupied.type]?.color||'#d4e7ef'):'#d8f1e4';c.fillStyle=occupied?'#28455a99':'#142c3b55';c.beginPath();c.ellipse(spot.x,spot.y+10,35,13,0,0,7);c.fill();c.fillStyle=occupied?artAlpha(towerColor,0x35):'#b0b796';c.beginPath();if(occupied)c.arc(spot.x,spot.y,34,0,7);else{for(let i=0;i<6;i++){const a=i*Math.PI/3,px=spot.x+Math.cos(a)*27,py=spot.y+Math.sin(a)*19;if(i)c.lineTo(px,py);else c.moveTo(px,py);}c.closePath();}c.fill();c.strokeStyle=occupied?artAlpha(towerColor,0x99):'#ffffffaa';c.lineWidth=2;c.setLineDash(occupied?[]:[5,6]);c.beginPath();if(occupied)c.arc(spot.x,spot.y,30,0,7);else{for(let i=0;i<6;i++){const a=i*Math.PI/3,x=spot.x+Math.cos(a)*25,y=spot.y+Math.sin(a)*17;if(i)c.lineTo(x,y);else c.moveTo(x,y);}c.closePath();}c.stroke();c.setLineDash([]);if(!occupied){c.fillStyle='#ffffffdd';c.font='700 20px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText('+',spot.x,spot.y);c.fillStyle=artAlpha(towerColor,0x77);c.beginPath();c.arc(spot.x,spot.y+19,4+Math.sin(time*3+spot.x)*1.5,0,7);c.fill();}}
         for(const effect of m.effects||[]){const fade=clamp(effect.life/effect.maxLife,0,1);c.save();c.globalAlpha=fade;if(effect.type==='morph'){const radius=22+(1-fade)*82;c.strokeStyle=effect.color;c.lineWidth=5*fade;c.beginPath();c.arc(effect.x,effect.y,radius,0,7);c.stroke();c.strokeStyle='#fff6d8';c.lineWidth=2*fade;c.beginPath();c.arc(effect.x,effect.y,radius*.64,0,7);c.stroke();}else if(effect.type==='burst'){const radius=effect.radius*(1+(1-fade)*.22);c.fillStyle=artAlpha(effect.color,0x20);c.strokeStyle=effect.color;c.lineWidth=3;c.beginPath();c.arc(effect.x,effect.y,radius,0,7);c.fill();c.stroke();c.strokeStyle='#f4ffff';c.lineWidth=1.5;c.beginPath();c.arc(effect.x,effect.y,radius*.72,0,7);c.stroke();}else if(effect.type==='chain'){for(let i=1;i<effect.points.length;i++){const a=effect.points[i-1],b=effect.points[i],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;c.strokeStyle='#fff9ce';c.lineWidth=5;c.beginPath();c.moveTo(a.x,a.y);for(let step=1;step<5;step++){const q=step/5,jitter=Math.sin(time*63+i*7+step*13)*7;c.lineTo(a.x+dx*q+nx*jitter,a.y+dy*q+ny*jitter);}c.lineTo(b.x,b.y);c.stroke();c.strokeStyle=effect.color;c.lineWidth=2.5;c.stroke();}}c.restore();}     for(const shot of m.projectiles){if(tdStarterShot(c,shot,time,motion))continue;const tx=shot.target?.x??shot.x,ty=shot.target?.y??shot.y,dx=tx-shot.x,dy=ty-shot.y,dist=Math.hypot(dx,dy)||1,ux=dx/dist,uy=dy/dist;const tail=(shot.type==='cannon'||shot.fusionTypes?.includes('cannon'))?24:(shot.type==='ballista'||shot.fusionTypes?.includes('ballista'))?38:18;c.save();c.globalAlpha=.2;c.strokeStyle=shot.color;c.lineWidth=12;c.beginPath();c.moveTo(shot.x,shot.y);c.lineTo(shot.x-ux*tail,shot.y-uy*tail);c.stroke();c.globalAlpha=.82;c.strokeStyle=shot.color;c.lineWidth=4;c.beginPath();c.moveTo(shot.x,shot.y);c.lineTo(shot.x-ux*(tail+8),shot.y-uy*(tail+8));c.stroke();c.globalAlpha=1;c.fillStyle='#fff7cf';c.beginPath();c.arc(shot.x,shot.y,(shot.type==='cannon'||shot.fusionTypes?.includes('cannon'))?7:5,0,7);c.fill();c.fillStyle=shot.color;c.beginPath();c.arc(shot.x,shot.y,(shot.type==='cannon'||shot.fusionTypes?.includes('cannon'))?5:3.5,0,7);c.fill();if((shot.type==='frost'||shot.fusionTypes?.includes('frost'))){c.save();c.translate(shot.x,shot.y);c.rotate(time*2+shot.age*4);c.fillStyle=shot.color;c.strokeStyle='#f3ffff';c.lineWidth=1.5;c.beginPath();c.moveTo(0,-8);c.lineTo(7,0);c.lineTo(0,8);c.lineTo(-7,0);c.closePath();c.fill();c.stroke();c.restore();}if((shot.type==='storm'||shot.fusionTypes?.includes('storm'))){c.save();c.translate(shot.x,shot.y);c.fillStyle=shot.color;c.shadowColor=shot.color;c.shadowBlur=13;c.beginPath();c.arc(0,0,5,0,7);c.fill();c.restore();}if((shot.type==='ballista'||shot.fusionTypes?.includes('ballista'))){c.save();c.translate(shot.x,shot.y);c.rotate(Math.atan2(dy,dx));c.fillStyle='#79543c';c.fillRect(-10,-2,20,4);c.fillStyle='#fff0bd';c.beginPath();c.moveTo(11,0);c.lineTo(3,-4);c.lineTo(3,4);c.closePath();c.fill();c.restore();}if((shot.type==='cannon'||shot.fusionTypes?.includes('cannon'))){c.strokeStyle='#ffcf91aa';c.lineWidth=2;c.beginPath();c.arc(shot.x,shot.y,10+Math.sin((shot.age||0)*18)*2,0,7);c.stroke();}c.restore();}
    for(const shot of m.projectiles){const parts=shot.fusionTypes||[],alchemist=shot.type==='alchemist'||parts.includes('alchemist'),sunlance=shot.type==='sunlance'||parts.includes('sunlance');if(alchemist){c.save();c.translate(shot.x,shot.y);c.rotate(Math.sin(time*8+(shot.age||0)*5)*.12);c.fillStyle='#ecffd5';c.beginPath();c.roundRect(-3,-5,6,13,2);c.fill();c.fillStyle='#a6ff79';c.beginPath();c.ellipse(0,2,2.5,3.2,0,0,7);c.fill();c.fillStyle='#fff1c5';c.fillRect(-2,-7,4,3);c.restore();}if(sunlance){c.save();c.translate(shot.x,shot.y);c.fillStyle='#fffbd5';c.shadowColor='#fff0a2';c.shadowBlur=12;c.beginPath();c.arc(0,0,4+Math.sin(time*15)*.8,0,7);c.fill();c.strokeStyle='#fff7c6';c.lineWidth=1.5;c.beginPath();c.moveTo(-8,0);c.lineTo(8,0);c.moveTo(0,-8);c.lineTo(0,8);c.stroke();c.restore();}}
    for(const effect of m.effects||[])if(effect.type==='pierce'){const fade=clamp(effect.life/effect.maxLife,0,1);c.save();c.globalAlpha=fade;c.shadowColor=effect.color;c.shadowBlur=18;c.strokeStyle='#fff8cb';c.lineWidth=8;c.beginPath();c.moveTo(effect.x1,effect.y1);c.lineTo(effect.x2,effect.y2);c.stroke();c.shadowBlur=0;c.strokeStyle=effect.color;c.lineWidth=3;c.stroke();c.restore();}
    for(const tower of m.towers)tdTower(c,tower,time,m.selectedTower===tower||m.morphSelection?.includes(tower));
    for(const enemy of m.enemies)tdEnemy(c,enemy,motion?time:0);
    for(const p of m.particles){const life=Math.max(0,p.life/(p.maxLife||.45));c.save();c.globalAlpha=Math.max(0,Math.min(1,life));c.translate(p.x,p.y);c.rotate(p.spin||0);c.fillStyle=p.color;const size=p.size||3;if((p.shape||0)===1){c.beginPath();c.moveTo(0,-size*2);c.lineTo(size*1.3,0);c.lineTo(0,size*2);c.lineTo(-size*1.3,0);c.closePath();c.fill();}else if((p.shape||0)===2){c.strokeStyle=p.color;c.lineWidth=2;c.beginPath();c.arc(0,0,size*(1.5+(1-life)),0,7);c.stroke();}else{c.beginPath();c.arc(0,0,size*(.55+life),0,7);c.fill();}c.restore();}c.globalAlpha=1;
    box(c,14,14,872,62,16,'#132a3be8');label(c,`${tr('wave')} ${m.endless?'∞':Math.min(m.wave,m.maxWaves)}/${m.endless?'∞':m.maxWaves}`,105,45,21,'#f4f8e8');label(c,`${tr('gold')} ${m.gold}`,300,45,21,'#ffe19b');label(c,`${tr('lives')} ${m.lives}`,492,45,21,m.lives<6?'#ffaaa0':'#c5f1c1');label(c,`${tr('score')} ${m.score}`,692,45,21,'#d6e7ff');if(!m.externalInfo)tdTowerInfo(c,m,tr);label(c,m.message||tr('towerHelp'),450,580,15,'#edf6df',620);
  }
  function tdMenuCastle(c,time){
    c.save();c.translate(738,18);c.fillStyle='#203a43';c.beginPath();c.ellipse(0,116,92,15,0,0,7);c.fill();
    const stone=c.createLinearGradient(-75,0,75,100);stone.addColorStop(0,'#f2d4a1');stone.addColorStop(.5,'#b98b63');stone.addColorStop(1,'#715446');
    c.fillStyle=stone;c.beginPath();c.roundRect(-67,31,134,83,13);c.fill();c.strokeStyle='#fff0c477';c.lineWidth=2;c.stroke();
    c.fillStyle='#dcb88a';for(const x of [-76,76]){c.beginPath();c.roundRect(x-17,13,34,102,9);c.fill();c.fillStyle='#f4daaa';c.beginPath();c.moveTo(x-21,20);c.lineTo(x,0);c.lineTo(x+21,20);c.closePath();c.fill();c.fillStyle='#dcb88a';}
    c.fillStyle='#233945';c.beginPath();c.roundRect(-27,52,54,65,26);c.fill();c.fillStyle='#192d36';c.beginPath();c.roundRect(-21,62,42,55,21);c.fill();
    c.fillStyle='#815d42';c.beginPath();c.roundRect(-16,82,32,35,6);c.fill();c.strokeStyle='#e3bd80';c.lineWidth=2;c.stroke();c.beginPath();c.moveTo(0,83);c.lineTo(0,117);c.stroke();
    for(const x of [-47,47]){const glow=c.createRadialGradient(x,59,1,x,59,21);glow.addColorStop(0,'#ffe69b88');glow.addColorStop(1,'#ffca5100');c.fillStyle=glow;c.beginPath();c.arc(x,59,21,0,7);c.fill();c.fillStyle='#ffe7a1';c.beginPath();c.roundRect(x-3,53,6,13,3);c.fill();}
    c.strokeStyle='#73b59a';c.lineWidth=3;c.beginPath();c.moveTo(-48,31);c.quadraticCurveTo(-35,21,-22,30);c.moveTo(31,32);c.quadraticCurveTo(45,21,58,29);c.stroke();
    for(const side of [-1,1]){c.save();c.translate(side*45,31);c.rotate(Math.sin(time*2+side)*.06);c.fillStyle=side<0?'#68a989':'#d17b62';tdPolygon(c,[[0,0],[0,-28],[30,-22],[26,-5]]);c.fill();star(c,12,-13,5,'#f8e4a0');c.restore();}
    c.restore();
  }
  function towerPreview(c,w,h,time=0){
    const motion=visualMotion()&&time!==0;time=motion?time:0;
    c.save();c.scale(w/900,h/230);
    const sky=c.createLinearGradient(0,0,0,230);sky.addColorStop(0,'#8eb6ba');sky.addColorStop(.55,'#b3cbb4');sky.addColorStop(1,'#c6ceb0');c.fillStyle=sky;c.fillRect(0,0,900,230);
    const sun=c.createRadialGradient(160,43,4,160,43,74);sun.addColorStop(0,'#fff5c7aa');sun.addColorStop(1,'#fff2bc00');c.fillStyle=sun;c.beginPath();c.arc(160,43,74,0,7);c.fill();c.fillStyle='#fff2c4';c.beginPath();c.arc(160,43,20,0,7);c.fill();
    c.fillStyle='#fff7df55';for(let i=0;i<4;i++){const x=(i*251+time*7)%1020-50,y=25+(i%2)*22;c.beginPath();c.ellipse(x,y,29,7,0,0,7);c.ellipse(x+20,y+2,20,5,0,0,7);c.fill();}
    c.fillStyle='#709d88';tdPolygon(c,[[-30,145],[95,76],[210,144],[340,68],[485,145],[620,80],[755,143],[880,68],[940,148],[940,230],[-30,230]]);c.fill();
    c.fillStyle='#59836f';tdPolygon(c,[[-20,171],[115,115],[250,173],[405,108],[560,169],[705,111],[845,170],[940,119],[940,230],[-20,230]]);c.fill();
    c.fillStyle='#8caf78';c.fillRect(0,147,900,83);
    for(let i=0;i<12;i++){const x=i*91-20,y=121+(i%3)*13,scale=.58+(i%4)*.09,sway=Math.sin(time*1.2+i)*2;c.save();c.translate(x+sway,y);c.scale(scale,scale);c.fillStyle='#315c50';c.fillRect(-3,7,6,25);c.fillStyle=i%2?'#467a65':'#3e715e';tdPolygon(c,[[-23,15],[0,-27],[23,15],[13,11],[0,-6],[-13,11]]);c.fill();c.fillStyle='#9bc38866';tdPolygon(c,[[-14,12],[0,-19],[3,12]]);c.fill();c.restore();}
    tdMenuCastle(c,time);
    // A winding, shaded road anchors the miniature scene and echoes the playable maps.
    c.lineCap='round';c.lineJoin='round';const road=()=>{c.beginPath();c.moveTo(-24,214);c.bezierCurveTo(98,202,127,186,200,187);c.bezierCurveTo(265,188,266,145,347,143);c.bezierCurveTo(418,141,437,168,502,168);c.bezierCurveTo(600,168,601,122,674,123);c.bezierCurveTo(761,123,800,178,930,168);};
    c.strokeStyle='#344e49';c.lineWidth=55;road();c.stroke();c.strokeStyle='#a97c5b';c.lineWidth=45;road();c.stroke();c.strokeStyle='#e6c697';c.lineWidth=31;road();c.stroke();c.strokeStyle='#f9e6bd70';c.lineWidth=3;c.setLineDash([17,21]);c.lineDashOffset=-time*22;road();c.stroke();c.setLineDash([]);
    c.fillStyle='#9cc88a';for(let i=0;i<38;i++){const x=(i*67+13)%900,y=146+(i*43)%78;c.beginPath();c.arc(x,y,1.2+(i%3)*.6,0,7);c.fill();}
    for(const [x,y,type,level] of [[112,176,'archer',2],[260,155,'frost',2],[404,137,'cannon',2],[548,162,'storm',2],[692,141,'ballista',3],[814,169,'fusion',4]]){c.save();c.translate(x,y);c.scale(1.05,.7);tdTower(c,{x:0,y:0,type,level,shots:0,flash:type==='fusion'?.05:0},time,false,motion);c.restore();}
    // Reuse the game's walking enemy on its actual winding lane so the card
    // immediately communicates that towers defend a route from monster waves.
    const curves=[[-24,214,98,202,127,186,200,187],[200,187,265,188,266,145,347,143],[347,143,418,141,437,168,502,168],[502,168,600,168,601,122,674,123],[674,123,761,123,800,178,930,168]],progress=(time*.075+.4)%1,scaled=progress*curves.length,curve=curves[Math.min(curves.length-1,Math.floor(scaled))],u=scaled-Math.floor(scaled),v=1-u,enemyX=v*v*v*curve[0]+3*v*v*u*curve[2]+3*v*u*u*curve[4]+u*u*u*curve[6],enemyY=v*v*v*curve[1]+3*v*v*u*curve[3]+3*v*u*u*curve[5]+u*u*u*curve[7];
    tdEnemy(c,{type:'brute',distance:progress*900,x:enemyX,y:enemyY,hit:0},time,motion);
    c.fillStyle='#251e2f99';c.beginPath();c.roundRect(enemyX-28,enemyY-64,56,7,3);c.fill();c.fillStyle='#f27766';c.beginPath();c.roundRect(enemyX-27,enemyY-63,43,5,2);c.fill();
    if(Math.sin(time*7)>0){c.save();c.globalAlpha=.72;c.strokeStyle='#ffe0a0';c.lineWidth=2;c.beginPath();c.moveTo(enemyX-32,enemyY-38);c.lineTo(enemyX-12,enemyY-22);c.stroke();star(c,enemyX-32,enemyY-38,4,'#fff3bf');c.restore();}
    // Tiny drifting glints animate the menu preview without making the whole scene busy.
    for(let i=0;motion&&i<9;i++){const x=(i*113+time*12)%900,y=52+(i*37)%130;c.globalAlpha=.25+.25*(.5+.5*Math.sin(time*2+i));star(c,x,y,2+(i%2),i%3?'#fff2bc':'#b7f3dc');}c.globalAlpha=1;
    c.restore();
  }
  const COPY=((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{
    de:{hub:'Zum Hub',play:'Spiel starten',pause:'Pause',resume:'Weiterspielen',again:'Neue Runde',sound:'Ton',music:'Musik',on:'an',off:'aus',over:'Runde beendet',won:'Prisma komplett!',exit:'Runde verlassen?',exitNote:'Die laufende Runde wird nicht als abgeschlossene Runde gezählt.',back:'Zurück zum Spiel',score:'Punkte',best:'Rekord',height:'Höhe',stars:'Sterne',moves:'Züge',undo:'Zurücknehmen',boost:'Sprungboost',ready:'bereit',world:'Weltstil',prev:'Zurück',next:'Weiter',map:'Karte',mapHelp:'Wähle eine Welt mit eigener Wegführung und Farbwelt.',locked:'Gesperrt',unlocked:'Freigeschaltet',worldHelp:'Spiele weiter, um neue Welten und Spielfeldstile freizuschalten.',unlockHeight:'Erreiche',unlockStars:'Sammle',unlockBounces:'Lande',unlockMerges:'Verschmelze',unlockTile:'Erreiche den Stein',unlockGames:'Beende',unlockWaves:'Erreiche Welle',mergePairs:'Paare',bounceLabel:'Sprünge',prism:'Gleiche Zahlen verschmelzen. Erreiche 2048!',cloud:'Hüpfe mit dem kleinen Fuchs immer weiter nach oben.',tower:'Baue Geschütze, verbessere sie und halte zwölf Monsterwellen auf.',towerHelp:'Leere Bauplätze anklicken, Geschütztyp wählen und vorhandene Türme für Upgrades anklicken. Leertaste startet die nächste Welle.',wave:'Welle',gold:'Gold',lives:'Leben',price:'Preis',range:'Reichweite',damage:'Schaden',max:'MAX',build:'Bauen',morph:'MORPH · SUPER-TURM',fusion:'Morphturm',kills:'Besiegt',built:'Gebaut',upgrades:'Upgrades',morphs:'Morphs',fusionResult:'Der Fusionsturm vereint die drei MAX-Türme.',archer:'Bogenschütze',cannon:'Kanone',mage:'Magier',towerHelpMenu:'Drei Türme, klare Wege und immer härtere Wellen. MAX + MAX + MAX erschafft einen Fusionsturm.',prismHelp:'Wischen, WASD, Pfeiltasten oder Steuerkreuz. Drei Züge pro Runde zurücknehmen: Z, X am Controller oder die Taste oben.',cloudHelp:'Der Fuchs springt automatisch. Links / rechts, A / D, linker Stick oder über das Feld ziehen. Sprungboost: Leertaste oder A.',menuHint:'Controller: Steuerkreuz wählen · A bestätigen · B zurück · Start pausieren',prismTag:'06 / PRISMENWERKSTATT',cloudTag:'07 / ÜBER DEN WOLKEN',towerTag:'08 / BURGWACHE'},
    en:{hub:'Game hub',play:'Start game',pause:'Pause',resume:'Continue',again:'New round',sound:'Sound',music:'Music',on:'on',off:'off',over:'Round over',won:'Prism complete!',exit:'Leave this round?',exitNote:'This unfinished round will not count as completed.',back:'Back to the game',score:'Score',best:'Best',height:'Height',stars:'Stars',moves:'Moves',undo:'Undo',boost:'Jump boost',ready:'ready',world:'World style',prev:'Previous',next:'Next',map:'Map',mapHelp:'Choose a world with its own route and color theme.',locked:'Locked',unlocked:'Unlocked',worldHelp:'Keep playing to unlock more worlds and board styles.',unlockHeight:'Reach',unlockStars:'Collect',unlockBounces:'Land',unlockMerges:'Merge',unlockTile:'Reach tile',unlockGames:'Complete',unlockWaves:'Reach wave',mergePairs:'pairs',bounceLabel:'bounces',prism:'Merge equal numbers. Reach 2048!',cloud:'Help the little fox hop higher and higher.',tower:'Build towers, upgrade them and survive twelve monster waves.',towerHelp:'Tap an empty build pad to place the selected tower. Tap a tower to upgrade it. Space starts the next wave.',wave:'Wave',gold:'Gold',lives:'Lives',price:'Price',range:'Range',damage:'Damage',max:'MAX',build:'Build',morph:'MORPH · FUSION TOWER',fusion:'Morph Tower',kills:'Defeated',built:'Built',upgrades:'Upgrades',morphs:'Morphs',fusionResult:'The Fusion Tower combines all three MAX towers.',archer:'Archer',cannon:'Cannon',mage:'Magier',towerHelpMenu:'Three tower roles, readable lanes and waves that keep escalating. MAX + MAX + MAX creates a Fusion Tower.',prismHelp:'Swipe, WASD, arrow keys or D-pad. Undo up to three moves per round: Z, controller X or the button above.',cloudHelp:'The fox jumps automatically. Left / right, A / D, left stick or drag on the field. Jump boost: Space or A.',menuHint:'Controller: D-pad to choose · A select · B back · Start pause',prismTag:'06 / PRISM WORKSHOP',cloudTag:'07 / ABOVE THE CLOUDS',towerTag:'08 / CASTLE WATCH'},
    fr:{hub:'Hub des jeux',play:'Jouer',pause:'Pause',resume:'Continuer',again:'Nouvelle partie',sound:'Son',music:'Musique',on:'activé',off:'coupé',over:'Partie terminée',won:'Prisme complet !',exit:'Quitter la partie ?',exitNote:'Cette partie inachevée ne sera pas comptée comme terminée.',back:'Retour au jeu',score:'Score',best:'Record',height:'Hauteur',stars:'Étoiles',moves:'Coups',undo:'Annuler',boost:'Super saut',ready:'prêt',world:'Style du monde',prev:'Précédent',next:'Suivant',map:'Carte',mapHelp:'Choisissez un monde avec son propre chemin et ses couleurs.',locked:'Verrouillé',unlocked:'Débloqué',worldHelp:'Jouez pour débloquer de nouveaux mondes et styles de plateau.',unlockHeight:'Atteignez',unlockStars:'Ramassez',unlockBounces:'Atterrissez',unlockMerges:'Fusionnez',unlockTile:'Atteignez la tuile',unlockGames:'Terminez',unlockWaves:'Atteignez la vague',mergePairs:'paires',bounceLabel:'atterrissages',prism:'Fusionnez les nombres égaux. Atteignez 2048 !',cloud:'Aidez le petit renard à grimper toujours plus haut.',tower:'Construisez des tours, améliorez-les et survivez à douze vagues de monstres.',towerHelp:'Touchez un emplacement vide pour construire. Touchez une tour pour l’améliorer. Espace lance la vague suivante.',wave:'Vague',gold:'Or',lives:'Vies',price:'Prix',range:'Portée',damage:'Dégâts',max:'MAX',build:'Construire',morph:'MORPH · TOUR FUSION',fusion:'Tour morph',kills:'Vaincus',built:'Construites',upgrades:'Améliorations',morphs:'Morphs',fusionResult:'La tour fusion réunit les trois tours MAX.',archer:'Archer',cannon:'Canon',mage:'Magier',towerHelpMenu:'Trois rôles, des chemins lisibles et une difficulté croissante. MAX + MAX + MAX crée une tour fusion.',prismHelp:'Glisser, WASD, flèches ou croix directionnelle. Trois annulations par partie : Z, X sur la manette ou le bouton du haut.',cloudHelp:'Le renard saute tout seul. Gauche / droite, A / D, stick gauche ou glisser. Super saut : Espace ou A.',menuHint:'Manette : croix choisir · A valider · B retour · Start pause',prismTag:'06 / ATELIER DES PRISMES',cloudTag:'07 / AU-DESSUS DES NUAGES',towerTag:'08 / GARDE DU CHÂTEAU'},
    es:{hub:'Centro de juegos',play:'Jugar',pause:'Pausa',resume:'Continuar',again:'Nueva partida',sound:'Sonido',music:'Música',on:'activado',off:'desactivado',over:'Partida terminada',won:'¡Prisma completo!',exit:'¿Salir de la partida?',exitNote:'Esta partida sin terminar no contará como completada.',back:'Volver al juego',score:'Puntos',best:'Récord',height:'Altura',stars:'Estrellas',moves:'Movimientos',undo:'Deshacer',boost:'Supersalto',ready:'listo',world:'Estilo del mundo',prev:'Anterior',next:'Siguiente',map:'Mapa',mapHelp:'Elige un mundo con su propio recorrido y colores.',locked:'Bloqueado',unlocked:'Desbloqueado',worldHelp:'Sigue jugando para desbloquear más mundos y estilos de tablero.',unlockHeight:'Alcanza',unlockStars:'Reúne',unlockBounces:'Aterriza',unlockMerges:'Fusiona',unlockTile:'Alcanza la ficha',unlockGames:'Completa',unlockWaves:'Alcanza la oleada',mergePairs:'pares',bounceLabel:'aterrizajes',prism:'Combina números iguales. ¡Alcanza 2048!',cloud:'Ayuda al pequeño zorro a saltar cada vez más alto.',tower:'Construye torres, mejóralas y resiste doce oleadas de monstruos.',towerHelp:'Toca una base vacía para construir. Toca una torre para mejorarla. Espacio inicia la siguiente oleada.',wave:'Oleada',gold:'Oro',lives:'Vidas',price:'Precio',range:'Alcance',damage:'Daño',max:'MAX',build:'Construir',morph:'MORPH · TORRE FUSIÓN',fusion:'Torre morph',kills:'Derrotados',built:'Construidas',upgrades:'Mejoras',morphs:'Morphs',fusionResult:'La torre fusión reúne las tres torres al MAX.',archer:'Arquero',cannon:'Cañón',mage:'Mago',towerHelpMenu:'Tres roles, caminos claros y oleadas cada vez más difíciles. MAX + MAX + MAX crea una torre fusión.',prismHelp:'Desliza, WASD, flechas o cruceta. Deshaz tres movimientos por partida: Z, X del mando o el botón de arriba.',cloudHelp:'El zorro salta automáticamente. Izquierda / derecha, A / D, stick izquierdo o arrastrar. Supersalto: Espacio o A.',menuHint:'Mando: cruceta elegir · A confirmar · B volver · Start pausa',prismTag:'06 / TALLER DE PRISMAS',cloudTag:'07 / SOBRE LAS NUBES',towerTag:'08 / GUARDIA DEL CASTILLO'}
  });
  Object.assign(COPY.de,{morph:'Morph',fusionResult:'Verschmolzen: {name}',towerHelpMenu:'Wähle bis zu fünf Geschütztypen. Baue, verbessere und verkaufe Türme. Drei verschiedene MAX-Türme verschmelzen zu einem einzigartigen Morph.'});
  Object.assign(COPY.en,{morph:'Morph',fusionResult:'Forged: {name}',towerHelpMenu:'Choose up to five tower types. Build, upgrade and sell them. Three different MAX towers combine into a unique morph.'});
  Object.assign(COPY.fr,{morph:'Morph',fusionResult:'Fusion créée : {name}',towerHelpMenu:'Choisissez jusqu’à cinq types de tours. Construisez, améliorez et vendez-les. Trois tours MAX différentes créent un morph unique.'});
  Object.assign(COPY.es,{morph:'Morph',fusionResult:'¡Fusión creada: {name}!',towerHelpMenu:'Elige hasta cinco tipos de torre. Construye, mejora y vende. Tres torres MAX diferentes crean un morph único.'});
  function box(c,x,y,w,h,r,fill){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();}
  function label(c,s,x,y,size,color='#eafbff',width=580){c.fillStyle=color;c.font=`700 ${size}px system-ui,Arial`;c.textAlign='center';c.textBaseline='middle';c.fillText(String(s),x,y,width);}
  function star(c,x,y,r,color){c.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,k=i%2?.43:1;c.lineTo(x+Math.cos(a)*r*k,y+Math.sin(a)*r*k);}c.closePath();c.fillStyle=color;c.fill();}
  const tileColors=['#b9f0ed','#83dfeb','#8bc9ff','#b7a1ff','#df9df2','#ff9fca','#ffad87','#ffdb79','#c9ec8d','#77efd1','#ffe89c'];
  const tileEdges=['#397c88','#267d8e','#326fae','#6459a6','#89529e','#a34e79','#a85e42','#a47a31','#66893b','#287e70','#a18a39'];
  // Render-only caches are bounded and never attach data to a game model.
  const visualArtCache=new WeakMap();
  const visualMotionPreference=root.matchMedia?.('(prefers-reduced-motion: reduce)');
  function visualMotion(){return !visualMotionPreference?.matches;}
  function cachedArt(c,key,x,y,w,h,paint){
    if(!root.document?.createElement||!c.canvas){c.save();c.translate(x,y);paint(c);c.restore();return;}
    const transform=c.getTransform(),density=Math.min(2,Math.max(1,Math.round(Math.max(Math.hypot(transform.a,transform.b),Math.hypot(transform.c,transform.d))*2)/2)),id=key+':'+density;
    let cache=visualArtCache.get(c);if(!cache){cache=new Map();visualArtCache.set(c,cache);}let art=cache.get(id);
    if(!art){const canvas=root.document.createElement('canvas');canvas.width=Math.ceil(w*density);canvas.height=Math.ceil(h*density);const context=canvas.getContext('2d');if(!context){c.save();c.translate(x,y);paint(c);c.restore();return;}context.scale(density,density);paint(context);art=canvas;if(cache.size>=40)cache.delete(cache.keys().next().value);cache.set(id,art);}
    c.drawImage(art,0,0,art.width,art.height,x,y,art.width/density,art.height/density);
  }
  function glassPanel(c,x,y,w,h,r,top,bottom){
    const face=c.createLinearGradient(x,y,x,y+h);face.addColorStop(0,top);face.addColorStop(1,bottom);box(c,x,y+3,w,h,r,'#08132145');box(c,x,y,w,h,r,face);c.strokeStyle='#dff5ff30';c.lineWidth=1;c.beginPath();c.roundRect(x+.5,y+.5,w-1,h-1,r);c.stroke();c.strokeStyle='#ffffff35';c.beginPath();c.moveTo(x+r,y+2);c.lineTo(x+w-r,y+2);c.stroke();
  }
  function paintPrismTile(c,v,size,color,edge){
    const r=Math.max(10,size*.13),inset=Math.max(5,size*.065);
    box(c,0,size*.07,size,size,r+2,'#030b2040');box(c,1,size*.035,size-2,size,r,edge);
    const face=c.createLinearGradient(0,0,size*.82,size);face.addColorStop(0,'#ffffff');face.addColorStop(.18,color);face.addColorStop(.65,color);face.addColorStop(1,edge);box(c,0,0,size,size,r,face);
    c.save();c.beginPath();c.roundRect(0,0,size,size,r);c.clip();
    const sheen=c.createLinearGradient(0,0,0,size*.58);sheen.addColorStop(0,'#ffffff80');sheen.addColorStop(1,'#ffffff00');c.fillStyle=sheen;c.beginPath();c.moveTo(0,0);c.lineTo(size,0);c.lineTo(size,size*.18);c.quadraticCurveTo(size*.45,size*.40,0,size*.32);c.closePath();c.fill();
    c.fillStyle='#ffffff30';tdPolygon(c,[[0,0],[size*.20,0],[size*.53,size*.36],[size*.18,size]]);c.fill();c.fillStyle='#12233b14';tdPolygon(c,[[size,0],[size*.81,size*.42],[size,size]]);c.fill();c.fillStyle='#ffffff28';tdPolygon(c,[[0,size],[size*.48,size*.75],[size,size],[size*.5,size*.94]]);c.fill();c.restore();
    c.strokeStyle='#ffffffb0';c.lineWidth=Math.max(1,size*.014);c.beginPath();c.roundRect(inset*.55,inset*.55,size-inset*1.1,size-inset*1.1,Math.max(7,r*.67));c.stroke();
    c.strokeStyle='#ffffffb8';c.lineWidth=Math.max(1,size*.02);c.lineCap='round';c.beginPath();c.moveTo(inset*1.5,inset);c.lineTo(size*.38,inset);c.stroke();
    if(v>=8){c.save();c.beginPath();c.roundRect(0,0,size,size,r);c.clip();const core=c.createRadialGradient(size*.5,size*.56,size*.08,size*.5,size*.56,size*.62);core.addColorStop(0,'#ffffff'+(v>=256?'3a':v>=64?'2a':'1a'));core.addColorStop(1,'#ffffff00');c.fillStyle=core;c.fillRect(0,0,size,size);c.restore();}
    const font=Math.min(size*.35,v>=1024?size*.25:size*.35);c.textAlign='center';c.textBaseline='middle';c.font=`900 ${font}px system-ui,Arial`;c.lineJoin='round';c.lineWidth=Math.max(2,size*.035);c.strokeStyle='#ffffffd9';c.strokeText(String(v),size/2,size*.54,size-inset*2);c.fillStyle='#15263d';c.fillText(String(v),size/2,size*.54,size-inset*2);
    if(v>=128){c.fillStyle='#ffffff9c';c.beginPath();c.arc(size-inset*1.7,inset*1.7,Math.max(1.5,size*.017),0,7);c.fill();}
  }
  function tile(c,v,x,y,size,pop=0,colors=tileColors,edges=tileEdges){
    const i=Math.min(10,Math.max(0,Math.log2(v)-1)),color=colors[i],edge=edges[i],p=pop*2.5;if(pop>0){const g=pop*9,h=size*1.09;c.save();c.globalAlpha=Math.min(1,pop)*.55;c.strokeStyle=color;c.lineWidth=5;c.beginPath();c.roundRect(x-g,y-g,size+g*2,h+g*2,Math.max(10,size*.13)+g);c.stroke();c.globalAlpha=Math.min(1,pop)*.8;c.strokeStyle='#ffffff';c.lineWidth=1.5;c.stroke();c.restore();}c.save();c.translate(x+size/2,y+size/2);c.scale(1+p*2/size,1+p*2/size);
    cachedArt(c,`prism:${v}:${size}:${color}:${edge}`,-size/2-2,-size/2-2,size+4,size*1.09+4,ctx=>{ctx.translate(2,2);paintPrismTile(ctx,v,size,color,edge);});c.restore();
  }
  const cloudSelectionCache=new WeakMap(),cloudSkinCache=new Map();
  let cloudSkinSource;
  function cloudSelected(c){
    let cached=cloudSelectionCache.get(c);const source=root.HubCollection;
    if(!cached){cached={source:null,left:0,id:'classic'};cloudSelectionCache.set(c,cached);}
    if(cached.source!==source||cached.left--<=0){cached.source=source;cached.left=29;cached.id='classic';try{cached.id=source?.selected?.('cloud')||'classic';}catch{}}
    return cached.id;
  }
  function cloudSkin(skinId){
    const source=root.HubUnlocks;if(cloudSkinSource!==source){cloudSkinSource=source;cloudSkinCache.clear();}
    if(!cloudSkinCache.has(skinId)){let skin=null;try{skin=source?.skin?.('cloud',skinId)||source?.skin?.('cloud','classic')||null;}catch{}cloudSkinCache.set(skinId,skin);}
    return cloudSkinCache.get(skinId);
  }
  function fox(c,x,y,t=0,look=1,vertical=0,skinId='classic'){
    const skin=cloudSkin(skinId);
    c.save();c.translate(x,y);c.scale(1+Math.min(.07,Math.abs(vertical)/14000),1-Math.min(.06,Math.abs(vertical)/16000));if(look<0)c.scale(-1,1);
    // The paw curves end at local y=18; move the whole drawing to CLOUD_FOOT.
    c.translate(0,4);
    const fur=skin?.color||'#ffc48d',edge=skin?.edge||'#e99470',scarf=skin?.scarf||'#75dfcc',tail=skin?.tail||'#d77664',cream='#fff2dd',ink='#293849';
    c.lineJoin='round';c.lineCap='round';
    const coat=c.createLinearGradient(0,-26,6,17);coat.addColorStop(0,artColor(fur));coat.addColorStop(1,artColor(edge));
    c.save();c.translate(-8,-3);c.rotate(-.18+Math.sin(t*4)*.09);c.scale(.84,.9);
    c.beginPath();c.moveTo(-6,4);c.bezierCurveTo(-19,9,-34,6,-37,-9);c.bezierCurveTo(-42,-2,-42,9,-34,14);c.bezierCurveTo(-25,21,-10,19,-3,11);c.closePath();c.fillStyle=tail;c.fill();c.strokeStyle=edge;c.lineWidth=1.15;c.stroke();c.strokeStyle='#29384922';c.lineWidth=.65;c.stroke();
    c.beginPath();c.moveTo(-37,-9);c.bezierCurveTo(-40,-2,-41,3,-39,7);c.quadraticCurveTo(-35,9,-33,5);c.lineTo(-30,10);c.lineTo(-29,4);c.lineTo(-26,6);c.bezierCurveTo(-32,2,-35,-3,-37,-9);c.closePath();c.fillStyle=cream;c.fill();
    c.beginPath();c.moveTo(-33,11);c.bezierCurveTo(-25,16,-14,13,-8,10);c.bezierCurveTo(-16,17,-27,19,-33,11);c.closePath();c.fillStyle='#ffffff25';c.fill();
    c.restore();
    c.beginPath();c.moveTo(-10,-5);c.bezierCurveTo(-17,0,-16,9,-13,14);c.quadraticCurveTo(-8,18,0,16);c.quadraticCurveTo(9,18,13,13);c.bezierCurveTo(17,5,13,-3,9,-6);c.closePath();c.fillStyle=coat;c.fill();c.strokeStyle=edge;c.lineWidth=1.15;c.stroke();c.strokeStyle='#29384922';c.lineWidth=.65;c.stroke();
    c.beginPath();c.moveTo(0,-3);c.bezierCurveTo(-9,1,-10,10,-6,14);c.quadraticCurveTo(0,17,6,14);c.bezierCurveTo(10,8,8,1,0,-3);c.closePath();c.fillStyle=cream;c.fill();
    c.beginPath();c.moveTo(-14,-14);c.bezierCurveTo(-17,-19,-17,-26,-16,-31);c.quadraticCurveTo(-9,-28,-5,-20);c.closePath();c.moveTo(5,-20);c.quadraticCurveTo(10,-28,16,-31);c.bezierCurveTo(18,-25,17,-19,14,-14);c.closePath();c.fillStyle=coat;c.fill();c.strokeStyle=edge;c.lineWidth=1.15;c.stroke();c.strokeStyle='#29384922';c.lineWidth=.65;c.stroke();
    c.beginPath();c.moveTo(-13,-20);c.quadraticCurveTo(-14,-24,-14,-27);c.quadraticCurveTo(-10,-25,-8,-21);c.closePath();c.moveTo(8,-21);c.quadraticCurveTo(11,-25,14,-27);c.quadraticCurveTo(15,-23,13,-20);c.closePath();c.fillStyle=tail;c.fill();
    c.beginPath();c.moveTo(0,-23);c.bezierCurveTo(-9,-24,-15,-19,-15,-12);c.quadraticCurveTo(-15,-8,-17,-6);c.bezierCurveTo(-13,2,-6,4,0,3);c.bezierCurveTo(7,4,14,0,17,-6);c.quadraticCurveTo(14,-8,15,-12);c.bezierCurveTo(15,-19,9,-24,0,-23);c.closePath();c.fillStyle=coat;c.fill();c.strokeStyle=edge;c.lineWidth=1.15;c.stroke();c.strokeStyle='#29384922';c.lineWidth=.65;c.stroke();
    c.beginPath();c.moveTo(-12,-16);c.bezierCurveTo(-9,-22,-3,-23,2,-21);c.quadraticCurveTo(-5,-21,-9,-16);c.closePath();c.fillStyle='#ffffff24';c.fill();
    c.beginPath();c.moveTo(-15,-8);c.quadraticCurveTo(-11,-9,-7,-5);c.quadraticCurveTo(-3,-2,0,-4);c.quadraticCurveTo(4,-2,7,-5);c.quadraticCurveTo(12,-9,15,-8);c.bezierCurveTo(13,-1,6,3,0,2);c.bezierCurveTo(-6,3,-13,-1,-15,-8);c.closePath();c.fillStyle=cream;c.fill();
    c.beginPath();c.moveTo(-13,-7);c.quadraticCurveTo(-10,-8,-8,-6);c.quadraticCurveTo(-9,-3,-12,-4);c.closePath();c.moveTo(8,-6);c.quadraticCurveTo(11,-8,13,-7);c.quadraticCurveTo(13,-4,10,-4);c.closePath();c.fillStyle='#df9a923a';c.fill();
    c.fillStyle=ink;c.beginPath();c.ellipse(-6.7,-11.5,2.65,3.45,-.06,0,Math.PI*2);c.ellipse(6.7,-11.5,2.65,3.45,.06,0,Math.PI*2);c.fill();
    c.fillStyle='#fffdf6';c.beginPath();c.arc(-7.4,-12.7,1.05,0,Math.PI*2);c.arc(6,-12.7,1.05,0,Math.PI*2);c.fill();
    c.fillStyle='#aec5d0';c.beginPath();c.arc(-5.9,-10.1,.45,0,Math.PI*2);c.arc(7.5,-10.1,.45,0,Math.PI*2);c.fill();
    c.beginPath();c.moveTo(-3,-5);c.quadraticCurveTo(0,-7,3,-5);c.quadraticCurveTo(3,-3,0,-2);c.quadraticCurveTo(-3,-3,-3,-5);c.closePath();c.fillStyle=ink;c.fill();
    c.beginPath();c.moveTo(0,-2);c.lineTo(0,0);c.quadraticCurveTo(-3,2,-5,0);c.moveTo(0,0);c.quadraticCurveTo(3,2,5,0);c.strokeStyle=ink;c.lineWidth=.75;c.stroke();
    c.beginPath();c.moveTo(-12,4);c.quadraticCurveTo(-15,9,-15,14);c.quadraticCurveTo(-11,16,-8,13);c.lineTo(-7,5);c.closePath();c.fillStyle=scarf;c.fill();c.strokeStyle=edge;c.lineWidth=1.15;c.stroke();c.strokeStyle='#29384922';c.lineWidth=.65;c.stroke();
    c.beginPath();c.moveTo(-12,6);c.lineTo(-11,12);c.lineTo(-13,13);c.quadraticCurveTo(-13,9,-12,6);c.closePath();c.fillStyle='#ffffff24';c.fill();
    c.beginPath();c.moveTo(-13,2);c.quadraticCurveTo(0,6,13,2);c.lineTo(14,6);c.quadraticCurveTo(0,11,-14,6);c.closePath();c.fillStyle=scarf;c.fill();c.strokeStyle=edge;c.lineWidth=1.15;c.stroke();c.strokeStyle='#29384922';c.lineWidth=.65;c.stroke();
    c.beginPath();c.moveTo(-11,3);c.quadraticCurveTo(0,6,11,3);c.lineTo(11,4);c.quadraticCurveTo(0,8,-11,4);c.closePath();c.fillStyle='#ffffff38';c.fill();
    c.beginPath();c.moveTo(-12,13);c.quadraticCurveTo(-7,11,-3,14);c.lineTo(-3,17);c.quadraticCurveTo(-8,19,-13,17);c.closePath();c.moveTo(3,14);c.quadraticCurveTo(8,11,12,13);c.lineTo(13,17);c.quadraticCurveTo(8,19,3,17);c.closePath();c.fillStyle=edge;c.fill();c.strokeStyle=edge;c.lineWidth=1.15;c.stroke();c.strokeStyle='#29384922';c.lineWidth=.65;c.stroke();
    c.beginPath();c.moveTo(-11,15);c.quadraticCurveTo(-8,13,-5,15);c.lineTo(-5,16);c.lineTo(-11,16);c.closePath();c.moveTo(5,15);c.quadraticCurveTo(8,13,11,15);c.lineTo(11,16);c.lineTo(5,16);c.closePath();c.fillStyle=cream;c.fill();
    c.restore();
  }
  function island(c,p,y,theme=CLOUD_WORLDS[0]){
    cachedArt(c,`island:${theme.id}:${p.kind}:${p.w}`,p.x-2,y-8,p.w+4,60,ctx=>paintIsland(ctx,{x:2,w:p.w,kind:p.kind},8,theme));
  }
  function paintIsland(c,p,y,theme=CLOUD_WORLDS[0]){
    const {x,w}=p,fragile=p.kind==='fragile',moving=p.kind==='moving',spring=p.kind==='spring',color=fragile?theme.fragile:moving?theme.moving:spring?theme.spring:theme.platform;
    const rock=c.createLinearGradient(x,y,x,y+48);rock.addColorStop(0,fragile?'#ad877b':theme.rock);rock.addColorStop(1,fragile?'#6f5867':theme.rockDark);
    c.fillStyle='#091d3830';c.beginPath();c.ellipse(x+w*.5,y+45,w*.25,4,0,0,7);c.fill();c.fillStyle=rock;c.beginPath();c.moveTo(x+5,y+12);c.lineTo(x+w-5,y+12);c.quadraticCurveTo(x+w*.88,y+28,x+w*.78,y+32);c.quadraticCurveTo(x+w*.57,y+43,x+w*.48,y+48);c.quadraticCurveTo(x+w*.29,y+40,x+w*.21,y+33);c.quadraticCurveTo(x+w*.11,y+24,x+5,y+12);c.closePath();c.fill();c.fillStyle='#1024432b';tdPolygon(c,[[x+w*.55,y+16],[x+w*.89,y+16],[x+w*.78,y+32],[x+w*.48,y+48]]);c.fill();
    c.fillStyle='#c9e4df25';c.beginPath();c.moveTo(x+w*.18,y+17);c.lineTo(x+w*.55,y+17);c.lineTo(x+w*.48,y+43);c.fill();
    // Soft cloud bank wraps the island underside; the walkable top stays unchanged.
    {const tau=Math.PI*2,puff=c.createLinearGradient(x,y+10,x,y+40);puff.addColorStop(0,'#ffffffe6');puff.addColorStop(.55,'#f1ecffcc');puff.addColorStop(1,(fragile?'#d7c3cf':'#c6cdec')+'99');c.fillStyle=puff;c.beginPath();const n=Math.max(3,Math.round(w/26));for(let i=0;i<n;i++){const q=(i+.5)/n,px=x+w*q,r=Math.min(15,w/n*.62)*(1-Math.abs(q-.5)*.5),py=y+21+Math.abs(q-.5)*6;c.moveTo(px+r,py);c.arc(px,py,r,0,tau);}c.moveTo(x+w*.97,y+20);c.ellipse(x+w*.5,y+20,w*.47,9,0,0,tau);c.fill();c.fillStyle='#ffffff70';c.beginPath();for(let i=0;i<n;i++){const q=(i+.5)/n,px=x+w*q-2,r=Math.min(15,w/n*.62)*(1-Math.abs(q-.5)*.5)*.45,py=y+18+Math.abs(q-.5)*6;c.moveTo(px+r,py);c.arc(px,py,r,0,tau);}c.fill();}
    const turf=c.createLinearGradient(x,y,x,y+18);turf.addColorStop(0,theme.highlight);turf.addColorStop(.24,color);turf.addColorStop(.72,color);turf.addColorStop(1,theme.rock);box(c,x,y,w,18,9,turf);c.strokeStyle=theme.highlight+'80';c.lineWidth=1;c.beginPath();c.roundRect(x+.5,y+.5,w-1,17,8.5);c.stroke();box(c,x+7,y+4,w-14,3,2,theme.highlight+'85');c.fillStyle=theme.highlight+'70';for(let i=0;i<5;i++){c.beginPath();c.arc(x+w*(.14+i*.17),y+12,1+(i%2)*.4,0,7);c.fill();}
    if(fragile){c.strokeStyle='#936b67';c.lineWidth=2;c.beginPath();c.moveTo(x+w*.4,y+1);c.lineTo(x+w*.49,y+9);c.lineTo(x+w*.42,y+16);c.moveTo(x+w*.67,y+3);c.lineTo(x+w*.59,y+8);c.stroke();}
    else if(moving){c.strokeStyle='#7666a9';c.lineWidth=2;for(const side of [-1,1]){const px=x+w/2+side*13;c.beginPath();c.moveTo(px-side*4,y+6);c.lineTo(px,y+9);c.lineTo(px-side*4,y+12);c.stroke();}}
    else if(spring){c.strokeStyle='#7a5b9a';c.lineWidth=3;c.beginPath();c.moveTo(x+w*.36,y+2);for(let i=0;i<5;i++)c.lineTo(x+w*(.36+i*.07),y+5+(i%2?8:0));c.stroke();c.fillStyle='#fff7d0';c.beginPath();c.arc(x+w*.67,y+5,4,0,7);c.fill();}
    else{c.strokeStyle='#67a899';c.lineWidth=2;for(const f of [.2,.78]){const px=x+w*f;c.beginPath();c.moveTo(px,y+2);c.lineTo(px-3,y-4);c.moveTo(px,y+2);c.lineTo(px+3,y-6);c.stroke();}c.strokeStyle='#6eaa9ca0';c.beginPath();c.moveTo(x+w*.76,y+20);c.quadraticCurveTo(x+w*.83,y+38,x+w*.69,y+39);c.stroke();}
  }
  function render(c,m,kind,time=0,motion=true,tr=k=>COPY.en[k]||k,best=0){
    motion=motion&&visualMotion();time=motion?time:0;
    if(kind==='tower'){renderTower(c,m,time,motion,tr,best);return;}
    const prismTheme=kind==='prism'?prismWorld(m.worldId):null;if(prismTheme){const g=c.createLinearGradient(0,0,0,800);g.addColorStop(0,artColor(prismTheme.sky[0]));g.addColorStop(1,artColor(prismTheme.sky[1]));c.fillStyle=g;c.fillRect(0,0,600,800);}
    if(kind==='prism'){
      const colors=prismTheme.tiles||tileColors,edges=prismTheme.edges||tileEdges;const glow=c.createRadialGradient(95,198,10,95,198,410);glow.addColorStop(0,colors[3]+'20');glow.addColorStop(1,colors[3]+'00');c.fillStyle=glow;c.fillRect(0,0,600,800);for(let i=0;motion&&i<18;i++){const x=(i*163)%600,y=(i*73+(motion?time*4:0))%800;c.save();c.globalAlpha=.045+(i%3)*.012;c.translate(x,y);c.rotate((i%2?1:-1)*.36+(motion?time*.012:0));c.fillStyle=colors[i%11];c.beginPath();c.moveTo(0,-42-i%3*12);c.lineTo(22+i%3*7,0);c.lineTo(0,42+i%3*12);c.lineTo(-22-i%3*7,0);c.closePath();c.fill();c.restore();}c.globalAlpha=1;
      const scorePanel=c.createLinearGradient(24,26,286,117);scorePanel.addColorStop(0,'#504471');scorePanel.addColorStop(.45,'#343451');scorePanel.addColorStop(1,'#252e49');const bestPanel=c.createLinearGradient(304,26,576,117);bestPanel.addColorStop(0,'#385268');bestPanel.addColorStop(.55,'#2b3d56');bestPanel.addColorStop(1,'#202b43');box(c,24,30,262,91,18,'#050e2338');box(c,304,30,272,91,18,'#050e2338');box(c,24,26,262,91,18,scorePanel);box(c,304,26,272,91,18,bestPanel);c.strokeStyle='#e4efff26';c.lineWidth=1;c.beginPath();c.roundRect(24.5,26.5,261,90,18);c.roundRect(304.5,26.5,271,90,18);c.stroke();c.strokeStyle='#ffffff20';c.lineWidth=1;c.beginPath();c.moveTo(44,31);c.lineTo(264,31);c.moveTo(324,31);c.lineTo(556,31);c.stroke();label(c,tr('score'),155,50,16,'#dbcdeb');label(c,m.score,155,85,31,'#fff4d7');label(c,tr('best'),440,50,16,'#c1d9e6');label(c,best,440,85,31,'#e0f6ff');if(m.timeAttack&&m.phase==='playing')label(c,`${tr('time')}: ${Math.ceil(m.timeLeft)} s`,300,137,17,m.timeLeft<20?'#ffaaa0':'#f2e8ff');
      cachedArt(c,'prism-board:'+prismTheme.id,16,153,568,582,ctx=>{
        box(ctx,4,12,560,560,25,'#030b2045');const board=ctx.createLinearGradient(4,4,564,564);board.addColorStop(0,prismTheme.board[0]);board.addColorStop(.12,prismTheme.board[1]);board.addColorStop(1,prismTheme.board[2]);box(ctx,4,4,560,560,25,board);ctx.strokeStyle='#91d8e744';ctx.lineWidth=1.5;ctx.beginPath();ctx.roundRect(11,11,546,546,21);ctx.stroke();
        for(let i=0;i<16;i++){const x=20+(i%4)*135,y=20+Math.floor(i/4)*135,well=ctx.createLinearGradient(x,y,x,y+123);well.addColorStop(0,prismTheme.well[1]);well.addColorStop(.13,prismTheme.well[0]);well.addColorStop(1,prismTheme.well[1]);box(ctx,x,y,123,123,16,well);ctx.strokeStyle='#8eb6cf25';ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(x+.5,y+.5,122,122,15);ctx.stroke();ctx.strokeStyle='#020b2040';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x+17,y+3);ctx.lineTo(x+106,y+3);ctx.stroke();}
      });const gap=12,size=123;
      for(let i=0;i<16;i++){const x=36+(i%4)*(size+gap),y=173+Math.floor(i/4)*(size+gap),v=m.board[i],anim=motion&&m.phase==='playing'&&m.animation>0,mergePop=anim&&m.mergeCells.includes(i)?Math.sin((1-m.animation/.24)*Math.PI):0;if(v)tile(c,v,x,y,size,anim&&i===m.newTile?Math.sin((1-m.animation/.24)*Math.PI):mergePop*.7,colors,edges);}
      label(c,`${tr('moves')}: ${m.moves}   ·   ${tr('undo')}: ${m.undos}`,300,758,19,'#c9cced');
    }else{
      const theme=cloudWorld(m.worldId),bgCam=motion?m.camera:0;cloudSky(c,theme,600,800);
      const halo=c.createRadialGradient(488,150,35,488,150,95);halo.addColorStop(0,theme.sun+'55');halo.addColorStop(1,theme.sun+'00');c.fillStyle=halo;c.fillRect(390,52,196,196);c.fillStyle=theme.sun;c.beginPath();c.arc(488,150,45,0,7);c.fill();c.fillStyle='#c5abac26';for(const [x,y,r] of [[475,135,9],[505,159,13],[477,171,5]]){c.beginPath();c.arc(x,y,r,0,7);c.fill();}c.fillStyle='#b8add81c';for(let i=0;i<3;i++){c.beginPath();c.moveTo(-50,690+i*70);for(let x=-50;x<=680;x+=80){const yy=590+i*60+Math.sin(x/100+i)*75+(-bgCam*.12)%100;c.quadraticCurveTo(x-40,yy-18,x,yy);}c.lineTo(680,800);c.lineTo(-50,800);c.fill();}
      if(theme.id==='aurora'){c.save();c.globalAlpha=.22;c.lineWidth=28;c.strokeStyle='#7bf5d0';c.beginPath();c.moveTo(-40,300);c.bezierCurveTo(160,120,330,450,640,180);c.stroke();c.strokeStyle='#7ab8ff';c.beginPath();c.moveTo(-40,360);c.bezierCurveTo(180,180,380,520,640,230);c.stroke();c.restore();}
      for(let i=0;i<28;i++){const x=(i*173)%600,y=(i*79-bgCam*.25)%800;star(c,x,y,2+(i%3),theme.star+'b3');}
      for(let i=0;i<5;i++){const x=(i*193+45)%660-30,y=130+(i*149-bgCam*.08)%650;c.fillStyle='#dcd4f714';c.beginPath();c.ellipse(x,y,54,11,0,0,7);c.ellipse(x-19,y-8,22,14,0,0,7);c.ellipse(x+12,y-7,30,17,0,0,7);c.fill();}
      for(const p of m.platforms){const y=p.y-m.camera;if(y<65||y>810)continue;island(c,p,y,theme);}
      for(const s of m.gems){const y=s.y-m.camera;c.save();c.translate(s.x,y);c.fillStyle=theme.star+'16';c.beginPath();c.arc(0,0,21,0,7);c.fill();if(motion)c.rotate(Math.sin(time*2+s.angle)*.15);star(c,0,0,14,theme.star);star(c,-2,-2,7,'#fff6d7');c.restore();}
      {// Contact shadow only over a platform below the fox, projected on its top and fading with height.
       const footY=m.player.y+24;let ground=null,minDy=95;for(const p of m.platforms){const dy=p.y-footY;if(dy>=-6&&dy<minDy&&m.player.x>=p.x-10&&m.player.x<=p.x+p.w+10){minDy=dy;ground=p;}}
       if(ground){const k=1-Math.max(0,minDy)/95,sy=ground.y-m.camera+1;c.save();c.globalAlpha=k;c.fillStyle='#0a183022';c.beginPath();c.ellipse(m.player.x,sy,24*k,6.5*k,0,0,7);c.fill();c.fillStyle='#0a183038';c.beginPath();c.ellipse(m.player.x,sy-.5,15*k,4.2*k,0,0,7);c.fill();c.restore();}}
      fox(c,m.player.x,m.player.y-m.camera,motion?time:0,m.player.vx<0?-1:1,motion?m.player.vy:0,cloudSelected(c));
      glassPanel(c,16,15,568,69,18,'#344561','#19263e');c.strokeStyle='#e8f3ff25';c.lineWidth=1;c.beginPath();c.moveTo(300,30);c.lineTo(300,69);c.stroke();label(c,tr('height')+' '+m.height+' m',150,39,16,'#c9dcee');label(c,m.score,150,64,23,'#ffe5ab');star(c,407,51,12,theme.star);label(c,m.stars,445,51,26,theme.star,130);
    }
  }
  function preview(c,kind,w,h,time=0,worldId='workshop'){time=visualMotion()?time:0;if(kind==='tower'){towerPreview(c,w,h,time);return;}const prismTheme=kind==='prism'?prismWorld(worldId):null,colors=prismTheme?.tiles||tileColors,edges=prismTheme?.edges||tileEdges;c.save();c.scale(w/600,h/230);if(prismTheme){const sky=c.createLinearGradient(0,0,0,230);sky.addColorStop(0,prismTheme.sky[0]);sky.addColorStop(1,prismTheme.sky[1]);c.fillStyle=sky;}else cloudSky(c,cloudWorld(worldId),600,230);
    if(kind==='prism'){
      const phase=(time%2.8)/2.8,merge=Math.max(0,Math.min(1,(phase-.25)/.35)),glow=Math.sin(Math.PI*merge);
      box(c,52,36,496,158,20,prismTheme.well[1]);c.strokeStyle='#b9eff044';c.lineWidth=2;
      for(let i=1;i<4;i++){c.beginPath();c.moveTo(52+i*124,42);c.lineTo(52+i*124,188);c.moveTo(58,36+i*39);c.lineTo(542,36+i*39);c.stroke();}
      if(phase<.60){const slide=Math.min(1,Math.max(0,(phase-.25)/.35)),x1=153+slide*57,x2=365-slide*57;tile(c,2,x1,72,82,0,colors,edges);tile(c,2,x2,72,82,0,colors,edges);}
      else{tile(c,4,259,72,82,glow*.18,colors,edges);tile(c,2,435,118,50,Math.sin(phase*30)*.08,colors,edges);}
      if(glow>.02){c.save();c.globalAlpha=glow;c.strokeStyle='#fff0a0';c.lineWidth=4;c.beginPath();c.arc(300,112,55+glow*13,0,Math.PI*2);c.stroke();star(c,300,35,10,'#fff0a0');c.restore();}
    }
    else{
      const pads=[{x:64,w:152,y:180},{x:224,w:152,y:110},{x:384,w:152,y:150}],hopTime=.96,hop=Math.floor(time/hopTime)%pads.length,phase=(time%hopTime)/hopTime,from=pads[hop],to=pads[(hop+1)%pads.length],takeoff=.22,travel=.40,progress=Math.max(0,Math.min(1,(phase-takeoff)/travel));
      c.fillStyle='#f4e2ba';c.beginPath();c.arc(497,55,27,0,7);c.fill();
      for(const p of pads)island(c,{x:p.x,w:p.w,kind:'normal'},p.y);
      const dx=to.x+to.w/2-(from.x+from.w/2),footFrom=from.y-CLOUD_FOOT,footTo=to.y-CLOUD_FOOT,x=from.x+from.w/2+dx*progress;
      const landed=phase<takeoff||phase>takeoff+travel,grounded=phase<takeoff?{x:from.x+from.w/2,y:footFrom}:phase>takeoff+travel?{x:to.x+to.w/2,y:footTo}:{x,y:footFrom+(footTo-footFrom)*progress-Math.sin(progress*Math.PI)*54};
      if(landed){const platform=phase<takeoff?from:to,impact=phase>takeoff+travel?(phase-takeoff-travel)/(1-takeoff-travel):0;c.save();c.globalAlpha=.22+.16*Math.sin(impact*Math.PI);c.fillStyle='#12233a';c.beginPath();c.ellipse(grounded.x,platform.y+8,22,5,0,0,Math.PI*2);c.fill();if(impact<.45){c.globalAlpha=.48*(1-impact/.45);c.strokeStyle='#fff0bb';c.lineWidth=2;c.beginPath();c.arc(grounded.x,platform.y+3,10+impact*25,0,Math.PI*2);c.stroke();}c.restore();}
      fox(c,grounded.x,grounded.y,time,dx<0?-1:1);star(c,175,48,13,'#ffe4a3');
    }
    c.restore();
  }
  function drawSecretPreview(c,kind,time=0){
    if(!visualMotion()||time===0)return false;
    const pulse=.82+Math.sin(time*5)*.12;c.save();c.globalAlpha=.82;
    if(kind==='prism'){c.translate(547,25);star(c,0,0,8*pulse,'#fff1b1');for(let i=0;i<3;i++){c.fillStyle=['#ffb7e4','#b7edff','#d7ffb7'][i];c.beginPath();c.arc(-15+i*15,15+Math.sin(time*4+i)*2,2.4,0,Math.PI*2);c.fill();}}
    else if(kind==='cloud'){c.translate(548,28);c.fillStyle='#ffe6c4';for(const [x,y,r] of [[-5,0,4],[5,0,4],[0,8,6]]){c.beginPath();c.arc(x,y,r*pulse,0,Math.PI*2);c.fill();}for(const x of [-7,0,7]){c.beginPath();c.arc(x,-7,2.5*pulse,0,Math.PI*2);c.fill();}}
    else if(kind==='tower'){c.translate(555,29);c.fillStyle='#152735';c.beginPath();c.ellipse(0,6,10,6,0,0,Math.PI*2);c.fill();c.beginPath();c.arc(0,0,6,Math.PI,Math.PI*2);c.fill();c.fillStyle='#f8dd8c';c.beginPath();c.arc(-2,-1,1,0,Math.PI*2);c.arc(2,-1,1,0,Math.PI*2);c.fill();star(c,0,-10,4*pulse,'#fff0a8');}
    else{c.restore();return false;}c.restore();return true;
  }
  Object.assign(COPY.de,{timeAttackOn:'Zeitangriff: AN · 2 Minuten',timeAttackOff:'Zeitangriff: AUS · Freies Spiel',timeAttackHelp:'Sammle in 120 Sekunden so viele Punkte wie möglich.',freePlayHelp:'Im freien Modus läuft kein Timer.',tower:'Errichte eine Verteidigung gegen Monsterwellen.',towerHelp:'Wähle einen Turm in der Leiste. Tippe einen freien Bauplatz zum Bauen oder einen bestehenden Turm zum Verbessern an. Mit „Turm verkaufen“ erhältst du 70 % der investierten Kosten zurück. Leertaste startet die Welle.',towerHelpMenu:'Wähle bis zu fünf Geschütztypen. Baue, verbessere und verkaufe sie, um die Burg gegen immer stärkere Monsterwellen zu verteidigen.'});
  Object.assign(COPY.en,{timeAttackOn:'Time attack: ON · 2 minutes',timeAttackOff:'Time attack: OFF · Free play',timeAttackHelp:'Score as many points as you can in 120 seconds.',freePlayHelp:'Free play has no timer.',tower:'Build a defense against waves of monsters.',towerHelp:'Choose a tower in the toolbar. Tap an empty pad to build or a tower to upgrade it. “Sell tower” refunds 70% of its invested cost. Space starts the next wave.',towerHelpMenu:'Choose up to five tower types. Build, upgrade and sell them to defend the keep from escalating monster waves.'});
  Object.assign(COPY.fr,{timeAttackOn:'Contre-la-montre : OUI · 2 min',timeAttackOff:'Contre-la-montre : NON · Libre',timeAttackHelp:'Marquez autant de points que possible en 120 secondes.',freePlayHelp:'Le mode libre est sans chronomètre.',tower:'Défendez le château contre des vagues de monstres.',towerHelp:'Choisissez une tour dans la barre. Touchez un emplacement libre pour construire ou une tour pour l’améliorer. « Vendre la tour » rembourse 70 % du coût investi. Espace lance la vague.',towerHelpMenu:'Choisissez jusqu’à cinq types de tours. Construisez, améliorez et vendez vos tours pour défendre le château.'});
  Object.assign(COPY.es,{timeAttackOn:'Contrarreloj: SÍ · 2 minutos',timeAttackOff:'Contrarreloj: NO · Libre',timeAttackHelp:'Consigue tantos puntos como puedas en 120 segundos.',freePlayHelp:'El modo libre no tiene temporizador.',tower:'Defiende el castillo de oleadas de monstruos.',towerHelp:'Elige una torre en la barra. Toca una plataforma vacía para construir o una torre para mejorarla. «Vender torre» devuelve el 70 % del coste invertido. Espacio inicia la oleada.',towerHelpMenu:'Elige hasta cinco tipos de torre. Construye, mejora y vende para defender el castillo de oleadas cada vez más duras.'});
  Object.assign(TOWER_COPY.de,{morphHelp:'Zehn Turmtypen ergeben 120 einzigartige Morph-Kombinationen. Feuerfrequenz und Spezialfähigkeiten variieren mit der Mischung.'});
  Object.assign(TOWER_COPY.en,{morphHelp:'Ten tower types make 120 unique morphs. Fire rate and special abilities vary with the recipe.'});
  Object.assign(TOWER_COPY.fr,{morphHelp:'Dix types créent 120 morphs uniques. La cadence de tir et les pouvoirs varient selon la combinaison.'});
  Object.assign(TOWER_COPY.es,{morphHelp:'Diez tipos crean 120 morphs únicos. La cadencia y las habilidades dependen de la combinación.'});
  Object.assign(COPY.de,{gameMenu:'Spielmenü',highestTile:'Höchster Stein'});
  Object.assign(COPY.en,{gameMenu:'Game menu',highestTile:'Highest tile'});
  Object.assign(COPY.fr,{gameMenu:'Menu du jeu',highestTile:'Tuile la plus élevée'});
  Object.assign(COPY.es,{gameMenu:'Menú del juego',highestTile:'Ficha más alta'});
  for(const [lang,words] of Object.entries(((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:{time:'Restzeit',upgrade:'Aufwerten',nextWave:'Nächste Welle',waveRunning:'Welle läuft'},en:{mage:'Mage',time:'Time left',upgrade:'Upgrade',nextWave:'Next wave',waveRunning:'Wave running'},fr:{mage:'Mage',time:'Temps restant',upgrade:'Améliorer',nextWave:'Vague suivante',waveRunning:'Vague en cours'},es:{mage:'Mago',time:'Tiempo restante',upgrade:'Mejorar',nextWave:'Siguiente oleada',waveRunning:'Oleada en curso'}})))Object.assign(COPY[lang],words);
  class View {
    constructor(kind,options={}){
      this.kind=kind;this.options=options;this.closed=false;this.confirm=false;this.secretTaps=0;this.secretTapAt=0;this.secretUntil=0;this.keys=new Set();this.target=null;this.pointerId=null;this.padIndex=null;this.padButtons=[];this.padDirection='';this.signature='';this.selected=0;this.best=options.best||0;this.listeners=[];this.worlds=kind==='prism'?PRISM_WORLDS:kind==='cloud'?CLOUD_WORLDS:kind==='tower'?TD_MAPS:[];const worldOption=kind==='tower'?options.map:options.world;const wanted=typeof worldOption==='function'?worldOption():worldOption;this.worldIndex=Math.max(0,this.worlds.findIndex(w=>w.id===wanted));if(this.worldIndex<0)this.worldIndex=0;
      this.model=new (kind==='prism'?Prism:kind==='cloud'?Cloud:TowerDefense)({...options,onRoundEnd:r=>{this.best=Math.max(this.best,r.score);options.onRoundEnd?.(r);}});
      this.host=this.el('section',undefined,document.body,'arcade-view bonus-view');this.host.setAttribute('role','dialog');this.host.setAttribute('aria-modal','true');this.host.setAttribute('aria-label',this.title);
      this.toolbar=this.el('nav',undefined,this.host,'arcade-toolbar');this.button(this.tr('hub'),()=>this.requestExit(),this.toolbar);this.pauseButton=this.button(this.tr('pause'),()=>this.togglePause(),this.toolbar);this.actionButton=this.button('',()=>this.action(),this.toolbar);this.towerButtons=[];this.sellButton=null;this.morphButton=null;if(kind==='tower'){for(let i=0;i<5;i++){const item={type:null,button:null};item.button=this.button('',()=>{if(item.type)this.model.selectType(item.type);this.refresh();},this.toolbar);item.button.className='tower-type-button';this.towerButtons.push(item);}this.sellButton=this.button('',()=>{this.model.sell();this.refresh();},this.toolbar);this.sellButton.className='tower-sell-button';this.morphButton=this.button(this.tr('morph'),()=>{const m=this.model;if(m.morphSelection.length===3)m.morph();else if(m.morphSelection.length)m.cancelMorph();else{const anchor=m.canStartMorph()?m.selectedTower:m.morphableSets()[0]?.[0];m.beginMorph(anchor);}this.refresh();},this.toolbar);this.morphButton.className='tower-morph-button';}
      this.soundButton=this.button('',()=>{options.audio?.setSettings({muted:!options.audio.getSettings().muted});this.labels();},this.toolbar);this.musicButton=this.button('',()=>{options.audio?.setSettings({music:!options.audio.getSettings().music});this.labels();},this.toolbar);this.labels();
      this.stage=this.el('div',undefined,this.host,'arcade-stage');this.canvas=this.el('canvas',undefined,this.stage);this.canvas.width=kind==='tower'?TD_W:600;this.canvas.height=kind==='tower'?TD_H:800;this.canvas.tabIndex=0;this.canvas.setAttribute('aria-label',this.title);this.ctx=this.canvas.getContext('2d');if(kind==='tower'&&root.ResizeObserver){this.resolutionObserver=new root.ResizeObserver(entries=>{if(this.closed)return;const r=entries[0].contentRect,size=towerResolution(r.width,r.height,root.devicePixelRatio);if(this.canvas.width!==size.width)this.canvas.width=size.width;if(this.canvas.height!==size.height)this.canvas.height=size.height;});this.resolutionObserver.observe(this.canvas);}
      this.overlay=this.el('div',undefined,this.stage,'arcade-overlay');this.overlay.hidden=true;
      this.live=this.el('span','',this.host,'bonus-live');this.live.setAttribute('role','status');
      this.listen(window,'keydown',e=>this.key(e,true),true);this.listen(window,'keyup',e=>this.key(e,false),true);this.listen(window,'blur',()=>this.pause());this.listen(document,'visibilitychange',()=>{if(document.hidden)this.pause();});this.listen(window,'resize',()=>this.resize());
      for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])this.listen(this.canvas,type,e=>this.pointer(e,type));
      this.resize();this.refresh();this.lastTime=performance.now();const loop=now=>{if(this.closed)return;const dt=clamp((now-this.lastTime)/1000,0,.05);this.lastTime=now;this.update(dt);this.draw();this.raf=requestAnimationFrame(loop);};this.raf=requestAnimationFrame(loop);
    }
    get title(){return this.kind==='prism'?'Prism Merge':this.kind==='cloud'?'Cloud Hop':'Tower Bastion';}
    tr(k){const language=this.options.language?.()||'de',copy=COPY[language]||COPY.de;return tdFusionName(k,language)||(copy[k]??TOWER_COPY[language]?.[k]??TOWER_COPY.de[k]??k);}
    currentWorld(){return this.worlds[this.worldIndex]||(this.kind==='prism'?PRISM_WORLDS[0]:this.kind==='tower'?TD_MAPS[0]:CLOUD_WORLDS[0]);}
    currentWorldName(){return worldName(this.currentWorld(),this.options.language?.()||'de');}
    worldUnlocked(world){let stats={};try{stats=this.options.stats?.()||{};}catch{}return worldIsUnlocked(world,stats);}
    worldRequirement(world){if(!world?.unlock)return this.tr('unlocked');const key=world.unlock.key,value=world.unlock.value;if(key==='cloud_height')return `${this.tr('unlockHeight')} ${value} m`;if(key==='cloud_stars')return `${this.tr('unlockStars')} ${value} ${this.tr('stars')}`;if(key==='cloud_bounces')return `${this.tr('unlockBounces')} ${value} ${this.tr('bounceLabel')}`;if(key==='prism_merges')return `${this.tr('unlockMerges')} ${value} ${this.tr('mergePairs')}`;if(key==='prism_tile')return `${this.tr('unlockTile')} ${value}`;if(key==='prism_games'||key==='tower_games')return `${this.tr('unlockGames')} ${value} ${this.tr('rounds')}`;if(key==='tower_waves')return `${this.tr('unlockWaves')} ${value}`;return this.tr('locked');}
    renderTowerRoster(card){const m=this.model,available=m.availableTypes(),rounds=m.completedRounds(),grid=this.el('div',undefined,card,'tower-roster-grid');for(const type of Object.keys(TD_TOWER_UNLOCKS)){const unlocked=available.includes(type),chosen=m.loadout.includes(type),tile=this.el('div',undefined,grid,'tower-roster-tile'+(chosen?' chosen':'')),button=this.button(`${chosen?'✓':'＋'} ${this.tr(type)} · ${TD_TYPES[type].cost} ${this.tr('gold')}`,()=>{m.toggleLoadout(type);this.signature='';this.refresh();},tile);button.className='tower-roster-choice'+(chosen?' selected':'');button.disabled=!unlocked||(!chosen&&m.loadout.length>=5);button.setAttribute('aria-pressed',String(chosen));button.title=this.tr(type+'Desc');this.el('small',this.tr(type+'Desc'),tile);if(!unlocked)this.el('small',`${this.tr('unlockedAfter')} ${TD_TOWER_UNLOCKS[type]} ${this.tr('rounds')} · ${Math.min(rounds,TD_TOWER_UNLOCKS[type])}/${TD_TOWER_UNLOCKS[type]}`,tile,'tower-roster-lock');}const title=this.el('strong',this.tr('towerRoster').replace('{count}',String(m.loadout.length)),card,'tower-roster-title');title.setAttribute('aria-live','polite');this.el('p',this.tr('towerRosterHelp'),card,'arcade-help');}
    cycleWorld(delta){if(!['prism','cloud','tower'].includes(this.kind)||!this.worlds.length)return;this.worldIndex=(this.worldIndex+delta+this.worlds.length)%this.worlds.length;const world=this.currentWorld();if(this.kind==='tower')this.model.setMap(world.id);else this.model.worldId=world.id;if(this.worldUnlocked(world))this.options.onWorldChange?.(world.id);this.signature='';this.refresh();}
    el(tag,label,parent,cls){const e=document.createElement(tag);if(label!==undefined)e.textContent=label;if(cls)e.className=cls;parent?.append(e);return e;}
    button(label,fn,parent){const b=this.el('button',label,parent);b.type='button';b.addEventListener('click',()=>{this.options.audio?.unlock();this.model.sound('click');fn();this.refresh();});return b;}
    listen(target,type,fn,opts){target.addEventListener(type,fn,opts);this.listeners.push(()=>target.removeEventListener(type,fn,opts));}
    labels(){const a=this.options.audio?.getSettings()||{};this.soundButton.textContent=this.tr('sound')+': '+this.tr(a.muted?'off':'on');this.musicButton.textContent=this.tr('music')+': '+this.tr(a.music?'on':'off');}
    resize(){const landscape=window.innerWidth>window.innerHeight*1.25&&window.innerHeight<650,w=Math.max(180,window.innerWidth-(landscape?200:20)),h=Math.max(130,window.innerHeight-(landscape?20:(this.toolbar.getBoundingClientRect().height||110)+20)),baseW=this.kind==='tower'?TD_W:600,baseH=this.kind==='tower'?TD_H:800,scale=Math.min(w/baseW,h/baseH);this.host.className='arcade-view bonus-view'+(this.kind==='tower'?' bonus-tower':'')+(landscape?' bonus-landscape':'');Object.assign(this.canvas.style,{width:baseW*scale+'px',height:baseH*scale+'px'});Object.assign(this.stage.style,{width:baseW*scale+'px',height:baseH*scale+'px'});}
    clearInput(){this.keys.clear();this.target=null;this.pointerId=null;this.swipe=null;}
    start(){if(!this.worldUnlocked(this.currentWorld())){this.live.textContent=this.tr('locked')+' · '+this.worldRequirement(this.currentWorld());return;}this.clearInput();this.confirm=false;if(this.kind!=='tower')this.model.worldId=this.currentWorld().id;if(this.kind==='tower'){this.model.setMap(this.currentWorld().id);this.model.setLoadout(this.model.loadout);}this.model.start();this.refresh();this.resize();this.canvas.focus();}
    returnToMenu(){if(!['over','won'].includes(this.model.phase))return;this.clearInput();this.confirm=false;this.secretUntil=0;this.model.phase='menu';this.live.textContent='';this.refresh();this.resize();}
    pause(){this.model.pause();this.clearInput();this.options.onPause?.();this.refresh();}
    togglePause(){if(this.confirm)return;if(this.model.phase==='paused'){this.clearInput();this.model.resume();}else this.pause();this.refresh();}
    action(){if(this.kind==='prism')this.model.undo();else if(this.kind==='cloud')this.model.boost();else this.model.startWave();}
    requestExit(){if(!this.confirm)this.beforeConfirm=this.model.phase;if(['playing','paused'].includes(this.model.phase)){this.pause();this.confirm=true;this.refresh();}else this.exit();}
    exit(){this.close();this.options.onExit?.();}
    close(){if(this.closed)return;this.closed=true;cancelAnimationFrame(this.raf);this.resolutionObserver?.disconnect();this.listeners.forEach(fn=>fn());this.clearInput();this.options.onPause?.();this.host.remove();}
    buttons(){return Array.from(this.overlay.querySelectorAll('button'));}
    navigate(delta){const b=this.buttons();this.selected=(this.selected+delta+b.length)%Math.max(1,b.length);b[this.selected]?.focus();b[this.selected]?.scrollIntoView?.({block:'nearest'});}
    key(e,down){
      if(this.closed)return;if(e.code==='Tab'){if(!down)return;const b=this.overlay.hidden?Array.from(this.host.querySelectorAll('button,canvas')).filter(n=>!n.disabled&&!n.hidden&&!n.closest('[hidden]')):this.buttons();if(e.shiftKey&&document.activeElement===b[0]){e.preventDefault();b[b.length-1]?.focus();}else if(!e.shiftKey&&document.activeElement===b[b.length-1]){e.preventDefault();b[0]?.focus();}return;}
      if(e.target.tagName==='BUTTON'&&['Space','Enter'].includes(e.code))return;e.stopImmediatePropagation();if(!['KeyA','KeyD','KeyW','KeyS','KeyZ','KeyP','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','Enter','Escape'].includes(e.code))return;e.preventDefault();if(!down){this.keys.delete(e.code);return;}this.keys.add(e.code);
      if(!e.repeat&&['Escape','KeyP'].includes(e.code)){if(this.confirm){this.confirm=false;if(this.beforeConfirm!=='paused')this.model.resume();this.refresh();}else if(e.code==='Escape'&&['menu','over','won'].includes(this.model.phase))this.exit();else this.togglePause();return;}
      if(!this.overlay.hidden){if(e.repeat)return;if(e.code==='ArrowDown'||e.code==='ArrowRight')this.navigate(1);if(e.code==='ArrowUp'||e.code==='ArrowLeft')this.navigate(-1);if(['Enter','Space'].includes(e.code))this.buttons()[this.selected]?.click();return;}
      const dir={KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down',ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'}[e.code];
      if(this.kind==='prism'&&dir)this.model.move(dir);if(!e.repeat&&((this.kind==='prism'&&e.code==='KeyZ')||(this.kind==='cloud'&&e.code==='Space')||(this.kind==='tower'&&e.code==='Space')))this.action();this.refresh();
    }
    pointer(e,type){
      if(['pointercancel','lostpointercapture'].includes(type)){if(e.pointerId===this.pointerId){this.pointerId=null;this.swipe=null;this.target=null;}return;}
      if(this.model.phase!=='playing'||this.confirm)return;
      if(this.kind==='tower'){
        if(type==='pointerdown'&&this.pointerId===null){e.preventDefault();this.options.audio?.unlock();this.pointerId=e.pointerId;this.canvas.setPointerCapture?.(e.pointerId);const r=this.canvas.getBoundingClientRect();this.model.placeAt((e.clientX-r.left)*TD_W/r.width,(e.clientY-r.top)*TD_H/r.height);this.refresh();}
        if(['pointerup','pointercancel','lostpointercapture'].includes(type)&&e.pointerId===this.pointerId){this.pointerId=null;this.refresh();}
        return;
      }
      if(type==='pointerdown'){if(this.pointerId!==null)return;e.preventDefault();this.options.audio?.unlock();this.pointerId=e.pointerId;this.canvas.setPointerCapture?.(e.pointerId);this.swipe={x:e.clientX,y:e.clientY};}
      if(e.pointerId!==this.pointerId&&!(this.kind==='cloud'&&e.pointerType==='mouse'&&type==='pointermove'))return;
      if(this.kind==='cloud'){const r=this.canvas.getBoundingClientRect();this.target=(e.clientX-r.left)*600/r.width;}
      if(type==='pointerup'){if(this.kind==='prism'&&this.swipe){const x=e.clientX-this.swipe.x,y=e.clientY-this.swipe.y;if(Math.hypot(x,y)>24)this.model.move(Math.abs(x)>Math.abs(y)?x>0?'right':'left':y>0?'down':'up');}this.pointerId=null;this.swipe=null;if(e.pointerType!=='mouse')this.target=null;this.refresh();}
    }
    pad(){let raw=[];try{raw=Array.from(navigator.getGamepads?.()||[]);}catch{}if(this.padIndex!==null&&(!raw[this.padIndex]||raw[this.padIndex].connected===false)){this.padIndex=null;this.padButtons=[];this.pause();}if(this.padIndex===null){const index=raw.findIndex(p=>p&&p.connected!==false);if(index>=0){this.padIndex=index;this.padButtons=(raw[index].buttons||[]).map(b=>b.pressed);}}return raw[this.padIndex]||null;}
    update(dt){const pad=this.pad();let axis=0;if(pad){const b=(pad.buttons||[]).map(v=>!!v.pressed),press=i=>b[i]&&!this.padButtons[i],x=pad.axes?.[0]||0,y=pad.axes?.[1]||0,dir=b[14]||x<-.6?'left':b[15]||x>.6?'right':b[12]||y<-.6?'up':b[13]||y>.6?'down':'';axis=b[15]?1:b[14]?-1:Math.abs(x)>.18?x:0;
        if(press(0)||press(9))this.options.audio?.unlock();if(press(9))this.togglePause();else if(press(1)){if(this.confirm){this.confirm=false;if(this.beforeConfirm!=='paused')this.model.resume();this.refresh();}else if(this.model.phase==='paused')this.togglePause();else this.requestExit();}
        else if(!this.overlay.hidden){if(dir&&dir!==this.padDirection)this.navigate(dir==='up'||dir==='left'?-1:1);if(press(0))this.buttons()[this.selected]?.click();}
        else if(this.kind==='prism'){if(dir&&dir!==this.padDirection)this.model.move(dir);if(press(2))this.action();}else if(press(0))this.action();
        this.padDirection=dir;this.padButtons=b;
      }
      if(this.kind==='prism')this.model.update(dt);else if(this.kind==='tower')this.model.update(dt);else this.model.update(dt,{axis:axis||(this.keys.has('KeyD')||this.keys.has('ArrowRight')?1:0)-(this.keys.has('KeyA')||this.keys.has('ArrowLeft')?1:0),target:this.target});this.refresh();
    }
    refreshTowerToolbar(){
      const m=this.model,playing=m.phase==='playing',set=(el,key,value)=>{if(el[key]!==value)el[key]=value;},label=(el,value)=>{if(el.getAttribute('aria-label')!==value)el.setAttribute('aria-label',value);};
      set(this.pauseButton,'hidden',!['playing','paused'].includes(m.phase));
      set(this.pauseButton,'textContent',this.tr(m.phase==='paused'?'resume':'pause'));
      set(this.actionButton,'hidden',m.phase==='menu'||m.phase==='over'||m.phase==='won');
      set(this.actionButton,'disabled',!playing||m.waveActive||m.wave>=m.maxWaves);
      set(this.actionButton,'textContent',this.tr(m.waveActive?'waveRunning':'nextWave')+' '+Math.min(m.maxWaves,m.waveActive?m.wave:m.wave+1)+' / '+(m.endless?'∞':m.maxWaves));
      for(let i=0;i<this.towerButtons.length;i++){
        const item=this.towerButtons[i],type=m.loadout[i];item.type=type||null;
        set(item.button,'hidden',!playing||!type);set(item.button,'disabled',!playing||!type);
        if(type){
          set(item.button,'textContent',`${this.tr(type)} · ${TD_TYPES[type].cost}`);
          set(item.button,'className','tower-type-button'+(m.selectedType===type?' selected':''));
          label(item.button,`${this.tr(type)} · ${TD_TYPES[type].cost} ${this.tr('gold')} · ${this.tr(type+'Desc')}`);
        }
      }
      const canSell=playing&&!!m.selectedTower;
      set(this.sellButton,'textContent',canSell?`${this.tr('sell')} · +${m.refund()} ${this.tr('gold')}`:this.tr('sell'));
      set(this.sellButton,'hidden',!canSell);set(this.sellButton,'disabled',!canSell);label(this.sellButton,this.sellButton.textContent);
      const picking=m.morphSelection.length,morphReady=playing&&m.canMorph();
      set(this.morphButton,'hidden',!morphReady);set(this.morphButton,'disabled',!morphReady);
      set(this.morphButton,'textContent',picking===3?`${this.tr('morphConfirm')} · 3/3`:picking?`${this.tr('morphCancel')} · ${picking}/3`:`${this.tr('morph')} · 0/3`);
      label(this.morphButton,this.morphButton.textContent);
      // These controls stay mounted through waves, upgrades and menu changes.
      const buttons=this.towerToolbarControls||(this.towerToolbarControls=Array.from(this.toolbar.querySelectorAll('button'))),sig=buttons.map(button=>button.hidden?'0':'1').join('');
      if(sig!==this.toolbarSignature){this.toolbarSignature=sig;this.resize();}
    }
    refresh(){const m=this.model;
      if(this.kind==='tower')this.refreshTowerToolbar();
      else{this.pauseButton.hidden=!['playing','paused'].includes(m.phase);this.pauseButton.textContent=this.tr(m.phase==='paused'?'resume':'pause');this.actionButton.hidden=m.phase==='menu'||m.phase==='over'||m.phase==='won';this.actionButton.disabled=m.phase!=='playing'||(this.kind==='prism'?m.undos===0||!m.previous:m.cooldown>0);const actionText=this.kind==='prism'?this.tr('undo')+' · '+m.undos:this.tr('boost')+' · '+(m.cooldown>0?Math.ceil(m.cooldown)+' s':this.tr('ready'));if(this.actionButton.textContent!==actionText)this.actionButton.textContent=actionText;const toolbarSig=Array.from(this.toolbar.querySelectorAll('button')).map(button=>button.hidden?'0':'1').join('');if(toolbarSig!==this.toolbarSignature){this.toolbarSignature=toolbarSig;this.resize();}}
      const sig=m.phase+'|'+this.confirm+'|'+(['prism','cloud','tower'].includes(this.kind)?this.worldIndex:'')+(this.kind==='tower'?'|'+(m.endless?'endless':'campaign')+'|'+m.challengeId+'|'+m.loadout.join(',')+'|'+m.availableTypes().join(','):'')+(this.kind==='prism'?'|'+(m.timeAttack?'time':'free'):'');if(sig===this.signature)return;this.signature=sig;this.selected=0;this.overlay.replaceChildren();this.previewCanvas=null;this.overlay.hidden=m.phase==='playing'&&!this.confirm;if(this.overlay.hidden)return;
      const card=this.el('section',undefined,this.overlay,'arcade-sheet');this.el('small',this.tr(this.kind+'Tag'),card);const title=this.el('h1',this.title,card);title.addEventListener('pointerdown',()=>this.secretTap());
      if(this.confirm){this.el('h2',this.tr('exit'),card);this.el('p',this.tr('exitNote'),card);this.button(this.tr('back'),()=>{this.confirm=false;this.clearInput();if(this.beforeConfirm!=='paused')m.resume();},card);this.button(this.tr('hub'),()=>this.exit(),card);}
      else if(m.phase==='menu'){this.previewCanvas=this.el('canvas',undefined,card,'bonus-demo');this.previewCanvas.width=600;this.previewCanvas.height=230;this.previewCanvas.setAttribute('aria-hidden','true');this.el('p',this.tr(this.kind),card);if(['prism','cloud','tower'].includes(this.kind)){const row=this.el('div',undefined,card,'world-picker');const left=this.button('◀',()=>this.cycleWorld(-1),row);left.setAttribute('aria-label',this.tr('world')+' '+this.tr('prev'));this.el('strong',`${this.tr('world')}: ${this.currentWorldName()}`,row);const right=this.button('▶',()=>this.cycleWorld(1),row);right.setAttribute('aria-label',this.tr('world')+' '+this.tr('next'));const status=this.worldUnlocked(this.currentWorld())?this.tr('unlocked'):this.tr('locked')+' · '+this.worldRequirement(this.currentWorld());this.el('small',status,row);this.el('p',this.tr(this.kind==='tower'?'mapHelp':'worldHelp'),card,'arcade-help');}if(this.kind==='tower'){this.renderTowerRoster(card);const challenge=this.button(this.tr('challenge')+': '+this.tr(m.challengeId),()=>{const index=TD_CHALLENGES.findIndex(item=>item.id===m.challengeId),next=TD_CHALLENGES[(index+1)%TD_CHALLENGES.length].id;m.setChallenge(next);this.options.onChallengeChange?.(next);this.signature='';this.refresh();},card);challenge.className='tower-mode-toggle';this.el('p',this.tr(m.challengeId+'Desc'),card,'arcade-help');const mode=this.button(`${this.tr('mode')}: ${m.endless?this.tr('endless'):this.tr('campaign')}`,()=>{m.endless=!m.endless;this.refresh();},card);mode.className='tower-mode-toggle';this.el('p',this.tr(m.endless?'endlessHelp':'towerHelpMenu'),card,'arcade-help');}if(this.kind==='tower')this.el('p',this.tr('morphHelp'),card,'arcade-help');if(this.kind==='prism'){const mode=this.button(this.tr(m.timeAttack?'timeAttackOn':'timeAttackOff'),()=>{m.timeAttack=!m.timeAttack;this.options.onTimeAttackChange?.(m.timeAttack);this.signature='';this.refresh();},card);mode.className='tower-mode-toggle';this.el('p',this.tr(m.timeAttack?'timeAttackHelp':'freePlayHelp'),card,'arcade-help');}const play=this.button(this.tr('play'),()=>this.start(),card);play.className='primary';play.disabled=!this.worldUnlocked(this.currentWorld());this.selected=this.buttons().indexOf(play);this.el('p',this.kind==='tower'&&m.endless?this.tr('endlessTower'):this.tr(this.kind+'Help'),card,'arcade-help');if(typeof this.options.onGuide==='function'){const guide=this.button((((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:'Anleitung ansehen',en:'View guide',fr:'Voir le guide',es:'Ver la guía'}))[this.options.language?.()||'de']||'View guide',()=>this.options.onGuide(),card);guide.className='hub-menu-guide';guide.dataset.hubGuideGame=this.kind;}this.el('p',this.tr('menuHint'),card,'arcade-help');this.button(this.tr('hub'),()=>this.exit(),card);}
      else if(m.phase==='paused'){this.el('h2',this.tr('pause'),card);this.button(this.tr('resume'),()=>this.togglePause(),card).className='primary';this.button(this.tr('hub'),()=>this.requestExit(),card);}
      else{if(this.kind==='tower'){const hero=this.el('div',undefined,card,'bonus-result-hero');this.el('div',m.phase==='won'?'✦':'✕',hero,'bonus-result-icon');const copy=this.el('div',undefined,hero);this.el('h2',this.tr(m.phase==='won'?'won':'over'),copy);this.el('p',`${this.tr('score')}: ${m.score} · ${this.tr('best')}: ${this.best}`,copy);const grid=this.el('div',undefined,card,'bonus-result-grid');for(const [value,label] of [[m.wave,this.tr('wave')],[m.kills,this.tr('kills')],[m.built,this.tr('built')],[m.upgrades,this.tr('upgrades')],[m.morphs||0,this.tr('morphs')],[m.lives,this.tr('lives')]]){const stat=this.el('div',undefined,grid,'bonus-result-stat');this.el('strong',String(value),stat);this.el('small',label,stat);}this.el('p',m.morphs?this.tr('morphSummary').replace('{count}',String(m.morphs)).replace('{types}',[...m.fusionTypesUsed].map(id=>m.tr(id)).join(' · ')):this.tr('towerHelpMenu'),card,'arcade-help');}else{this.el('h2',this.tr(m.phase==='won'?'won':'over'),card);this.el('p',`${this.tr('score')}: ${m.score} · ${this.tr('best')}: ${this.best}`,card);const details=this.kind==='prism'?[[m.maxTile,this.tr('highestTile')],[m.moves,this.tr('moves')]]:[[m.height+' m',this.tr('height')],[m.stars,this.tr('stars')]],grid=this.el('div',undefined,card,'bonus-result-grid');grid.style.gridTemplateColumns='repeat(2,minmax(0,1fr))';for(const [value,label] of details){const stat=this.el('div',undefined,grid,'bonus-result-stat');this.el('strong',String(value),stat);this.el('small',label,stat);}}this.live.textContent=this.tr('over')+' · '+m.score;this.button(this.tr('again'),()=>this.start(),card).className='primary';this.button(this.tr('gameMenu'),()=>this.returnToMenu(),card);this.button(this.tr('hub'),()=>this.exit(),card);}
      this.buttons()[this.selected]?.focus();
    }
    secretTap(){const now=performance.now();if(now-this.secretTapAt>1250)this.secretTaps=0;this.secretTapAt=now;this.secretTaps++;if(this.secretTaps>=5){this.secretTaps=0;this.secretUntil=now+5000;this.options.audio?.play('secret');}}
    draw(){const motion=this.options.motion?.()!==false,time=motion?performance.now()/1000:0;this.ctx.save();if(this.kind==='tower')this.ctx.setTransform(this.canvas.width/TD_W,0,0,this.canvas.height/TD_H,0,0);render(this.ctx,this.model,this.kind,time,motion,k=>this.tr(k),this.best);this.ctx.restore();if(this.previewCanvas){const c=this.previewCanvas.getContext('2d');preview(c,this.kind,600,230,time,this.currentWorld().id);if(this.model.phase==='menu'&&performance.now()<this.secretUntil)drawSecretPreview(c,this.kind,time);}}
  }
  const towerText=(key,language='en')=>tdFusionName(key,language)||COPY[language]?.[key]||TOWER_COPY[language]?.[key]||COPY.en[key]||TOWER_COPY.en[key]||key;
  const api={Prism,Cloud,TowerDefense,towerResolution,towerText,View,COPY,WORLDS:CLOUD_WORLDS,PRISM_WORLDS,worldIsUnlocked,worldName:cloudWorldName,render,preview,drawFox:fox,drawSecretPreview,open:(kind,options)=>new View(kind,options)};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.BonusGames=api;
})(typeof window==='object'?window:globalThis);
