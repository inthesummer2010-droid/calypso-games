'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const DEFAULT_SITE = 'https://calypso-games.onrender.com/';
const HUB_CANDIDATES = ['web-assets/index.html', 'index.html'];

const ENGLISH_BLURBS = {
  arena: 'Chase, dodge, and collect across arcade arenas.',
  snake: 'Eat apples, grow longer, and chase a higher score.',
  breaker: 'Bounce the ball, break bricks, and clear each stage.',
  rally: 'Return fast rallies in a neon paddle duel.',
  orbit: 'Dodge meteors and collect stars in orbit.',
  prism: 'Slide matching numbers together to merge prisms.',
  cloud: 'Jump from platform to platform through the clouds.',
  tower: 'Place defenses and hold the path against waves.',
  crystalrun: 'Switch lanes, collect crystals, and keep running.',
  newyork: 'Run city streets and dodge oncoming obstacles.',
  minigolf: 'Aim carefully and sink the ball in as few strokes as you can.',
  salvage: 'Break asteroids, fend off UFOs, and survive with Nova.',
  royal: 'Play a local collection of classic card games in the browser.',
  schrottflitzer: 'Race a scrapyard kart through chaotic browser tracks.',
};

function readText(file) {
  return fs.readFileSync(file, 'utf8');
}

function firstExisting(root, relatives) {
  for (const rel of relatives) {
    const file = path.join(root, rel);
    if (fs.existsSync(file)) return file;
  }
  return null;
}

function hubSources(root) {
  const files = HUB_CANDIDATES.map((rel) => path.join(root, rel)).filter((file) => fs.existsSync(file));
  if (!files.length) throw new Error('No hub HTML found (expected web-assets/index.html or index.html).');
  return files.map((file) => ({ file, text: readText(file) }));
}

function parseObjectLiteral(source, marker) {
  const start = source.indexOf(marker);
  if (start < 0) return null;
  const brace = source.indexOf('{', start);
  if (brace < 0) return null;
  let depth = 0;
  for (let i = brace; i < source.length; i += 1) {
    const ch = source[i];
    if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) return source.slice(brace, i + 1);
    }
  }
  return null;
}

