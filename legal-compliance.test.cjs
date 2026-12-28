'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createServer}=require('./server.cjs');

const root=__dirname;
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const webHtml=fs.readFileSync(path.join(root,'web-assets','index.html'),'utf8');
const scripts=JSON.parse(fs.readFileSync(path.join(root,'web-assets','scripts-manifest.json'),'utf8'));
const legalName=Object.keys(scripts).find(name=>name.startsWith('js/legal.'));
const legal=fs.readFileSync(path.join(root,'web-assets',legalName),'utf8');

test('legal copy in all four languages uses the Hua Hin address and a real mailto',()=>{
  for(const source of [html,legal]){
    assert.match(source,/85\/103 Soi Hua Don 8/);
    assert.match(source,/Baan View Viman Condo, 7th Floor, Nong Kae, Hua Hin/);
    assert.match(source,/Prachuap Khiri Khan 77110/);
    assert.match(source,/mailto:inthesummer2010@gmail.com/);
    assert.equal(source.includes('Pfarrberg 17a'),false);
    assert.equal(source.includes('08393 Meerane'),false);
    assert.equal(source.includes('wechselnde Länder'),false);
    assert.equal(source.includes('operator age corrected'),false);
    assert.equal(source.includes('Ihre E-Mail-Adresse'),false);
    assert.equal(source.includes('deutschen Postadresse'),false);
    assert.equal(source.includes('German postal address'),false);
    assert.equal(source.includes('noch zu klären'),false);
    assert.match(source,/Freiwillige Google-Anmeldung/);
    assert.match(source,/Optional Google sign-in/);
    assert.match(source,/Connexion Google facultative/);
    assert.match(source,/Acceso opcional con Google/);
    assert.match(source,/Microsoft- und Discord-Anmeldung/);
    assert.match(source,/Microsoft and Discord sign-in/);
    assert.match(source,/Connexion Microsoft et Discord/);
    assert.match(source,/Acceso con Microsoft y Discord/);
    assert.match(source,/Öffnungs- und Klicktracking ist für diese Transaktionsnachrichten ausgeschaltet/);
    assert.match(source,/Open and click tracking is disabled for these transactional messages/);
  }
});

test('children copy states the 16+ or parental-consent registration rule',()=>{
  for(const source of [html,legal]){
    assert.match(source,/mindestens 16 Jahre alt/);
    assert.match(source,/at least 16 years old/);
    assert.match(source,/au moins 16 ans/);
    assert.match(source,/al menos 16 años/);
    assert.equal(source.includes('noch zu klären'),false);
  }
  assert.match(html,/ageConfirmed:true/);
  const socialName=Object.keys(scripts).find(name=>name.startsWith('js/social.'));
  const social=fs.readFileSync(path.join(root,'web-assets',socialName),'utf8');
  assert.match(social,/ageConfirmed:true/);
});

test('unused advertising preparation is not delivered',()=>{
  const adminName=Object.keys(scripts).find(name=>name.startsWith('js/admin.'));
  const admin=fs.readFileSync(path.join(root,'web-assets',adminName),'utf8');
  for(const source of [html,webHtml,admin]){
    assert.equal(source.includes('ADVERTISING_ENABLED'),false);
    assert.equal(source.includes('adsbygoogle'),false);
    assert.equal(source.includes('pagead2.googlesyndication.com'),false);
    assert.equal(source.includes('root.HubRewardAds=api'),false);
  }
  assert.equal(admin.includes('this.drawExemptions()'),false);
});

test('legal routes return the hub document with HTTP 200',async()=>{
  const app=createServer();
  const addr=await app.listen(0,'127.0.0.1');
  try{
    for(const route of ['/impressum','/datenschutz','/legal','/privacy','/impressum/','/privacy/']){
      const res=await fetch('http://127.0.0.1:'+addr.port+route);
      assert.equal(res.status,200,route);
      assert.match(res.headers.get('content-type')||'',/text\/html/);
      const body=await res.text();
      assert.match(body,/Calypso Arcade/);
    }
    const missing=await fetch('http://127.0.0.1:'+addr.port+'/not-a-legal-page');
    assert.equal(missing.status,404);
  }finally{await app.close();}
});

test('account registration requires age or parental consent and guest play stays open',async()=>{
  const {PGlite}=require('@electric-sql/pglite');
  const db=new PGlite();
  const app=createServer({socialDb:db});
  const addr=await app.listen(0,'127.0.0.1');
  const origin='http://127.0.0.1:'+addr.port;
  const post=(pathName,body)=>fetch(origin+pathName,{method:'POST',headers:{'Content-Type':'application/json',Origin:origin},body:JSON.stringify(body)});
  try{
    const guest=await fetch(origin+'/');
    assert.equal(guest.status,200);
    const denied=await post('/social/register',{name:'Gastkind',username:'gastkind',password:'long-enough-password',avatar:0,publicProfile:false});
    assert.equal(denied.status,400);
    assert.equal((await denied.json()).error,'age_required');
    const created=await post('/social/register',{name:'Gastkind',username:'gastkind',password:'long-enough-password',avatar:0,publicProfile:false,ageConfirmed:true});
    assert.equal(created.status,201);
    const session=await created.json();
    assert.equal(typeof session.token,'string');
  }finally{await app.close();await db.close();}
});
