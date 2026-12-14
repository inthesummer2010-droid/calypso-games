/* Explicit, progress-independent artwork specifications for all 96 achievements.
 * Motifs describe the goal; tiers distinguish successive goals in the same family.
 * No achievement requirements, saved progress, or unlock conditions are changed. */
(function(root){
  'use strict';
  // id, game, motif, tier, semantic detail, goal value, optional visible symbol
  const records = [
    ['royal_first','royal','cards',1,'first-round',1],
    ['royal_win','royal','cards',2,'win',1],
    ['royal_memory','royal','cards',3,'pairs',1],
    ['play_1','hub','controller',1,'first-round',1,'1'],
    ['play_10','hub','controller',2,'regular-player',10,'10'],
    ['play_50','hub','controller',3,'seasoned-player',50,'50'],
    ['play_100','hub','controller',4,'hub-veteran',100,'100'],
    ['play_coop','arena','team',1,'duo',5],
    ['coop_20','arena','team',2,'united-team',20],
    ['survive_60','arena','stopwatch',1,'survival',60,'60'],
    ['survive_120','arena','stopwatch',2,'survival',120,'120'],
    ['survive_180','arena','stopwatch',3,'survival',180,'180'],
    ['survive_300','arena','stopwatch',4,'survival',300,'300'],
    ['catch_10','arena','target',1,'catch-player',10],
    ['catch_50','arena','target',2,'catch-player',50],
    ['pu_10','arena','power',1,'powerup-collection',10],
    ['pu_50','arena','power',2,'powerup-collection',50],
    ['pu_100','arena','power',3,'powerup-collection',100],
    ['wep_10','arena','weapon',1,'single-weapon',10],
    ['wep_50','arena','weapon',2,'crossed-weapons',50],
    ['wep_100','arena','weapon',3,'full-arsenal',100],
    ['boss_1','arena','boss',1,'guardian',1],
    ['boss_5','arena','boss',2,'guardian',5],
    ['boss_10','arena','boss',3,'guardian',10],
    ['revive_5','arena','revive',1,'heart-return',5],
    ['speed_10','arena','speed',1,'speed-powerup',10],
    ['shield_10','arena','shield',1,'shield-powerup',10],
    ['ghost_10','arena','ghost',1,'ghost-powerup',10],
    ['freeze_10','arena','frost',1,'freeze-powerup',10],
    ['shrink_10','arena','shrink',1,'shrink-powerup',10],
    ['bot_win_1','arena','robot',1,'computer-win',1],
    ['bot_win_10','arena','robot',2,'computer-win',10],
    ['maps_8','arena','map',1,'eight-maps',8,'8'],
    ['modes_5','arena','modes',1,'five-modes',5,'5'],
    ['arena_event','arena','power',2,'special-event',1],

    ['snake_1','snake','snake',1,'first-snake-round',1],
    ['snake_10','snake','snake',2,'snake-friend',10],
    ['snake_25','snake','apple',1,'apple-basket',25],
    ['snake_100','snake','apple',2,'orchard',100],
    ['snake_score_25','snake','snake-length',1,'long-snake',25],
    ['snake_score_100','snake','snake-length',2,'master-snake',100],
    ['snake_combo','snake','combo',1,'apple-chain',5,'5'],
    ['snake_variant','snake','variants',1,'snake-variants',3,'3'],

    ['breaker_1','breaker','paddle',1,'first-breaker-round',1],
    ['breaker_bricks','breaker','bricks',1,'broken-blocks',100],
    ['breaker_score','breaker','score',1,'breaker-record',5000,'5K'],
    ['breaker_win','breaker','levels',1,'five-cleared-levels',1,'5'],

    ['rally_first','rally','paddle',1,'rally-court',1],
    ['rally_win','rally','paddle',2,'rally-victory',1],
    ['rally_hits','rally','paddle',3,'rally-hits',100],
    ['rally_long','rally','combo',2,'rally-streak',15,'15'],

    ['orbit_first','orbit','rocket',1,'first-launch',1],
    ['orbit_stars','orbit','star',1,'orbit-star-collection',100],
    ['orbit_time','orbit','stopwatch',1,'orbit-survival',60,'60'],
    ['orbit_score','orbit','score',2,'orbit-record',5000,'5K'],

    ['prism_first','prism','tile',1,'first-prism-round',1,'2'],
    ['prism_merge','prism','merge',1,'tile-pair',100],
    ['prism_512','prism','tile',2,'prism-milestone',512,'512'],
    ['prism_2048','prism','tile',3,'prism-milestone',2048,'2048'],
    ['prism_time','prism','stopwatch',2,'prism-time-attack',512],

    ['cloud_first','cloud','cloud',1,'first-cloud-round',1],
    ['cloud_height','cloud','jump',1,'cloud-ascent',250,'250'],
    ['cloud_stars','cloud','star',2,'cloud-star-collection',100],
    ['cloud_bounce','cloud','platform',1,'island-landings',100],

    ['tower_first','tower','tower',1,'castle-watch',1],
    ['tower_siege','tower','tower',2,'siege-challenge',1],
    ['tower_waves','tower','wave',1,'wave-defense',8,'8'],
    ['tower_kills','tower','cannon',1,'monster-defeat',100],
    ['tower_build','tower','tower',3,'tower-construction',10],
    ['tower_upgrade','tower','upgrade',1,'tower-upgrade',20],
    ['tower_boss','tower','boss',2,'monster-boss',3],
    ['tower_perfect','tower','castle-shield',1,'perfect-defense',1],
    ['tower_gold','tower','coin',1,'gold-reserve',1000],
    ['tower_morph','tower','morph',1,'three-tower-morph',1],
    ['tower_recycler','tower','recycle',1,'tower-sale',10],
    ['tower_roster','tower','roster',1,'five-tower-types',5],
    ['tower_storm','tower','storm',1,'frost-and-storm',100],
    ['tower_endless','tower','endless',1,'endless-watch',20,'20'],

    ['crystal_mission','crystalrun','mission',1,'crystal-orders',3,'3'],
    ['crystalrun_first','crystalrun','compass',1,'first-crystal-run',1],
    ['crystalrun_gems','crystalrun','gem',1,'crystal-collection',50],
    ['crystalrun_gems_100','crystalrun','gem',2,'crystal-collection',100],
    ['crystalrun_distance','crystalrun','distance',1,'crystal-run-distance',2000,'2K'],
    ['crystalrun_flawless','crystalrun','shield',2,'crystal-clean-run',1],
    ['crystalrun_two_worlds','crystalrun','worlds',1,'crystal-worlds',2,'2'],
    ['crystalrun_all_worlds','crystalrun','worlds',2,'crystal-worlds',3,'3'],

    ['ny_first','newyork','nyc',1,'big-apple',1],
    ['ny_5k','newyork','distance',2,'city-route',5000,'5K'],
    ['ny_stars','newyork','star',3,'broadway-lights',100],
    ['ny_corners','newyork','turn',1,'street-corners',20],
    ['ny_metro','newyork','subway',1,'subway-stations',5],

    ['golf_first','minigolf','golf',1,'first-cup',1],
    ['golf_party','minigolf','golf-party',1,'four-person-flight',1,'4'],

    ['salvage_first','salvage','rocket',1,'first-salvage-expedition',1],
    ['salvage_cargo','salvage','coin',2,'cargo-deliveries',25,'25'],
    ['salvage_kills','salvage','target',2,'asteroid-field',100,'100'],

    ['weekly_first','hub','calendar',1,'weekly-challenge',1],
    ['quest_first','hub','quest',1,'arcade-journey',1],
    ['eggs_three','hub','easter',1,'hidden-eggs',3,'3']
  ];
  const byId = Object.freeze(Object.fromEntries(records.map(([id,game,motif,tier,detail,value,symbol])=>[
    id,Object.freeze({id,game,motif,tier,detail,value,...(symbol===undefined?{}:{symbol})})
  ])));
  const groups = Object.freeze(['hub','arena','snake','breaker','rally','orbit','prism','cloud','tower','crystalrun','newyork','minigolf','salvage','royal']);
  const motifs = Object.freeze([...new Set(records.map(r=>r[2]))]);
  function inferGame(key){
    if(/^(?:hub_rounds|games_played|weekly_|quest_|easter_)/.test(key))return 'hub';
    return groups.find(g=>g!=='hub'&&g!=='arena'&&key.startsWith(g+'_'))||'arena';
  }
  function fallbackMotif(game,key){
    if(/(?:weekly|quest|easter)/.test(key))return /weekly/.test(key)?'calendar':/quest/.test(key)?'quest':'easter';
    if(game==='hub')return 'controller';
    if(/boss/.test(key))return 'boss';
    if(/surviv|time/.test(key))return 'stopwatch';
    if(/coop/.test(key))return 'team';
    if(/reviv/.test(key))return 'revive';
    if(/weapon/.test(key))return 'weapon';
    if(/power/.test(key))return 'power';
    if(/catch/.test(key))return 'target';
    return {arena:'controller',snake:'snake',breaker:'bricks',rally:'paddle',orbit:'rocket',prism:'tile',cloud:'cloud',tower:'tower',crystalrun:'gem',newyork:'nyc',royal:'cards',minigolf:'golf',salvage:'rocket'}[game];
  }
  function resolve(achievement){
    const a=typeof achievement==='string'?{id:achievement}:achievement||{};
    if(Object.prototype.hasOwnProperty.call(byId,a.id))return byId[a.id];
    // Deliberate fallback for album summaries and third-party/test fixtures only.
    // Actual shipped achievements are exhaustively listed above.
    const key=String(a.req_key||''),game=inferGame(key),value=Number(a.req_val);
    return {id:String(a.id||''),game,motif:fallbackMotif(game,key),tier:1,detail:'summary',value:Number.isFinite(value)&&value>0?value:1};
  }
  const api=Object.freeze({byId,resolve,groups,motifs,count:records.length});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.HubAchievementIcons=api;
})(typeof window==='object'?window:globalThis);
