/* New York Rush: responsive interface for the shared 3D world and renderer. */
(function (root) {
  'use strict';
  const World = root.NYRushWorld || (typeof require === 'function' ? require('./ny-rush-world.js') : null);
  const Graphics = root.NYRush3D || (typeof require === 'function' ? require('./ny-rush-3d.js') : null);
  const Square = root.NYTimesSquare || (typeof require === 'function' ? require('./ny-times-square.js') : null);
  const COPY = ((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{
    de: {tag:'DEIN WEG DURCH DIE STADT',desc:'Um die Ecke, unter die Straße, mitten durch New York.',start:'Lauf starten',again:'Neuer Lauf',back:'Zum Hub',pause:'Pause',resume:'Weiterlaufen',paused:'Eine kleine Verschnaufpause.',over:'Dein Lauf durch New York',best:'Rekord',score:'Punkte',stars:'Sterne',distance:'Strecke',lives:'Leben',turns:'Abbiegungen',stations:'U-Bahn-Besuche',streets:'Straßen & Kreuzungen',metro:'Station & Tunnel',moves:'Springen & Rutschen',help:'So steuerst du',closeHelp:'Anleitung schließen',hint:'A/D oder ←/→: Spur wechseln · W/↑/Leertaste: springen · S/↓: rutschen',routeHint:'An Kreuzungen: ← links · ↑ geradeaus · → rechts · ↓ in die U-Bahn',swipeHint:'Wische in die gewünschte Richtung oder nutze die vier Tasten unten.',padHint:'Controller: Stick oder Steuerkreuz · A: springen · B: rutschen · Start: Pause',jump:'Springen',slide:'Rutschen',left:'Links',right:'Rechts',straight:'Geradeaus',subway:'U-Bahn',junction:'Wohin geht’s?',approach:'Kreuzung voraus',chosen:'Gewählt',surface:'{district} · NEW YORK',underground:'{station} · UNTER DER STADT',descent:'NÄCHSTER HALT: {station}',ascent:'ZURÜCK AUF DIE STRASSE',safe:'Goldene Sterne sammeln. Taxis ausweichen, orange Absperrungen überspringen, unter blauen Schildern rutschen.',webgl:'Die 3D-Grafik konnte nicht gestartet werden. Aktiviere Hardwarebeschleunigung im Browser oder verwende einen Browser mit WebGL.',music:'Musik',on:'An',off:'Aus',end:'Lauf beenden?',endDesc:'Du kehrst zum Hub zurück. Der bisherige Lauf wird gespeichert.',cancel:'Weiterspielen',finish:'Zum Hub zurück',hit:'Treffer – ein Herz verloren · kurz geschützt',pickup:'Stern gesammelt',routeTitle:'Jede Kreuzung ist deine Entscheidung.',routeDesc:'Biege links oder rechts ab. Der U-Bahn-Weg führt über Treppen in die Station und durch den Tunnel zurück in die Stadt.'},
    en: {tag:'YOUR WAY THROUGH THE CITY',desc:'Around the corner, below the street, through the heart of New York.',start:'Start running',again:'Another run',back:'Back to hub',pause:'Pause',resume:'Keep running',paused:'Take a breather.',over:'Your run through New York',best:'Best',score:'Score',stars:'Stars',distance:'Distance',lives:'Lives',turns:'Turns',stations:'Subway visits',streets:'Streets & intersections',metro:'Station & tunnel',moves:'Jump & slide',help:'How to play',closeHelp:'Close guide',hint:'A/D or ←/→: change lane · W/↑/Space: jump · S/↓: slide',routeHint:'At intersections: ← left · ↑ straight · → right · ↓ enter subway',swipeHint:'Swipe in the direction you want or use the four buttons below.',padHint:'Controller: stick or D-pad · A: jump · B: slide · Start: pause',jump:'Jump',slide:'Slide',left:'Left',right:'Right',straight:'Straight',subway:'Subway',junction:'Where next?',approach:'Intersection ahead',chosen:'Selected',surface:'{district} · NEW YORK',underground:'{station} · BELOW THE CITY',descent:'NEXT STOP: {station}',ascent:'BACK TO THE STREET',safe:'Collect gold stars. Dodge taxis, jump orange barriers and slide under blue signs.',webgl:'The 3D graphics could not start. Enable browser hardware acceleration or use a browser with WebGL.',music:'Music',on:'On',off:'Off',end:'End this run?',endDesc:'You will return to the hub. This run will be saved.',cancel:'Keep playing',finish:'Return to hub',hit:'Hit – one heart lost · briefly protected',pickup:'Star collected',routeTitle:'Every intersection is your choice.',routeDesc:'Turn left or right. The subway route takes you down the stairs, through a station and tunnel, and back to the city.'},
    fr: {tag:'VOTRE CHEMIN À TRAVERS LA VILLE',desc:'Au coin de la rue, sous le bitume, au cœur de New York.',start:'Lancer la course',again:'Nouvelle course',back:'Retour au hub',pause:'Pause',resume:'Continuer',paused:'Une petite pause.',over:'Votre course dans New York',best:'Record',score:'Score',stars:'Étoiles',distance:'Distance',lives:'Vies',turns:'Virages',stations:'Visites du métro',streets:'Rues & carrefours',metro:'Station & tunnel',moves:'Sauter & glisser',help:'Comment jouer',closeHelp:'Fermer le guide',hint:'A/D ou ←/→ : voie · W/↑/Espace : sauter · S/↓ : glisser',routeHint:'Au carrefour : ← gauche · ↑ tout droit · → droite · ↓ métro',swipeHint:'Glissez dans la direction souhaitée ou utilisez les quatre boutons.',padHint:'Manette : stick ou croix · A : sauter · B : glisser · Start : pause',jump:'Sauter',slide:'Glisser',left:'Gauche',right:'Droite',straight:'Tout droit',subway:'Métro',junction:'Où aller ?',approach:'Carrefour devant',chosen:'Choisi',surface:'{district} · NEW YORK',underground:'{station} · SOUS LA VILLE',descent:'PROCHAIN ARRÊT : {station}',ascent:'RETOUR À LA SURFACE',safe:'Ramassez les étoiles. Évitez les taxis, sautez les barrières orange et glissez sous les panneaux bleus.',webgl:'Impossible de démarrer la 3D. Activez l’accélération matérielle ou utilisez un navigateur compatible WebGL.',music:'Musique',on:'Oui',off:'Non',end:'Terminer la course ?',endDesc:'Vous retournerez au hub. Cette course sera enregistrée.',cancel:'Continuer',finish:'Retour au hub',hit:'Touché – un cœur perdu · protection temporaire',pickup:'Étoile ramassée',routeTitle:'Chaque carrefour est votre choix.',routeDesc:'Tournez à gauche ou à droite. Le métro descend par un escalier, traverse une station et un tunnel, puis remonte vers la ville.'},
    es: {tag:'TU CAMINO POR LA CIUDAD',desc:'Dobla la esquina, baja al metro y recorre el corazón de Nueva York.',start:'Empezar a correr',again:'Otra carrera',back:'Volver al centro',pause:'Pausa',resume:'Seguir corriendo',paused:'Un pequeño descanso.',over:'Tu carrera por Nueva York',best:'Récord',score:'Puntos',stars:'Estrellas',distance:'Distancia',lives:'Vidas',turns:'Giros',stations:'Visitas al metro',streets:'Calles & cruces',metro:'Estación & túnel',moves:'Saltar & deslizar',help:'Cómo jugar',closeHelp:'Cerrar guía',hint:'A/D o ←/→: carril · W/↑/Espacio: saltar · S/↓: deslizar',routeHint:'En cruces: ← izquierda · ↑ recto · → derecha · ↓ metro',swipeHint:'Desliza en la dirección que quieras o usa los cuatro botones.',padHint:'Mando: palanca o cruceta · A: saltar · B: deslizar · Start: pausa',jump:'Saltar',slide:'Deslizar',left:'Izquierda',right:'Derecha',straight:'Recto',subway:'Metro',junction:'¿Adónde ahora?',approach:'Cruce por delante',chosen:'Elegido',surface:'{district} · NUEVA YORK',underground:'{station} · BAJO LA CIUDAD',descent:'PRÓXIMA PARADA: {station}',ascent:'DE VUELTA A LA CALLE',safe:'Recoge estrellas doradas. Esquiva taxis, salta barreras naranjas y deslízate bajo carteles azules.',webgl:'No se pudo iniciar la 3D. Activa la aceleración del navegador o usa uno compatible con WebGL.',music:'Música',on:'Sí',off:'No',end:'¿Terminar la carrera?',endDesc:'Volverás al centro. Se guardará esta carrera.',cancel:'Seguir jugando',finish:'Volver al centro',hit:'Golpe – un corazón perdido · protección temporal',pickup:'Estrella recogida',routeTitle:'Cada cruce es tu decisión.',routeDesc:'Gira a la izquierda o derecha. La ruta del metro baja por escaleras, atraviesa una estación y un túnel, y regresa a la ciudad.'}
  });

  const REWARD_COPY=((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{
    de:{reward:'Werbung ansehen · 1 Extra-Leben',rewardRule:'Einmal pro Lauf. Dein Rekord und deine Erfolge bleiben beim ersten Game Over stehen.',rewardUnavailable:'Aktuell keine Werbung verfügbar.',rewardLoading:'Werbung wird vorbereitet …',rewardReady:'Werbung bereit: ansehen und 1 Extra-Leben erhalten',rewardCancel:'Ohne Werbung fortfahren',rewardSkipped:'Keine Belohnung erhalten. Dein Lauf bleibt gespeichert.',rewardWatching:'Werbung läuft …',practice:'BONUSRUNDE · REKORD GESPEICHERT',ranked:'Gespeicherter Rekord',bonusDistance:'Bonus-Strecke'},
    en:{reward:'Watch an ad · 1 extra life',rewardRule:'Once per run. Your record and achievements stop at the first game over.',rewardUnavailable:'No ad is available right now.',rewardLoading:'Preparing an ad …',rewardReady:'Ad ready: watch to receive 1 extra life',rewardCancel:'Continue without an ad',rewardSkipped:'No reward received. Your run is still saved.',rewardWatching:'Ad in progress …',practice:'BONUS RUN · RECORD SAVED',ranked:'Saved record',bonusDistance:'Bonus distance'},
    fr:{reward:'Voir une publicité · 1 vie en plus',rewardRule:'Une fois par course. Le record et les succès sont figés à la première défaite.',rewardUnavailable:'Aucune publicité disponible actuellement.',rewardLoading:'Préparation de la publicité …',rewardReady:'Publicité prête : regarder pour recevoir 1 vie',rewardCancel:'Continuer sans publicité',rewardSkipped:'Aucune récompense. Votre course reste enregistrée.',rewardWatching:'Publicité en cours …',practice:'COURSE BONUS · RECORD ENREGISTRÉ',ranked:'Record enregistré',bonusDistance:'Distance bonus'},
    es:{reward:'Ver un anuncio · 1 vida extra',rewardRule:'Una vez por carrera. El récord y los logros se detienen al perder por primera vez.',rewardUnavailable:'No hay anuncios disponibles ahora.',rewardLoading:'Preparando un anuncio …',rewardReady:'Anuncio listo: verlo para recibir 1 vida extra',rewardCancel:'Continuar sin anuncio',rewardSkipped:'Sin recompensa. Tu carrera sigue guardada.',rewardWatching:'Anuncio en curso …',practice:'CARRERA EXTRA · RÉCORD GUARDADO',ranked:'Récord guardado',bonusDistance:'Distancia extra'}
  });
  for(const lang of Object.keys(COPY))Object.assign(COPY[lang],REWARD_COPY[lang]);
  const JOURNEY_COPY=((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{
    de:{journeyTitle:'VON SOHO ZU DEN LICHTERN',journeyDesc:'Starte in SoHo. Nach Norden geht es über Chelsea und Midtown zum Times Square – etwa 1,1 km vom Start. Die Stadt geht danach weiter.',destination:'Times Square',arrived:'Times Square erreicht',north:'Norden'},
    en:{journeyTitle:'FROM SOHO TO THE LIGHTS',journeyDesc:'Start in SoHo. Head north through Chelsea and Midtown to Times Square, about 1.1 km from the start. The city continues beyond it.',destination:'Times Square',arrived:'Times Square reached',north:'North'},
    fr:{journeyTitle:'DE SOHO AUX LUMIÈRES',journeyDesc:'Partez de SoHo. Au nord, traversez Chelsea et Midtown jusqu’à Times Square, à environ 1,1 km du départ. La ville continue ensuite.',destination:'Times Square',arrived:'Times Square atteint',north:'Nord'},
    es:{journeyTitle:'DE SOHO A LAS LUCES',journeyDesc:'Sal de SoHo y ve al norte por Chelsea y Midtown hasta Times Square, a unos 1,1 km del inicio. La ciudad continúa más allá.',destination:'Times Square',arrived:'Has llegado a Times Square',north:'Norte'}
  });
  for(const lang of Object.keys(COPY))Object.assign(COPY[lang],JOURNEY_COPY[lang]);
  const CSS = `
  .arcade-view.ny-rush-view{position:fixed;inset:0;width:100%;height:100dvh;min-height:0;padding:0;display:block;background:#95b7cc;color:#fff5df;font:500 15px/1.4 system-ui,sans-serif;isolation:isolate;touch-action:none;overflow:hidden}
  .ny-rush-view .ny-canvas{position:absolute;inset:0;display:block;width:100%;height:100%;max-width:none;max-height:none;outline:none;touch-action:none}
  .ny-toolbar{position:absolute;z-index:5;inset:max(16px,env(safe-area-inset-top)) max(18px,env(safe-area-inset-right)) auto max(18px,env(safe-area-inset-left));display:flex;justify-content:space-between;gap:8px;pointer-events:none}
  .ny-rush-view button{pointer-events:auto;color:#fff3dc;background:#172b35e8;border:1px solid #e9d5ac55;border-radius:12px;min-height:44px;padding:10px 15px;max-width:100%;white-space:normal;overflow-wrap:normal;font:700 13px/1.2 system-ui;cursor:pointer;touch-action:manipulation;box-shadow:0 5px 18px #101a2540;transition:background .15s,transform .15s}
  .ny-rush-view button:hover{background:#28404a;border-color:#ffd471}.ny-rush-view button:active{transform:scale(.95)}.ny-rush-view button:focus-visible{outline:3px solid #ffd471;outline-offset:3px}
  .ny-hud{position:absolute;z-index:2;top:max(18px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);display:flex;gap:16px;max-width:calc(100% - 310px);padding:9px 20px;border-radius:16px;background:#172b35df;box-shadow:0 5px 24px #10253530;pointer-events:none;backdrop-filter:blur(8px)}
  .ny-hud div{min-width:42px;text-align:center}.ny-hud small{display:block;color:#c7d2ce;font-size:10px;letter-spacing:.07em}.ny-hud strong{display:block;color:#fff5dd;font-size:21px;line-height:1.15;font-variant-numeric:tabular-nums}.ny-hud .ny-hearts{color:#ffae91;font-size:18px}
  .ny-location{position:absolute;z-index:2;left:max(22px,env(safe-area-inset-left));top:96px;max-width:calc(100% - 44px);box-sizing:border-box;color:#fff7e4;padding:7px 12px;background:#172b35b8;border-left:3px solid #ffd06b;font-size:11px;font-weight:800;letter-spacing:.06em;pointer-events:none;white-space:pre-line;line-height:1.65}
  .ny-overlay{position:absolute;z-index:4;inset:0;display:flex;align-items:center;padding:90px clamp(22px,6vw,100px) 30px;box-sizing:border-box;background:linear-gradient(90deg,#0c222bde,#10232b70 55%,transparent 90%);overflow:auto;overscroll-behavior:contain;touch-action:pan-y}
  .ny-panel{max-width:460px;width:100%;padding:27px;box-sizing:border-box;border:1px solid #e2d4ac55;border-radius:24px;background:#182c35ed;box-shadow:0 18px 70px #06121d50;backdrop-filter:blur(15px)}
  .ny-panel .ny-eyebrow{font-size:10px;letter-spacing:.18em;font-weight:800;color:#ffce70}.ny-panel h1{font-size:clamp(42px,5vw,65px);line-height:.94;letter-spacing:-.05em;margin:19px 0 15px;font-weight:900;color:#fff2d6}.ny-panel h1 span{display:block;color:#ffd16e}
  .ny-panel p{margin:12px 0;color:#d0d8d2;font-size:14px;line-height:1.5}.ny-features{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin:21px 0}.ny-feature{padding:12px 6px;border-radius:11px;background:#263e45;color:#e7ebde;text-align:center;font-size:10px;line-height:1.35}.ny-feature b{display:block;font-size:23px;font-weight:600;margin-bottom:6px;color:#ffd06b}.ny-feature small{display:block}
  .ny-itinerary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;margin:16px 0 8px}.ny-itinerary div{min-width:0;padding:8px 5px;border-top:2px solid #748c85;background:#233c42;border-radius:0 0 8px 8px;line-height:1.25}.ny-itinerary div:first-child{border-color:#ffd06b}.ny-itinerary div:last-child{border-color:#e4a18c}.ny-itinerary small{display:block;font-size:8px;color:#a8bcb8;margin-bottom:4px}.ny-itinerary b{font-size:10px;color:#fff0cc;overflow-wrap:anywhere}.ny-panel .ny-journey-description{font-size:11px;color:#bbcfca;line-height:1.5}
  .ny-rush-view .ny-primary{background:#ffd06b;border-color:#ffe2a0;color:#20313a;box-shadow:0 5px 20px #d8ad4b28}.ny-rush-view .ny-primary:hover{background:#ffe19c}.ny-panel>button{display:block;width:100%;margin-top:10px;font-size:15px;min-height:48px}.ny-panel .ny-help{background:transparent;border-color:#78919466;box-shadow:none;font-size:12px;min-height:39px}.ny-best{display:flex;justify-content:space-between;gap:10px;align-items:center;margin:15px 0;color:#becfce;font-size:12px}.ny-best strong{color:#fff0cc;font-size:19px}
  .ny-guide{margin:18px 0;padding:15px;background:#10232bc4;border-radius:14px;border:1px solid #627d7d44}.ny-guide p{font-size:12px}.ny-guide h2{font-size:16px;margin:0;color:#ffdc98}.ny-route-map{width:100%;height:64px;color:#ffd477;margin-top:12px}
  .ny-result-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:20px 0}.ny-result-grid div{background:#263e45;padding:13px;border-radius:12px}.ny-result-grid small{display:block;color:#bcd0ce;font-size:10px;letter-spacing:.08em}.ny-result-grid strong{font-size:24px;color:#fff1d1}
  .ny-touch{position:absolute;z-index:3;left:max(20px,env(safe-area-inset-left));right:max(20px,env(safe-area-inset-right));bottom:max(20px,env(safe-area-inset-bottom));display:flex;justify-content:space-between;gap:18px;pointer-events:none}.ny-touch-group{display:flex;gap:10px}.ny-touch button{width:70px;height:66px;min-height:66px;padding:7px;border-color:#ffffff40;background:#172d37ad;backdrop-filter:blur(8px);touch-action:none}.ny-touch button b{display:block;font-size:24px;line-height:1.1}.ny-touch button span{display:block;font-size:9px;font-weight:700;margin-top:4px}.ny-touch button[data-action=jump]{color:#ffe09b}.ny-touch button[data-action=slide]{color:#c4e1f0}
  .ny-junction{position:absolute;z-index:3;top:160px;left:50%;transform:translateX(-50%);max-width:calc(100% - 32px);width:390px;box-sizing:border-box;padding:12px 15px;border:1px solid #fcd47a90;border-radius:16px;background:#17313bed;box-shadow:0 12px 30px #12253440;text-align:center;backdrop-filter:blur(10px)}.ny-junction strong{display:block;font-size:15px;color:#ffe3a6}.ny-junction small{display:block;color:#c6d7d8;font-size:11px;margin:3px 0 8px}.ny-routes{display:flex;justify-content:center;gap:6px}.ny-rush-view .ny-routes button{flex:1;min-width:0;min-height:43px;padding:8px 5px;background:#2b4550;font-size:10px;box-shadow:none}.ny-routes button b{display:block;font-size:19px;margin-bottom:2px}.ny-rush-view .ny-routes button[aria-pressed=true]{background:#ffd06b;color:#263039;border-color:#ffe3a2}.ny-junction[data-open=false]{border-color:#cedede44;background:#17313bc0}.ny-junction[data-open=false] .ny-routes{display:none}
  .ny-toast{position:absolute;z-index:3;bottom:107px;left:50%;transform:translateX(-50%);padding:7px 15px;border-radius:20px;background:#6e302cde;border:1px solid #ffba9755;color:#ffe5cf;font-size:12px;pointer-events:none;max-width:calc(100% - 32px);text-align:center}
  .ny-practice{position:absolute;z-index:3;left:50%;transform:translateX(-50%);bottom:96px;max-width:calc(100% - 30px);padding:7px 14px;border-radius:16px;background:#17313bed;color:#ffe09b;font-size:10px;text-align:center;pointer-events:none}.ny-reward{margin:14px 0;padding:13px;border:1px solid #ddc68f44;border-radius:14px;background:#243d46}.ny-reward p{font-size:12px}.ny-reward button{width:100%;margin-top:7px}.ny-rush-view button:disabled{opacity:.55;cursor:default}
  .ny-rush-view [hidden]{display:none!important}
  @media(max-width:640px){.ny-toolbar{inset:max(10px,env(safe-area-inset-top)) 12px auto}.ny-toolbar button{padding:9px 11px;font-size:12px;min-height:40px}.ny-hud{top:max(61px,calc(env(safe-area-inset-top) + 50px));max-width:calc(100% - 26px);width:calc(100% - 26px);box-sizing:border-box;justify-content:space-around;gap:7px;padding:9px 10px;border-radius:13px}.ny-hud div{min-width:0}.ny-hud strong{font-size:18px}.ny-hud small{font-size:8px}.ny-location{top:125px;left:14px;font-size:9px;padding:5px 9px}.ny-junction{top:181px;padding:10px 12px;width:350px}.ny-overlay{align-items:flex-end;padding:67px 14px 16px;background:linear-gradient(180deg,transparent,#10232b66 22%,#10232bde)}.ny-panel{max-width:100%;padding:21px;border-radius:20px}.ny-panel h1{font-size:47px;margin:13px 0}.ny-panel p{font-size:12px}.ny-features{margin:15px 0;gap:5px}.ny-feature{padding:9px 5px}.ny-feature b{font-size:20px}.ny-touch{left:13px;right:13px;bottom:max(14px,env(safe-area-inset-bottom));gap:9px}.ny-touch-group{gap:7px}.ny-touch button{width:61px;height:62px;min-height:62px;border-radius:16px}.ny-guide{padding:11px}.ny-toast{bottom:96px}.ny-result-grid{margin:12px 0}}
  @media(max-height:520px) and (min-width:641px){.ny-overlay{padding:67px 22px 15px}.ny-panel{padding:18px;max-width:390px}.ny-panel h1{font-size:39px;margin:10px 0}.ny-panel p{font-size:11px;margin:7px 0}.ny-features{margin:10px 0}.ny-feature{padding:7px 5px}.ny-panel>button{min-height:39px;font-size:13px;margin-top:7px}.ny-best{margin:8px 0}.ny-panel .ny-eyebrow{font-size:9px}.ny-location{top:78px}.ny-junction{top:128px;width:320px;padding:7px 10px}.ny-touch{bottom:12px}.ny-touch button{width:60px;height:51px;min-height:51px}.ny-hud strong{font-size:18px}.ny-guide p{font-size:10px}.ny-guide{padding:10px;margin:10px 0}.ny-route-map{height:40px}}
  @media(prefers-reduced-motion:reduce){.ny-rush-view button{transition:none}}
  `;
  const PLACES = Object.fromEntries(World.DISTRICTS.map(d=>[d.id,{name:d.name.toUpperCase(),station:d.station.toUpperCase()}]));
  const ROUTE_ICON = {left:'↰',straight:'↑',right:'↱',subway:'Ⓜ'};
  const textIfChanged=(node,text)=>{if(node.textContent!==text)node.textContent=text;};
  const attributeIfChanged=(node,key,value)=>{if(node.getAttribute(key)!==value)node.setAttribute(key,value);};
  function destinationText(pose,language='de'){
    if(!['street','corner','intersection'].includes(pose?.kind)||!Square?.wayfinding)return '';
    const copy=COPY[language]||COPY.en,guide=Square.wayfinding(pose);
    if(guide.arrived)return copy.arrived;
    const metres=Math.max(25,Math.round(guide.distance/25)*25),distance=metres>=1000
      ? (metres/1000).toFixed(metres<10000?1:0).replace('.',language==='en'?'.':',')+' km'
      : metres+' m';
    return copy.destination+' · ~'+distance+' '+guide.arrow;
  }
  class View {
    constructor(options={}) {
      // The card and the full game never need separate live 3D cities together.
      releasePreview();
      this.options=options;this.lang=options.language?.()||'de';this.closed=false;this.listeners=[];this.motionQuery=root.matchMedia?.('(prefers-reduced-motion: reduce)');
      this.rewards=options.rewardAds||root.HubRewardAds;this.rewardBusy=false;this.adShowing=false;this.rewardOffer=null;this.rewardNotice=null;this.help=false;this.confirm=false;this.padButtons=[];this.padDirection=0;this.last=performance.now();
      this.model=new World.Model({difficulty:options.difficulty,random:options.random,onEnd:r=>this.end(r)});
      this.demo=new World.Model({random:()=>.41});this.demo.start();this.demo.invulnerable=9999;this.demo.update(3);
      if (!document.getElementById('nyRushStyle')) {const s=document.createElement('style');s.id='nyRushStyle';s.textContent=CSS;document.head.append(s);}
      this.host=this.el('section',null,document.body,'arcade-view ny-rush-view');this.host.setAttribute('role','dialog');this.host.setAttribute('aria-modal','true');this.host.setAttribute('aria-label','New York Rush');
      this.canvas=this.el('canvas',null,this.host,'ny-canvas');this.canvas.tabIndex=0;this.canvas.setAttribute('aria-label','New York Rush 3D');
      this.renderer=null;try{this.renderer=new Graphics.Renderer(this.canvas);}catch(e){this.renderError=String(e.message||e);}
      this.toolbar=this.el('nav',null,this.host,'ny-toolbar');this.exitButton=this.button('← '+this.t('back'),()=>this.requestExit(),this.toolbar);
      this.pauseButton=this.button('Ⅱ '+this.t('pause'),()=>this.togglePause(),this.toolbar);
      this.hud=this.el('div',null,this.host,'ny-hud');this.hudFields={};
      for(const [key,label] of [['score','score'],['distance','distance'],['stars','stars'],['lives','lives']]) {const div=this.el('div',null,this.hud);this.el('small',this.t(label),div);this.hudFields[key]=this.el('strong','0',div,key==='lives'?'ny-hearts':'');}
      this.location=this.el('div',null,this.host,'ny-location');
      this.junctionPanel=this.el('div',null,this.host,'ny-junction');this.junctionTitle=this.el('strong','',this.junctionPanel);this.junctionHint=this.el('small','',this.junctionPanel);
      this.routeGroup=this.el('div',null,this.junctionPanel,'ny-routes');this.routeButtons={};
      for(const route of ['left','straight','right','subway']) {const button=this.button('',()=>this.route(route),this.routeGroup);button.setAttribute('data-route',route);this.el('b',ROUTE_ICON[route],button);this.el('span',this.t(route),button);this.routeButtons[route]=button;}
      this.routeEntries=Object.entries(this.routeButtons);
      this.practice=this.el('div',this.t('practice'),this.host,'ny-practice');this.practice.hidden=true;
      this.toast=this.el('div',null,this.host,'ny-toast');this.toast.setAttribute('role','status');this.toast.hidden=true;
      this.overlay=this.el('div',null,this.host,'ny-overlay');this.controls=this.el('div',null,this.host,'ny-touch');
      this.touchButtons=[];
      const left=this.el('div',null,this.controls,'ny-touch-group'),right=this.el('div',null,this.controls,'ny-touch-group');
      for(const [action,icon,group] of [['left','←',left],['right','→',left],['jump','↑',right],['slide','↓',right]]) {
        const b=this.el('button',null,group);b.type='button';b.setAttribute('data-action',action);b.setAttribute('aria-label',this.t(action));this.el('b',icon,b);const label=this.el('span',this.t(action),b);this.touchButtons.push({action,button:b,label});
        this.listen(b,'pointerdown',e=>{e.preventDefault();e.stopPropagation();this.options.audio?.unlock?.();this.inputAction(action);});
        // Keyboard activation of a focussed touch control is still supported.
        this.listen(b,'click',e=>{if(e.detail===0)this.inputAction(action);});
      }
      this.listen(window,'keydown',e=>this.key(e),true);this.listen(window,'blur',()=>this.pause());
      this.listen(document,'visibilitychange',()=>{if(document.hidden)this.pause();});
      this.listen(window,'resize',()=>this.resize());if(root.visualViewport)this.listen(root.visualViewport,'resize',()=>this.resize());
      this.listen(this.canvas,'pointerdown',e=>{if(this.model.phase!=='playing'||this.pointer)return;this.canvas.setPointerCapture?.(e.pointerId);this.pointer={id:e.pointerId,x:e.clientX,y:e.clientY,used:false};});
      this.listen(this.canvas,'pointermove',e=>{const p=this.pointer;if(!p||p.id!==e.pointerId||p.used)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;if(Math.max(Math.abs(dx),Math.abs(dy))<25)return;p.used=true;this.inputAction(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'slide':'jump');});
      for(const type of ['pointerup','pointercancel','lostpointercapture'])this.listen(this.canvas,type,e=>{if(this.pointer?.id===e.pointerId)this.clearGesture();});
      const initialPad=this.pad();this.padPresent=!!initialPad;this.padButtons=initialPad?.buttons?.map(b=>!!b.pressed)||[];this.padY=0;
      this.resize();this.renderUi();this.loop=this.loop.bind(this);this.raf=requestAnimationFrame(this.loop);
    }
    t(key){return COPY[this.lang]?.[key]||COPY.en[key]||key;}
    el(tag,text,parent,className=''){const e=document.createElement(tag);if(text!==null)e.textContent=text;if(className)e.className=className;parent?.append(e);return e;}
    button(text,fn,parent,className=''){const b=this.el('button',text,parent,className);b.type='button';b.addEventListener('click',()=>{this.options.audio?.unlock?.();this.sound('click');fn();});return b;}
    listen(target,type,fn,opts){target.addEventListener(type,fn,opts);this.listeners.push([target,type,fn,opts]);}
    sound(name){this.options.audio?.play?.(name);}
    clearGesture(){const id=this.pointer?.id;this.pointer=null;if(id!==undefined&&this.canvas.hasPointerCapture?.(id))this.canvas.releasePointerCapture?.(id);}
    start(){if(!this.renderer||this.rewardBusy)return;this.cancelReward();this.rewardNotice=null;this.clearGesture();this.toast.hidden=true;this.confirm=false;this.model.start();this.last=performance.now();this.lastStars=0;this.lastLives=3;this.lastTurns=0;this.lastMetro=0;this.sound('start');this.renderUi();this.canvas.focus?.();}
    pause(){this.clearGesture();if(this.model.phase!=='playing')return;this.model.phase='paused';this.sound('pause');this.renderUi();}
    togglePause(){if(this.closed)return;if(this.model.phase==='playing')this.pause();else if(this.model.phase==='paused'){this.clearGesture();this.confirm=false;this.model.phase='playing';this.last=performance.now();this.sound('resume');this.renderUi();this.canvas.focus?.();}}
    requestExit(){if(!this.confirm)this.beforeConfirm=this.model.phase;if(this.adShowing)return;this.cancelReward();if(this.model.phase==='playing'||this.model.phase==='paused'){this.pause();this.confirm=true;this.renderUi();}else this.exit();}
    route(choice){if(this.model.phase!=='playing')return false;const selected=this.model.chooseRoute(choice);if(selected){this.sound('toggle');this.updateHud();}return selected;}
    inputAction(action){if(this.model.phase!=='playing')return false;const j=this.model.junction;let accepted=false;
      if(action==='left'||action==='right'){accepted=this.model.steer(action==='left'?-1:1);if(accepted)this.sound('snake_turn');}
      else if(action==='jump'){if(j?.open)accepted=this.route('straight');else{accepted=this.model.action();if(accepted)this.sound('ny_jump');}}
      else if(action==='slide'){if(j?.open&&j.station)accepted=this.route('subway');else{accepted=this.model.duck();if(accepted)this.sound('ny_slide');}}
      this.updateHud();return accepted;
    }
    key(e){if(this.rewardBusy){if(!this.adShowing&&e.target?.tagName==='BUTTON'&&['Space','Enter',' '].includes(e.code||e.key))return;if(e.code==='Escape'&&!this.adShowing)this.cancelReward();return;}if(e.target?.closest?.('input,textarea,select'))return;const key=e.code||e.key,actions={ArrowLeft:'left',KeyA:'left',a:'left',ArrowRight:'right',KeyD:'right',d:'right',ArrowUp:'jump',KeyW:'jump',w:'jump',ArrowDown:'slide',KeyS:'slide',s:'slide'};
      if(!actions[key]&&!['Space',' ','Enter','Escape','KeyP'].includes(key))return;
      if(this.model.phase!=='playing'&&e.target?.tagName==='BUTTON'&&['Space',' ','Enter'].includes(key))return;
      e.preventDefault();e.stopImmediatePropagation?.();if(e.repeat)return;
      this.options.audio?.unlock?.();
      if(key==='Escape'||key==='KeyP'){if(this.confirm){this.confirm=false;this.renderUi();}else if(this.model.phase==='menu'||this.model.phase==='over')this.exit();else this.togglePause();return;}
      if(['Enter','Space',' '].includes(key)&&['menu','over'].includes(this.model.phase)){this.start();return;}
      if(['Enter','Space',' '].includes(key)&&this.model.phase==='paused'){this.togglePause();return;}
      if(key==='Space'||key===' '){if(this.model.action())this.sound('ny_jump');return;}
      if(actions[key])this.inputAction(actions[key]);
    }
    pad(){try{return Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected!==false&&p?.buttons);}catch{return null;}}
    menuFocus(direction){const buttons=Array.from(this.overlay.querySelectorAll('button')).filter(b=>!b.disabled&&!b.hidden);if(!buttons.length)return;let index=buttons.indexOf(document.activeElement);index=index<0?(direction<0?buttons.length-1:0):(index+direction+buttons.length)%buttons.length;buttons[index].focus?.({preventScroll:true});buttons[index].scrollIntoView?.({block:'nearest'});}
    focusMenu(action){const button=this.overlay.querySelector('[data-ny-action="'+(action||'start')+'"]')||this.overlay.querySelector('button');button?.focus?.({preventScroll:true});}
    pollPad(){const p=this.pad();if(!p){if(this.padPresent&&this.model.phase==='playing')this.pause();this.padPresent=false;this.padButtons=[];this.padDirection=0;this.padY=0;return;}this.padPresent=true;
      const buttons=p.buttons.map(b=>!!b.pressed),pressed=i=>buttons[i]&&!this.padButtons[i];
      const x=Number(p.axes?.[0])||0,y=Number(p.axes?.[1])||0;
      const direction=buttons[14]?-1:buttons[15]?1:x<-.55?-1:x>.55?1:0;
      if(direction&&direction!==this.padDirection){if(this.model.phase==='playing')this.inputAction(direction<0?'left':'right');else this.menuFocus(direction);}
      if(pressed(12)||y<-.65&&this.padY!==-1){if(this.model.phase==='playing')this.inputAction('jump');else this.menuFocus(-1);}
      if(pressed(13)||y>.65&&this.padY!==1){if(this.model.phase==='playing')this.inputAction('slide');else this.menuFocus(1);}
      if(pressed(0)){if(this.model.phase!=='playing'){const focus=document.activeElement;if(focus?.tagName==='BUTTON'&&this.overlay.contains?.(focus))focus.click();else if(this.model.phase==='paused')this.togglePause();else this.start();}else if(this.model.action())this.sound('ny_jump');}
      if(pressed(1)){if(this.model.phase==='playing')this.inputAction('slide');else if(this.confirm){this.confirm=false;if(this.beforeConfirm==='playing')this.togglePause();else this.renderUi();}else this.requestExit();}if(pressed(9))this.togglePause();if(pressed(8))this.requestExit();
      this.padY=y<-.65?-1:y>.65?1:0;this.padDirection=direction;this.padButtons=buttons;
    }
    resize(){const w=Math.max(1,Math.round(this.host.clientWidth||root.innerWidth||900)),h=Math.max(1,Math.round(this.host.clientHeight||root.innerHeight||600));this.renderer?.resize(w,h,root.devicePixelRatio||1);this.needsRender=true;}
    renderUi(){const focusedAction=this.overlay.contains(document.activeElement)?document.activeElement.getAttribute('data-ny-action'):null,previousPhase=this.host.getAttribute('data-phase'),previousConfirm=this.overlay.getAttribute('data-confirm')==='true';this.host.setAttribute('data-phase',this.model.phase);this.overlay.setAttribute('data-confirm',String(this.confirm));this.overlay.replaceChildren();const phase=this.model.phase,show=phase!=='playing';this.overlay.hidden=!show;this.controls.hidden=show;this.hud.hidden=show;this.location.hidden=show;this.junctionPanel.hidden=true;this.pauseButton.hidden=phase==='menu'||phase==='over';this.exitButton.disabled=this.adShowing;this.practice.hidden=show||!this.model.rewardUsed;this.pauseButton.textContent=(phase==='paused'?'▶ ':'Ⅱ ')+this.t(phase==='paused'?'resume':'pause');if(!show)return;
      const panel=this.el('section',null,this.overlay,'ny-panel');
      this.el('small',this.t('tag'),panel,'ny-eyebrow');
      if(!this.renderer){this.el('h1','NEW YORK',panel);this.el('p',this.t('webgl'),panel);this.button(this.t('back'),()=>this.exit(),panel,'ny-primary');this.focusMenu();return;}
      if(this.confirm){this.el('h1',this.t('end'),panel).style.fontSize='32px';this.el('p',this.t('endDesc'),panel);this.button(this.t('cancel'),()=>{this.confirm=false;if(this.beforeConfirm==='playing')this.togglePause();else this.renderUi();},panel,'ny-primary');this.button(this.t('finish'),()=>{this.model.finish();this.exit();},panel);this.focusMenu();return;}
      if(phase==='menu'){
        const title=this.el('h1','NEW YORK',panel);this.el('span','RUSH',title);this.el('p',this.t('desc'),panel);
        this.el('small',this.t('journeyTitle'),panel,'ny-eyebrow');
        const itinerary=this.el('div',null,panel,'ny-itinerary');
        for(const [index,name] of ['SoHo','Chelsea','Midtown','Times Square'].entries()){const stop=this.el('div',null,itinerary);this.el('small',String(index+1).padStart(2,'0'),stop);this.el('b',name,stop);}
        this.el('p',this.t('journeyDesc'),panel,'ny-journey-description');
        const features=this.el('div',null,panel,'ny-features');for(const [icon,key] of [['↰','streets'],['Ⓜ','metro'],['↟','moves']]){const e=this.el('div',null,features,'ny-feature');this.el('b',icon,e);this.el('small',this.t(key),e);}
        const best=this.el('div',null,panel,'ny-best');this.el('span',this.t('best'),best);this.el('strong',String(this.options.best||0),best);
      }else if(phase==='over'){
        this.el('h1','NEW YORK',panel);this.el('p',this.t('over'),panel);const result=this.model.results;const grid=this.el('div',null,panel,'ny-result-grid');for(const [key,value] of [['score',result.score],['distance',result.distance+' m'],['stars',result.stars],['turns',result.turns],['stations',result.subwayVisits]]){const div=this.el('div',null,grid);this.el('small',this.t(key),div);this.el('strong',String(value||0),div);}
        if(this.model.rewardUsed){this.el('p',this.t('practice'),panel);this.el('p',this.t('bonusDistance')+': '+Math.max(0,Math.floor(this.model.distance)-result.distance)+' m',panel);}
        else if(this.model.lives===0){const reward=this.el('div',null,panel,'ny-reward');this.el('p',this.t('rewardRule'),reward);if(this.rewardBusy){this.el('p',this.t(this.adShowing?'rewardWatching':this.rewardOffer?'rewardReady':'rewardLoading'),reward);if(this.rewardOffer&&!this.adShowing){const b=this.button(this.t('reward'),()=>{const offer=this.rewardOffer;this.rewardOffer=null;this.renderUi();offer();},reward,'ny-primary');b.setAttribute('data-ny-action','watch');}if(!this.adShowing)this.button(this.t('rewardCancel'),()=>this.cancelReward(),reward).setAttribute('data-ny-action','cancel-reward');}else if(this.rewards?.configured?.()){this.button(this.t('reward'),()=>this.requestReward(),reward).setAttribute('data-ny-action','reward');}else this.el('p',this.t('rewardUnavailable'),reward);if(this.rewardNotice)this.el('p',this.t(this.rewardNotice),reward).setAttribute('role','status');}
      }else{this.el('h1',this.t('pause'),panel);this.el('p',this.t('paused'),panel);if(this.model.rewardUsed)this.el('p',this.t('practice'),panel);}
      const start=this.button(this.t(phase==='paused'?'resume':phase==='over'?'again':'start'),()=>phase==='paused'?this.togglePause():this.start(),panel,'ny-primary ny-start');start.setAttribute('data-ny-action','start');start.disabled=this.rewardBusy;
      if(phase==='menu'&&typeof this.options.onGuide==='function'){const guide=this.button((((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:'Anleitung ansehen',en:'View guide',fr:'Voir le guide',es:'Ver la guía'}))[this.lang]||'View guide',()=>this.options.onGuide(),panel,'ny-help hub-menu-guide');guide.setAttribute('data-ny-action','guide');guide.dataset.hubGuideGame='newyork';}else{const help=this.button(this.t(this.help?'closeHelp':'help'),()=>{this.help=!this.help;this.renderUi();},panel,'ny-help');help.setAttribute('data-ny-action','help');help.setAttribute('aria-expanded',String(this.help));}
      if(this.help){const guide=this.el('div',null,panel,'ny-guide');this.el('h2',this.t('routeTitle'),guide);const demo=this.el('div',null,guide,'ny-features');for(const [icon,key] of [['← ↑ →','streets'],['↓ Ⓜ','metro'],['↑ ↓','moves']]){const tile=this.el('div',null,demo,'ny-feature');this.el('b',icon,tile).style.fontSize='18px';this.el('small',this.t(key),tile);}this.el('p',this.t('routeDesc'),guide);this.el('p',this.t('hint'),guide);this.el('p',this.t('routeHint'),guide);this.el('p',this.t('swipeHint'),guide);this.el('p',this.t('padHint'),guide);this.el('p',this.t('safe'),guide);}
      const settings=this.options.audio?.getSettings?.();if(settings)this.button(this.t('music')+': '+this.t(settings.music?'on':'off'),()=>{this.options.audio.setSettings({music:!this.options.audio.getSettings().music});this.renderUi();},panel,'ny-help').setAttribute('data-ny-action','music');
      if(phase!=='menu')this.button(this.t('back'),()=>this.requestExit(),panel,'ny-help').setAttribute('data-ny-action','back');
      if(this.adShowing)for(const b of this.overlay.querySelectorAll('button'))b.disabled=true;
      this.focusMenu(previousPhase===phase&&previousConfirm===this.confirm?focusedAction:'start');
    }
    updateHud(){const m=this.model;textIfChanged(this.hudFields.score,String(m.rewardUsed?m.results.score:m.score));const practiceHidden=m.phase!=='playing'||!m.rewardUsed;if(this.practice.hidden!==practiceHidden)this.practice.hidden=practiceHidden;textIfChanged(this.hudFields.distance,m.rewardUsed?'+'+Math.max(0,Math.floor(m.distance)-m.results.distance)+' m':Math.floor(m.distance)+' m');textIfChanged(this.hudFields.distance.parentElement.querySelector('small'),this.t(m.rewardUsed?'bonusDistance':'distance'));textIfChanged(this.hudFields.stars,'★ '+(m.rewardUsed?m.results.stars:m.stars));textIfChanged(this.hudFields.lives,'♥'.repeat(Math.max(0,m.lives)));
      const pose=m.pose,kind=pose.kind,atTimesSquare=['street','corner','intersection'].includes(kind)&&Square?.contains(pose),place=atTimesSquare?{name:'TIMES SQUARE',station:PLACES.midtown.station}:PLACES[pose.district]||PLACES.soho,journey=destinationText(pose,this.lang),locationKey=this.lang+':'+kind+':'+pose.district+':'+!!atTimesSquare+':'+journey;
      if(locationKey!==this.hudLocationKey){const name=this.t(kind==='descent'?'descent':kind==='ascent'?'ascent':['station','tunnel'].includes(kind)?'underground':'surface').replace('{district}',place.name).replace('{station}',place.station);textIfChanged(this.location,name+(journey?'\n'+journey:''));this.hudLocationKey=locationKey;}
      const j=m.junction,hidden=!(j&&m.phase==='playing');if(this.junctionPanel.hidden!==hidden)this.junctionPanel.hidden=hidden;
      if(j){
        attributeIfChanged(this.junctionPanel,'data-open',String(j.open));
        attributeIfChanged(this.junctionPanel,'data-committed',String(!!j.committed));
        const selected=j.selected||'straight',selectedText=this.t('chosen')+': '+this.t(selected);
        textIfChanged(this.junctionTitle,j.committed?ROUTE_ICON[selected]+' '+this.t(selected):this.t(j.open?'junction':'approach'));
        // Keep the selected entrance/bend visible through its approach. The
        // choice deadline and the physical crossing are separate distances.
        textIfChanged(this.junctionHint,Math.max(0,Math.ceil(j.approachRemaining??j.remaining))+' m · '+(j.open||j.committed?selectedText:this.t('routeTitle')));
        for(const [route,b] of this.routeEntries){const hide=route==='subway'&&!j.station;if(b.hidden!==hide)b.hidden=hide;if(b.disabled===j.open)b.disabled=!j.open;attributeIfChanged(b,'aria-pressed',String(selected===route));}
      }
      const controlsKey=this.lang+':'+!!j?.open+':'+!!j?.station;
      if(controlsKey!==this.hudControlsKey){for(const {action,button,label}of this.touchButtons){const text=this.t(j?.open?(action==='jump'?'straight':action==='slide'&&j.station?'subway':action):action);textIfChanged(label,text);attributeIfChanged(button,'aria-label',text);}this.hudControlsKey=controlsKey;}
    }
    cancelReward(){if(this.adShowing)return;this.rewardAbort?.abort();this.rewardAbort=null;this.rewardBusy=false;this.rewardOffer=null;if(!this.closed&&this.overlay)this.renderUi();}
    async requestReward(){
      if(this.closed||this.rewardBusy||this.model.phase!=='over'||this.model.lives!==0||this.model.rewardUsed||!this.rewards?.configured?.())return;
      const controller=new AbortController(),model=this.model;this.rewardAbort=controller;this.rewardBusy=true;this.rewardNotice=null;this.renderUi();
      let result;try{result=await this.rewards.request({signal:controller.signal,onOffer:show=>{if(this.closed||controller.signal.aborted)return;this.rewardOffer=show;this.renderUi();this.focusMenu('watch');},beforeAd:()=>{this.adShowing=true;this.options.audio?.stop?.();this.renderUi();},afterAd:()=>{this.adShowing=false;if(!this.closed)this.options.audio?.setScene?.('newyork');}});}catch{result={earned:false};}
      if(this.closed||controller.signal.aborted||this.model!==model)return;
      this.rewardAbort=null;this.rewardBusy=false;this.adShowing=false;this.rewardOffer=null;this.options.audio?.setScene?.('newyork');
      if(result?.earned===true&&model.revive()){model.pause();this.last=performance.now();this.sound('bonus_life');this.renderUi();this.updateHud();}
      else{this.rewardNotice='rewardSkipped';this.renderUi();}
    }
    end(result){this.options.best=Math.max(Number(this.options.best)||0,result.score||0);this.options.onRoundEnd?.(result);this.options.save?.(result);this.sound('gameover');this.renderUi();}
    motionEnabled(){return this.options.motion?.()!==false&&root.HubFeedback?.getSettings?.()?.motion!==false&&!this.motionQuery?.matches;}
    loop(now){if(this.closed)return;const frameMs=Math.max(0,now-this.last),dt=Math.min(.05,frameMs/1000);this.last=now;this.pollPad();const motion=this.motionEnabled();if(this.lastMotion!==motion){this.lastMotion=motion;this.needsRender=true;}
      if(this.model.phase==='playing'){const stars=this.model.stars,lives=this.model.lives,turns=this.model.turns,metro=this.model.subwayVisits;this.model.update(dt);if(this.model.phase==='over'&&this.model.rewardUsed){this.sound('gameover');this.renderUi();}
        if(this.model.stars>stars)this.sound('collect');if(this.model.lives<lives){this.sound('damage');this.toast.textContent=this.t('hit');this.toast.hidden=false;this.toastUntil=now+1300;root.HubFeedback?.pulse?.('hit',[this.pad()]);}
        if(this.model.turns>turns)this.sound('ny_turn');if(this.model.subwayVisits>metro)this.sound('ny_subway');
        this.updateHud();
      }
      if(this.toastUntil&&now>this.toastUntil)this.toast.hidden=true;
      if(this.model.phase==='menu'){this.demo.invulnerable=9999;const j=this.demo.junction;if(j?.open)this.demo.chooseRoute(j.station&&this.demo.subwayVisits===0?'subway':this.demo.turns%2?'right':'left');this.demo.update(dt*1.3);}
      const scene=this.model.phase==='menu'?this.demo:this.model;
      if(['playing','menu'].includes(this.model.phase)||this.needsRender||this.drawnPhase!==this.model.phase||this.renderer?.pendingChunks>0||this.renderer?.pendingHazards>0||this.renderer?.textureDirty){this.renderer?.render(scene,{preview:this.model.phase==='menu',time:scene.time,motion});this.renderer?.sampleFrame?.(frameMs,this.model.phase==='playing'&&!document.hidden);this.needsRender=false;this.drawnPhase=this.model.phase;}this.raf=requestAnimationFrame(this.loop);
    }
    exit(){if(this.closed||this.adShowing)return;this.cancelReward();this.closed=true;cancelAnimationFrame(this.raf);for(const [target,type,fn,opts] of this.listeners)target.removeEventListener(type,fn,opts);this.listeners=[];this.renderer?.dispose();this.host.remove();this.options.onExit?.();}
  }
  let previewRenderer=null,previewCanvas=null,previewCopy=null,previewModel=null,previewTime=-Infinity;
  function releasePreview(){
    previewRenderer?.dispose();previewRenderer=null;previewCanvas=null;previewCopy=null;previewModel=null;previewTime=-Infinity;
  }
  function preview(c,w=600,h=230,time=0){
    try {
      if(!previewRenderer){previewCanvas=document.createElement('canvas');previewCopy=document.createElement('canvas');previewRenderer=new Graphics.Renderer(previewCanvas);previewModel=new World.Model({random:()=>.37});previewModel.start();}
      if(previewCopy.width!==w||previewCopy.height!==h||Math.abs(time-previewTime)>.22){
        previewRenderer.resize(w,h,1);previewCopy.width=w;previewCopy.height=h;previewModel.distance=12;previewModel.time=time;previewModel.lane=1;previewModel.lateral=0;previewModel.items=[{id:1,lane:0,s:37,type:'cab'},{id:2,lane:2,s:24,type:'star'},{id:3,lane:1,s:57,type:'barrier'}];
        previewRenderer.render(previewModel,{preview:true,time});previewCopy.getContext('2d').drawImage(previewCanvas,0,0,w,h);previewTime=time;
      }
      c.drawImage(previewCopy,0,0,w,h);
    } catch (_) {
      // A readable card for software-only canvas environments, never a second game.
      c.fillStyle='#91b2c4';c.fillRect(0,0,w,h);c.fillStyle='#4f656d';for(let i=0;i<11;i++)c.fillRect(i*w/10,h*.3+(i%3)*12,w/14,h);c.fillStyle='#ffd174';c.font='900 '+Math.min(38,h/5)+'px system-ui';c.textAlign='center';c.fillText('NEW YORK RUSH',w/2,h*.67);
    }
  }
  const api={View,COPY,destinationText,open:options=>new View(options),preview,releasePreview};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.NYRushUI=api;
})(typeof window==='object'?window:globalThis);
