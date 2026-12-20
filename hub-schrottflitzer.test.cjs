'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {createServer}=require('./server.cjs');

test('Hub mountet Schrottflitzer mit Same-Origin-WebSocket ohne :8787',async()=>{
  const hub=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
  const web=fs.readFileSync(path.join(__dirname,'web-assets','index.html'),'utf8');
  for(const html of [hub,web]){
    assert.match(html,/serverUrl:\(root\.location\?\.protocol==='https:'\?'wss:':'ws:'\)\+'\/\/'\+root\.location\.host\+'\/schrottflitzer'/);
    assert.doesNotMatch(html,/schrottflitzer[\s\S]{0,400}:8787/);
  }
  const client=fs.readFileSync(path.join(__dirname,'spiele','schrottflitzer','schrottflitzer.js'),'utf8');
  assert.match(client,/export \{\s*\w+ as mount/);
  assert.match(client,/Kino-Kamera/);
  assert.match(client,/\/schrottflitzer/);
  assert.doesNotMatch(client,/:8787/);
  assert.match(client,/assets\/models\/downloads/);
});

test('Live-Server liefert Kino-Upgrade, Modelle und Health',async()=>{
  const app=createServer();
  const addr=await app.listen(0,'127.0.0.1');
  const base='http://127.0.0.1:'+addr.port;
  try{
    const health=await fetch(base+'/health');
    assert.equal(health.status,200);
    const page=await fetch(base+'/');
    assert.equal(page.status,200);
    const html=await page.text();
    assert.match(html,/\/schrottflitzer/);
    const js=await fetch(base+'/spiele/schrottflitzer/schrottflitzer.js');
    assert.equal(js.status,200);
    const body=await js.text();
    assert.match(body,/Kino-Kamera/);
    assert.doesNotMatch(body,/:8787/);
    const css=await fetch(base+'/spiele/schrottflitzer/schrottflitzer.css');
    assert.equal(css.status,200);
    const model=await fetch(base+'/spiele/schrottflitzer/assets/models/downloads/car__Cz6yDaUcM9.glb');
    assert.equal(model.status,200);
    assert.equal(model.headers.get('content-type'),'model/gltf-binary');
    const magic=Buffer.from(await model.arrayBuffer()).subarray(0,4).toString();
    assert.equal(magic,'glTF');
    const cfg=await fetch(base+'/online-config.json');
    const online=await cfg.json();
    assert.match(online.serverUrl,/\/play$/);
  }finally{await app.close();}
});
