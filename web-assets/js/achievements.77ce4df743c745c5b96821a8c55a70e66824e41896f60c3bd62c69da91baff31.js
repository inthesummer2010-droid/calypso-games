/* A compact achievement album. Filtering never changes saved progress. */
(function(root){
  'use strict';
  const iconCatalogue=typeof module==='object'&&module.exports?require('./achievement-icon-catalog.js'):root.HubAchievementIcons;
  const iconArt=typeof module==='object'&&module.exports?require('./achievement-icon-art.js'):root.HubAchievementArt;
  const COLORS={newyork:'#ffd06b',minigolf:'#a6c88c',royal:'#e1c58e',salvage:'#75f3d6',hub:'#f3c675',arena:'#72b4ff',snake:'#7be3a4',breaker:'#b9a4ff',rally:'#71ddd3',orbit:'#ffc783',prism:'#efaddf',cloud:'#9dd7ff',tower:'#a8e580',crystalrun:'#63eedb'};
  const NAMES={royal:'Royal Cards',newyork:'New York Rush',minigolf:'Minigolf Cup',salvage:'Neon Salvage',arena:'Ultimate Arena',snake:'Snake',breaker:'Neon Breaker',rally:'Neon Rally',orbit:'Orbit Dash',prism:'Prism Merge',cloud:'Cloud Hop',tower:'Tower Bastion',crystalrun:'Crystal Run 3D'};
  const COPY=((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{
    de:['Alle Spiele','Übergreifend','Alle','Freigeschaltet','Noch offen','Nächste Ziele','Reihenfolge','Spiel','Status','Sortierung','Zurück','Weiter','Seite','Keine Erfolge für diese Auswahl.','Dein Abzeichenalbum','Erfolge','Erreicht','Offen'],
    en:['All games','Across the hub','All','Unlocked','Still locked','Next goals','Original order','Game','Status','Sort','Previous','Next','Page','No achievements match these filters.','Your badge album','Achievements','Unlocked','Locked'],
    fr:['Tous les jeux','Tout le hub','Tous','Débloqués','À débloquer','Prochains objectifs','Ordre initial','Jeu','Statut','Trier','Précédent','Suivant','Page','Aucun succès ne correspond à ces filtres.','Votre album de badges','Succès','Débloqué','Verrouillé'],
    es:['Todos los juegos','Todo el centro','Todos','Desbloqueados','Pendientes','Próximas metas','Orden original','Juego','Estado','Orden','Anterior','Siguiente','Página','No hay logros para estos filtros.','Tu álbum de insignias','Logros','Desbloqueado','Pendiente']
  });
  function group(a){return iconCatalogue.resolve(a).game;}
  function progress(a,stats){const raw=Number(stats[a.req_key]);return Math.max(0,Math.min(a.req_val,Number.isFinite(raw)?raw:0));}
  function select(list,stats,{game='all',status='all',sort='near'}={}){
    const result=list.filter(a=>(game==='all'||group(a)===game)&&(status==='all'||(progress(a,stats)>=a.req_val)===(status==='done')));
    if(sort==='near')result.sort((a,b)=>{const pa=progress(a,stats)/a.req_val,pb=progress(b,stats)/b.req_val;return Number(pa>=1)-Number(pb>=1)||pb-pa;});
    return result;
  }
  function drawBadge(c,a,done=true,size=96){return iconArt.draw(c,iconCatalogue.resolve(a),done,size);}
  function drawGameBadge(c,game,size=96){const spec=iconCatalogue.resolve({req_key:game+'_games',req_val:1});return iconArt.draw(c,{...spec,status:false},true,size);}
  let preferences={game:'all',status:'all',sort:'near',page:0};
  function render(parent,{list,stats,language='de',translate=x=>x,sound=()=>{}}){
    const words=COPY[language]||COPY.de,t=i=>words[i],doc=parent.ownerDocument||document;
    const stateWords=(((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:['Freigeschaltet','Noch offen'],en:['Unlocked','Still locked'],fr:['Débloqué','À débloquer'],es:['Desbloqueado','Pendiente']}))[language]||['Unlocked','Still locked'];
    const el=(tag,label,host,cls)=>{const n=doc.createElement(tag);if(label!==undefined)n.textContent=label;if(cls)n.className=cls;host?.append(n);return n;};
    if(!doc.getElementById('achievementAlbumStyle')){const style=doc.createElement('style');style.id='achievementAlbumStyle';style.textContent=`
      #infoPanel .achievement-summary{display:flex;gap:20px;align-items:center;padding:18px 22px;background:linear-gradient(110deg,#253b54,#17253b);border:1px solid #566887;border-radius:18px;margin:0 0 20px}
      #infoPanel .achievement-summary strong{font-size:29px;color:#ffe1a2;display:block}#infoPanel .achievement-summary p{margin:0;color:#c6d9e9}
      #infoPanel .achievement-filters{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:16px 0}#infoPanel .achievement-filters label{display:grid;gap:5px;font-size:14px;color:#c4d3e5}#infoPanel .achievement-filters select{width:100%;font-size:16px;min-width:0}
      #infoPanel .achievement-pager{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:14px 0}#infoPanel .achievement-pager span{font-size:15px;color:#bbcede}
      #infoPanel .achievement-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
      #infoPanel section.achievement-card{display:grid;grid-template-columns:76px minmax(0,1fr);gap:14px;padding:18px;margin:0;border-radius:18px;background:linear-gradient(145deg,#1b2b41,#152234);min-width:0;align-content:start}
      #infoPanel .achievement-card.unlocked{border-color:#988659;background:linear-gradient(145deg,#2c3542,#172b34)}#infoPanel .achievement-card canvas{position:static;width:76px;height:76px}#infoPanel .achievement-card h2{font-size:19px;line-height:1.25;margin:5px 0 8px;color:#f2f8ff;overflow-wrap:anywhere}#infoPanel .achievement-card p{font-size:14px;line-height:1.45;margin:0 0 10px}#infoPanel .achievement-card small{font-size:11px;letter-spacing:.05em;color:#aed2e6}#infoPanel .achievement-card progress{width:100%;height:9px;display:block;margin:8px 0}#infoPanel .achievement-progress{grid-column:1/-1;display:flex;flex-direction:column}#infoPanel .achievement-progress span{font-size:12px;color:#b9cdde;display:flex;justify-content:space-between;gap:10px}
      #infoPanel .achievement-card{border-color:#486079}#infoPanel .achievement-card.unlocked{border:2px solid #b5a377;background:linear-gradient(145deg,#273e3b,#192b39)}#infoPanel .achievement-card canvas{width:76px;height:76px;max-width:100%}#infoPanel .achievement-status{display:inline-block;font:700 12px/1.4 system-ui!important;letter-spacing:0!important;color:#c9dceb!important;background:#21354c;border:1px solid #59758b;border-radius:20px;padding:4px 10px;margin:0 0 7px}#infoPanel .unlocked .achievement-status{color:#d6ffe6!important;background:#214437;border-color:#83bca0}#infoPanel .achievement-progress>span{display:flex;justify-content:space-between;gap:10px;font-variant-numeric:tabular-nums}#infoPanel .achievement-legend{font-size:14px;margin:8px 0 16px;color:#cbdcec}
      @media(max-width:680px){#infoPanel .achievement-grid{grid-template-columns:1fr}#infoPanel .achievement-filters{grid-template-columns:1fr}#infoPanel .achievement-summary{padding:16px}#infoPanel .achievement-pager button{padding:8px 12px}#infoPanel section.achievement-card{grid-template-columns:64px minmax(0,1fr);gap:12px}#infoPanel .achievement-card canvas{width:64px;height:64px}}
    `;doc.head.append(style);}
    const done=list.filter(a=>progress(a,stats)>=a.req_val).length,summary=el('div',undefined,parent,'achievement-summary'),medal=el('canvas',undefined,summary);medal.width=medal.height=160;medal.style.position='static';medal.style.width=medal.style.height='80px';medal.setAttribute('aria-hidden','true');iconArt.draw(medal.getContext('2d'),{id:'album-summary',game:'hub',motif:'album',tier:1,detail:'album',status:false},true,160);const summaryText=el('div',undefined,summary);el('p',t(14),summaryText);el('strong',done+' / '+list.length,summaryText);el('p',t(3)+' · '+(list.length?Math.round(done/list.length*100):0)+'%',summaryText);
    el('p',(((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:'Schloss: noch offen. Häkchen: freigeschaltet.',en:'Lock: still locked. Checkmark: unlocked.',fr:'Cadenas : à débloquer. Coche : débloqué.',es:'Candado: pendiente. Marca: desbloqueado.'}))[language]||'Lock: still locked. Checkmark: unlocked.',parent,'achievement-legend');
    const filters=el('div',undefined,parent,'achievement-filters');
    const groups=[['all',t(0)],['hub',t(1)],...Object.entries(NAMES)];
    function choice(key,label,values){const wrap=el('label',label,filters),input=el('select',undefined,wrap);input.setAttribute('aria-label',label);for(const [value,name] of values){const o=el('option',name,input);o.value=value;}input.value=preferences[key];input.addEventListener('change',()=>{preferences={...preferences,[key]:input.value,page:0};sound('toggle');draw();});return input;}
    choice('game',t(7),groups);choice('status',t(8),[['all',t(2)],['done',t(3)],['open',t(4)]]);choice('sort',t(9),[['near',t(5)],['original',t(6)]]);
    const pager=el('div',undefined,parent,'achievement-pager'),prev=el('button','← '+t(10),pager),page=el('span','',pager),next=el('button',t(11)+' →',pager);prev.type=next.type='button';page.setAttribute('role','status');page.setAttribute('aria-live','polite');
    const grid=el('div',undefined,parent,'achievement-grid');
    function draw(){const filtered=select(list,stats,preferences),pages=Math.max(1,Math.ceil(filtered.length/12));preferences.page=Math.min(pages-1,Math.max(0,preferences.page));page.textContent=`${t(12)} ${preferences.page+1} / ${pages} · ${filtered.length} ${t(15)}`;prev.disabled=preferences.page===0;next.disabled=preferences.page>=pages-1;grid.replaceChildren();
      if(!filtered.length)el('p',t(13),grid);
      for(const a of filtered.slice(preferences.page*12,(preferences.page+1)*12)){
        const value=progress(a,stats),unlocked=value>=a.req_val,card=el('section',undefined,grid,'achievement-card'+(unlocked?' unlocked':'')),icon=el('canvas',undefined,card);card.dataset.achievement=a.id;card.dataset.state=unlocked?'unlocked':'locked';icon.width=icon.height=192;icon.dataset.achievementIconId=a.id;icon.dataset.achievementMotif=iconCatalogue.resolve(a).motif;icon.setAttribute('aria-hidden','true');drawBadge(icon.getContext('2d'),a,unlocked,192);
        const body=el('div',undefined,card);el('small',group(a)==='hub'?t(1):NAMES[group(a)],body);el('h2',translate(a.name),body);el('span',stateWords[unlocked?0:1],body,'achievement-status');el('p',translate(a.desc),body);
        const progressBox=el('div',undefined,card,'achievement-progress'),labels=el('span',undefined,progressBox);el('span',`${Math.floor(value)} / ${a.req_val}`,labels);el('span',Math.floor(value/a.req_val*100)+'%',labels);const bar=el('progress',undefined,progressBox);bar.max=a.req_val;bar.value=value;bar.setAttribute('aria-label',translate(a.name));
      }
    }
    prev.addEventListener('click',()=>{if(!prev.disabled){preferences.page--;sound('click');draw();}});next.addEventListener('click',()=>{if(!next.disabled){preferences.page++;sound('click');draw();}});draw();
  }
  const api={group,progress,select,drawBadge,drawGameBadge,render,COLORS,reset(){preferences={game:'all',status:'all',sort:'near',page:0};}};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.HubAchievements=api;
})(typeof window==='object'?window:globalThis);
