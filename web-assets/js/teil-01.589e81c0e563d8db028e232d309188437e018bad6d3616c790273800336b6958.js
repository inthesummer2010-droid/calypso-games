// Reloadable game and online selection links use the same document. No game or
// room session state is stored in the selection URLs.
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports={createHubNavigation:factory};
  else root.HubNavigation=factory(root);
})(typeof window==='object'?window:globalThis,function(env){
  'use strict';
  const titles={arena:'Ultimate Arena',snake:'Snake',breaker:'Neon Breaker',rally:'Neon Rally',orbit:'Orbit Dash',salvage:'Neon Salvage',prism:'Prism Merge',cloud:'Cloud Hop',tower:'Tower Bastion',crystalrun:'Crystal Run 3D',newyork:'New York Rush',minigolf:'Minigolf Cup',royal:'Royal Cards',schrottflitzer:'Schrottflitzer'};
  const onlineModes=Object.freeze(['rally','snake','tower','minigolf','arena-catch','arena-zombie','arena-boss','salvage']);
  const onlineTitles={rally:'Neon Rally',snake:'Snake',tower:'Tower Bastion · Koop',minigolf:'Minigolf Cup','arena-catch':'Arena: Fangen','arena-zombie':'Arena: Zombie-Koop','arena-boss':'Arena: Bosskampf',salvage:'Neon Salvage · Duo'};
  titles.online='Online spielen';for(const mode of onlineModes)titles['online/'+mode]=onlineTitles[mode]+' · Online';
  const valid=id=>Object.prototype.hasOwnProperty.call(titles,id);
  const isOnline=id=>id==='online'||typeof id==='string'&&id.startsWith('online/')&&valid(id);
  const onlineGame=id=>isOnline(id)&&id!=='online'?id.slice(7):null;
  const key='ua_navigation';let enabled=true,callbacks={},started=false,applying=false,current=null,index=0,currentURL='',pending=null,restoring=false;
  try{const saved=JSON.parse(env.HubStorage?.getItem(key)||'null');if(typeof saved?.directLinks==='boolean')enabled=saved.directLinks;}catch{}
  function url(){try{return new URL(env.location.href);}catch{return new URL('file:///index.html');}}
  function parse(value=url()){
    try{if(!(value instanceof URL))value=new URL(value,url());}catch{return null;}
    // Invitations are handled by the room client. They take precedence over
    // selection hints and retain their code and URL until the room is left.
    const code='[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}';
    if(new RegExp('^/room/'+code+'/?$','i').test(value.pathname)||new RegExp('^'+code+'$','i').test(value.searchParams.get('room')||'')||new RegExp('^#room='+code+'$','i').test(value.hash))return null;
    if(/^\/online(?:\/|$)/.test(value.pathname)){
      const route=value.pathname.replace(/^\//,'').replace(/\/$/,'');return isOnline(route)?route:null;
    }
    if(/^\/spiele\//.test(value.pathname)){
      const id=value.pathname.match(/^\/spiele\/([a-z]+)\/?$/)?.[1];return valid(id)&&!isOnline(id)?id:null;
    }
    if(value.searchParams.has('online')){
      const mode=value.searchParams.get('online'),route=mode==='1'?'online':'online/'+mode;return isOnline(route)?route:null;
    }
    const id=value.searchParams.get('game');return valid(id)&&!isOnline(id)?id:null;
  }
  function href(id){
    const target=url();target.hash='';target.search='';
    // Standalone downloads retain their filename; the online server has clean paths.
    if(target.protocol==='file:'||(!/^\/(?:index\.html|impressum|datenschutz|legal|privacy|spiele\/[a-z]+\/?|online(?:\/[a-z-]+)?\/?|room\/[A-Za-z0-9]+\/?)?$/.test(target.pathname))){
      if(isOnline(id))target.searchParams.set('online',onlineGame(id)||'1');
      else if(valid(id))target.searchParams.set('game',id);
    }else target.pathname=isOnline(id)?'/'+id:valid(id)?'/spiele/'+id:'/';
    return target.href;
  }
  function persist(){try{env.HubStorage?.setItem(key,JSON.stringify({directLinks:enabled}));}catch{}}
  const onlineLabel={
    de:{hub:'Spiele-Hub',online:'Online spielen',tower:'Tower Bastion · Koop','arena-catch':'Arena: Fangen','arena-zombie':'Arena: Zombie-Koop','arena-boss':'Arena: Bosskampf',salvage:'Neon Salvage · Duo'},
    en:{hub:'Game hub',online:'Play online',tower:'Tower Bastion · Co-op','arena-catch':'Arena: Tag','arena-zombie':'Arena: Zombie co-op','arena-boss':'Arena: Boss fight',salvage:'Neon Salvage · Duo'},
    fr:{hub:'Hub des jeux',online:'Jouer en ligne',tower:'Tower Bastion · Coop','arena-catch':'Arène : poursuite','arena-zombie':'Arène : coop zombies','arena-boss':'Arène : combat de boss',salvage:'Neon Salvage · Duo'},
    es:{hub:'Centro de juegos',online:'Jugar en línea',tower:'Tower Bastion · Cooperativo','arena-catch':'Arena: persecución','arena-zombie':'Arena: coop zombis','arena-boss':'Arena: combate de jefe',salvage:'Neon Salvage · Dúo'}
  };
  function pageTitle(id){
    const pack=onlineLabel[env.HubI18n?.language]||onlineLabel.en;
    if(!id)return 'Calypso Arcade · '+pack.hub;
    if(id==='online')return pack.online+' · Calypso Arcade';
    if(String(id).startsWith('online/')){const mode=id.slice(7),name=pack[mode]||onlineTitles[mode]||titles[mode]||mode;return name+' · Online · Calypso Arcade';}
    return (titles[id]||id)+' · Calypso Arcade';
  }
  function setTitle(){if(env.document)env.document.title=pageTitle(valid(current)?current:null);}
  function write(replace=false){
    const target=href(enabled?current:null),value={hubRoute:{v:1,index,game:current}};
    try{env.history?.[replace?'replaceState':'pushState'](value,'',target);currentURL=target;}catch{currentURL=url().href;}
    setTitle();
  }
  function observe(game){
    if(game!==null&&!valid(game))return;
    if(game===current)return;
    current=game;setTitle();if(!started||applying)return;
    if(enabled){index++;write();}else write(true);
  }
  function apply(game){
    applying=true;
    try{callbacks.leave?.();if(isOnline(game))callbacks.openOnline?.(onlineGame(game));else if(valid(game))callbacks.open?.(game);else callbacks.hub?.();current=valid(game)?game:null;}
    finally{applying=false;setTitle();}
  }
  function pop(event){
    if(restoring){restoring=false;return;}
    const target=parse(),destination=url().href,targetIndex=event?.state?.hubRoute?.index;
    if(target===current)return;
    if(pending){pending.target=target;pending.destination=destination;pending.index=targetIndex;return;}
    const accept=()=>{currentURL=destination;if(Number.isInteger(targetIndex))index=targetIndex;apply(target);if(!enabled)write(true);};
    if(!callbacks.active?.()){accept();return;}
    callbacks.pause?.();pending={target,destination,index:targetIndex};
    callbacks.confirm?.(approved=>{
      const choice=pending;pending=null;if(!choice)return;
      if(approved){currentURL=choice.destination;if(Number.isInteger(choice.index))index=choice.index;apply(choice.target);if(!enabled)write(true);}
      else if(Number.isInteger(choice.index)&&choice.index!==index&&env.history?.go){restoring=true;env.history.go(index-choice.index);}
      else{try{env.history?.replaceState({hubRoute:{v:1,index,game:current}},'',currentURL);}catch{}setTitle();}
    });
  }
  // Reuse the existing leave/pause/confirmation boundary for in-page game cards.
  function select(id){
    if(!valid(id)||pending||id===current)return false;
    const commit=target=>{apply(target);if(enabled)index++;write(!enabled);};
    if(callbacks.active?.()){
      callbacks.pause?.();pending={target:id};
      callbacks.confirm?.(approved=>{const choice=pending;pending=null;if(!choice)return;
        if(approved){if(choice.destination){currentURL=choice.destination;if(Number.isInteger(choice.index))index=choice.index;apply(choice.target);if(!enabled)write(true);}else commit(choice.target);}
        else if(choice.destination){if(Number.isInteger(choice.index)&&choice.index!==index&&env.history?.go){restoring=true;env.history.go(index-choice.index);}else{try{env.history?.replaceState({hubRoute:{v:1,index,game:current}},'',currentURL);}catch{}setTitle();}}
      });
    }else commit(id);
    return true;
  }
  const api={select,titles,onlineModes,isOnline,onlineGame,valid,parse,href,observe,persist,
    configure(value){callbacks=value||{};},
    start(){if(started)return;started=true;const initial=parse();currentURL=url().href;const restored=env.history?.state?.hubRoute;if(restored?.v===1&&Number.isSafeInteger(restored.index)&&restored.index>=0)index=restored.index;try{env.history?.replaceState({hubRoute:{v:1,index,game:initial}},'',currentURL);}catch{}
      if(initial){apply(initial);if(!enabled)write(true);}else setTitle();},
    get enabled(){return enabled;},get current(){return current;},get pending(){return !!pending;},
    setEnabled(value){enabled=!!value;persist();if(started)write(true);env.dispatchEvent?.(new env.Event('hub-navigation-change'));return enabled;},
    reset(){enabled=true;persist();if(started)write(true);env.dispatchEvent?.(new env.Event('hub-navigation-change'));},
    follow(event,id,action){if(event?.button>0||event?.ctrlKey||event?.metaKey||event?.shiftKey||event?.altKey)return false;event?.preventDefault?.();action();return true;}
  };
  env.addEventListener?.('hub-language',()=>{if(started)setTitle();});
  env.addEventListener?.('popstate',pop);return api;
});
