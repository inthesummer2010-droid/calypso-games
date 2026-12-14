/* Colour-only counterparts for existing menus. Game artwork and layout stay native. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.HubAppearanceSurfaces=api;
})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  const rules=[];
  const rule=(theme,selectors,colour)=>rules.push(selectors.split(',').map(s=>`html[data-hub-appearance="${theme}"] ${s.trim()}`).join(',\n')+'{'+colour+'}');
  rules.push('html[data-hub-appearance="light"]{--hub-ui-page:#f3f5f7;--hub-ui-card:#ffffff;--hub-ui-soft:#eaf0f3;--hub-ui-control:#e3ebef;--hub-ui-text:#1c2933;--hub-ui-muted:#506474;--hub-ui-line:#aabac5;--hub-ui-link:#09646d;--hub-ui-primary:#17685f;--hub-ui-on-primary:#ffffff;--hub-ui-positive:#226247;--hub-ui-positive-bg:#e4f2e9;--hub-ui-warning:#795619;--hub-ui-warning-bg:#fff2d5;--hub-ui-danger:#9b3544;--hub-ui-danger-bg:#fbe9ec;--hub-ui-shadow:0 12px 35px #263a4c12}');
  rules.push('html[data-hub-appearance="dark"]{--hub-ui-page:#101820;--hub-ui-card:#192630;--hub-ui-soft:#23343d;--hub-ui-control:#2b404a;--hub-ui-text:#eef4f2;--hub-ui-muted:#b6c9c3;--hub-ui-line:#58736a;--hub-ui-link:#a7e3d0;--hub-ui-primary:#32784b;--hub-ui-on-primary:#fffbea;--hub-ui-positive:#b8e2bd;--hub-ui-positive-bg:#254638;--hub-ui-warning:#f3d391;--hub-ui-warning-bg:#4a3c25;--hub-ui-danger:#ffbcba;--hub-ui-danger-bg:#4a2c35;--hub-ui-shadow:0 18px 60px #0005}');
  const light=(selectors,colour)=>rule('light',selectors,colour);
  const dark=(selectors,colour)=>rule('dark',selectors,colour);
  const arcade='.arcade-view:not(.golf-view):not(.ny-rush-view)';

  // The dark Hub, Arcade and New York palettes are the original designs.
  light('.device-screen,.device-game-menu,#infoPanel',
    'background:var(--hub-ui-page);color:var(--hub-ui-text)');
  light('.snake-game-view,.breaker-game-view',
    'background:var(--hub-ui-page)!important;color:var(--hub-ui-text)!important');
  light(arcade,'background:var(--hub-ui-page);color:var(--hub-ui-text)');
  light('.device-head p,.device-meta,.hub-results,.arcade-bottom,.device-result',
    'color:var(--hub-ui-muted)');
  light('.device-screen h1,.device-screen h2,.device-screen h3,.device-game-menu h1,.arcade-sheet h1,.arcade-sheet h2,.arcade-sheet h3',
    'color:var(--hub-ui-text);text-shadow:none');
  light('.device-screen small,.arcade-sheet small,.hub-recent-label', 'color:var(--hub-ui-link)!important');
  light('.game-tile,.hub-library,.hub-empty,.arcade-sheet,.bonus-tower .arcade-sheet',
    'background:var(--hub-ui-card);color:var(--hub-ui-text);border-color:var(--hub-ui-line);box-shadow:var(--hub-ui-shadow)');
  light('.game-tile p,.hub-empty p,.arcade-sheet p,.arcade-help,.world-picker small,.bonus-result-stat small',
    'color:var(--hub-ui-muted)');
  light('.device-footer,.device-option,.arcade-stage', 'border-color:var(--hub-ui-line)');
  light('.device-screen button,.device-screen a.game-open,.device-screen a.hub-action,.device-screen a.game-online,.device-game-menu button,.device-play button',
    'background:var(--hub-ui-control);color:var(--hub-ui-text);border-color:var(--hub-ui-line)');
  light('.snake-game-toolbar button,.breaker-game-toolbar button',
    'background:var(--hub-ui-control)!important;color:var(--hub-ui-text)!important;border-color:var(--hub-ui-line)!important');
  light(arcade+' button','background:var(--hub-ui-control);color:var(--hub-ui-text);border-color:var(--hub-ui-line)');
  light('.device-screen button:hover,.device-screen a.game-open:hover,.device-screen a.hub-action:hover,.device-screen a.game-online:hover,.device-game-menu button:hover,'+arcade+' button:hover',
    'background:#d6e4e8;border-color:#568a88');
  light('.device-screen .primary,'+arcade+' .primary,.online-selection-hero button.primary,.online-room-actions .primary',
    'background:var(--hub-ui-primary);color:var(--hub-ui-on-primary);border-color:var(--hub-ui-primary)');
  light('.device-screen .primary:hover,'+arcade+' .primary:hover', 'background:#10564f;color:var(--hub-ui-on-primary)');
  light('.hub-search,.hub-game-guide input','background:var(--hub-ui-card);color:var(--hub-ui-text);border-color:var(--hub-ui-line)');
  light('.hub-search::placeholder','color:#617382');
  light('.hub-filters button[aria-pressed=true]', 'background:#d3e8e1;color:#164f47;border-color:#377b6f');
  light('.game-tile .hub-favorite','background:var(--hub-ui-soft);color:#586e7c;border-color:var(--hub-ui-line)');
  light('.game-tile .hub-favorite[aria-pressed=true],.game-recommend',
    'background:var(--hub-ui-warning-bg);color:var(--hub-ui-warning);border-color:#a7833e');
  light('.game-mode-badge','background:var(--hub-ui-soft);color:var(--hub-ui-muted);border-color:var(--hub-ui-line)');
  light('.game-mode-badge.online,.game-tile .game-online', 'background:#e0f0ed;color:#1d6358;border-color:#5d958a');
  light('.hub-recent','background:#e4f0ed;color:var(--hub-ui-text);border-color:#74a394');
  light('.hub-recent span','color:#4b685f');
  light('.hub-recent button','background:#cce6dc;color:#1a5447;border-color:#5d958a');
  light('.device-stick',
    'background:radial-gradient(circle,#abcbd7 0 30%,#e4eef3ed 31%)!important;color:#284c5a;border-color:#5f8291!important');
  light('.device-stick.active',
    'background:radial-gradient(circle,#79b6c4 0 30%,#d2e8efed 31%)!important');
  light('.device-stick-p2','border-color:#986a9c!important');
  light('.online-touch-pad',
    'background:radial-gradient(circle at 50% 50%,#8fcbd3 0 18%,#bbd6e4 19% 42%,#e5eff4ed 43% 100%)!important;border-color:#6c8da4!important');
  light('.online-touch-pad::after','color:#345d75');
  light('.world-picker,.bonus-result-hero,.bonus-result-stat,.tower-roster-tile',
    'background:var(--hub-ui-soft);color:var(--hub-ui-text);border-color:var(--hub-ui-line)');
  light('.world-picker strong,.bonus-result-hero h2,.bonus-result-stat strong,.tower-roster-title',
    'color:var(--hub-ui-text)');
  light('.tower-roster-tile small','color:var(--hub-ui-muted)');
  light('.tower-roster-tile .tower-roster-lock','color:var(--hub-ui-warning)');
  light('.tower-roster-tile.chosen','background:#e3efde;border-color:#72935a');
  light('.tower-roster-choice.selected,.tower-type-button.selected',
    'background:#dcebcf!important;color:#304c23!important;border-color:#6d8d4f!important;box-shadow:inset 0 0 0 1px #6d8d4f');
  light('.tower-mode-toggle','background:#d6eae1!important;color:#225948!important;border-color:#618c76!important;box-shadow:none');
  light('.tower-morph-button','background:#ece1f5!important;color:#633f7d!important;border-color:#936cae!important;box-shadow:none');
  light('.bonus-tower .arcade-toolbar .tower-sell-button',
    'background:#f5e3d9!important;color:#863f32!important;border-color:#af786a!important');

  // Settings, legal pages, profile and achievements share the same neutral surfaces.
  light('#infoPanel header','background:var(--hub-ui-page)');
  light('#infoPanel h1,#infoPanel a','color:var(--hub-ui-link)');
  light('#infoPanel h2,#infoPanel h3,#infoPanel .achievement h2,#infoPanel .profile-game-head h3',
    'color:var(--hub-ui-text)');
  light('#infoPanel section,#infoPanel .profile-card,#infoPanel .profile-achievement,#infoPanel .achievement-summary,#infoPanel section.achievement-card',
    'background:var(--hub-ui-card);color:var(--hub-ui-text);border-color:var(--hub-ui-line)');
  light('#infoPanel button,#infoPanel select,#infoPanel input:not([type=range]):not([type=checkbox])',
    'background:var(--hub-ui-control);color:var(--hub-ui-text);border-color:var(--hub-ui-line)');
  light('#infoPanel button:hover','background:#d6e4e8');
  light('#infoPanel .profile-card strong,#infoPanel .achievement-summary strong,#infoPanel .row output',
    'color:var(--hub-ui-warning)');
  light('#infoPanel .profile-card small,#infoPanel .profile-game-card p,#infoPanel .achievement-summary p,#infoPanel .achievement-filters label,#infoPanel .achievement-pager span,#infoPanel .achievement-card small,#infoPanel .achievement-progress span,#infoPanel .achievement-legend,#infoPanel .profile-empty',
    'color:var(--hub-ui-muted)');
  light('#infoPanel .notice','color:var(--hub-ui-warning);border-left-color:#a77c28');
  light('#infoPanel .egg-card,#infoPanel .collection-item',
    'background:var(--hub-ui-soft);color:var(--hub-ui-muted);border-color:var(--hub-ui-line)');
  light('#infoPanel .egg-card.found','background:var(--hub-ui-warning-bg);color:var(--hub-ui-warning);border-color:#b18a42');
  light('#infoPanel .collection-item.owned,#infoPanel .achievement-card.unlocked',
    'background:var(--hub-ui-positive-bg);color:var(--hub-ui-text);border-color:#6a997c');
  light('#infoPanel .achievement-status',
    'background:var(--hub-ui-soft);color:var(--hub-ui-muted)!important;border-color:var(--hub-ui-line)');
  light('#infoPanel .unlocked .achievement-status',
    'background:#cfe8d8;color:#24563b!important;border-color:#6a997c');
  light('#infoPanel progress','accent-color:#25776d');

  // Online catalogue, mode vote, room banner, sharing and opt-in public search.
  light('.arcade-overlay,.online-view .online-presentation,.hub-tutorial,.hub-route-confirm,.social-picker-overlay,.hub-admin-overlay',
    'background:#edf2f6ed;color:var(--hub-ui-text)');
  light('.online-original-arena .arcade-overlay','background:linear-gradient(90deg,#f3f5f7f5,#f3f5f7c9 42%,#f3f5f733 75%,transparent)');
  light('.online-presentation .online-sheet,.online-original-arena .arcade-sheet',
    'background:var(--hub-ui-card);color:var(--hub-ui-text);border-color:var(--hub-ui-line)');
  light('.online-selection-hero,.online-room-banner',
    'background:#e4efee;color:var(--hub-ui-text);border-color:#7caaa4');
  light('.online-selection-layout .online-join-panel,.online-share-panel,.online-player-card,.online-player-card.is-open',
    'background:var(--hub-ui-soft);color:var(--hub-ui-text);border-color:var(--hub-ui-line)');
  light('.online-sheet .online-game-card','background:var(--hub-ui-card);color:var(--hub-ui-text);border-color:var(--hub-ui-line)');
  light('.online-sheet .online-game-card:hover','background:#e9f1f2;border-color:#527f84');
  light('.online-sheet .online-game-card.selected',
    'background:#e1f0eb;border-color:#508f7d;box-shadow:0 0 0 1px #508f7d,0 8px 22px #263a4c12');
  light('.online-sheet label,.online-player-card strong,.online-room-banner strong', 'color:var(--hub-ui-text)');
  light('.online-sheet input,.online-sheet select',
    'background:var(--hub-ui-card);color:var(--hub-ui-text);border-color:var(--hub-ui-line)');
  light('.online-game-meta,.online-game-description,.online-room-caption,.online-player-state,.online-sheet .online-input-hint,.online-view .online-status',
    'color:var(--hub-ui-muted)');
  light('.online-featured-meta,.online-game-selection,.online-you-label,.online-player-state.is-ready,.online-sheet .online-room-code,.online-invite-link,.online-selection-link',
    'color:var(--hub-ui-link)');
  light('.online-game-voters','color:var(--hub-ui-warning)');
  light('.online-player-token','background:#d6e8f3;color:#254f6a;border-color:#8ba9bd');
  light('.online-player-card:nth-child(2n) .online-player-token','background:#f1dfee;color:#714d70');
  light('.online-sheet .online-ready-hint,.hub-online-notice',
    'background:var(--hub-ui-positive-bg);color:var(--hub-ui-positive);border-color:#6b9b81');
  light('.hub-online-notice p,.hub-online-notice button','color:var(--hub-ui-positive)');
  light('.hub-online-notice button,.online-sheet button.online-quick-join',
    'background:#d4e9df;color:#285f47;border-color:#75a48b');
  light('.online-room-actions .primary:disabled','background:#d1ded9;color:#516b61');
  light('.online-sheet .online-error',
    'background:var(--hub-ui-danger-bg);color:var(--hub-ui-danger);border-color:#bd858d');
  light('.online-view .online-status','background:#f4f7faeb;border-color:var(--hub-ui-line)');
  light('.online-tower-controls','background:#f4f7faeb!important;border-color:#7ba99a!important');
  light('.public-rooms,.public-room-controls,.public-room-list button.public-room-card,.public-room-status',
    'background:var(--hub-ui-soft);color:var(--hub-ui-text)!important;border-color:var(--hub-ui-line)');
  light('.public-room-controls','background:var(--hub-ui-card)');
  light('.public-room-options label,.public-room-game-name','color:var(--hub-ui-text)');
  light('.public-rooms>p,.public-room-code,.public-room-occupancy,.public-room-controls .arcade-help','color:var(--hub-ui-muted)');
  light('.public-room-options select','background:var(--hub-ui-card);color:var(--hub-ui-text);border-color:var(--hub-ui-line)');
  light('.public-room-list button.public-room-card:hover','background:#deebe8');
  light('.public-room-free','color:var(--hub-ui-positive)');
  light('.public-room-join','background:#cfe8dd;color:#245e45');
  light('.public-room-seat','border-color:#728d84');
  light('.public-room-seat.occupied','background:#397b61;border-color:#397b61');

  // Help stays readable without recolouring its animated gameplay illustration.
  light('.hub-tutorial-card,.hub-route-confirm section,.hub-social-picker,.hub-admin-dialog',
    'background:var(--hub-ui-card);color:var(--hub-ui-text);border-color:var(--hub-ui-line);box-shadow:var(--hub-ui-shadow)');
  light('.hub-tutorial h2,.hub-tutorial h3,.hub-route-confirm h2', 'color:var(--hub-ui-text)');
  light('.hub-tutorial-label,.hub-tutorial-controls strong','color:var(--hub-ui-link)');
  light('.hub-tutorial-note,.hub-tutorial-progress','color:var(--hub-ui-muted)');
  light('.hub-tutorial-controls','background:var(--hub-ui-soft);color:var(--hub-ui-text);border-color:var(--hub-ui-line)');
  light('.hub-tutorial button,.hub-route-confirm button,.hub-game-guide button',
    'background:var(--hub-ui-control);color:var(--hub-ui-text);border-color:var(--hub-ui-line)');
  light('.hub-tutorial button:hover','background:#d6e4e8');
  light('.hub-tutorial .hub-tutorial-play',
    'background:var(--tutorial-accent);color:#152b33;border-color:#628d7f');
  light('.hub-tutorial-steps [aria-current=step]',
    'background:#d3e9e2;color:#20554a;border-color:#628d7f');
  light('.hub-tutorial-nav','background:var(--hub-ui-card);box-shadow:0 -8px 12px #ffffff');
  light('.hub-route-confirm button:last-child','background:var(--hub-ui-danger-bg);color:var(--hub-ui-danger);border-color:#bd858d');
  light('.hub-game-toolbar button','background:var(--hub-ui-control)!important;color:var(--hub-ui-text)!important;border-color:var(--hub-ui-line)!important');

  // Optional friends/account and administrator dialogs use the same mode.
  light('.hub-social,.hub-social-picker','color:var(--hub-ui-text)');
  light('#infoPanel .hub-social .social-card,.hub-social .social-card,.social-person,.social-count,.social-stat,.social-badge,.hub-admin-card,.hub-admin-count',
    'background:var(--hub-ui-soft);color:var(--hub-ui-text);border-color:var(--hub-ui-line)');
  light('.hub-social .social-hero','background:#dfeee6;border-color:#82a591');
  light('.hub-social p,.hub-social small,.social-empty,.social-form label,.hub-admin-hint,.hub-admin-session,.hub-admin-count span,.hub-admin-character-count',
    'color:var(--hub-ui-muted)');
  light('.social-empty strong,.social-count strong,.social-stat strong,.hub-admin-count strong','color:var(--hub-ui-text)');
  light('.hub-social button,.hub-social input,.hub-social select,.hub-admin-dialog button,.hub-admin-form input,.hub-admin-form textarea,.hub-admin-form select',
    'background:var(--hub-ui-control);color:var(--hub-ui-text);border-color:var(--hub-ui-line)');
  light('.hub-social .primary,.hub-admin-dialog button.primary',
    'background:var(--hub-ui-primary);color:var(--hub-ui-on-primary);border-color:var(--hub-ui-primary)');
  light('#infoPanel .hub-social .social-tabs button[aria-pressed=true],.social-tabs button[aria-pressed=true],.social-auth-switch button[aria-pressed=true],.social-avatar-grid button[aria-pressed=true]',
    'background:#d3e8da;color:#28563b;border-color:#689275');
  light('.hub-social .danger,.hub-admin-dialog button.danger',
    'background:var(--hub-ui-danger-bg);color:var(--hub-ui-danger);border-color:#bd858d');
  light('.social-notice,.hub-admin-notice',
    'background:var(--hub-ui-positive-bg);color:var(--hub-ui-positive)!important;border-color:#78a68b');
  light('.social-notice.error,.hub-admin-notice.error',
    'background:var(--hub-ui-danger-bg);color:var(--hub-ui-danger)!important;border-color:#bd858d');
  light('.social-confirm','background:var(--hub-ui-warning-bg)!important;color:var(--hub-ui-warning);border-color:#bba46d!important');
  light('.social-online,.hub-admin-code','color:var(--hub-ui-link)');
  light('.hub-social-picker>header','background:var(--hub-ui-card)');
  light('.social-swatch,.hub-admin-header,.hub-admin-entry,.hub-admin-room','border-color:var(--hub-ui-line)');
  light('.hub-admin-state','color:var(--hub-ui-warning)');
  light('.hub-admin-badge','background:#cfe8da;color:#285e43');
  light('.hub-admin-badge.expired','background:var(--hub-ui-warning-bg);color:var(--hub-ui-warning)');

  // New York is originally dark. A light counterpart keeps its warm yellow accents.
  light('.ny-rush-view','color:#293e3c');
  light('.ny-overlay','background:linear-gradient(90deg,#eaf0e5e8,#eaf0e5a3 55%,transparent 90%)');
  light('.ny-panel','background:#fffdf2f5;color:#293e3c;border-color:#8c9e89;box-shadow:0 18px 70px #17352b24');
  light('.ny-panel h1','color:#253f39');
  light('.ny-panel h1 span,.ny-panel .ny-eyebrow,.ny-feature b,.ny-guide h2,.ny-route-map','color:#886515');
  light('.ny-panel p,.ny-panel .ny-journey-description,.ny-best,.ny-hud small,.ny-junction small,.ny-itinerary small,.ny-result-grid small',
    'color:#526b61');
  light('.ny-rush-view button,.ny-hud,.ny-location,.ny-junction,.ny-junction[data-open=false],.ny-practice',
    'background:#f5f7eaf2;color:#314b43;border-color:#889d85;box-shadow:0 5px 18px #203d2b18');
  light('.ny-rush-view button:hover','background:#e8eedd;border-color:#8c782e');
  light('.ny-hud strong,.ny-best strong,.ny-junction strong,.ny-itinerary b,.ny-result-grid strong','color:#294d3d');
  light('.ny-hud .ny-hearts','color:#a44439');
  light('.ny-feature,.ny-itinerary div,.ny-guide,.ny-result-grid div,.ny-reward',
    'background:#e5ecdc;color:#314b43;border-color:#9aa88e');
  light('.ny-rush-view .ny-routes button','background:#e0e9d9;color:#314b43;border-color:#8b9e83');
  light('.ny-rush-view .ny-primary,.ny-rush-view .ny-routes button[aria-pressed=true]',
    'background:#ffd06b;color:#20313a;border-color:#987b32');
  light('.ny-rush-view .ny-primary:hover','background:#ffe19c;color:#20313a');
  light('.ny-touch button[data-action=jump],.ny-touch button[data-action=slide]','color:#314b43');
  light('.ny-toast','background:#f9e4d7;color:#873f32;border-color:#b47c67');

  // Minigolf is originally light. The dark counterpart preserves green and cream.
  dark('.arcade-view.golf-view','background:#162a23;color:#e5efdf');
  dark('.golf-header,.golf-hud,.golf-controls','background:#172d24f5;border-color:#4d6955;color:#e5efdf');
  dark('.golf-brand,.golf-brand small,.golf-hud strong','color:#d6e9c7');
  dark('.golf-hud small,.golf-input-hint,.golf-panel p,.golf-best,.golf-course-tile small,.golf-scorecard th','color:#b7c9af');
  dark('.golf-overlay','background:linear-gradient(90deg,#13291ee8,#13291e99 50%,transparent 90%)');
  dark('.golf-panel','background:#1b3126f5;color:#edf2e3;border-color:#64805a;box-shadow:0 18px 60px #0005');
  dark('.golf-panel h1,.golf-best strong,.golf-result-score strong,.golf-scorecard td:last-child,.golf-win-title',
    'color:#d4e9bc!important');
  dark('.golf-eyebrow,.golf-course-tile b,.golf-guide-gesture','color:#c4d9a6');
  dark('.golf-view button','background:#2d4434;color:#edf2e3;border-color:#6b815f;box-shadow:0 3px 0 #0002');
  dark('.golf-view button:hover','background:#3a5440');
  dark('.golf-header button','background:transparent;color:#e2ecd9');
  dark('.golf-view .golf-player-choice button[aria-pressed=true],.golf-view .golf-course-choice button[aria-pressed=true]',
    'background:#3b5631;color:#eef5df;border-color:#b1cc8d');
  dark('.golf-course-tile,.golf-course-tile:nth-child(2),.golf-course-tile:nth-child(3),.golf-guide,.golf-result-score',
    'background:#263f2c;color:#e0ecd4;border-color:#668354');
  dark('.golf-course-icon','background:#49613a');
  dark('.golf-course-icon:before','background:#bad0a5');
  dark('.golf-view .golf-status','background:#172d24f2;color:#e0eed6');
  dark('.golf-toast','background:#4b3e23f2;color:#ffe5ab;border-color:#a68c53');
  dark('.golf-scorecard,.golf-score-scroll .golf-scorecard th:first-child,.golf-score-scroll .golf-scorecard td:first-child',
    'background:#20392a;color:#e0ecd4');
  dark('.golf-scorecard td:first-child','color:#e0ecd4');
  dark('.golf-scorecard th,.golf-scorecard td','border-bottom-color:#506c46');
  dark('.golf-scorecard tr.golf-winning','background:#37512c');
  dark('.golf-view .golf-online','background:#294b35;color:#e4f0d7;border-color:#769667');
  dark('.golf-panel .golf-start,.golf-panel .golf-primary,.golf-view .golf-putt',
    'background:#32784b!important;color:#fffbea!important;border-color:#94b881!important');
  dark('.golf-view .golf-panel .golf-start:hover,.golf-view .golf-panel .golf-primary:hover','background:#3b8b56;color:#fffbea');

  // Theme-aware focus and high-contrast borders do not alter hit targets or layout.
  light('.device-screen :focus-visible,.device-game-menu :focus-visible,.arcade-view :focus-visible,.snake-game-toolbar :focus-visible,.breaker-game-toolbar :focus-visible,#infoPanel :focus-visible,.hub-tutorial :focus-visible,.hub-route-confirm :focus-visible,.hub-game-guide :focus-visible,.hub-admin-dialog :focus-visible,.hub-social-picker :focus-visible',
    'outline-color:#196f86');
  rules.push('html[data-hub-appearance="light"].hub-high-contrast #infoPanel section,html[data-hub-appearance="light"].hub-high-contrast #deviceScreen .game-tile,html[data-hub-appearance="light"].hub-high-contrast #deviceScreen .hub-library,html[data-hub-appearance="light"].hub-high-contrast .hub-tutorial-card,html[data-hub-appearance="light"].hub-high-contrast .hub-tutorial-controls{border-color:#263e49!important}');
  return Object.freeze({CSS:rules.join('\n')});
});