function parseJsStringMap(literal) {
  const map = {};
  if (!literal) return map;
  const re = /([A-Za-z0-9_/-]+)\s*:\s*(['"])(.*?)\2/g;
  let match;
  while ((match = re.exec(literal))) map[match[1]] = match[3];
  return map;
}

function parseJsonObject(literal) {
  if (!literal) return {};
  try {
    return JSON.parse(literal);
  } catch {
    return parseJsStringMap(literal);
  }
}

function discoverTitles(sources) {
  for (const { text } of sources) {
    const literal = parseObjectLiteral(text, 'const titles=');
    const titles = parseJsStringMap(literal);
    if (Object.keys(titles).length) return titles;
  }
  return {};
}

function discoverCovers(sources) {
  for (const { text } of sources) {
    const marker = 'root.HubGameCovers=covers;';
    const idx = text.indexOf(marker);
    if (idx < 0) continue;
    const jsonStart = text.indexOf('{', idx);
    const jsonEnd = text.indexOf('});', jsonStart);
    if (jsonStart < 0 || jsonEnd < 0) continue;
    const covers = parseJsonObject(text.slice(jsonStart, jsonEnd + 1));
    if (Object.keys(covers).length) return covers;
  }
  return {};
}

function discoverPreviewGames(sources) {
  const games = [];
  for (const { text } of sources) {
    const block = text.match(/const games=\[([\s\S]*?)\];/);
    if (!block) continue;
    const re = /\{id:'([^']+)',name:'([^']+)'/g;
    let match;
    while ((match = re.exec(block[1]))) games.push({ id: match[1], name: match[2] });
    if (games.length) return games;
  }
  return games;
}

function discoverServerCatalog(root) {
  const serverFile = path.join(root, 'server.cjs');
  if (!fs.existsSync(serverFile)) throw new Error('server.cjs is required to discover live routes.');
  const server = readText(serverFile);
  const gameMatch = server.match(/\/spiele\\\/\(\?:([a-z0-9|]+)\)/);
  const legalMatch = server.match(/\/\^\\\/\(\?:((?:impressum|datenschutz|legal|privacy|agb)(?:\|(?:impressum|datenschutz|legal|privacy|agb))*)\)/);
  const siteMatch = server.match(/https:\/\/calypso-games\.onrender\.com\//);
  const games = gameMatch ? gameMatch[1].split('|').filter(Boolean) : [];
  const legal = legalMatch ? legalMatch[1].split('|').filter(Boolean) : [];
  if (!games.length) throw new Error('Could not discover game routes from server.cjs.');
  if (!legal.length) throw new Error('Could not discover legal routes from server.cjs.');
  return {
    games,
    legal,
    siteUrl: siteMatch ? siteMatch[0] : DEFAULT_SITE,
  };
}

function englishName(id, titles, preview) {
  if (titles[id] && !/[·]/.test(titles[id])) return titles[id];
  const previewHit = preview.find((game) => game.id === id);
  if (previewHit && !/[äöüÄÖÜß]/.test(previewHit.name)) return previewHit.name;
  return id.replace(/(^|-)([a-z])/g, (_, sep, ch) => (sep ? ' ' : '') + ch.toUpperCase());
}

function absoluteUrl(siteUrl, pathname) {
  return new URL(pathname, siteUrl).href;
}

function discoverCatalog(root = ROOT) {
  const sources = hubSources(root);
  const titles = discoverTitles(sources);
  const covers = discoverCovers(sources);
  const preview = discoverPreviewGames(sources);
  const server = discoverServerCatalog(root);
  const games = server.games.map((id) => {
    const cover = covers[id] || (id === 'royal' ? '/arcade-logo.png' : null);
    return {
      id,
      name: englishName(id, titles, preview),
      path: '/spiele/' + id,
      url: absoluteUrl(server.siteUrl, '/spiele/' + id),
      image: cover ? absoluteUrl(server.siteUrl, cover) : absoluteUrl(server.siteUrl, '/arcade-logo.png'),
      description: ENGLISH_BLURBS[id] || ('Play ' + englishName(id, titles, preview) + ' in the browser.'),
    };
  });
  return {
    siteUrl: server.siteUrl,
    legal: server.legal.map((route) => ({
      id: route,
      path: '/' + route,
      url: absoluteUrl(server.siteUrl, '/' + route),
    })),
    games,
    titles,
    covers,
  };
}

function xmlEscape(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildSitemap(catalog) {
  const urls = [
    catalog.siteUrl,
    ...catalog.legal.map((entry) => entry.url),
    ...catalog.games.map((game) => game.url),
  ];
  const body = urls.map((loc) => '  <url>\n    <loc>' + xmlEscape(loc) + '</loc>\n  </url>').join('\n');
  return '<?xml version="1.0" encoding="UTF-8"?>\n'
    + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + body + '\n'
    + '</urlset>\n';
}

function buildJsonLd(catalog) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Calypso Arcade',
    url: catalog.siteUrl,
    inLanguage: 'en',
    description: 'Browser arcade hub with canvas games, card games, and local play.',
    isPartOf: {
      '@type': 'WebSite',
      name: 'Calypso Arcade',
      url: catalog.siteUrl,
    },
    publisher: {
      '@type': 'Organization',
      name: 'Calypso Arcade',
      url: catalog.siteUrl,
    },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: catalog.games.length,
      itemListElement: catalog.games.map((game, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'VideoGame',
          name: game.name,
          url: game.url,
          description: game.description,
          image: game.image,
          genre: 'Arcade',
          gamePlatform: 'Web browser',
          applicationCategory: 'GameApplication',
          operatingSystem: 'Any',
          playMode: 'SinglePlayer',
          inLanguage: 'en',
        },
      })),
    },
  };
}

