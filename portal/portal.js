(function(){
  'use strict';
  if(window!==window.top){window.top.location=location.href;return;}

  const PROFILE_KEY='calypso_portal_profile_v1';
  const SOUND_KEY='calypso_portal_sound_v1';
  const THEME_KEY='calypso_portal_theme_v1';
  const catalogApi=window.CalypsoCatalog;
  const rec=window.CalypsoRecommend;
  const state={
    catalog:catalogApi.games,
    stats:{},
    player:{votes:{},plays:{}},
    profile:loadProfile(),
    query:'',
    genre:'All',
    current:null,
    startedAt:0,
    muted:false,
    hubMusic:localStorage.getItem(SOUND_KEY)==='1',
    theme:document.documentElement.dataset.theme==='light'?'light':'dark'
  };

  const $=id=>document.getElementById(id);
  const homeView=$('homeView'), playView=$('playView'), rankView=$('rankView'), featureView=$('featureView');
  const frame=$('gameFrame'), featureFrame=$('featureFrame');
  let hubAudio=null;

  function loadProfile(){
    try{return rec.normalizeProfile(JSON.parse(localStorage.getItem(PROFILE_KEY)||'null'));}
    catch{return rec.emptyProfile();}
  }
  function saveProfile(){localStorage.setItem(PROFILE_KEY,JSON.stringify(state.profile));}
  function gameById(id){return state.catalog.find(g=>g.id===id)||catalogApi.get(id);}
  function statsOf(id){return state.stats[id]||{plays:0,likes:0,dislikes:0,wilson:0.5};}
  function hubStats(){
    try{return JSON.parse(localStorage.getItem('ua_stats')||'{}')||{};}catch{return {};}
  }

  function applyTheme(theme){
    state.theme=theme==='light'?'light':'dark';
    document.documentElement.dataset.theme=state.theme;
    localStorage.setItem(THEME_KEY,state.theme);
    $('themeToggle').textContent=state.theme==='dark'?'Light mode':'Dark mode';
    $('themeToggle').setAttribute('aria-pressed',String(state.theme==='light'));
  }

  function sfx(name){
    if(state.muted)return;
    const audio=new Audio('/audio/sfx/'+name+'.ogg');
    audio.volume=0.45;
    audio.play().catch(()=>{});
  }
  function setHubMusic(on){
    state.hubMusic=!!on;
    localStorage.setItem(SOUND_KEY,on?'1':'0');
    $('hubSound').setAttribute('aria-pressed',String(on));
    if(!hubAudio){hubAudio=new Audio('/audio/music/01_calypso_hub_theme.ogg');hubAudio.loop=true;hubAudio.volume=0.28;}
    if(on&&!state.muted)hubAudio.play().catch(()=>{});
    else hubAudio.pause();
  }

  async function api(path,options){
    const res=await fetch(path,Object.assign({credentials:'same-origin',headers:{'Content-Type':'application/json'}},options||{}));
    if(!res.ok)throw new Error('request_failed');
    return res.json();
  }

  function mergedProfile(){
    const profile=rec.normalizeProfile(state.profile);
    for(const [id,vote] of Object.entries(state.player.votes||{}))profile.votes[id]=vote;
    for(const [id,row] of Object.entries(state.player.plays||{})){
      const local=profile.plays[id]||{count:0,durationMs:0,lastAt:0};
      profile.plays[id]={count:Math.max(local.count,row.plays||0),durationMs:Math.max(local.durationMs,row.durationMs||0),lastAt:Math.max(local.lastAt,row.lastAt||0)};
    }
    return profile;
  }

  function ranked(current){
    return rec.rank(state.catalog,{profile:mergedProfile(),stats:state.stats,current,seed:Date.now()/864e5|0});
  }

  function tile(game,compact,size){
    const a=document.createElement('a');
    a.href='/play/'+game.id;
    a.className=compact?'side-tile':'tile'+(size?' '+size:'');
    a.dataset.game=game.id;
    a.innerHTML='<img src="'+game.cover+'" alt="'+game.title+'"><span>'+game.title+'</span>';
    a.addEventListener('mouseenter',()=>sfx('ui_hover'));
    a.addEventListener('click',e=>{
      if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
      e.preventDefault();
      sfx('ui_click');
      openGame(game.id);
    });
    return a;
  }
  function tileSize(index){
    if(index===0)return 'hero';
    if(index===1||index===2||index===5)return 'wide';
    return 'std';
  }

  function renderHome(){
    const q=state.query.trim().toLowerCase();
    const filtered=state.catalog.filter(game=>{
      const genreOk=state.genre==='All'||game.genre===state.genre;
      const text=(game.title+' '+game.genre+' '+game.tags.join(' ')+' '+game.blurb).toLowerCase();
      return genreOk&&(!q||text.includes(q));
    });
    const recs=ranked().map(row=>row.game).filter(game=>filtered.includes(game));
    fillBento($('forYou'),(recs.length?recs:filtered).slice(0,14));
    const trending=[...filtered].sort((a,b)=>(statsOf(b.id).wilson-statsOf(a.id).wilson)||(statsOf(b.id).plays-statsOf(a.id).plays)).slice(0,10);
    fillBento($('trending'),trending);
    const classics=filtered.filter(game=>game.kind==='hub'||game.tags.includes('multiplayer'));
    fillBento($('classics'),classics);
    const recent=mergedProfile().recent.map(gameById).filter(Boolean);
    $('recentSection').classList.toggle('hidden',recent.length===0);
    fill($('recent'),recent.slice(0,10),false);
    $('genres').replaceChildren(...['All',...catalogApi.genres].map(name=>{
      const b=document.createElement('button');
      b.type='button';b.className='pill'+(state.genre===name?' active':'');b.textContent=name;
      b.addEventListener('click',()=>{state.genre=name;sfx('ui_click');renderHome();});
      return b;
    }));
    const shelves=document.createElement('div');
    shelves.className='genre-shelves';
    const genreNames=state.genre==='All'?catalogApi.genres:[state.genre];
    for(const genre of genreNames){
      const games=filtered.filter(game=>game.genre===genre);
      if(!games.length)continue;
      const block=document.createElement('section');
      block.className='genre-shelf';
      const title=document.createElement('h3');
      title.textContent=genre;
      const row=document.createElement('div');
      row.className='shelf';
      fill(row,games,false);
      block.append(title,row);
      shelves.append(block);
    }
    $('genreShelves').replaceChildren(shelves);
    fillBento($('discover'),filtered);
  }

  function fill(node,games,compact){
    node.replaceChildren(...games.map(game=>tile(game,compact)));
  }
  function fillBento(node,games){
    node.replaceChildren(...games.map((game,index)=>tile(game,false,tileSize(index))));
  }

  function renderPlay(game){
    const recs=ranked(game.id).map(row=>row.game);
    fill($('leftTiles'),recs.slice(0,6),true);
    fill($('rightTiles'),recs.slice(6,12),true);
    fillBento($('bottomTiles'),recs.slice(0,16));
    $('playIcon').src=game.cover;
    $('playTitle').textContent=game.title;
    const s=statsOf(game.id);
    $('playMeta').textContent=game.genre+' · '+game.blurb;
    $('onlineGameBtn').hidden=game.id!=='schrottflitzer';
    $('likeCount').textContent=s.likes;
    $('dislikeCount').textContent=s.dislikes;
    const vote=mergedProfile().votes[game.id]||null;
    $('likeBtn').setAttribute('aria-pressed',String(vote==='like'));
    $('dislikeBtn').setAttribute('aria-pressed',String(vote==='dislike'));
    document.title=game.title+' · Calypso Arcade';
  }

  function show(view){
    homeView.classList.toggle('hidden',view!=='home');
    playView.classList.toggle('hidden',view!=='play');
    rankView.classList.toggle('hidden',view!=='rankings');
    featureView.classList.toggle('hidden',view!=='feature');
    document.querySelectorAll('[data-nav]').forEach(el=>{
      const nav=el.dataset.nav;
      const active=(view==='home'&&nav==='home')||(view==='rankings'&&nav==='rankings')||(view==='feature'&&((nav==='lobby'&&location.pathname.startsWith('/lobby'))||(nav==='profile'&&location.pathname.startsWith('/profile'))||(nav==='achievements'&&location.pathname.startsWith('/achievements'))));
      if(el.classList.contains('chip'))el.classList.toggle('active',!!active);
    });
  }

  async function openGame(id,push=true){
    const game=gameById(id);if(!game)return goHome();
    if(state.current&&state.current!==id)await finishPlay();
    state.current=id;state.startedAt=Date.now();
    show('play');
    renderPlay(game);
    frame.src=game.playUrl;
    featureFrame.src='about:blank';
    sfx('start');
    state.profile=rec.recordPlay(state.profile,id,0);
    saveProfile();
    api('/api/portal/play',{method:'POST',body:JSON.stringify({game:id,durationMs:0,countPlay:true})}).then(data=>{
      state.stats[id]=data.stats;renderPlay(game);
    }).catch(()=>{});
    if(push)history.pushState({view:'play',id},'', '/play/'+id);
  }

  async function finishPlay(){
    if(!state.current)return;
    const duration=Math.max(0,Date.now()-state.startedAt);
    const id=state.current;
    const row=state.profile.plays[id]||{count:1,durationMs:0,lastAt:Date.now()};
    row.durationMs+=duration;row.lastAt=Date.now();
    state.profile.plays[id]=row;state.profile.updatedAt=Date.now();
    saveProfile();
    try{await api('/api/portal/play',{method:'POST',body:JSON.stringify({game:id,durationMs:duration,countPlay:false})});}catch{}
  }

  async function goHome(push=true){
    await finishPlay();
    state.current=null;frame.src='about:blank';featureFrame.src='about:blank';
    show('home');renderHome();
    document.title='Calypso Arcade';
    if(push)history.pushState({view:'home'},'', '/');
  }

  async function goRankings(push=true){
    await finishPlay();
    state.current=null;frame.src='about:blank';featureFrame.src='about:blank';
    show('rankings');
    document.title='Rankings · Calypso Arcade';
    if(push)history.pushState({view:'rankings'},'', '/rankings');
    try{
      const data=await api('/api/portal/rankings');
      $('topRated').replaceChildren(table(['#','Game','Wilson','Likes','Dislikes'],data.topRated.map((g,i)=>[i+1,g.title,Math.round(g.wilson*100)+'%',g.likes,g.dislikes])));
      $('mostPlayed').replaceChildren(table(['#','Game','Plays','Likes'],data.mostPlayed.map((g,i)=>[i+1,g.title,g.plays,g.likes])));
      if(!data.highScores.length)$('highScores').innerHTML='<p class="muted">High scores appear here when public account rankings are available. Portal play counts still rank every game above.</p>';
      else $('highScores').replaceChildren(table(['#','Player','Game','Score'],data.highScores.map(row=>[row.rank,row.name,row.game,row.value])));
    }catch{
      $('topRated').innerHTML='<p class="muted">Rankings are temporarily unavailable.</p>';
    }
  }

  function featureStats(){
    const stats=hubStats();
    const rounds=Number(stats.hub_rounds)||0;
    const weekly=Number(stats.weekly_challenges)||0;
    const quests=Number(stats.quest_completions)||0;
    const salvage=Object.values(stats.salvage_challenges?.records||{}).filter(row=>row&&row.completions>0).length;
    $('featureStats').replaceChildren(...[
      ['Rounds',rounds],
      ['Weekly challenges',weekly],
      ['Arcade quests',quests],
      ['Salvage missions',salvage]
    ].map(([label,value])=>{
      const card=document.createElement('div');
      card.className='stat-card';
      card.innerHTML='<small>'+label+'</small><strong>'+value+'</strong>';
      return card;
    }));
  }

  function waitForHub(win,tries=40){
    return new Promise(resolve=>{
      const tick=()=>{
        try{if(win.HubActions){resolve(win.HubActions);return;}}catch{}
        if(--tries<=0){resolve(null);return;}
        setTimeout(tick,150);
      };
      tick();
    });
  }

  async function openFeature(kind,push=true){
    await finishPlay();
    state.current=null;frame.src='about:blank';
    show('feature');
    featureStats();
    const copy={
      profile:{title:'Account & Profile',lead:'Sign in, edit your profile, and manage friends without leaving Calypso Arcade.',src:'/hub',open:actions=>actions.openAccount?.('profile')||actions.info?.('PROFILE')},
      lobby:{title:'Online Multiplayer',lead:'Create a room, invite friends, or join a public match. Schrottflitzer online uses the same Calypso server.',src:'/online',open:null},
      achievements:{title:'Achievements, Challenges & Badges',lead:'Weekly challenges, arcade quests, badges, and Neon Salvage missions stay connected to your Calypso progress.',src:'/hub',open:actions=>actions.info?.('ACHIEVEMENTS')}
    }[kind];
    if(!copy)return goHome();
    $('featureTitle').textContent=copy.title;
    $('featureLead').textContent=copy.lead;
    document.title=copy.title+' · Calypso Arcade';
    featureFrame.src=copy.src;
    $('lobbyExtras').hidden=kind!=='lobby';
    if(copy.open){
      featureFrame.onload=async()=>{
        const actions=await waitForHub(featureFrame.contentWindow);
        try{copy.open(actions||{});}catch{}
      };
    }else featureFrame.onload=null;
    const path=kind==='lobby'?'/lobby':kind==='profile'?'/profile':'/achievements';
    if(push)history.pushState({view:'feature',kind},'', path);
  }

  function table(headers,rows){
    const el=document.createElement('table');el.className='rank-table';
    el.innerHTML='<thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+
      rows.map(cols=>'<tr>'+cols.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody>';
    return el;
  }

  async function vote(kind){
    if(!state.current)return;
    const current=mergedProfile().votes[state.current]||null;
    const next=current===kind?null:kind;
    state.profile=rec.recordVote(state.profile,state.current,next);
    saveProfile();
    sfx(next==='like'?'like':next==='dislike'?'dislike':'ui_back');
    try{
      const data=await api('/api/portal/vote',{method:'POST',body:JSON.stringify({game:state.current,vote:next})});
      state.stats[state.current]=data.stats;
      state.player.votes[state.current]=data.vote;
    }catch{}
    renderPlay(gameById(state.current));
  }

  function muteFrame(muted){
    try{
      const doc=frame.contentDocument;if(!doc)return;
      doc.querySelectorAll('audio,video').forEach(el=>{el.muted=muted;});
    }catch{}
  }
  function fitFrame(){
    try{
      const doc=frame.contentDocument;if(!doc||!doc.head)return;
      let style=doc.getElementById('calypso-portal-fit');
      if(!style){
        style=doc.createElement('style');
        style.id='calypso-portal-fit';
        style.textContent='html,body{width:100%!important;height:100%!important;margin:0!important;overflow:hidden!important;background:#071018!important}canvas{max-width:100%!important;max-height:100%!important}body>canvas,#gameCanvas,.sf,.royal-hub-view,.schrottflitzer-hub-view{width:100%!important;height:100%!important}';
        doc.head.appendChild(style);
      }
      frame.contentWindow.dispatchEvent(new Event('resize'));
      frame.contentWindow.focus();
    }catch{}
  }
  function fullscreenElement(){
    return document.fullscreenElement||document.webkitFullscreenElement||document.msFullscreenElement||null;
  }
  function requestFs(el){
    const req=el.requestFullscreen||el.webkitRequestFullscreen||el.msRequestFullscreen;
    if(!req)return Promise.reject(new Error('fullscreen_unavailable'));
    return Promise.resolve(req.call(el));
  }
  function exitFs(){
    const exit=document.exitFullscreen||document.webkitExitFullscreen||document.msExitFullscreen;
    if(!exit)return Promise.resolve();
    return Promise.resolve(exit.call(document));
  }
  function setExpanded(on,mode){
    document.body.classList.toggle('theater',!!on&&mode==='theater');
    document.body.classList.toggle('is-fullscreen',!!on);
    $('exitFullBtn').hidden=!on;
    $('fullBtn').textContent=on&&mode!=='theater'?'Exit Fullscreen':'Fullscreen';
    $('theaterBtn').textContent=on&&mode==='theater'?'Exit Theater':'Theater';
    fitFrame();
  }
  async function toggleFullscreen(){
    const stage=$('stage');
    if(fullscreenElement()||document.body.classList.contains('theater')){
      document.body.classList.remove('theater');
      if(fullscreenElement())await exitFs().catch(()=>{});
      setExpanded(false);
      return;
    }
    try{
      await requestFs(stage);
      setExpanded(true,'fullscreen');
    }catch{
      setExpanded(true,'theater');
    }
  }
  function toggleTheater(){
    if(document.body.classList.contains('theater')||fullscreenElement()){
      document.body.classList.remove('theater');
      if(fullscreenElement())exitFs().catch(()=>{});
      setExpanded(false);
      return;
    }
    setExpanded(true,'theater');
  }

  function route(){
    const path=location.pathname.replace(/\/$/,'')||'/';
    if(path==='/rankings')return goRankings(false);
    if(path==='/profile')return openFeature('profile',false);
    if(path==='/lobby')return openFeature('lobby',false);
    if(path==='/achievements')return openFeature('achievements',false);
    const play=path.match(/^\/play\/([a-z0-9-]+)$/);
    if(play)return openGame(play[1],false);
    return goHome(false);
  }

  $('search').addEventListener('input',e=>{state.query=e.target.value;if(!homeView.classList.contains('hidden'))renderHome();});
  document.querySelectorAll('[data-nav]').forEach(el=>el.addEventListener('click',e=>{
    if(el.tagName==='A'&&(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey))return;
    e.preventDefault();
    sfx('ui_click');
    const nav=el.dataset.nav;
    if(nav==='rankings')goRankings();
    else if(nav==='lobby'||nav==='profile'||nav==='achievements')openFeature(nav);
    else goHome();
  }));
  $('likeBtn').addEventListener('click',()=>vote('like'));
  $('dislikeBtn').addEventListener('click',()=>vote('dislike'));
  $('backBtn').addEventListener('click',()=>{sfx('ui_back');goHome();});
  $('onlineGameBtn').addEventListener('click',()=>{
    sfx('ui_click');
    const tryOpen=()=>{
      try{
        const doc=frame.contentDocument;
        const btn=doc&&doc.querySelector('.sf-online-open');
        if(btn){btn.click();return true;}
      }catch{}
      return false;
    };
    if(!tryOpen()){
      frame.src='/spiele/schrottflitzer';
      let tries=40;const timer=setInterval(()=>{if(tryOpen()||--tries<=0)clearInterval(timer);},200);
    }
  });
  $('fullBtn').addEventListener('click',()=>{sfx('ui_click');toggleFullscreen();});
  $('theaterBtn').addEventListener('click',()=>{sfx('ui_click');toggleTheater();});
  $('exitFullBtn').addEventListener('click',()=>{sfx('ui_back');toggleFullscreen();});
  document.addEventListener('fullscreenchange',()=>{if(!fullscreenElement()&&!document.body.classList.contains('theater'))setExpanded(false);else if(fullscreenElement())setExpanded(true,'fullscreen');});
  document.addEventListener('webkitfullscreenchange',()=>{if(!fullscreenElement()&&!document.body.classList.contains('theater'))setExpanded(false);});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(fullscreenElement()||document.body.classList.contains('theater'))){document.body.classList.remove('theater');if(fullscreenElement())exitFs().catch(()=>{});setExpanded(false);}});
  window.addEventListener('resize',()=>fitFrame());
  $('muteBtn').addEventListener('click',()=>{
    state.muted=!state.muted;
    $('muteBtn').textContent=state.muted?'Muted':'Sound';
    if(hubAudio)hubAudio.muted=state.muted;
    muteFrame(state.muted);
  });
  $('hubSound').addEventListener('click',()=>{sfx('ui_click');setHubMusic(!state.hubMusic);});
  $('themeToggle').addEventListener('click',()=>{sfx('ui_click');applyTheme(state.theme==='dark'?'light':'dark');});
  $('schrottOnlineBtn').addEventListener('click',()=>{sfx('ui_click');openGame('schrottflitzer');setTimeout(()=>$('onlineGameBtn').click(),800);});
  window.addEventListener('popstate',route);
  window.addEventListener('pagehide',()=>{finishPlay();});
  frame.addEventListener('load',()=>{muteFrame(state.muted);fitFrame();try{frame.contentWindow.focus();}catch{}});
  frame.addEventListener('pointerdown',()=>{try{frame.contentWindow.focus();}catch{}});
  window.addEventListener('keydown',e=>{
    if(playView.classList.contains('hidden'))return;
    if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key) && document.activeElement!==frame){
      try{frame.contentWindow.focus();}catch{}
    }
  });

  applyTheme(state.theme);
  api('/api/portal/bootstrap').then(data=>{
    state.catalog=data.catalog;state.stats=data.stats;state.player=data.player||{votes:{},plays:{}};
    route();
  }).catch(()=>route());
  setHubMusic(state.hubMusic);
})();
