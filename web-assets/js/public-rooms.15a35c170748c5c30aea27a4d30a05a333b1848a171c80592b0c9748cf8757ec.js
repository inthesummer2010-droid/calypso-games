/* Public matchmaking uses the existing online room client; browsing is opt-in. */
(function(root,factory){
  const api=factory(root);
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.HubPublicRooms=api;
})(typeof window==='object'?window:globalThis,function(root){
  'use strict';
  const CODE=/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/;
  const GAMES=['rally','snake','tower','minigolf','arena-catch','arena-zombie','arena-boss','salvage'];
  const COPY=((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{
    de:{title:'Öffentlich zusammen spielen',intro:'Finde eine offene Runde oder starte eine neue. Ein Konto ist dafür nicht nötig.',game:'Spiel',capacity:'Gewünschte Plätze',quick:'Schnelle öffentliche Runde',browse:'Öffentliche Räume anzeigen',refresh:'Liste aktualisieren',idle:'Die Liste wird erst nach deinem Klick geladen.',loading:'Offene Räume werden geladen …',empty:'Gerade ist keine passende Runde offen. Starte eine schnelle öffentliche Runde.',failed:'Die Liste konnte nicht geladen werden. Bitte versuche es erneut.',unavailable:'Der Online-Server ist noch nicht verbunden.',ready:'Alle gewünschten Plätze müssen besetzt sein. Danach bestätigen alle „Bereit“.',room:'Raum',free:'frei',join:'Beitreten',count:n=>`${n} offene Runde${n===1?'':'n'}`},
    en:{title:'Play together publicly',intro:'Find an open match or start a new one. No account is needed.',game:'Game',capacity:'Number of seats',quick:'Quick public match',browse:'Show public rooms',refresh:'Refresh list',idle:'The list loads only after you click.',loading:'Loading open rooms …',empty:'No matching room is open right now. Start a quick public match.',failed:'The list could not be loaded. Please try again.',unavailable:'The online server is not connected yet.',ready:'All requested seats must be filled. Everyone then confirms “Ready”.',room:'Room',free:'free',join:'Join',count:n=>`${n} open match${n===1?'':'es'}`},
    fr:{title:'Jouer ensemble en public',intro:'Rejoignez une partie ouverte ou créez-en une. Aucun compte nécessaire.',game:'Jeu',capacity:'Nombre de places',quick:'Partie publique rapide',browse:'Afficher les salons publics',refresh:'Actualiser la liste',idle:'La liste se charge uniquement après votre clic.',loading:'Chargement des salons ouverts …',empty:'Aucun salon correspondant pour le moment. Lancez une partie publique rapide.',failed:'La liste n’a pas pu être chargée. Réessayez.',unavailable:'Le serveur en ligne n’est pas encore connecté.',ready:'Toutes les places choisies doivent être occupées. Ensuite, chaque personne confirme « Prêt ».',room:'Salon',free:'libres',join:'Rejoindre',count:n=>`${n} partie${n===1?'':'s'} ouverte${n===1?'':'s'}`},
    es:{title:'Jugar juntos en público',intro:'Busca una partida abierta o crea una nueva. No necesitas una cuenta.',game:'Juego',capacity:'Número de plazas',quick:'Partida pública rápida',browse:'Mostrar salas públicas',refresh:'Actualizar lista',idle:'La lista se carga solo cuando pulsas el botón.',loading:'Cargando salas abiertas …',empty:'No hay salas disponibles para esta selección. Inicia una partida pública rápida.',failed:'No se pudo cargar la lista. Inténtalo de nuevo.',unavailable:'El servidor en línea aún no está conectado.',ready:'Todas las plazas elegidas deben estar ocupadas. Después, todos confirman « Listo ».',room:'Sala',free:'libres',join:'Unirse',count:n=>`${n} partida${n===1?'':'s'} abierta${n===1?'':'s'}`}
  });
  const FALLBACK={rally:'Neon Rally',snake:'Snake',tower:'Tower Bastion',minigolf:'Minigolf Cup','arena-catch':'Arena · Fangen','arena-zombie':'Arena · Zombie','arena-boss':'Arena · Boss',salvage:'Neon Salvage · Duo'};
  function endpoint(serverUrl){
    const url=new URL(serverUrl);
    if(url.username||url.password||!['ws:','wss:','http:','https:'].includes(url.protocol))throw Error('Invalid room endpoint');
    url.protocol=url.protocol==='wss:'?'https:':url.protocol==='ws:'?'http:':url.protocol;
    url.pathname='/rooms/public';url.search='';url.hash='';return url;
  }
  function validRoom(row,game,capacity){
    return !!row&&typeof row==='object'&&typeof row.code==='string'&&CODE.test(row.code)&&row.game===game&&GAMES.includes(row.game)&&row.capacity===capacity&&Number.isInteger(row.count)&&row.count>=1&&row.count<row.capacity&&Number.isFinite(row.remaining)&&row.remaining>0;
  }
  function render(parent,{view,language='de'}={}){
    const doc=parent?.ownerDocument||root.document,text=COPY[language]||COPY.en;
    if(!parent||!view||!doc)return {dispose(){}};
    if(!doc.getElementById('publicRoomsStyle')){
      const style=doc.createElement('style');style.id='publicRoomsStyle';style.textContent=`
        .public-rooms{margin:22px 0 0;padding:22px;border:1px solid #3e626c;border-radius:22px;background:linear-gradient(135deg,#163440,#102530);box-sizing:border-box;min-width:0;text-align:left}
        .public-rooms h2{margin:0 0 7px;font-size:23px;line-height:1.25;overflow-wrap:anywhere}.public-rooms p{font-size:14px;line-height:1.5;overflow-wrap:anywhere}.public-rooms>p{max-width:70ch;margin:0 0 18px;color:#bfd2d6}
        .public-room-body{display:grid;grid-template-columns:minmax(240px,.85fr) minmax(0,1.3fr);gap:18px;align-items:start}.public-room-controls{padding:16px;border:1px solid #37525d;border-radius:16px;background:#0d222d;min-width:0}.public-room-results{min-width:0;padding:0 2px}
        .public-room-options{display:grid;grid-template-columns:minmax(0,1fr) minmax(94px,.55fr);gap:10px;margin:0 0 14px}.public-room-options label{min-width:0;margin:0;display:grid;gap:7px;font-size:13px;font-weight:700;color:#d6e8eb}
        .public-room-options select{width:100%;min-width:0;max-width:100%;min-height:46px;box-sizing:border-box;padding:9px 10px;font:inherit;color:#effbff;background:#173542;border:1px solid #577b82;border-radius:10px}.public-room-options select:disabled{opacity:.75}
        .public-rooms button{min-height:46px;white-space:normal;overflow-wrap:anywhere;touch-action:manipulation}.public-rooms button:focus-visible,.public-rooms select:focus-visible{outline:3px solid #f9da91;outline-offset:3px}.public-room-actions{display:grid;gap:9px}.public-room-actions button{width:100%;margin:0!important;box-sizing:border-box}.public-room-controls .arcade-help{margin:12px 0 0;font-size:12px;color:#a8c0c7;line-height:1.5}
        .public-room-list{display:grid;gap:10px;margin:10px 0 0}.public-room-list button.public-room-card{display:grid;grid-template-columns:118px minmax(0,1fr) auto;gap:13px;align-items:center;width:100%;max-width:100%;padding:10px!important;border:1px solid #476875;border-radius:15px;background:#17323e;text-align:left;margin:0!important;box-sizing:border-box;color:#effbff}.public-room-list button.public-room-card:hover{background:#1e4350;border-color:#7fb8b6;transform:translateY(-1px)}
        .public-room-art-wrap{width:118px;aspect-ratio:600/230;overflow:hidden;border-radius:9px;background:#0b1b25;min-width:0}.public-room-art{display:block;width:100%;height:100%;object-fit:cover}.public-room-card-copy{display:grid;gap:4px;min-width:0}.public-room-game-name{font-size:15px;line-height:1.25;color:#f4fcff;overflow-wrap:anywhere}.public-room-code{font-size:12px;color:#b6cdd3;line-height:1.35;letter-spacing:.035em;overflow-wrap:anywhere}.public-room-occupancy{display:flex;flex-wrap:wrap;gap:7px;align-items:center;font-size:12px;color:#c7e0e3;line-height:1.4}.public-room-seat-dots{display:inline-flex;gap:3px}.public-room-seat{width:7px;height:7px;border:1px solid #89aeaf;border-radius:50%;box-sizing:border-box}.public-room-seat.occupied{background:#83d9bd;border-color:#83d9bd}.public-room-free{color:#91e3c8}.public-room-join{padding:8px 10px;border-radius:9px;background:#284d58;color:#dcfff2;font-size:12px;font-weight:800;line-height:1.3;overflow-wrap:anywhere}
        .public-room-status{min-height:1.5em;margin:0!important;color:#c9dfdc!important;padding:14px 16px;border:1px dashed #456774;border-radius:13px;background:#112b37}.public-room-status.has-rooms{padding:2px 0 0;border:0;background:none;font-size:13px}.public-room-results:has(.public-room-list:empty){display:flex;flex-direction:column;justify-content:center;min-height:132px}
        @media(max-width:760px){.public-room-body{grid-template-columns:minmax(0,1fr)}.public-room-controls{padding:14px}.public-room-actions{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.public-room-results:has(.public-room-list:empty){min-height:0}.public-rooms{padding:17px}}
        @media(max-width:430px){.public-room-options{grid-template-columns:minmax(0,1fr) minmax(86px,.5fr)}.public-room-actions{grid-template-columns:minmax(0,1fr)}.public-room-list button.public-room-card{grid-template-columns:90px minmax(0,1fr);gap:11px}.public-room-art-wrap{width:90px;aspect-ratio:1.2}.public-room-join{grid-column:1/-1;text-align:center}.public-room-game-name{font-size:14px}.public-rooms{padding:14px}}
        @media(prefers-reduced-motion:reduce){.public-room-list button.public-room-card:hover{transform:none}}
      `;doc.head.append(style);
    }
    const el=(tag,label,host,className)=>{const node=doc.createElement(tag);if(label!==undefined)node.textContent=label;if(className)node.className=className;host?.append(node);return node;};
    const host=el('section',undefined,parent,'public-rooms');el('h2',text.title,host);el('p',text.intro,host);
    const body=el('div',undefined,host,'public-room-body'),controls=el('div',undefined,body,'public-room-controls'),results=el('div',undefined,body,'public-room-results');
    const options=el('div',undefined,controls,'public-room-options'),gameLabel=el('label',text.game,options),game=el('select',undefined,gameLabel),capacityLabel=el('label',text.capacity,options),capacity=el('select',undefined,capacityLabel);
    game.setAttribute('aria-label',text.game);capacity.setAttribute('aria-label',text.capacity);game.dataset.onlineFocus='public-game';capacity.dataset.onlineFocus='public-capacity';
    const modes=typeof view.onlineModes==='function'?view.onlineModes():GAMES.map(id=>[id,FALLBACK[id]]);
    for(const [id,label] of modes){if(!GAMES.includes(id))continue;const option=el('option',label,game);option.value=id;}
    const initial=view.gameChoice||view.publicGame||'rally';game.value=GAMES.includes(initial)?initial:initial==='arena'?'arena-catch':'rally';
    let disposed=false,controller=null,timer=null,generation=0,loaded=false;
    const usable=()=>!disposed&&!view.closed&&!!view.client&&!view.client.joined&&view.connection!=='connecting';
    const actions=el('div',undefined,controls,'public-room-actions');
    function click(label,action){const button=el('button',label,actions);button.type='button';button.addEventListener('click',()=>{if(!usable())return;view.options?.audio?.unlock();view.options?.audio?.play('click');return action();});return button;}
    const quick=click(text.quick,()=>connect('matchmake',{game:game.value,capacity:Number(capacity.value)}));quick.className='primary';quick.dataset.onlineFocus='public-quick';
    const browse=click(text.browse,load),status=el('p',text.idle,results,'public-room-status'),list=el('div',undefined,results,'public-room-list');browse.dataset.onlineFocus='public-browse';status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.setAttribute('aria-atomic','true');
    list.setAttribute('role','list');el('p',text.ready,controls,'arcade-help');
    function clearRequest(){generation++;controller?.abort();controller=null;if(timer!==null)root.clearTimeout(timer);timer=null;}
    function syncCapacity(){const golf=game.value==='minigolf',wanted=golf?Number(view.publicCapacity)||2:2;capacity.replaceChildren();for(const count of golf?[2,3,4]:[2]){const option=el('option',String(count),capacity);option.value=String(count);}capacity.value=String(golf&&[2,3,4].includes(wanted)?wanted:2);capacity.disabled=!golf;view.publicGame=game.value;view.publicCapacity=Number(capacity.value);}
    function selectionChanged(){clearRequest();loaded=false;list.replaceChildren();browse.textContent=text.browse;status.textContent=text.idle;status.className='public-room-status';browse.disabled=!usable();}
    game.addEventListener('change',()=>{
      if(!usable())return;
      syncCapacity();selectionChanged();
      if(typeof view.selectGame==='function')view.selectGame(game.value);
      else {view.gameChoice=view.currentGame=game.value;view.options?.onGameSelect?.(game.value);view.refresh?.();}
    });capacity.addEventListener('change',()=>{if(!usable())return;view.publicCapacity=Number(capacity.value);selectionChanged();});syncCapacity();
    function connect(type,data){
      if(!usable())return;clearRequest();view.error='';view.gameChoice=type==='join'?data.game:game.value;view.currentGame=view.gameChoice;
      if(type==='join'){view.code=data.code;view.client.connect('join',{code:data.code});}
      else view.client.connect('matchmake',{game:data.game,capacity:data.capacity});
    }
    async function load(){
      if(!usable()||!view.config?.serverUrl)return;
      clearRequest();const revision=generation,selectedGame=game.value,selectedCapacity=Number(capacity.value);controller=new root.AbortController();const signal=controller.signal;
      browse.disabled=true;status.textContent=text.loading;status.className='public-room-status';list.replaceChildren();timer=root.setTimeout(()=>controller?.abort(),15000);
      try{
        const url=endpoint(view.config.serverUrl);url.searchParams.set('game',selectedGame);url.searchParams.set('capacity',String(selectedCapacity));
        const response=await root.fetch(url.href,{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal});
        if(!response.ok)throw Error('Unavailable');const data=await response.json();if(!data||!Array.isArray(data.rooms))throw Error('Invalid room list');
        if(disposed||view.closed||revision!==generation)return;
        const seen=new Set(),rooms=data.rooms.slice(0,30).filter(row=>{if(!validRoom(row,selectedGame,selectedCapacity)||seen.has(row.code))return false;seen.add(row.code);return true;});
        loaded=true;browse.textContent=text.refresh;status.textContent=rooms.length?text.count(rooms.length):text.empty;status.className='public-room-status'+(rooms.length?' has-rooms':'');
        for(const room of rooms){
          const row=el('div',undefined,list,'public-room-row');row.setAttribute('role','listitem');
          const description=`${text.room} ${room.code} · ${room.count} / ${room.capacity} · ${room.capacity-room.count} ${text.free} · ${text.join}`;
          const button=el('button',undefined,row,'public-room-card');button.type='button';button.setAttribute('aria-label',description);
          const art=el('span',undefined,button,'public-room-art-wrap');art.setAttribute('aria-hidden','true');
          root.HubOnline?.appendGameArt?.(art,room.game,{className:'public-room-art'});
          const copy=el('span',undefined,button,'public-room-card-copy');el('strong',modes.find(([id])=>id===room.game)?.[1]||FALLBACK[room.game],copy,'public-room-game-name');el('span',`${text.room} ${room.code}`,copy,'public-room-code');
          const occupancy=el('span',undefined,copy,'public-room-occupancy'),dots=el('span',undefined,occupancy,'public-room-seat-dots');dots.setAttribute('aria-hidden','true');
          for(let seat=0;seat<room.capacity;seat++)el('span',undefined,dots,'public-room-seat'+(seat<room.count?' occupied':''));
          el('span',`${room.count} / ${room.capacity}`,occupancy);el('span',`${room.capacity-room.count} ${text.free}`,occupancy,'public-room-free');el('span',text.join,button,'public-room-join');
          button.addEventListener('click',()=>{if(!usable())return;view.options?.audio?.unlock();view.options?.audio?.play('click');connect('join',{code:room.code,game:room.game});});
        }
      }catch{if(!disposed&&!view.closed&&revision===generation)status.textContent=text.failed;}
      finally{if(revision===generation){if(timer!==null)root.clearTimeout(timer);timer=null;controller=null;browse.disabled=!usable();}}
    }
    game.disabled=!usable();capacity.disabled=capacity.disabled||!usable();quick.disabled=browse.disabled=!usable()||!view.config?.serverUrl;if(quick.disabled)status.textContent=text.unavailable;
    return {dispose(){if(disposed)return;disposed=true;clearRequest();},refresh:load,get loaded(){return loaded;}};
  }
  return {render,endpoint,validRoom,COPY};
});
