'use strict';
const fs=require('node:fs'),path=require('node:path');

function hostName(req){
  return String(req.headers.host||'').split(':')[0].replace(/^\[|\]$/g,'').toLowerCase();
}
function isLocalRequest(req,clientAddress){
  const host=hostName(req);
  const ip=String(clientAddress?clientAddress(req):req.socket?.remoteAddress||'');
  const hostOk=host==='localhost'||host==='127.0.0.1'||host==='::1';
  const ipOk=ip==='127.0.0.1'||ip==='::1'||ip==='::ffff:127.0.0.1';
  return hostOk&&ipOk;
}
function markdownOf(state){
  const lines=['# QA-Fehlerbericht',''];
  for(const [id,game] of Object.entries(state.games||{})){
    lines.push('## '+id+' — '+(game.status||'ungeprueft'));
    for(const bug of game.bugs||[]){
      lines.push('- ['+(bug.resolved?'x':' ')+'] '+(bug.severity||'klein')+' · '+(bug.tags||[]).join(', ')+' · '+(bug.text||''));
    }
    lines.push('');
  }
  return lines.join('\n');
}
function createQaApi({dir,clientAddress}={}){
  const folder=dir||path.join(__dirname,'data');
  const jsonFile=path.join(folder,'qa-bugs.json');
  const mdFile=path.join(folder,'qa-bugs.md');
  function readBody(req){
    return new Promise((resolve,reject)=>{
      let raw='',size=0;
      req.on('data',chunk=>{size+=chunk.length;if(size>2_000_000){reject(Object.assign(new Error('too_large'),{status:413}));req.destroy();return;}raw+=chunk;});
      req.on('end',()=>{try{resolve(raw?JSON.parse(raw):{});}catch{reject(Object.assign(new Error('invalid_input'),{status:400}));}});
      req.on('error',reject);
    });
  }
  function json(res,status,value){
    res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
    res.end(JSON.stringify(value));
  }
  async function handle(req,res,url){
    if(url.pathname!=='/api/qa-bugs')return false;
    if(!isLocalRequest(req,clientAddress)){json(res,403,{error:'forbidden'});return true;}
    if(req.method==='GET'){
      let state={games:{}};
      try{state=JSON.parse(fs.readFileSync(jsonFile,'utf8'));}catch{}
      json(res,200,{ok:true,local:true,state});
      return true;
    }
    if(req.method==='POST'){
      try{
        const body=await readBody(req);
        const state=body&&typeof body==='object'&&body.state&&typeof body.state==='object'?body.state:body;
        if(!state||typeof state!=='object'||Array.isArray(state)){json(res,400,{error:'invalid_input'});return true;}
        fs.mkdirSync(folder,{recursive:true});
        fs.writeFileSync(jsonFile,JSON.stringify(state,null,2));
        fs.writeFileSync(mdFile,markdownOf(state));
        json(res,200,{ok:true,saved:true});
      }catch(error){json(res,error.status||400,{error:error.message||'invalid_input'});}
      return true;
    }
    json(res,405,{error:'method'});
    return true;
  }
  return {handle,isLocalRequest};
}
module.exports={createQaApi,isLocalRequest};
