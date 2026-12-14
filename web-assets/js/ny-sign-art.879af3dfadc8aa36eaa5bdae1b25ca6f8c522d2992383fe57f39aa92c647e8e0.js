/* Original city graphics. No advertising SDK, requests, tracking or secrets. */
(function(root,factory){'use strict';const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.NYSignArt=api;})(typeof globalThis!=='undefined'?globalThis:this,function(env){
  'use strict';
  const KEYS=Object.freeze(['TS_RUSH','TS_GOLF','TS_TOWER','TS_SHOW','TS_SPACE','SPONSOR','GRAFFITI','TS_CITY']);
  const MURAL_KEYS=Object.freeze(['MURALTRAIN','MURALBLOCK','MURALBIRD']);
  let revision=0,sponsor=null,sponsorImage=null,policy=null,unsubscribe=null,displayAllowed=false;
  function syncPolicy(){
    const current=env.HubAdPolicy;
    if(current!==policy){unsubscribe?.();policy=current;unsubscribe=policy?.subscribe?.(()=>syncPolicy())||null;}
    const value=policy?.snapshot?.(),allowed=value?.allowed===true&&value.adsDisabled===false&&value.exempt!==true;
    if(allowed!==displayAllowed){displayAllowed=allowed;if(sponsor||sponsorImage)revision++;}
    return displayAllowed;
  }
  const text=(s,max)=>String(s||'').replace(/[\u0000-\u001f]/g,'').slice(0,max);
  function setSponsorMessage(o){if(!o||typeof o!=='object')return false;const title=text(o.title,26);if(!title)return false;sponsor=Object.freeze({title,tagline:text(o.tagline,44)});sponsorImage=null;syncPolicy();revision++;return true;}
  // A future authorized direct sponsor can supply decoded artwork. This API
  // never fetches a URL, executes a provider script or reports an impression.
  function setSponsorImage(image){const w=Number(image?.naturalWidth||image?.width),h=Number(image?.naturalHeight||image?.height);if(!w||!h||w>2048||h>2048||w<16||h<16||!env.document)return false;try{const copy=env.document.createElement('canvas');copy.width=256;copy.height=256;const c=copy.getContext('2d');c.drawImage(image,0,0,256,256);c.getImageData(0,0,1,1);sponsorImage=copy;syncPolicy();revision++;return true;}catch{return false;}}
  function resetSponsor(){sponsor=null;sponsorImage=null;revision++;}
  function rounded(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
  function label(c,s,x,y,size,color,max=230){c.font='900 '+size+'px Arial, sans-serif';while(c.measureText(s).width>max&&size>10){c.font='900 '+--size+'px Arial, sans-serif';}c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y);}
  function star(c,x,y,r,color){c.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.43:r;c.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}c.closePath();c.fillStyle=color;c.fill();}
  function flag(c,x,y,w,h){c.save();c.translate(x,y);c.fillStyle='#faf9ef';c.fillRect(0,0,w,h);for(let i=0;i<13;i+=2){c.fillStyle='#b92336';c.fillRect(0,i*h/13,w,h/13);}const cw=w*.4,ch=h*7/13;c.fillStyle='#16355e';c.fillRect(0,0,cw,ch);for(let row=0;row<9;row++)for(let col=0;col<(row%2?5:6);col++)star(c,cw*(col+1+(row%2?.5:0))/7,ch*(row+1)/10,h*.019,'#fff');c.restore();}
  function paintGraffiti(c,key,x,y,w,h){
    if(!['TAGWILD','TAGTHROW'].includes(key))return false;
    c.save();c.translate(x,y);c.scale(w/504,h/240);c.beginPath();c.rect(0,0,504,240);c.clip();
    // Clear the reserved atlas cell so only paint remains on the actual wall,
    // instead of covering its masonry with another rectangular poster.
    c.clearRect(0,0,504,240);
    const wild=key==='TAGWILD';c.save();c.translate(250,121);c.rotate(wild?-.075:.035);c.transform(1,0,-.16,1,0,0);c.font=(wild?'italic 900 ':'900 ')+(wild?'110':'104')+'px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
    const word=wild?'UPTOWN':'FRESH';c.strokeStyle='#253942';c.lineWidth=19;c.strokeText(word,5,4);c.strokeStyle='#f4dec6';c.lineWidth=10;c.strokeText(word,0,0);
    const fill=c.createLinearGradient(0,-65,0,65);fill.addColorStop(0,wild?'#e8ad4c':'#88d9c4');fill.addColorStop(.52,wild?'#df7657':'#43a1a8');fill.addColorStop(1,wild?'#a44967':'#396381');c.fillStyle=fill;c.fillText(word,0,0);
    c.strokeStyle='#f7ead2';c.lineWidth=2;c.beginPath();c.moveTo(-194,-26);c.lineTo(178,-33);c.stroke();c.restore();
    c.strokeStyle=wild?'#b55069':'#409b9a';c.lineWidth=5;c.lineCap='round';for(let i=0;i<8;i++){const xx=56+i*54,yy=155+(i%3)*8;c.beginPath();c.moveTo(xx,yy);c.lineTo(xx+2,yy+13+(i*11)%35);c.stroke();}
    c.strokeStyle='#253942';c.lineWidth=5;c.beginPath();c.moveTo(22,188);c.bezierCurveTo(125,203,328,176,469,189);c.lineTo(451,177);c.moveTo(469,189);c.lineTo(453,201);c.stroke();
    c.font='italic 700 23px Arial, sans-serif';c.textAlign='right';c.fillStyle='#34434a';c.fillText(wild?'NYC / 26':'CITY CREW',463,221);c.restore();return true;
  }
  // Original wall paintings use the existing masonry/sign atlas. Their wider
  // compositions remain readable from the street and receive normal lighting.
  function paintMural(c,key,x,y,w,h){
    if(!MURAL_KEYS.includes(key))return false;
    c.save();c.translate(x,y);c.scale(w/720,h/240);c.beginPath();c.rect(0,0,720,240);c.clip();
    const backgrounds={MURALTRAIN:'#ad6952',MURALBLOCK:'#dbba86',MURALBIRD:'#234c59'};
    c.fillStyle=backgrounds[key];c.fillRect(0,0,720,240);
    if(key==='MURALTRAIN'){
      c.strokeStyle='#8e5241';c.lineWidth=2;for(let yy=0;yy<240;yy+=24){c.beginPath();c.moveTo(0,yy);c.lineTo(720,yy);c.stroke();for(let xx=(yy/24%2)*38;xx<720;xx+=76){c.beginPath();c.moveTo(xx,yy);c.lineTo(xx,yy+24);c.stroke();}}
      c.fillStyle='#233846';c.fillRect(25,183,672,14);c.fillStyle='#b5c7c4';rounded(c,40,51,640,132,15);c.fill();c.fillStyle='#e4dbc6';c.fillRect(47,56,626,9);
      for(let i=0;i<8;i++){const xx=59+i*75;c.fillStyle='#264e5c';rounded(c,xx,73,54,43,5);c.fill();c.fillStyle='#81abb1';c.fillRect(xx+5,78,38,5);}
      c.strokeStyle='#455b61';c.lineWidth=4;for(const xx of [196,419]){c.strokeRect(xx,68,42,106);c.beginPath();c.moveTo(xx+21,68);c.lineTo(xx+21,174);c.stroke();}
      for(const xx of [111,179,532,601]){c.fillStyle='#1b303c';c.beginPath();c.arc(xx,185,16,0,Math.PI*2);c.fill();c.fillStyle='#68808a';c.beginPath();c.arc(xx,185,6,0,Math.PI*2);c.fill();}
      c.save();c.translate(356,140);c.rotate(-.025);c.font='italic 900 59px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.strokeStyle='#22384c';c.lineWidth=12;c.strokeText('CITY BEAT',0,0);c.strokeStyle='#f5dfb4';c.lineWidth=5;c.strokeText('CITY BEAT',0,0);c.fillStyle='#38a8a0';c.fillText('CITY BEAT',0,0);c.restore();
      c.strokeStyle='#dfae49';c.lineWidth=6;c.beginPath();c.moveTo(72,160);c.bezierCurveTo(190,192,480,140,650,164);c.stroke();
    }else if(key==='MURALBLOCK'){
      c.fillStyle='#e5ca9a';c.beginPath();c.arc(495,84,65,0,Math.PI*2);c.fill();
      for(let i=0;i<10;i++){const xx=20+i*69,hh=49+(i*37)%103;c.fillStyle=['#9c493d','#376171','#b67c4d','#4d7169'][i%4];c.fillRect(xx,207-hh,59,hh);c.fillStyle='#ead7ad';for(let yy=222-hh;yy<199;yy+=23)for(let q=0;q<3;q++)c.fillRect(xx+7+q*17,yy,8,11);c.fillStyle='#29434e';c.fillRect(xx-3,202-hh,65,6);if(i%3===0){c.fillRect(xx+15,190-hh,27,11);c.fillRect(xx+18,182-hh,21,8);for(const sx of [xx+19,xx+36])c.fillRect(sx,195-hh,3,9);}}
      c.strokeStyle='#f1dfba';c.lineWidth=10;c.beginPath();c.moveTo(-12,181);c.bezierCurveTo(97,227,116,111,218,156);c.bezierCurveTo(328,201,386,75,494,133);c.bezierCurveTo(578,190,620,173,741,205);c.stroke();
      c.font='900 44px Arial, sans-serif';c.textAlign='left';c.textBaseline='middle';c.strokeStyle='#29434e';c.lineWidth=9;c.strokeText('ON THE BLOCK',33,46);c.fillStyle='#fff1d1';c.fillText('ON THE BLOCK',33,46);
      for(const xx of [332,623])star(c,xx,53,12,'#aa5544');
    }else{
      c.strokeStyle='#376573';c.lineWidth=19;for(let i=0;i<7;i++){c.beginPath();c.moveTo(-50+i*130,250);c.lineTo(120+i*130,-10);c.stroke();}
      c.fillStyle='#e2b861';c.beginPath();c.arc(442,109,86,0,Math.PI*2);c.fill();
      c.fillStyle='#a9bfc2';c.beginPath();c.moveTo(381,157);c.bezierCurveTo(307,181,213,154,153,84);c.lineTo(254,106);c.lineTo(178,31);c.bezierCurveTo(286,54,345,64,392,117);c.bezierCurveTo(416,78,444,62,480,69);c.bezierCurveTo(527,80,525,110,484,137);c.bezierCurveTo(461,178,422,186,381,157);c.fill();
      c.fillStyle='#d0dfd7';c.beginPath();c.moveTo(381,127);c.bezierCurveTo(312,132,268,97,236,73);c.bezierCurveTo(295,86,363,90,381,127);c.fill();
      c.fillStyle='#547b79';c.beginPath();c.moveTo(422,107);c.bezierCurveTo(433,80,459,84,468,108);c.lineTo(462,144);c.lineTo(415,145);c.fill();c.fillStyle='#203d48';c.beginPath();c.arc(477,84,5,0,Math.PI*2);c.fill();c.fillStyle='#e8d9ad';c.beginPath();c.moveTo(501,94);c.lineTo(528,105);c.lineTo(498,112);c.fill();
      c.strokeStyle='#d48868';c.lineWidth=5;for(const xx of [406,435]){c.beginPath();c.moveTo(xx,170);c.lineTo(xx-5,199);c.lineTo(xx+17,201);c.stroke();}
      c.font='900 38px Arial, sans-serif';c.textAlign='left';c.fillStyle='#f0dfbb';c.fillText('CITY WINGS',32,210);star(c,623,63,16,'#ebca83');star(c,586,159,10,'#75b5b0');
    }
    // Broad, deterministic scuffs suggest painted brick without shimmer.
    c.globalAlpha=.09;c.fillStyle='#efe4ce';for(let i=0;i<40;i++){const xx=(i*173+31)%714,yy=(i*83+19)%238;c.fillRect(xx,yy,3+i%7,1+i%3);}c.globalAlpha=1;c.restore();return true;
  }
  function poster(c,key,x,y,w,h){c.save();c.translate(x,y);c.scale(w/256,h/256);const colors={TS_RUSH:['#072c46','#ffab3d'],TS_GOLF:['#123b38','#ddf499'],TS_TOWER:['#24214c','#7ee9db'],TS_SHOW:['#38233f','#f7ca69'],TS_SPACE:['#161d48','#bbd9ff'],SPONSOR:['#184553','#ffcf59'],GRAFFITI:['#433849','#6ce0cf'],TS_CITY:['#143c50','#f1d87c']}[key]||['#142536','#ffe397'];
    const g=c.createLinearGradient(0,0,256,256);g.addColorStop(0,colors[0]);g.addColorStop(1,'#111d31');c.fillStyle=g;c.fillRect(0,0,256,256);c.strokeStyle=colors[1];c.lineWidth=3;c.strokeRect(7,7,242,242);
    if(key==='TS_RUSH'){c.fillStyle='#437b87';for(let i=0;i<8;i++){const hh=35+(i*43)%90;c.fillRect(12+i*30,182-hh,23,hh);c.fillStyle='#a7cddb';for(let yy=190-hh;yy<171;yy+=13)c.fillRect(17+i*30,yy,5,7);c.fillStyle='#437b87';}c.fillStyle='#eab439';rounded(c,63,144,130,40,9);c.fill();c.fillStyle='#203641';c.fillRect(89,129,72,23);c.fillStyle='#a7e0e4';c.fillRect(99,134,50,13);for(const xx of [88,172]){c.beginPath();c.arc(xx,184,11,0,Math.PI*2);c.fillStyle='#122936';c.fill();}star(c,128,92,24,'#ffe3a0');label(c,'NEW YORK',128,37,28,'#fff');label(c,'RUSH',128,66,39,colors[1]);label(c,'RUN THE CITY',128,220,17,'#fff');}
    else if(key==='TS_GOLF'){label(c,'MINIGOLF',128,38,31,'#fff');label(c,'CUP',128,68,30,colors[1]);c.fillStyle='#328971';c.beginPath();c.ellipse(128,165,90,38,-.2,0,Math.PI*2);c.fill();c.fillStyle='#122c31';c.beginPath();c.ellipse(158,158,11,5,0,0,Math.PI*2);c.fill();c.strokeStyle='#f2edca';c.lineWidth=4;c.beginPath();c.moveTo(158,155);c.lineTo(158,106);c.stroke();c.fillStyle='#fb715a';c.beginPath();c.moveTo(160,108);c.lineTo(187,121);c.lineTo(160,132);c.fill();c.beginPath();c.arc(85,175,12,0,Math.PI*2);c.fillStyle='#fff';c.fill();label(c,'PLAY TOGETHER',128,224,18,colors[1]);}
    else if(key==='TS_TOWER'){label(c,'TOWER',128,36,32,'#fff');label(c,'BASTION',128,66,29,colors[1]);for(const [xx,hh]of [[65,58],[127,93],[191,66]]){c.fillStyle='#547e87';c.fillRect(xx-21,197-hh,42,hh);c.fillStyle='#c5e3da';c.fillRect(xx-27,190-hh,54,13);for(let i=0;i<3;i++)c.fillRect(xx-24+i*19,177-hh,11,17);c.fillStyle='#1b3d4e';c.fillRect(xx-8,165,16,32);}star(c,127,111,15,'#ffcf69');label(c,'DEFEND YOUR WORLD',128,227,15,'#fff');}
    else if(key==='TS_SHOW'){for(let i=0;i<16;i++)star(c,18+i*14,18,2,'#e4b153');label(c,'BROADWAY',128,49,29,'#ffdf98');c.fillStyle='#952b59';c.beginPath();c.moveTo(19,80);c.quadraticCurveTo(88,107,36,211);c.lineTo(12,212);c.lineTo(12,80);c.fill();c.beginPath();c.moveTo(237,80);c.quadraticCurveTo(168,107,220,211);c.lineTo(244,212);c.lineTo(244,80);c.fill();star(c,128,140,48,'#f3c56d');label(c,'CITY LIGHTS',128,205,23,'#fff');label(c,'A NEW YORK NIGHT',128,230,13,'#ffdc9b');}
    else if(key==='TS_SPACE'){label(c,'CRYSTAL',128,39,31,'#fff');label(c,'RUN 3D',128,71,30,colors[1]);for(let i=0;i<21;i++)star(c,18+(i*53)%220,91+(i*29)%107,1.5,'#bde4ff');c.strokeStyle='#6d84c4';c.lineWidth=3;c.beginPath();c.ellipse(128,158,78,26,-.3,0,Math.PI*2);c.stroke();c.fillStyle='#73dfe5';c.beginPath();c.moveTo(128,108);c.lineTo(163,151);c.lineTo(128,198);c.lineTo(96,151);c.fill();c.fillStyle='#bafff3';c.beginPath();c.moveTo(128,108);c.lineTo(130,154);c.lineTo(96,151);c.fill();label(c,'CHASE THE LIGHT',128,230,17,'#fff');}
    else if(key==='GRAFFITI'){c.fillStyle='#d2bfab';c.fillRect(0,0,256,256);c.fillStyle='#bcaa98';for(let yy=0;yy<256;yy+=23){c.fillRect(0,yy,256,2);for(let xx=(yy/23%2)*22;xx<256;xx+=44)c.fillRect(xx,yy,2,23);}c.save();c.translate(128,126);c.rotate(-.11);c.textAlign='center';c.font='900 62px Arial';c.lineJoin='round';c.strokeStyle='#28374a';c.lineWidth=12;c.strokeText('NYC',0,10);c.strokeStyle='#f7ede2';c.lineWidth=5;c.strokeText('NYC',0,10);c.fillStyle='#46bfae';c.fillText('NYC',0,10);c.restore();c.strokeStyle='#d45271';c.lineWidth=5;c.beginPath();c.moveTo(39,180);c.bezierCurveTo(76,160,164,202,219,159);c.stroke();star(c,45,81,13,'#edb65d');star(c,213,77,10,'#d45271');}
    else {const permitted=syncPolicy(),o=permitted&&sponsor||{title:'CALYPSO',tagline:'YOUR NEXT ADVENTURE'};label(c,key==='TS_CITY'?'TIMES SQUARE':o.title,128,47,32,'#fff');for(let i=0;i<7;i++){c.fillStyle=i%2?'#6b8e98':'#365f73';c.fillRect(19+i*31,187-(i*37)%77,21,42+(i*37)%77);}star(c,128,115,33,colors[1]);label(c,key==='TS_CITY'?'THE CITY NEVER STOPS':o.tagline,128,226,16,colors[1]);if(key==='SPONSOR'&&permitted&&sponsorImage){try{c.drawImage(sponsorImage,12,12,232,232);label(c,'ADVERTISEMENT',128,239,10,'#fff');}catch{sponsorImage=null;}}}
    c.restore();
  }
  function paintBillboards(canvas){const c=canvas.getContext('2d'),cell=canvas.width/4,k=cell/256;c.fillStyle='#142536';c.fillRect(0,0,canvas.width,canvas.height);const atlas={};KEYS.forEach((key,i)=>{const x=i%4*cell,y=Math.floor(i/4)*cell;poster(c,key,x+4*k,y+4*k,248*k,248*k);atlas[key]=[2+(x+5*k)/canvas.width,1-(y+251*k)/canvas.height,2+(x+251*k)/canvas.width,1-(y+5*k)/canvas.height,1,'billboard'];});return atlas;}
  // Setters only prepare safe local content. Call HubAdPolicy.refresh() to
  // activate it after server approval. invalidate() hides it immediately.
  return{KEYS,MURAL_KEYS,flag,poster,paintMural,paintGraffiti,paintBillboards,setSponsorMessage,setSponsorImage,resetSponsor,get revision(){syncPolicy();return revision;}};
});
