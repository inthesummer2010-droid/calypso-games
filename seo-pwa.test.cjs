'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createServer}=require('./server.cjs');

const root=__dirname;
const SITE='https://calypso-games.onrender.com';
const ORIGINAL_WEB_HTML_BYTES=171021;
const GAMES=[
  ['Ultimate Arena','/spiele/arena'],
  ['Snake','/spiele/snake'],
  ['Neon Breaker','/spiele/breaker'],
  ['Neon Rally','/spiele/rally'],
  ['Orbit Dash','/spiele/orbit'],
  ['Prism Merge','/spiele/prism'],
  ['Cloud Hop','/spiele/cloud'],
  ['Tower Bastion','/spiele/tower'],
  ['Crystal Run 3D','/spiele/crystalrun'],
  ['New York Rush','/spiele/newyork'],
  ['Minigolf Cup','/spiele/minigolf'],
  ['Neon Salvage','/spiele/salvage'],
  ['Royal Cards','/spiele/royal'],
  ['Schrottflitzer','/spiele/schrottflitzer']
];

function read(name){return fs.readFileSync(path.join(root,name),'utf8');}

test('index documents keep SEO tags and drop the inline favicon',()=>{
  for(const name of ['index.html','web-assets/index.html']){
    const html=read(name);
    assert.match(html,/<title>Calypso Arcade – Free Browser Games Hub<\/title>/);
    assert.match(html,/<meta name="description" content="[^"]+">/);
    assert.match(html,/<link rel="canonical" href="https:\/\/calypso-games\.onrender\.com\/">/);
    assert.match(html,/<meta property="og:type" content="website">/);
    assert.match(html,/<meta property="og:title" content="Calypso Arcade – Free Browser Games Hub">/);
    assert.match(html,/<meta property="og:description" content="[^"]+">/);
    assert.match(html,/<meta property="og:url" content="https:\/\/calypso-games\.onrender\.com\/">/);
    assert.match(html,/<meta property="og:site_name" content="Calypso Arcade">/);
    assert.match(html,/<meta name="twitter:card" content="summary">/);
    assert.match(html,/<meta name="twitter:title" content="Calypso Arcade – Free Browser Games Hub">/);
    assert.match(html,/<meta name="twitter:description" content="[^"]+">/);
    assert.match(html,/<link rel="manifest" href="\/manifest\.webmanifest">/);
    assert.match(html,/<meta name="theme-color" content="#101b29">/);
    assert.match(html,/<link rel="icon" href="\/favicon\.svg" type="image\/svg\+xml">/);
    assert.equal(html.includes('rel="icon" href="data:image/svg+xml;base64,'),false,name);
    const ld=html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/);
    assert.ok(ld,name+' JSON-LD');
    const data=JSON.parse(ld[1]);
    const types=data['@graph'].map(node=>node['@type']);
    assert.deepEqual(types,['WebApplication','ItemList']);
    const list=data['@graph'][1];
    assert.equal(list.numberOfItems,GAMES.length);
    assert.equal(list.itemListElement.length,GAMES.length);
    for(const [i,[game,route]] of GAMES.entries()){
      assert.equal(list.itemListElement[i].name,game);
      assert.equal(list.itemListElement[i].url,SITE+route);
    }
    const publicCopy=[
      html.match(/<title>([^<]+)<\/title>/)[1],
      html.match(/<meta name="description" content="([^"]+)">/)[1],
      html.match(/<meta property="og:description" content="([^"]+)">/)[1],
      html.match(/<meta name="twitter:description" content="([^"]+)">/)[1],
      ld[1]
    ].join('\n');
    for(const banned of ['Hua Hin','Soi Hua','Prachuap','inthesummer2010','gmail.com','Pfarrberg','Meerane']){
      assert.equal(publicCopy.includes(banned),false,banned);
    }
  }
  const served=fs.statSync(path.join(root,'web-assets','index.html')).size;
  assert.ok(served<ORIGINAL_WEB_HTML_BYTES*0.6,'web-assets/index.html shrank by more than 40%');
});

