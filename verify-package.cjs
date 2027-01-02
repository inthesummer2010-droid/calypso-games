'use strict';
// Run before uploading, from any directory: node verify-package.cjs [package-folder]
const fs=require('node:fs'),path=require('node:path');
function verify(root=__dirname){
 const errors=[],required=new Set(['Dockerfile','.dockerignore','package.json','pnpm-lock.yaml','index.html']);
 const read=name=>{try{return fs.readFileSync(path.join(root,name),'utf8');}catch{return '';}};
 const docker=read('Dockerfile'),ignore=read('.dockerignore').split(/\r?\n/).map(x=>x.trim()).filter(x=>x&&!x.startsWith('#'));
 function included(name){let yes=true;for(let rule of ignore){const allow=rule.startsWith('!');if(allow)rule=rule.slice(1);rule=rule.replace(/^\//,'').replace(/\/$/,'');const re=new RegExp('^'+rule.split('*').map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('.*')+'$');if(re.test(name))yes=allow;}return yes;}
 for(const line of docker.replace(/\\\r?\n/g,' ').split(/\r?\n/)){
  const copy=line.match(/^\s*COPY\s+(.+)$/i);if(!copy)continue;
  if(copy[1].startsWith('--')){errors.push('Nicht unterstützte COPY-Option: '+line);continue;}
  let entries;try{entries=copy[1].trim().startsWith('[')?JSON.parse(copy[1]):copy[1].trim().split(/\s+/);}catch{errors.push('Ungültige COPY-Zeile: '+line);continue;}
  for(const name of entries.slice(0,-1))required.add(name.replace(/^\.\//,''));
 }
 if(required.has('royal-cards')){required.add('royal-cards/runtime-manifest.json');try{const manifest=JSON.parse(read('royal-cards/runtime-manifest.json'));for(const [file,hash]of Object.entries(manifest)){if(file.includes('..')||file.startsWith('/')){errors.push('Ungültiger Royal-Ressourcenpfad');continue;}const name='royal-cards/'+file;required.add(name);try{if(require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(root,name))).digest('hex')!==hash)errors.push('Royal-Ressource veraltet: '+name);}catch{errors.push('Royal-Ressource fehlt: '+name);}}if(Object.keys(manifest).filter(n=>n.endsWith('.svg')).length!==52)errors.push('Royal-Kartenbestand ist unvollständig');}catch{errors.push('Royal-Ressourcenmanifest fehlt oder ist ungültig');}}
 if(required.has('web-assets')){
  required.add('web-assets/index.html');required.add('web-assets/manifest.json');
  try{
   const manifest=JSON.parse(read('web-assets/manifest.json')),names=Object.keys(manifest).sort();
   // Bildpfade stehen auch in den ausgelagerten Skripten (build-web-split.py)
   const scripts=(()=>{try{return Object.keys(JSON.parse(read('web-assets/scripts-manifest.json')||'{}')).filter(n=>n.endsWith('.js')).map(n=>read('web-assets/'+n)).join('\n');}catch{return '';}})();
   const html=read('web-assets/index.html')+scripts,references=[...new Set(Array.from(html.matchAll(/\/web-assets\/([a-z-]+\.[a-f0-9]{64}\.(?:webp|png))/g),m=>m[1]))].sort();
   if(names.length!==15||JSON.stringify(names)!==JSON.stringify(references))throw Error('HTML und Bildmanifest stimmen nicht überein');
   for(const name of names){
    const match=name.match(/^[a-z]+(?:-[a-z]+)?\.([a-f0-9]{64})\.(?:webp|png)$/);
    if(!match||match[1]!==manifest[name])throw Error('Ungültiger Bildpfad: '+name);
    const file='web-assets/'+name;required.add(file);
    const hash=require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex');
    if(hash!==match[1])throw Error('Beschädigte Bilddatei: '+name);
   }
  }catch(error){errors.push('Web-Bilder unvollständig: '+error.message);}
  // Auftrag 2026-007 B: ausgelagerte Skripte und NY-Geometrie (build-web-split.py)
  try{
   const raw=read('web-assets/scripts-manifest.json');
   if(raw){
    required.add('web-assets/scripts-manifest.json');
    const list=JSON.parse(raw),html=read('web-assets/index.html');
    for(const m of html.matchAll(/\/web-assets\/(js\/[a-z0-9-]+\.[a-f0-9]{64}\.js)/g))if(!Object.hasOwn(list,m[1]))throw Error('Skript fehlt im Manifest: '+m[1]);
    for(const [name,hash]of Object.entries(list)){
     const match=name.match(/^(?:js\/[a-z0-9]+(?:-[a-z0-9]+)*|ny-city-geometry)\.([a-f0-9]{64})\.(?:js|bin)$/);
     if(!match||match[1]!==hash)throw Error('Ungültiger Dateiname: '+name);
     const file='web-assets/'+name;required.add(file);
     if(require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex')!==hash)throw Error('Beschädigte Datei: '+name);
    }
   }else if(/<script src="\/web-assets\/js\//.test(read('web-assets/index.html')))throw Error('scripts-manifest.json fehlt');
  }catch(error){errors.push('Ausgelagerte Web-Skripte unvollständig: '+error.message);}
 }
 if(required.has('portal')){
  for(const name of ['index.html','portal.css','portal.js','covers/salvage.svg'])required.add('portal/'+name);
  try{for(const file of fs.readdirSync(path.join(root,'portal','covers')))required.add('portal/covers/'+file);}catch{errors.push('Portal-Cover fehlen');}
 }
 if(required.has('audio')){
  required.add('audio/CREDITS.txt');
  try{
   for(const folder of ['sfx','music'])for(const file of fs.readdirSync(path.join(root,'audio',folder)))required.add('audio/'+folder+'/'+file);
  }catch{errors.push('CC0-Audio fehlt');}
 }
 if(required.has('spiele')){
  for(const slug of ['neon-monster-truck-stunt','neon-galaxy-pinball','neon-paintball-arena','neon-helicopter-rescue','neon-sniper-range','neon-harbor-fishing','neon-minigolf-cosmos','neon-tower-defense','neon-survivors','neon-snake-royale','neon-billiards-8ball','neon-rhythm-drums']){
   required.add('spiele/'+slug+'/index.html');
   try{for(const file of fs.readdirSync(path.join(root,'spiele',slug),{recursive:true})){const name='spiele/'+slug+'/'+String(file).replace(/\\/g,'/');if(fs.statSync(path.join(root,name)).isFile())required.add(name);}}catch{errors.push('HTML5-Spiel fehlt: '+slug);}
  }
  for(const name of ['schrottflitzer.js','schrottflitzer.css','preview.webm','preview.mp4','ASSETS.md','CREDITS.md','licenses/three.js-LICENSE.txt','licenses/CC0-1.0-Universal.txt','assets/audio/licenses/Kenney_Impact_Sounds_License.txt','assets/audio/licenses/Kenney_Interface_Sounds_License.txt','assets/audio/licenses/Kenney_Music_Jingles_License.txt'])required.add('spiele/schrottflitzer/'+name);
  const audio='spiele/schrottflitzer/assets/audio';required.add(audio);
  try{const files=fs.readdirSync(path.join(root,audio));if(!files.some(n=>/\.(mp3|ogg|wav)$/.test(n)))errors.push('Schrottflitzer-Audio fehlt');for(const n of files)required.add(audio+'/'+n);}catch{errors.push('Schrottflitzer-Audioordner fehlt');}
 }
 if(required.has('music')){
  required.add('music/manifest.json');required.add('music/CREDITS.txt');
  try{const catalogue=JSON.parse(read('music/manifest.json'));if(catalogue.publication?.status!=='licensed')throw new Error('Keine dokumentierte Veröffentlichungsfreigabe – Musik nicht paketieren');const ids=new Set(['hub','arena','snake','breaker','rally','orbit','salvage','prism','cloud','tower','crystalrun','newyork','minigolf','royal']);
   if(catalogue.version!==1||!Array.isArray(catalogue.tracks)||catalogue.tracks.length!==ids.size)throw new Error('14 Stücke erwartet');
   for(const track of catalogue.tracks){if(!ids.delete(track.id)||track.file!==track.id+'.mp3'||!/^[a-f0-9]{64}$/.test(track.sha256))throw new Error('Ungültiger Musikeintrag');const name='music/'+track.file;required.add(name);try{const bytes=fs.readFileSync(path.join(root,name));if(bytes.length!==track.bytes||require('node:crypto').createHash('sha256').update(bytes).digest('hex')!==track.sha256)errors.push('Musikdatei veraltet/beschädigt: '+name);}catch{errors.push('Musikdatei fehlt: '+name);}}
  }catch(e){errors.push('Musikmanifest fehlt oder ist ungültig: '+e.message);}
 }
 const queue=[...required];for(let i=0;i<queue.length;i++){
  const name=queue[i],parts=name.split('/');let current=root,exists=true;
  for(const part of parts){try{if(!fs.readdirSync(current).includes(part)){exists=false;break;}current=path.join(current,part);}catch{exists=false;break;}}
  if(!exists){errors.push('Pflichtdatei fehlt oder falsche Groß-/Kleinschreibung: '+name);continue;}
  if(!['Dockerfile','.dockerignore'].includes(name)&&!included(name))errors.push('.dockerignore schließt benötigte Datei aus: '+name);
  if(fs.statSync(current).isDirectory())continue;
  if(!/\.(cjs|js)$/.test(name)||name.startsWith('web-assets/'))continue; // Browser-Skripte laden nichts per require
  for(const match of read(name).matchAll(/require\(\s*['"](\.\.?\/[^'"]+)['"]\s*\)/g)){
   let dependency=path.posix.normalize(path.posix.join(path.posix.dirname(name),match[1]));
   if(!path.posix.extname(dependency))dependency+='.js';
   if(dependency.startsWith('../')){errors.push('Abhängigkeit außerhalb des Pakets: '+dependency);continue;}
   if(!required.has(dependency)){required.add(dependency);queue.push(dependency);errors.push('Server-Abhängigkeit fehlt im Docker-COPY: '+dependency);}
  }
 }
 if(!docker.trim())errors.push('Dockerfile ist leer oder fehlt.');
 return {ok:errors.length===0,files:[...required].filter(name=>{try{return fs.statSync(path.join(root,name)).isFile();}catch{return true;}}).sort(),errors};
}
if(require.main===module){const result=verify(path.resolve(process.argv[2]||__dirname));if(!result.ok){console.error('Uploadpaket unvollständig:\n'+result.errors.map(x=>' • '+x).join('\n'));process.exitCode=1;}else console.log('Uploadpaket geprüft: '+result.files.length+' Pflichtdateien, Docker-Freigaben und Server-Abhängigkeiten vollständig.');}
module.exports={verify};
