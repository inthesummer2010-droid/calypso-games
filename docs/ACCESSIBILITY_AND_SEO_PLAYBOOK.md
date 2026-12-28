# Accessibility and SEO Playbook

This playbook is written for the Calypso Arcade hub in this repository. The live document is `web-assets/index.html`, served by `server.cjs` at `https://calypso-games.onrender.com/`. Game pages reuse that same hub document at `/spiele/<id>`. Legal pages reuse it at `/impressum`, `/datenschutz`, `/legal`, and `/privacy`.

Generate a dry-run sitemap and Schema.org preview without touching the working tree:

```bash
node scripts/generate-seo-assets.cjs
node scripts/generate-seo-assets.cjs --check
```

Write the preview files only when you pass `--out <dir>`.

## 1. Keyboard focus and ARIA landmarks for canvas arcade games

The hub currently boots into a full-viewport `#gameCanvas`. Startup hides that canvas with `aria-hidden="true"` until the library is ready. Treat the canvas as a game surface, and keep menus, dialogs, and legal copy in real HTML.

Do this on every hub and game view:

1. Give the page landmarks: `header` or `role="banner"`, `nav` for hub destinations, `main` for the library or active game, and `footer` or `contentinfo` for legal links (`/impressum`, `/datenschutz`).
2. Make `#gameCanvas` focusable with `tabindex="0"` while a game is running. Set a unique `aria-label` such as `Snake playfield` and remove `aria-hidden` for that session.
3. Keep a visible `:focus-visible` ring on every control. The hub already uses a gold focus token (`--v3-focus` / `#f0ce85`); reuse it on canvas chrome, pause, mute, and “Back to hub”.
4. Trap focus inside modal overlays (`role="dialog"`, `aria-modal="true"`, labelled by the dialog heading). Restore focus to the control that opened the overlay.
5. Provide a skip link to `#gameCanvas` or to the library heading so keyboard users can bypass repeated hub chrome.
6. Announce pause, score, and error states with a polite live region. Do not rely on canvas pixels alone.
7. Map essential actions to keyboard keys and document them in the game guide: arrows or WASD to move, Enter/Space to confirm, Escape to pause or leave, P to pause.
8. Honour `prefers-reduced-motion` for hover previews and screen transitions. Keep hit targets at least 44×44 CSS pixels, matching the existing hub buttons.

Royal Cards already uses labelled buttons, `aria-pressed`, and a named iframe. Mirror that pattern when a canvas game opens HTML chrome.

## 2. Core Web Vitals and Lighthouse 95+ checklist

Hashed files under `/web-assets/` already ship with long-lived cache headers. The remaining wins are on the hub document itself.

1. **LCP.** Keep the first paint on the startup panel (`#hubStartup`) and the library covers. Preload the Calypso mark and the first visible cover:
   - `<link rel="preload" href="/arcade-logo.png" as="image">`
   - preload the LCP cover from `HubGameCovers` when it is known
   - give every cover and logo explicit `width` and `height` (covers are 640×480 source art)
2. **CLS.** Reserve space for covers, dialogs, and the startup panel. Avoid injecting late banners above the library. Keep `#gameCanvas` sized to the viewport without shifting surrounding chrome.
3. **INP.** Defer non-critical hub scripts. Today the hub loads many `/web-assets/js/*.js` files as classic scripts. Move them to `defer` (or `type="module"`) so HTML can parse first, and load game-specific bundles such as New York Rush, Neon Salvage, and Schrottflitzer only when that game opens.
4. **Fonts and icons.** The hub uses system fonts (`Arial`, `system-ui`). If a webfont is added later, preload the woff2 file and set `font-display: swap`. Keep the SVG favicon, and add a 32×32 PNG fallback.
5. **Images.** Serve covers as the existing hashed WebP files. Compress any new PNG. Do not inline multi-megabyte data URIs in the published hub if a cached file URL will do.
6. **JavaScript weight.** Keep the published hub on `web-assets/index.html`. Measure Lighthouse against that published document, not the unsplit source `index.html`.
7. **Caching.** Leave hashed `/web-assets/` responses on `max-age=31536000, immutable`. Keep HTML on `no-cache` so legal and catalog changes appear immediately.
8. **Third parties.** Load optional Google, Microsoft, or Discord sign-in only after the player opens account UI. That protects LCP and keeps unused auth scripts off the critical path.

Target: Lighthouse Performance, Accessibility, Best Practices, and SEO each at 95+ on the published homepage and on one `/spiele/<id>` URL.

## 3. Search engine and HTML5 portal discoverability

The published hub currently has a title (`Calypso Arcade`) and a viewport tag, and it does not yet emit canonical, Open Graph, Twitter, sitemap, or JSON-LD tags. Add those on the hub document, then submit the sitemap.

1. **Canonical URL.** Put one canonical on every indexable view:
   - homepage: `https://calypso-games.onrender.com/`
   - game: `https://calypso-games.onrender.com/spiele/<id>`
   - legal: `https://calypso-games.onrender.com/impressum` and `/datenschutz`
2. **Unique titles and descriptions.** Use `Calypso Arcade` on the hub and `Snake · Calypso Arcade` (or the matching English game name) on each `/spiele/<id>` route. Keep descriptions free of personal names and postal addresses.
3. **Open Graph and Twitter cards.**
   - `og:type=website` on the hub, `og:type=video.other` or `og:type=website` on a game page
   - `og:title`, `og:description`, `og:url`, `og:image` (absolute cover or logo URL)
   - `twitter:card=summary_large_image`
4. **Schema.org JSON-LD.** Embed a `CollectionPage` whose `mainEntity` is an `ItemList` of `VideoGame` entries. Each game needs `name`, `url`, `description`, `image`, `genre`, `gamePlatform`, `applicationCategory`, `operatingSystem`, and `inLanguage: "en"`. Generate a checked preview with `scripts/generate-seo-assets.cjs`.
5. **Sitemap.** Publish `sitemap.xml` with the homepage, every `/spiele/<id>` route discovered from `server.cjs`, and the legal routes the server already serves. Preview it with the generator before wiring a public `/sitemap.xml` response.
6. **robots.txt.** Allow the hub, game routes, covers, and legal pages. Point crawlers at the sitemap. Keep `/social/`, `/play`, `/diagnostics`, and `/music/` out of the index.
7. **HTML5 portal listings.** Use the same English name, 640×480 cover, short description, and canonical play URL for each game. Prefer `/spiele/<id>` over hash or query links so portals and search engines share one address.
8. **Language.** The hub UI can stay multilingual. Public SEO tags and JSON-LD for discovery should stay English and anonymous. Operator identity belongs on the legal pages only.
9. **Submission.** After deploy, submit `https://calypso-games.onrender.com/sitemap.xml` in Google Search Console and Bing Webmaster Tools, then inspect the homepage and two game URLs.

Verify locally:

```bash
node scripts/generate-seo-assets.cjs --check
node --test tests/seo-and-links.test.cjs
node --test legal-compliance.test.cjs
```