function collectPrivateTokens(root) {
  const tokens = new Set();
  const files = [];
  const scriptsDir = path.join(root, 'web-assets', 'js');
  if (fs.existsSync(scriptsDir)) {
    for (const name of fs.readdirSync(scriptsDir)) {
      if (name.startsWith('legal.') && name.endsWith('.js')) files.push(path.join(scriptsDir, name));
    }
  }
  if (!files.length) {
    const fallback = path.join(root, 'index.html');
    if (fs.existsSync(fallback)) files.push(fallback);
  }
  for (const file of files) {
    const text = readText(file);
    for (const match of text.matchAll(/mailto:([^"'\\\s]+)/gi)) tokens.add(match[1]);
    for (const match of text.matchAll(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi)) tokens.add(match[0]);
    let from = 0;
    while (from < text.length) {
      const key = text.indexOf('"body": "', from);
      if (key < 0) break;
      const start = key + 9;
      let end = start;
      while (end < text.length) {
        if (text[end] === '\\') { end += 2; continue; }
        if (text[end] === '"') break;
        end += 1;
      }
      from = end + 1;
      let body;
      try { body = JSON.parse('"' + text.slice(start, end) + '"'); } catch { continue; }
      const lines = body.split(/\n+/).map((line) => line.trim()).filter(Boolean);
      if (!lines.length) continue;
      const looksLikeImpressum = /postal|anschrift|adresse|address|thailand|floor|soi |condo/i.test(body);
      if (!looksLikeImpressum) continue;
      tokens.add(lines[0]);
      for (const line of lines) {
        if (/\d/.test(line) && line.length >= 8) tokens.add(line);
      }
    }
  }
  return [...tokens].filter((token) => token && token.length >= 4);
}

function assertAnonymous(text, tokens) {
  const haystack = String(text);
  if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(haystack)) {
    throw new Error('Generated SEO metadata contains an email address.');
  }
  if (/mailto:/i.test(haystack)) throw new Error('Generated SEO metadata contains a mailto link.');
  for (const token of tokens) {
    if (haystack.includes(token)) {
      throw new Error('Generated SEO metadata contains a private name or address token.');
    }
  }
}

function validateXml(xml) {
  if (!xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')) {
    throw new Error('Sitemap is missing the XML declaration.');
  }
  const stripped = xml.replace(/<\?xml[^?]*\?>/, '').trim();
  const tagRe = /<\/?([A-Za-z_][\w:.-]*)\b[^>]*\/?>/g;
  const stack = [];
  let match;
  let lastIndex = 0;
  while ((match = tagRe.exec(stripped))) {
    const between = stripped.slice(lastIndex, match.index);
    if (/[<>]/.test(between.replace(/&(?:amp|lt|gt|quot|apos);/g, ''))) {
      throw new Error('Sitemap contains unescaped markup.');
    }
    lastIndex = match.index + match[0].length;
    const raw = match[0];
    const name = match[1];
    if (raw.startsWith('</')) {
      const open = stack.pop();
      if (open !== name) throw new Error('Sitemap has mismatched closing tag </' + name + '>.');
    } else if (!raw.endsWith('/>')) {
      stack.push(name);
    }
  }
  if (stack.length) throw new Error('Sitemap has unclosed tags: ' + stack.join(', '));
  if (!/<urlset\b/.test(xml) || !/<\/urlset>/.test(xml)) throw new Error('Sitemap is missing urlset.');
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((entry) => entry[1]);
  if (!locs.length) throw new Error('Sitemap has no loc entries.');
  for (const loc of locs) {
    const decoded = loc.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'");
    const url = new URL(decoded);
    if (url.protocol !== 'https:') throw new Error('Sitemap loc must be https: ' + decoded);
  }
  return locs;
}

function validateJsonLd(data, catalog) {
  if (!data || data['@context'] !== 'https://schema.org') throw new Error('JSON-LD is missing the Schema.org context.');
  if (data['@type'] !== 'CollectionPage') throw new Error('JSON-LD root must be CollectionPage.');
  if (data.inLanguage !== 'en') throw new Error('JSON-LD must be English.');
  const list = data.mainEntity;
  if (!list || list['@type'] !== 'ItemList' || !Array.isArray(list.itemListElement)) {
    throw new Error('JSON-LD must include an ItemList.');
  }
  if (list.numberOfItems !== catalog.games.length) throw new Error('JSON-LD item count does not match the catalog.');
  const seen = new Set();
  for (const entry of list.itemListElement) {
    const item = entry && entry.item;
    if (!item || item['@type'] !== 'VideoGame') throw new Error('Each ItemList entry must be a VideoGame.');
    for (const key of ['name', 'url', 'description', 'genre', 'gamePlatform', 'applicationCategory', 'operatingSystem']) {
      if (typeof item[key] !== 'string' || !item[key]) throw new Error('VideoGame is missing ' + key + '.');
    }
    if (item.inLanguage !== 'en') throw new Error('VideoGame entries must be English.');
    seen.add(item.url);
  }
  for (const game of catalog.games) {
    if (!seen.has(game.url)) throw new Error('JSON-LD is missing catalog game ' + game.id + '.');
  }
  const blob = JSON.stringify(data);
  if (/[äöüÄÖÜß]/.test(blob)) throw new Error('JSON-LD must be 100% English.');
}

function generate(root = ROOT) {
  const catalog = discoverCatalog(root);
  const sitemap = buildSitemap(catalog);
  const jsonld = buildJsonLd(catalog);
  const jsonldText = JSON.stringify(jsonld, null, 2) + '\n';
  const tokens = collectPrivateTokens(root);
  validateXml(sitemap);
  validateJsonLd(jsonld, catalog);
  assertAnonymous(sitemap + '\n' + jsonldText, tokens);
  return { catalog, sitemap, jsonld, jsonldText };
}

function parseArgs(argv) {
  const args = { check: false, out: null, help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--check') args.check = true;
    else if (arg === '--help' || arg === '-h') args.help = true;
    else if (arg === '--out') {
      const dir = argv[i + 1];
      if (!dir || dir.startsWith('-')) throw new Error('--out requires a directory.');
      args.out = dir;
      i += 1;
    } else {
      throw new Error('Unknown argument: ' + arg);
    }
  }
  return args;
}

function printHelp() {
  process.stdout.write(
    'Usage: node scripts/generate-seo-assets.cjs [--check] [--out <dir>]\n'
    + '  default   Dry-run summary on stdout; working tree stays clean.\n'
    + '  --check   Validate generated sitemap XML and JSON-LD, then exit.\n'
    + '  --out     Write sitemap.xml and collection.jsonld into <dir>.\n',
  );
}

function printSummary(result) {
  const { catalog } = result;
  const lines = [
    'Calypso Arcade SEO dry-run',
    'Site: ' + catalog.siteUrl,
    'Legal routes: ' + catalog.legal.map((entry) => entry.path).join(', '),
    'Games (' + catalog.games.length + '): ' + catalog.games.map((game) => game.id).join(', '),
    'Sitemap URLs: ' + (1 + catalog.legal.length + catalog.games.length),
    'JSON-LD: CollectionPage + ItemList of VideoGame',
    '',
    '--- sitemap.xml ---',
    result.sitemap.trimEnd(),
    '',
    '--- collection.jsonld ---',
    result.jsonldText.trimEnd(),
    '',
  ];
  process.stdout.write(lines.join('\n'));
}

function writeOutput(dir, result) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'sitemap.xml'), result.sitemap);
  fs.writeFileSync(path.join(dir, 'collection.jsonld'), result.jsonldText);
}

function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  if (args.help) {
    printHelp();
    return;
  }
  const result = generate(ROOT);
  if (args.check) {
    process.stdout.write('SEO assets valid: ' + result.catalog.games.length + ' games, '
      + result.catalog.legal.length + ' legal routes.\n');
    return;
  }
  if (args.out) {
    writeOutput(path.resolve(args.out), result);
    process.stdout.write('Wrote sitemap.xml and collection.jsonld to ' + path.resolve(args.out) + '\n');
    return;
  }
  printSummary(result);
}

module.exports = {
  ROOT,
  discoverCatalog,
  generate,
  validateXml,
  validateJsonLd,
  collectPrivateTokens,
  parseArgs,
};

if (require.main === module) {
  try {
    main();
  } catch (error) {
    process.stderr.write(String(error && error.message ? error.message : error) + '\n');
    process.exitCode = 1;
  }
}
