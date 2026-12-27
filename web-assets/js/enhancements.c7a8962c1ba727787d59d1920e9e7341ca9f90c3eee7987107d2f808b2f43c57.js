// Hub presentation and navigation. Arena gameplay remains in the supplied engine.
(() => {
    const tr = text => window.HubI18n ? HubI18n.translate(String(text)) : String(text);
    const ui = ((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{
        de: ['Fortschritt speichern','Nur diese Sitzung','Speicherung aktiv','Speicherung deaktivieren','Alte Spielstände bleiben erhalten. Löschen ist separat möglich.','Speichern nicht verfügbar','Spiele, Erfolge und Einstellungen auf diesem Gerät speichern.','Alle Spiele','Hub & Browseroberfläche','Integration, Navigation, Übersetzungen und animierte Spiel-Demos.','Ultimate Arena basiert auf der bereitgestellten HTML-Version.','Snake ist eine Browser-Übertragung der bereitgestellten Python-Version. Die Python-Datei bleibt unverändert.','HTML5 Canvas und JavaScript; Python-Original: Pygame.','Danke fürs Spielen und Testen!','Neue Runde','Zum Hub','Dauerhaft gespeicherte Spielstände, Erfolge und Einstellungen dieses Hubs werden gelöscht.','Noch gesperrt','Freigeschaltet','Erfolge insgesamt','Erst sammeln, dann ausweichen','Goldene Punkte sammeln','Rollen wechseln bei Berührung','Waffen einsammeln und den Boss treffen','Steuere die Figur','Daten konnten nicht vollständig gelöscht werden.','Speicherung aus. Vorhandene Spielstände bleiben erhalten.'],
        en: ['Save progress','This session only','Saving enabled','Disable saving','Previous saves are retained. Deleting is a separate action.','Saving unavailable','Save games, achievements and settings on this device.','All games','Hub & browser interface','Integration, navigation, translations and animated game demos.','Ultimate Arena is based on the supplied HTML version.','Snake is a browser port of the supplied Python version. The Python file is unchanged.','HTML5 Canvas and JavaScript; Python original: Pygame.','Thanks for playing and testing!','New round','Game hub','Permanently saved progress, achievements and settings for this hub will be deleted.','Locked','Unlocked','Total achievements','Collect, then dodge','Collect golden points','Touch to swap roles','Collect weapons and hit the boss','Move the player','Some data could not be deleted.','Saving disabled. Previous saves are retained.'],
        fr: ['Enregistrer la progression','Cette session uniquement','Sauvegarde activée','Désactiver la sauvegarde','Les anciennes sauvegardes sont conservées. La suppression est séparée.','Sauvegarde indisponible','Enregistrer les parties, succès et réglages sur cet appareil.','Tous les jeux','Hub et interface navigateur','Intégration, navigation, traductions et démonstrations animées.','Ultimate Arena utilise la version HTML fournie.','Snake est une adaptation navigateur de la version Python fournie. Le fichier Python reste inchangé.','HTML5 Canvas et JavaScript ; original Python : Pygame.','Merci de jouer et de tester !','Nouvelle partie','Hub des jeux','La progression, les succès et les réglages enregistrés pour ce hub seront supprimés.','Verrouillé','Débloqué','Total des succès','Ramassez, puis esquivez','Ramassez les points dorés','Touchez pour échanger les rôles','Ramassez les armes et touchez le boss','Déplacez le joueur','Certaines données n’ont pas pu être supprimées.','Sauvegarde désactivée. Les anciennes parties sont conservées.'],
        es: ['Guardar progreso','Solo esta sesión','Guardado activado','Desactivar guardado','Las partidas anteriores se conservan. Se eliminan por separado.','Guardado no disponible','Guardar partidas, logros y ajustes en este dispositivo.','Todos los juegos','Hub e interfaz del navegador','Integración, navegación, traducciones y demostraciones animadas.','Ultimate Arena se basa en la versión HTML proporcionada.','Snake es una adaptación al navegador de la versión Python proporcionada. El archivo Python no cambia.','HTML5 Canvas y JavaScript; original Python: Pygame.','¡Gracias por jugar y probar!','Nueva partida','Centro de juegos','Se eliminarán el progreso, los logros y los ajustes guardados de este hub.','Bloqueado','Desbloqueado','Total de logros','Recoge y esquiva','Recoge puntos dorados','Toca para intercambiar roles','Recoge armas y golpea al jefe','Mueve al jugador','No se pudieron eliminar algunos datos.','Guardado desactivado. Las partidas anteriores se conservan.']
    });
    const u = index => (ui[HubI18n.language] || ui.de)[index];
    const achievementAdditions = [
        ['royal_first','Am Kartentisch','Schließe eine Royal-Cards-Runde ab.','royal_games',1],
        ['royal_win','Gute Hand','Gewinne eine Royal-Cards-Runde.','royal_wins',1],
        ['royal_memory','Paare im Kopf','Finde alle acht Memory-Paare.','royal_memory',1],
        ['play_100','Stammgast','Spiele 100 Runden insgesamt','games_played',100],
        ['coop_20','Starkes Team','Spiele 20 Runden im Co-op','coop_played',20],
        ['survive_180','Langer Atem','Überlebe 180 Sekunden','max_survived',180],
        ['survive_300','Fünf Minuten Ruhm','Überlebe 300 Sekunden','max_survived',300],
        ['catch_50','Fangprofi','Fange 50 Mal einen Spieler','catches',50],
        ['pu_100','Extras für alle','Sammle 100 Powerups','powerups',100],
        ['wep_100','Voll ausgerüstet','Sammle 100 Waffen','weapons',100],
        ['maps_8','Entdecker','Spiele auf allen 8 Karten','maps_explored',8],
        ['modes_5','Vielseitig','Probiere alle 5 Arena-Modi','modes_explored',5],
        ['snake_1','Schlangenstart','Beende deine erste Snake-Runde','snake_games',1],
        ['snake_10','Schlangenfreund','Beende 10 Snake-Runden','snake_games',10],
        ['snake_25','Apfelkorb','Sammle 25 Äpfel in Snake','snake_apples',25],
        ['snake_100','Obstgarten','Sammle 100 Äpfel in Snake','snake_apples',100],
        ['snake_score_25','Lang und länger','Erreiche 25 Punkte in Snake','snake_best',25],
        ['snake_score_100','Schlangenmeister','Erreiche 100 Punkte in Snake','snake_best',100],
        ['snake_combo','Kombo-König','Erreiche eine 5er-Kombo in Snake','snake_combo',5],
        ['breaker_1','Erster Aufschlag','Beende eine Runde Neon Breaker','breaker_games',1],
        ['breaker_bricks','Stein für Stein','Zerstöre 100 Blöcke in Neon Breaker','breaker_bricks',100],
        ['breaker_score','Neon-Rekord','Erreiche 5000 Punkte in Neon Breaker','breaker_best',5000],
        ['breaker_win','Lichtspiel-Meister','Schaffe alle fünf Neon-Breaker-Level','breaker_wins',1],
        ['rally_first','Court Club','Beende eine Runde Neon Rally','rally_games',1],
        ['rally_win','Satz und Sieg','Gewinne Neon Rally gegen den Computer','rally_wins',1],
        ['rally_hits','Hin und her','Triff den Ball 100 Mal in Neon Rally','rally_hits',100],
        ['rally_long','Ballwechsel','Erreiche 15 Treffer in einem Ballwechsel','rally_longest',15],
        ['orbit_first','Abflug','Beende eine Runde Orbit Dash','orbit_games',1],
        ['orbit_stars','Sternensammler','Sammle 100 Sterne in Orbit Dash','orbit_stars',100],
        ['orbit_time','Eine Minute im All','Überlebe 60 Sekunden in Orbit Dash','orbit_time',60],
        ['orbit_score','Sternenrekord','Erreiche 5000 Punkte in Orbit Dash','orbit_best',5000],
        ['prism_first','Prismenstart','Beende eine Runde Prism Merge','prism_games',1],
        ['prism_merge','Stein für Steinchen','Verschmelze 100 Steinpaare in Prism Merge','prism_merges',100],
        ['prism_512','Leuchtkristall','Erreiche einen 512er-Stein','prism_tile',512],
        ['prism_2048','Prismenmeister','Erreiche den 2048er-Stein','prism_tile',2048],
        ['cloud_first','Wolkenhüpfer','Beende eine Runde Cloud Hop','cloud_games',1],
        ['cloud_height','Hoch hinaus','Erreiche 250 Meter in Cloud Hop','cloud_height',250],
        ['cloud_stars','Himmelslichter','Sammle 100 Sterne in Cloud Hop','cloud_stars',100],
        ['cloud_bounce','Federleicht','Lande 100 Mal auf einer Insel','cloud_bounces',100],
        ['tower_first','Burgwache','Beende eine Runde Tower Bastion','tower_games',1],
        ['tower_siege','Belagerungsprofi','Schließe eine Turm-Herausforderung ab','tower_challenge_games',1],
        ['arena_event','Sondereinsatz','Schließe eine Runde mit einem Arena-Ereignis ab','arena_event_games',1],
        ['prism_time','Gegen die Zeit','Erreiche 512 Punkte im Prism-Zeitangriff','prism_time_best',512],
        ['crystal_mission','Kristallauftrag','Schließe drei Crystal-Run-Aufträge ab','crystalrun_missions',3],
        ['snake_variant','Schlangenmix','Spiele drei unterschiedliche Snake-Varianten','snake_variant_count',3],
        ['tower_waves','Wellenbrecher','Erreiche Welle 8 in Tower Bastion','tower_waves',8],
        ['tower_kills','Geschützmeister','Besiege 100 Monster in Tower Bastion','tower_kills',100],
        ['tower_build','Bauleiter','Baue 10 Geschütze in Tower Bastion','tower_built',10],
        ['tower_upgrade','Feinmechaniker','Verbessere Geschütze 20 Mal in Tower Bastion','tower_upgrades',20],
        ['tower_boss','Bossjäger','Besiege 3 Bosse in Tower Bastion','tower_bosses',3],
        ['tower_perfect','Unberührte Burg','Gewinne Tower Bastion ohne ein Leben zu verlieren','tower_perfect',1],
        ['tower_gold','Goldreserve','Sammle 1000 Gold in einer Runde Tower Bastion','tower_gold_peak',1000],
        ['tower_morph','Alchemistische Wache','Kombiniere drei unterschiedliche MAX-Türme zu einem Morph','tower_morphs',1],
        ['tower_recycler','Zweite Chance','Verkaufe 10 Türme in Tower Bastion','tower_sold',10],
        ['tower_roster','Fünffache Verteidigung','Baue in einer Runde fünf verschiedene Turmtypen','tower_diverse',5],
        ['tower_storm','Sturmrufer','Lande 100 Spezialangriffe mit Frost und Sturm','tower_special_hits',100],
        ['tower_endless','Unendliche Wache','Erreiche Welle 20 im Unendlich-Modus','tower_endless_wave',20],
        ['crystalrun_first','Kristall-Kompass','Beende deinen ersten Lauf in Crystal Run 3D','crystalrun_games',1],
        ['crystalrun_gems','Kristallsammler','Sammle 50 Kristalle in Crystal Run 3D','crystalrun_gems',50],
        ['crystalrun_distance','Lichtgeschwindigkeit','Erreiche 2.000 Meter in Crystal Run 3D','crystalrun_distance',2000],
        ['crystalrun_flawless','Kristallklar','Beende einen Lauf ohne Treffer','crystalrun_clean_runs',1],
        ['crystalrun_gems_100','Kristallpfad','Sammle insgesamt 100 Kristalle','crystalrun_gems',100],
        ['crystalrun_two_worlds','Weltenbummler','Beende einen Lauf in zwei unterschiedlichen Kristallwelten','crystalrun_worlds_visited',2],
        ['crystalrun_all_worlds','Expeditionsmeister','Beende einen Lauf in allen drei Kristallwelten','crystalrun_worlds_visited',3],
        ['ny_first','Big Apple','Beende deinen ersten New-York-Lauf','newyork_games',1],
        ['ny_5k','Rush Hour','Laufe 5.000 Meter durch New York','newyork_distance',5000],
        ['ny_stars','Broadway Lights','Sammle 100 Broadway-Sterne','newyork_stars',100],
        ['ny_corners','Around the Block','Biege 20 Mal um eine Straßenecke ab','newyork_turns',20],
        ['ny_metro','Next Stop: 42 St','Betritt fünf U-Bahn-Stationen','newyork_subway_visits',5],
        ['golf_first','Abschlag','Beende deinen ersten Minigolf-Cup','minigolf_games',1],
        ['golf_party','Viererflight','Spiele einen Cup mit vier Personen','minigolf_four_player_cups',1],
        ['salvage_first','Erste Bergung','Beende deine erste Neon-Salvage-Expedition','salvage_games',1],
        ['salvage_cargo','Goldene Route','Liefere 25 Frachten zur Basis','salvage_deliveries',25],
        ['salvage_kills','Trümmerfeld','Zerlege 100 Asteroiden','salvage_kills',100],
        ['weekly_first','Wochenstarter','Schließe eine Wochenaufgabe ab','weekly_challenges',1],
        ['quest_first','Arcade-Reise','Schließe eine Hub-Quest ab','quest_completions',1],
        ['eggs_three','Aufmerksame Augen','Finde drei versteckte Hub-Easter-Eggs','easter_eggs_found',3]
    ];
    achievementAdditions.forEach(([id,name,desc,req_key,req_val]) => ACHIEVEMENTS.push({id,name,desc,req_key,req_val}));
    ACHIEVEMENTS.filter(a=>a.req_key==='games_played').forEach(a=>a.req_key='hub_rounds');
    function countHubRounds(value){const total=['games_played','snake_games','breaker_games','rally_games','orbit_games','prism_games','cloud_games','tower_games','crystalrun_games','newyork_games','minigolf_games','salvage_games','royal_games'].reduce((sum,key)=>sum+Math.max(0,Number(value[key])||0),0);value.hub_rounds=Math.max(Number(value.hub_rounds)||0,total);}
    countHubRounds(stats);
    let customButtons = [], renderedButtons = [], previousButtonSignature = '', panelState = '', returnState = 'MENU', quitFrom = 'MENU';
    const panelPages = ['LEGAL','CREDITS','ACHIEVEMENTS','SETTINGS','DELETE_CONFIRM','PROFILE','FRIENDS'];
    let panelHistory = [];
    const audioText = ((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{
        de:['Klang','Hintergrundmusik','Spieleffekte','Lautstärke','Alles stummschalten','Die aktive Musik und Effekte entstehen im Browser. Zusätzliche KI-Aufnahmen über Background Music (Ceyhun Aslan) mit Google Lyria sind bis zum Nachweis der erforderlichen Nutzungslizenzen deaktiviert und nicht im Uploadpaket enthalten. Eine Quellenangabe allein ersetzt keine Lizenz.','Ton an','Ton aus'],
        en:['Audio','Background music','Sound effects','Volume','Mute all','Active music and effects are generated in your browser. Additional AI recordings through Background Music (Ceyhun Aslan), using Google Lyria, are disabled and excluded from the upload package until the required usage licenses are documented. A credit alone does not replace a license.','Sound on','Sound off'],
        fr:['Audio','Musique de fond','Effets sonores','Volume','Tout couper','La musique active et les effets sont produits dans le navigateur. Les enregistrements IA de Background Music (Ceyhun Aslan), avec Google Lyria, sont désactivés et exclus du paquet publié en attendant les licences nécessaires. Un crédit ne remplace pas une licence.','Son activé','Son coupé'],
        es:['Audio','Música de fondo','Efectos de sonido','Volumen','Silenciar todo','La música activa y los efectos se generan en el navegador. Las grabaciones de IA de Background Music (Ceyhun Aslan), con Google Lyria, están desactivadas y excluidas del paquete hasta documentar las licencias necesarias. Un crédito no sustituye una licencia.','Sonido activado','Sonido desactivado']
    });
    const at = index => (audioText[HubI18n.language] || audioText.de)[index];
    function onlineTheme(){const game=onlineView?.currentGame||'rally';return game.startsWith('arena')?'arena':['snake','tower','minigolf','salvage'].includes(game)?game:'rally';}
    function onlineScene(){const session=onlineView?.client?.state;if(!session||session.phase==='lobby')return 'hub';return onlineView?.currentGame==='arena-boss'?'boss':onlineTheme();}
    const gameTheme=()=>state==='SALVAGE'?'salvage':state==='NYRUN'?'newyork':state==='MINIGOLF'?'minigolf':state==='ONLINE'?onlineTheme():state==='CRYSTALRUN'?'crystalrun':state==='PRISM'?'prism':state==='CLOUD'?'cloud':state==='TOWER'?'tower':state==='RALLY'?'rally':state==='ORBIT'?'orbit':state==='SNAKE'?'snake':state==='BREAKER'?'breaker':['MENU','PLAYING','PAUSED','GAME_OVER','TUTORIAL'].includes(state)?'arena':'hub';
    const feelCopy=((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{
        de:['Spielgefühl','Controller-Vibration','Vibrationsstärke','Vibration testen','Unterstützte Controller reagieren kurz auf Spielereignisse.','Zusätzliche Animationen','Musiklautstärke','Effektlautstärke','Musikstil','Lebendig','Entspannt','Arcade','Nächste Melodie','Erfolg freigeschaltet','Vibration hier nicht verfügbar','1–2 Spieler · Fangen & Überleben','1–2 Spieler · Äpfel & Kombos','1 Spieler · Fünf Neon-Level','Vierzehn Spiele. Dein kleiner Arcade-Abend.','Musik','Musik an','Musik aus','Vibration gesendet','Klangprobe'],
        en:['Game feel','Controller vibration','Vibration strength','Test vibration','Supported controllers give short responses to game events.','Extra animations','Music volume','Effects volume','Music style','Dynamic','Relaxed','Arcade','Next tune','Achievement unlocked','Vibration unavailable here','1–2 players · Tag & survival','1–2 players · Apples & combos','1 player · Five neon levels','Fourteen games. Your little arcade night.','Music','Music on','Music off','Vibration sent','Sound preview'],
        fr:['Sensations de jeu','Vibration des manettes','Intensité des vibrations','Tester la vibration','Les manettes compatibles réagissent brièvement aux événements.','Animations supplémentaires','Volume de la musique','Volume des effets','Style musical','Dynamique','Détendu','Arcade','Mélodie suivante','Succès débloqué','Vibration indisponible ici','1–2 joueurs · Poursuite et survie','1–2 joueurs · Pommes et combos','1 joueur · Cinq niveaux néon','Quatorze jeux. Votre soirée arcade.','Musique','Musique activée','Musique coupée','Vibration envoyée','Écouter un effet'],
        es:['Sensaciones de juego','Vibración del mando','Intensidad de vibración','Probar vibración','Los mandos compatibles responden brevemente a los eventos.','Animaciones adicionales','Volumen de música','Volumen de efectos','Estilo musical','Dinámico','Relajado','Arcade','Siguiente melodía','Logro desbloqueado','Vibración no disponible aquí','1–2 jugadores · Atrapar y sobrevivir','1–2 jugadores · Manzanas y combos','1 jugador · Cinco niveles néon','Catorce juegos. Tu noche de arcade.','Música','Música activada','Música desactivada','Vibración enviada','Probar sonido']
    });
    const ft=index=>(feelCopy[HubI18n.language]||feelCopy.de)[index];
    const sound=(name,targets,meta)=>{
        HubAudio.setTheme(gameTheme());const result=HubAudio.play(name,meta);
        if(typeof onlineArenaBridge!=='undefined'&&onlineArenaBridge?.active&&!onlineArenaBridge.remoteOnly&&['start','pause','resume','arena_power','arena_weapon','arena_point','arena_boss','arena_tag','damage','win','gameover','salvage_enemy'].includes(name))onlineArenaBridge.recordSound?.(name);
        const pattern=({arena_tag:'hit',arena_point:'pickup',arena_power:'combo',arena_weapon:'combo',arena_boss:'hit',damage:'hit',snake_eat:'pickup',snake_bonus:'combo',snake_combo:'combo',snake_end:'hit',golden:'combo',win:'win',achievement:'win',brick:'brick',paddle:'bounce',bonus_wide:'combo',bonus_slow:'combo',bonus_life:'win',secret:'secret'})[name];
        if(pattern)HubFeedback.pulse(pattern,targets||(gameTheme()==='arena'?arenaPads():HubFeedback.pads().slice(0,1)));
        return result;
    };
    const hiddenSequence=HubFeedback.sequence();let eggTime=-1,eggStamp=0,hoverLabel='';
    const miniSequences={hub:HubFeedback.sequence(['KeyS','KeyT','KeyA','KeyR']),snake:HubFeedback.sequence(['KeyM','KeyO','KeyO']),breaker:HubFeedback.sequence(['KeyW','KeyO','KeyW'])};
    let miniKind='',miniElapsed=-1,miniStamp=0;
    function miniMenu(){return state==='HUB'?'hub':state==='SNAKE'&&snakeView?.page==='menu'?'snake':state==='BREAKER'&&breakerView?.model.phase==='menu'?'breaker':'';}
    function clearMini(){miniKind='';miniElapsed=-1;Object.values(miniSequences).forEach(sequence=>sequence.clear());}
    function recordEgg(id){const found=Array.isArray(stats.easter_egg_ids)?stats.easter_egg_ids:[];if(found.includes(id))return;stats.easter_egg_ids=[...found,id];stats.easter_eggs_found=stats.easter_egg_ids.length;save_stats(stats);}
    function drawMini(context,kind,w,h){
        if(miniKind!==kind||miniElapsed<0)return;
        if(miniMenu()!==kind){clearMini();return;}
        const now=performance.now();miniElapsed+=Math.min(100,Math.max(0,now-miniStamp));miniStamp=now;
        if(miniElapsed>=5000){clearMini();return;}
        const motion=HubFeedback.getSettings().motion&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        HubPresentation.tinySecret(context,kind,miniElapsed,w,h,motion);
    }
    const gameCounters={royal:'royal_games',arena:'games_played',snake:'snake_games',breaker:'breaker_games',rally:'rally_games',orbit:'orbit_games',prism:'prism_games',cloud:'cloud_games',tower:'tower_games',crystalrun:'crystalrun_games',newyork:'newyork_games',minigolf:'minigolf_games',salvage:'salvage_games'};
    const saveOriginal=save_stats;let knownAchievements=new Set(ACHIEVEMENTS.filter(a=>(Number(stats[a.req_key])||0)>=a.req_val).map(a=>a.id));
    save_stats=function(value){countHubRounds(value);saveOriginal(value);window.HubSocial?.queuePublish();window.HubCloudAchievements?.changed();const done=ACHIEVEMENTS.filter(a=>(Number(value[a.req_key])||0)>=a.req_val),fresh=done.filter(a=>!knownAchievements.has(a.id));knownAchievements=new Set(done.map(a=>a.id));if(fresh.length){HubPresentation.notifyAchievements(fresh,{label:ft(13),translate:tr});sound('achievement');}};

    let demoTime = 0, demoPaused = false, lastDemoStamp = 0;
    let royalView=null,schrottflitzerView=null;
    let snakeView = null, breakerView = null, arcadeView = null, bonusView = null, onlineView = null, crystalRunView = null, salvageView = null;
    const extra = {
        language: new Rect(1510, 32, 360, 56), hubCredits: new Rect(490, 780, 440, 62), hubAchievements: new Rect(990,780,440,62),
        save: new Rect(570, 670, 780, 64), hubQuit: new Rect(1510, 978, 360, 58),
        exitBack: new Rect(610, 580, 700, 76), exitConfirm: new Rect(610, 684, 700, 76),
        demoPrev: new Rect(390, 892, 220, 64), demoPause: new Rect(650, 892, 620, 64), demoNext: new Rect(1310, 892, 220, 64),
        newRound: new Rect(500, 670, 420, 64), resultMenu: new Rect(1000, 670, 420, 64),
        mute: new Rect(30, 978, 250, 58), arenaEvent: new Rect(610, 882, 700, 58)
    };
    btns.hubArena=new Rect(204,564,452,66);btns.hubSoon1=new Rect(734,564,452,66);btns.hubSoon2=new Rect(1264,564,452,66);
    extra.save=new Rect(570,713,780,58);extra.hubCredits=new Rect(490,844,440,60);extra.hubAchievements=new Rect(990,844,440,60);
    const hubSettings=new Rect(750,32,420,56);
    const style = document.createElement('style');
    style.textContent = `
      .hub-game-toolbar button{font:600 14px Arial,sans-serif!important;color:#edf6ff!important;background:#20334a!important;border:1px solid #59718c!important;border-radius:10px!important;min-height:40px!important;padding:9px 14px!important}\n      .hub-game-toolbar button:focus-visible{outline:3px solid #6ef5e2;outline-offset:2px}\n      #canvasControls{position:absolute;pointer-events:none;z-index:3}
      #canvasControls button{position:absolute;pointer-events:auto;background:transparent;color:transparent;border:0;box-sizing:border-box;border-radius:8px;cursor:pointer;padding:0;overflow:hidden}
      #canvasControls button:focus-visible{outline:3px solid #fff;outline-offset:4px;background:rgba(0,235,235,.13)}
      #infoPanel{position:fixed;inset:0;z-index:8;background:radial-gradient(ellipse at 85% 0,#1c3346,transparent 48%),#0d1624;color:#f2f4ff;font:16px/1.65 system-ui,-apple-system,'Segoe UI',sans-serif;overflow:auto;scrollbar-gutter:stable;scroll-padding-block:90px 24px;touch-action:pan-y pinch-zoom;user-select:text;-webkit-user-select:text;padding:clamp(16px,4vw,48px);box-sizing:border-box}
      #infoPanel[hidden]{display:none}
      #infoPanel .inner{max-width:980px;margin:auto;min-width:0}
      #infoPanel header{display:flex;gap:16px;align-items:center;justify-content:space-between;flex-wrap:wrap;position:sticky;top:-1px;background:#0d1624;padding:12px 0;z-index:2}
      #infoPanel h1{font-size:clamp(27px,4vw,36px);line-height:1.15;letter-spacing:-.035em;margin:24px 0;color:var(--hub-ui-text,#eff7fa);overflow-wrap:anywhere}
      #infoPanel h1::after{content:'';display:block;width:40px;height:3px;border-radius:3px;background:var(--hub-accent,#9de8d4);margin-top:14px}
      #infoPanel h2{font-size:19px;line-height:1.3;letter-spacing:-.015em;margin:0 0 12px;color:var(--hub-ui-text,#e6f2f5)}
      #infoPanel p{margin:8px 0;white-space:pre-line;overflow-wrap:anywhere}
      #infoPanel section{background:var(--hub-ui-card,#172a38);border:1px solid var(--hub-ui-line,#405d70);border-radius:17px;padding:22px;margin:18px 0;min-width:0}
      #infoPanel button,#infoPanel select{font:inherit;line-height:1.35;min-width:44px;min-height:46px;background:var(--hub-ui-control,#253e50);color:var(--hub-ui-text,#edf5fa);border:1px solid var(--hub-ui-line,#678396);border-radius:11px;padding:10px 14px;white-space:normal;overflow-wrap:anywhere;max-width:100%;cursor:pointer;box-sizing:border-box}
      .hub-settings-shortcuts{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0 22px}.hub-settings-shortcuts button{min-height:44px;padding:9px 14px!important;margin:0!important;font-size:.9rem!important;background:var(--hub-ui-control,#253b4b)!important;color:inherit!important}.hub-settings-target{scroll-margin-top:130px}.hub-settings-target h2:focus-visible{outline:2px solid #f9da91;outline-offset:5px;border-radius:3px}@media(max-width:550px){.hub-settings-shortcuts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.hub-settings-shortcuts button{min-width:0;overflow-wrap:anywhere}.hub-settings-target{scroll-margin-top:155px}}
      #infoPanel button:focus-visible,#infoPanel select:focus-visible,#infoPanel input:focus-visible,#infoPanel a:focus-visible{outline:3px solid #f9da91;outline-offset:3px}
      #infoPanel a{color:#70e6ff;overflow-wrap:anywhere}
      #infoPanel .row{display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin:8px 0;padding:8px 0}
      #infoPanel .row label{flex:1;min-width:170px}
      #infoPanel .row>label,#infoPanel .row>span{flex:1 1 170px;min-width:0}#infoPanel input[type=range]{flex:1 1 180px;width:100%;max-width:320px;min-width:0;min-height:44px;accent-color:var(--hub-accent,#70e6ff);cursor:pointer}#infoPanel .row output{min-width:42px;text-align:right;font-variant-numeric:tabular-nums;color:#f4dc9a}
      #infoPanel .achievement{display:grid;grid-template-columns:minmax(0,1fr) 110px;gap:16px}
      #infoPanel .achievement h2{color:#fff;font-size:21px} #infoPanel .achievement p{font-size:16px}
      #infoPanel progress{width:100%;accent-color:#00ebeb} #infoPanel .unlocked{border-color:#d5ac46}
      #infoPanel .notice{border-left:4px solid #ffd428;padding-left:16px;color:#e5dbb5}
      #infoPanel .profile-account{border-left:4px solid #b59aff;overflow-wrap:anywhere}
      #infoPanel .profile-account-actions{display:flex;flex-wrap:wrap;gap:10px}
      #infoPanel .profile-account button{min-height:44px;max-width:100%;white-space:normal;overflow-wrap:anywhere}
      #infoPanel .profile-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin:14px 0}
      #infoPanel .profile-card{background:linear-gradient(145deg,#20364f,#172538);border:1px solid #4d6880;border-radius:16px;padding:16px;min-width:0}
      #infoPanel .profile-card strong{display:block;color:#f4dc9a;font-size:23px;overflow-wrap:anywhere}
      #infoPanel .profile-card small{color:#b9cbde}
      #infoPanel .egg-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px}
      #infoPanel .egg-card{padding:13px;border-radius:14px;background:#121c2a;border:1px solid #40506a;color:#8d98a8;text-align:center}
      #infoPanel .egg-card.found{background:linear-gradient(135deg,#293553,#3b3155);border-color:#e7c87a;color:#fff0bd}
      #infoPanel .egg-icon{font-size:27px;display:block;margin-bottom:4px;filter:grayscale(1);opacity:.45}
      #infoPanel .egg-card.found .egg-icon{filter:none;opacity:1}
      #infoPanel .profile-achievements{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
      #infoPanel .profile-achievement{border:1px solid #405579;background:#142135;border-radius:13px;padding:12px;min-width:0}
      #infoPanel .profile-achievement strong{display:block;overflow-wrap:anywhere}
      #infoPanel .profile-game-head{display:flex;align-items:center;gap:10px;margin-bottom:12px}#infoPanel .profile-game-head canvas{position:static;width:48px;height:48px;flex:0 0 48px}#infoPanel .profile-game-head h3{margin:0;font:700 17px/1.3 system-ui;color:#f2f8ff;overflow-wrap:anywhere}#infoPanel .profile-game-card{border-top:3px solid var(--game-color);font-variant-numeric:tabular-nums}#infoPanel .profile-game-card p{font-size:13px;line-height:1.45;color:#c4d6e6}#infoPanel .profile-game-card progress{accent-color:var(--game-color);height:8px;display:block;margin:9px 0 4px}#infoPanel .collection-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:12px 0}#infoPanel .collection-item{border:1px solid #41556d;border-radius:13px;padding:12px;min-width:0;color:#a8b9cd;background:#101f31}#infoPanel .collection-item.owned{border-color:#739787;color:#ecfff3;background:#1a3639}#infoPanel .collection-item strong{display:block;font-size:14px;line-height:1.35;overflow-wrap:anywhere}#infoPanel .collection-swatch{display:block;width:28px;height:28px;border-radius:9px;margin-bottom:8px;border:1px solid #ffffff55;opacity:.35}#infoPanel .owned .collection-swatch{opacity:1}#infoPanel .collection-item small{display:block;font-size:11px;margin-top:5px}#infoPanel .collection-item progress{height:6px;margin:7px 0 0}#infoPanel .profile-empty{color:#bdd3e7;border:1px dashed #4d6880;padding:13px;border-radius:12px}#infoPanel .profile-summary{grid-template-columns:repeat(4,minmax(0,1fr))}#infoPanel .profile-summary small{display:block;font-size:13px}#infoPanel .profile-summary span{display:block;font-size:23px;margin-bottom:7px}
      @media(max-width:680px){#infoPanel .profile-summary{grid-template-columns:repeat(2,minmax(0,1fr))}#infoPanel .collection-grid{grid-template-columns:repeat(2,minmax(0,1fr))}#infoPanel .profile-grid{grid-template-columns:repeat(2,minmax(0,1fr))}#infoPanel .profile-card{padding:12px}#infoPanel .profile-game-head{flex-direction:column;align-items:flex-start;gap:7px}#infoPanel .profile-game-head h3{font-size:15px}}
      @media(max-width:520px){#infoPanel{font-size:16px}#infoPanel section{padding:18px}.achievement{gap:10px!important;grid-template-columns:minmax(0,1fr) 85px!important}}
      html.hub-high-contrast #infoPanel,html.hub-high-contrast #deviceScreen{filter:contrast(1.18)}
      html.hub-high-contrast #infoPanel section,html.hub-high-contrast #deviceScreen .game-tile,html.hub-high-contrast #deviceScreen .hub-library{border-color:#fff!important}
      html.hub-large-text #infoPanel{font-size:21px}html.hub-large-text #infoPanel button{font-size:1.08em}
      html.hub-large-text #deviceScreen button,html.hub-large-text #deviceScreen a.game-open{font-size:18px}html.hub-large-text #deviceScreen .game-tile p,html.hub-large-text #deviceScreen .device-meta,html.hub-large-text #deviceScreen .hub-results{font-size:16px}
      #gameCanvas{touch-action:none}
      #infoPanel[data-page=SETTINGS] .inner{max-width:900px}#infoPanel[data-page=SETTINGS] section>p{max-width:74ch;color:var(--hub-ui-muted,#b9cddc);font-size:.92em;line-height:1.7}
      #infoPanel .row+.row{border-top:1px solid color-mix(in srgb,var(--hub-ui-line,#526d80) 35%,transparent)}
      #infoPanel button[aria-pressed=true]{border-color:#7ab5a2;background:var(--hub-ui-positive-bg,#245048);color:var(--hub-ui-positive,#d2ffec);font-weight:700}
      #infoPanel :is(button,select,input,a){scroll-margin-block:90px 24px}#infoPanel progress{border-radius:8px;overflow:hidden;min-height:7px}
      #infoPanel[data-page=PROFILE] .profile-card{box-shadow:none}.hub-large-text #infoPanel section>p{font-size:1em}
      @media(max-width:520px){#infoPanel{scrollbar-gutter:auto}#infoPanel section{padding:16px}#infoPanel header{gap:10px}#infoPanel header button,#infoPanel header select{font-size:.9em}#infoPanel .row{gap:9px}#infoPanel .row>label,#infoPanel .row>span{flex-basis:145px}#infoPanel input[type=range]{flex-basis:150px}}
    
      #infoPanel .hub-audio-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:10px}
      #infoPanel .hub-audio-actions button{margin:0;min-height:44px}
      #infoPanel .hub-audio-track{padding:10px 13px;border-left:3px solid var(--hub-ui-link,#95d8c8);background:var(--hub-ui-soft,#203b49);border-radius:0 9px 9px 0;font-size:.9em;color:var(--hub-ui-text,#eef4f2);margin-block:16px 0}
`;
    document.head.appendChild(style);
    const controls = document.createElement('div'); controls.id = 'canvasControls'; controls.setAttribute('aria-label', 'Game navigation'); document.body.appendChild(controls);
    const panel = document.createElement('article'); panel.id = 'infoPanel'; panel.hidden = true; document.body.appendChild(panel);
    let friendsNotice=null;
    for (const event of ['mousedown','mouseup','touchstart','touchmove','touchend','click','wheel']) panel.addEventListener(event, e => e.stopPropagation());
    const textCenterOriginal = textCenter;
    textCenter = function(context,text,font,color,x,y,maxWidth) {
        const translated = tr(text);
        const availableWidth = maxWidth || Math.max(40, Math.min(x, WIDTH-x)*2-48);
        let size = parseFloat(font.match(/([\d.]+)px/)[1]);
        context.font = font;
        if(context.measureText(translated).width > availableWidth) { size *= availableWidth/context.measureText(translated).width; font = font.replace(/[\d.]+px/, `${size}px`); }
        textCenterOriginal(context,translated,font,color,x,y);
    };
    const drawTextOriginal = drawText;
    drawText = function(context,text,font,color,x,y,maxWidth) {
        const translated = tr(text), limit = maxWidth || WIDTH-x-30;
        context.font = font;
        const width = context.measureText(translated).width;
        if(width > limit) font = font.replace(/([\d.]+)px/, (_,n) => `${Number(n)*limit/width}px`);
        drawTextOriginal(context,translated,font,color,x,y);
    };
    drawAnimatedButton = function(context,rect,label,pos,anim=0,accent=null) {
        const hover = rect.collidepoint(pos.x,pos.y), next = (Number.isFinite(anim)?anim:0)+((hover?1:0)-(Number.isFinite(anim)?anim:0))*.18;
        const destructive = ['Beenden','Spiel Beenden','Hub schließen'].includes(label);
        const base = accent==='start'?(label==='Snake'?[24,91,73]:label==='Neon Breaker'?[80,58,116]:[16,104,111]):destructive?[100,38,50]:[52,55,76];
        context.save(); context.fillStyle=toRGB(base.map(c=>Math.min(255,c+next*30))); roundRect(context,rect.x,rect.y,rect.w,rect.h,12);context.fill();
        context.lineWidth=hover?3:2; context.strokeStyle=hover?'#ffffff':'#858ca8';context.stroke();
        let size=accent==='start'?34:26; context.font=`${accent==='start'?'bold ':''}${size}px Arial`;
        const labelText=tr(label), measured=context.measureText(labelText).width;
        size=Math.min(size,size*(rect.w-32)/Math.max(1,measured),rect.h*.49);
        context.font=`${accent==='start'?'bold ':''}${size}px Arial`;context.textAlign='center';context.textBaseline='middle';context.fillStyle='#fff';context.fillText(labelText,rect.centerx,rect.centery,rect.w-32); context.restore();
        renderedButtons.push({rect,label:labelText,source:label,font:size});
        return next;
    };
    const arrowOriginal=drawArrowButton;
    drawArrowButton=function(context,rect,dir,pos) {
        arrowOriginal(context,rect,dir,pos);
        const name = Object.entries(btns).find(([,r])=>r===rect)?.[0] || dir;
        const labels={modeL:'Spielmodus',modeR:'Spielmodus',mapL:'Map / Spielfeld',mapR:'Map / Spielfeld',p1sL:'Spieler 1: Skin',p1sR:'Spieler 1: Skin',p1cL:'Spieler 1: Farbe',p1cR:'Spieler 1: Farbe',p2sL:'Spieler 2: Skin',p2sR:'Spieler 2: Skin',p2cL:'Spieler 2: Farbe',p2cR:'Spieler 2: Farbe'};
        renderedButtons.push({rect,label:tr(labels[name]||name)+(dir==='left'?' −':' +'),source:name});
    };
    function resetInput() { keys={};mouseButtons.left=false;clickTriggered=false;vjoys={fid1:null,fid2:null,p1:null,p2:null,base1:[0,0],base2:[0,0]}; }
    function go(next) { if(['QUESTS','CLOSED'].includes(next))next='HUB'; friendsNotice?.dispose();friendsNotice=null;resetInput();clearMini();hiddenSequence.clear();if(next!=='PLAYING'&&next!=='PAUSED')eggTime=-1;HubFeedback.stop();state=next;panelState='';scroll_y=0;if(!panelPages.includes(next))panelHistory=[];if(next==='TUTORIAL'){demoTime=0;demoPaused=false;lastDemoStamp=performance.now();}syncGameNavigation();if(next==='MENU')syncGameGuide(); }
    let accountStartTab='friends',accountView=null;
    function openAccount(tab='profile',from=state){const next=['friends','profile','settings'].includes(tab)?tab:'profile';if(state==='FRIENDS'&&accountView&&!accountView.closed){accountView.tab=next;accountView.target=null;accountView.drafts={};accountView.draw();panel.scrollTop=0;return;}accountStartTab=next;info('FRIENDS',from);}
    function info(next,from=state) { if(!panelPages.includes(from))panelHistory=[];if(from!==next)panelHistory.push(from);returnState=from;go(next); }
    function quit() { if(['HUB','MENU','CLOSED'].includes(state)){go('HUB');return;}quitFrom=state;go('QUIT_CONFIRM'); }
    function back() { sound('back');if(state==='QUIT_CONFIRM')go(quitFrom);else if(state==='CLOSED')go('HUB');else if(state==='TUTORIAL')go('MENU');else go(panelHistory.pop() || (returnState===state?'MENU':returnState)); }
    function btn(rect,label,action,accent) { drawAnimatedButton(ctx,rect,label,mousePos,0,accent); customButtons.push({rect,action}); }
    function cycleLanguage() { const list=HubI18n.languages;const index=list.findIndex(x=>x[0]===HubI18n.language);HubI18n.setLanguage(list[(index+1)%list.length][0]);panelState=''; }
    function languageLabel() { return tr('Sprache')+': '+HubI18n.languages.find(x=>x[0]===HubI18n.language)[1]; }
    function saveChoice() {
        if(HubStorage.enabled){HubStorage.disable();panelState='';return;}
        const sessionStats={...stats},sessionHighscores=highscores,sessionSnakeBest=Math.max(0,parseInt(HubStorage.getItem('snake17_highscore'),10)||0);
        if(!HubStorage.enable()){panelState='';return;}
        const old=load_stats();
        stats={...old,...sessionStats};
        for(const key of new Set(ACHIEVEMENTS.map(a=>a.req_key)))stats[key]=Math.max(Number(old[key])||0,Number(sessionStats[key])||0);
        for(const key of ['played_maps','played_modes'])stats[key]=[...new Set([...(Array.isArray(old[key])?old[key]:[]),...(Array.isArray(sessionStats[key])?sessionStats[key]:[])])];
        stats.maps_explored=stats.played_maps.length;stats.modes_explored=stats.played_modes.length;
        const saved=load_highscores();
        for(const mode of MODES){const a=saved[mode],b=sessionHighscores[mode];if(a.best_score===null||(b.best_score!==null&&b.best_score>a.best_score))saved[mode]=b;saved[mode].attempts=Math.max(a.attempts,b.attempts);}
        highscores=saved;save_stats(stats);save_highscores(highscores);HubI18n.setLanguage(HubI18n.preference);
        const savedSnakeBest=Math.max(0,parseInt(HubStorage.getItem('snake17_highscore'),10)||0);HubStorage.setItem('snake17_highscore',String(Math.max(sessionSnakeBest,savedSnakeBest)));
        HubAudio.setSettings({});HubFeedback.setSettings({});window.HubNavigation?.persist();window.HubTutorials?.persistSeen();window.HubAppearance?.persist();panelState='';
    }
    function snakePad(player){try{const raw=Array.from(navigator.getGamepads?.()||[]),slot=snakeView?.padSlots?.[player];return slot===undefined?HubFeedback.pads()[player]:raw[slot];}catch{return null;}}
    function openSnake() {
        go('SNAKE');
        snakeView=Snake17.open({onGuide:()=>showGameGuide('snake'),translate:tr,language:()=>HubI18n.language,storage:HubStorage,settings:stats.snake_options||{},onSettingsChange:value=>{stats.snake_options=value;save_stats(stats);},audio:HubAudio,onSound:(name,player)=>sound(({collect:'snake_eat',golden:'snake_bonus',combo:'snake_combo',gameover:'snake_end'})[name]||name,player===undefined?undefined:[snakePad(player)]),onExit:()=>{snakeView=null;go('HUB');},onRoundEnd:result=>{
            stats.snake_games=(Number(stats.snake_games)||0)+1;
            stats.snake_apples=(Number(stats.snake_apples)||0)+(Number(result.apples)||0);
            stats.snake_best=Math.max(Number(stats.snake_best)||0,Number(result.score)||0,Number(result.player2Score)||0);
            stats.snake_combo=Math.max(Number(stats.snake_combo)||0,Number(result.maxCombo)||0);stats.snake_modes_played=Array.isArray(stats.snake_modes_played)?stats.snake_modes_played:[];if(result.mode&&!stats.snake_modes_played.includes(result.mode))stats.snake_modes_played.push(result.mode);stats.snake_variant_count=Math.max(Number(stats.snake_variant_count)||0,Math.max(0,stats.snake_modes_played.length-1));save_stats(stats);
        }});
        decorateGame(snakeView,'snake');
        syncGameGuide();
    }
    function openBreaker(){
        go('BREAKER');
        breakerView=NeonBreaker.open({onGuide:()=>showGameGuide('breaker'),language:()=>HubI18n.language,audio:HubAudio,best:Number(stats.breaker_best)||0,onSound:sound,onExit:()=>{breakerView=null;go('HUB');},onRoundEnd:result=>{
            stats.breaker_games=(Number(stats.breaker_games)||0)+1;stats.breaker_bricks=(Number(stats.breaker_bricks)||0)+result.bricks;
            stats.breaker_best=Math.max(Number(stats.breaker_best)||0,result.score);if(result.won)stats.breaker_wins=(Number(stats.breaker_wins)||0)+1;save_stats(stats);
        }});
        decorateGame(breakerView,'breaker');
        syncGameGuide();
    }
    function openArcade(kind){
        go(kind.toUpperCase());
        arcadeView=ArcadeGames.open(kind,{onGuide:()=>showGameGuide(kind),language:()=>HubI18n.language,audio:HubAudio,best:Number(stats[kind+'_best'])||0,stats:()=>stats,world:()=>stats[kind+'_world']||(kind==='rally'?'court':'deep-space'),onWorldChange:world=>{stats[kind+'_world']=world;save_stats(stats);},motion:()=>HubFeedback.getSettings().motion&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
            onSound:(name,player)=>{HubAudio.setTheme(kind);HubAudio.play(name);const pattern=({rally_hit:'bounce',rally_point:'combo',orbit_star:'pickup',orbit_shield:'combo',damage:'hit',brick:'brick',win:'win',secret:'secret'})[name];if(pattern)HubFeedback.pulse(pattern,[arcadeView?.pads()[player||0]]);},
            onPause:()=>HubFeedback.stop(),onExit:()=>{arcadeView=null;go('HUB');},onRoundEnd:r=>{
                stats[kind+'_games']=(Number(stats[kind+'_games'])||0)+1;stats[kind+'_best']=Math.max(Number(stats[kind+'_best'])||0,r.score);
                if(kind==='rally'){stats.rally_hits=(Number(stats.rally_hits)||0)+r.hits;stats.rally_longest=Math.max(Number(stats.rally_longest)||0,r.rally);if(r.won&&r.solo)stats.rally_wins=(Number(stats.rally_wins)||0)+1;}
                else{stats.orbit_stars=(Number(stats.orbit_stars)||0)+r.stars;stats.orbit_time=Math.max(Number(stats.orbit_time)||0,r.seconds);}save_stats(stats);
            }});
        syncGameGuide();
    }
    function openOnline(game=null,code='',socialOptions={}){
        const generic=game===null;
        game=game==='arena'?'arena-catch':game||'rally';
        if(CODE_SAFE(game)){code=game;game='rally';}
        if(onlineView){if(code&&onlineView.client?.joined?.code===code)return true;onlineView.requestExit?.();return false;}
        go('ONLINE');onlineView=HubOnline.open({salvagePreferences:stats.salvage_controls,onSalvagePreferences:settings=>{stats.salvage_controls=settings;save_stats(stats);},game,code,...socialOptions,autoJoin:CODE_SAFE(code),resumeRoom:generic||CODE_SAFE(code),onGameSelect:mode=>{if(!onlineView?.client?.joined)window.HubNavigation?.observe('online/'+mode);},language:()=>HubI18n.language,audio:HubAudio,motion:()=>HubFeedback.getSettings().motion&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
            onSound:(name,mine,event)=>{HubAudio.play(name,{actor:event?.playerIndex});if(mine&&['rally_hit','rally_point','win'].includes(name))HubFeedback.pulse(name==='rally_hit'?'bounce':name==='win'?'win':'combo',[onlineView?.pad()]);},
            onPause:()=>HubFeedback.stop(),onExit:()=>{onlineView=null;go('HUB');},onRoundEnd:r=>{const key=onlineView.client.state.code+':'+onlineView.client.state.round;if(stats.online_last_result===key)return;stats.online_last_result=key;const gameType=onlineView.client.state.gameType||'rally';if(gameType==='rally'){stats.rally_games=(Number(stats.rally_games)||0)+1;stats.rally_online_games=(Number(stats.rally_online_games)||0)+1;if(r.won)stats.rally_online_wins=(Number(stats.rally_online_wins)||0)+1;}else if(gameType==='snake'){stats.snake_games=(Number(stats.snake_games)||0)+1;stats.snake_online_games=(Number(stats.snake_online_games)||0)+1;stats.snake_best=Math.max(Number(stats.snake_best)||0,Number(r.score)||0,Number(r.opponent)||0);}else if(gameType==='minigolf'){stats.minigolf_games=(Number(stats.minigolf_games)||0)+1;stats.minigolf_online_games=(Number(stats.minigolf_online_games)||0)+1;stats.minigolf_best=Math.max(Number(stats.minigolf_best)||0,Number(r.score)||0);stats.minigolf_strokes=(Number(stats.minigolf_strokes)||0)+(Number(r.rawScore)||0);if(r.players===4)stats.minigolf_four_player_cups=(Number(stats.minigolf_four_player_cups)||0)+1;if(r.won)stats.minigolf_online_wins=(Number(stats.minigolf_online_wins)||0)+1;}else if(gameType==='tower'){stats.tower_games=(Number(stats.tower_games)||0)+1;stats.tower_online_games=(Number(stats.tower_online_games)||0)+1;stats.tower_waves=Math.max(Number(stats.tower_waves)||0,Number(r.waves)||0);}else if(gameType==='salvage'){if(r.challenge){stats.salvage_challenges=NeonSalvageChallenges.mergeProgress(stats.salvage_challenges,r.challenge);}const boardKey=(r.challenge?'challenge_'+r.challenge.id:'arcade')+'_'+(r.players===1?'solo':'duo');stats['salvage_online_'+boardKey+'_best']=Math.max(Number(stats['salvage_online_'+boardKey+'_best'])||0,Number(r.score)||0);stats.salvage_online_games=(Number(stats.salvage_online_games)||0)+1;stats.salvage_online_best=Math.max(Number(stats.salvage_online_best)||0,Number(r.score)||0);stats.salvage_online_time=Math.max(Number(stats.salvage_online_time)||0,Number(r.seconds)||0);}else{stats.arena_online_games=(Number(stats.arena_online_games)||0)+1;if(r.won)stats.arena_online_wins=(Number(stats.arena_online_wins)||0)+1;}save_stats(stats);}
        });if(!CODE_SAFE(code))window.HubNavigation?.observe(generic?'online':'online/'+game);return true;
    }
    function CODE_SAFE(value){return /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/.test(String(value||'').toUpperCase());}
    function openBonus(kind){
        go(kind.toUpperCase());
        bonusView=BonusGames.open(kind,{onGuide:()=>showGameGuide(kind),language:()=>HubI18n.language,audio:HubAudio,best:Number(stats[kind+'_best'])||0,stats:()=>stats,timeAttack:kind==='prism'&&Boolean(stats.prism_time_attack),onTimeAttackChange:enabled=>{stats.prism_time_attack=enabled?1:0;save_stats(stats);},challengeId:kind==='tower'?(stats.tower_challenge||'balanced'):undefined,onChallengeChange:id=>{stats.tower_challenge=id;save_stats(stats);},world:()=>kind==='prism'?(stats.prism_world||'workshop'):(stats.cloud_world||'sky'),map:()=>stats.tower_map||'meadow',onWorldChange:world=>{if(kind==='prism')stats.prism_world=world;else if(kind==='cloud')stats.cloud_world=world;else if(kind==='tower')stats.tower_map=world;save_stats(stats);},onLoadoutChange:loadout=>{if(kind==='tower'){stats.tower_loadout=loadout;save_stats(stats);}},motion:()=>HubFeedback.getSettings().motion&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
            onSound:name=>{HubAudio.setTheme(kind);HubAudio.play(name);const pattern=({prism_merge:'combo',cloud_land:'bounce',cloud_boost:'combo',cloud_star:'pickup',tower_build:'pickup',tower_sell:'pickup',tower_upgrade:'combo',tower_morph:'win',tower_hit:'hit',tower_boss:'hit',tower_frost:'combo',tower_storm:'combo',tower_leak:'damage',tower_wave:'combo',win:'win',gameover:'hit'})[name];if(pattern)HubFeedback.pulse(pattern,[bonusView?.pad()]);},
            onPause:()=>HubFeedback.stop(),onExit:()=>{bonusView=null;go('HUB');},onRoundEnd:r=>{
                stats[kind+'_games']=(Number(stats[kind+'_games'])||0)+1;stats[kind+'_best']=Math.max(Number(stats[kind+'_best'])||0,r.score);
                if(kind==='prism'){stats.prism_merges=(Number(stats.prism_merges)||0)+r.merges;stats.prism_tile=Math.max(Number(stats.prism_tile)||0,r.tile);if(r.timeAttack){stats.prism_time_games=(Number(stats.prism_time_games)||0)+1;stats.prism_time_best=Math.max(Number(stats.prism_time_best)||0,r.score);}}
                else if(kind==='cloud'){stats.cloud_stars=(Number(stats.cloud_stars)||0)+r.stars;stats.cloud_bounces=(Number(stats.cloud_bounces)||0)+r.bounces;stats.cloud_height=Math.max(Number(stats.cloud_height)||0,r.height);}
                else{stats.tower_waves=Math.max(Number(stats.tower_waves)||0,r.waves);stats.tower_kills=(Number(stats.tower_kills)||0)+r.kills;stats.tower_built=(Number(stats.tower_built)||0)+(Number(r.built)||0);stats.tower_upgrades=(Number(stats.tower_upgrades)||0)+(Number(r.upgrades)||0);stats.tower_sold=(Number(stats.tower_sold)||0)+(Number(r.sold)||0);stats.tower_diverse=Math.max(Number(stats.tower_diverse)||0,Number(r.maxTowerTypes)||0);stats.tower_special_hits=(Number(stats.tower_special_hits)||0)+(Number(r.specialHits)||0);if(r.endless)stats.tower_endless_wave=Math.max(Number(stats.tower_endless_wave)||0,r.waves);stats.tower_bosses=(Number(stats.tower_bosses)||0)+(Number(r.bosses)||0);stats.tower_morphs=(Number(stats.tower_morphs)||0)+(Number(r.morphs)||0);stats.tower_gold_peak=Math.max(Number(stats.tower_gold_peak)||0,Number(r.maxGold)||0);if(r.perfect)stats.tower_perfect=(Number(stats.tower_perfect)||0)+1;if(r.won&&stats.tower_challenge!=='balanced')stats.tower_challenge_games=(Number(stats.tower_challenge_games)||0)+1;}
                save_stats(stats);
            }});
        syncGameGuide();
    }
    function openCrystalRun(){
        go('CRYSTALRUN');
        crystalRunView=CrystalRun.open({motion:()=>HubFeedback.getSettings().motion,onGuide:()=>showGameGuide('crystalrun'),stats:()=>stats,selectedWorld:()=>stats.crystalrun_world||'canyon',onWorldSelect:id=>{const world=CrystalRun.WORLDS.find(w=>w.id===id);if(!world||CrystalRun.worldProgress(world,stats)<1)return;stats.crystalrun_world=id;save_stats(stats);},language:()=>HubI18n.language,audio:HubAudio,best:Number(stats.crystalrun_best)||0,missionId:stats.crystalrun_mission||'collector',onMissionSelect:id=>{stats.crystalrun_mission=id;save_stats(stats);},onMissionComplete:r=>{stats.crystalrun_missions=(Number(stats.crystalrun_missions)||0)+1;stats.crystalrun_wallet=(Number(stats.crystalrun_wallet)||0)+(Number(r.reward)||12);stats.crystalrun_mission_ids=Array.isArray(stats.crystalrun_mission_ids)?stats.crystalrun_mission_ids:[];if(!stats.crystalrun_mission_ids.includes(r.id))stats.crystalrun_mission_ids.push(r.id);save_stats(stats);},
            wallet:()=>Number(stats.crystalrun_wallet)||0,unlockedSkins:()=>Array.isArray(stats.crystalrun_skins)?stats.crystalrun_skins:[],selectedSkin:()=>stats.crystalrun_skin||'classic',
            onSkinSelect:id=>{if(id==='classic'||(Array.isArray(stats.crystalrun_skins)&&stats.crystalrun_skins.includes(id))){stats.crystalrun_skin=id;save_stats(stats);}},
            onSkinPurchase:id=>{const skin=CrystalRun.SKINS.find(s=>s.id===id);if(!skin||id==='classic')return false;const balance=Number(stats.crystalrun_wallet)||0;if(balance<skin.cost)return false;stats.crystalrun_wallet=balance-skin.cost;stats.crystalrun_skins=Array.isArray(stats.crystalrun_skins)?stats.crystalrun_skins:[];if(!stats.crystalrun_skins.includes(id))stats.crystalrun_skins.push(id);stats.crystalrun_skin=id;save_stats(stats);return true;},
            onGemCollected:()=>{stats.crystalrun_wallet=(Number(stats.crystalrun_wallet)||0)+1;stats.crystalrun_gems=(Number(stats.crystalrun_gems)||0)+1;save_stats(stats);},
            onSound:name=>{HubAudio.setTheme('crystalrun');HubAudio.play(name);const pattern=({crystal_start:'combo',crystal_pickup:'pickup',crystal_rock_hit:'damage',crystal_spike_hit:'damage',crystal_skin_buy:'win',crystal_hit:'damage',crystal_over:'hit'})[name];if(pattern)HubFeedback.pulse(pattern);},
            onPause:()=>HubFeedback.stop(),onExit:()=>{crystalRunView=null;go('HUB');},
            onRoundEnd:r=>{stats.crystalrun_games=(Number(stats.crystalrun_games)||0)+1;stats.crystalrun_world_ids=Array.isArray(stats.crystalrun_world_ids)?stats.crystalrun_world_ids.filter(id=>CrystalRun.WORLDS.some(w=>w.id===id)):[];const visited=r.world||'canyon';if(CrystalRun.WORLDS.some(w=>w.id===visited)&&!stats.crystalrun_world_ids.includes(visited))stats.crystalrun_world_ids.push(visited);stats.crystalrun_worlds_visited=stats.crystalrun_world_ids.length;stats.crystalrun_best=Math.max(Number(stats.crystalrun_best)||0,r.score);stats.crystalrun_distance=Math.max(Number(stats.crystalrun_distance)||0,r.distance);if(r.hits===0)stats.crystalrun_clean_runs=(Number(stats.crystalrun_clean_runs)||0)+1;if(r.missionComplete)stats.crystalrun_mission_rounds=(Number(stats.crystalrun_mission_rounds)||0)+1;save_stats(stats);}
        });
        syncGameGuide();
    }
    let expansionView=null;
    function openExpansion(kind){
        if(expansionView)expansionView.exit();
        const feature=kind==='ny'?'NYRUN':'MINIGOLF';go(feature);
        expansionView=ArcadeExpansions.open(kind,{onGuide:()=>showGameGuide(kind==='ny'?'newyork':'minigolf'),onOnline:kind==='golf'?()=>openOnline('minigolf'):undefined,language:()=>HubI18n.language,audio:HubAudio,best:Number(stats[kind==='ny'?'newyork_best':'minigolf_best'])||0,players:1,
            onExit:()=>{expansionView=null;go('HUB');},onRoundEnd:r=>{
                
                if(kind==='ny'){stats.newyork_games=(Number(stats.newyork_games)||0)+1;stats.newyork_best=Math.max(Number(stats.newyork_best)||0,r.score);stats.newyork_distance=Math.max(Number(stats.newyork_distance)||0,r.distance);stats.newyork_stars=(Number(stats.newyork_stars)||0)+(Number(r.stars)||0);stats.newyork_turns=(Number(stats.newyork_turns)||0)+(Number(r.turns)||0);stats.newyork_subway_visits=(Number(stats.newyork_subway_visits)||0)+(Number(r.subwayVisits)||0);}
                else{stats.minigolf_games=(Number(stats.minigolf_games)||0)+1;stats.minigolf_best=Math.max(Number(stats.minigolf_best)||0,r.score);stats.minigolf_strokes=(Number(stats.minigolf_strokes)||0)+(r.strokes||[]).reduce((n,x)=>n+(Number(x)||0),0);if(r.players===4)stats.minigolf_four_player_cups=(Number(stats.minigolf_four_player_cups)||0)+1;}
                save_stats(stats);
            }});
        syncGameGuide();
    }
    function openSchrottflitzer(){go('SCHROTTFLITZER');schrottflitzerView=HubSchrottflitzer.open({onExit:()=>{schrottflitzerView=null;go('HUB');}});}
    function openRoyal(){go('ROYAL');royalView=HubRoyal.open({onExit:()=>{royalView=null;go('HUB');}});syncGameGuide();}
    function openSalvage(){
        if(salvageView&&!salvageView.closed)salvageView.exit?.();
        go('SALVAGE');
        salvageView=NeonSalvageGame.open({
            onGuide:()=>showGameGuide('salvage'),
            onOnline:settings=>{salvageView?.exit();openOnline('salvage','',settings||{});},
            language:()=>HubI18n.language,
            best:Number(stats.salvage_best)||0,
            challengeProgress:stats.salvage_challenges,preferences:stats.salvage_controls,
            onPreferences:settings=>{stats.salvage_controls=settings;save_stats(stats);},
            records:{survival:Number(stats.salvage_survival_best)||0,salvage:Number(stats.salvage_haul_best)||0,duo:Number(stats.salvage_duo_best)||0},
            motion:()=>HubFeedback.getSettings().motion&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
            audio:HubAudio,
            onSound:(name,event={})=>{
                const mapped=HubAudio.salvageSound(name,event);
                HubAudio.setTheme('salvage');if(mapped)HubAudio.play(mapped,{actor:event.playerIndex});
                const pattern={powerup:'combo','rock-hit':'hit',attach:'pickup',delivery:'combo',hit:'damage',finish:'hit'}[name];if(pattern)HubFeedback.pulse(pattern);
            },
            onPause:()=>HubFeedback.stop(),
            onRequestExit:()=>{
                const wasPlaying=salvageView?.model.phase==='playing';
                salvageView?.pause();
                confirmRouteChange(leave=>{if(leave)salvageView?.exit();else if(wasPlaying)salvageView?.resume();});
            },
            onExit:()=>{salvageView=null;go('HUB');},
            onRoundEnd:r=>{
                if(r?.mode==='challenge'){stats.salvage_challenges=NeonSalvageChallenges.mergeProgress(stats.salvage_challenges,r.challenge);save_stats(stats);return;}
                if(r?.players===2){
                    stats.salvage_duo_games=(Number(stats.salvage_duo_games)||0)+1;
                    stats.salvage_duo_best=Math.max(Number(stats.salvage_duo_best)||0,Number(r.score)||0);
                    stats.salvage_duo_time=Math.max(Number(stats.salvage_duo_time)||0,Number(r.survived)||0);
                    save_stats(stats);return;
                }
                stats.salvage_games=(Number(stats.salvage_games)||0)+1;
                stats.salvage_best=Math.max(Number(stats.salvage_best)||0,Number(r?.score)||0);
                const modeBest=r?.mode==='survival'?'salvage_survival_best':'salvage_haul_best';
                stats[modeBest]=Math.max(Number(stats[modeBest])||0,Number(r?.score)||0);
                stats.salvage_deliveries=(Number(stats.salvage_deliveries)||0)+(Number(r?.deliveries)||0);
                stats.salvage_kills=(Number(stats.salvage_kills)||0)+(Number(r?.kills)||0);
                if(r?.mode==='survival')stats.salvage_survival_time=Math.max(Number(stats.salvage_survival_time)||0,Number(r.survived)||0);
                save_stats(stats);
            }
        });
        HubPresentation.theme('salvage');syncGameGuide();
    }
    function decorateGame(view,game){
        view.toolbar.classList.add('hub-game-toolbar');view.exitButton.textContent=u(15);
        const toggle=htmlButton(ft(HubAudio.getSettings().music?20:21),()=>{HubAudio.setSettings({music:!HubAudio.getSettings().music});toggle.textContent=ft(HubAudio.getSettings().music?20:21);sound('toggle');},view.toolbar);
        toggle.setAttribute('aria-label',ft(19));if(view.host.dataset.hubGame)toggle.hidden=true;
        view.host.addEventListener('pointerover',e=>{if(e.target.tagName==='BUTTON')sound('hover');});
        const drawGame=view.draw.bind(view);view.draw=function(...args){drawGame(...args);drawMini(view.ctx,game,view.canvas.width,view.canvas.height);};
        HubPresentation.theme(game);view.resize();
    }
    const routeStates={MENU:'arena',TUTORIAL:'arena',PLAYING:'arena',PAUSED:'arena',GAME_OVER:'arena',SNAKE:'snake',BREAKER:'breaker',RALLY:'rally',ORBIT:'orbit',PRISM:'prism',CLOUD:'cloud',TOWER:'tower',CRYSTALRUN:'crystalrun',NYRUN:'newyork',MINIGOLF:'minigolf',SALVAGE:'salvage',ROYAL:'royal',SCHROTTFLITZER:'schrottflitzer'};
    const navigationCopy=((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{
        de:{heading:'Spiel-Links & Navigation',description:'Direktlinks sind standardmäßig an: Jedes Spiel und jeder Online-Modus erhält eine eigene Adresse zum Teilen. Spielwechsel laden den Hub nicht erneut. Aus: Beim Wechsel bleibt die Hub-Adresse gleich. Die Einstellung wird mit deiner Speicherwahl gespeichert.',toggle:'Direkte Spiel-Links',guide:'Animierte Anleitung',copy:'Link kopieren',copied:'Spiel-Link kopiert',copyFailed:'Link markieren und kopieren',leave:'Spiel verlassen?',leaveText:'Die Runde wird pausiert. Wenn du die Seite innerhalb des Hubs wechselst, wird diese Runde beendet.',stay:'Hier bleiben',confirm:'Runde verlassen'},
        en:{heading:'Game links & navigation',description:'Direct links are on by default: each game and online mode gets its own shareable address. Switching games never reloads the hub. Off: the hub address stays the same. This follows your saving preference.',toggle:'Direct game links',guide:'Animated guide',copy:'Copy link',copied:'Game link copied',copyFailed:'Select and copy the link',leave:'Leave game?',leaveText:'The round is paused. Switching to another hub page ends this round.',stay:'Stay here',confirm:'Leave round'},
        fr:{heading:'Liens et navigation',description:'Les liens directs sont activés par défaut : chaque jeu et mode en ligne a une adresse à partager. Le hub ne se recharge pas entre les jeux. Désactivés : l’adresse du hub reste identique. Le choix suit vos réglages de sauvegarde.',toggle:'Liens directs des jeux',guide:'Guide animé',copy:'Copier le lien',copied:'Lien du jeu copié',copyFailed:'Sélectionnez et copiez le lien',leave:'Quitter le jeu ?',leaveText:'La partie est en pause. Changer de page dans le hub termine cette partie.',stay:'Rester ici',confirm:'Quitter la partie'},
        es:{heading:'Enlaces y navegación',description:'Los enlaces directos están activados por defecto: cada juego tiene una dirección para compartir. Cambiar de juego no recarga el hub. Desactivados: la dirección del hub no cambia. Se respeta tu elección de guardado.',toggle:'Enlaces directos de juegos',guide:'Guía animada',copy:'Copiar enlace',copied:'Enlace del juego copiado',copyFailed:'Selecciona y copia el enlace',leave:'¿Salir del juego?',leaveText:'La partida está en pausa. Cambiar de página en el hub termina esta partida.',stay:'Quedarme aquí',confirm:'Salir de la partida'}
    });
    function navigationText(key){return (navigationCopy[HubI18n.language]||navigationCopy.de)[key];}
    function syncGameNavigation(){if(onlineView&&!onlineView.closed)return;const game=routeStates[state];if(game)window.HubNavigation?.observe(game);else if(state==='HUB')window.HubNavigation?.observe(null);}
    function currentGameView(){if(onlineView&&!onlineView.closed)return onlineView;return ({SNAKE:snakeView,BREAKER:breakerView,RALLY:arcadeView,ORBIT:arcadeView,PRISM:bonusView,CLOUD:bonusView,TOWER:bonusView,CRYSTALRUN:crystalRunView,NYRUN:expansionView,MINIGOLF:expansionView,SALVAGE:salvageView,ROYAL:royalView,SCHROTTFLITZER:schrottflitzerView,ONLINE:onlineView})[state];}
    function openLinkedGame(id){guideReleaseGate=true;if(id==='arena')go('MENU');else if(id==='snake')openSnake();else if(id==='breaker')openBreaker();else if(['rally','orbit'].includes(id))openArcade(id);else if(['prism','cloud','tower'].includes(id))openBonus(id);else if(id==='crystalrun')openCrystalRun();else if(id==='newyork')openExpansion('ny');else if(id==='minigolf')openExpansion('golf');else if(id==='salvage')openSalvage();else if(id==='royal')openRoyal();else if(id==='schrottflitzer')openSchrottflitzer();}
    function runningRound(){if(onlineView&&!onlineView.closed)return !!onlineView.client?.joined;const v=currentGameView();if(['PLAYING','PAUSED'].includes(state))return true;const phase=v?.model?.phase||v?.model?.state;return phase&&!['menu','over','won','gameover'].includes(phase);}
    function pauseLinkedGame(){resetInput();const v=currentGameView();if(v===onlineView&&v){v.pause?.();HubFeedback.stop();return;}if(state==='PLAYING'){state='PAUSED';pause_start_tick=Date.now();}else if(state==='SNAKE'){if(['playing','countdown'].includes(v?.page))v.setPage('pause');}else if(v?.pause)v.pause();else if(state==='BREAKER')v?.model?.pause();else if(v?.model?.phase==='playing')v?.togglePause?.();HubFeedback.stop();}
    function disposeLinkedGames(){window.HubTutorials?.close();for(const v of [snakeView,breakerView,arcadeView,bonusView,crystalRunView,expansionView,salvageView,royalView,schrottflitzerView,onlineView]){if(v&&!v.closed){if(v.exit)v.exit();else v.close?.();}}snakeView=breakerView=arcadeView=bonusView=crystalRunView=expansionView=salvageView=royalView=schrottflitzerView=onlineView=null;resetInput();}
    const guideStyle=document.createElement('style');guideStyle.textContent=`
      .hub-game-guide{position:fixed;right:14px;top:14px;z-index:10020;display:flex;gap:8px;max-width:calc(100vw - 28px);flex-wrap:wrap}.hub-game-guide button{font:600 13px/1.3 system-ui;color:#eafff7;background:#183a39;border:1px solid #6faaa0;border-radius:12px;min-height:44px;padding:10px 14px;cursor:pointer}.hub-game-guide button:focus-visible,.hub-route-confirm button:focus-visible,.hub-game-guide input:focus-visible{outline:3px solid #f9da91;outline-offset:3px}.hub-game-guide input{box-sizing:border-box;width:min(350px,calc(100vw - 28px));padding:10px;font:14px system-ui}.hub-route-confirm{position:fixed;inset:0;z-index:10040;background:#07121dd9;display:grid;place-items:center;padding:20px;color:#effaff;font:17px/1.5 system-ui}.hub-route-confirm section{background:#162b3e;border:1px solid #659c99;border-radius:20px;max-width:450px;padding:24px}.hub-route-confirm h2{margin-top:0}.hub-route-confirm button{font:600 16px system-ui;border:1px solid #669a96;border-radius:12px;min-height:46px;padding:12px;background:#244740;color:white;margin:6px;cursor:pointer}.hub-route-confirm button:last-child{background:#603b41}
      @media(min-width:651px){.hub-game-guide[data-game=crystalrun]{right:220px}}
      .hub-game-guide[data-game=salvage]{top:auto;bottom:max(12px,env(safe-area-inset-bottom));right:12px}
      .hub-route-confirm{width:100vw;height:100dvh;box-sizing:border-box;overflow:auto}
      @media(max-width:650px){.hub-game-guide{top:auto;bottom:max(12px,env(safe-area-inset-bottom));right:12px}.hub-game-guide button{font-size:12px;padding:10px}}`;
    document.head.appendChild(guideStyle);
    const gameGuide=document.createElement('nav');gameGuide.className='hub-game-guide';gameGuide.hidden=true;document.body.appendChild(gameGuide);
    let guideSignature='',routeDialog=null,guideReleaseGate=false;
    function guideBlocksInput(){if(HubTutorials.active||routeDialog||window.HubGameShell?.active)return true;if(guideReleaseGate){try{const held=Array.from(navigator.getGamepads?.()||[]).some(p=>p&&(Array.from(p.buttons||[]).some(b=>b?.pressed)||Array.from(p.axes||[]).some(a=>Math.abs(a)>.4)));if(held)return true;}catch{}guideReleaseGate=false;}return false;}
    function guideMenuReady(id){const view=currentGameView();return !onlineView&&routeStates[state]===id&&!routeDialog&&(id==='arena'?state==='MENU':id==='snake'?view?.page==='menu':view?.model?.phase==='menu'&&!view.confirm);}
    function focusMenuGuide(id){const target=id==='arena'?Array.from(controls.querySelectorAll('button')).find(b=>b.getAttribute('aria-label')===tr('Anleitung')):Array.from(document.querySelectorAll('.hub-menu-guide')).find(b=>b.dataset.hubGuideGame===id&&!b.closest?.('[hidden]'));target?.focus?.({preventScroll:true});}
    function showGameGuide(id,first=false){
        if(!guideMenuReady(id)||first&&HubTutorials.hasSeen(id))return false;
        resetInput();HubFeedback.stop();window.HubGamePreviews?.stopWithin(window.DeviceUI?.screen);
        const opened=HubTutorials[first?'openFirst':'open'](id,{onClose:({reason})=>{guideReleaseGate=true;resetInput();if(first&&['close','skip','play','controller'].includes(reason)&&guideMenuReady(id))focusMenuGuide(id);},onPractice:id==='arena'?()=>go('TUTORIAL'):undefined});
        if(opened)gameGuide.hidden=true;return opened;
    }
    function syncGameGuide(){
        const id=routeStates[state],v=currentGameView(),phase=v?.model?.phase||v?.model?.state;
        const guideParent=id==='salvage'&&v?.host?.querySelector('.menu-card')||document.body;if(gameGuide.parentNode!==guideParent)guideParent.appendChild(gameGuide);
        // Tutorials can be opened from the collection or a start/result menu only.
        const available=!onlineView&&id&&id!=='schrottflitzer'&&(state==='MENU'||!['PLAYING','PAUSED','TUTORIAL','GAME_OVER'].includes(state)&&['menu','over','won','gameover'].includes(phase));
        gameGuide.dataset.game=id;
        gameGuide.hidden=!available||HubTutorials.active||!HubNavigation.enabled||!!v?.host?.dataset?.hubGame||state==='MENU';
        for(const view of [snakeView,breakerView,arcadeView,bonusView,crystalRunView,expansionView,salvageView]){
            if(!view||view.hubGuideGate)continue;view.hubGuideGate=true;
            for(const method of ['update','pollPad','pollGamepad'])if(typeof view[method]==='function'){const original=view[method];view[method]=function(...args){if(guideBlocksInput())return;return original.apply(this,args);};}
        }
        if(!available)return;
        if(guideMenuReady(id)&&!HubTutorials.active&&!HubTutorials.hasSeen(id)){showGameGuide(id,true);return;}
        const sig=id+'|'+HubI18n.language+'|'+HubNavigation.enabled;if(sig===guideSignature)return;guideSignature=sig;gameGuide.replaceChildren();
        if(HubNavigation.enabled&&!currentGameView()?.host?.dataset?.hubGame)htmlButton(navigationText('copy'),async()=>{const link=HubNavigation.href(id);try{await navigator.clipboard.writeText(link);HubPresentation.notify(navigationText('copied'));}catch{let field=gameGuide.querySelector('input');if(!field){field=element('input',undefined,gameGuide);field.readOnly=true;field.setAttribute('aria-label',navigationText('copyFailed'));}field.value=link;field.focus();field.select?.();}},gameGuide);
    }
    function confirmRouteChange(done){
        const previous=document.activeElement;routeDialog=element('div',undefined,document.body,'hub-route-confirm');routeDialog.setAttribute('role','dialog');routeDialog.setAttribute('aria-modal','true');routeDialog.setAttribute('aria-labelledby','hub-route-title');
        const box=element('section',undefined,routeDialog);const title=element('h2',navigationText('leave'),box);title.id='hub-route-title';element('p',navigationText('leaveText'),box);
        const finish=value=>{routeDialog.remove();routeDialog=null;done(value);if(!value)previous?.focus?.();};
        const stay=htmlButton(navigationText('stay'),()=>finish(false),box);htmlButton(navigationText('confirm'),()=>finish(true),box);stay.focus();
    }
    window.addEventListener('keydown',e=>{
        if(window.HubRankings?.active)return;if(!routeDialog)return;e.stopImmediatePropagation();if(e.code==='Escape'){e.preventDefault();routeDialog.querySelector('button').click();}else if(e.code==='Tab'){const controls=Array.from(routeDialog.querySelectorAll('button')),at=controls.indexOf(document.activeElement);e.preventDefault();controls[(at+(e.shiftKey?-1:1)+controls.length)%controls.length].focus();}else if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();},true);
    window.addEventListener('keyup',e=>{if(routeDialog)e.stopImmediatePropagation();},true);
    const pollPadsWithoutGuide=pollGamepads;pollGamepads=function(...args){if(HubTutorials.active){HubTutorials.pollController();return;}if(guideBlocksInput())return;return pollPadsWithoutGuide(...args);};
    // Keep player assignments stable even when browser gamepad indices have gaps.
    const padSlots=[null,null], padHistory=new Map();
    let padSelection=0,padPage='';
    function arenaPads(){
        let raw=[];try{raw=Array.from(navigator.getGamepads?.()||[]);}catch{}
        const live=raw.map((pad,index)=>pad&&pad.connected!==false?{pad,index}:null).filter(Boolean);
        for(let i=0;i<2;i++)if(padSlots[i]!==null&&!live.some(p=>p.index===padSlots[i])){
            padHistory.delete(padSlots[i]);padSlots[i]=null;
            if(state==='PLAYING'){state='PAUSED';pause_start_tick=Date.now();resetInput();}
        }
        for(const {index} of live)if(!padSlots.includes(index)){const free=padSlots.indexOf(null);if(free>=0)padSlots[free]=index;}
        return padSlots.map(index=>index===null?null:raw[index]);
    }
    const playerMoveOriginal=Player.prototype.move;
    Player.prototype.move=function(obstacles,catcher=false,joy=[0,0],target=null){
        const slot=this.joy_id,pad=slot===null?null:arenaPads()[slot];
        if(pad&&!this.is_bot){
            this.joy_id=padSlots[slot];target=null;
            const b=pad.buttons||[];
            joy=[(b[15]?.pressed?1:0)-(b[14]?.pressed?1:0),(b[13]?.pressed?1:0)-(b[12]?.pressed?1:0)];
        }
        try{return playerMoveOriginal.call(this,obstacles,catcher,joy,target);}finally{this.joy_id=slot;}
    };
    pollGamepads=function(){
        if(HubTutorials.active){HubTutorials.pollController();return;}if(guideBlocksInput()||window.HubRankings?.active||window.HubGameShell?.active)return;
        if(window.HubAdmin?.active()){let pads=[];try{pads=Array.from(navigator.getGamepads?.()||[]);}catch{}pads.forEach((pad,index)=>{if(pad)padHistory.set(index,(pad.buttons||[]).map(b=>b.pressed));});return;}
        if(['SNAKE','BREAKER','RALLY','ORBIT','PRISM','CLOUD','TOWER','CRYSTALRUN','ONLINE','NYRUN','MINIGOLF','SALVAGE','ROYAL','SCHROTTFLITZER'].includes(state))return;
        const pads=arenaPads(),page=state;
        if(padPage!==state){padSelection=0;padPage=state;}
        for(let i=0;i<2;i++){
            const gp=pads[i];if(!gp)continue;const id=padSlots[i],old=padHistory.get(id)||[],b=gp.buttons||[];
            const pressed=n=>!!b[n]?.pressed&&!old[n];
            padHistory.set(id,b.map(x=>x.pressed));
            if(state!==page||document.querySelector('.hub-social-picker'))continue;
            if(pressed(0)||pressed(9))HubAudio.unlock();
            if(state==='PLAYING'){if(pressed(9)){go('PAUSED');pause_start_tick=Date.now();sound('pause');}continue;}
            if(state==='PAUSED'&&pressed(9)){go('PLAYING');paused_time_total+=Date.now()-pause_start_tick;sound('resume');continue;}
            if(pressed(1)){
                if(state==='PAUSED')quit();else if(state==='MENU')go('HUB');else if(state==='HIGHSCORES')go('MENU');else if(state==='HUB')window.DeviceUI?.clearSearch();else back();
                continue;
            }
            const native=state==='MENU'&&controls.dataset.reflow==='true'?Array.from(controls.querySelectorAll('button,select')).filter(n=>!n.disabled&&!n.hidden):window.DeviceUI?.active?DeviceUI.buttons:panelPages.includes(state)?Array.from(panel.querySelectorAll('button,select,input')).filter(n=>!n.disabled&&!n.hidden&&(n.tagName!=='INPUT'||['range','checkbox'].includes(n.type))):[];
            const count=native.length||renderedButtons.length;if(!count)continue;
            // Mouse, touch and keyboard focus can change independently of the pad.
            const focusedIndex=native.indexOf(document.activeElement);if(focusedIndex>=0)padSelection=focusedIndex;
            const focusedRange=native[padSelection]?.tagName==='INPUT'&&native[padSelection]?.type==='range';
            const adjusting=focusedRange&&(pressed(14)||pressed(15));
            if(adjusting){const input=native[padSelection],step=Number(input.step)||1,min=Number(input.min)||0,max=Number(input.max)||100;input.value=String(Math.max(min,Math.min(max,(Number(input.value)||0)+(pressed(15)?step:-step))));input.dispatchEvent(new Event('input',{bubbles:true}));input.focus();}
            if(pressed(12)||(!adjusting&&pressed(14)))padSelection=(padSelection-1+count)%count;
            if(pressed(13)||(!adjusting&&pressed(15)))padSelection=(padSelection+1)%count;
            padSelection%=count;
            if(native.length){
                if(pressed(12)||pressed(13)||pressed(14)||pressed(15)){native[padSelection].focus();native[padSelection].scrollIntoView?.({block:'nearest'});}
                if(pressed(0)){const chosen=native[padSelection];if(chosen.tagName==='SELECT'){const opts=Array.from(chosen.querySelectorAll('option')),at=opts.findIndex(o=>o.value===chosen.value);if(opts.length){chosen.value=opts[(at+1)%opts.length].value;chosen.dispatchEvent(new Event('change',{bubbles:true}));}}else if(chosen.tagName==='INPUT'&&chosen.type!=='checkbox')chosen.focus();else chosen.click?.();}
            }else{
                const selected=renderedButtons[padSelection];
                if(pressed(12)||pressed(13)||pressed(14)||pressed(15))mousePos={x:selected.rect.centerx,y:selected.rect.centery};
                if(pressed(0)||pressed(9)){mousePos={x:selected.rect.centerx,y:selected.rect.centery};clickTriggered=true;if(processUI())startGame();}
            }
        }
    };
    function controllerCaption(){
        const pads=arenaPads(),count=pads.filter(Boolean).length;
        const copy=((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:['Controller','Steuerkreuz: Menü · A: Auswählen · B: Zurück · Start: Pause','Für zwei Spieler: Spieler 2 auf MENSCH stellen'],en:['Controllers','D-pad: menu · A: select · B: back · Start: pause','For two players: set Player 2 to HUMAN'],fr:['Manettes','Croix : menu · A : choisir · B : retour · Start : pause','À deux : choisir HUMAIN pour le joueur 2'],es:['Mandos','Cruceta: menú · A: elegir · B: volver · Start: pausa','Para dos: selecciona HUMANO para el jugador 2']})[HubI18n.language]||[];
        return `${copy[0]}: ${count}/2 · P1 ${pads[0]?'●':'—'} · P2 ${pads[1]?'●':'—'}   |   ${count===2&&p2_is_bot?copy[2]:copy[1]}`;
    }
    const ARENA_EVENTS=['off','double_points','supply','boss_rush'];let arenaSupplyElapsed=0;
    const arenaEventCopy=((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:{off:'Aus',double_points:'Doppelte Punkte',supply:'Vorratsregen',boss_rush:'Boss-Frühstart'},en:{off:'Off',double_points:'Double points',supply:'Supply drops',boss_rush:'Early boss'},fr:{off:'Désactivé',double_points:'Points doublés',supply:'Ravitaillement',boss_rush:'Boss anticipé'},es:{off:'Desactivado',double_points:'Puntos dobles',supply:'Suministros',boss_rush:'Jefe temprano'}});
    const arenaEventName=()=>arenaEventCopy[HubI18n.language]?.[stats.arena_event]||arenaEventCopy.de[stats.arena_event]||arenaEventCopy.de.off;
    function cycleArenaEvent(){const index=ARENA_EVENTS.indexOf(stats.arena_event||'off');stats.arena_event=ARENA_EVENTS[(index+1)%ARENA_EVENTS.length];panelState='';save_stats(stats);sound('toggle');}
    const arenaRankingModel={};
    const startOriginal=startGame;
    startGame=function(){resetInput();eggTime=-1;hiddenSequence.clear();arenaSupplyElapsed=0;window.hubArenaEvent=ARENA_EVENTS.includes(stats.arena_event)?stats.arena_event:'off';startOriginal();window.HubRankings?.beginArena(arenaRankingModel,{mode:String(mode_idx),map:map_idx,difficulty:bot_level,players:[1,3].includes(mode_idx)||mode_idx===0&&player2?.is_bot?1:2,event:window.hubArenaEvent||'off'});sound('start');stats.played_maps=[...new Set([...(Array.isArray(stats.played_maps)?stats.played_maps:[]),map_idx])];stats.played_modes=[...new Set([...(Array.isArray(stats.played_modes)?stats.played_modes:[]),mode_idx])];stats.maps_explored=stats.played_maps.length;stats.modes_explored=stats.played_modes.length;save_stats(stats);};
    const updateOriginal=update;
    update=function(){
        const playing=state==='PLAYING';
        const before=playing?{powerups:Number(stats.powerups)||0,weapons:Number(stats.weapons)||0,catches:Number(stats.catches)||0,alive:[player1?.alive,player2?.alive],boss:boss_defeated,hp:boss?.hp,projectiles:new Set(boss_projs),scores:[player1?.score,player2?.score]}:null;
        if(playing&&window.hubArenaEvent==='supply'){arenaSupplyElapsed+=1/(Number(FPS)||60);if(arenaSupplyElapsed>=18){arenaSupplyElapsed=0;timer_spawns=(Number(FPS)||60)*4-1;}}
        updateOriginal();
        if(!before)return;
        if(window.hubArenaEvent==='double_points')[player1,player2].forEach((p,i)=>{if(p?.score>before.scores[i])p.score++;});
        if((Number(stats.powerups)||0)>before.powerups)sound('arena_power');
        if((Number(stats.weapons)||0)>before.weapons)sound('arena_weapon');
        [player1,player2].forEach((p,i)=>{if(p?.score>before.scores[i])sound('arena_point',[arenaPads()[i]]);});
        if(boss_projs.some(p=>!before.projectiles.has(p)))sound('salvage_enemy');
        if(boss&&Number.isFinite(before.hp)&&boss.hp<before.hp)sound('arena_boss');
        if((Number(stats.catches)||0)>before.catches)sound('arena_tag');
        [player1,player2].forEach((p,i)=>{if(before.alive[i]&&!p.alive)sound('damage',[arenaPads()[i]]);});
        if(state==='GAME_OVER'){window.HubRankings?.finishArena(arenaRankingModel,{score:Math.floor(player1?.score||0),seconds:survived_time,won:boss_defeated===true},{host:document.querySelector('.device-overlay')||document.body});sound(boss_defeated&&!before.boss?'win':'gameover');if(window.hubArenaEvent&&window.hubArenaEvent!=='off'){stats.arena_event_games=(Number(stats.arena_event_games)||0)+1;save_stats(stats);}}
    };
    const processOriginal=processUI;
    processUI=function(){
        if(window.HubAdmin?.active()){clickTriggered=false;return false;}
        if(['SNAKE','BREAKER','RALLY','ORBIT','PRISM','CLOUD','TOWER','CRYSTALRUN','ONLINE','NYRUN','MINIGOLF','SALVAGE','ROYAL','SCHROTTFLITZER'].includes(state)){clickTriggered=false;return false;}
        if(clickTriggered){
            const hit=customButtons.find(b=>b.rect.collidepoint(mousePos.x,mousePos.y));
            if(hit){clickTriggered=false;hit.action();return false;}
            if(state==='MENU'){
                if(btns.quit.collidepoint(mousePos.x,mousePos.y)){clickTriggered=false;quit();return false;}
                for(const [key,target] of [['set','SETTINGS'],['ach','ACHIEVEMENTS'],['cred','CREDITS']])if(btns[key].collidepoint(mousePos.x,mousePos.y)){clickTriggered=false;info(target,'MENU');return false;}
                if(btns.tut.collidepoint(mousePos.x,mousePos.y)){clickTriggered=false;showGameGuide('arena');return false;}
            }
            if(state==='PAUSED'&&btns.qPause.collidepoint(mousePos.x,mousePos.y)){clickTriggered=false;quit();return false;}
            if(state==='PLAYING'&&pauseBtnRect.collidepoint(mousePos.x,mousePos.y)){clickTriggered=false;state='PAUSED';pause_start_tick=Date.now();resetInput();return false;}
        }
        if(panelPages.includes(state)||['HUB','TUTORIAL','QUIT_CONFIRM','CLOSED','GAME_OVER'].includes(state)){clickTriggered=false;return false;}
        return processOriginal();
    };
    function element(tag,text,parent,className){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(className)e.className=className;if(parent)parent.appendChild(e);return e;}
    function htmlButton(text,action,parent){const b=element('button',text,parent);b.type='button';b.addEventListener('click',()=>{HubAudio?.unlock();sound('click');action();});return b;}
    function section(parent,heading,body){const s=element('section',undefined,parent);element('h2',heading,s);if(body)element('p',body,s);return s;}
    const profileCopy=((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{
        de:{rounds:'Runden gespielt',best:'Höchste Punktzahl',long:'Weiteste Runde',skins:'Freigeschaltete Skins',maps:'Entdeckte Karten',ach:'Erfolge',eggs:'Geheime Fundstücke',unknown:'Noch unentdeckt',weekly:'Wochenaufgabe',quest:'Arcade-Quest',collection:'Sammlung',games:'Spiele',view:'Alle Erfolge',challenge:'Aufgaben ansehen',progress:'Fortschritt',complete:'Abgeschlossen',steps:'Spiele nacheinander Snake, Prism Merge und Crystal Run 3D.'},
        en:{rounds:'Rounds played',best:'Highest score',long:'Longest run',skins:'Unlocked skins',maps:'Maps discovered',ach:'Achievements',eggs:'Hidden finds',unknown:'Undiscovered',weekly:'Weekly challenge',quest:'Arcade quest',collection:'Collection',games:'Games',view:'All achievements',challenge:'View challenges',progress:'Progress',complete:'Complete',steps:'Play Snake, Prism Merge and Crystal Run 3D in order.'},
        fr:{rounds:'Parties jouées',best:'Meilleur score',long:'Course la plus longue',skins:'Styles débloqués',maps:'Cartes découvertes',ach:'Succès',eggs:'Objets secrets',unknown:'À découvrir',weekly:'Défi hebdomadaire',quest:'Quête arcade',collection:'Collection',games:'Jeux',view:'Tous les succès',challenge:'Voir les défis',progress:'Progression',complete:'Terminé',steps:'Jouez à Snake, Prism Merge et Crystal Run 3D dans cet ordre.'},
        es:{rounds:'Partidas jugadas',best:'Puntuación máxima',long:'Partida más larga',skins:'Aspectos desbloqueados',maps:'Mapas descubiertos',ach:'Logros',eggs:'Hallazgos ocultos',unknown:'Por descubrir',weekly:'Desafío semanal',quest:'Misión arcade',collection:'Colección',games:'Juegos',view:'Todos los logros',challenge:'Ver desafíos',progress:'Progreso',complete:'Completado',steps:'Juega Snake, Prism Merge y Crystal Run 3D en ese orden.'}
    });
    const profileDetail=((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{
      de:{tried:'Ausprobierte Spiele',rounds:'Runden',record:'Rekord',survival:'Überlebt',tile:'Größter Stein',height:'Beste Höhe',wave:'Höchste Welle',distance:'Weiteste Strecke',fresh:'Noch keine Runde abgeschlossen',worlds:'Crystal Run · Welten',skinTitle:'Crystal Run · Skins',owned:'Freigeschaltet',locked:'Noch gesperrt',arenaMaps:'Gespielte Arena-Karten',emptyAchievements:'Deine ersten Abzeichen erscheinen hier nach dem Freischalten.',weeklyNote:'Wechselt jeden Montag. Fortschritt gehört zu dieser Woche und bleibt auf diesem Gerät.',completed:'abgeschlossen'},
      en:{tried:'Games tried',rounds:'Rounds',record:'Best',survival:'Survived',tile:'Largest tile',height:'Best height',wave:'Highest wave',distance:'Longest distance',fresh:'No completed round yet',worlds:'Crystal Run · Worlds',skinTitle:'Crystal Run · Skins',owned:'Unlocked',locked:'Still locked',arenaMaps:'Arena maps played',emptyAchievements:'Your first badges appear here when you unlock them.',weeklyNote:'Changes every Monday. Progress belongs to this week and stays on this device.',completed:'completed'},
      fr:{tried:'Jeux essayés',rounds:'Parties',record:'Record',survival:'Survie',tile:'Plus grande tuile',height:'Meilleure hauteur',wave:'Vague maximale',distance:'Distance maximale',fresh:'Aucune partie terminée',worlds:'Crystal Run · Mondes',skinTitle:'Crystal Run · Tenues',owned:'Débloqué',locked:'Verrouillé',arenaMaps:'Cartes d’arène jouées',emptyAchievements:'Vos premières médailles apparaîtront ici après leur déblocage.',weeklyNote:'Change chaque lundi. La progression concerne cette semaine et reste sur cet appareil.',completed:'terminées'},
      es:{tried:'Juegos probados',rounds:'Partidas',record:'Récord',survival:'Supervivencia',tile:'Ficha mayor',height:'Altura máxima',wave:'Oleada máxima',distance:'Distancia máxima',fresh:'Todavía no has terminado una partida',worlds:'Crystal Run · Mundos',skinTitle:'Crystal Run · Aspectos',owned:'Desbloqueado',locked:'Bloqueado',arenaMaps:'Mapas de arena jugados',emptyAchievements:'Tus primeras insignias aparecerán aquí cuando las desbloquees.',weeklyNote:'Cambia cada lunes. El progreso corresponde a esta semana y permanece en este dispositivo.',completed:'completadas'}
    });
    const profileNumber=value=>Number.isFinite(Number(value))?Math.max(0,Number(value)):0;
    function profileStats(){const copy=profileCopy[HubI18n.language]||profileCopy.en,detail=profileDetail[HubI18n.language]||profileDetail.en,rounds=Object.values(gameCounters).reduce((n,key)=>n+profileNumber(stats[key]),0),long=Math.max(profileNumber(stats.crystalrun_distance),profileNumber(stats.newyork_distance)),unlocked=ACHIEVEMENTS.filter(a=>HubAchievements.progress(a,stats)>=a.req_val).length,tried=Object.values(gameCounters).filter(key=>profileNumber(stats[key])>0).length,statGrid=element('div',undefined,panel.querySelector('.inner'),'profile-grid profile-summary');
        for(const [icon,label,value] of [['🎮',copy.rounds,rounds.toLocaleString(HubI18n.language)],['🏅',copy.ach,`${unlocked} / ${ACHIEVEMENTS.length}`],['🏙️',copy.long,`${Math.floor(long).toLocaleString(HubI18n.language)} m`],['🕹️',detail.tried,`${tried} / ${Object.keys(gameCounters).length}`]]){const card=element('div',undefined,statGrid,'profile-card');element('span',icon,card).setAttribute('aria-hidden','true');element('small',label,card);element('strong',String(value),card);}
        const gameSection=section(panel.querySelector('.inner'),HubI18n.language==='de'?'Deine Spiele':HubI18n.language==='fr'?'Vos jeux':HubI18n.language==='es'?'Tus juegos':'Your games'),gameGrid=element('div',undefined,gameSection,'profile-grid'),gameNames={royal:'Royal Cards',arena:'Ultimate Arena',snake:'Snake',breaker:'Neon Breaker',rally:'Neon Rally',orbit:'Orbit Dash',prism:'Prism Merge',cloud:'Cloud Hop',tower:'Tower Bastion',crystalrun:'Crystal Run 3D',newyork:'New York Rush',minigolf:'Minigolf Cup',salvage:'Neon Salvage'},records={royal:['royal_wins',(((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:'Siege',en:'Wins',fr:'Victoires',es:'Victorias'}))[HubI18n.language],''],arena:['max_survived',detail.survival,' s'],prism:['prism_tile',detail.tile,''],cloud:['cloud_height',detail.height,' m'],tower:['tower_waves',detail.wave,''],crystalrun:['crystalrun_distance',detail.distance,' m'],newyork:['newyork_distance',detail.distance,' m'],salvage:['salvage_best',detail.record,'']};
        for(const [game,counter] of Object.entries(gameCounters)){const card=element('div',undefined,gameGrid,'profile-card profile-game-card');card.dataset.game=game;card.style.setProperty?.('--game-color',HubPresentation.color(game));const played=profileNumber(stats[counter]),list=ACHIEVEMENTS.filter(a=>HubAchievements.group(a)===game),done=list.filter(a=>HubAchievements.progress(a,stats)>=a.req_val).length,head=element('div',undefined,card,'profile-game-head'),badge=element('canvas',undefined,head);badge.width=96;badge.height=96;badge.setAttribute('aria-hidden','true');HubAchievements.drawGameBadge(badge.getContext('2d'),game,96);element('h3',gameNames[game],head);element('strong',played.toLocaleString(HubI18n.language),card);element('small',detail.rounds,card);const [key,label,unit]=records[game]||[game+'_best',detail.record,''],record=profileNumber(stats[key]);element('p',played||record?`${label}: ${Math.floor(record).toLocaleString(HubI18n.language)}${unit}`:detail.fresh,card);if(list.length){const bar=element('progress',undefined,card);bar.max=list.length;bar.value=done;bar.setAttribute('aria-label',`${gameNames[game]} · ${copy.ach}: ${done} / ${list.length}`);element('small',`${copy.ach} · ${done} / ${list.length}`,card);}}
        const coll=section(panel.querySelector('.inner'),copy.collection),skins=new Set(['classic',...(Array.isArray(stats.crystalrun_skins)?stats.crystalrun_skins:[])]);element('h3',detail.skinTitle,coll);const skinGrid=element('div',undefined,coll,'collection-grid');for(const skin of CrystalRun.SKINS){const owned=skins.has(skin.id),item=element('div',undefined,skinGrid,'collection-item'+(owned?' owned':'')),swatch=element('span','',item,'collection-swatch');swatch.style.background=skin.swatch;swatch.setAttribute('aria-hidden','true');element('strong',skin.name[HubI18n.language]||skin.name.en,item);element('small',owned?'✓ '+detail.owned:'○ '+detail.locked,item);}element('h3',detail.worlds,coll);const worlds=element('div',undefined,coll,'collection-grid');for(const world of CrystalRun.WORLDS){const progress=CrystalRun.worldProgress(world,stats),item=element('div',undefined,worlds,'collection-item'+(progress>=1?' owned':'')),swatch=element('span','',item,'collection-swatch');swatch.style.background=world.swatch;swatch.setAttribute('aria-hidden','true');element('strong',world.name[HubI18n.language]||world.name.en,item);element('small',progress>=1?'✓ '+detail.owned:detail.locked+' · '+Math.floor(progress*100)+'%',item);const bar=element('progress',undefined,item);bar.max=1;bar.value=progress;bar.setAttribute('aria-label',world.name[HubI18n.language]||world.name.en);}const maps=new Set((Array.isArray(stats.played_maps)?stats.played_maps:[]).filter(id=>Number.isInteger(id)&&id>=0&&id<MAPS.length));element('p',`${detail.arenaMaps}: ${maps.size} / ${MAPS.length}`,coll);
        const eggs=section(panel.querySelector('.inner'),copy.eggs),grid=element('div',undefined,eggs,'egg-grid'),known=['star','moo','wow','ducks'],names=((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:['Sternenbesuch','MOO','Neon-WOW','Entenparade'],en:['Star visitor','MOO','Neon WOW','Duck parade'],fr:['Visiteur étoilé','MOO','Néon WOW','Parade des canards'],es:['Visitante estelar','MOO','Neón WOW','Desfile de patos']})[HubI18n.language]||['Star visitor','MOO','Neon WOW','Duck parade'],found=Array.isArray(stats.easter_egg_ids)?stats.easter_egg_ids:[];known.forEach((id,i)=>{const card=element('div',undefined,grid,'egg-card'+(found.includes(id)?' found':''));element('span',found.includes(id)?['✦','🐮','⚡','🦆'][i]:'?',card,'egg-icon');element('strong',found.includes(id)?names[i]:copy.unknown,card);});
        const earned=ACHIEVEMENTS.filter(a=>HubAchievements.progress(a,stats)>=a.req_val),ach=section(panel.querySelector('.inner'),copy.ach,`${earned.length} / ${ACHIEVEMENTS.length}`),cards=element('div',undefined,ach,'profile-achievements');earned.slice(-6).reverse().forEach(a=>{const card=element('div',undefined,cards,'profile-achievement'),icon=element('canvas',undefined,card);icon.width=icon.height=128;icon.dataset.achievementIconId=a.id;icon.setAttribute('aria-hidden','true');Object.assign(icon.style,{position:'static',width:'52px',height:'52px',display:'block',marginBottom:'7px'});HubAchievements.drawBadge(icon.getContext('2d'),a,true,128);element('strong',tr(a.name),card);element('small',tr(a.desc),card);});if(!earned.length)element('p',detail.emptyAchievements,ach,'profile-empty');htmlButton(copy.view,()=>info('ACHIEVEMENTS','PROFILE'),panel.querySelector('.inner'));
    }
    function applyAppearance(){document.documentElement.classList.toggle('hub-high-contrast',!!stats.high_contrast);document.documentElement.classList.toggle('hub-large-text',!!stats.large_text);}
    applyAppearance();
    let disposeAppearanceControl,disposeAudioTrack;
    function renderPanel(){
        const identity=window.HubSocial?.current?.();
        const signature=state+HubI18n.language+HubStorage.enabled+HubStorage.available+(state==='PROFILE'?'|'+(identity?.code||'')+'|'+(identity?.name||'')+'|'+!!identity?.publicProfile:'');
        if(panelState===signature)return;
        const samePage=panel.dataset.page===state,focusIndex=samePage?Array.from(panel.querySelectorAll('button,select,input')).indexOf(document.activeElement):-1,scroll=samePage?(panel.scrollTop||0):0;
        if(samePage&&state==='FRIENDS'&&accountView)accountStartTab=accountView.tab;
        friendsNotice?.dispose();friendsNotice=null;
        disposeAppearanceControl?.();disposeAppearanceControl=null;
        disposeAudioTrack?.();disposeAudioTrack=null;
        panelState=signature;panel.dataset.page=state;panel.replaceChildren();panel.hidden=false;
        const inner=element('div',undefined,panel,'inner'),header=element('header',undefined,inner);
        htmlButton('← '+tr('Zurück'),back,header);
        const select=element('select',undefined,header);select.setAttribute('aria-label',tr('Sprache'));
        const autoOption=element('option',(((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:'Automatisch (Browser)',en:'Automatic (browser)',fr:'Automatique (navigateur)',es:'Automático (navegador)'}))[HubI18n.language],select);autoOption.value='auto';
        for(const [code,name] of [...HubI18n.languages].sort((a,b)=>Number(b[0]==='en')-Number(a[0]==='en'))){const o=element('option',name,select);o.value=code;o.selected=code===HubI18n.language;}
        select.value=HubI18n.preference;select.addEventListener('change',()=>{HubI18n.setLanguage(select.value);panelState='';renderPanel();});
        if(['it','pt','th','nl'].includes(HubI18n.language)){const note=element('small',HubI18n.language==='th'?'ภาษาไทยรุ่นเบตา: ข้อความบางส่วนในเกมยังเป็นภาษาอังกฤษ':HubI18n.language==='nl'?'Bètavertaling: sommige spelteksten zijn nog in het Engels.':HubI18n.language==='it'?'Traduzione beta: alcuni testi di gioco sono ancora in inglese.':'Tradução beta: alguns textos do jogo ainda estão em inglês.',header);note.style.cssText='flex-basis:100%;line-height:1.45;color:var(--hub-muted,#b8cbd2);max-width:48ch';}
        const title={LEGAL:'Datenschutz & Impressum',CREDITS:'Credits & Info',ACHIEVEMENTS:'Erfolge',SETTINGS:'Einstellungen',DELETE_CONFIRM:'Daten wirklich löschen?',PROFILE:'Spielerprofil',FRIENDS:'Freunde & Online-Profil'}[state];
        element('h1',state==='FRIENDS'?(((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:'Freunde & Online-Profil',en:'Friends & online profile',fr:'Amis et profil en ligne',es:'Amigos y perfil en línea'}))[HubI18n.language]:state==='PROFILE'?(((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:'Mein Profil',en:'My profile',fr:'Mon profil',es:'Mi perfil'}))[HubI18n.language]:tr(title),inner);
        if(state==='CREDITS'){
            const heading=inner.querySelector('h1');let taps=0,lastTap=0;
            heading.addEventListener('click',()=>{const now=performance.now();taps=now-lastTap>1800?1:taps+1;lastTap=now;if(taps===5){taps=0;window.HubAdmin?.open();}});
        }
        if(state==='LEGAL'){
            const legalPath=(location.pathname||'').replace(/\/$/,'')||'/';
            const legalView=window.HubLegalView||({ '/impressum':'impressum','/legal':'impressum','/datenschutz':'privacy','/privacy':'privacy' }[legalPath]||'all');
            const impressumHeading=/^(Impressum|Legal notice|Mentions légales|Aviso legal)\b/;
            const legalMeta=window.HubLegalMeta?.[HubI18n.language]||window.HubLegalMeta?.en;if(legalMeta?.updated)element('p',legalMeta.updated,inner,'notice');
            const heading=inner.querySelector('h1');
            if(heading)heading.textContent=legalView==='impressum'?(((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:'Impressum',en:'Legal notice',fr:'Mentions légales',es:'Aviso legal'}))[HubI18n.language]:legalView==='privacy'?(((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:'Datenschutz',en:'Privacy',fr:'Confidentialité',es:'Privacidad'}))[HubI18n.language]:tr('Datenschutz & Impressum');
            for(const item of (window.HubLegal?.[HubI18n.language]||window.HubLegal?.de||[])){
                if(legalView==='impressum'&&!impressumHeading.test(item.heading))continue;
                if(legalView==='privacy'&&impressumHeading.test(item.heading))continue;
                const s=section(inner,item.heading,item.body);if(item.notice)s.classList.add('notice');
                if(item.href){const a=element('a',item.link||item.href,s);a.href=item.href;a.target=item.href.startsWith('mailto:')?'_self':'_blank';a.rel='noopener noreferrer';}
            }
            if(legalView!=='impressum'){
            const sources=section(inner,(((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:'Quellen',en:'Sources',fr:'Sources',es:'Fuentes'}))[HubI18n.language]);
            for(const item of (window.HubLegalSources||[])){const p=element('p',undefined,sources);const a=element('a',item.label,p);a.href=item.url;a.target='_blank';a.rel='noopener noreferrer';}
            }
            htmlButton(tr('Einstellungen'),()=>info('SETTINGS','LEGAL'),inner);
        }else if(state==='CREDITS'){
            const creation=((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:['Entstehung · Gestaltung & KI','Gestaltung und Projektentscheidungen: Manuel. Bei Programmierung, Fehlersuche und Überarbeitung wurden KI-Werkzeuge als Unterstützung verwendet. Die Spiel-Cover und das Calypso-Dreieckslogo wurden mit KI erstellt und nachbearbeitet; die Cover zeigen illustrative Spielszenen. Hover-Vorschauen und animierte Anleitungen werden durch Programmcode im Browser dargestellt. Quellen und Lizenzen fremder Modelle stehen unten.'],en:['Creation · design & AI','Design and project decisions: Manuel. AI tools assisted with programming, debugging and revisions. The game covers and the Calypso triangle logo were created with AI and edited; the covers depict illustrative game scenes. Hover previews and animated guides are rendered by code in the browser. Sources and licenses for third-party models are listed below.'],fr:['Création · graphisme et IA','Conception et décisions du projet : Manuel. Des outils d’IA ont aidé à la programmation, au débogage et aux révisions. Les couvertures et le logo triangulaire Calypso ont été créés avec l’IA puis retouchés ; les couvertures illustrent les jeux. Les aperçus et guides animés sont dessinés par du code dans le navigateur. Les sources et licences des modèles tiers figurent ci-dessous.'],es:['Creación · diseño e IA','Diseño y decisiones del proyecto: Manuel. Se usaron herramientas de IA para apoyar la programación, depuración y revisión. Las portadas y el logotipo triangular de Calypso se crearon con IA y se editaron; las portadas ilustran escenas de juego. Las vistas previas y guías animadas se dibujan mediante código en el navegador. Las fuentes y licencias de modelos externos aparecen abajo.']})[HubI18n.language]||[];
            section(inner,creation[0],creation[1]);
            const shareCopy=((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:['Website teilen','Dieser QR-Code öffnet die Website auf einem anderen Gerät. Über „Online spielen“ startest du eine Partie mit einem Raumcode.','Website öffnen'],en:['Share website','This QR code opens the website on another device. Use “Play online” to start a match with a room code.','Open website'],fr:['Partager le site','Ce QR code ouvre le site sur un autre appareil. Le mode en ligne se lance avec un code de salon.','Ouvrir le site'],es:['Compartir sitio','Este QR abre el sitio en otro dispositivo. El modo en línea se inicia con un código de sala.','Abrir sitio']})[HubI18n.language]||[];
            const share=section(inner,shareCopy[0],shareCopy[1]);const qr=element('img',undefined,share);qr.src='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAQgAAAEICAYAAACj9mr/AAAAAklEQVR4AewaftIAAAbhSURBVO3BgW1kgZUDweaD8k+ZpwDMAe5DGo/WXZV+Q5L+g0OShkOShkOShkOShkOShkOShkOShkOShkOShkOShkOShkOShkOShkOShkOShkOShkOShkOShkOShkOShkOShkOShkOShkOShkOShkOShkOShkOShi/+C5LwL2jLE0lY2vJKEpa2/LQk/BVtWZLwL2jLOx2SNBySNBySNBySNBySNBySNHzxYdrySZLwTkn4JG15IglLWz5JWz5JEj7FIUnDIUnDIUnDIUnDIUnDIUnDF39IEn5DW35aEpa2PJWEJQlLW5YkLG1ZkrC05akkPNGWn5aE39CWv+CQpOGQpOGQpOGQpOGQpOGQpOELfZQkPNWWJ9ryRFuWJCxteaotep9DkoZDkoZDkoZDkoZDkoZDkoZDkoYv9M9Iwju15Ykk6G84JGk4JGk4JGk4JGk4JGk4JGn44g9py78gCUtbnkrCOyXhibY8lYSlLT+tLf/LDkkaDkkaDkkaDkkaDkkaDkkavvgwSfjXtWVJwitteaItSxKWtixJWNqyJOGVtrxTEvSfHZI0HJI0HJI0HJI0HJI0HJI0fPFf0BY9k4SlLUsSlrZ8kiQsbXmiLfr/OyRpOCRpOCRpOCRpOCRpOCRpSL/xZklY2rIk4ZO05V+QhKUtTyRhactTSVjasiThk7TlLzgkaTgkaTgkaTgkaTgkaTgkaUi/8Q9IwittWZKwtGVJwhNtWZLwG9ryVyThibYsSfhpbfkNSVja8k6HJA2HJA2HJA2HJA2HJA2HJA3pN94sCUtb3i0JT7RlScITbfkkSXi3tixJeKItSxKeaMu/7pCk4ZCk4ZCk4ZCk4ZCk4ZCk4ZCk4YsPk4SlLUsSXmnLE21ZkvBEW5YkvNKWn5aEn9aWJQmfpC1PJOGVtixJWNryKQ5JGg5JGg5JGg5JGg5JGg5JGtJv/BFJ+A1tWZLwTm15JQlPtOWdkrC05ZMkYWnLkoSn2vIXHJI0HJI0HJI0HJI0HJI0HJI0fPFhkvBJ2vJOSXilLU8k4Ym2LElY2rIk4Te0ZUnCE0lY2vIbkrC05Z0OSRoOSRoOSRoOSRoOSRoOSRrSb7xZEp5oy5KEV9ryRBKWtvy0JPwL2vIbkvBEW55Iwm9oy19wSNJwSNJwSNJwSNJwSNJwSNLwxYdpy5KEd2vLX9GWJQlLW55Iwidpy5KEJ9ryG5KwtOVTHJI0HJI0HJI0HJI0HJI0HJI0pN94syT8tLa8koSlLUsSlrYsSfgNbVmSsLRlScLSlieSsLTllSQsbfkUSXiqLX/BIUnDIUnDIUnDIUnDIUnDIUnDFx+mLU8k4ZW2LElY2rIk4ZO05Ym2PJGEJ5LwVBI+RVteScITSVja8k6HJA2HJA2HJA2HJA2HJA2HJA1f/CFJeCoJS1uWJDzRliUJS1teScLSlp+WhJ/WlqeSsLRlScJf0ZZPcUjScEjScEjScEjScEjScEjScEjS8MX/iLYsSVjasiRhScLSliUJr7TlpyVhactPS8IrbVna8tPasiThqbYsSVja8ikOSRoOSRoOSRoOSRoOSRoOSRrSb7xZEpa2PJGEd2vLuyXhibY8kYSlLUsSlrY8lYRP0ZZXkvDT2vJOhyQNhyQNhyQNhyQNhyQNhyQN6Tf045LwRFueSsJPa8uShKUtSxJeacuShKUtPy0Jn6Qt73RI0nBI0nBI0nBI0nBI0nBI0pB+482S8C9oyxNJ+A1tWZLw09ryG5LwRFuWJCxtWZLwG9ryFxySNBySNBySNBySNBySNBySNHzxYdrySZLwRBKWtjyVhCUJT7TliSQsbVmS8G5t+Wlt+Q1JWNryTockDYckDYckDYckDYckDYckDV/8IUn4DW15pyQsbXmlLT8tCUtblrYsSVja8lQSliR8kiQ80ZZPcUjScEjScEjScEjScEjScEjS8IU+ShJeacuShKUtS1t+WluWJLxbW35aEn5DEpa2vNMhScMhScMhScMhScMhScMhScMhScMXeru2vFsSlrYsSVja8kRbXknC0pYlCUsS/oq2fIpDkoZDkoZDkoZDkoZDkoZDkoYv/pC2/BVteSIJr7RlacuShCUJS1verS1LEpa2LEl4oi1LEl5py5KEv+CQpOGQpOGQpOGQpOGQpOGQpCH9xpsl4V/QliUJS1ueSsITbVmS8E5teSUJS1veKQlLW15JwtKWv+CQpOGQpOGQpOGQpOGQpOGQpCH9hiT9B4ckDYckDYckDYckDYckDYckDYckDYckDYckDYckDYckDYckDYckDYckDYckDYckDYckDYckDYckDYckDYckDYckDYckDYckDYckDYckDYckDf8HVM9f+xs+EswAAAAASUVORK5CYII=';qr.alt='QR · https://calypso-games.onrender.com/';qr.width=264;qr.height=264;Object.assign(qr.style,{display:'block',maxWidth:'100%',height:'auto',margin:'16px 0',borderRadius:'8px'});const link=element('a',shareCopy[2]+' · calypso-games.onrender.com',share);link.href='https://calypso-games.onrender.com/';link.target='_blank';link.rel='noopener noreferrer';
            const cardsCredit=section(inner,'Royal Cards',(((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:'Acht lokale Kartenspiele. Spielchips ohne Echtgeld. Originalkarten: hayeah/playing-cards-assets (Public Domain/MIT); Chipgrafiken und Kartentöne: Kenney Boardgame Pack (CC0). Der Raumhintergrund wurde mit KI gestaltet. Lizenztexte werden im Royal-Cards-Ordner mitgeliefert.',en:'Eight local card games. Play chips, no real money. Original cards: hayeah/playing-cards-assets (Public Domain/MIT); chip art and card sounds: Kenney Boardgame Pack (CC0). AI-created room backdrop. License texts are included in the Royal Cards folder.',fr:'Huit jeux locaux, sans argent réel. Cartes : hayeah/playing-cards-assets (domaine public/MIT) ; jetons et sons : Kenney Boardgame Pack (CC0). Décor créé avec l’IA. Licences incluses dans le dossier Royal Cards.',es:'Ocho juegos locales, sin dinero real. Cartas: hayeah/playing-cards-assets (dominio público/MIT); fichas y sonidos: Kenney Boardgame Pack (CC0). Fondo creado con IA. Licencias incluidas en la carpeta Royal Cards.'}))[HubI18n.language]);for(const [label,url] of [['Card artwork · Howard Yeh','https://github.com/hayeah/playing-cards-assets'],['MIT · Copyright & Lizenztext','royal-cards/assets/cards/LICENSE.txt'],['Kenney · CC0','https://kenney.nl/assets/boardgame-pack'],['Kenney · Lizenztext','royal-cards/assets/kenney/license.txt'],['Royal Cards · Credits','royal-cards/CREDITS.txt']]){const a=element('a',label,element('p',undefined,cardsCredit));a.href=url.startsWith('royal-cards/')&&location.protocol!=='file:'?'/'+url:url;a.target='_blank';a.rel='noopener noreferrer';}
            section(inner,'Ultimate Arena',u(10));section(inner,'Snake',u(11));section(inner,'Neon Breaker',tr('Eigenständiges Arcade-Spiel für diesen Hub: fünf Level, Bonusgegenstände und lokale Klänge.'));section(inner,'Neon Rally & Orbit Dash',window.DeviceUI?.credits()||'Original arcade games');section(inner,'Prism Merge',BonusGames.COPY[HubI18n.language].prism);section(inner,'Cloud Hop',BonusGames.COPY[HubI18n.language].cloud);section(inner,'Tower Bastion',BonusGames.COPY[HubI18n.language].towerHelpMenu);section(inner,'Crystal Run 3D',CrystalRun.COPY[HubI18n.language].desc);section(inner,'New York Rush',ArcadeExpansions.COPY[HubI18n.language].nydesc+'\n'+(((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:'Eigene 3D-Geometrie und Animationen: sieben Architekturtypen, Cafés, Diners und Pizzerien mit Schaufenstern und Terrassen, bewegte Fußgänger und Tauben sowie Stadtmöbel, Straßen, Taxis und U-Bahn-Stationen entstehen direkt im Spiel. Times Square besitzt eigene Leuchtfassaden und gemalte stumme Spielmotive; diese sind keine bezahlten Fremdanzeigen.',en:'Original 3D geometry and animation: seven architectural styles, cafés, diners and pizzerias with shop displays and terraces, animated pedestrians and pigeons, street furniture, streets, taxis and subway stations are generated inside the game. Times Square has original illuminated facades and silent game posters; these are not paid third-party advertisements.',fr:'Géométrie et animations originales : sept styles architecturaux, cafés, diners et pizzerias avec vitrines et terrasses, piétons et pigeons animés, mobilier urbain, rues, taxis et stations sont créés dans le jeu. Times Square présente des façades lumineuses et des affiches de jeux silencieuses originales, sans annonces tierces payantes.',es:'Geometría y animación originales: siete estilos arquitectónicos, cafeterías, diners y pizzerías con escaparates y terrazas, peatones y palomas animados, mobiliario urbano, calles, taxis y estaciones se crean dentro del juego. Times Square incluye fachadas iluminadas y carteles originales y silenciosos de los juegos, sin anuncios pagados de terceros.'}))[HubI18n.language]);section(inner,'Minigolf Cup',ArcadeExpansions.COPY[HubI18n.language].golfdesc);section(inner,u(8),u(9));section(inner,tr('Technik'),u(12)+' · WebGL: New York Rush / Crystal Run 3D');const musicCredits=section(inner,at(0),at(5)),musicTerms=element('a','Background Music · Terms of Service',element('p',undefined,musicCredits));musicTerms.href='https://backgroundmusic.xyz/terms#license';musicTerms.target='_blank';musicTerms.rel='noopener noreferrer';element('p',u(13),inner);
            const modelCredit=window.NYImportedCity?.CREDITS;
            if(modelCredit){
                const creditCopy=((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:['New York · Gebäudemodell','Zwei verbundene Häuser aus „HW9: Automapping“ von ','Die Häuser wurden freigestellt und an den Spielmaßstab angepasst. Ihre Texturen wurden komprimiert und farblich dem Spielstil angeglichen. Die enthaltenen Ziegel- und Putzfotos texturieren außerdem eigene Fassadenmodelle. Straßen, Figuren, Stadtmöbel und Animationen stammen aus der eigenen Spielgestaltung.'],en:['New York · building model','Two connected houses from “HW9: Automapping” by ','The houses were extracted and uniformly scaled to the game world. Their textures were compressed and color graded to match the game artwork. The included brick and stucco photographs also texture original facade models. Streets, characters, street furniture and animations are original game artwork.'],fr:['New York · modèle de bâtiments','Deux maisons reliées de « HW9: Automapping », par ','Les maisons ont été extraites et adaptées à l’échelle du jeu. Leurs textures ont été compressées et leurs couleurs harmonisées avec le jeu. Les photos de briques et de crépi texturent également des façades originales du jeu. Les rues, personnages, mobilier et animations sont des créations du jeu.'],es:['New York · modelo de edificios','Dos casas conectadas de « HW9: Automapping », de ','Las casas se extrajeron y se adaptaron a la escala del juego. Sus texturas se comprimieron y sus colores se ajustaron al estilo del juego. Las fotos de ladrillo y estuco también texturizan fachadas originales del juego. Las calles, personajes, mobiliario y animaciones son diseños originales del juego.']})[HubI18n.language];
                const credit=section(inner,creditCopy[0]);const attribution=element('p',creditCopy[1],credit);
                const author=element('a',modelCredit.author,attribution);author.href=modelCredit.authorUrl;author.target='_blank';author.rel='noopener noreferrer';
                for(const [label,url] of [[modelCredit.title,modelCredit.source],[modelCredit.license,modelCredit.licenseUrl]]){const p=element('p',undefined,credit),a=element('a',label,p);a.href=url.startsWith('royal-cards/')&&location.protocol!=='file:'?'/'+url:url;a.target='_blank';a.rel='noopener noreferrer';}
                element('p',creditCopy[2],credit);
            }
        }else if(state==='ACHIEVEMENTS'){
            HubAchievements.render(inner,{list:ACHIEVEMENTS.filter(a=>!['weekly_first','quest_first'].includes(a.id)||HubAchievements.progress(a,stats)>=a.req_val),stats,language:HubI18n.language,translate:tr,sound});
        }else if(state==='PROFILE'){
            const accountCopy=((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:['Dein Online-Konto','Angemeldet als','Mein Online-Profil','Kontoeinstellungen','Anmelden oder Konto verbinden','Deine Sammlung bleibt hier sichtbar. Verbinde dein bestehendes Konto für Freunde, private Erfolgssicherung und deine Online-Einstellungen.','Öffentliches Profil','Privates Profil'],en:['Your online account','Signed in as','My online profile','Account settings','Sign in or connect account','Your collection stays here. Connect your existing account for friends, private achievement backup and online settings.','Public profile','Private profile'],fr:['Ton compte en ligne','Connecté en tant que','Mon profil en ligne','Paramètres du compte','Se connecter ou lier un compte','Ta collection reste ici. Connecte ton compte pour les amis, la sauvegarde privée des succès et les paramètres en ligne.','Profil public','Profil privé'],es:['Tu cuenta en línea','Sesión iniciada como','Mi perfil en línea','Ajustes de cuenta','Entrar o conectar cuenta','Tu colección sigue aquí. Conecta tu cuenta para amigos, copia privada de logros y ajustes en línea.','Perfil público','Perfil privado']})[HubI18n.language];
            const accountCard=section(inner,accountCopy[0]);accountCard.classList.add('profile-account');accountCard.dataset.profileAccount='true';
            if(identity){element('p',accountCopy[1]+' '+identity.name+' · '+accountCopy[identity.publicProfile?6:7],accountCard);const actions=element('div',undefined,accountCard,'profile-account-actions');htmlButton(accountCopy[2],()=>openAccount('profile','PROFILE'),actions);htmlButton(accountCopy[3],()=>openAccount('settings','PROFILE'),actions);}
            else{element('p',accountCopy[5],accountCard);htmlButton(accountCopy[4],()=>openAccount('profile','PROFILE'),accountCard);}
            profileStats();
        }else if(state==='FRIENDS'){
            friendsNotice=window.HubOnlineNotice?.mount(inner,{language:HubI18n.language});
            accountView=window.HubSocial?.render(inner,{language:HubI18n.language,initialTab:accountStartTab,initialAuth:'login'});accountStartTab='friends';

        }else if(state==='SETTINGS'){
            const appearanceCopy=((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:['Darstellung','Dunkel ist voreingestellt. Hell oder System kannst du jederzeit auswählen. Gilt für alle Spiele und Menüs.'],en:['Appearance','Dark is the default. Choose Light or System at any time. Applies to all games and menus.'],fr:['Apparence','Sombre par défaut. Choisissez Clair ou Système à tout moment. Pour tous les jeux et menus.'],es:['Apariencia','Oscuro por defecto. Puedes elegir Claro o Sistema en cualquier momento. Para todos los juegos y menús.']})[HubI18n.language]||['Appearance','Light, dark or system appearance for every game.'];
            const appearanceSection=section(inner,...appearanceCopy);
            disposeAppearanceControl=window.HubAppearance?.mountControl(appearanceSection,{language:()=>HubI18n.language});
            const navigation=section(inner,navigationText('heading'),navigationText('description'));
            const navigationRow=element('div',undefined,navigation,'row');element('span',navigationText('toggle'),navigationRow);
            const directToggle=htmlButton(tr(HubNavigation.enabled?'AN':'AUS'),()=>{HubNavigation.setEnabled(!HubNavigation.enabled);directToggle.textContent=tr(HubNavigation.enabled?'AN':'AUS');directToggle.setAttribute('aria-pressed',String(HubNavigation.enabled));},navigationRow);
            directToggle.setAttribute('aria-label',navigationText('toggle'));directToggle.setAttribute('aria-pressed',String(HubNavigation.enabled));
            const s=section(inner,(((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:'Anzeige & Bedienung',en:'Display & controls',fr:'Affichage et commandes',es:'Pantalla y controles'}))[HubI18n.language]||'Display & controls');
            const options=[['show_fps','FPS-Anzeige'],['touch_ctrl','Touch-Steuerung'],['mouse_ctrl','Maussteuerung P1'],['high_contrast','Hoher Kontrast'],['large_text','Größere Schrift']];
            for(const [key,label] of options){const row=element('div',undefined,s,'row');const caption=element('label',tr(label),row);const b=htmlButton(tr(stats[key]?'AN':'AUS'),()=>{stats[key]=!stats[key];save_stats(stats);panelState='';},row);b.id='hub-setting-'+key;caption.htmlFor=b.id;b.setAttribute('aria-label',tr(label));b.setAttribute('aria-pressed',String(!!stats[key]));}
            element('p',tr('Nur Arena; andere Spiele besitzen eigene Touch-Steuerungen.'),s);
            applyAppearance();
            element('p',(((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:'Snake bietet zusätzlich WASD, ESDF oder IJKL; Pfeiltasten bleiben im Einzelspiel nutzbar.',en:'Snake also supports WASD, ESDF or IJKL; arrow keys remain available in solo play.',fr:'Snake propose aussi WASD, ESDF ou IJKL ; les flèches restent disponibles en solo.',es:'Snake también admite WASD, ESDF o IJKL; las flechas siguen disponibles en solitario.'}))[HubI18n.language]||'Snake: WASD, ESDF, IJKL and arrow keys.',s);
            const row=element('div',undefined,s,'row');const difficultyLabel=element('label',tr('Computer-Stärke'),row);const difficulty=htmlButton(tr(BotController.LEVELS[bot_level].name),()=>{bot_level=(bot_level+1)%3;stats.bot_level=bot_level;save_stats(stats);panelState='';},row);difficulty.id='hub-setting-bot-level';difficultyLabel.htmlFor=difficulty.id;difficulty.setAttribute('aria-label',tr('Computer-Stärke')+': '+tr(BotController.LEVELS[bot_level].name));
            const diagnosticText=({de:'Technische Fehler melden (freiwillig)',en:'Report technical errors (optional)',fr:'Signaler les erreurs techniques (facultatif)',es:'Notificar errores técnicos (opcional)'})[HubI18n.language]||'Report technical errors (optional)';
            const diagnostics=section(inner,diagnosticText,({de:'Sendet nur Fehlerkategorien an Calypso, keine Meldungstexte, Namen, Formulareingaben oder Spielstände. Höchstens drei Meldungen pro Seitenaufruf; Zähler bis zu 24 Stunden im Serverarbeitsspeicher, bei Neustart gelöscht.',en:'Sends only error categories to Calypso, not messages, names, form data or game saves. At most three reports per page load; counters stay in server memory for up to 24 hours and reset on restart.'})[HubI18n.language]||'Optional category-only error reports to Calypso. No error messages or form content; counters reset on restart and expire after 24 hours.');
            const diagnosticToggle=htmlButton(tr(stats.technical_diagnostics===true?'AN':'AUS'),()=>{stats.technical_diagnostics=stats.technical_diagnostics!==true;save_stats(stats);panelState='';},diagnostics);diagnosticToggle.setAttribute('aria-label',diagnosticText);diagnosticToggle.setAttribute('aria-pressed',String(stats.technical_diagnostics===true));
            const audio=section(inner,at(0)),audioSettings=HubAudio.getSettings();
            for(const [key,index] of [['music',1],['effects',2],['muted',4]]){
                const row=element('div',undefined,audio,'row');element('span',at(index),row);
                const toggle=htmlButton(tr(audioSettings[key]?'AN':'AUS'),()=>{HubAudio.setSettings({[key]:!HubAudio.getSettings()[key]});toggle.textContent=tr(HubAudio.getSettings()[key]?'AN':'AUS');toggle.setAttribute('aria-pressed',String(HubAudio.getSettings()[key]));},row);
                toggle.setAttribute('aria-label',at(index));toggle.setAttribute('aria-pressed',String(audioSettings[key]));
            }
            const volumeRow=element('div',undefined,audio,'row');element('span',at(3),volumeRow);
            const volume=element('input',undefined,volumeRow);volume.type='range';volume.min='0';volume.max='100';volume.step='5';volume.value=String(Math.round(audioSettings.volume*100));volume.setAttribute('aria-label',at(3));
            const volumeValue=element('output',volume.value+'%',volumeRow);volume.addEventListener('input',()=>{HubAudio.setSettings({volume:Number(volume.value)/100});volumeValue.textContent=volume.value+'%';});
            for(const [key,label] of [['musicVolume',ft(6)],['effectsVolume',ft(7)]]){
                const row=element('div',undefined,audio,'row');element('span',label,row);const slider=element('input',undefined,row);slider.type='range';slider.min='0';slider.max='100';slider.step='5';slider.value=String(Math.round(audioSettings[key]*100));slider.setAttribute('aria-label',label);const out=element('output',slider.value+'%',row);slider.addEventListener('input',()=>{HubAudio.setSettings({[key]:Number(slider.value)/100});out.textContent=slider.value+'%';});
            }
            const musicRow=element('div',undefined,audio,'row');element('span',ft(8),musicRow);
            const musicSelect=element('select',undefined,musicRow);musicSelect.setAttribute('aria-label',ft(8));['dynamic','calm','arcade'].forEach((value,i)=>{const o=element('option',ft(9+i),musicSelect);o.value=value;o.selected=value===audioSettings.musicStyle;});musicSelect.value=audioSettings.musicStyle;musicSelect.addEventListener('change',()=>{HubAudio.setSettings({musicStyle:musicSelect.value});sound('toggle');});
            const libraryCopy={
                de:['Musikauswahl','Gemischt · neue & bisherige','Nur neue Musik','Nur bisherige Musik','Gemischt wechselt ganze Stücke ab. Musikstil verändert nur die bisherigen Browser-Melodien.','Neue Musik','Bisherige Musik','Datei nicht verfügbar – erneut auswählen oder bisherige Musik nutzen.'],
                en:['Music collection','Mixed · new & original','New music only','Original music only','Mixed alternates complete tracks. Music style affects only the original browser arrangements.','New music','Original music','File unavailable – retry your selection or use original music.'],
                fr:['Collection musicale','Mixte · nouvelle et ancienne','Nouvelle musique uniquement','Ancienne musique uniquement','Le mode mixte alterne les morceaux complets. Le style ne modifie que les anciens arrangements du navigateur.','Nouvelle musique','Ancienne musique','Fichier indisponible – réessayez ou choisissez l’ancienne musique.'],
                es:['Selección musical','Mezclada · nueva y anterior','Solo música nueva','Solo música anterior','El modo mezclado alterna temas completos. El estilo solo cambia los arreglos anteriores del navegador.','Música nueva','Música anterior','Archivo no disponible: vuelve a seleccionar o usa la música anterior.'],
                it:['Raccolta musicale','Mista · nuova e precedente','Solo nuova musica','Solo musica precedente','La modalità mista alterna brani interi. Lo stile modifica solo gli arrangiamenti precedenti.','Nuova musica','Musica precedente','File non disponibile: riprova o usa la musica precedente.'],
                pt:['Seleção musical','Mista · nova e anterior','Só música nova','Só música anterior','O modo misto alterna faixas completas. O estilo só altera os arranjos anteriores.','Música nova','Música anterior','Ficheiro indisponível: tente novamente ou use a música anterior.'],
                th:['ชุดเพลง','ผสม · เพลงใหม่และเพลงเดิม','เฉพาะเพลงใหม่','เฉพาะเพลงเดิม','โหมดผสมสลับเพลงเต็มเพลง รูปแบบเพลงมีผลเฉพาะเพลงเดิมที่สร้างในเบราว์เซอร์','เพลงใหม่','เพลงเดิม','ไฟล์ไม่พร้อมใช้งาน โปรดลองเลือกอีกครั้งหรือใช้เพลงเดิม'],
                nl:['Muziekcollectie','Gemengd · nieuw en bestaand','Alleen nieuwe muziek','Alleen bestaande muziek','Gemengd wisselt volledige nummers af. De muziekstijl verandert alleen de bestaande browsermelodieën.','Nieuwe muziek','Bestaande muziek','Bestand niet beschikbaar: probeer opnieuw of kies bestaande muziek.']
            }[HubI18n.language]||['Music collection','Mixed · new & original','New music only','Original music only','Mixed alternates complete tracks. Music style affects only original arrangements.','New music','Original music','File unavailable.'];
            const libraryRow=element('div',undefined,audio,'row'),libraryLabel=element('label',libraryCopy[0],libraryRow),librarySelect=element('select',undefined,libraryRow);librarySelect.id='hub-music-library';libraryLabel.htmlFor=librarySelect.id;librarySelect.setAttribute('aria-label',libraryCopy[0]);['mixed','new','original'].forEach((value,i)=>{const o=element('option',libraryCopy[i+1],librarySelect);o.value=value;});librarySelect.value=audioSettings.musicLibrary;
            const libraryAvailability=HubAudio.getMusicAvailability();librarySelect.disabled=!libraryAvailability.recordings;
            if(!libraryAvailability.recordings){const notices={de:'Aktuell spielt nur die bisherige Musik. Zusätzliche Aufnahmen sind bis zur Rechteklärung pausiert; deine gespeicherte Auswahl bleibt erhalten.',en:'Only original music plays for now. Additional recordings are paused pending licensing; your saved selection is retained.',fr:'Seule la musique précédente est active. Les nouveaux enregistrements sont suspendus dans l’attente des licences ; votre choix est conservé.',es:'Por ahora solo suena la música anterior. Las nuevas grabaciones están pausadas hasta aclarar las licencias; se conserva tu selección.',it:'Per ora è attiva solo la musica precedente. Le nuove registrazioni sono sospese in attesa delle licenze; la scelta resta salvata.',pt:'Por agora só toca a música anterior. As novas gravações estão suspensas até esclarecer as licenças; a escolha é mantida.',th:'ขณะนี้เล่นเฉพาะเพลงเดิม เพลงใหม่ถูกพักไว้จนกว่าจะยืนยันสิทธิ์การใช้งาน การเลือกที่บันทึกไว้ยังคงอยู่',nl:'Voorlopig speelt alleen de bestaande muziek. Nieuwe opnamen zijn gepauzeerd tot de licenties zijn geregeld; je keuze blijft bewaard.'};element('p',notices[HubI18n.language]||notices.en,audio);}

            if(libraryAvailability.recordings)element('p',libraryCopy[4],audio);
            const tune=element('p','',audio,'hub-audio-track');tune.setAttribute('role','status');
            const updateTune=()=>{const info=HubAudio.getTrack();tune.textContent=info.title+' · '+libraryCopy[info.source==='new'?5:6]+(info.unavailable?' · '+libraryCopy[7]:'');musicSelect.disabled=libraryAvailability.recordings&&HubAudio.getSettings().musicLibrary==='new';};
            updateTune();window.addEventListener('hub-audio-track',updateTune);disposeAudioTrack=()=>window.removeEventListener('hub-audio-track',updateTune);
            librarySelect.addEventListener('change',()=>{HubAudio.setSettings({musicLibrary:librarySelect.value});HubAudio.unlock();updateTune();sound('toggle');});
            const audioActions=element('div',undefined,audio,'hub-audio-actions');htmlButton(ft(12),()=>{HubAudio.unlock();HubAudio.nextTrack();updateTune();},audioActions);
            htmlButton(ft(23),()=>sound('arena_power'),audioActions);
            const feel=section(inner,ft(0),ft(4)),feedback=HubFeedback.getSettings();
            for(const [key,label] of [['vibration',ft(1)],['motion',ft(5)]]){const row=element('div',undefined,feel,'row');element('span',label,row);const toggle=htmlButton(tr(feedback[key]?'AN':'AUS'),()=>{const next=HubFeedback.setSettings({[key]:!HubFeedback.getSettings()[key]});toggle.textContent=tr(next[key]?'AN':'AUS');toggle.setAttribute('aria-pressed',String(next[key]));HubPresentation.motion(next.motion);},row);toggle.setAttribute('aria-label',label);toggle.setAttribute('aria-pressed',String(feedback[key]));}
            const rumbleRow=element('div',undefined,feel,'row');element('span',ft(2),rumbleRow);const strength=element('input',undefined,rumbleRow);strength.type='range';strength.min='0';strength.max='100';strength.step='5';strength.value=String(feedback.strength*100);strength.setAttribute('aria-label',ft(2));const strengthValue=element('output',strength.value+'%',rumbleRow);strength.addEventListener('input',()=>{HubFeedback.setSettings({strength:Number(strength.value)/100});strengthValue.textContent=strength.value+'%';});
            htmlButton(ft(3),()=>{const sent=HubFeedback.pulse('combo',HubFeedback.pads());HubPresentation.notify(ft(sent?22:14));},feel);
            const data=section(inner,u(0),u(6));element('p',HubStorage.enabled?u(2):u(1),data);htmlButton(HubStorage.enabled?u(3):u(0),saveChoice,data);element('p',u(4),data);
            if(!HubStorage.available)element('p',u(5),data,'notice');htmlButton(tr('Lokale Daten löschen'),()=>info('DELETE_CONFIRM','SETTINGS'),data);
            const shortcuts=element('nav',undefined,inner,'hub-settings-shortcuts');shortcuts.setAttribute('aria-label',({de:'Einstellungsbereiche',en:'Settings sections',fr:'Rubriques des réglages',es:'Secciones de ajustes',it:'Sezioni delle impostazioni',pt:'Secções das definições',th:'หมวดการตั้งค่า',nl:'Instellingensecties'})[HubI18n.language]||'Settings sections');
            for(const target of [appearanceSection,audio,feel,data]){const heading=target.querySelector('h2');heading.tabIndex=-1;target.classList.add('hub-settings-target');htmlButton(heading.textContent,()=>{target.scrollIntoView({block:'start',behavior:'instant'});heading.focus({preventScroll:true});},shortcuts);}
            inner.querySelector('h1').after(shortcuts);
            htmlButton(tr('Datenschutz & Impressum'),()=>info('LEGAL','SETTINGS'),inner);
        }else if(state==='DELETE_CONFIRM'){
            section(inner,tr('Daten wirklich löschen?'),u(16));
            htmlButton(tr('Abbrechen'),back,inner);
            htmlButton(tr('Löschen'),()=>{window.HubSocial?.clearLocalSession();const ok=HubStorage.clear();HubAudio.reset();HubFeedback.reset();HubAchievements.reset();HubNavigation.reset();HubTutorials.resetSeen();window.HubAppearance?.reset();HubPresentation.motion(true);stats={mouse_ctrl:true};applyAppearance();highscores={};MODES.forEach(m=>highscores[m]=empty_highscore());bot_level=1;p2_is_bot=false;back();renderPanel();element('p',ok?tr('Daten gelöscht'):u(25),panel.querySelector('.inner'),'notice');},inner);
        }
        const pageLinks=element('nav',undefined,inner,'hub-settings-shortcuts hub-page-links');pageLinks.setAttribute('aria-label',({de:'Direkt zu',en:'Go to',fr:'Accès direct',es:'Ir a'})[HubI18n.language]||'Go to');
        htmlButton(({de:'Zur Spielesammlung',en:'Game library',fr:'Bibliothèque de jeux',es:'Biblioteca de juegos'})[HubI18n.language]||'Game library',()=>go('HUB'),pageLinks);
        if(state!=='PROFILE')htmlButton(({de:'Mein Profil',en:'My profile',fr:'Mon profil',es:'Mi perfil'})[HubI18n.language]||'My profile',()=>info('PROFILE'),pageLinks);
        htmlButton(({de:'Kontoeinstellungen',en:'Account settings',fr:'Paramètres du compte',es:'Ajustes de cuenta'})[HubI18n.language]||'Account settings',()=>openAccount('settings'),pageLinks);
        if(state!=='SETTINGS')htmlButton(tr('Einstellungen'),()=>info('SETTINGS'),pageLinks);
        const focus=focusIndex>=0?panel.querySelectorAll('button,select,input')[focusIndex]:panel.querySelector('button');focus?.focus({preventScroll:true});panel.scrollTop=scroll;
    }
    const demoP1=new Player(0,0,COLORS[0][1],{},'P1','Kreis',null),demoP2=new Player(0,0,COLORS[1][1],{},'P2','Quadrat',null),demoBoss=new Boss(1200,400),demoPower=new PowerUp([],0),demoWeapon=new WeaponDrop([]);
    const demoZombies=Array.from({length:5},()=>new Zombie(0,0));
    function renderDemo(){
        const now=performance.now();if(!demoPaused)demoTime+=Math.min(100,Math.max(0,now-lastDemoStamp));lastDemoStamp=now;
        demoPower.born=Date.now()-demoTime;
        const scene=Math.floor(demoTime/7000)%4,t=(demoTime%7000)/7000;
        textCenter(ctx,tr('Spiel-Demo'),'bold 72px Arial',toRGB(CYAN),cx,78);
        const titles=['Bewegen','Fangen','Überleben','Bosskampf'];textCenter(ctx,`${scene+1} / 4 · ${tr(titles[scene])}`,'bold 36px Arial',toRGB(YELLOW),cx,170);
        drawPanel(ctx,new Rect(290,245,1340,545),230);
        ctx.save();ctx.beginPath();ctx.rect(310,265,1300,505);ctx.clip();ctx.translate(310,265);ctx.scale(1300/WIDTH,505/760);
        ctx.fillStyle='#101521';ctx.fillRect(0,0,WIDTH,760);
        ctx.strokeStyle='#232f40';ctx.lineWidth=1;for(let x=0;x<WIDTH;x+=80){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,760);ctx.stroke();}for(let y=0;y<760;y+=80){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(WIDTH,y);ctx.stroke();}
        demoP1.has_shield=false;demoP1.speed_timer=0;demoBoss.slow_timer=0;
        if(scene===0){
            const path=[[470,530],[470,220],[1260,220],[1260,530],[470,530]],step=Math.min(3,Math.floor(t*4)),f=t*4-step;
            demoP1.x=path[step][0]+(path[step+1][0]-path[step][0])*f;demoP1.y=path[step][1]+(path[step+1][1]-path[step][1])*f;
            ctx.strokeStyle='#508eb0';ctx.setLineDash([12,12]);ctx.beginPath();ctx.moveTo(...path[0]);path.slice(1).forEach(p=>ctx.lineTo(...p));ctx.stroke();ctx.setLineDash([]);demoP1.draw(ctx,1);
        }else if(scene===1){
            const catchTime=.5,swap=t>catchTime;
            demoP1.x=swap?1000+(t-.5)*950:360+t*1300;demoP1.y=385;
            demoP2.x=swap?980+(t-.5)*1050:900+t*200;demoP2.y=385;
            demoP1.draw(ctx,swap?1:0);demoP2.draw(ctx,swap?0:1);
            demoPower.type='point';demoPower.color=GOLD;demoPower.x=1300;demoPower.y=385;if(t<.8)demoPower.draw(ctx);
            if(t>.45&&t<.65){ctx.beginPath();ctx.arc(1000,385,95,0,Math.PI*2);ctx.strokeStyle=toRGB(YELLOW);ctx.lineWidth=5;ctx.stroke();}
            textCenter(ctx,tr(swap?'Rollen wechseln bei Berührung':'Goldene Punkte sammeln'),'30px Arial','#fff',960,100);
        }else if(scene===2){
            const a=t*Math.PI*2;demoP1.x=1060+Math.cos(a)*380;demoP1.y=375+Math.sin(a)*200;demoP1.has_shield=t>.25&&t<.8;
            demoZombies.forEach((z,i)=>{z.x=1060+Math.cos(a-.55-i*.22)*(500+i*35);z.y=375+Math.sin(a-.55-i*.22)*230;z.draw(ctx);});
            demoPower.type='shield';demoPower.color=CYAN;demoPower.x=1060;demoPower.y=575;if(t<.25)demoPower.draw(ctx);demoP1.draw(ctx,1);
        }else{
            demoP1.x=400+Math.min(t/.35,1)*420;demoP1.y=460;demoP1.draw(ctx,1);demoBoss.x=1390;demoBoss.y=360;demoBoss.slow_timer=t>.4?120:0;demoBoss.draw(ctx);
            demoWeapon.type='ice';demoWeapon.color=ICE_BLUE;demoWeapon.x=820;demoWeapon.y=460;if(t<.35)demoWeapon.draw(ctx);
            if(t>.35&&t<.5){ctx.beginPath();ctx.arc(820+(t-.35)/.15*570,460-(t-.35)/.15*100,24,0,Math.PI*2);ctx.fillStyle=toRGB(ICE_BLUE);ctx.fill();}
            ctx.fillStyle='#402535';ctx.fillRect(1160,150,460,28);ctx.fillStyle=toRGB(RED);ctx.fillRect(1160,150,460*(t<.5?1:.65),28);
        }
        ctx.restore();
        const captions=[u(24),t>.5?u(22):u(21),u(20),u(23)];textCenter(ctx,captions[scene],'bold 30px Arial','#e2e7ff',cx,808,1260);
        if(scene===0){const active=['W','D','S','A'][Math.min(3,Math.floor(t*4))];['W','A','S','D'].forEach((key,i)=>{const r=new Rect(830+i*68,691,52,52);ctx.fillStyle=key===active?'#087d89':'#343a50';roundRect(ctx,r.x,r.y,r.w,r.h,8);ctx.fill();textCenter(ctx,key,'bold 26px Arial','#fff',r.centerx,r.y+12,44);});}
        btn(btns.back,'Zurück',()=>go('MENU'));
        btn(extra.demoPrev,'←',()=>{demoTime=(Math.floor(demoTime/7000)+3)%4*7000;});
        btn(extra.demoPause,demoPaused?'Demo fortsetzen':'Demo pausieren',()=>demoPaused=!demoPaused);
        btn(extra.demoNext,'→',()=>{demoTime=(Math.floor(demoTime/7000)+1)%4*7000;});
        textCenter(ctx,'Demo läuft automatisch','24px Arial','#aeb8d5',cx,990);
    }
    function syncControls(){
        controls.removeAttribute('data-reflow');window.HubGameShell?.arenaHint(canvas,state==='MENU');
        const r=canvas.getBoundingClientRect();Object.assign(controls.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
        const signature=state+'|'+renderedButtons.map(b=>b.label+b.rect.x+':'+b.rect.y).join('|');
        if(signature===previousButtonSignature)return;previousButtonSignature=signature;controls.replaceChildren();
        renderedButtons.forEach(({rect,label})=>{
            const b=htmlButton(label,()=>{mousePos={x:rect.centerx,y:rect.centery};clickTriggered=true;},controls);
            Object.assign(b.style,{left:rect.x/WIDTH*100+'%',top:rect.y/HEIGHT*100+'%',width:rect.w/WIDTH*100+'%',height:rect.h/HEIGHT*100+'%'});
            b.setAttribute('aria-label',label);
        });
    }
    controls.addEventListener('pointermove',e=>{mousePos=getEventPos(e);const label=renderedButtons.find(b=>b.rect.collidepoint(mousePos.x,mousePos.y))?.label||'';if(label&&label!==hoverLabel)sound('hover');hoverLabel=label;});
    let previousAudioScene='',previousAudioTheme='',previousDrawState=state;
    function syncAudio(){
        const playView=currentGameView(),playPhase=state==='ONLINE'?onlineView?.client?.state?.phase:state==='SNAKE'?snakeView?.page:playView?.model?.phase||playView?.model?.state;
        window.HubSocial?.playing?.(!document.hidden&&!playView?.confirm&&(state==='PLAYING'||playPhase==='playing'));

        const snakePaused=state==='SNAKE'&&(snakeView?.page==='pause'||(snakeView?.page==='settings'&&snakeView?.settingReturn==='pause'));
        const onlinePaused=state==='ONLINE'&&onlineView?.client?.state?.phase==='paused';
        const bonusPaused=bonusView&&(bonusView.model.phase==='paused'||bonusView.confirm);
        const arcadePaused=arcadeView&&(arcadeView.model.phase==='paused'||arcadeView.confirm);
        const breakerPaused=state==='BREAKER'&&(breakerView?.model.phase==='paused'||breakerView?.confirm);
        const crystalPaused=state==='CRYSTALRUN'&&crystalRunView?.model.phase==='paused';
        const expansionPaused=expansionView?.model.phase==='paused';
        const royalPaused=state==='ROYAL'&&royalView?.model?.phase==='paused';
        const salvagePaused=state==='SALVAGE'&&salvageView?.model?.phase==='paused';
        const activeTheme=gameTheme();if(activeTheme!==previousAudioTheme){previousAudioTheme=activeTheme;HubAudio.setTheme(activeTheme);}HubPresentation.theme(activeTheme);HubPresentation.tick();HubPresentation.motion(HubFeedback.getSettings().motion);
        const next=document.hidden?'hidden':state==='CLOSED'||state==='SCHROTTFLITZER'?'closed':onlinePaused||bonusPaused||arcadePaused||snakePaused||breakerPaused||crystalPaused||expansionPaused||salvagePaused||royalPaused||state==='PAUSED'||(state==='QUIT_CONFIRM'&&quitFrom==='PAUSED')?'paused':state==='PLAYING'?(boss_active?'boss':'arena'):state==='SNAKE'?'snake':state==='BREAKER'?'breaker':state==='ONLINE'?onlineScene():state==='RALLY'?'rally':state==='ORBIT'?'orbit':state==='PRISM'?'prism':state==='CLOUD'?'cloud':state==='TOWER'?'tower':state==='CRYSTALRUN'?'crystalrun':state==='NYRUN'?'newyork':state==='MINIGOLF'?'minigolf':state==='SALVAGE'?'salvage':state==='ROYAL'?'royal':'hub';
        if(next!==previousAudioScene){if(['paused','hidden','closed'].includes(next)||state==='HUB')HubFeedback.stop();HubAudio.setScene(next);previousAudioScene=next;}
        if(state==='PAUSED'&&previousDrawState==='PLAYING')sound('pause');
        if(state==='PLAYING'&&previousDrawState==='PAUSED')sound('resume');
        previousDrawState=state;
    }
    const drawOriginal=draw;
    draw=function(){
        syncGameNavigation();syncGameGuide();
        syncAudio();
        customButtons=[];renderedButtons=[];
        if(state==='HUB'&&window.DeviceUI?.active){if(!panel.hidden)panel.hidden=true;if(!controls.hidden)controls.hidden=true;drawMini(ctx,'hub',WIDTH,HEIGHT);return;}
        if(['SNAKE','BREAKER','RALLY','ORBIT','PRISM','CLOUD','TOWER','CRYSTALRUN','ONLINE','NYRUN','MINIGOLF','SALVAGE','ROYAL','SCHROTTFLITZER'].includes(state)){panel.hidden=true;controls.hidden=true;return;}
        controls.hidden=false;
        if(['LEGAL','CREDITS','ACHIEVEMENTS','SETTINGS','DELETE_CONFIRM','PROFILE','FRIENDS'].includes(state)){renderPanel();controls.hidden=true;return;}
        panel.hidden=true;panelState='';
        if(['HUB','TUTORIAL','QUIT_CONFIRM','CLOSED'].includes(state)){
            ctx.clearRect(0,0,WIDTH,HEIGHT);ctx.drawImage(BACKGROUND,0,0);
            if(state==='HUB'){
                const motion=HubFeedback.getSettings().motion&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,previewTime=motion?performance.now()/1000:0;
                blitGlow(ctx,cx,190,450,[70,160,255],28);textCenter(ctx,'CALYPSO ARCADE','bold 70px Arial',toRGB(CYAN),cx,142,1500);
                textCenter(ctx,ft(18),'29px Arial','#b7cadc',cx,241);
                const cards=[['arena','Ultimate Arena',btns.hubArena,()=>go('MENU')],['snake','Snake',btns.hubSoon1,openSnake],['breaker','Neon Breaker',btns.hubSoon2,openBreaker]];
                cards.forEach(([game,title,rect,action],i)=>{
                    const x=180+i*530,color=HubPresentation.color(game);ctx.fillStyle='#162237';ctx.strokeStyle='#3b506c';ctx.lineWidth=2;roundRect(ctx,x,319,500,366,20);ctx.fill();ctx.stroke();
                    textCenter(ctx,`0${i+1}  /  ${['ARENA','SNAKE','NEON'][i]}`,'bold 22px Arial',color,x+250,341,450);
                    HubPresentation.preview(ctx,game,x+24,391,452,147,previewTime);
                    btn(rect,title,action,'start');textCenter(ctx,ft(15+i),'21px Arial','#b8cadd',x+250,650,452);
                });
                btn(hubSettings,tr('Einstellungen'),()=>info('SETTINGS','HUB'));
                btn(extra.save,HubStorage.enabled?u(2):u(0),()=>info('SETTINGS','HUB'));
                textCenter(ctx,HubStorage.enabled?u(6):u(1),'24px Arial','#aab8d1',cx,793,1300);
                btn(extra.hubCredits,'Credits & Info',()=>info('CREDITS','HUB'));btn(extra.hubAchievements,'Erfolge',()=>info('ACHIEVEMENTS','HUB'));
                btn(btns.hubLegal,'Datenschutz & Impressum',()=>info('LEGAL','HUB'));
                btn(extra.language,languageLabel(),cycleLanguage);
                btn(extra.mute,at(HubAudio.getSettings().muted?7:6),()=>HubAudio.setSettings({muted:!HubAudio.getSettings().muted}));
            }else if(state==='TUTORIAL')renderDemo();
            else if(state==='QUIT_CONFIRM'){
                drawPanel(ctx,new Rect(440,260,1040,600),230);textCenter(ctx,quitFrom==='PAUSED'?'Runde verlassen?':'Beenden?','bold 72px Arial',toRGB(YELLOW),cx,340,960);
                btn(extra.exitBack,quitFrom==='PAUSED'?'Zurück zum Spiel':'Zurück',()=>go(quitFrom),'start');
                btn(extra.exitConfirm,quitFrom==='HUB'?'Hub schließen':'Zurück zum Hub',()=>{save_stats(stats);go(quitFrom==='HUB'?'CLOSED':'HUB');});
            }else{
                textCenter(ctx,'Du kannst diesen Tab jetzt schließen.','bold 52px Arial','#fff',cx,390,1700);btn(extra.exitBack,'Weiter im Hub',()=>go('HUB'),'start');
            }
        }else{
            drawOriginal();
            if(state==='MENU'){window.HubMenuDesign?.canvasFrame(ctx,'arena',WIDTH,HEIGHT);btn(new Rect(30,576,250,54),tr('Rangliste'),()=>HubRankings.open('arena',{mode:String(mode_idx),map:map_idx,difficulty:bot_level,players:[1,3].includes(mode_idx)||mode_idx===0&&p2_is_bot?1:2,event:stats.arena_event||'off'}));btn(extra.language,languageLabel(),cycleLanguage);const eventTitle=(((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:'Runden-Ereignis',en:'Round event',fr:'Événement de manche',es:'Evento de ronda'}))[HubI18n.language]||'Round event';btn(extra.arenaEvent,`${eventTitle}: ${arenaEventName()}`,cycleArenaEvent,'start');const caption=controllerCaption().split('|'),hintInk=window.HubAppearance?.resolved==='light'?'#405d70':'#b4d6de';textCenter(ctx,caption[0].trim(),'22px Arial',hintInk,cx,968,560);textCenter(ctx,caption[1].trim(),'20px Arial',hintInk,cx,1002,560);}
            if(['PLAYING','PAUSED','GAME_OVER'].includes(state))btn(extra.mute,at(HubAudio.getSettings().muted?7:6),()=>HubAudio.setSettings({muted:!HubAudio.getSettings().muted}));
            if(state==='PLAYING')renderedButtons.push({rect:pauseBtnRect,label:tr('Pause'),source:'Pause'});
            if(state==='GAME_OVER'){btn(extra.newRound,u(14),()=>startGame(),'start');btn(extra.resultMenu,'Zurück zum Menü',()=>go('MENU'));}
        }
        if(state==='PLAYING'&&mode_idx===0&&eggTime>=0){const now=performance.now();eggTime+=Math.min(100,Math.max(0,now-eggStamp));eggStamp=now;if(eggTime<8000)HubPresentation.ducks(ctx,HubFeedback.getSettings().motion&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?eggTime:2000);else eggTime=-1;}else eggStamp=performance.now();
        if(state==='HUB')drawMini(ctx,'hub',WIDTH,HEIGHT);
        syncControls();
    };
    window.addEventListener('keydown',e=>{
        if(window.HubAdmin?.active()||document.querySelector('.hub-social-picker'))return;
        HubAudio.unlock();
        const mini=miniMenu(),editable=['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)||e.target.isContentEditable;
        if(mini&&!editable&&!e.ctrlKey&&!e.altKey&&!e.metaKey){if(miniSequences[mini].feed(e.code,performance.now(),e.repeat)){miniKind=mini;miniElapsed=0;miniStamp=performance.now();recordEgg(({hub:'star',snake:'moo',breaker:'wow'})[mini]);sound('secret');}}else Object.values(miniSequences).forEach(sequence=>sequence.clear());
        if(['SNAKE','BREAKER','RALLY','ORBIT','PRISM','CLOUD','TOWER','CRYSTALRUN','ONLINE','NYRUN','MINIGOLF','SALVAGE','ROYAL','SCHROTTFLITZER'].includes(state))return;
        if(e.code==='Tab')return;
        if(state==='PLAYING'&&mode_idx===0&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)&&!e.target.isContentEditable){if(hiddenSequence.feed(e.code,performance.now(),e.repeat)){eggTime=0;eggStamp=performance.now();recordEgg('ducks');sound('secret');}}else hiddenSequence.clear();
        if(e.target.closest?.('#deviceScreen')){if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(state==='HUB')window.DeviceUI?.clearSearch();else if(state==='MENU')go('HUB');else back();}else if(state==='HUB'&&['BUTTON','A'].includes(e.target.tagName)&&window.DeviceUI?.navigate(e.code)){e.preventDefault();e.stopImmediatePropagation();}else if(e.code!=='Tab')e.stopImmediatePropagation();return;}
        if(e.target.closest?.('#infoPanel')){if(e.code==='Escape'){if(e.target.tagName==='SELECT'){e.stopImmediatePropagation();return;}e.preventDefault();back();}return;}
        if(e.target.closest?.('#canvasControls')&&['Space','Enter'].includes(e.code)){e.stopImmediatePropagation();return;}
        if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
        if(state==='MENU'&&e.code==='Escape'){e.stopImmediatePropagation();go('HUB');}
        else if(['QUIT_CONFIRM','CLOSED'].includes(state)&&e.code==='Escape'){e.stopImmediatePropagation();back();}
        else if(state==='TUTORIAL'){
            e.stopImmediatePropagation();if(e.code==='Escape')go('MENU');if(e.code==='Space')demoPaused=!demoPaused;
            if(e.code==='ArrowRight')demoTime=(Math.floor(demoTime/7000)+1)%4*7000;
            if(e.code==='ArrowLeft')demoTime=(Math.floor(demoTime/7000)+3)%4*7000;
        }else if(['LEGAL','SETTINGS','CREDITS','ACHIEVEMENTS','DELETE_CONFIRM','PROFILE','FRIENDS'].includes(state)){e.stopImmediatePropagation();if(e.code==='Escape')back();}
    },true);
    window.addEventListener('pointerdown',()=>HubAudio.unlock(),true);
    canvas.addEventListener('mousemove',()=>{if(state==='PLAYING')return;const label=renderedButtons.find(b=>b.rect.collidepoint(mousePos.x,mousePos.y))?.label||'';if(label&&label!==hoverLabel)sound('hover');hoverLabel=label;});
    canvas.addEventListener('mousedown',()=>{if(state!=='PLAYING'&&renderedButtons.some(b=>b.rect.collidepoint(mousePos.x,mousePos.y)))sound('click');});
    window.addEventListener('blur',()=>{resetInput();if(state==='PLAYING'){state='PAUSED';pause_start_tick=Date.now();}});
    document.addEventListener('visibilitychange',()=>{resetInput();if(document.hidden&&state==='PLAYING'){state='PAUSED';pause_start_tick=Date.now();}syncAudio();});
    window.addEventListener('pagehide',()=>{save_stats(stats);HubAudio.stop();});
    window.HubDiagnostics?.configure(()=>stats.technical_diagnostics===true);
    window.HubSocial?.configure({rememberDevice:()=>{if(!HubStorage.enabled)saveChoice();return HubStorage.enabled;},stats:()=>stats,achievements:()=>ACHIEVEMENTS,translate:tr,onlineView:()=>onlineView,onPlayDisplaced:()=>pauseLinkedGame(),onPlay:(game,room,options)=>openOnline(game,room,options)});
    window.HubCloudAchievements?.configure({definitions:ACHIEVEMENTS,stats:()=>stats,apply:p=>{for(const k of HubCloudAchievements.keys())delete stats[k];Object.assign(stats,p);saveOriginal(stats);knownAchievements=new Set(ACHIEVEMENTS.filter(a=>(Number(stats[a.req_key])||0)>=a.req_val).map(a=>a.id));if(state==='ACHIEVEMENTS')panelState='';}});
    window.HubActions={get stats(){return stats;},achievementList:()=>ACHIEVEMENTS,saveProgress:()=>save_stats(stats),go,info,openAccount,quit,back,resetInput,openSnake,openBreaker,openArcade,openBonus,openOnline,openCrystalRun,openExpansion,openSalvage,openRoyal,openSchrottflitzer,openGuide:showGameGuide,cycleLanguage,languageLabel,get views(){return {snake:snakeView,breaker:breakerView,arcade:arcadeView,bonus:bonusView,online:onlineView,crystalrun:crystalRunView,expansion:expansionView,salvage:salvageView,royal:royalView,schrottflitzer:schrottflitzerView};}};
    HubNavigation.configure({open:openLinkedGame,openOnline:mode=>openOnline(mode),hub:()=>go('HUB'),leave:disposeLinkedGames,active:runningRound,pause:pauseLinkedGame,confirm:confirmRouteChange});
    window.HubAdmin?.configure({language:()=>HubI18n.language,profile:()=>window.HubSocial?.identity(),onNoticeChanged:()=>window.HubOnlineNotice?.invalidate()});
    const adminLink=()=>{if(window.location.hash==='#admin'&&['HUB','CREDITS','SETTINGS','PROFILE','FRIENDS','LEGAL'].includes(state))window.HubAdmin?.open();};
    window.addEventListener('hashchange',adminLink);adminLink();
    // Public, reloadable privacy link for the optional Google consent screen.
    // Never interrupt an active round when a fragment changes.
    const legalRoute=()=>{
        const path=(window.location.pathname||'').replace(/\/$/,'')||'/';
        if(['/impressum','/legal'].includes(path)){window.HubLegalView='impressum';if(state==='HUB'||state==='LEGAL')info('LEGAL','HUB');return;}
        if(['/datenschutz','/privacy'].includes(path)||window.location.hash==='#privacy'){window.HubLegalView='privacy';if(state==='HUB'||state==='LEGAL')info('LEGAL','HUB');}
    };
    window.addEventListener('hashchange',legalRoute);legalRoute();
    // Test-only read-only access to presentation metrics and explicit UI actions.
    window.HubQA={get buttons(){return renderedButtons.map(b=>({label:b.label,x:b.rect.x,y:b.rect.y,w:b.rect.w,h:b.rect.h,font:b.font}));},get state(){return state;},get achievements(){return ACHIEVEMENTS.length;},get secretActive(){return eggTime>=0;},get miniSecret(){return miniElapsed>=0?miniKind:'';}};
})();



