(function () {
  'use strict';
  const STYLE_ID='neon-salvage-view-style';
  const CSS=".neon-salvage-view{color-scheme:dark;--bg:#050a12;--paper:#101a26;--ink:#edf5f8;--muted:#a0b5c2;--line:#344857;--mint:#8ce9d6;--violet:#c6b7f3;--gold:#efca88;font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,\"Segoe UI\",sans-serif}\n.neon-salvage-view *{box-sizing:border-box}.neon-salvage-view{margin:0;background:var(--bg);color:var(--ink);height:100dvh;min-height:360px;overflow:hidden}.neon-salvage-view button,.neon-salvage-view a,.neon-salvage-view summary{-webkit-tap-highlight-color:transparent}.neon-salvage-view button{font:600 14px/1.3 system-ui,sans-serif;font-family:inherit;color:var(--ink);background:#142331;border:1px solid #3e5666;min-height:42px;border-radius:8px;padding:10px 15px;cursor:pointer}.neon-salvage-view button:hover{background:#203847;border-color:#7698a9}.neon-salvage-view button:focus-visible,.neon-salvage-view a:focus-visible,.neon-salvage-view summary:focus-visible,.neon-salvage-view canvas:focus-visible{outline:2px solid var(--mint);outline-offset:4px}.neon-salvage-view button[hidden],.neon-salvage-view [hidden]{display:none!important}.neon-salvage-view button.primary{background:var(--mint);color:#092321;border-color:var(--mint);font-weight:800;box-shadow:0 0 25px #74e2d619}.neon-salvage-view button.primary:hover{background:#b5f6e8;box-shadow:0 0 32px #74e2d633}.neon-salvage-view button:active{transform:translateY(1px)}\n.neon-salvage-view .topbar{height:66px;padding:0 28px;display:flex;gap:24px;align-items:center;border-bottom:1px solid #35455560;background:#080e17;position:relative;z-index:3}.neon-salvage-view .wordmark{font-size:14px;letter-spacing:.16em;font-weight:850;color:var(--ink);text-decoration:none;font-style:italic}.neon-salvage-view .wordmark span{color:var(--mint)}.neon-salvage-view .prototype{font:10px/1.3 ui-monospace,monospace;letter-spacing:.16em;color:#78919f}.neon-salvage-view .topbar nav{margin-left:auto;display:flex;gap:9px}.neon-salvage-view .topbar button{font-size:12px;min-height:34px;padding:7px 11px;border-radius:6px;background:transparent}\n.neon-salvage-view [data-ns=\"field\"]{position:relative;height:calc(100dvh - 111px);overflow:hidden;isolation:isolate}.neon-salvage-view [data-ns=\"space\"]{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;outline-offset:-3px}.neon-salvage-view [data-ns=\"hud\"]{position:absolute;inset:22px 30px auto;display:flex;gap:34px;justify-content:flex-end;pointer-events:none;font-variant-numeric:tabular-nums;z-index:2}.neon-salvage-view [data-ns=\"hud\"] div{min-width:65px;text-align:right}.neon-salvage-view [data-ns=\"hud\"] div:first-child{margin-right:auto;text-align:left}.neon-salvage-view [data-ns=\"hud\"] span{display:block;font:9px/1.5 ui-monospace,monospace;letter-spacing:.2em;color:#8ea8b6}.neon-salvage-view [data-ns=\"hud\"] strong{font:500 26px/1.4 ui-monospace,monospace;color:#e5f9ff;text-shadow:0 0 17px #8ee6ef33}.neon-salvage-view [data-ns=\"hud\"] .cargo-stat strong{color:var(--gold)}.neon-salvage-view [data-ns=\"hud\"] [data-ns=\"time\"].low{color:#ffb4be}\n.neon-salvage-view .menu-layer{position:absolute;inset:0;display:flex;align-items:center;padding:26px 6%;background:linear-gradient(90deg,#050b15f5 0%,#050b15d9 28%,#050b1566 49%,transparent 72%)}.neon-salvage-view .menu-card{width:min(390px,100%);max-height:100%;overflow:auto;padding:16px 10px 16px 0;scrollbar-width:thin;scrollbar-color:#3f5e6a transparent}.neon-salvage-view .eyebrow{font:10px/1.5 ui-monospace,monospace;letter-spacing:.18em;color:var(--mint);margin:0 0 16px}.neon-salvage-view h1{font:850 clamp(45px,5.8vw,88px)/.94 ui-sans-serif,system-ui,sans-serif;letter-spacing:-.045em;font-style:italic;margin:0 0 24px;text-shadow:0 0 30px #2dd8d419}.neon-salvage-view h1 span{color:var(--mint)}.neon-salvage-view .goal{font-size:clamp(21px,2vw,28px);font-weight:650;line-height:1.22;letter-spacing:-.025em;margin:0 0 16px}.neon-salvage-view .description{font-size:14px;color:var(--muted);line-height:1.7;margin:0 0 19px;max-width:350px}.neon-salvage-view .round-note{display:flex;gap:17px;margin:0 0 25px;color:#c6d7df;font:11px/1.4 ui-monospace,monospace;flex-wrap:wrap}.neon-salvage-view .round-note span+span{border-left:1px solid #52616d;padding-left:17px}.neon-salvage-view [data-ns=\"start\"]{width:min(350px,100%);min-height:50px;font-size:15px;display:flex;align-items:center;justify-content:space-between}.neon-salvage-view [data-ns=\"start\"] span{font-size:21px}.neon-salvage-view .help{width:min(350px,100%);margin-top:17px;border-bottom:1px solid #354d5d88;padding-bottom:15px}.neon-salvage-view .help summary{font-size:13px;color:#d4e7ec;cursor:pointer;min-height:30px;padding:5px 0}.neon-salvage-view .help dl{font-size:12px;color:var(--muted);margin:12px 0 0}.neon-salvage-view .help dl div{display:flex;justify-content:space-between;gap:12px;padding:7px 0}.neon-salvage-view .help dt{color:#d4e6ed}.neon-salvage-view .help dd{margin:0;text-align:right}.neon-salvage-view .prototype-note{font-size:11px;color:#6f8999;line-height:1.6;margin:14px 0 0}.neon-salvage-view .scene-caption{position:absolute;bottom:42px;right:38px;display:flex;align-items:center;gap:14px;font:10px/1.5 ui-monospace,monospace;letter-spacing:.2em;color:#8aa8b9}.neon-salvage-view .caption-rule{width:48px;height:1px;background:#577c8c}\n.neon-salvage-view .dialog-backdrop{position:absolute;inset:0;display:grid;place-items:center;padding:20px;background:#050b17b8;z-index:4}.neon-salvage-view .dialog{width:min(390px,100%);border:1px solid #476477;background:#0c1824f5;padding:30px;border-radius:14px;box-shadow:0 22px 80px #0006}.neon-salvage-view .dialog h2{font-size:35px;line-height:1.1;letter-spacing:-.04em;margin:0 0 18px}.neon-salvage-view .dialog p:not(.eyebrow){color:var(--muted);font-size:14px;line-height:1.7;margin:0 0 22px}.neon-salvage-view .dialog button{width:100%;margin:5px 0}.neon-salvage-view .dialog button:last-child{background:transparent}.neon-salvage-view .keys{height:45px;display:flex;gap:23px;justify-content:center;align-items:center;font-size:11px;color:#879eac;background:#080e17;border-top:1px solid #293d4b70}.neon-salvage-view kbd{font:inherit;font-size:10px;display:inline-block;min-width:17px;text-align:center;border:1px solid #455765;padding:2px 4px;border-radius:3px;color:#d0dce4;margin:0 2px}.neon-salvage-view [data-ns=\"hint\"]{position:absolute;left:16px;right:16px;bottom:19px;text-align:center;font-size:12px;color:#c6dfe3;pointer-events:none;text-shadow:0 2px 8px #000;z-index:2}.neon-salvage-view [data-ns=\"toast\"]{position:absolute;top:86px;left:20px;right:20px;text-align:center;color:var(--gold);font:600 15px/1.5 ui-monospace,monospace;pointer-events:none;z-index:2}.neon-salvage-view .ns-touch{position:relative;height:102px;padding:12px max(12px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom));gap:7px;align-items:stretch;justify-content:center;background:#080e17;border-top:1px solid #314554}.neon-salvage-view .ns-touch button{touch-action:none;user-select:none;-webkit-user-select:none;flex:1;max-width:100px;padding:8px 5px;font-size:12px}.neon-salvage-view .ns-touch button small{font-size:10px;font-weight:400;color:#a9c8d0}.neon-salvage-view .ns-touch .magnet{border-color:#64a89e;color:var(--mint)}.neon-salvage-view .ns-touch button.held{color:#082823;background:var(--mint);border-color:var(--mint)}.neon-salvage-view .ns-touch button.held small{color:#145d55}\n@media(max-width:760px){.neon-salvage-view .topbar{height:58px;padding:0 16px;gap:12px}.neon-salvage-view .prototype{display:none}.neon-salvage-view .wordmark{font-size:12px}.neon-salvage-view .topbar button{min-height:35px;padding:7px 9px}.neon-salvage-view [data-ns=\"field\"]{height:calc(100dvh - 160px)}.neon-salvage-view[data-phase=menu] [data-ns=\"field\"],.neon-salvage-view[data-phase=over] [data-ns=\"field\"]{height:calc(100dvh - 58px)}.neon-salvage-view .keys{display:none}.neon-salvage-view .ns-touch:not([hidden]){display:flex}.neon-salvage-view .menu-layer{padding:22px 23px;background:linear-gradient(90deg,#050b15f0 0%,#050b15d8 45%,#050b1577 100%);align-items:center}.neon-salvage-view .menu-card{max-width:370px;padding:8px 7px 8px 0}.neon-salvage-view h1{font-size:clamp(44px,12vw,70px);margin-bottom:22px}.neon-salvage-view .eyebrow{font-size:9px;letter-spacing:.12em}.neon-salvage-view .goal{font-size:24px}.neon-salvage-view .description{font-size:13px;line-height:1.65}.neon-salvage-view .round-note{font-size:10px;gap:12px;margin-bottom:21px}.neon-salvage-view .round-note span+span{padding-left:12px}.neon-salvage-view .scene-caption{display:none}.neon-salvage-view [data-ns=\"hud\"]{inset:15px 16px auto;gap:12px}.neon-salvage-view [data-ns=\"hud\"] div{min-width:43px}.neon-salvage-view [data-ns=\"hud\"] span{font-size:8px;letter-spacing:.1em}.neon-salvage-view [data-ns=\"hud\"] strong{font-size:21px}.neon-salvage-view [data-ns=\"hint\"]{bottom:10px;font-size:11px}.neon-salvage-view .dialog{padding:25px}}\n@media(max-height:590px){.neon-salvage-view .menu-layer{padding-top:15px;padding-bottom:15px;align-items:flex-start}.neon-salvage-view .eyebrow{margin-bottom:10px}.neon-salvage-view h1{font-size:42px;margin-bottom:14px}.neon-salvage-view .goal{font-size:20px;margin-bottom:11px}.neon-salvage-view .description{margin-bottom:13px}.neon-salvage-view .round-note{margin-bottom:15px}.neon-salvage-view .help{margin-top:11px}.neon-salvage-view .prototype-note{margin-top:9px}.neon-salvage-view .dialog{padding:20px}.neon-salvage-view .dialog h2{font-size:28px}.neon-salvage-view .dialog p:not(.eyebrow){margin-bottom:12px}}\n@media(prefers-reduced-motion:reduce){.neon-salvage-view *{scroll-behavior:auto!important}.neon-salvage-view button{transition:none}}\n\n@media(min-width:761px) and (min-height:591px) and (max-height:800px){.neon-salvage-view .menu-card{padding-top:8px;padding-bottom:8px}.neon-salvage-view h1{font-size:64px;margin-bottom:18px}.neon-salvage-view .goal{font-size:24px;margin-bottom:12px}.neon-salvage-view .description{line-height:1.6;margin-bottom:15px}.neon-salvage-view .round-note{margin-bottom:19px}.neon-salvage-view .help{margin-top:13px;padding-bottom:12px}.neon-salvage-view .prototype-note{margin-top:11px}}\n\n.neon-salvage-view [data-ns=\"hud\"] [data-ns=\"combat\"]{display:block;font:8px/1.6 ui-monospace,monospace;letter-spacing:.1em;color:#c6b7f3}.neon-salvage-view .ns-touch .fire{color:#e4d6ff;border-color:#9b85c3;background:#211b32}.neon-salvage-view .ns-touch .fire.held{color:#211333;background:#dfc5ff}.neon-salvage-view .ns-touch .fire.held small{color:#513575}.neon-salvage-view .ns-touch button{min-width:0;font-size:11px;padding-left:3px;padding-right:3px}.neon-salvage-view [data-ns=\"space\"]{cursor:crosshair}\n@media(max-width:380px){.neon-salvage-view .ns-touch{gap:5px;padding-left:10px;padding-right:10px}.neon-salvage-view [data-ns=\"hud\"]{gap:8px;left:13px;right:13px}.neon-salvage-view [data-ns=\"hud\"] strong{font-size:19px}.neon-salvage-view .keys{gap:12px}}\n\n.neon-salvage-view [data-ns=\"weapon\"]{position:absolute;bottom:47px;left:50%;transform:translateX(-50%);padding:8px 14px 9px;border:1px solid #ba90d77a;border-radius:5px;background:#1c1428e8;color:#efd6ff;font:10px/1.4 ui-monospace,monospace;letter-spacing:.08em;text-align:center;white-space:nowrap;overflow:hidden;pointer-events:none;z-index:2}.neon-salvage-view [data-ns=\"weapon-time\"]{position:absolute;left:0;right:0;bottom:0;height:2px;background:#dbacff;transform-origin:left center}\n@media(max-width:760px){.neon-salvage-view [data-ns=\"weapon\"]{bottom:53px;font-size:9px}.neon-salvage-view [data-ns=\"toast\"]{font-size:12px}}\n@media(max-width:760px) and (max-height:760px){.neon-salvage-view .menu-layer{padding-top:16px;padding-bottom:16px}.neon-salvage-view .menu-card{padding-top:5px;padding-bottom:5px}.neon-salvage-view h1{font-size:51px;margin-bottom:17px}.neon-salvage-view .goal{font-size:22px;margin-bottom:12px}.neon-salvage-view .description{font-size:12px;line-height:1.6;margin-bottom:14px}.neon-salvage-view .round-note{margin-bottom:17px}.neon-salvage-view .help{margin-top:12px;padding-bottom:10px}.neon-salvage-view .prototype-note{margin-top:10px}}\n.neon-salvage-view{position:fixed!important;inset:0!important;z-index:10000!important;width:100vw!important;height:100dvh!important;min-height:360px!important;overflow:hidden!important;background:#050a12!important;color:#edf5f8!important}\n.neon-salvage-view .ns-guide[hidden]{display:none!important}\n.neon-salvage-view .ns-exit{border-color:#6d8594;background:#101c27}\n.neon-salvage-view .ns-exit:hover{border-color:#9cb8c5;background:#1b2d3c}\n";
  const MARKUP="<header class=\"topbar\">\n  <button type=\"button\" class=\"wordmark ns-wordmark\" aria-label=\"Neon Salvage Startmenü\">NEON <span>SALVAGE</span></button>\n  <span class=\"prototype\">ARCADE-EXPEDITION</span>\n  <nav aria-label=\"Spielsteuerung\">\n    <button type=\"button\" class=\"ns-guide\" data-ns=\"guide\">Anleitung</button>\n    <button type=\"button\" data-ns=\"sound\" aria-pressed=\"false\">Ton aus</button>\n    <button type=\"button\" data-ns=\"pause\" hidden>Pause</button>\n    <button type=\"button\" class=\"ns-exit\" data-ns=\"exit\">Zum Hub</button>\n  </nav>\n</header>\n<main data-ns=\"field\">\n  <canvas data-ns=\"space\" tabindex=\"0\" aria-label=\"Neon Salvage. Raumschiff drehen, mit Schub fliegen, mit J oder X schießen und Fracht mit dem Magneten zur Basis bringen.\"></canvas>\n  <div data-ns=\"hud\" hidden>\n    <div><span>PUNKTE</span><strong data-ns=\"score\">00000</strong><small data-ns=\"combat\">0 ASTEROIDEN</small></div>\n    <div class=\"cargo-stat\"><span>FRACHT</span><strong data-ns=\"cargo\">0</strong></div>\n    <div><span>ZEIT</span><strong data-ns=\"time\">1:30</strong></div>\n    <div><span>SCHILDE</span><strong data-ns=\"lives\">3 / 3</strong></div>\n  </div>\n  <div class=\"menu-layer\" data-ns=\"menu\">\n    <section class=\"menu-card\" aria-labelledby=\"ns-game-title\">\n      <p class=\"eyebrow\">EIN KLEINES SCHIFF. EIN GROSSER FUND.</p>\n      <h1 id=\"ns-game-title\">NEON<br><span>SALVAGE</span></h1>\n      <p class=\"goal\">Schieß dir den Weg frei.<br>Hol die Fracht nach Hause.</p>\n      <p class=\"description\">Hol dir das violette 7×-Modul für breite Fächersalven. Zerlege Asteroiden und zieh goldene Fracht mit dem Magneten zur Basis.</p>\n      <div class=\"round-note\"><span>90 Sekunden</span><span>3 Schilde</span><span>Lieferkombos</span></div>\n      <button type=\"button\" data-ns=\"start\" class=\"primary\">Expedition starten <span aria-hidden=\"true\">↗</span></button>\n      <details class=\"help\">\n        <summary>So steuerst du</summary>\n        <dl><div><dt><kbd>A</kbd> <kbd>D</kbd> / ← →</dt><dd>Schiff drehen</dd></div><div><dt><kbd>W</kbd> / ↑</dt><dd>Schub geben</dd></div><div><dt><kbd>S</kbd> / ↓</dt><dd>Bremsen</dd></div><div><dt><kbd>J</kbd> / <kbd>X</kbd> halten</dt><dd>Dauerfeuer</dd></div><div><dt><kbd>Leertaste</kbd> / <kbd>E</kbd> halten</dt><dd>Fracht greifen</dd></div><div><dt>Maus links halten</dt><dd>Schießen</dd></div><div><dt><kbd>Esc</kbd> / <kbd>P</kbd></dt><dd>Pause</dd></div></dl>\n      </details>\n      <p class=\"prototype-note\">Sammle Fracht, baue Lieferkombos auf und räume den Sektor frei.</p>\n    </section>\n    <div class=\"scene-caption\" aria-hidden=\"true\"><span class=\"caption-rule\"></span>MAGNETSCHLEPPER · SEKTOR 01</div>\n  </div>\n  <div data-ns=\"overlay\" class=\"dialog-backdrop\" hidden>\n    <section class=\"dialog\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"ns-dialog-title\">\n      <p class=\"eyebrow\" data-ns=\"dialog-label\">EXPEDITION ANGEHALTEN</p>\n      <h2 id=\"ns-dialog-title\" data-ns=\"dialog-title\">Kurze Pause.</h2>\n      <p data-ns=\"dialog-detail\"></p>\n      <button type=\"button\" data-ns=\"resume\" class=\"primary\">Weiterfliegen</button>\n      <button type=\"button\" data-ns=\"restart\">Neue Expedition</button>\n      <button type=\"button\" data-ns=\"back\">Zum Startmenü</button>\n    </section>\n  </div>\n  <div data-ns=\"toast\" role=\"status\" aria-live=\"polite\"></div>\n  <div data-ns=\"weapon\" hidden><span data-ns=\"weapon-label\">7× FÄCHERSCHUSS</span><i data-ns=\"weapon-time\" aria-hidden=\"true\"></i></div>\n  <div data-ns=\"hint\" aria-live=\"polite\" hidden>Leertaste halten: Fracht mit dem Magneten greifen.</div>\n</main>\n<footer class=\"keys\"><span><kbd>A</kbd> <kbd>D</kbd> drehen</span><span><kbd>W</kbd> Schub</span><span><kbd>S</kbd> bremsen</span><span><kbd>J</kbd> / <kbd>X</kbd> Feuer</span><span><kbd>Leertaste</kbd> Magnet</span></footer>\n<nav class=\"ns-touch\" aria-label=\"Touch-Steuerung\" hidden>\n  <button type=\"button\" data-action=\"left\" aria-label=\"Links drehen\">Links</button>\n  <button type=\"button\" data-action=\"right\" aria-label=\"Rechts drehen\">Rechts</button>\n  <button type=\"button\" data-action=\"thrust\">Schub</button>\n  <button type=\"button\" data-action=\"brake\">Bremse</button>\n  <button type=\"button\" data-action=\"magnet\" class=\"magnet\">Magnet<br><small>halten</small></button>\n  <button type=\"button\" data-action=\"fire\" class=\"fire\">Feuer<br><small>halten</small></button>\n</nav>";
  const THEME_CSS=`
    html[data-hub-appearance="light"] .neon-salvage-view .topbar{color-scheme:light;background:#f1f6f6;border-color:#a5b8bd;--ink:#19333d;--mint:#147465}
    html[data-hub-appearance="light"] .neon-salvage-view .topbar button{color:#19333d;border-color:#8da9b1}
    html[data-hub-appearance="light"] .neon-salvage-view .topbar button:hover{background:#dae9e8}
    html[data-hub-appearance="light"] .neon-salvage-view .topbar .prototype{color:#4c6873}
    html[data-hub-appearance="light"] .neon-salvage-view .menu-layer{color-scheme:light;color:#18333c;--mint:#167461;background:linear-gradient(90deg,#f2f7f7ff 0%,#f2f7f7f5 30%,#f2f7f79e 49%,transparent 73%)}
    html[data-hub-appearance="light"] .neon-salvage-view .menu-card{scrollbar-color:#829d9f transparent}
    html[data-hub-appearance="light"] .neon-salvage-view .menu-layer h1{text-shadow:none}
    html[data-hub-appearance="light"] .neon-salvage-view .menu-layer .description,html[data-hub-appearance="light"] .neon-salvage-view .menu-layer .prototype-note{color:#46616c}
    html[data-hub-appearance="light"] .neon-salvage-view .menu-layer .round-note,html[data-hub-appearance="light"] .neon-salvage-view .menu-layer .help summary,html[data-hub-appearance="light"] .neon-salvage-view .menu-layer .help dt{color:#254e58}
    html[data-hub-appearance="light"] .neon-salvage-view .menu-layer .help{border-color:#91a9ae}
    html[data-hub-appearance="light"] .neon-salvage-view .menu-layer .help dl{color:#46616c}
    html[data-hub-appearance="light"] .neon-salvage-view .menu-layer kbd{color:#234752;border-color:#8aa8ad}
    html[data-hub-appearance="light"] .neon-salvage-view .menu-layer button.primary{background:#196f61;border-color:#196f61;color:#fff;box-shadow:none}
    html[data-hub-appearance="light"] .neon-salvage-view .menu-layer button.primary:hover{background:#125b50}
    html[data-hub-appearance="light"] .neon-salvage-view .dialog{color-scheme:light;background:#f3f7f7;color:#19333d;border-color:#8da8b2;box-shadow:0 22px 80px #0004;--mint:#166f60}
    html[data-hub-appearance="light"] .neon-salvage-view .dialog p:not(.eyebrow){color:#45616c}
    html[data-hub-appearance="light"] .neon-salvage-view .dialog button{background:#e0eaea;color:#1c3f49;border-color:#88a4ad}
    html[data-hub-appearance="light"] .neon-salvage-view .dialog button.primary{background:#196f61;color:#fff;border-color:#196f61;box-shadow:none}
    html[data-hub-appearance="light"] .neon-salvage-view .dialog button:hover{background:#c7ddda}
    html[data-hub-appearance="light"] .neon-salvage-view .dialog button.primary:hover{background:#125b50}
    @media(max-width:760px){html[data-hub-appearance="light"] .neon-salvage-view .menu-layer{background:linear-gradient(90deg,#f2f7f7fc 0%,#f2f7f7ed 55%,#f2f7f7ca 100%)}}
  `;
  const COPY=((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{
    de:{guide:'Anleitung',pause:'Pause',continue:'Weiter',exit:'Zum Hub',nav:'Spielsteuerung',menuLabel:'Neon Salvage Startmenü',arcade:'ARCADE-EXPEDITION',eyebrow:'EIN KLEINES SCHIFF. EIN GROSSER FUND.',goal:'Schieß dir den Weg frei.\nHol die Fracht nach Hause.',description:'Hol dir das violette 7×-Modul für breite Fächersalven. Zerlege Asteroiden und zieh goldene Fracht mit dem Magneten zur Basis.',seconds:'90 Sekunden',shields:'3 Schilde',combos:'Lieferkombos',start:'Expedition starten',help:'So steuerst du',note:'Sammle Fracht, baue Lieferkombos auf und räume den Sektor frei.',caption:'MAGNETSCHLEPPER · SEKTOR 01',resume:'Weiterfliegen',restart:'Neue Expedition',back:'Zum Startmenü',score:'PUNKTE',cargo:'FRACHT',time:'ZEIT',lives:'SCHILDE',asteroid:'Asteroid',asteroids:'Asteroiden',delivery:'Frachtlieferung',deliveries:'Frachtlieferungen',points:'Punkte',left:'Links',right:'Rechts',thrust:'Schub',brake:'Bremse',magnet:'Magnet',fire:'Feuer',hold:'halten',leftLabel:'Links drehen',rightLabel:'Rechts drehen',touch:'Touch-Steuerung',turn:'Schiff drehen',thrustHelp:'Schub geben',brakeHelp:'Bremsen',fireHelp:'Dauerfeuer',magnetHelp:'Fracht greifen',mouse:'Maus links halten',shoot:'Schießen',space:'Leertaste',turnFooter:'drehen',brakeFooter:'bremsen',canvas:'Neon Salvage. Raumschiff drehen, mit Schub fliegen, mit J oder X schießen und Fracht mit dem Magneten zur Basis bringen.',base:'B A S I S',ship:'DEIN SCHIFF',spread:'FÄCHERSCHUSS',spreadToast:'7× FÄCHERSCHUSS · 10 SEKUNDEN',attached:'FRACHT ERFASST · MAGNET HALTEN',delivered:'FRACHT GELIEFERT · +{value}',combo:'FRACHT GELIEFERT · {combo}× KOMBO · +{value}',hit:'TREFFER · {lives} {shield} ÜBRIG',shield:'SCHILD',shieldPlural:'SCHILDE',noShields:'SCHILDE AUFGEBRAUCHT',protected:'Schilde laden nach · Kurz geschützt',secured:'Fracht gesichert · Magnet halten und zur Basis fliegen',magnetActive:'Magnet aktiv · Näher an goldene Fracht fliegen',pickupHint:'Violettes 7×-Modul einsammeln: sieben Schüsse pro Salve',touchHint:'Feuer halten: Asteroiden zerlegen · Magnet halten: Fracht greifen',keyboardHint:'J / X oder Maus halten: schießen · Leertaste halten: Fracht greifen',pausedLabel:'EXPEDITION ANGEHALTEN',pausedTitle:'Kurze Pause.',pausedDetail:'Deine Zeit läuft erst weiter, wenn du weiterfliegst.',overLabel:'EXPEDITION BEENDET',overLives:'Schilde aufgebraucht.',overTime:'Zeit für die Rückkehr.',goodCatch:'Guter Fang. Die nächste Expedition wartet.',tip:'Tipp: Zerlege Brocken mit J / X und zieh goldene Fracht mit dem Magneten zur Basis.',soundOn:'Ton an',soundOff:'Ton aus'},
    en:{guide:'Guide',pause:'Pause',continue:'Resume',exit:'Back to hub',nav:'Game controls',menuLabel:'Neon Salvage start menu',arcade:'ARCADE EXPEDITION',eyebrow:'A SMALL SHIP. A BIG FIND.',goal:'Blast a path through.\nBring the cargo home.',description:'Grab the purple 7× module for wide fan volleys. Break up asteroids and tow golden cargo to the base with your magnet.',seconds:'90 seconds',shields:'3 shields',combos:'Delivery combos',start:'Start expedition',help:'How to play',note:'Collect cargo, build delivery combos and clear the sector.',caption:'MAGNETIC TUG · SECTOR 01',resume:'Keep flying',restart:'New expedition',back:'Start menu',score:'SCORE',cargo:'CARGO',time:'TIME',lives:'SHIELDS',asteroid:'asteroid',asteroids:'asteroids',delivery:'delivery',deliveries:'deliveries',points:'points',left:'Left',right:'Right',thrust:'Thrust',brake:'Brake',magnet:'Magnet',fire:'Fire',hold:'hold',leftLabel:'Turn left',rightLabel:'Turn right',touch:'Touch controls',turn:'Turn ship',thrustHelp:'Apply thrust',brakeHelp:'Brake',fireHelp:'Continuous fire',magnetHelp:'Grab cargo',mouse:'Hold left mouse',shoot:'Shoot',space:'Space',turnFooter:'turn',brakeFooter:'brake',canvas:'Neon Salvage. Turn and thrust your ship, fire with J or X, and use the magnet to bring cargo to the base.',base:'B A S E',ship:'YOUR SHIP',spread:'FAN SHOT',spreadToast:'7× FAN SHOT · 10 SECONDS',attached:'CARGO ATTACHED · HOLD MAGNET',delivered:'CARGO DELIVERED · +{value}',combo:'CARGO DELIVERED · {combo}× COMBO · +{value}',hit:'HIT · {lives} {shield} LEFT',shield:'SHIELD',shieldPlural:'SHIELDS',noShields:'SHIELDS DEPLETED',protected:'Shields recovering · Briefly protected',secured:'Cargo secured · Hold the magnet and fly to the base',magnetActive:'Magnet active · Move closer to golden cargo',pickupHint:'Grab the purple 7× module: seven shots per volley',touchHint:'Hold Fire: break asteroids · Hold Magnet: grab cargo',keyboardHint:'Hold J / X or mouse: shoot · Hold Space: grab cargo',pausedLabel:'EXPEDITION PAUSED',pausedTitle:'Take a breather.',pausedDetail:'Your timer only continues when you resume flying.',overLabel:'EXPEDITION COMPLETE',overLives:'Shields depleted.',overTime:'Time to head home.',goodCatch:'A good haul. Your next expedition awaits.',tip:'Tip: break rocks with J / X and tow golden cargo to the base with your magnet.',soundOn:'Sound on',soundOff:'Sound off'},
    fr:{guide:'Guide',pause:'Pause',continue:'Reprendre',exit:'Vers le hub',nav:'Commandes du jeu',menuLabel:'Menu de Neon Salvage',arcade:'EXPÉDITION ARCADE',eyebrow:'UN PETIT VAISSEAU. UNE BELLE TROUVAILLE.',goal:'Ouvre-toi un passage.\nRamène la cargaison.',description:'Récupère le module violet 7× pour tirer en éventail. Détruis les astéroïdes et remorque les cargaisons dorées à la base avec ton aimant.',seconds:'90 secondes',shields:'3 boucliers',combos:'Combos de livraison',start:'Lancer l’expédition',help:'Comment jouer',note:'Récupère la cargaison, enchaîne les livraisons et nettoie le secteur.',caption:'REMORQUEUR MAGNÉTIQUE · SECTEUR 01',resume:'Reprendre le vol',restart:'Nouvelle expédition',back:'Menu principal',score:'SCORE',cargo:'CARGAISON',time:'TEMPS',lives:'BOUCLIERS',asteroid:'astéroïde',asteroids:'astéroïdes',delivery:'livraison',deliveries:'livraisons',points:'points',left:'Gauche',right:'Droite',thrust:'Poussée',brake:'Frein',magnet:'Aimant',fire:'Tir',hold:'maintenir',leftLabel:'Tourner à gauche',rightLabel:'Tourner à droite',touch:'Commandes tactiles',turn:'Tourner le vaisseau',thrustHelp:'Accélérer',brakeHelp:'Freiner',fireHelp:'Tir continu',magnetHelp:'Saisir la cargaison',mouse:'Maintenir le clic gauche',shoot:'Tirer',space:'Espace',turnFooter:'tourner',brakeFooter:'freiner',canvas:'Neon Salvage. Tourne et propulse ton vaisseau, tire avec J ou X et utilise l’aimant pour ramener la cargaison à la base.',base:'B A S E',ship:'TON VAISSEAU',spread:'TIR EN ÉVENTAIL',spreadToast:'TIR EN ÉVENTAIL 7× · 10 SECONDES',attached:'CARGAISON ACCROCHÉE · MAINTIENS L’AIMANT',delivered:'CARGAISON LIVRÉE · +{value}',combo:'CARGAISON LIVRÉE · COMBO {combo}× · +{value}',hit:'TOUCHÉ · {lives} {shield}',shield:'BOUCLIER RESTANT',shieldPlural:'BOUCLIERS RESTANTS',noShields:'BOUCLIERS ÉPUISÉS',protected:'Boucliers en recharge · Protection temporaire',secured:'Cargaison accrochée · Maintiens l’aimant et rejoins la base',magnetActive:'Aimant actif · Approche-toi d’une cargaison dorée',pickupHint:'Récupère le module violet 7× : sept tirs par salve',touchHint:'Maintiens Tir : détruire · Maintiens Aimant : saisir',keyboardHint:'Maintiens J / X ou la souris : tirer · Espace : saisir',pausedLabel:'EXPÉDITION EN PAUSE',pausedTitle:'Petite pause.',pausedDetail:'Le temps ne reprend que lorsque tu repars.',overLabel:'EXPÉDITION TERMINÉE',overLives:'Boucliers épuisés.',overTime:'Il est temps de rentrer.',goodCatch:'Belle récolte. La prochaine expédition t’attend.',tip:'Astuce : détruis les rochers avec J / X et remorque les cargaisons dorées à la base avec ton aimant.',soundOn:'Son activé',soundOff:'Son désactivé'},
    es:{guide:'Guía',pause:'Pausa',continue:'Continuar',exit:'Volver al hub',nav:'Controles del juego',menuLabel:'Menú de Neon Salvage',arcade:'EXPEDICIÓN ARCADE',eyebrow:'UNA NAVE PEQUEÑA. UN GRAN HALLAZGO.',goal:'Ábrete paso disparando.\nLleva la carga a casa.',description:'Recoge el módulo morado 7× para disparar en abanico. Destruye asteroides y remolca la carga dorada a la base con tu imán.',seconds:'90 segundos',shields:'3 escudos',combos:'Combos de entrega',start:'Iniciar expedición',help:'Cómo jugar',note:'Recoge carga, encadena entregas y despeja el sector.',caption:'REMOLCADOR MAGNÉTICO · SECTOR 01',resume:'Seguir volando',restart:'Nueva expedición',back:'Menú principal',score:'PUNTOS',cargo:'CARGA',time:'TIEMPO',lives:'ESCUDOS',asteroid:'asteroide',asteroids:'asteroides',delivery:'entrega',deliveries:'entregas',points:'puntos',left:'Izq.',right:'Der.',thrust:'Impulso',brake:'Freno',magnet:'Imán',fire:'Disparo',hold:'mantener',leftLabel:'Girar a la izquierda',rightLabel:'Girar a la derecha',touch:'Controles táctiles',turn:'Girar la nave',thrustHelp:'Dar impulso',brakeHelp:'Frenar',fireHelp:'Disparo continuo',magnetHelp:'Agarrar carga',mouse:'Mantener clic izquierdo',shoot:'Disparar',space:'Espacio',turnFooter:'girar',brakeFooter:'frenar',canvas:'Neon Salvage. Gira y propulsa tu nave, dispara con J o X y usa el imán para llevar la carga a la base.',base:'B A S E',ship:'TU NAVE',spread:'TIRO EN ABANICO',spreadToast:'TIRO EN ABANICO 7× · 10 SEGUNDOS',attached:'CARGA SUJETA · MANTÉN EL IMÁN',delivered:'CARGA ENTREGADA · +{value}',combo:'CARGA ENTREGADA · COMBO {combo}× · +{value}',hit:'IMPACTO · {lives} {shield}',shield:'ESCUDO RESTANTE',shieldPlural:'ESCUDOS RESTANTES',noShields:'ESCUDOS AGOTADOS',protected:'Escudos recargando · Protección temporal',secured:'Carga sujeta · Mantén el imán y vuela a la base',magnetActive:'Imán activo · Acércate a la carga dorada',pickupHint:'Recoge el módulo morado 7×: siete tiros por ráfaga',touchHint:'Mantén Disparo: destruir · Mantén Imán: agarrar',keyboardHint:'Mantén J / X o ratón: disparar · Espacio: agarrar carga',pausedLabel:'EXPEDICIÓN EN PAUSA',pausedTitle:'Una breve pausa.',pausedDetail:'El tiempo solo continúa cuando vuelvas a volar.',overLabel:'EXPEDICIÓN TERMINADA',overLives:'Escudos agotados.',overTime:'Hora de volver a casa.',goodCatch:'Buen botín. Te espera la próxima expedición.',tip:'Consejo: destruye rocas con J / X y remolca la carga dorada a la base con tu imán.',soundOn:'Sonido activado',soundOff:'Sonido desactivado'}
  });
  const COMBAT_COPY=((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{
    de:{nova:'NOVA',novaReady:'BEREIT',novaCharging:'LÄDT {percent}%',novaLabel:'Nova auslösen · Q oder Umschalt',novaHelp:'Q / Umschalt: Nova · Treffer und Lieferungen laden sie wieder auf',novaFired:'NOVA · SEKTOR FREIRÄUMEN',novaReadyToast:'NOVA WIEDER BEREIT · Q / UMSCHALT',ufoWarning:'UFO IM ANFLUG · GRÜNEN SCHÜSSEN AUSWEICHEN',ufoDestroyed:'UFO ZERLEGT · +{value}',combatGoal:'UFOs greifen nach kurzer Warnung an. Nutze Q für die Nova-Schockwelle; Treffer und Lieferungen laden sie wieder auf.'},
    en:{nova:'NOVA',novaReady:'READY',novaCharging:'CHARGING {percent}%',novaLabel:'Trigger Nova · Q or Shift',novaHelp:'Q / Shift: Nova · hits and deliveries recharge it',novaFired:'NOVA · CLEAR THE SECTOR',novaReadyToast:'NOVA READY AGAIN · Q / SHIFT',ufoWarning:'UFO INBOUND · DODGE THE GREEN SHOTS',ufoDestroyed:'UFO DESTROYED · +{value}',combatGoal:'UFOs attack after a visible warning. Press Q for the Nova shockwave; hits and deliveries recharge it.'},
    fr:{nova:'NOVA',novaReady:'PRÊTE',novaCharging:'CHARGE {percent}%',novaLabel:'Déclencher Nova · Q ou Maj',novaHelp:'Q / Maj : Nova · les impacts et livraisons la rechargent',novaFired:'NOVA · NETTOIE LE SECTEUR',novaReadyToast:'NOVA DE NOUVEAU PRÊTE · Q / MAJ',ufoWarning:'OVNI EN APPROCHE · ÉVITE LES TIRS VERTS',ufoDestroyed:'OVNI DÉTRUIT · +{value}',combatGoal:'Les OVNI attaquent après un avertissement visible. Q déclenche la Nova ; impacts et livraisons la rechargent.'},
    es:{nova:'NOVA',novaReady:'LISTA',novaCharging:'CARGANDO {percent}%',novaLabel:'Activar Nova · Q o Mayús',novaHelp:'Q / Mayús: Nova · impactos y entregas la recargan',novaFired:'NOVA · DESPEJA EL SECTOR',novaReadyToast:'NOVA LISTA DE NUEVO · Q / MAYÚS',ufoWarning:'OVNI EN CAMINO · ESQUIVA LOS TIROS VERDES',ufoDestroyed:'OVNI DESTRUIDO · +{value}',combatGoal:'Los ovnis atacan tras un aviso visible. Q activa la onda Nova; los impactos y entregas la recargan.'}
  });
  for(const [lang,extra] of Object.entries(((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{
    de:{survival:'Überleben',salvage:'Bergung · 90\u00a0s',mode:'Spielmodus',endless:'Kein Zeitlimit',oneHit:'1 Treffer',buffs:'4 Power-ups',survivalGoal:'Wie lange hältst du durch?\nEin Treffer. Neue Bestzeit.',survivalDescription:'Riesige Asteroiden zerfallen in immer kleinere Brocken. Weiche UFO-Schüssen aus, sammle Waffen und Schutz ein und zünde im richtigen Moment die Nova.',elapsed:'ÜBERLEBT',protection:'SCHUTZ',burst:'BURST',burstToast:'BURST · EXPLODIERENDE FÄCHERSALVEN',shield:'SCHILD',shieldToast:'SCHUTZSCHILD · 8 SEKUNDEN',rapid:'SCHNELLFEUER',rapidToast:'SCHNELLFEUER · 8 SEKUNDEN',wave:'WELLE {wave}',survivalOver:'Ein Treffer. Neuer Versuch?',shieldHint:'Schild aktiv · Treffer werden abgefangen',pickupWeapons:'Stern: Burst · Sechseck: Schild · Blitz: Schnellfeuer'},
    en:{survival:'Survival',salvage:'Salvage · 90\u00a0s',mode:'Game mode',endless:'No time limit',oneHit:'1 hit',buffs:'4 power-ups',survivalGoal:'How long can you last?\nOne hit. A new best.',survivalDescription:'Giant asteroids break into smaller rocks. Dodge UFO fire, collect weapons and shields, and trigger Nova at the right moment.',elapsed:'SURVIVED',protection:'PROTECTION',burst:'BURST',burstToast:'BURST · EXPLODING FAN VOLLEYS',shield:'SHIELD',shieldToast:'SHIELD · 8 SECONDS',rapid:'RAPID FIRE',rapidToast:'RAPID FIRE · 8 SECONDS',wave:'WAVE {wave}',survivalOver:'One hit. Try again?',shieldHint:'Shield active · hits are absorbed',pickupWeapons:'Star: Burst · Hexagon: shield · Bolt: rapid fire'},
    fr:{survival:'Survie',salvage:'Fret · 90 s',mode:'Mode de jeu',endless:'Sans limite',oneHit:'1 impact',buffs:'4 bonus',survivalGoal:'Combien de temps tiendras-tu ?\nUn impact. Un nouveau record.',survivalDescription:'Les astéroïdes géants éclatent en petits fragments. Évite les tirs des OVNI, récupère armes et boucliers et déclenche Nova au bon moment.',elapsed:'SURVIE',protection:'PROTECTION',burst:'BURST',burstToast:'BURST · SALVES EXPLOSIVES',shield:'BOUCLIER',shieldToast:'BOUCLIER · 8 SECONDES',rapid:'TIR RAPIDE',rapidToast:'TIR RAPIDE · 8 SECONDES',wave:'VAGUE {wave}',survivalOver:'Un impact. On recommence ?',shieldHint:'Bouclier actif · impacts absorbés',pickupWeapons:'Étoile : Burst · Hexagone : bouclier · Éclair : tir rapide'},
    es:{survival:'Supervivencia',salvage:'Carga · 90 s',mode:'Modo de juego',endless:'Sin límite',oneHit:'1 golpe',buffs:'4 mejoras',survivalGoal:'¿Cuánto puedes aguantar?\nUn golpe. Un nuevo récord.',survivalDescription:'Los asteroides gigantes se rompen en fragmentos pequeños. Esquiva los tiros de los ovnis, recoge armas y escudos y activa Nova a tiempo.',elapsed:'TIEMPO',protection:'PROTECCIÓN',burst:'BURST',burstToast:'BURST · RÁFAGAS EXPLOSIVAS',shield:'ESCUDO',shieldToast:'ESCUDO · 8 SEGUNDOS',rapid:'TIRO RÁPIDO',rapidToast:'TIRO RÁPIDO · 8 SEGUNDOS',wave:'OLEADA {wave}',survivalOver:'Un golpe. ¿Otro intento?',shieldHint:'Escudo activo · absorbe impactos',pickupWeapons:'Estrella: Burst · Hexágono: escudo · Rayo: tiro rápido'}
  })))Object.assign(COMBAT_COPY[lang],extra);
  for(const [lang,extra] of Object.entries(((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{
    de:{buffs:'7 Power-ups',singularity:'SCHWARZES LOCH',singularityToast:'SCHWARZES LOCH · ZIEHT BROCKEN UND FEINDSCHÜSSE EIN',singularityHint:'Schwarzes Loch aktiv · Brocken und Feindschüsse werden eingesaugt',pickupWeapons:'Stern: Burst · Sechseck: Schild · Blitz: Schnellfeuer · Ring: Schwarzes Loch'},
    en:{buffs:'7 power-ups',singularity:'BLACK HOLE',singularityToast:'BLACK HOLE · PULLS IN ROCKS AND ENEMY SHOTS',singularityHint:'Black hole active · rocks and enemy shots are pulled in',pickupWeapons:'Star: Burst · Hexagon: shield · Bolt: rapid fire · Ring: black hole'},
    fr:{buffs:'7 bonus',singularity:'TROU NOIR',singularityToast:'TROU NOIR · ATTIRE ROCHERS ET TIRS ENNEMIS',singularityHint:'Trou noir actif · rochers et tirs ennemis sont aspirés',pickupWeapons:'Étoile : Burst · Hexagone : bouclier · Éclair : tir rapide · Anneau : trou noir'},
    es:{buffs:'7 mejoras',singularity:'AGUJERO NEGRO',singularityToast:'AGUJERO NEGRO · ATRAE ROCAS Y TIROS ENEMIGOS',singularityHint:'Agujero negro activo · atrae rocas y tiros enemigos',pickupWeapons:'Estrella: Burst · Hexágono: escudo · Rayo: tiro rápido · Anillo: agujero negro'}
  })))Object.assign(COMBAT_COPY[lang],extra);
  for(const [lang,extra] of Object.entries(((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{
    de:{novaHelp:'Q / Umschalt: Nova · Abschüsse laden sie wieder auf',survivalNote:'Vier zerlegte Brocken bringen ein Power-up. Abschüsse laden deine Nova wieder auf. UFOs kündigen sich an, bevor sie angreifen.',novaAction:'Nova-Schockwelle',survivalCanvas:'Neon Salvage. Überlebe ohne Zeitlimit. Drehe und beschleunige dein Schiff, schieße mit J oder X und zünde die Nova mit Q oder Umschalt. Ein ungeschützter Treffer beendet die Runde.'},
    en:{novaHelp:'Q / Shift: Nova · kills recharge it',survivalNote:'Every four rocks destroyed drop a power-up. Kills recharge Nova. UFOs give a warning before attacking.',novaAction:'Nova shockwave',survivalCanvas:'Neon Salvage. Survive without a time limit. Turn and thrust your ship, shoot with J or X, and trigger Nova with Q or Shift. One unprotected hit ends the round.'},
    fr:{novaHelp:'Q / Maj : Nova · les destructions la rechargent',survivalNote:'Chaque groupe de quatre rochers détruits donne un bonus. Les destructions rechargent Nova. Les OVNI annoncent leur arrivée avant d’attaquer.',novaAction:'Onde Nova',survivalCanvas:'Neon Salvage. Survis sans limite de temps. Tourne et propulse ton vaisseau, tire avec J ou X et déclenche Nova avec Q ou Maj. Un impact sans protection termine la partie.'},
    es:{novaHelp:'Q / Mayús: Nova · las bajas la recargan',survivalNote:'Cada cuatro rocas destruidas dejan una mejora. Las bajas recargan Nova. Los ovnis avisan antes de atacar.',novaAction:'Onda Nova',survivalCanvas:'Neon Salvage. Sobrevive sin límite de tiempo. Gira y propulsa tu nave, dispara con J o X y activa Nova con Q o Mayús. Un impacto sin protección termina la partida.'}
  })))Object.assign(COMBAT_COPY[lang],extra);
  for(const [lang,extra] of Object.entries(((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{
    de:{solo:'Solo',duo:'Duo · lokal',pilots:'Piloten',duoGoal:'Zusammen durch den Sektor.\nZwei Schiffe. Ein Team.',duoDescription:'Überlebt gemeinsam an einem Gerät. Jedes Schiff hat eigene Waffen und eine Nova. Fällt jemand aus, bringt eine geschaffte Welle den Partner zurück.',duoNote:'1 Treffer pro Pilot · kein Beschuss untereinander · nächste Welle belebt den Partner wieder.',duoControls:'P1 · W A S D · J / X Feuer · Q / linke Umschalt Nova\nP2 · Pfeiltasten · Enter Feuer · rechte Umschalt Nova',padControls:'Controller: Stick drehen / Schub · A oder RT Feuer · X Nova · LB bremsen · Start Pause. Duo geht mit einer Tastatur oder zwei Controllern.',duoTouch:'Duo braucht eine Tastatur oder zwei Controller. Für Touch bitte Solo wählen.',team:'TEAM',pilot:'P{player}',out:'AUSGEFALLEN',waiting:'Partner aus · Welle schaffen zum Wiederbeleben',revived:'P{player} WIEDER DABEI · KURZ GESCHÜTZT',down:'P{player} AUSGEFALLEN · PARTNER FLIEGT WEITER',bothDown:'Beide Schiffe verloren. Neuer Versuch?',record:'Rekord',newRecord:'NEUER REKORD',duoRecord:'Duo-Rekord',survivalRecord:'Überleben-Rekord',salvageRecord:'Bergung-Rekord',noRecord:'Noch keine Runde',sector:'SEKTOR · ÜBERLEBEN',duoSector:'SEKTOR · DUO',padLost:'Controller getrennt · Runde pausiert',duoCanvas:'Neon Salvage im lokalen Duo. Spieler eins steuert mit W A S D und J, Spieler zwei mit Pfeiltasten und Enter. Q und rechte Umschalt lösen getrennte Novas aus. Eine geschaffte Welle belebt den Partner wieder.'},
    en:{solo:'Solo',duo:'Duo · local',pilots:'Pilots',duoGoal:'Together through the sector.\nTwo ships. One team.',duoDescription:'Survive together on one device. Each ship has its own weapons and Nova. Clear a wave to bring a fallen partner back.',duoNote:'1 hit per pilot · no friendly fire · the next wave revives your partner.',duoControls:'P1 · W A S D · J / X fire · Q / left Shift Nova\nP2 · Arrow keys · Enter fire · right Shift Nova',padControls:'Controller: stick turn / thrust · A or RT fire · X Nova · LB brake · Start pause. Duo uses one keyboard or two controllers.',duoTouch:'Duo needs a keyboard or two controllers. Choose Solo for touch.',team:'TEAM',pilot:'P{player}',out:'DOWN',waiting:'Partner down · clear the wave to revive them',revived:'P{player} IS BACK · BRIEFLY PROTECTED',down:'P{player} DOWN · PARTNER STILL FLYING',bothDown:'Both ships lost. Try again?',record:'Best',newRecord:'NEW BEST',duoRecord:'Duo best',survivalRecord:'Survival best',salvageRecord:'Salvage best',noRecord:'No run yet',sector:'SECTOR · SURVIVAL',duoSector:'SECTOR · DUO',padLost:'Controller disconnected · run paused',duoCanvas:'Neon Salvage local duo. Player one uses W A S D and J, player two uses arrow keys and Enter. Q and right Shift trigger separate Novas. Clearing a wave revives a fallen partner.'},
    fr:{solo:'Solo',duo:'Duo · local',pilots:'Pilotes',duoGoal:'Ensemble dans le secteur.\nDeux vaisseaux. Une équipe.',duoDescription:'Survivez sur le même appareil. Chaque vaisseau a ses armes et sa Nova. Terminez une vague pour ramener votre partenaire.',duoNote:'1 impact par pilote · aucun tir allié · la vague suivante ranime le partenaire.',duoControls:'P1 · W A S D · J / X tir · Q / Maj gauche Nova\nP2 · Flèches · Entrée tir · Maj droite Nova',padControls:'Manette : stick tourner / poussée · A ou RT tir · X Nova · LB frein · Start pause. Duo : un clavier ou deux manettes.',duoTouch:'Le duo demande un clavier ou deux manettes. Choisissez Solo pour le tactile.',team:'ÉQUIPE',pilot:'P{player}',out:'HORS JEU',waiting:'Partenaire hors jeu · terminez la vague pour le ranimer',revived:'P{player} EST DE RETOUR · PROTECTION TEMPORAIRE',down:'P{player} HORS JEU · LE PARTENAIRE CONTINUE',bothDown:'Deux vaisseaux perdus. On recommence ?',record:'Record',newRecord:'NOUVEAU RECORD',duoRecord:'Record duo',survivalRecord:'Record survie',salvageRecord:'Record fret',noRecord:'Aucune partie',sector:'SECTEUR · SURVIE',duoSector:'SECTEUR · DUO',padLost:'Manette déconnectée · partie en pause',duoCanvas:'Neon Salvage en duo local. P1 utilise W A S D et J, P2 les flèches et Entrée. Q et Maj droite activent deux Novas distinctes. Terminer une vague ranime le partenaire.'},
    es:{solo:'Solo',duo:'Dúo · local',pilots:'Pilotos',duoGoal:'Juntos por el sector.\nDos naves. Un equipo.',duoDescription:'Sobrevivid en un dispositivo. Cada nave tiene sus armas y Nova. Completa una oleada para recuperar a tu compañero.',duoNote:'1 golpe por piloto · sin fuego amigo · la siguiente oleada revive al compañero.',duoControls:'P1 · W A S D · J / X disparo · Q / Mayús izq. Nova\nP2 · Flechas · Enter disparo · Mayús der. Nova',padControls:'Mando: stick girar / impulso · A o RT disparo · X Nova · LB freno · Start pausa. Dúo: un teclado o dos mandos.',duoTouch:'El dúo necesita teclado o dos mandos. Elige Solo para pantalla táctil.',team:'EQUIPO',pilot:'P{player}',out:'FUERA',waiting:'Compañero fuera · completa la oleada para revivirlo',revived:'P{player} VUELVE · PROTECCIÓN TEMPORAL',down:'P{player} FUERA · EL COMPAÑERO SIGUE',bothDown:'Ambas naves perdidas. ¿Otro intento?',record:'Récord',newRecord:'NUEVO RÉCORD',duoRecord:'Récord dúo',survivalRecord:'Récord supervivencia',salvageRecord:'Récord carga',noRecord:'Sin partidas',sector:'SECTOR · SUPERVIVENCIA',duoSector:'SECTOR · DÚO',padLost:'Mando desconectado · partida en pausa',duoCanvas:'Neon Salvage en dúo local. P1 usa W A S D y J, P2 las flechas y Enter. Q y Mayús derecha activan Novas independientes. Completar una oleada revive al compañero.'}
  })))Object.assign(COMBAT_COPY[lang],extra);
  for(const [lang,label] of Object.entries(((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:'Online-Duo',en:'Online duo',fr:'Duo en ligne',es:'Dúo en línea'})))COMBAT_COPY[lang].onlineDuo=label;
  for(const [lang,words] of Object.entries(((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:['Handy quer: mehr Platz · Nova per Knopf','Feuer halten · Nova per Knopf'],en:['Turn your phone sideways for more room · tap Nova','Hold Fire · tap Nova'],fr:['Tourne le téléphone pour mieux voir · touche Nova','Maintiens Tir · touche Nova'],es:['Gira el móvil para ver mejor · toca Nova','Mantén Disparo · toca Nova']}))){
    [COMBAT_COPY[lang].onlinePortraitHint,COMBAT_COPY[lang].onlineTouchHint]=words;
  }

  const COMPLETION_COPY=((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{
    de:{challenge:'30 Aufgaben',challengeGoal:'Ein Ziel. Ein Versuch.',challengeDescription:'30 eigene Aufgaben mit festen Regeln. Solo oder zu zweit: Ziele erfüllen, Zeit im Blick behalten und Sterne sammeln.',ownChallenges:'Eigene Herausforderungen',chooseChallenge:'Herausforderung auswählen',starExplanation:'Sterne: geschafft · ungetroffen · schnell (75% des Limits; Überleben im Zeitlimit).',leaderboards:'Ranglisten',rankedRun:'Ranglisten-Runde',autoFire:'Automatisch schießen',turnSensitivity:'Drehtempo ',localProgress:'Lokaler Fortschritt',completed:'Abgeschlossen',notCompleted:'Noch offen',bestTime:'Bestzeit',challengeComplete:'Ziel erreicht',challengeFailed:'Versuch beendet',shots:'Schüsse',stage:'Abschnitt',failure_lives:'Schiff verloren',failure_time:'Zeit abgelaufen',failure_hit:'Treffer erlitten',failure_ammo:'Schusslimit überschritten',railgun:'Railgun',laser:'Laser',shield:'Reflektor',boardTitle:'Globale Ranglisten',boardNote:'Nur vom Server gespielte Runden zählen. Die Veröffentlichung von Namen und Ergebnissen ist freiwillig und vor dem Start in der Lobby auswählbar. Browserrekorde bleiben lokal.',arcadeBoard:'Arcade',challengeBoard:'Herausforderung',soloBoard:'Solo',duoBoard:'Koop',close:'Schließen',loadingBoard:'Rangliste wird geladen …',emptyBoard:'Hier steht noch kein Ergebnis. Starte eine Ranglisten-Runde und aktiviere das Teilen in der Lobby.',unavailableBoard:'Die globale Rangliste ist derzeit nicht verfügbar. Dafür muss der Online-Server mit einer gemeinsamen Datenbank verbunden sein.',rank:'Platz',pilotsBoard:'Piloten',scoreBoard:'Punkte',timeBoard:'Zeit',refreshBoard:'Neu laden'},
    en:{challenge:'Challenges',challengeGoal:'One goal. One run.',challengeDescription:'30 original missions with clear rules. Play solo or together, beat objectives and collect stars.',ownChallenges:'Our own challenges',chooseChallenge:'Choose a challenge',starExplanation:'Stars: complete · no hit · fast (75% of the limit; survival within its limit).',leaderboards:'Leaderboards',rankedRun:'Ranked run',autoFire:'Automatic fire',turnSensitivity:'Turn speed ',localProgress:'Local progress',completed:'Complete',notCompleted:'Not complete',bestTime:'Best time',challengeComplete:'Objective complete',challengeFailed:'Attempt ended',shots:'Shots',stage:'Stage',failure_lives:'Ship lost',failure_time:'Time expired',failure_hit:'Hit taken',failure_ammo:'Shot limit exceeded',railgun:'Railgun',laser:'Laser',shield:'Reflector',boardTitle:'Global leaderboards',boardNote:'Only server-played runs count. Sharing names and results is optional; choose in the lobby before starting. Browser records stay local.',arcadeBoard:'Arcade',challengeBoard:'Challenge',soloBoard:'Solo',duoBoard:'Co-op',close:'Close',loadingBoard:'Loading leaderboard …',emptyBoard:'No results yet. Start a ranked run and enable sharing in the lobby.',unavailableBoard:'The global leaderboard is currently unavailable. The online server needs a shared database.',rank:'Rank',pilotsBoard:'Pilots',scoreBoard:'Score',timeBoard:'Time',refreshBoard:'Refresh'},
    fr:{challenge:'Défis',challengeGoal:'Un objectif. Une tentative.',challengeDescription:'30 missions originales avec des règles claires. En solo ou à deux : atteignez les objectifs et gagnez des étoiles.',ownChallenges:'Défis originaux',chooseChallenge:'Choisir un défi',starExplanation:'Étoiles : réussi · sans dégât · rapide (75% du temps ; survie dans la limite).',leaderboards:'Classements',rankedRun:'Partie classée',autoFire:'Tir automatique',turnSensitivity:'Vitesse de rotation ',localProgress:'Progression locale',completed:'Réussi',notCompleted:'À accomplir',bestTime:'Meilleur temps',challengeComplete:'Objectif atteint',challengeFailed:'Tentative terminée',shots:'Tirs',stage:'Étape',failure_lives:'Vaisseau perdu',failure_time:'Temps écoulé',failure_hit:'Dégât subi',failure_ammo:'Limite de tirs dépassée',railgun:'Railgun',laser:'Laser',shield:'Réflecteur',boardTitle:'Classements mondiaux',boardNote:'Seules les parties sur le serveur comptent. Le partage des noms et résultats est facultatif, à choisir dans le salon avant de démarrer. Les records du navigateur restent locaux.',arcadeBoard:'Arcade',challengeBoard:'Défi',soloBoard:'Solo',duoBoard:'Coop',close:'Fermer',loadingBoard:'Chargement du classement …',emptyBoard:'Aucun résultat. Lancez une partie classée et activez le partage dans le salon.',unavailableBoard:'Le classement mondial est indisponible. Le serveur doit être connecté à une base partagée.',rank:'Rang',pilotsBoard:'Pilotes',scoreBoard:'Points',timeBoard:'Temps',refreshBoard:'Actualiser'},
    es:{challenge:'Desafíos',challengeGoal:'Un objetivo. Un intento.',challengeDescription:'30 misiones propias con reglas claras. Solo o en equipo: cumple objetivos y consigue estrellas.',ownChallenges:'Desafíos propios',chooseChallenge:'Elige un desafío',starExplanation:'Estrellas: completo · sin daño · rápido (75% del límite; supervivencia dentro del límite).',leaderboards:'Clasificaciones',rankedRun:'Partida clasificada',autoFire:'Disparo automático',turnSensitivity:'Velocidad de giro ',localProgress:'Progreso local',completed:'Completado',notCompleted:'Pendiente',bestTime:'Mejor tiempo',challengeComplete:'Objetivo cumplido',challengeFailed:'Intento terminado',shots:'Disparos',stage:'Etapa',failure_lives:'Nave perdida',failure_time:'Tiempo agotado',failure_hit:'Daño recibido',failure_ammo:'Límite de disparos superado',railgun:'Railgun',laser:'Láser',shield:'Reflector',boardTitle:'Clasificaciones globales',boardNote:'Solo cuentan partidas jugadas en el servidor. Compartir nombres y resultados es opcional; se elige en la sala antes de empezar. Los récords del navegador son locales.',arcadeBoard:'Arcade',challengeBoard:'Desafío',soloBoard:'Solo',duoBoard:'Cooperativo',close:'Cerrar',loadingBoard:'Cargando clasificación …',emptyBoard:'Aún no hay resultados. Inicia una partida clasificada y activa compartir en la sala.',unavailableBoard:'La clasificación global no está disponible. El servidor necesita una base de datos compartida.',rank:'Puesto',pilotsBoard:'Pilotos',scoreBoard:'Puntos',timeBoard:'Tiempo',refreshBoard:'Actualizar'}
  });
  for(const [lang,copy] of Object.entries(COMPLETION_COPY))Object.assign(COPY[lang],copy);
  for(const [lang,values] of Object.entries(((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:['★ sammeln','Ziele und Zeit entscheiden. Alle 30 Aufgaben sind eigene Varianten.','Restzeit'],en:['Collect ★','Objectives and time count. All 30 missions are our own variants.','Remaining'],fr:['Gagner ★','Objectifs et temps comptent. Les 30 missions sont originales.','Temps restant'],es:['Consigue ★','Cuentan objetivos y tiempo. Las 30 misiones son propias.','Restante']}))){[COPY[lang].starShort,COPY[lang].challengeNote,COPY[lang].remaining]=values;}
  for(const [lang,label] of Object.entries(((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:'Startschutz',en:'Protected',fr:'Protégé',es:'Protegido'})))COPY[lang].protectedShort=label;
  const COMPLETION_CSS=`
    .neon-salvage-view .hub-game-guide[data-game=salvage]{position:static;inset:auto;max-width:100%;margin:14px 0 0}
    body:has(>.neon-salvage-view) #gameCanvas{display:none!important}
    .neon-salvage-view .ns-challenges{padding:10px 0;max-width:100%;font-size:12px;line-height:1.6}
    .neon-salvage-view .ns-challenges select,.neon-salvage-view .ns-control-settings select{font:inherit;background:var(--paper);color:var(--ink);border:1px solid var(--muted);border-radius:8px;min-height:44px;max-width:100%;width:100%;padding:8px}
    .neon-salvage-view .ns-challenges select:focus-visible,.neon-salvage-view .ns-control-settings select:focus-visible,.neon-salvage-view input:focus-visible{outline:3px solid var(--mint);outline-offset:3px}
    .neon-salvage-view .ns-challenge-total{color:var(--mint);font-weight:700;margin:4px 0 8px}
    .neon-salvage-view .ns-challenge-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:7px;max-height:245px;overflow:auto;padding:4px}.neon-salvage-view .ns-challenge-grid button{min-height:66px;font-size:12px;white-space:pre-line;line-height:1.4;text-align:left;padding:9px}.neon-salvage-view .ns-challenge-grid button:disabled{opacity:.45;cursor:not-allowed}.neon-salvage-view .ns-challenge-grid button[aria-pressed="true"]{border:2px solid var(--mint);background:#125b55}.neon-salvage-view .ns-challenge-grid button[data-completed="true"]{box-shadow:inset 3px 0 #8cf6b4}.neon-salvage-view .ns-challenges select[hidden]{display:none}.neon-salvage-view .ns-challenges small{display:block;color:var(--muted)}
    .neon-salvage-view .ns-challenge-hud{position:absolute;z-index:2;top:99px;left:28px;max-width:calc(100% - 56px);padding:8px 12px;border-left:2px solid #a9e8db;background:#07101ce8;color:#e3fff6;font:12px/1.7 ui-monospace,monospace;white-space:pre-line;pointer-events:none}
    .neon-salvage-view[data-mode=challenge] .cargo-stat{display:none}
    .neon-salvage-view .ns-control-settings{display:grid;gap:10px;margin:16px 0 0;font-size:12px}
    .neon-salvage-view .ns-control-settings label{display:flex;align-items:center;gap:12px;min-height:44px}
    .neon-salvage-view .ns-control-settings input{width:20px;height:20px;accent-color:#65cdb6}
    .neon-salvage-view .ns-control-settings select{width:auto;flex:1}
    .neon-salvage-view .start-row{flex-wrap:wrap;gap:8px}
    .neon-salvage-view .start-row button{min-height:44px;margin:0!important}
    .ns-leaderboard-dialog{box-sizing:border-box;color-scheme:dark;width:min(760px,calc(100vw - 24px));max-height:calc(100dvh - 30px);overflow:auto;padding:24px;background:#101c2b;color:#effbf8;border:1px solid #739798;border-radius:16px;font:14px/1.6 system-ui,sans-serif}
    .ns-leaderboard-dialog::backdrop{background:#010710ca}
    .ns-leaderboard-dialog h2{margin:0 0 8px;font-size:24px}.ns-leaderboard-dialog p{color:#bfd1d7}
    .ns-leaderboard-dialog button,.ns-leaderboard-dialog select{font:inherit;min-height:44px;padding:9px 12px;border:1px solid #739798;border-radius:8px;background:#1b3544;color:#e9fff8;cursor:pointer}
    .ns-leaderboard-dialog button:hover{background:#285866}.ns-leaderboard-dialog button:active{background:#103c41}
    .ns-leaderboard-dialog :is(button,select):focus-visible{outline:3px solid #f6d796;outline-offset:3px}
    .ns-leaderboard-dialog .ns-board-filters{display:flex;flex-wrap:wrap;gap:8px}.ns-leaderboard-dialog select{min-width:0;max-width:100%;flex:1}
    html[data-hub-appearance=light] .ns-leaderboard-dialog{color-scheme:light;background:#f3f7fa;color:#1d3440;border-color:#6a8b96}html[data-hub-appearance=light] .ns-leaderboard-dialog p{color:#405966}html[data-hub-appearance=light] .ns-leaderboard-dialog :is(button,select){background:#e0ecee;color:#163f49;border-color:#638b97}html[data-hub-appearance=light] .ns-leaderboard-dialog button:hover{background:#bcdfe0}html[data-hub-appearance=light] .ns-leaderboard-dialog :is(th,td){border-color:#b2c9cd}
    .ns-leaderboard-dialog table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:13px}.ns-leaderboard-dialog th,.ns-leaderboard-dialog td{padding:10px 5px;border-bottom:1px solid #334b58;text-align:left;overflow-wrap:anywhere}.ns-leaderboard-dialog th:last-child,.ns-leaderboard-dialog td:last-child{text-align:right}.ns-leaderboard-dialog footer{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;margin-top:18px}
    @media(max-width:600px){.neon-salvage-view .ns-challenge-hud{left:12px;top:80px;max-width:calc(100% - 24px);font-size:10px}.ns-leaderboard-dialog{padding:16px}.ns-leaderboard-dialog .ns-board-filters{flex-direction:column}.ns-leaderboard-dialog select{flex:none;width:100%}}
  `;
  let leaderboardDialog=null;
  function openLeaderboard(options={}){
    ensureStyle();leaderboardDialog?.close();
    const language=typeof options.language==='function'?options.language():options.language||'de',t=COMPLETION_COPY[language]||COMPLETION_COPY.de;
    const previous=document.activeElement,dialog=document.createElement('dialog');dialog.className='ns-leaderboard-dialog';dialog.setAttribute('aria-labelledby','ns-board-title');
    const add=(tag,text,parent=dialog)=>{const node=document.createElement(tag);if(text)node.textContent=text;parent.append(node);return node;};
    const heading=add('h2',t.boardTitle);heading.id='ns-board-title';add('p',t.boardNote);
    const filters=add('div','');filters.className='ns-board-filters';
    const select=(label,items)=>{const node=add('select','',filters);node.setAttribute('aria-label',label);for(const [value,text] of items){const option=add('option',text,node);option.value=value;}return node;};
    const mode=select(t.challengeBoard,[['arcade',t.arcadeBoard],['challenge',t.challengeBoard]]);mode.value=options.mode==='challenge'?'challenge':'arcade';
    const players=select(t.pilotsBoard,[['1',t.soloBoard],['2',t.duoBoard]]);players.value=String(options.players===2?2:1);
    const mission=select(t.chooseChallenge,window.NeonSalvageChallenges.catalogue.map(entry=>[entry.id,String(entry.order).padStart(2,'0')+' · '+window.NeonSalvageChallenges.text(entry.title,language)]));mission.value=window.NeonSalvageChallenges.get(options.challengeId)?options.challengeId:'c01';
    const status=add('p','');status.setAttribute('role','status');const table=add('table','');const head=add('thead','',table),headRow=add('tr','',head);for(const label of [t.rank,t.pilotsBoard,t.scoreBoard,t.timeBoard])add('th',label,headRow);const body=add('tbody','',table);
    const footer=add('footer',''),refresh=add('button',t.refreshBoard,footer);refresh.type='button';
    if(options.onRankedRun){const start=add('button',t.rankedRun,footer);start.type='button';start.addEventListener('click',()=>{dialog.close();options.onRankedRun({mode:mode.value,players:Number(players.value),challengeId:mode.value==='challenge'?mission.value:null});});}
    const close=add('button',t.close,footer);close.type='button';close.addEventListener('click',()=>dialog.close());
    let request=null,serial=0;
    async function load(){
      const ticket=++serial;request?.abort();request=new AbortController();const controller=request,timeout=setTimeout(()=>controller.abort(),7000);
      mission.hidden=mode.value!=='challenge';body.replaceChildren();table.hidden=true;status.textContent=t.loadingBoard;
      try{
        let config=window.HubOnlineConfig||{};
        if(!config.serverUrl&&['http:','https:'].includes(location.protocol)){const response=await fetch('/online-config.json',{credentials:'omit',cache:'no-store',signal:controller.signal});if(!response.ok)throw Error();config=await response.json();}
        const source=new URL(config.serverUrl),local=['localhost','127.0.0.1','[::1]'].includes(source.hostname);
        if(!['wss:',...(local&&location.protocol!=='https:'?['ws:']:[])].includes(source.protocol)||source.username||source.password)throw Error();
        source.protocol=source.protocol==='wss:'?'https:':'http:';source.pathname='/social/salvage/leaderboard';source.search='';source.hash='';source.searchParams.set('mode',mode.value);source.searchParams.set('players',players.value);if(mode.value==='challenge')source.searchParams.set('challengeId',mission.value);
        const response=await fetch(source,{credentials:'omit',cache:'no-store',redirect:'error',signal:controller.signal});const data=await response.json();
        if(!response.ok||data.enabled!==true||!Array.isArray(data.entries)||data.entries.length>20)throw Error();if(ticket!==serial)return;
        table.hidden=!data.entries.length;status.textContent=data.entries.length?'':t.emptyBoard;
        for(const entry of data.entries){const row=add('tr','',body);add('td',String(entry.rank),row);add('td',Array.isArray(entry.names)?entry.names.map(n=>String(n).slice(0,24)).join(' + '):'—',row);add('td',String(entry.score),row);add('td',(entry.elapsedMs/1000).toFixed(2)+'s',row);}
      }catch{if(ticket===serial&&dialog.open){status.textContent=t.unavailableBoard;table.hidden=true;}}
      finally{clearTimeout(timeout);}
    }
    for(const node of [mode,players,mission,refresh])node.addEventListener(node===refresh?'click':'change',load);
    let boardFrame=0,previousButtons=[],blocked=true;
    function pollBoard(){if(!dialog.open)return;const pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p&&p.connected!==false);if(pad){const pressed=pad.buttons.map(b=>!!b.pressed||b.value>.45),held=pressed.some(Boolean)||pad.axes.some(a=>Math.abs(a)>.25);if(blocked){if(!held)blocked=false;}else{const edge=i=>pressed[i]&&!previousButtons[i],nodes=[...dialog.querySelectorAll('button,select')].filter(n=>!n.hidden&&!n.disabled),active=document.activeElement;if(edge(1)){dialog.close();return;}if(active?.tagName==='SELECT'&&(edge(14)||edge(15))){active.selectedIndex=(active.selectedIndex+(edge(14)?-1:1)+active.options.length)%active.options.length;active.dispatchEvent(new Event('change'));}else if(edge(12)||edge(13)){nodes[(Math.max(0,nodes.indexOf(active))+(edge(12)?-1:1)+nodes.length)%nodes.length]?.focus();}else if(edge(0)){if(active?.tagName==='SELECT'){active.selectedIndex=(active.selectedIndex+1)%active.options.length;active.dispatchEvent(new Event('change'));}else active?.click();}}previousButtons=pressed;}boardFrame=requestAnimationFrame(pollBoard);}
    dialog.addEventListener('cancel',event=>{event.preventDefault();dialog.close();});
    dialog.addEventListener('close',()=>{cancelAnimationFrame(boardFrame);serial++;request?.abort();dialog.remove();if(leaderboardDialog===dialog)leaderboardDialog=null;if(previous?.isConnected)previous.focus({preventScroll:true});},{once:true});
    document.body.append(dialog);leaderboardDialog=dialog;dialog.showModal();close.focus();boardFrame=requestAnimationFrame(pollBoard);load();return {close:()=>dialog.close(),host:dialog};
  }
  let current=null;
  function ensureStyle(){
    if(document.getElementById(STYLE_ID)) return;
    const style=document.createElement('style');
    style.id=STYLE_ID;
    style.textContent=CSS+THEME_CSS+COMPLETION_CSS+`
      .neon-salvage-view{--ns-header-height:66px}
      .neon-salvage-view [data-ns=hud]:before{content:'';position:absolute;inset:-22px -30px -18px;z-index:-1;background:linear-gradient(180deg,#050a12c7,#050a1270 66%,#050a1200)}
      .neon-salvage-view [data-ns=toast]{text-shadow:0 1px 6px #020611,0 0 3px #020611}
      .neon-salvage-view[data-touch=true] .keys{display:none}
      .neon-salvage-view[data-touch=true] [data-ns=field]{height:calc(100dvh - var(--ns-header-height) - 102px)}
      .neon-salvage-view[data-touch=true][data-phase=menu] [data-ns=field],.neon-salvage-view[data-touch=true][data-phase=over] [data-ns=field]{height:calc(100dvh - var(--ns-header-height))}
      .neon-salvage-view[data-touch=true] .ns-touch:not([hidden]){display:flex}
      .neon-salvage-view .dialog-backdrop{display:flex;align-items:safe center;justify-content:center;overflow:auto}
      .neon-salvage-view .dialog{max-height:100%;overflow-y:auto;overscroll-behavior:contain;flex-shrink:0}
      .neon-salvage-view .ns-nova{position:absolute;right:18px;bottom:67px;z-index:2;min-width:84px;min-height:58px;padding:8px 10px;white-space:pre-line;font:700 11px/1.6 ui-monospace,monospace;letter-spacing:.06em;color:#d9fff1;background:#113c3eec;border-color:#83dfca;overflow:hidden;box-shadow:0 0 20px #5ad9c318;touch-action:manipulation}
      .neon-salvage-view .ns-nova:after{content:'';position:absolute;bottom:0;left:0;height:3px;width:calc(var(--ns-charge,1)*100%);background:#a1fbea}
      .neon-salvage-view .ns-nova:disabled{opacity:.6;box-shadow:none;cursor:default}
      .neon-salvage-view .ns-modes{display:flex;flex-basis:100%;gap:8px}
      .neon-salvage-view .ns-modes button{min-height:44px;font-size:12px;padding:8px 12px;flex:1;min-width:0}
      .neon-salvage-view .ns-modes button[aria-pressed=true]{background:#24695e;border-color:#9ae5ce;color:#f3fff9}
      html[data-hub-appearance=light] .neon-salvage-view .ns-modes button{background:#e2eded;color:#24494b;border-color:#8ba7aa}
      html[data-hub-appearance=light] .neon-salvage-view .ns-modes button[aria-pressed=true]{background:#196f61;color:#fff}
      .neon-salvage-view[data-mode=survival] .cargo-stat{display:none}
      .neon-salvage-view .ns-player-select{margin-top:8px}
      .neon-salvage-view .ns-duo-help,.neon-salvage-view .ns-pad-help{font-size:11px;line-height:1.8;white-space:pre-line;color:#abcacb;margin:12px 0 0}
      .neon-salvage-view .ns-record{font:12px/1.7 ui-monospace,monospace;color:#b8d7cf;margin:14px 0 2px}
      .neon-salvage-view .ns-device-note{font:12px/1.6 ui-monospace,monospace;color:#f2d39b;margin-top:8px}
      .neon-salvage-view .ns-duo-hud{display:flex;gap:12px;position:absolute;z-index:2;left:22px;bottom:57px;pointer-events:none}
      .neon-salvage-view .ns-pilot{border-left:3px solid #8ce9d6;padding:7px 11px;background:#09131ee8;font:11px/1.7 ui-monospace,monospace;color:#d9fff3;white-space:pre-line}
      .neon-salvage-view .ns-pilot[data-ns-pilot="2"]{border-color:#ffa8cf;color:#ffd4e8}
      .neon-salvage-view .ns-pilot[data-alive=false]{opacity:.7}
      .neon-salvage-view .ns-duo-keys{display:none}
      .neon-salvage-view[data-players="2"] .keys>span{display:none}
      .neon-salvage-view[data-players="2"] .keys>.ns-duo-keys{display:inline;font-size:11px}
      .neon-salvage-view[data-players="2"] .help dl{display:none}
      .neon-salvage-view[data-network=true] .keys>span{display:inline}
      .neon-salvage-view[data-network=true] .keys>.ns-duo-keys{display:none}
      .neon-salvage-view[data-network=true] [data-ns=space]{object-fit:contain;background:#040710}
      .neon-salvage-view[data-network=true] .ns-duo-hud{bottom:110px}
      .neon-salvage-view[data-network=true][data-touch=true] [data-ns=field]{height:calc(100dvh - var(--ns-header-height) - 102px)}
      html[data-hub-appearance=light] .neon-salvage-view .ns-record,html[data-hub-appearance=light] .neon-salvage-view .ns-duo-help,html[data-hub-appearance=light] .neon-salvage-view .ns-pad-help{color:#365e62}
      @media(max-width:760px){.neon-salvage-view[data-players="2"] [data-ns=field],.neon-salvage-view[data-touch=true][data-players="2"] [data-ns=field]{height:calc(100dvh - var(--ns-header-height))}.neon-salvage-view .ns-duo-hud{left:12px;bottom:54px;gap:6px}.neon-salvage-view .ns-pilot{font-size:10px;padding:5px 7px}}
      @media(max-width:420px){.neon-salvage-view .ns-nova{right:12px;bottom:58px;min-width:70px;min-height:54px;font-size:10px}}
      @media(max-width:760px){.neon-salvage-view{--ns-header-height:58px}}
      @media(pointer:coarse) and (min-width:761px){.neon-salvage-view .topbar button{min-height:44px}.neon-salvage-view .prototype{display:none}}
      .neon-salvage-view[data-network=true][data-players="2"][data-touch=true] [data-ns=field]{height:calc(100dvh - var(--ns-header-height) - 102px)}
    `;
    style.textContent+=`
      .neon-salvage-view button{border-radius:12px;background:linear-gradient(165deg,#203443,#101d2b);box-shadow:inset 0 1px 0 #e3faff0b,0 3px 10px #0002;transition:background-color .16s,border-color .16s,box-shadow .16s}
      .neon-salvage-view button:hover{box-shadow:inset 0 1px 0 #e3faff12,0 4px 16px #0003}
      .neon-salvage-view button.primary{background:linear-gradient(120deg,#c2ffed,#8ce9d6 55%,#65cbbf);box-shadow:inset 0 1px 0 #ffffff80,0 5px 24px #54d6c321}
      .neon-salvage-view .topbar{background:linear-gradient(110deg,#101e2b,#090f1b 65%);box-shadow:0 2px 18px #0003}
      .neon-salvage-view .topbar button{border-radius:9px}
      .neon-salvage-view .menu-card{border:1px solid #a6d8e32b;border-radius:24px;background:radial-gradient(ellipse at 0 0,#77dbce10,transparent 65%),linear-gradient(145deg,#172334ed,#0a1222ed);padding:24px;box-shadow:inset 0 1px 0 #e3faff0c,0 20px 60px #0004}
      .neon-salvage-view .menu-layer h1{font-size:clamp(45px,5.2vw,72px);text-shadow:0 2px 18px #6cd9cc16}
      .neon-salvage-view .dialog{border-radius:24px;border-color:#8ac5cf54;background:radial-gradient(ellipse at 0 0,#88e6d616,transparent 65%),linear-gradient(145deg,#172638fa,#0b1323fa);box-shadow:inset 0 1px 0 #e3faff16,0 24px 80px #0007}
      .neon-salvage-view [data-ns=hud]>div{border:1px solid #9fc9de26;border-radius:14px;background:linear-gradient(145deg,#172939d9,#0a1423d9);box-shadow:inset 0 1px 0 #d9faff0c,0 5px 18px #0002;padding:8px 12px}
      .neon-salvage-view [data-ns=hud]{gap:12px}
      .neon-salvage-view [data-ns=weapon],.neon-salvage-view .ns-nova,.neon-salvage-view .ns-pilot{border-radius:12px;background-image:linear-gradient(150deg,#b0f5e70d,#09142130);box-shadow:inset 0 1px 0 #e6fff512,0 5px 20px #0003}
      .neon-salvage-view .ns-modes button[aria-pressed=true]{background:linear-gradient(135deg,#317e70,#1a4f4c);box-shadow:inset 0 1px 0 #b0fff526,0 2px 12px #55d7bf12}
      .neon-salvage-view .ns-challenges,.neon-salvage-view .ns-challenge-grid button,.neon-salvage-view .ns-control-settings select{border-radius:10px}
      .neon-salvage-view .ns-touch,.neon-salvage-view .keys{background:linear-gradient(180deg,#111e2b,#080e18)}
      .neon-salvage-view .ns-touch button{border-radius:14px}
      html[data-hub-appearance=light] .neon-salvage-view .menu-card{background:linear-gradient(145deg,#fffffff5,#e7f0f2ed);border-color:#89a7b95c;box-shadow:inset 0 1px 0 #fff,0 16px 50px #18333c16}
      html[data-hub-appearance=light] .neon-salvage-view .dialog{background:linear-gradient(145deg,#fff,#e4eff1)}
      html[data-hub-appearance=light] .neon-salvage-view .menu-card button:not(.primary):not([aria-pressed=true]),html[data-hub-appearance=light] .neon-salvage-view .dialog button:not(.primary){background:linear-gradient(165deg,#fff,#e3eef0);color:#102431;border-color:#6c91a345}
      html[data-hub-appearance=light] .neon-salvage-view .menu-card button:not(.primary):not([aria-pressed=true]):hover,html[data-hub-appearance=light] .neon-salvage-view .dialog button:not(.primary):hover{background:#d3e7e5}
      html[data-hub-appearance=light] .neon-salvage-view .menu-layer button.primary,html[data-hub-appearance=light] .neon-salvage-view .dialog button.primary{background:linear-gradient(125deg,#217f6e,#145b52);color:#f4fffd}
      @media(max-width:760px){.neon-salvage-view .menu-card{padding:18px;border-radius:20px}.neon-salvage-view [data-ns=hud]{gap:6px;left:10px;right:10px}.neon-salvage-view [data-ns=hud]>div{padding:6px 7px;border-radius:11px;min-width:0}.neon-salvage-view .menu-layer h1{font-size:clamp(44px,12vw,62px)}}
      @media(max-height:590px){.neon-salvage-view .menu-card{padding:16px}.neon-salvage-view .menu-layer h1{font-size:42px}}
      @media(prefers-reduced-motion:reduce){.neon-salvage-view button{transition:none}}
    `;
    document.head.appendChild(style);
  }
  function open(options={}){
    if(!window.NeonSalvage?.Model) throw new Error('Neon Salvage model is not loaded.');
    if(!window.NeonBackdrop) throw new Error('Neon Salvage backdrop is not loaded.');
    if(current && !current.closed) current.exit();
    ensureStyle();
    const host=document.createElement('section');
    host.className='neon-salvage-view';
    host.dataset.phase='menu';
    host.setAttribute('role','application');
    host.setAttribute('aria-label','Neon Salvage');
    host.innerHTML=MARKUP;
    document.body.appendChild(host);
    const oldDocumentOverflow=document.documentElement.style.overflow;
    const oldBodyOverflow=document.body.style.overflow;
    document.documentElement.style.overflow='hidden';
    document.body.style.overflow='hidden';
    const listeners=[];
    const listen=(target,type,handler,settings)=>{
      target.addEventListener(type,handler,settings);
      listeners.push(()=>target.removeEventListener(type,handler,settings));
    };
    let closed=false;
    let roundReported=false;
    let view;
  'use strict';
  const { Model, delta } = window.NeonSalvage;
  const Challenges=window.NeonSalvageChallenges;
  let challengeProgress=Challenges.normalizeProgress(options.challengeProgress);
  let autoFire=options.preferences?.autoFire===true,turnSensitivity=[.8,1,1.2].includes(options.preferences?.turnSensitivity)?options.preferences.turnSensitivity:1;
  const challengeSnapshot=()=>isOnline?model.challenge:Challenges.snapshot(model);
  const ct=value=>Challenges.text(value,host.lang);
  const persistControls=()=>options.onPreferences?.({autoFire,turnSensitivity});
  const isOnline=!!options.online,onlineSlot=options.online?.slot===1?1:0;let onlineRoomPlayers=[];
  const onlineActive=()=>isOnline&&host.style.display!=='none'&&!host.hidden&&model.phase==='playing';
  host.dataset.network=String(isOnline);
  const $ = id => host.querySelector(`[data-ns="${id}"]`);
  $('guide').classList.add('hub-menu-guide');
  $('guide').dataset.hubGuideGame='salvage';
  const languageCode=()=>typeof options.language==='function'?options.language():options.language||'de';
  const language=()=>COPY[languageCode()]||COPY.en;
  const tr=(key,values={})=>String(language()[key]??(COMBAT_COPY[languageCode()]||COMBAT_COPY.en)[key]??COPY.de[key]??key).replace(/\{(\w+)\}/g,(_,name)=>values[name]??'');
  const countLabel=(count,singular,plural)=>`${count} ${tr(count===1?singular:plural)}`;
  const elapsedTime=()=>`${Math.floor(model.time/60)}:${String(Math.floor(model.time%60)).padStart(2,'0')}`;
  const records={survival:Math.max(0,Number(options.records?.survival)||0),salvage:Math.max(0,Number(options.records?.salvage)||0),duo:Math.max(0,Number(options.records?.duo)||0)};
  const recordKey=()=>selectedPlayers===2?'duo':selectedMode;
  const roundSummary=()=>`${model.score} ${tr('points')} · ${countLabel(model.kills||0,'asteroid','asteroids')}${model.ufokills?' · '+model.ufokills+' UFO':''} · ${model.mode!=='salvage'?elapsedTime()+' · '+tr('wave',{wave:model.wave}):countLabel(model.deliveries,'delivery','deliveries')}.`;
  let uiLanguage=null;
  function localizeUi(){
    const copy=language();
    if(uiLanguage===copy)return;
    uiLanguage=copy;
    host.lang=languageCode();
    host.querySelector('.ns-wordmark').setAttribute('aria-label',tr('menuLabel'));
    host.querySelector('.topbar nav').setAttribute('aria-label',tr('nav'));
    host.querySelector('.prototype').textContent=isOnline?'ONLINE · P'+(onlineSlot+1):tr('arcade');
    host.querySelector('.menu-card .eyebrow').textContent=tr('eyebrow');
    host.querySelector('.goal').textContent=tr(selectedMode==='challenge'?'challengeGoal':selectedPlayers===2?'duoGoal':selectedMode==='survival'?'survivalGoal':'goal');
    host.querySelector('.goal').style.whiteSpace='pre-line';
    host.querySelector('.description').textContent=tr(selectedMode==='challenge'?'challengeDescription':selectedPlayers===2?'duoDescription':selectedMode==='survival'?'survivalDescription':'description');
    for(const [i,key] of (selectedMode==='challenge'?['ownChallenges','time','starShort']:selectedMode==='survival'?['endless','oneHit','buffs']:['seconds','shields','combos']).entries())host.querySelectorAll('.round-note span')[i].textContent=tr(key);
    modeBar.setAttribute('aria-label',tr('mode'));
    for(const [mode,button] of Object.entries(modeButtons)){button.textContent=tr(mode);button.setAttribute('aria-pressed',String(mode===selectedMode));button.disabled=!!options.sharedChallenge&&mode!=='challenge';}
    playerBar.hidden=selectedMode==='salvage';playerBar.setAttribute('aria-label',tr('pilots'));
    for(const [players,button] of Object.entries(playerButtons)){button.textContent=tr(players==='2'?'duo':'solo');button.setAttribute('aria-pressed',String(Number(players)===selectedPlayers));button.disabled=!!options.sharedChallenge&&Number(players)!==1;}
    duoHelp.textContent=tr('duoControls');duoHelp.hidden=selectedPlayers!==2;
    padHelp.textContent=tr('padControls');
    deviceNote.textContent=tr('duoTouch');deviceNote.hidden=selectedPlayers!==2||!smallScreen.matches;
    updateRecord();renderChallenges();
    boardButton.textContent=tr('leaderboards');rankedButton.textContent=tr('rankedRun');rankedButton.hidden=true;
    autoLabel.lastChild.textContent=tr('autoFire');autoInput.checked=autoFire;turnLabel.firstChild.textContent=tr('turnSensitivity');
    $('start').firstChild.nodeValue=tr('start')+' ';
    onlineButton.textContent=tr('onlineDuo');
    host.querySelector('.help summary').textContent=tr('help');
    for(const [i,key] of ['turn','thrustHelp','brakeHelp','fireHelp','magnetHelp','shoot','pause'].entries())host.querySelectorAll('.help dd')[i].textContent=tr(key);
    host.querySelectorAll('.help dt')[5].textContent=tr('mouse');
    const spaceKey=host.querySelectorAll('.help dt')[4].querySelector('kbd');
    if(spaceKey)spaceKey.textContent=tr('space');
    host.querySelectorAll('.help dl>div')[4].hidden=selectedMode!=='salvage';
    host.querySelector('.help .ns-nova-help dd').textContent=tr('novaAction');
    host.querySelector('.prototype-note').textContent=tr(selectedMode==='challenge'?'challengeNote':selectedPlayers===2?'duoNote':selectedMode==='survival'?'survivalNote':'combatGoal');
    novaButton.setAttribute('aria-label',tr('novaLabel'));
    novaButton.title=tr('novaHelp');
    host.querySelector('.scene-caption').lastChild.nodeValue=tr(selectedMode==='challenge'?'ownChallenges':selectedPlayers===2?'duoSector':selectedMode==='survival'?'sector':'caption');
    for(const key of ['guide','exit','resume','restart','back'])$(key).textContent=tr(key);
    for(const [key,label] of [['score','score'],['cargo','cargo'],['time','time'],['lives','lives']])$(key).previousElementSibling.textContent=tr(label);
    if(selectedMode!=='salvage'){$('time').previousElementSibling.textContent=tr(selectedMode==='challenge'?'remaining':'elapsed');$('lives').previousElementSibling.textContent=tr(selectedPlayers===2?'team':'protection');}
    $('space').setAttribute('aria-label',isOnline?'Neon Salvage · Online · P'+(onlineSlot+1)+' · '+tr('survivalCanvas'):tr(selectedPlayers===2?'duoCanvas':selectedMode!=='salvage'?'survivalCanvas':'canvas'));
    touch.setAttribute('aria-label',tr('touch'));
    for(const button of touch.querySelectorAll('button')){
      const action=button.dataset.action;
      button.replaceChildren(document.createTextNode(tr(action)));
      if(action==='magnet'||action==='fire'){
        const small=document.createElement('small');small.textContent=tr('hold');
        button.append(document.createElement('br'),small);
      }
      button.setAttribute('aria-label',tr(action==='left'?'leftLabel':action==='right'?'rightLabel':action));
    }
    const footer=host.querySelectorAll('.keys>span');
    for(const [i,key] of ['turnFooter','thrust','brakeFooter','fire','magnet'].entries())footer[i].lastChild.nodeValue=' '+tr(key);
    footer[4].querySelector('kbd').textContent=tr('space');
    footer[4].hidden=selectedMode!=='salvage';
    footer[5].lastChild.nodeValue=' '+tr('nova');
    duoFooter.textContent=tr('duoControls').replace('\n','   ·   ');
  }
  const canvas = $('space');
  const ctx = canvas.getContext('2d', { alpha: false });
  const field = $('field');
  const novaButton=document.createElement('button');
  novaButton.type='button';novaButton.className='ns-nova';novaButton.dataset.ns='nova';novaButton.hidden=true;
  field.appendChild(novaButton);
  const modeBar=document.createElement('div');modeBar.className='ns-modes';modeBar.setAttribute('role','group');
  const modeButtons={};
  for(const mode of ['survival','challenge','salvage']){const button=document.createElement('button');button.type='button';button.dataset.nsMode=mode;modeButtons[mode]=button;modeBar.appendChild(button);button.addEventListener('click',()=>chooseMode(mode));}
  host.querySelector('.round-note').appendChild(modeBar);
  const playerBar=document.createElement('div');playerBar.className='ns-modes ns-player-select';playerBar.setAttribute('role','group');
  const playerButtons={};
  for(const players of [1,2]){const button=document.createElement('button');button.type='button';button.dataset.nsPlayers=String(players);playerButtons[players]=button;playerBar.appendChild(button);button.addEventListener('click',()=>choosePlayers(players));}
  host.querySelector('.round-note').appendChild(playerBar);
  const onlineButton=document.createElement('button');onlineButton.type='button';onlineButton.dataset.ns='online';onlineButton.style.marginLeft='8px';onlineButton.hidden=typeof options.onOnline!=='function';
  $('start').after(onlineButton);
  onlineButton.addEventListener('click',()=>{if(model.phase==='menu')options.onOnline?.({salvagePlayers:2,salvageMode:selectedMode==='challenge'?'challenge':'arcade',challengeId:selectedMode==='challenge'?selectedChallenge:null});});
  const boardButton=document.createElement('button');boardButton.type='button';boardButton.dataset.ns='leaderboards';onlineButton.after(boardButton);
  const rankedButton=document.createElement('button');rankedButton.type='button';rankedButton.dataset.ns='ranked';boardButton.after(rankedButton);
  const rankedRun=(choice={})=>options.onOnline?.({salvagePlayers:[1,2].includes(choice.players)?choice.players:selectedPlayers,salvageMode:choice.mode==='arcade'?'arcade':choice.mode==='challenge'?'challenge':selectedMode==='challenge'?'challenge':'arcade',challengeId:choice.mode==='arcade'?null:choice.challengeId|| (selectedMode==='challenge'?selectedChallenge:null),ranked:true});
  rankedButton.hidden=true;rankedButton.addEventListener('click',rankedRun);
  boardButton.addEventListener('click',()=>window.HubRankings?window.HubRankings.open('salvage',{mode:selectedMode,players:selectedPlayers,challengeId:selectedMode==='challenge'?selectedChallenge:null}):openLeaderboard({language:()=>host.lang,mode:selectedMode==='challenge'?'challenge':'arcade',players:selectedPlayers,challengeId:selectedChallenge,onRankedRun:rankedRun}));
  const challengeBox=document.createElement('section');challengeBox.className='ns-challenges';challengeBox.dataset.ns='challenges';host.querySelector('.round-note').after(challengeBox);
  const challengeHeading=document.createElement('p');challengeHeading.className='ns-challenge-total';challengeBox.append(challengeHeading);
  const challengeSelect=document.createElement('select');challengeSelect.dataset.ns='challenge-select';challengeSelect.hidden=true;challengeBox.append(challengeSelect);
  const challengeGrid=document.createElement('div');challengeGrid.className='ns-challenge-grid';challengeBox.append(challengeGrid);
  const nextChallenge=document.createElement('button');nextChallenge.type='button';nextChallenge.dataset.ns='next';nextChallenge.hidden=true;$('restart').before(nextChallenge);
  if(options.sharedChallenge)nextChallenge.style.display='none';nextChallenge.addEventListener('click',()=>{if(options.sharedChallenge)return;const next=Challenges.nextId(selectedChallenge);if(!next||!Challenges.isUnlocked(challengeProgress,next,selectedPlayers))return;selectedChallenge=next;model=makeModel();start();});
  for(const entry of Challenges.catalogue){const option=document.createElement('option');option.value=entry.id;challengeSelect.append(option);}
  const challengeDetail=document.createElement('p');challengeDetail.className='ns-challenge-detail';challengeBox.append(challengeDetail);
  const starExplanation=document.createElement('small');challengeBox.append(starExplanation);
  challengeSelect.disabled=!!options.sharedChallenge;challengeSelect.addEventListener('change',()=>{if(options.sharedChallenge){challengeSelect.value='c01';return;}if(model.phase!=='menu'||!Challenges.isUnlocked(challengeProgress,challengeSelect.value,selectedPlayers))return;selectedChallenge=challengeSelect.value;model=makeModel();uiLanguage=null;syncPhase();draw();});
  const arsenalLegend=document.createElement('details');arsenalLegend.className='ns-arsenal-legend';const legendTitle=document.createElement('summary');legendTitle.textContent='Waffen & Power-ups';arsenalLegend.append(legendTitle);host.querySelector('.help').append(arsenalLegend);
  for(const [type,description]of [['spread','Streuschuss · breiter Fächer'],['burst','Impuls · radiale Explosion'],['rapid','Schnellfeuer · kurze Schussfolge'],['railgun','Railgun · durchdringender Schuss'],['laser','Laser · aufgeladener Strahl'],['shield','Reflektor · schützt und wirft Schüsse zurück'],['singularity','Singularität · zieht Asteroiden an']]){const row=document.createElement('div');row.textContent=description;const c=document.createElement('canvas');c.width=56;c.height=56;c.style.cssText='width:28px;height:28px;vertical-align:middle;margin:4px 8px';c.setAttribute('aria-hidden','true');row.prepend(c);arsenalLegend.append(row);const g=c.getContext('2d');g.translate(28,28);g.scale(2,2);window.NeonSalvageArsenalArt?.drawPickup(g,type,0,{r:12,quiet:true});}
  const challengeHud=document.createElement('div');challengeHud.className='ns-challenge-hud';challengeHud.dataset.ns='challenge-hud';challengeHud.setAttribute('aria-live','off');field.append(challengeHud);
  const controlsSettings=document.createElement('div');controlsSettings.className='ns-control-settings';host.querySelector('.help').append(controlsSettings);
  const autoLabel=document.createElement('label'),autoInput=document.createElement('input');autoInput.type='checkbox';autoInput.dataset.ns='autofire';autoLabel.append(autoInput,document.createTextNode(''));controlsSettings.append(autoLabel);
  autoInput.addEventListener('change',()=>{autoFire=autoInput.checked;persistControls();});
  const turnLabel=document.createElement('label');turnLabel.append(document.createTextNode(''));const turnSelect=document.createElement('select');turnSelect.dataset.ns='sensitivity';for(const value of [.8,1,1.2]){const option=document.createElement('option');option.value=String(value);option.textContent=Math.round(value*100)+'%';turnSelect.append(option);}turnSelect.value=String(turnSensitivity);turnLabel.append(turnSelect);controlsSettings.append(turnLabel);
  turnSelect.addEventListener('change',()=>{turnSensitivity=Number(turnSelect.value);persistControls();});
  const duoHelp=document.createElement('p');duoHelp.className='ns-duo-help';host.querySelector('.help').appendChild(duoHelp);
  const padHelp=document.createElement('p');padHelp.className='ns-pad-help';host.querySelector('.help').appendChild(padHelp);
  const deviceNote=document.createElement('p');deviceNote.className='ns-device-note';host.querySelector('.round-note').after(deviceNote);
  const record=document.createElement('p');record.className='ns-record';record.dataset.ns='record';host.querySelector('.prototype-note').before(record);
  const duoHud=document.createElement('div');duoHud.className='ns-duo-hud';duoHud.dataset.ns='duo-hud';duoHud.hidden=true;
  for(const player of [1,2]){const pilot=document.createElement('div');pilot.className='ns-pilot';pilot.dataset.nsPilot=String(player);duoHud.appendChild(pilot);}field.appendChild(duoHud);
  const novaHelp=document.createElement('div');novaHelp.className='ns-nova-help';
  novaHelp.innerHTML='<dt><kbd>Q</kbd> / <kbd>Shift</kbd></dt><dd></dd>';
  host.querySelector('.help dl').appendChild(novaHelp);
  const novaFooter=document.createElement('span');novaFooter.innerHTML='<kbd>Q</kbd> / <kbd>Shift</kbd> Nova';
  host.querySelector('.keys').appendChild(novaFooter);
  const duoFooter=document.createElement('span');duoFooter.className='ns-duo-keys';host.querySelector('.keys').appendChild(duoFooter);
  const touch = host.querySelector('.ns-touch');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const smallScreen = matchMedia('(max-width: 760px), (pointer: coarse)');
  host.dataset.touch=String(smallScreen.matches);
  function motionLimited() {
    if(reducedMotion.matches) return true;
    try { return typeof options.motion==='function' && !options.motion(); } catch { return false; }
  }
  const TAU = Math.PI * 2;
  const colors = { mint: '#8ce9d6', gold: '#efca88', ice: '#d8e1ff', red: '#ff9fac' };
  const keys = new Set();
  const pointers = new Map();
  let w = 1280, h = 640, dpr = 1;
  let selectedMode=options.sharedChallenge?'challenge':'survival',selectedPlayers=isOnline?(options.online?.players===1?1:2):1,selectedChallenge=Challenges.get(options.challengeId)?options.challengeId:'c01';
  const makeModel=()=>{
    const fixed=options.sharedChallenge?window.HubUnlocks.challenges['salvage-c01-v1']:null;
    const m=Object.assign(new Model({width:fixed?1280:w,height:fixed?640:h,random:fixed?window.HubUnlocks.random(fixed.seed):options.random,mode:selectedMode,players:selectedPlayers,challengeId:selectedMode==='challenge'?selectedChallenge:null}),{sharedChallenge:options.sharedChallenge||null});
    if(fixed){const start=m.start;m.start=function(...args){this.random=window.HubUnlocks.random(fixed.seed);return start.apply(this,args);};}
    return m;
  };
  if(options.sharedChallenge){host.dataset.fixedChallenge='true';canvas.style.objectFit='contain';canvas.style.background='#040710';}
  let model = makeModel();
  let backdrop = null, foregroundSky = null, backgroundQuiet = null, backgroundSmallScreen = null;
  const skyThemes=['violet','blue','teal','rose'];
  let skyThemeIndex=Math.floor(Math.random()*skyThemes.length),skySeed=Math.floor(Math.random()*0x100000000),skyRounds=0;
  let particles = [], ripples = [], labels = [], glows = [], shards = [];
  let travelX = 0, travelY = 0;
  let frameId = 0, lastTime = 0, engineTime = 0, exhaustTime = 0;
  let shake = 0, flash = 0, toastUntil = 0, dockingPulse = 0, muzzle = 0;
  let fireQueued = false, novaQueued = false, fire2Queued=false,nova2Queued=false;
  let muzzle2=0,exhaust2Time=0;
  const combatFx=window.NeonSalvageEffects?.create();
  const hasExternalSound = typeof options.onSound === 'function';
  let soundEnabled = !hasExternalSound && options.soundEnabled === true, audio = null;
  let controls = { turn: 0, thrust: 0, brake: false, magnet: false, fire: false, nova:false };
  const idleControls=()=>({turn:0,thrust:0,brake:false,magnet:false,fire:false,nova:false});
  let controls2=idleControls(),padInputs=[idleControls(),idleControls()],padFrame=0;
  const padSlots=[null,null],padPrevious=[[],[]],padBlocked=[true,true],padUsed=[false,false];
  let onlineRound='',onlineEventId=0,onlineInputAt=0,onlinePrevious=null,onlineLatest=null,onlineReceived=0;

  function seeded(seed) {
    return () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  // Keep one composition through pauses and resizing; new rounds choose a new sector.
  function makeBackground() {
    backgroundQuiet=motionLimited();backgroundSmallScreen=smallScreen.matches;
    backdrop = new window.NeonBackdrop(w,h,backgroundSmallScreen?1:dpr,{seed:skySeed,theme:skyThemes[skyThemeIndex]});
    host.dataset.skyTheme=backdrop.theme||skyThemes[skyThemeIndex];
    host.dataset.skySeed=String(skySeed);
    // Static stars share the existing sky cache; only moving stars need a plane.
    // Small devices keep both background surfaces at density 1, even online.
    foregroundSky=backgroundQuiet?null:document.createElement('canvas');
    const sw=w+160,sh=h+160,density=backgroundSmallScreen?1:Math.min(1.5,dpr);
    if(foregroundSky){foregroundSky.width=Math.ceil(sw*density);foregroundSky.height=Math.ceil(sh*density);}
    const c=(foregroundSky||backdrop.sky).getContext('2d'),random=seeded(skySeed^0x51a7c0de);
    c.save();
    if(foregroundSky)c.setTransform(density,0,0,density,0,0);
    else {c.setTransform(backdrop.dpr,0,0,backdrop.dpr,0,0);c.translate(-30,-30);}
    const starColors=['#def6ff','#a9f4e5',backdrop.palette.star,'#ffe0ae'];
    const count=Math.min(85,Math.ceil(sw*sh/16000));
    for(let i=0;i<count;i++){
      const x=random()*sw,y=random()*sh,r=.6+random()*.65;
      c.globalAlpha=.25+random()*.35;c.fillStyle=starColors[i%4];
      c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
      if(i%9===0){c.globalAlpha=.17;c.drawImage(lightSprite('ice'),x-6,y-6,12,12);}
    }
    c.restore();
  }

  // Small reusable light/material sprites avoid blur and gradient allocation in
  // particle, cargo and asteroid loops. All randomness is local decoration.
  const lightSprites=new Map(),materialSprites=new Map();
  function lightSprite(tone='mint'){
    if(lightSprites.has(tone))return lightSprites.get(tone);
    const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
    const c=canvas.getContext('2d'),color={mint:'#8ce9d6',pink:'#ffa8cf',ice:'#c9d5ff',gold:'#efca88',violet:'#c99af5'}[tone]||'#c9d5ff';
    const gradient=c.createRadialGradient(32,32,0,32,32,32);
    gradient.addColorStop(0,color+'a0');gradient.addColorStop(.15,color+'65');
    gradient.addColorStop(.42,color+'24');gradient.addColorStop(1,color+'00');
    c.fillStyle=gradient;c.fillRect(0,0,64,64);lightSprites.set(tone,canvas);return canvas;
  }
  function rockMaterial(explosive){
    const theme=backdrop?.theme||'violet',rockColor=backdrop?.palette?.rock||'#b5a6eb';
    const key=theme+(explosive?'-ember':'-rock');
    if(materialSprites.has(key))return materialSprites.get(key);
    const canvas=document.createElement('canvas');canvas.width=canvas.height=160;
    const c=canvas.getContext('2d'),g=c.createLinearGradient(14,9,140,151);
    g.addColorStop(0,explosive?'#a17b69':'#818297');g.addColorStop(.27,explosive?'#62505a':'#515264');
    g.addColorStop(.58,explosive?'#302637':'#292b40');g.addColorStop(1,'#0b1122');
    c.fillStyle=g;c.fillRect(0,0,160,160);
    const light=c.createRadialGradient(40,25,2,50,45,140);
    light.addColorStop(0,rockColor+'38');light.addColorStop(1,rockColor+'00');
    c.fillStyle=light;c.fillRect(0,0,160,160);
    const random=seeded(0x7a57e);
    for(let i=0;i<300;i++){
      const x=random()*160,y=random()*160,size=.5+random()*1.5;
      c.fillStyle=i%3?'#e8e9ff0b':'#05091938';c.fillRect(x,y,size,size);
    }
    // Older WebViews retain the clipped image path if pattern transforms are absent.
    let pattern=ctx.createPattern(canvas,'no-repeat');
    if(pattern&&typeof pattern.setTransform==='function'&&typeof DOMMatrix==='function'){
      pattern.setTransform(new DOMMatrix().translate(-1.05,-1.05).scale(2.1/160,2.1/160));
    }else pattern=null;
    const material={canvas,pattern};materialSprites.set(key,material);return material;
  }
  function cargoMaterial(attached){
    const key=attached?'cargo-mint':'cargo-gold';
    if(materialSprites.has(key))return materialSprites.get(key);
    const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
    const c=canvas.getContext('2d');c.translate(48,48);c.scale(44,44);
    const g=c.createLinearGradient(-.8,-1,.8,1);
    g.addColorStop(0,attached?'#9ae0ca':'#ecd09a');g.addColorStop(.52,attached?'#65af9e':'#c29c60');
    g.addColorStop(1,attached?'#387f78':'#917240');
    c.fillStyle=g;c.beginPath();c.moveTo(0,-1);c.lineTo(.9,-.45);c.lineTo(.9,.55);
    c.lineTo(0,1);c.lineTo(-.9,.55);c.lineTo(-.9,-.45);c.closePath();c.fill();
    c.fillStyle=attached?'#d6fff526':'#fff1ae30';c.beginPath();c.moveTo(0,-1);c.lineTo(.9,-.45);c.lineTo(0,0);c.lineTo(-.9,-.45);c.closePath();c.fill();
    c.fillStyle='#030e252e';c.beginPath();c.moveTo(0,0);c.lineTo(.9,-.45);c.lineTo(.9,.55);c.lineTo(0,1);c.closePath();c.fill();
    // Image padding is removed at draw time so the original cargo radius stays exact.
    materialSprites.set(key,canvas);return canvas;
  }

  const rockShapes = new Map();
  function rockShape(id) {
    if (rockShapes.has(id)) return rockShapes.get(id);
    const r = seeded(id*8943+2);
    const offset=r()*TAU, lobes=.12+r()*.065, lobeCount=3, pointCount=16+Math.abs(id%5);
    const shoulder=r()*TAU,stretch=.88+r()*.15;
    const points = Array.from({length: pointCount}, (_, i) => {
      const angle = i/pointCount*TAU;
      const radius = Math.min(1.035,.88 + Math.cos(angle*lobeCount+offset)*lobes + Math.cos(angle*2+shoulder)*.095 + (r()-.5)*.11);
      return [Math.cos(angle)*radius, Math.sin(angle)*radius*stretch];
    });
    const edge = points.map((p,i) => {
      const q=points[(i+1)%points.length];
      return [(p[0]+q[0])/2,(p[1]+q[1])/2];
    });
    const path = new Path2D();
    path.moveTo(...edge[pointCount-1]);
    for (let i = 0; i < points.length; i++) {
      path.quadraticCurveTo(points[i][0],points[i][1],edge[i][0],edge[i][1]);
    }
    path.closePath();
    const contour=[];
    for(let i=0;i<points.length;i++){
      const a=edge[(i+pointCount-1)%pointCount],b=points[i],c=edge[i];
      for(let n=0;n<5;n++){
        const t=n/5,u=1-t;
        contour.push([u*u*a[0]+2*u*t*b[0]+t*t*c[0],u*u*a[1]+2*u*t*b[1]+t*t*c[1]]);
      }
    }
    // All three seams share a junction and end on the actual curved boundary.
    const junction=[(r()-.5)*.14,(r()-.5)*.14];
    const seams=new Path2D(), segments=[], arms=[], seamEdges=[];
    for(let arm=0;arm<3;arm++){
      const edgeIndex=Math.round((offset/TAU+arm/3)*pointCount)%pointCount;
      const end=edge[edgeIndex], dx=end[0]-junction[0], dy=end[1]-junction[1];
      const bend=(arm%2?-.08:.08), nodes=[junction,
        [junction[0]+dx*.32-dy*bend,junction[1]+dy*.32+dx*bend],
        [junction[0]+dx*.58+dy*bend*.55,junction[1]+dy*.58-dx*bend*.55],
        [junction[0]+dx*.79-dy*bend*.45,junction[1]+dy*.79+dx*bend*.45],end];
      arms.push(nodes);seamEdges.push(edgeIndex);
      seams.moveTo(...junction);
      for(let i=1;i<nodes.length;i++){
        seams.lineTo(...nodes[i]); segments.push([nodes[i-1],nodes[i]]);
      }
    }
    const distanceToSegment=(x,y,a,b)=>{
      const dx=b[0]-a[0],dy=b[1]-a[1];
      const t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));
      return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);
    };
    const craters=[];
    // Constrained placement keeps every ellipse inside the silhouette, clear of
    // its neighbours and the seams. Geometry is cached, never rebuilt per frame.
    for(let attempt=0;attempt<240 && craters.length<6;attempt++){
      const angle=r()*TAU, distance=.25+r()*.43;
      const rx=craters.length<2?.135+r()*.065:craters.length<4?.09+r()*.04:.055+r()*.035;
      const c={x:Math.cos(angle)*distance,y:Math.sin(angle)*distance,
        rx,ry:rx*(.62+r()*.27),angle:r()*TAU};
      if(distance+rx>.79)continue;
      if(contour.some((p,i)=>distanceToSegment(c.x,c.y,p,contour[(i+1)%contour.length])<rx+.025))continue;
      if(craters.some(p=>Math.hypot(p.x-c.x,p.y-c.y)<p.rx+rx+.065))continue;
      if(segments.some(([a,b])=>distanceToSegment(c.x,c.y,a,b)<rx+.045))continue;
      craters.push(c);
    }
    const craterPaths=[], craterRims=[], craterBevels=[];
    for(const count of [2,4,6]){
      const p=new Path2D(), rim=new Path2D(), bevel=new Path2D();
      for(const c of craters.slice(0,count)){
        p.moveTo(c.x+Math.cos(c.angle)*c.rx,c.y+Math.sin(c.angle)*c.rx);
        p.ellipse(c.x,c.y,c.rx,c.ry,c.angle,0,TAU);
        const light=-Math.PI*.75-c.angle;
        // The upper lip catches light; the opposite inner wall remains visible
        // above a dark well. Two incomplete arcs read as depth, not extra rings.
        const lipStart=light-.9;
        rim.moveTo(c.x+Math.cos(c.angle)*Math.cos(lipStart)*c.rx-Math.sin(c.angle)*Math.sin(lipStart)*c.ry,
          c.y+Math.sin(c.angle)*Math.cos(lipStart)*c.rx+Math.cos(c.angle)*Math.sin(lipStart)*c.ry);
        rim.ellipse(c.x,c.y,c.rx,c.ry,c.angle,lipStart,light+.9);
        const innerStart=light+Math.PI-.75,rx=c.rx*.76,ry=c.ry*.68,ox=c.ry*.10,oy=c.ry*.15;
        bevel.moveTo(c.x+ox+Math.cos(c.angle)*Math.cos(innerStart)*rx-Math.sin(c.angle)*Math.sin(innerStart)*ry,
          c.y+oy+Math.sin(c.angle)*Math.cos(innerStart)*rx+Math.cos(c.angle)*Math.sin(innerStart)*ry);
        bevel.ellipse(c.x+ox,c.y+oy,rx,ry,c.angle,innerStart,light+Math.PI+.75);
      }
      craterPaths.push(p);craterRims.push(rim);craterBevels.push(bevel);
    }
    const facets=seamEdges.map((start,i)=>{
      const p=new Path2D(),end=seamEdges[(i+1)%3],steps=(end-start+pointCount)%pointCount;
      p.moveTo(...junction);p.lineTo(...edge[start]);
      for(let n=1;n<=steps;n++){
        const j=(start+n)%pointCount;
        p.quadraticCurveTo(...points[j],...edge[j]);
      }
      p.closePath();return p;
    });
    const clearDetail=(a,b,margin=.03)=>{
      if(craters.some(c=>distanceToSegment(c.x,c.y,a,b)<c.rx+margin))return false;
      for(const p of [a,b,[(a[0]+b[0])/2,(a[1]+b[1])/2]]){
        if(Math.hypot(...p)>.84)return false;
        if(contour.some((c,i)=>distanceToSegment(p[0],p[1],c,contour[(i+1)%contour.length])<margin))return false;
      }
      return true;
    };
    const cracks=new Path2D(),crackSegments=[];
    for(const nodes of arms){
      const dx=nodes[4][0]-junction[0],dy=nodes[4][1]-junction[1],length=Math.hypot(dx,dy),nx=-dy/length,ny=dx/length;
      for(const side of [1,-1]){
        const start=nodes[2],bend=[start[0]+nx*.095*side-dx*.025,start[1]+ny*.095*side-dy*.025];
        const end=[bend[0]+nx*.09*side+dx*.075,bend[1]+ny*.09*side+dy*.075];
        if(!clearDetail(start,bend)||!clearDetail(bend,end))continue;
        cracks.moveTo(...start);cracks.lineTo(...bend);cracks.lineTo(...end);
        crackSegments.push([start,bend],[bend,end]);
        const fork=[bend[0]+nx*.035*side-dx*.105,bend[1]+ny*.035*side-dy*.105];
        if(clearDetail(bend,fork)){cracks.moveTo(...bend);cracks.lineTo(...fork);crackSegments.push([bend,fork]);}
        break;
      }
    }
    const mineralChips=new Path2D();let chipCount=0;
    for(let attempt=0;attempt<45 && chipCount<8;attempt++){
      const angle=r()*TAU,distance=.23+r()*.47,x=Math.cos(angle)*distance,y=Math.sin(angle)*distance,size=.012+r()*.01;
      const a=[x-size,y+size*.6],b=[x+size*.9,y-size*.4],c=[x+size*.5,y+size*.8];
      if(!clearDetail(a,b,.055)||!clearDetail(b,c,.055))continue;
      if(segments.concat(crackSegments).some(([p,q])=>distanceToSegment(x,y,p,q)<size+.045))continue;
      mineralChips.moveTo(...a);mineralChips.lineTo(...b);mineralChips.lineTo(...c);mineralChips.closePath();chipCount++;
    }
    const shape = { path, seams, craterPaths, craterRims, craterBevels, facets, cracks, mineralChips };
    // New fragments have new IDs; keep the geometry cache bounded across rounds.
    if (rockShapes.size >= 96) rockShapes.delete(rockShapes.keys().next().value);
    rockShapes.set(id, shape);
    return shape;
  }

  function stroke(color, width = 1, glow = 0) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.shadowColor = color;
    ctx.shadowBlur = glow;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  }
  function circle(x, y, r, start = 0, end = TAU) {
    ctx.beginPath(); ctx.arc(x, y, r, start, end); ctx.stroke();
  }
  function polygon(radius, sides, rotation = 0) {
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = rotation + i/sides*TAU;
      if (!i) ctx.moveTo(Math.cos(a)*radius, Math.sin(a)*radius);
      else ctx.lineTo(Math.cos(a)*radius, Math.sin(a)*radius);
    }
    ctx.closePath(); ctx.stroke();
  }
  // Draw only the extra copies needed at the wrapping edges.
  function wrapped(body, padding, draw) {
    const xs = [body.x], ys = [body.y];
    if (body.x < padding) xs.push(body.x+w);
    if (body.x > w-padding) xs.push(body.x-w);
    if (body.y < padding) ys.push(body.y+h);
    if (body.y > h-padding) ys.push(body.y-h);
    for (const x of xs) for (const y of ys) {
      ctx.save(); ctx.translate(x, y); draw(); ctx.restore();
    }
  }

  function drawAsteroid(a) {
    const shape = rockShape(a.id);
    wrapped(a, a.r+9, () => {
      ctx.rotate(a.angle); ctx.scale(a.r, a.r);
      const tier=a.tier||2, quiet=motionLimited(),rock=backdrop?.palette?.rock||'#b5a6eb',light=backdrop?.palette?.rockLight||'#ece7ff';
      const alpha=ctx.globalAlpha,index=tier===3?2:tier===1?0:1;
      const material=rockMaterial(a.explosive);
      if(material.pattern){ctx.fillStyle=material.pattern;ctx.fill(shape.path);}
      else{ctx.save();ctx.clip(shape.path);ctx.drawImage(material.canvas,-1.05,-1.05,2.1,2.1);ctx.restore();}
      if(tier>1){
        ctx.fillStyle=rock;
        for(let i=0;i<shape.facets.length;i++){
          ctx.globalAlpha=alpha*[.11,.035,.075][i];ctx.fill(shape.facets[i]);
        }
        ctx.globalAlpha=alpha;
      }
      if(!quiet){
        ctx.globalAlpha=alpha*.10;stroke(rock,3.6/a.r);ctx.stroke(shape.path);
      }
      ctx.globalAlpha=alpha*.30;stroke(rock,2.1/a.r);ctx.stroke(shape.path);
      ctx.globalAlpha=alpha;stroke(light,1.18/a.r);
      ctx.stroke(shape.path);
      ctx.fillStyle='#090e20d9';ctx.fill(shape.craterPaths[index]);
      ctx.globalAlpha=alpha*.65;stroke(rock,.85/a.r);ctx.stroke(shape.craterPaths[index]);
      ctx.globalAlpha=alpha*.94;stroke(light,.95/a.r);ctx.stroke(shape.craterRims[index]);
      if(tier>1){
        ctx.globalAlpha=alpha*.53;stroke(rock,.65/a.r);ctx.stroke(shape.craterBevels[index]);
        ctx.globalAlpha=alpha*.64;stroke(light,.74/a.r);ctx.stroke(shape.cracks);
        ctx.globalAlpha=alpha*(tier===3?.20:.12);ctx.fillStyle=light;ctx.fill(shape.mineralChips);
      }
      if(a.tier===3){
        ctx.globalAlpha=alpha*.92;stroke('#050813',3.1/a.r);ctx.stroke(shape.seams);
        ctx.globalAlpha=alpha*.28;stroke(rock,2.5/a.r);ctx.stroke(shape.seams);
        ctx.globalAlpha=alpha*.92;stroke(light,1.05/a.r);ctx.stroke(shape.seams);
      }
      if(a.explosive){ctx.globalAlpha=alpha*.9;stroke('#ffc176',1.1/a.r,quiet?0:2);ctx.stroke(shape.seams);const core=3/a.r;circle(0,0,core);ctx.fillStyle='#ffb56b';ctx.fillRect(-core*.35,-core*.35,core*.7,core*.7);}
      ctx.globalAlpha=alpha;
    });
  }

  function drawBase() {
    const { base, time, worldScale: s } = model;
    ctx.save(); ctx.translate(base.x, base.y);
    const g = ctx.createRadialGradient(0,0,0,0,0,base.r*2.7);
    g.addColorStop(0, '#75e9dd15'); g.addColorStop(1, '#75e9dd00');
    ctx.fillStyle = g; ctx.fillRect(-base.r*3,-base.r*3,base.r*6,base.r*6);
    stroke('#83e9d440', .8); circle(0,0,base.r);
    ctx.setLineDash([2,7]); circle(0,0,base.r+8*s); ctx.setLineDash([]);
    ctx.save(); ctx.rotate(motionLimited()?0:time*.055);
    stroke('#91eddb', 1.1, 0); polygon(base.r*.72,6,Math.PI/6);
    stroke('#a2f1e060', .7); polygon(base.r*.6,6,Math.PI/6);
    for (let i=0;i<6;i++) {
      ctx.save(); ctx.rotate(i/6*TAU);
      ctx.fillStyle='#101e2b'; ctx.strokeStyle='#85d5c5'; ctx.lineWidth=1;
      ctx.beginPath();ctx.roundRect(base.r*.57,-6*s,16*s,12*s,3*s);ctx.fill();ctx.stroke();
      ctx.fillStyle='#8ce9d6'; ctx.fillRect(base.r*.64,-2*s,6*s,4*s); ctx.restore();
    }
    ctx.restore();
    stroke('#a0efdc', 1, 0);
    const rr=base.r*.22;
    ctx.beginPath(); ctx.moveTo(-rr,0); ctx.lineTo(rr,0); ctx.moveTo(0,-rr); ctx.lineTo(0,rr); ctx.stroke();
    ctx.shadowBlur=0;
    ctx.font = `${Math.max(9,10*s)}px ui-monospace,monospace`;
    ctx.textAlign='center'; ctx.fillStyle='#9ec3c4'; ctx.fillText(tr('base'),0,-base.r-19);
    if (dockingPulse>0 && !motionLimited()) {
      stroke(`rgba(140,233,214,${dockingPulse*.7})`,2,10);
      circle(0,0,base.r+(1-dockingPulse)*65);
    }
    ctx.restore();
  }

  function drawCargo(c) {
    const attached = c.id===model.attachedId;
    wrapped(c, c.r+12, () => {
      ctx.rotate(c.id*.9+(motionLimited()?0:model.time*.26));
      const r=c.r;
      ctx.drawImage(lightSprite(attached?'mint':'gold'),-r*2,-r*2,r*4,r*4);
      ctx.drawImage(cargoMaterial(attached),4,4,88,88,-r,-r,r*2,r*2);
      stroke(attached?colors.mint:colors.gold,1.3);
      ctx.beginPath(); ctx.moveTo(0,-r); ctx.lineTo(r*.9,-r*.45); ctx.lineTo(r*.9,r*.55);
      ctx.lineTo(0,r); ctx.lineTo(-r*.9,r*.55); ctx.lineTo(-r*.9,-r*.45); ctx.closePath(); ctx.stroke();
      ctx.shadowBlur=0; ctx.lineWidth=.8;
      ctx.beginPath(); ctx.moveTo(-r*.9,-r*.45); ctx.lineTo(0,0); ctx.lineTo(r*.9,-r*.45);
      ctx.moveTo(0,0); ctx.lineTo(0,r); ctx.stroke();
      ctx.fillStyle=attached?'#e2fff6':'#fff4cf';ctx.beginPath();ctx.arc(0,0,1.5,0,TAU);ctx.fill();
      stroke('#fff8d975',.7);ctx.beginPath();ctx.moveTo(-r*.68,-r*.43);ctx.lineTo(-r*.09,-r*.78);ctx.stroke();
    });
  }

  function drawMagnet() {
    const c=model.cargo.find(c=>c.id===model.attachedId), ship=model.ship;
    if (!c) {
      if (controls.magnet && model.phase==='playing' && !model.invulnerable) {
        ctx.save(); ctx.setLineDash([3,9]);
        stroke('#8ce9d63b', .8); circle(ship.x,ship.y,model.magnetRange);
        ctx.restore();
      }
      return;
    }
    const dx=delta(ship.x,c.x,w),dy=delta(ship.y,c.y,h);
    const distance=Math.hypot(dx,dy),nx=-dy/(distance||1),ny=dx/(distance||1);
    // The same short beam is drawn through each boundary when a tether wraps.
    ctx.save();
    for (const ox of [-w,0,w]) for (const oy of [-h,0,h]) {
      const x=ship.x+ox,y=ship.y+oy;
      if (Math.max(x,x+dx)<0 || Math.min(x,x+dx)>w || Math.max(y,y+dy)<0 || Math.min(y,y+dy)>h) continue;
      for (let lane=-1;lane<=1;lane++) {
        stroke(lane ? '#8ce9d657':'#b1ffecbb',lane?.7:1,0);
        ctx.beginPath(); ctx.moveTo(x,y);
        for (let i=1;i<=20;i++) {
          const t=i/20, wave=Math.sin(t*Math.PI)*Math.sin(t*16-(motionLimited()?0:model.time*9))*2.2+lane*2;
          ctx.lineTo(x+dx*t+nx*wave,y+dy*t+ny*wave);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawShip(actor=model.actors[0],input=controls) {
    const {ship}=actor,{worldScale:s}=model,p2=actor.playerIndex===2;const skinId=options.cosmetics?.()?.[actor.playerIndex-1]||(!p2?window.HubCollection?.selected('salvage'):'classic'),skin=window.HubUnlocks?.skin('salvage',skinId),custom=!!skin&&skin.id!=='classic';
    if(!actor.alive && model.phase!=='menu')return;
    const shipMuzzle=p2?muzzle2:muzzle;
    wrapped(ship,54,()=>{
      ctx.rotate(ship.angle);
      const size=Math.max(.7,s);
      ctx.scale(size,size);
      const quiet=motionLimited();
      if (input.thrust && model.phase==='playing') {
        ctx.drawImage(lightSprite(p2?'pink':'mint'),-49,-12,48,24);
        const flame=quiet?16:20+Math.sin(engineTime*37)*3+Math.sin(engineTime*71)*2;
        const exhaust=ctx.createLinearGradient(-9,0,-15-flame,0);
        exhaust.addColorStop(0,'#effffde0');exhaust.addColorStop(.2,p2?'#ffa8cfbd':'#94fce8bd');
        exhaust.addColorStop(.55,'#ba9cf45c');exhaust.addColorStop(1,'#bc85e900');
        ctx.fillStyle=exhaust;ctx.shadowBlur=0;
        ctx.beginPath();ctx.moveTo(-8,-3.6);ctx.quadraticCurveTo(-20,-6,-15-flame,0);
        ctx.quadraticCurveTo(-20,6,-8,3.6);ctx.closePath();ctx.fill();
        stroke('#c4fff1b8',.7,quiet?0:3);
        for(let i=-2;i<=2;i++){
          const reach=flame*(.65+.09*(2-Math.abs(i)));
          ctx.beginPath();ctx.moveTo(-10,i*1.3);ctx.lineTo(-13-reach,i*2.2);ctx.stroke();
        }
        stroke('#f4fffa',1,0);ctx.beginPath();ctx.moveTo(-9,0);ctx.lineTo(-17,0);ctx.stroke();
      }
      if (actor.invulnerable>0 || actor.shieldTime>0) {
        if(combatFx)combatFx.drawShield(ctx,{x:0,y:0,r:25,time:model.time,quiet:motionLimited()});
        else {stroke('#a6fff080',1,8);circle(0,0,23);}
      }
      const hull=ctx.createLinearGradient(-4,-11,1,11);
      hull.addColorStop(0,p2?'#b690aa':'#a1d2ce');hull.addColorStop(.5,p2?'#8b708d':'#6ca4a6');
      hull.addColorStop(1,p2?'#64526d':'#406d79');
      ctx.fillStyle=hull;
      ctx.beginPath();ctx.moveTo(20,0);ctx.lineTo(-12,-11);ctx.lineTo(-6,0);ctx.lineTo(-12,11);ctx.closePath();ctx.fill();
      stroke(custom?skin.color:p2?'#ff9fcd':'#79ead6',2.6);ctx.globalAlpha=.32;ctx.stroke();ctx.globalAlpha=1;
      stroke(custom?skin.edge:p2?'#ffe1ef':'#d9fff5',1.25,0);ctx.stroke();
      stroke('#7cdccda6',.65,0);ctx.beginPath();ctx.moveTo(14,0);ctx.lineTo(-6,0);ctx.stroke();
      ctx.fillStyle=p2?'#362c56':'#123a55';ctx.beginPath();ctx.ellipse(1.5,0,4.5,2.1,0,0,TAU);ctx.fill();
      stroke(p2?'#ffe1ef':'#d9fff5',.65);ctx.beginPath();ctx.ellipse(1.5,0,4.5,2.1,0,Math.PI,TAU);ctx.stroke();
      stroke('#f0fff3aa',.65);ctx.beginPath();ctx.moveTo(13,-.7);ctx.lineTo(-8.5,-8.1);ctx.stroke();
      if (shipMuzzle>0) {
        ctx.globalAlpha=shipMuzzle;
        stroke('#fff0ff',1.4,0);
        ctx.beginPath();ctx.moveTo(19,0);ctx.lineTo(31,0);ctx.moveTo(24,-4);ctx.lineTo(24,4);ctx.stroke();
        if (actor.spreadTime>0) {
          for (let i=-3;i<=3;i++) {
            const a=i*.14;
            ctx.beginPath();ctx.moveTo(20,0);ctx.lineTo(20+Math.cos(a)*12,Math.sin(a)*12);ctx.stroke();
          }
        }
        ctx.globalAlpha=1;ctx.shadowBlur=0;
      }
    });
    if ((model.time<5||model.players===2) && model.phase==='playing') {
      ctx.save(); ctx.globalAlpha=model.players===2?.85:Math.min(1,5-model.time);
      ctx.fillStyle=p2?'#ffc5e0':'#b5ddd6';ctx.font='10px ui-monospace,monospace';ctx.textAlign='center';
      const namedPilot=isOnline?String(onlineRoomPlayers?.[actor.playerIndex-1]?.name||'').replace(/[\u0000-\u001f]/g,'').trim():'';const pilotLabel=namedPilot||tr('pilot',{player:actor.playerIndex});
      ctx.fillText(model.players===2?pilotLabel+(isOnline&&actor.playerIndex===onlineSlot+1?' · '+tr('ship'):''):tr('ship'),ship.x,ship.y+33*s);ctx.restore();
    }
  }

  function drawPowerups() {
    for (const pickup of model.powerups || []) {
      const s=Math.max(.6,model.worldScale),pulse=motionLimited()?1:1+Math.sin(model.time*3)*.06;
      wrapped(pickup,40,()=>{
        ctx.scale(s*pulse,s*pulse);
        const burst=pickup.type==='burst',shield=pickup.type==='shield',rapid=pickup.type==='rapid',singularity=pickup.type==='singularity';
        stroke(singularity?'#91ecf2':shield?'#88ffdd':rapid?'#ffc779':burst?'#ffdfab':'#dbacff',1.2,motionLimited()?0:12);
        ctx.fillStyle=singularity?'#030814':shield?'#123b36':rapid?'#3b2516':'#291b40';ctx.beginPath();
        if(shield){for(let i=0;i<6;i++){const a=i*TAU/6;if(i)ctx.lineTo(Math.cos(a)*17,Math.sin(a)*17);else ctx.moveTo(17,0);}ctx.closePath();}
        else if(singularity)ctx.arc(0,0,15,0,TAU);
        else ctx.roundRect(-14,-14,28,28,5);
        ctx.fill();ctx.stroke();
        ctx.shadowBlur=0;ctx.fillStyle='#f9e5ff';ctx.font='700 14px ui-monospace,monospace';ctx.textAlign='center';
        if(window.NeonSalvageArsenalArt?.drawPickup(ctx,pickup.type,model.time,{quiet:motionLimited()})){}
        else if(singularity){stroke('#f6f2ff',1,0);circle(0,0,7);stroke('#b6effe',.8,0);circle(0,0,10,.25,Math.PI*1.1);}
        else ctx.fillText(shield?'◇':rapid?'ϟ':burst?'✦':'7×',0,5);
        const orbit=motionLimited()?0:model.time*.4;stroke('#c291e955',.7);circle(0,0,22,orbit,orbit+Math.PI*1.4);
        if (model.phase==='playing' && model.time<12) {
          ctx.font='9px ui-monospace,monospace';ctx.fillStyle='#e8cdfa';ctx.textAlign='left';ctx.fillText(tr(pickup.type==='spread'?'spread':pickup.type),30,3);
        }
      });
    }
  }

  function drawGlows() {
    if(motionLimited())return;
    ctx.save();ctx.globalCompositeOperation='lighter';
    for(const g of glows) {
      const progress=1-g.life/g.max,r=g.r*(.5+progress);
      ctx.globalAlpha=(1-progress)**2;
      ctx.drawImage(lightSprite('violet'),g.x-r,g.y-r,r*2,r*2);
    }
    ctx.restore();
  }

  function drawBullets() {
    ctx.save();
    for (const bullet of model.bullets || []) {
      if(window.NeonSalvageArsenalArt?.drawProjectile(ctx,bullet,{quiet:motionLimited(),width:w,height:h,scale:model.worldScale}))continue;
      const angle=Math.atan2(bullet.vy,bullet.vx);
      const scale=Math.max(.7,model.worldScale),length=16*scale;
      wrapped(bullet,length+9,()=>{
        ctx.rotate(angle);
        ctx.globalAlpha=Math.min(1,bullet.life*5);
        const color=bullet.kind==='burst'?'#fff6df':bullet.playerIndex===2?'#ffb0d9':'#c69df5';
        stroke(color,5*scale);ctx.globalAlpha*=.16;
        ctx.beginPath();ctx.moveTo(-length,0);ctx.lineTo(2,0);ctx.stroke();
        ctx.globalAlpha=Math.min(1,bullet.life*5);stroke(color,2*scale);
        ctx.beginPath();ctx.moveTo(-length,0);ctx.lineTo(2,0);ctx.stroke();
        stroke('#fff8ff',.95*scale,0);
        ctx.beginPath();ctx.moveTo(-length*.55,0);ctx.lineTo(2,0);ctx.stroke();
      });
    }
    ctx.restore();
  }

  function drawEffects() {
    ctx.save();
    const quiet=motionLimited();
    for(const shard of quiet?[]:shards) {
      ctx.save();ctx.translate(shard.x,shard.y);ctx.rotate(shard.angle);
      ctx.globalAlpha=Math.min(.85,shard.life/shard.max);
      stroke('#dce1f3',.8,0);
      ctx.beginPath();ctx.moveTo(-shard.size,shard.size*.35);ctx.lineTo(-shard.size*.3,-shard.size);
      ctx.lineTo(shard.size,-shard.size*.15);ctx.lineTo(shard.size*.5,shard.size*.7);ctx.closePath();ctx.stroke();ctx.restore();
    }
    for (const p of quiet?[]:particles.slice(0,180)) {
      ctx.globalAlpha=Math.min(1,p.life/p.max);
      stroke(p.color,p.width);
      ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.width*.7,0,TAU);ctx.fill();
      ctx.beginPath(); ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-p.vx*.025,p.y-p.vy*.025);ctx.stroke();
    }
    ctx.shadowBlur=0;
    for (const r of quiet?[]:ripples) {
      ctx.globalAlpha=r.life/r.max;
      stroke(r.color,1.1); circle(r.x,r.y,r.r);
    }
    ctx.shadowBlur=0;
    ctx.font='600 16px ui-monospace,monospace';ctx.textAlign='center';
    for (const l of labels) {ctx.globalAlpha=Math.min(1,l.life);ctx.fillStyle=l.color;const maxLife=l.maxLife??l.life;ctx.fillText(l.text,l.x,quiet?l.y+25*(maxLife-l.life):l.y);}
    ctx.restore();
  }

  function draw() {
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const quiet=motionLimited();
    if(backgroundQuiet!==quiet||backgroundSmallScreen!==smallScreen.matches)makeBackground();
    backdrop.draw(ctx,model.time,travelX,travelY,quiet);
    if(foregroundSky){
      const px=quiet?0:Math.sin(travelX/650)*32+Math.sin(model.time*.018)*8;
      const py=quiet?0:Math.sin(travelY/650)*26+Math.cos(model.time*.016)*6;
      ctx.drawImage(foregroundSky,-80-px,-80-py,w+160,h+160);
    }
    ctx.save();
    if (shake>0 && !motionLimited()) ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
    if (model.phase==='menu' && w>760) ctx.translate(w*.16,0);
    drawGlows();if(model.mode==='salvage')drawBase();
    for (const a of model.asteroids) drawAsteroid(a);
    drawSingularities();
    if(model.mode==='salvage')drawMagnet();drawPowerups();
    for (const c of model.cargo) drawCargo(c);
    drawCombat();window.NeonSalvageArsenalArt?.drawMines(ctx,model,{quiet:motionLimited()});drawBullets();window.NeonSalvageArsenalArt?.drawBeams(ctx,model,{quiet:motionLimited()});window.NeonSalvageArsenalArt?.drawLaserCharge?.(ctx,model,{quiet:motionLimited()});drawEffects();combatFx?.draw(ctx,{quiet});
    for(const actor of model.actors)drawShip(actor,actor.playerIndex===2?controls2:controls);
    ctx.restore();
    if (flash>0 && !motionLimited()) {ctx.fillStyle=`rgba(243,91,120,${flash*.08})`;ctx.fillRect(0,0,w,h);}
  }

  function drawSingularities(){
    const quiet=motionLimited(),s=model.worldScale;
    for(const well of model.gravityWells||[]){
      const age=Math.max(0,well.duration-well.life),phase=quiet?0:age;
      const envelope=quiet?1:Math.min(1,age/.25,well.life/.5);
      const radius=well.coreR*2.5*(.3+.7*envelope);
      wrapped(well,well.r,()=>{
        // The dark core remains opaque; only its light and infalling filaments fade.
        const lens=ctx.createRadialGradient(0,0,radius*.72,0,0,radius*2.3);
        lens.addColorStop(0,'#02040bf2');lens.addColorStop(.44,'#07131b75');lens.addColorStop(1,'#05111d00');
        ctx.fillStyle=lens;ctx.fillRect(-radius*2.3,-radius*2.3,radius*4.6,radius*4.6);
        ctx.globalAlpha=envelope;
        for(let i=0;i<18;i++){
          const progress=quiet?.35+((i*.618)%1)*.55:(i*.618+phase*.42)%1;
          const rr=radius+(1-progress)*(well.r*.76-radius),a=i*2.399+phase*.45+progress*.7;
          const tail=rr+6*s,alpha=(.18+progress*.64)*envelope;
          ctx.globalAlpha=alpha;stroke(i%3?'#8edfe6':'#e3c198',.65*s,0);
          ctx.beginPath();ctx.moveTo(Math.cos(a-.045)*tail,Math.sin(a-.045)*tail);
          ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);ctx.stroke();
        }
        ctx.globalAlpha=1;ctx.fillStyle='#02030a';ctx.beginPath();ctx.arc(0,0,radius*.93,0,TAU);ctx.fill();
        ctx.globalAlpha=envelope;
        for(let band=0;band<3;band++){
          const r=radius*(1+band*.1),rotation=phase*(band%2?-.55:.36)+band*.7;
          stroke(band===1?'#a1f8ef':'#58c8d8',band===1?1.25*s:.75*s,quiet?0:4);
          ctx.beginPath();
          for(let n=0;n<=64;n++){
            const a=n/64*TAU,warp=1+Math.sin(a*11+rotation)*.018+Math.sin(a*5-rotation)*.025;
            const x=Math.cos(a)*r*warp,y=Math.sin(a)*r*warp;
            if(n)ctx.lineTo(x,y);else ctx.moveTo(x,y);
          }
          ctx.stroke();
        }
        ctx.shadowBlur=0;stroke('#fff0d2',1.4*s,0);circle(0,0,radius*1.06,phase*.3+.4,phase*.3+1.45);
        stroke('#cbfaff',.8*s,0);circle(0,0,radius*.95,phase*.3+3.1,phase*.3+4.3);
        for(let i=0;i<10;i++){
          const a=i*2.399-phase*.65,rr=radius*(1.18+(i%3)*.065);
          ctx.fillStyle=i%2?'#f5c89c':'#8fe1e4';ctx.globalAlpha=.4+((i*.37)%1)*.5;
          ctx.fillRect(Math.cos(a)*rr,Math.sin(a)*rr,Math.max(.8,s),Math.max(.8,s));
        }
      });
    }
  }

  function drawCombat(){
    const scale=model.worldScale;
    const warning=model.enemyWarning;
    if(warning){
      wrapped(warning,44*scale,()=>{
        const quiet=motionLimited(),pulse=quiet?1:.6+Math.sin(model.time*18)*.4;
        ctx.globalAlpha=pulse;stroke('#b7ff89',1.4,quiet?0:7);
        circle(0,0,30*scale);circle(0,0,20*scale);
        ctx.font=`700 ${Math.max(12,19*scale)}px ui-monospace,monospace`;ctx.textAlign='center';ctx.fillStyle='#d8ffbe';ctx.fillText('!',0,6*scale);
      });
    }
    for(const drone of model.drones||[]){
      wrapped(drone,45*scale,()=>{
        if(combatFx)combatFx.drawUfo(ctx,{...drone,x:0,y:0},{time:model.time,scale,quiet:motionLimited()});
        else {stroke('#adff73',1.5,6);circle(0,0,drone.r);}
        if(drone.telegraph>0){
          const angle=drone.aimAngle,reach=140*scale;
          ctx.rotate(angle);ctx.globalAlpha=motionLimited()?.6:.35+(Math.sin(model.time*26)*.5+.5)*.45;
          stroke('#d7ff8d',1,0);ctx.setLineDash([5*scale,7*scale]);
          ctx.beginPath();ctx.moveTo(drone.r+6*scale,0);ctx.lineTo(reach,0);ctx.stroke();
        }
      });
    }
    for(const bullet of model.enemyBullets||[]){
      wrapped(bullet,16*scale,()=>{
        ctx.rotate(Math.atan2(bullet.vy,bullet.vx));stroke('#9cff70',3*scale,motionLimited()?0:8);
        ctx.beginPath();ctx.moveTo(-11*scale,0);ctx.lineTo(3*scale,0);ctx.stroke();
        stroke('#ecffc7',1.1*scale,0);ctx.beginPath();ctx.moveTo(-6*scale,0);ctx.lineTo(3*scale,0);ctx.stroke();
      });
    }
  }

  function addBurst(x,y,color,count=30,speed=110) {
    if (motionLimited()) count=Math.min(count,9);
    for(let i=0;i<count && particles.length<500;i++) {
      const angle=Math.random()*TAU,velocity=speed*(.2+Math.random()),life=.25+Math.random()*.5;
      particles.push({x,y,vx:Math.cos(angle)*velocity,vy:Math.sin(angle)*velocity,color,life,max:life,width:.6+Math.random()*.8});
    }
  }
  function tone(frequency,duration=.09,type='sine',volume=.035) {
    if (!soundEnabled) return;
    try {
      audio ||= new (window.AudioContext||window.webkitAudioContext)();
      if (audio.state==='suspended') audio.resume().catch(()=>{});
      const o=audio.createOscillator(),g=audio.createGain(),at=audio.currentTime;
      o.type=type;o.frequency.setValueAtTime(frequency,at);o.frequency.exponentialRampToValueAtTime(frequency*.65,at+duration);
      g.gain.setValueAtTime(volume,at);g.gain.exponentialRampToValueAtTime(.0001,at+duration);
      o.connect(g);g.connect(audio.destination);o.start(at);o.stop(at+duration);
      o.onended=()=>{o.disconnect();g.disconnect();};
    } catch { soundEnabled=false; updateSound(); }
  }
  function toast(message) { $('toast').textContent=message;toastUntil=engineTime+2.6; }
  function events() {
    for (const e of model.drainEvents()) {
      combatFx?.add(e.type,e,model.worldScale);
      if (hasExternalSound) {
        try { options.onSound(e.type,e); } catch {}
      }
      if (e.type==='shot') {
        if(e.playerIndex===2)muzzle2=1;else muzzle=1;
        tone(e.count>1?610:470,.055,'triangle',.015);
      } else if (e.type==='powerup') {
        toast((model.players===2?'P'+e.playerIndex+' · ':'')+tr(({burst:'burstToast',shield:'shieldToast',rapid:'rapidToast',singularity:'singularityToast'})[e.kind]||'spreadToast'));
        addBurst(e.x,e.y,'#e8bbff',25,100);tone(1320,.2,'sine',.045);
        ripples.push({x:e.x,y:e.y,r:16,life:.55,max:.55,color:'#e2b6ff'});
      } else if (e.type==='rock-hit') {
        const color=e.split?'#d3bbff':'#eff0ff';
        if(!combatFx){addBurst(e.x,e.y,color,e.split?34:24,e.split?155:110);ripples.push({x:e.x,y:e.y,r:e.r*.4,life:.32,max:.32,color:'#cfb1f4'});}
        labels.push({x:e.x,y:e.y-12,text:`+${e.value}`,color:'#dcc3ff',life:.75,maxLife:.75});
        shake=Math.max(shake,e.split?2.4:1.3);
        tone(e.split?130:220,.11,'triangle',.045);
        if(!combatFx && glows.length<12)glows.push({x:e.x,y:e.y,r:Math.max(35,e.r*2.5),life:.3,max:.3});
        const count=combatFx?0:motionLimited()?2:e.split?8:5;
        for(let i=0;i<count && shards.length<96;i++) {
          const a=Math.random()*TAU,speed=(30+Math.random()*90)*model.worldScale;
          shards.push({x:e.x,y:e.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,
            angle:a,spin:(Math.random()-.5)*6,size:(2+Math.random()*5)*model.worldScale,life:.65,max:.65});
        }
      } else if (e.type==='cargo-drop') {
        addBurst(e.x,e.y,colors.gold,9,45);
      } else if (e.type==='attach') {
        addBurst(e.x,e.y,colors.mint,12,55); tone(740,.07);
        toast(tr('attached'));
        ripples.push({x:e.x,y:e.y,r:12,life:.4,max:.4,color:colors.mint});
      } else if (e.type==='delivery') {
        dockingPulse=1;addBurst(e.x,e.y,colors.gold,45,150);
        labels.push({x:e.x,y:e.y-60,text:`+${e.value}`,color:colors.gold,life:1.6,maxLife:1.6});
        toast(tr(e.combo>1?'combo':'delivered',{combo:e.combo,value:e.value}));
        tone(1040,.18,'triangle');
      } else if (e.type==='hit') {
        addBurst(e.x,e.y,colors.red,35,170);shake=6;flash=1;
        toast(model.players===2?tr('down',{player:e.playerIndex}):e.lives?tr('hit',{lives:e.lives,shield:tr(e.lives===1?'shield':'shieldPlural')}):tr('noShields'));
        tone(100,.22,'triangle',.055);
      } else if (e.type==='ufo-warning') {
        toast(tr('ufoWarning'));
      } else if (e.type==='ufo-hit') {
        labels.push({x:e.x,y:e.y-25,text:`+${e.value}`,color:'#caff9c',life:1.1,maxLife:1.1});
        toast(tr('ufoDestroyed',{value:e.value}));
        if(!motionLimited())shake=Math.max(shake,3);
      } else if (e.type==='nova') {
        toast(tr('novaFired'));if(!motionLimited())shake=Math.max(shake,3);
      } else if (e.type==='singularity-start') {
        tone(82,.35,'sine',.035);combatFx?.add('powerup',{x:e.x,y:e.y,r:e.coreR*2.5},model.worldScale);
      } else if (e.type==='singularity-end' && e.reason==='expired') {
        combatFx?.add('powerup',{x:e.x,y:e.y,r:28*model.worldScale},model.worldScale);
      } else if (e.type==='nova-ready') {
        toast(tr('novaReadyToast'));
      } else if (e.type==='wave') {
        toast(tr('wave',{wave:e.wave}));
      } else if (e.type==='revive') {
        toast(tr('revived',{player:e.playerIndex}));
        ripples.push({x:e.x,y:e.y,r:20,life:.65,max:.65,color:e.playerIndex===2?'#ffa8cf':colors.mint});
      } else if (e.type==='shield-block') {
        combatFx?.add('powerup',e,model.worldScale);
      } else if (e.type==='finish'&&!isOnline) finish(e.reason);
    }
    if (ripples.length>20) ripples.splice(0,ripples.length-20);
    if (labels.length>10) labels.splice(0,labels.length-10);
  }

  function readControls(player=1) {
    const pad=padInputs[player-1]||idleControls();
    if(player===2)return{
      turn:Math.max(-1,Math.min(1,(Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'))+pad.turn)*turnSensitivity)),
      thrust:Math.max(Number(keys.has('ArrowUp')),pad.thrust),brake:keys.has('ArrowDown')||pad.brake,
      magnet:false,fire:autoFire||fire2Queued||keys.has('Enter')||pad.fire,nova:nova2Queued||keys.has('ShiftRight')||pad.nova
    };
    const active=action=>[...pointers.values()].includes(action);
    const solo=isOnline||model.players===1;
    const left=(solo&&keys.has('ArrowLeft'))||keys.has('KeyA')||active('left');
    const right=(solo&&keys.has('ArrowRight'))||keys.has('KeyD')||active('right');
    return {
      turn:Math.max(-1,Math.min(1,(Number(right)-Number(left)+pad.turn)*turnSensitivity)),
      thrust:Math.max(Number((solo&&keys.has('ArrowUp'))||keys.has('KeyW')||active('thrust')),pad.thrust),
      brake:(solo&&keys.has('ArrowDown'))||keys.has('KeyS')||active('brake')||pad.brake,
      magnet:keys.has('Space')||keys.has('KeyE')||active('magnet')||pad.magnet,
      fire:autoFire||fireQueued||keys.has('KeyJ')||keys.has('KeyX')||active('fire')||pad.fire,
      nova:novaQueued||keys.has('KeyQ')||keys.has('ShiftLeft')||(solo&&keys.has('ShiftRight'))||pad.nova
    };
  }
  function gamepads(){try{return Array.from(navigator.getGamepads?.()||[]).filter(p=>p&&p.connected!==false);}catch{return[];}}
  const padHeld=pad=>!!pad&&(pad.buttons?.some(b=>b?.pressed||b?.value>.45)||pad.axes?.some(a=>Math.abs(a)>.25));
  function blockPads(){
    const connected=gamepads();
    for(let slot=0;slot<2;slot++){
      const pad=connected.find(p=>p.index===padSlots[slot]);
      padBlocked[slot]=padHeld(pad);padPrevious[slot]=pad?pad.buttons.map(b=>!!b?.pressed||b?.value>.45):[];
      padInputs[slot]=idleControls();
    }
  }
  // Preserve controller seats across sparse browser pad arrays. A disconnected
  // pilot pauses the run; held buttons must be released after every transition.
  function pollPads(){
    if(closed)return;
    const connected=gamepads();
    if(leaderboardDialog?.open||window.HubRankings?.active){padInputs=[idleControls(),idleControls()];padFrame=requestAnimationFrame(pollPads);return;}
    for(let slot=0;slot<2;slot++){
      if(padSlots[slot]!==null&&!connected.some(p=>p.index===padSlots[slot])){
        const used=padUsed[slot];padSlots[slot]=null;padUsed[slot]=false;padInputs[slot]=idleControls();padPrevious[slot]=[];
        if(used&&slot<(isOnline?1:model.players)&&model.phase==='playing'){pause();if(!isOnline)$('dialog-detail').textContent=tr('padLost');}
      }
    }
    if(padSlots[0]===null&&padSlots[1]!==null&&(model.phase==='menu'||model.players===1||isOnline)){
      const pad=connected.find(p=>p.index===padSlots[1]);
      padSlots[0]=padSlots[1];padSlots[1]=null;padUsed[0]=padUsed[1];padUsed[1]=false;
      padBlocked[0]=padHeld(pad);padPrevious[0]=pad?.buttons.map(b=>!!b?.pressed||b?.value>.45)||[];
      padInputs[0]=idleControls();padInputs[1]=idleControls();padPrevious[1]=[];
    }
    for(const pad of connected){
      if(padSlots.includes(pad.index))continue;
      const free=padSlots.indexOf(null);if(free===-1)break;
      padSlots[free]=pad.index;padBlocked[free]=padHeld(pad);padPrevious[free]=pad.buttons.map(b=>!!b?.pressed||b?.value>.45);
    }
    for(let slot=0;slot<2;slot++){
      const pad=connected.find(p=>p.index===padSlots[slot]);if(!pad)continue;
      const pressed=pad.buttons.map(b=>!!b?.pressed||b?.value>.45),prior=padPrevious[slot];
      padPrevious[slot]=pressed;
      if(padBlocked[slot]){if(!padHeld(pad))padBlocked[slot]=false;padInputs[slot]=idleControls();continue;}
      const edge=i=>pressed[i]&&!prior[i];
      if(document.hidden){padInputs[slot]=idleControls();continue;}
      if(isOnline&&!onlineActive()){padInputs[slot]=idleControls();continue;}
      if(model.phase==='playing'){
        if(slot>=(isOnline?1:model.players)){padInputs[slot]=idleControls();continue;}
        if(edge(9)){pause();continue;}
        const deadzone=a=>Math.abs(a||0)<.18?0:Math.sign(a)*Math.min(1,(Math.abs(a)-.18)/.82);
        const x=deadzone(pad.axes?.[0]),y=deadzone(pad.axes?.[1]);
        padInputs[slot]={turn:Math.max(-1,Math.min(1,x+Number(pressed[15]||false)-Number(pressed[14]||false))),thrust:Math.max(0,-y,Number(pressed[12]||pressed[3]||false)),brake:y>.35||!!pressed[13]||!!pressed[4],fire:!!pressed[0]||!!pressed[7],nova:!!pressed[2],magnet:!!pressed[1]};
        if(padHeld(pad))padUsed[slot]=true;
      }else{
        padInputs[slot]=idleControls();
        if(model.phase==='paused'&&edge(9)){resume();continue;}
        if(slot!==0)continue;
        const scope=model.phase==='menu'?host.querySelector('.menu-card'):$('overlay');
        const buttons=[...scope.querySelectorAll('button,select,input,summary')].filter(b=>!b.hidden&&!b.closest('[hidden]')&&!b.disabled&&b.getClientRects().length);
        const index=buttons.indexOf(document.activeElement);
        const focused=document.activeElement;
        if(focused?.tagName==='SELECT'&&(edge(14)||edge(15))){focused.selectedIndex=(focused.selectedIndex+(edge(14)?-1:1)+focused.options.length)%focused.options.length;focused.dispatchEvent(new Event('change',{bubbles:true}));continue;}
        if(edge(12)||edge(14)||edge(13)||edge(15)){
          const move=edge(12)||edge(14)?-1:1;
          (buttons[(Math.max(0,index)+move+buttons.length)%buttons.length])?.focus({preventScroll:false});
        }
        if(edge(0)){
          const active=buttons.includes(document.activeElement)?document.activeElement:model.phase==='menu'?$('start'):$('resume').hidden?$('restart'):$('resume');
          if(active?.tagName==='SELECT'){active.selectedIndex=(active.selectedIndex+1)%active.options.length;active.dispatchEvent(new Event('change',{bubbles:true}));}else active?.click();
        }
      }
    }
    padFrame=requestAnimationFrame(pollPads);
  }
  function clearInput() {
    keys.clear();pointers.clear();
    controls=idleControls();controls2=idleControls();fireQueued=novaQueued=fire2Queued=nova2Queued=false;blockPads();
    for(const b of touch.querySelectorAll('button')) b.classList.remove('held');
  }
  function putText(id,text) {if($(id).textContent!==text) $(id).textContent=text;}
  function renderChallenges(){
    challengeBox.hidden=selectedMode!=='challenge';if(challengeBox.hidden)return;
    const total=Challenges.totals(challengeProgress,selectedPlayers),entry=Challenges.get(selectedChallenge);
    challengeHeading.textContent=tr('ownChallenges')+' · '+total.completed+'/30 · '+total.stars+'/90 ★';
    challengeSelect.setAttribute('aria-label',tr('chooseChallenge'));
    Array.from(challengeSelect.options).forEach((option,i)=>{const item=Challenges.catalogue[i],saved=Challenges.record(challengeProgress,item.id,selectedPlayers);option.disabled=!!options.sharedChallenge&&item.id!=='c01'||!Challenges.isUnlocked(challengeProgress,item.id,selectedPlayers);option.textContent=String(i+1).padStart(2,'0')+' · '+ct(item.title)+(saved?.completions?' · '+'★'.repeat(saved.stars):' · ○');});
    if(!Challenges.isUnlocked(challengeProgress,selectedChallenge,selectedPlayers))selectedChallenge='c01';
    challengeGrid.replaceChildren();for(const [i,item]of Challenges.catalogue.entries()){
      const saved=Challenges.record(challengeProgress,item.id,selectedPlayers),unlocked=(!options.sharedChallenge||item.id==='c01')&&Challenges.isUnlocked(challengeProgress,item.id,selectedPlayers),b=document.createElement('button');b.type='button';b.dataset.challengeId=item.id;b.disabled=!unlocked;b.setAttribute('aria-pressed',String(selectedChallenge===item.id));b.dataset.completed=String(!!saved?.completions);b.textContent=String(i+1).padStart(2,'0')+' · '+ct(item.title)+'\n'+(saved?.completions?'★'.repeat(saved.stars)+'☆'.repeat(3-saved.stars):unlocked?'☆☆☆':'🔒');b.addEventListener('click',()=>{if(model.phase!=='menu')return;selectedChallenge=item.id;model=makeModel();syncPhase();draw();});challengeGrid.append(b);
    }
    challengeSelect.value=selectedChallenge;
    const saved=Challenges.record(challengeProgress,selectedChallenge,selectedPlayers);
    challengeDetail.textContent=ct(entry.description)+' · '+entry.limit+'s'+(saved?.completions?' · '+tr('bestTime')+': '+saved.bestTime.toFixed(2)+'s':'');
    const survivalStar=entry.objectives.some(o=>o.kind==='time')||entry.rules.sequence,par=survivalStar?entry.limit:entry.limit*.75;starExplanation.textContent=(((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:'Ein Stern für den Abschluss. Je ein Zusatzstern: ohne Treffer; Abschluss innerhalb {time} s.',en:'One star for completion. One extra each: no hits; finish within {time} s.',fr:'Une étoile pour terminer. Une de plus par condition : sans impact ; terminer en {time} s.',es:'Una estrella por completar. Una más por condición: sin golpes; terminar en {time} s.'}))[host.lang].replace('{time}',new Intl.NumberFormat(host.lang).format(par));
  }
  function updateRecord(){
    record.textContent=selectedMode==='challenge'?tr('localProgress')+' · '+(Challenges.record(challengeProgress,selectedChallenge,selectedPlayers)?.completions?tr('completed'):tr('notCompleted')):tr(recordKey()+'Record')+' · '+(records[recordKey()]?records[recordKey()]+' '+tr('points'):tr('noRecord'));
  }
  function updateHud() {
    localizeUi();
    putText('score',String(model.score).padStart(5,'0'));putText('cargo',String(model.deliveries));
    const challenge=challengeSnapshot();
    challengeHud.hidden=model.mode!=='challenge'||!['playing','paused'].includes(model.phase)||!challenge;
    if(!challengeHud.hidden){const entry=Challenges.get(challenge.id),progress=challenge.stageProgress||challenge.progress;challengeHud.textContent=String(entry.order).padStart(2,'0')+' · '+ct(entry.title)+'\n'+progress.map(item=>ct(item.label)+': '+Math.floor(item.current)+' / '+item.target+(item.complete?' ✓':'')).join(' · ')+(challenge.shotLimit?'\n'+tr('shots')+': '+challenge.shots+' / '+challenge.shotLimit:'')+(challenge.id==='c27'?' · '+tr('stage')+' '+Math.min(3,challenge.stage+1)+'/3':'');}
    const seconds=model.mode==='challenge'?Math.ceil(challenge?.remaining||0):model.mode==='survival'?Math.floor(model.time):Math.ceil(model.timeLeft);
    putText('time',`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`);
    $('time').classList.toggle('low',model.mode!=='survival'&&seconds<=15);
    putText('lives',model.players===2?model.actors.filter(a=>a.alive).length+' / 2':model.mode!=='salvage'?(model.lives<=0?'0':model.shieldTime>0?Math.ceil(model.shieldTime)+'s':model.invulnerable>0?tr('protectedShort'):tr('oneHit')):`${model.lives} / 3`);
    putText('combat',countLabel(model.kills||0,'asteroid','asteroids').toLocaleUpperCase(host.lang)+(model.ufokills?` · ${model.ufokills} UFO`:'')+(model.mode==='survival'?' · '+tr('wave',{wave:model.wave}):''));
    const ownActor=model.actors[isOnline?onlineSlot:0]||model.actors[0];
    const charge=Math.max(0,Math.min(1,ownActor.novaCharge||0));
    novaButton.disabled=charge<1||model.phase!=='playing'||!ownActor.alive;
    novaButton.style.setProperty('--ns-charge',String(charge));
    putText('nova',tr('nova')+' · Q\n'+tr(charge>=1?'novaReady':'novaCharging',{percent:Math.floor(charge*100)}));
    const activeWeapon=actor=>actor.laserTime>0?['laser',actor.laserTime,6]:actor.railgunTime>0?['railgun',actor.railgunTime,8]:actor.burstTime>0?['burst',actor.burstTime,8]:actor.spreadTime>0?['spread',actor.spreadTime,10]:actor.rapidTime>0?['rapid',actor.rapidTime,8]:null;
    const ownWeapon=activeWeapon(ownActor),loadout=challenge?.weapon,lockedNova=model.mode==='challenge'&&Challenges.get(challenge?.id)?.rules.noNova;
    if(lockedNova){novaButton.disabled=true;putText('nova',tr('nova')+' · —');}
    $('weapon').hidden=model.players===2||!ownWeapon||model.phase!=='playing';
    if(ownWeapon){weaponIcon($('weapon'),ownWeapon[0]);putText('weapon-label',(['spread','burst'].includes(ownWeapon[0])?'7× ':'')+tr(ownWeapon[0])+' · '+(loadout===ownWeapon[0]?'∞':Math.ceil(ownWeapon[1])+'s')+(ownActor.rapidTime>0&&ownWeapon[0]!=='rapid'?' + ϟ':''));$('weapon-time').style.transform=`scaleX(${loadout===ownWeapon[0]?1:Math.min(1,ownWeapon[1]/ownWeapon[2])})`;}
    duoHud.hidden=model.players!==2||model.phase==='menu'||model.phase==='over';
    if(model.players===2)for(const actor of model.actors){
      const panel=duoHud.querySelector(`[data-ns-pilot="${actor.playerIndex}"]`),percent=Math.floor(Math.min(1,actor.novaCharge||0)*100);
      panel.dataset.alive=String(actor.alive);
      const active=activeWeapon(actor),weapon=active?.[0],weaponTime=active?.[1];
      const state=!actor.alive?tr('out'):actor.shieldTime>0?tr('shield')+' '+Math.ceil(actor.shieldTime)+'s':actor.invulnerable>0?tr('protectedShort'):tr('oneHit');
      const pilotTag=isOnline?(String(onlineRoomPlayers?.[actor.playerIndex-1]?.name||'').replace(/[\u0000-\u001f]/g,'').trim()||(tr('pilot')+' '+actor.playerIndex)):('P'+actor.playerIndex);const text=pilotTag+' · '+state+(weapon&&actor.alive?' · '+tr(weapon)+' '+(loadout===weapon?'∞':Math.ceil(weaponTime)+'s'):'')+'\n'+tr('nova')+' · '+(lockedNova?'—':percent>=100?tr('novaReady'):percent+'%');
      if(panel.textContent!==text)panel.textContent=text;
    }
    const hint=tr(model.players===2&&model.actors.some(a=>!a.alive)?'waiting':model.gravityWells?.length?'singularityHint':model.shieldTime>0?'shieldHint':model.invulnerable>0?'protected':model.mode!=='salvage'?(model.novaCharge>=1?'novaHelp':'pickupWeapons'):model.attachedId!==null?'secured':
      controls.magnet?'magnetActive':model.time<14&&model.powerups?.length?'pickupHint':
      smallScreen.matches?'touchHint':'keyboardHint');
    putText('hint',isOnline&&smallScreen.matches?tr(window.innerHeight>window.innerWidth?'onlinePortraitHint':'onlineTouchHint'):hint);
  }
  function tick(now) {
    frameId=0;
    if(model.phase!=='playing') return;
    const dt=Math.min(.05,Math.max(0,(now-lastTime)/1000));lastTime=now;engineTime+=dt;
    const oldX=model.ship.x,oldY=model.ship.y;
    const localInput=readControls();
    if(isOnline){
      if(!onlineActive())return;
      interpolateOnline(now);
      if(now-onlineInputAt>=30){options.online.onInput?.(localInput);onlineInputAt=now;fireQueued=novaQueued=false;}
      controls=onlineSlot===0?localInput:idleControls();controls2=onlineSlot===1?localInput:idleControls();
    }else{
      controls=localInput;controls2=model.players===2?readControls(2):idleControls();
      model.update(dt,controls,controls2);fireQueued=novaQueued=fire2Queued=nova2Queued=false;
    }
    events();
    combatFx?.update(dt,{quiet:motionLimited()});
    travelX+=delta(oldX,model.ship.x,w);travelY+=delta(oldY,model.ship.y,h);
    for(const p of particles) {p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;}
    particles=particles.filter(p=>p.life>0);
    for(const r of ripples) {r.r+=dt*60;r.life-=dt;}
    ripples=ripples.filter(r=>r.life>0);
    for(const l of labels) {l.y-=dt*25;l.life-=dt;}
    labels=labels.filter(l=>l.life>0);
    for(const g of glows)g.life-=dt;glows=glows.filter(g=>g.life>0);
    for(const shard of shards) {shard.x+=shard.vx*dt;shard.y+=shard.vy*dt;shard.angle+=shard.spin*dt;shard.life-=dt;}
    shards=shards.filter(shard=>shard.life>0);
    dockingPulse=Math.max(0,dockingPulse-dt*1.8);shake=Math.max(0,shake-dt*24);flash=Math.max(0,flash-dt*4);muzzle=Math.max(0,muzzle-dt*15);muzzle2=Math.max(0,muzzle2-dt*15);
    for(const actor of model.actors){
      const second=actor.playerIndex===2,input=second?controls2:controls;
      let clock=second?exhaust2Time:exhaustTime;
      if(actor.alive&&input.thrust&&!motionLimited()){
        clock+=dt;
        while(clock>.027){clock-=.027;
          const s=actor.ship,a=s.angle+(Math.random()-.5)*.25,life=.2+Math.random()*.22;
          if(particles.length<500)particles.push({x:s.x-Math.cos(a)*14,y:s.y-Math.sin(a)*14,vx:s.vx-Math.cos(a)*85,vy:s.vy-Math.sin(a)*85,life,max:life,color:second?'#ffb4d8':'#a8c0f0',width:1});
        }
      }else clock=0;
      if(second)exhaust2Time=clock;else exhaustTime=clock;
    }
    if(toastUntil && engineTime>toastUntil) {$('toast').textContent='';toastUntil=0;}
    updateHud();draw();
    if(model.phase==='playing') frameId=requestAnimationFrame(tick);
  }
  function run() {
    if(frameId) cancelAnimationFrame(frameId);
    lastTime=performance.now();frameId=requestAnimationFrame(tick);
  }
  function syncPhase() {
    localizeUi();
    host.dataset.touch=String(smallScreen.matches);
    host.dataset.phase=model.phase;
    challengeHud.hidden=selectedMode!=='challenge'||!['playing','paused'].includes(model.phase);
    host.dataset.mode=selectedMode;
    host.dataset.players=String(selectedPlayers);
    deviceNote.hidden=selectedPlayers!==2||!smallScreen.matches;
    const magnetButton=touch.querySelector('[data-action="magnet"]');if(magnetButton)magnetButton.hidden=selectedMode!=='salvage';
    $('menu').hidden=isOnline||model.phase!=='menu';
    $('hud').hidden=model.phase==='menu';
    $('pause').hidden=model.phase!=='playing' && model.phase!=='paused';
    $('pause').textContent=tr(model.phase==='paused'?'continue':'pause');
    $('guide').hidden=typeof options.onGuide!=='function' || model.phase!=='menu';
    $('hint').hidden=model.phase!=='playing';
    novaButton.hidden=model.phase!=='playing'||(selectedPlayers===2&&!isOnline);
    if(model.phase!=='playing')$('weapon').hidden=true;
    touch.hidden=(selectedPlayers===2&&!isOnline)||!smallScreen.matches || (model.phase!=='playing' && model.phase!=='paused');
    duoHud.hidden=selectedPlayers!==2||model.phase==='menu'||model.phase==='over';
    // The play area changes height when mobile controls appear.
    resize();
  }
  function resetEffects() {combatFx?.clear();particles=[];ripples=[];labels=[];glows=[];shards=[];travelX=travelY=0;shake=flash=dockingPulse=exhaustTime=muzzle=muzzle2=exhaust2Time=0;$('toast').textContent='';toastUntil=0;}
  function weaponIcon(parent,type){parent.style.display='flex';parent.style.alignItems='center';let icon=parent.querySelector('canvas.ns-weapon-icon');if(!icon){icon=document.createElement('canvas');icon.className='ns-weapon-icon';icon.width=56;icon.height=56;icon.style.cssText='position:static;inset:auto;display:block;flex:none;width:28px;height:28px;margin-right:7px';icon.setAttribute('aria-hidden','true');parent.prepend(icon);}const c=icon.getContext('2d');c.clearRect(0,0,56,56);c.save();c.translate(28,28);c.scale(2,2);window.NeonSalvageArsenalArt?.drawPickup(c,type,0,{r:12,quiet:true});c.restore();}
  function start() {
    if(isOnline)return;
    if(selectedMode==='challenge'&&!Challenges.isUnlocked(challengeProgress,selectedChallenge,selectedPlayers))return;
    nextChallenge.hidden=true;roundReported=false;
    const previousBackdrop=backdrop,changeSky=skyRounds>0;
    if(changeSky){
      skyThemeIndex=(skyThemeIndex+1+Math.floor(Math.random()*(skyThemes.length-1)))%skyThemes.length;
      const pickedSeed=Math.floor(Math.random()*0x100000000);
      skySeed=pickedSeed===skySeed?(skySeed+1)>>>0:pickedSeed;
    }
    skyRounds++;
    clearInput();resetEffects();model.start();engineTime=0;
    $('overlay').hidden=true;syncPhase();
    if(changeSky&&backdrop===previousBackdrop){makeBackground();draw();}
    updateHud();canvas.focus({preventScroll:true});run();
  }
  function showDialog(label,title,detail,canResume) {
    $('dialog-label').textContent=label;$('dialog-title').textContent=title;$('dialog-detail').textContent=detail;
    nextChallenge.hidden=true;$('back').classList.remove('primary');
    $('resume').hidden=!canResume;$('restart').classList.toggle('primary',!canResume);
    $('overlay').hidden=false;(canResume?$('resume'):$('restart')).focus({preventScroll:true});
  }
  function pause() {
    if(model.phase!=='playing') return;
    if(isOnline){clearInput();options.online.onPause?.();return;}
    model.pause();clearInput();if(frameId) cancelAnimationFrame(frameId);frameId=0;syncPhase();draw();
    try { options.onPause?.(); } catch {}
    showDialog(tr('pausedLabel'),tr('pausedTitle'),`${roundSummary()} ${tr('pausedDetail')}`,true);
  }
  function resume() {
    if(model.phase!=='paused') return;
    if(isOnline)return;
    clearInput();model.resume();$('overlay').hidden=true;syncPhase();canvas.focus({preventScroll:true});run();
  }
  function finish(reason) {
    clearInput();syncPhase();
    if (!roundReported) {
      roundReported=true;
      try { options.onRoundEnd?.({score:model.score,kills:model.kills||0,deliveries:model.deliveries,reason,mode:model.mode,players:model.players,wave:model.wave,survived:model.time,ufokills:model.ufokills||0,challenge:challengeSnapshot()}); } catch {}
    }
    if(model.mode==='challenge'){
      const result=challengeSnapshot();challengeProgress=Challenges.mergeProgress(challengeProgress,result);updateRecord();renderChallenges();
      const complete=result?.status==='completed';
      showDialog(tr('ownChallenges'),tr(complete?'challengeComplete':'challengeFailed'),ct(Challenges.get(selectedChallenge).title)+' · '+tr('elapsed')+': '+model.time.toFixed(2)+'s · '+(complete?'★'.repeat(result.stars):tr('failure_'+result?.reason))+'\n'+(result?.progress||[]).map(item=>ct(item.label)+': '+Math.floor(item.current)+' / '+item.target).join(' · '),false);
      $('restart').textContent=host.lang==='de'?'Nochmal':tr('restart');
      if(complete){const next=Challenges.nextId(selectedChallenge);nextChallenge.hidden=!next;nextChallenge.textContent=(((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:'Nächste Herausforderung',en:'Next challenge',fr:'Défi suivant',es:'Siguiente reto'}))[host.lang];nextChallenge.classList.add('primary');$('restart').classList.remove('primary');if(!next){$('dialog-detail').textContent+='\n'+(((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:'Alle Herausforderungen abgeschlossen!',en:'All challenges completed!',fr:'Tous les défis sont terminés !',es:'¡Todos los retos completados!'}))[host.lang];$('back').classList.add('primary');$('back').focus();}else nextChallenge.focus();}else{$('back').classList.remove('primary');$('restart').classList.add('primary');}
      return;
    }
    const priorBest=records[recordKey()],isBest=model.score>priorBest;
    records[recordKey()]=Math.max(priorBest,model.score);updateRecord();
    showDialog(tr(isBest?'newRecord':'overLabel'),tr(model.players===2?'bothDown':model.mode==='survival'?'survivalOver':reason==='lives'?'overLives':'overTime'),
      `${roundSummary()} ${tr(recordKey()+'Record')}: ${records[recordKey()]} ${tr('points')}.`,false);
  }
  function back() {
    clearInput();if(frameId) cancelAnimationFrame(frameId);frameId=0;
    model=makeModel();resetEffects();$('overlay').hidden=true;syncPhase();draw();$('start').focus({preventScroll:true});
  }
  function chooseMode(mode){
    if(options.sharedChallenge&&mode!=='challenge'||model.phase!=='menu'||!['survival','salvage','challenge'].includes(mode))return;
    selectedMode=mode;if(mode==='salvage')selectedPlayers=1;model=makeModel();uiLanguage=null;resetEffects();syncPhase();updateHud();draw();
  }
  function choosePlayers(players){
    if(options.sharedChallenge&&players!==1||model.phase!=='menu'||selectedMode==='salvage'||![1,2].includes(players))return;
    selectedPlayers=players;model=makeModel();uiLanguage=null;clearInput();resetEffects();syncPhase();updateHud();draw();
  }
  function resize() {
    const rect=field.getBoundingClientRect();
    const fixedWorld=isOnline||!!options.sharedChallenge;
    const nw=fixedWorld?1280:Math.max(250,Math.round(rect.width)),nh=fixedWorld?640:Math.max(180,Math.round(rect.height));
    const nd=Math.min(2,window.devicePixelRatio||1);
    if(nw===w && nh===h && nd===dpr && canvas.width===Math.round(w*dpr)) return;
    w=nw;h=nh;dpr=nd;
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    model.resize(w,h);makeBackground();draw();
  }
  function updateSound() {
    localizeUi();
    $('sound').hidden=hasExternalSound;
    $('sound').textContent=tr(soundEnabled?'soundOn':'soundOff');
    $('sound').setAttribute('aria-pressed',String(soundEnabled));
  }

  const gameKeys=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS','Space','KeyE','KeyJ','KeyX','KeyQ','ShiftLeft','ShiftRight','Enter']);
  listen(window,'keydown',e=>{
    if(leaderboardDialog?.open||window.HubRankings?.active)return;
    if(isOnline&&!onlineActive())return;
    const target=e.target,button=target.closest?.('button,summary,a');
    if(e.code==='Escape' || e.code==='KeyP') {
      if(model.phase==='playing'||model.phase==='paused') {e.preventDefault();if(!e.repeat) model.phase==='playing'?pause():resume();}
      return;
    }
    if(model.phase!=='playing'||(isOnline&&!onlineActive()) || (button && e.code==='Space') || e.ctrlKey || e.metaKey || e.altKey) return;
    if(gameKeys.has(e.code)) {
      if(e.code==='Enter'&&(model.players!==2||isOnline))return;
      e.preventDefault();keys.add(e.code);
      if(e.code==='KeyJ'||e.code==='KeyX')fireQueued=true;
      if(e.code==='Enter')fire2Queued=true;
      if(!e.repeat&&['KeyQ','ShiftLeft','ShiftRight'].includes(e.code)){
        if(model.players===2&&!isOnline&&e.code==='ShiftRight')nova2Queued=true;else novaQueued=true;
      }
    }
  });
  listen(window,'keyup',e=>{if(keys.has(e.code)){e.preventDefault();keys.delete(e.code);}});
  listen(window,'blur',()=>{clearInput();pause();});
  listen(document,'visibilitychange',()=>{if(document.hidden) {clearInput();pause();}});
  // Keep focus inside the pause/result dialog when navigating by keyboard.
  $('overlay').addEventListener('keydown',e=>{
    if(e.key!=='Tab') return;
    const buttons=[...$('overlay').querySelectorAll('button')].filter(b=>!b.hidden);
    const first=buttons[0],last=buttons[buttons.length-1];
    if(e.shiftKey && document.activeElement===first) {e.preventDefault();last.focus();}
    else if(!e.shiftKey && document.activeElement===last) {e.preventDefault();first.focus();}
  });
  canvas.addEventListener('pointerdown',e=>{
    if(model.phase!=='playing'||(isOnline&&!onlineActive()) || e.button!==0) return;
    e.preventDefault();canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,'fire');fireQueued=true;
  });
  const releaseCanvas=e=>pointers.delete(e.pointerId);
  canvas.addEventListener('pointerup',releaseCanvas);canvas.addEventListener('pointercancel',releaseCanvas);canvas.addEventListener('lostpointercapture',releaseCanvas);
  for(const button of touch.querySelectorAll('button')) {
    button.addEventListener('pointerdown',e=>{
      if(model.phase!=='playing'||(isOnline&&!onlineActive())) return;
      e.preventDefault();button.setPointerCapture(e.pointerId);pointers.set(e.pointerId,button.dataset.action);button.classList.add('held');
      if(button.dataset.action==='fire')fireQueued=true;
    });
    const release=e=>{
      pointers.delete(e.pointerId);
      if(![...pointers.values()].includes(button.dataset.action)) button.classList.remove('held');
    };
    button.addEventListener('pointerup',release);button.addEventListener('pointercancel',release);button.addEventListener('lostpointercapture',release);
  }
  $('start').addEventListener('click',start);$('restart').addEventListener('click',start);
  $('resume').addEventListener('click',resume);$('back').addEventListener('click',back);
  $('pause').addEventListener('click',()=>model.phase==='playing'?pause():resume());
  novaButton.addEventListener('click',()=>{if(model.phase==='playing'&&model.actors[isOnline?onlineSlot:0].novaCharge>=1){novaQueued=true;canvas.focus({preventScroll:true});}});
  $('sound').addEventListener('click',()=>{soundEnabled=!soundEnabled;updateSound();if(soundEnabled) tone(550,.08);});
  host.querySelector('.ns-wordmark').addEventListener('click',e=>{e.preventDefault();if(isOnline)requestExit();else if(model.phase==='playing') pause();else back();});
  listen(window,'hub-language',()=>{clearInput();localizeUi();syncPhase();});
  listen(window,'resize',resize);
  listen(smallScreen,'change',syncPhase);
  listen(reducedMotion,'change',()=>{if(model.phase!=='playing') draw();});
  updateSound();syncPhase();resize();draw();
  padFrame=requestAnimationFrame(pollPads);
    $('guide').hidden=typeof options.onGuide!=='function' || model.phase!=='menu';
    $('guide').addEventListener('click',()=>{
      if(model.phase!=='menu') return;
      try { options.onGuide?.(); } catch {}
    });
    $('exit').addEventListener('click',()=>requestExit());
    function requestExit(){
      if(isOnline){clearInput();options.online.onExit?.();return;}
      if((model.phase==='playing'||model.phase==='paused') && typeof options.onRequestExit==='function'){
        options.onRequestExit();
      }else exitView();
    }
    function exitView(){
      if(closed) return;
      closed=true;
      clearInput();
      if(frameId) cancelAnimationFrame(frameId);
      if(padFrame)cancelAnimationFrame(padFrame);
      combatFx?.clear();
      frameId=0;
      for(const off of listeners.splice(0)) { try { off(); } catch {} }
      try { audio?.close?.(); } catch {}
      host.remove();
      document.documentElement.style.overflow=oldDocumentOverflow;
      document.body.style.overflow=oldBodyOverflow;
      if(current===view) current=null;
      try { options.onExit?.(); } catch {}
    }
    view={
      host,
      setChallengeProgress(value,code){challengeProgress=Challenges.normalizeProgress(code?value:options.challengeProgress);if(model.phase==='menu'){if(!Challenges.isUnlocked(challengeProgress,selectedChallenge,selectedPlayers)){selectedChallenge='c01';model=makeModel();}renderChallenges();updateRecord();}},
      get model(){ return model; },
      get closed(){ return closed; },
      pause,
      resume,
      applyOnlineState,
      requestExit,
      exit:exitView
    };
    current=view;
    return view;

    function applyOnlineState(game,roomPhase,round,code,roomPlayers){
      if(!isOnline||closed||!game)return;if(Array.isArray(roomPlayers))onlineRoomPlayers=roomPlayers;
      const roundKey=String(code)+':'+round,changed=roundKey!==onlineRound;
      if(changed){
        onlineRound=roundKey;onlineEventId=Math.max(0,...(game.events||[]).map(e=>e.id));onlinePrevious=null;onlineLatest=null;resetEffects();clearInput();
        let seed=2166136261;for(const char of roundKey){seed^=char.charCodeAt(0);seed=Math.imul(seed,16777619)>>>0;}
        skySeed=seed;skyThemeIndex=seed%skyThemes.length;makeBackground();
      }
      const priorPhase=model.phase;
      onlinePrevious=onlineLatest;onlineLatest=game;onlineReceived=performance.now();const fresh=typeof structuredClone==='function'?structuredClone(game):JSON.parse(JSON.stringify(game)); // Auftrag 2026-007 D: nur noch eine Kopie; onlineLatest wird nur gelesen
      for(const key of ['mode','players','challenge','score','kills','ufokills','wave','time','base','actors','asteroids','bullets','powerups','drones','enemyBullets','gravityWells','enemyWarning','mines','beams']){
        if(fresh[key]!==undefined)model[key]=fresh[key];
      }
      selectedMode=game.mode;selectedPlayers=game.players;selectedChallenge=game.challenge?.id||selectedChallenge;
      model.phase=roomPhase==='playing'?'playing':roomPhase==='over'?'over':'paused';
      model.deliveries=0;model.cargo=[];model._activeActor=null;
      model._events=(game.events||[]).filter(e=>e.id>onlineEventId);
      onlineEventId=Math.max(onlineEventId,...(game.events||[]).map(e=>e.id));
      if(priorPhase!==model.phase){clearInput();syncPhase();}
      $('overlay').hidden=true;
      events();updateHud();
      if(model.phase==='playing'&&onlineActive()){
        if(!frameId){onlineInputAt=0;canvas.focus({preventScroll:true});run();}
      }else{if(frameId)cancelAnimationFrame(frameId);frameId=0;clearInput();draw();}
    }
    function interpolateOnline(now){
      if(!onlinePrevious||!onlineLatest)return;
      const alpha=Math.min(1,Math.max(0,(now-onlineReceived)/34));
      const interpolate=(body,before,after)=>{
        if(!before||!after)return;
        // Never draw a long trip across the arena on a wrap or revival.
        if(Math.abs(after.x-before.x)>w*.35||Math.abs(after.y-before.y)>h*.35){body.x=after.x;body.y=after.y;return;}
        body.x=before.x+(after.x-before.x)*alpha;body.y=before.y+(after.y-before.y)*alpha;
        if(Number.isFinite(after.angle)&&Number.isFinite(before.angle))body.angle=before.angle+delta(before.angle,after.angle,TAU)*alpha;
      };
      for(let i=0;i<model.actors.length;i++){
        const before=onlinePrevious.actors?.[i],after=onlineLatest.actors?.[i];
        if(before?.alive===after?.alive)interpolate(model.actors[i].ship,before?.ship,after?.ship);
      }
      for(const key of ['asteroids','bullets','drones','enemyBullets','mines']){
        const before=new Map((onlinePrevious[key]||[]).map(body=>[body.id,body]));
        const after=new Map((onlineLatest[key]||[]).map(body=>[body.id,body]));
        for(const body of model[key])interpolate(body,before.get(body.id),after.get(body.id));
      }
    }
  }
  window.NeonSalvageGame={open,openLeaderboard,get leaderboardOpen(){return !!leaderboardDialog?.open||!!window.HubRankings?.active;},get current(){return current;}};
})();