test('external favicon files keep the original icon bytes',()=>{
  const logo=fs.readFileSync(path.join(root,'arcade-logo.svg'));
  const favicon=fs.readFileSync(path.join(root,'favicon.svg'));
  assert.equal(Buffer.compare(logo,favicon),0);
  const png=fs.readFileSync(path.join(root,'favicon.png'));
  assert.equal(png.subarray(0,8).equals(Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a])),true);
  assert.equal(Buffer.compare(png,fs.readFileSync(path.join(root,'arcade-logo.png'))),0);
  const ico=fs.readFileSync(path.join(root,'favicon.ico'));
  assert.equal(ico.readUInt16LE(2),1);
  assert.equal(ico.includes(png),true);
});

test('robots, sitemap, and manifest files list the live public URLs',()=>{
  const robots=read('robots.txt');
  for(const line of ['Allow: /','Allow: /impressum','Allow: /datenschutz','Allow: /legal','Allow: /privacy','Sitemap: https://calypso-games.onrender.com/sitemap.xml']){
    assert.match(robots,new RegExp('^'+line.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$','m'));
  }
  const sitemap=read('sitemap.xml');
  for(const route of ['/','/impressum','/datenschutz','/legal','/privacy','/online',...GAMES.map(([,route])=>route)]){
    assert.match(sitemap,new RegExp('<loc>'+SITE+(route==='/'?'/':route)+'</loc>'));
  }
  const manifest=JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.name,'Calypso Arcade');
  assert.equal(manifest.start_url,'/');
  assert.equal(manifest.theme_color,'#101b29');
  assert.ok(manifest.icons.some(icon=>icon.src==='/favicon.svg'));
  assert.ok(manifest.icons.some(icon=>icon.src==='/favicon.png'));
});

test('server publishes robots, sitemap, manifest, favicon, and a smaller hub document',async()=>{
  const app=createServer();
  const addr=await app.listen(0,'127.0.0.1');
  const origin='http://127.0.0.1:'+addr.port;
  try{
    const checks=[
      ['/robots.txt','text/plain'],
      ['/sitemap.xml','xml'],
      ['/manifest.webmanifest','manifest+json'],
      ['/favicon.svg','image/svg+xml'],
      ['/favicon.png','image/png'],
      ['/favicon.ico','image/x-icon']
    ];
    for(const [route,type] of checks){
      const res=await fetch(origin+route);
      assert.equal(res.status,200,route);
      assert.match(res.headers.get('content-type')||'',new RegExp(type.replace('+','\\+')));
      const body=Buffer.from(await res.arrayBuffer());
      assert.ok(body.length>0,route);
      if(route==='/favicon.svg')assert.equal(Buffer.compare(body,fs.readFileSync(path.join(root,'favicon.svg'))),0);
    }
    const home=await fetch(origin+'/');
    assert.equal(home.status,200);
    const html=await home.text();
    assert.match(html,/<title>Calypso Arcade – Free Browser Games Hub<\/title>/);
    assert.match(html,/\/favicon\.svg/);
    assert.equal(html.includes('data:image/svg+xml;base64,'),false);
    assert.ok(Buffer.byteLength(html)<ORIGINAL_WEB_HTML_BYTES*0.6);
    const robots=await (await fetch(origin+'/robots.txt')).text();
    assert.match(robots,/Sitemap: https:\/\/calypso-games\.onrender\.com\/sitemap\.xml/);
    const sitemap=await (await fetch(origin+'/sitemap.xml')).text();
    assert.match(sitemap,/<loc>https:\/\/calypso-games\.onrender\.com\/privacy<\/loc>/);
    const manifest=await (await fetch(origin+'/manifest.webmanifest')).json();
    assert.equal(manifest.theme_color,'#101b29');
  }finally{await app.close();}
});
