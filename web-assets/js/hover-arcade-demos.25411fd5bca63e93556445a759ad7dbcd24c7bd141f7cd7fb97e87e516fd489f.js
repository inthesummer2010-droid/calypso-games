/* Deterministic cover demos only. No game state, timers, input or network. */
(function(root,factory){
  'use strict';
  const demos=factory();
  if(typeof module==='object'&&module.exports)module.exports=demos;
  else root.ArcadeHoverDemos=demos;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const clamp=v=>Math.max(0,Math.min(1,v));
  const mix=(a,b,p)=>a+(b-a)*p;
  const smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
  const rr=(c,H,x,y,w,h,r,fill,stroke)=>H.roundRect(c,x,y,w,h,r,fill,stroke);
  const circle=(c,H,x,y,r,fill)=>H.circle(c,x,y,r,fill);
  function poly(c,points,fill,stroke){
    c.beginPath();points.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();
    c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1.5;c.stroke();}
  }
  function bg(c,accent){
    const g=c.createLinearGradient(0,0,640,480);g.addColorStop(0,'#09182b');g.addColorStop(.65,'#0b2138');g.addColorStop(1,'#071421');
    c.fillStyle=g;c.fillRect(0,0,640,480);
    const glow=c.createRadialGradient(450,300,10,450,300,320);glow.addColorStop(0,accent+'16');glow.addColorStop(1,accent+'00');c.fillStyle=glow;c.fillRect(0,0,640,480);
  }
  function arenaBoard(c,H,covers=[[238,239,164,28],[238,329,164,28],[306,137,28,60],[306,385,28,48]]){
    rr(c,H,26,111,588,340,18,'#0b1728','#34516a');
    c.save();c.beginPath();c.rect(28,113,584,336);c.clip();
    c.strokeStyle='#193047';c.lineWidth=1;
    for(let x=50;x<610;x+=28){c.beginPath();c.moveTo(x,114);c.lineTo(x,449);c.stroke();}
    for(let y=131;y<450;y+=28){c.beginPath();c.moveTo(28,y);c.lineTo(612,y);c.stroke();}c.restore();
    for(const [x,y,w,h]of covers){rr(c,H,x,y+5,w,h,7,'#030b14');rr(c,H,x,y,w,h,7,'#41576e','#71879b');rr(c,H,x+3,y+3,w-6,5,3,'#7690a5');}
  }
  function pathAt(points,t){
    if(t<=points[0][0])return{x:points[0][1],y:points[0][2]};
    for(let i=1;i<points.length;i++){if(t<=points[i][0]){const a=points[i-1],b=points[i],p=(t-a[0])/(b[0]-a[0]);return{x:mix(a[1],b[1],p),y:mix(a[2],b[2],p)};}}
    const p=points[points.length-1];return{x:p[1],y:p[2]};
  }
  function pickup(c,H,x,y,alpha){
    c.save();c.globalAlpha=alpha;
    poly(c,[[x,y-12],[x+10,y-5],[x+10,y+6],[x,y+13],[x-10,y+6],[x-10,y-5]],'#ffcc61','#fff0b0');
    c.strokeStyle='#996123';c.lineWidth=2;c.beginPath();c.moveTo(x-2,y-5);c.lineTo(x+3,y-5);c.lineTo(x-2,y+4);c.lineTo(x+3,y+4);c.stroke();c.restore();
  }
  function marker(c,H,p,color,shape){
    c.save();c.shadowColor='#0009';c.shadowBlur=4;c.shadowOffsetY=4;
    if(shape==='hex')poly(c,[[p.x,p.y-17],[p.x+15,p.y-8],[p.x+15,p.y+8],[p.x,p.y+17],[p.x-15,p.y+8],[p.x-15,p.y-8]],color,'#c7edff');
    else poly(c,[[p.x,p.y-17],[p.x+17,p.y],[p.x,p.y+17],[p.x-17,p.y]],color,'#ffc5cd');
    c.restore();
    if(shape==='hex'){c.strokeStyle='#d7f3ff';c.lineWidth=2;c.beginPath();c.moveTo(p.x-5,p.y-5);c.lineTo(p.x+6,p.y);c.lineTo(p.x-5,p.y+5);c.stroke();}
    else{c.fillStyle='#ffd1d5';c.fillRect(p.x-5,p.y-2,10,4);}
  }
  const arenaRoute=[[0,156,345],[.65,190,345],[1.35,201,220],[2.05,268,220],[2.85,367,220],[3.55,451,209],[4.2,475,280],[4.8,493,367]];
  const pursuerRoute=[[0,107,380],[.65,145,380],[1.35,174,290],[2.05,190,220],[2.85,289,220],[3.55,385,220],[4.2,447,244],[4.8,466,332]];
  function arena(c,t,H){
    t=Math.max(0,Math.min(4.8,t));c.save();bg(c,'#60a5ff');arenaBoard(c,H);
    pickup(c,H,450,208,1-smooth((t-3.4)/.14));pickup(c,H,540,386,1);pickup(c,H,95,170,.9);
    const p=pathAt(arenaRoute,t),q=pathAt(pursuerRoute,t);
    c.save();c.globalAlpha=.18;const trail=[.18,.12,.06].map(d=>pathAt(arenaRoute,Math.max(0,t-d)));H.line(c,trail.map(v=>[v.x,v.y]),'#64bbff',8);c.restore();
    marker(c,H,q,'#ec6d91','diamond');marker(c,H,p,'#3aa2ff','hex');
    if(t>3.4&&t<3.95){c.save();c.globalAlpha=1-clamp((t-3.4)/.55);c.font='700 18px Arial';c.fillStyle='#ffde82';c.textAlign='center';c.fillText('+1',452,185-(t-3.4)*14);c.restore();}
    H.title(c,'ULTIMATE','ARENA','#60a5ff');c.restore();
  }
  // The online modes share the real arena's geometric actors: round green
  // zombies, a larger burgundy boss, and configurable player skin shapes.
  // These are isolated illustrations; no game constructors or state are used.
  const TAU=Math.PI*2;
  function zombieMarker(c,H,p,r=15){
    circle(c,H,p.x,p.y+4,r,'#020d14');
    circle(c,H,p.x,p.y,r,'#64b97d');
    c.strokeStyle='#254e3a';c.lineWidth=2;c.beginPath();c.arc(p.x,p.y,r,0,TAU);c.stroke();
    circle(c,H,p.x-r*.3,p.y-r*.23,r*.17,'#dc565e');circle(c,H,p.x+r*.3,p.y-r*.23,r*.17,'#dc565e');
    circle(c,H,p.x-r*.3,p.y-r*.5,r*.16,'#c2f5bc40');
  }
  function zombiePosition(t,lag=0,radius=176){
    const angle=TAU*t/4.8-lag;
    return{x:320+Math.cos(angle)*radius,y:296+Math.sin(angle)*105};
  }
  function arenaZombie(c,t,H){
    t=Math.max(0,Math.min(4.8,t));c.save();bg(c,'#9cdd85');
    arenaBoard(c,H,[[256,269,128,25],[256,317,128,25]]);
    for(const [lag,radius,size]of [[.85,173,16],[1.15,184,15],[1.47,166,16],[1.8,181,15],[2.12,170,16],[2.45,183,14]])
      zombieMarker(c,H,zombiePosition(t,lag,radius),size);
    const p=zombiePosition(t,0),q=zombiePosition(t,.28);
    c.save();c.globalAlpha=.22;
    for(const [offset,color]of [[0,'#65b9ff'],[.28,'#f393ae']])
      H.line(c,[.11,.07,.03].map(d=>{const v=zombiePosition(t-d,offset);return[v.x,v.y];}),color,7);
    c.restore();marker(c,H,q,'#ec6d91','diamond');marker(c,H,p,'#3aa2ff','hex');
    H.title(c,'ARENA','ZOMBIE-KOOP','#9cdd85');c.restore();
  }
  function bossPosition(t){return{x:446+Math.sin(TAU*t/4.8)*19,y:245+Math.cos(TAU*t/4.8)*15};}
  function bossPlayer(t,index){
    const angle=TAU*t/4.8;
    return index?{x:288+Math.sin(angle+.6)*40,y:391+Math.cos(angle+.6)*21}:{x:156+Math.sin(angle)*42,y:308+Math.cos(angle)*34};
  }
  function bossMarker(c,H,p,flash=0){
    const r=49;
    circle(c,H,p.x,p.y+6,r,'#030b17');circle(c,H,p.x,p.y,r,flash?'#d185a0':'#9f3f64');
    c.strokeStyle='#53253e';c.lineWidth=4;c.beginPath();c.arc(p.x,p.y,r,0,TAU);c.stroke();
    for(const dx of [-17,17]){circle(c,H,p.x+dx,p.y-11,8,'#ffe07b');circle(c,H,p.x+dx,p.y-11,3.5,'#20172a');}
    poly(c,[[p.x-22,p.y+11],[p.x+22,p.y+11],[p.x,p.y+28]],'#31182c');
  }
  function demoShot(c,H,from,to,age,duration,color,radius=7){
    if(age<0||age>duration)return;
    const u=clamp(age/duration),head={x:mix(from.x,to.x,u),y:mix(from.y,to.y,u)};
    c.save();c.globalAlpha=Math.min(1,u*12,(1-u)*12);
    H.line(c,[[mix(from.x,to.x,Math.max(0,u-.075)),mix(from.y,to.y,Math.max(0,u-.075))],[head.x,head.y]],color+'66',radius);
    circle(c,H,head.x,head.y,radius,color);circle(c,H,head.x-2,head.y-2,radius*.3,'#ffffff90');c.restore();
  }
  const BOSS_ATTACKS=[[.68,0],[1.48,1],[2.65,0],[3.52,1]];
  function arenaBoss(c,t,H){
    t=Math.max(0,Math.min(4.8,t));c.save();bg(c,'#d4a4f4');
    arenaBoard(c,H,[[241,192,94,24],[382,366,94,24]]);
    const boss=bossPosition(t),players=[bossPlayer(t,0),bossPlayer(t,1)];
    // The boss's aimed green shots travel in straight lines. The players keep
    // moving after it aims, so the shots miss rather than passing through them.
    c.save();c.beginPath();c.rect(29,114,582,334);c.clip();
    for(const [fire,index]of [[.2,0],[2.15,1]]){
      const origin=bossPosition(fire),target=bossPlayer(fire,index),dx=target.x-origin.x,dy=target.y-origin.y,len=Math.hypot(dx,dy);
      demoShot(c,H,origin,{x:origin.x+dx/len*460,y:origin.y+dy/len*460},t-fire,1.4,'#a5e477',8);
    }
    // The native boss also has an eight-way nova attack.
    for(let i=0;i<8;i++){
      const origin=bossPosition(3.4),angle=i*TAU/8;
      demoShot(c,H,origin,{x:origin.x+Math.cos(angle)*255,y:origin.y+Math.sin(angle)*255},t-3.4,1.02,'#a5e477',6);
    }
    let hit=0,damage=0;
    for(const [fire,index]of BOSS_ATTACKS){
      const arrive=fire+.4,origin=bossPlayer(fire,index),target=bossPosition(arrive);
      demoShot(c,H,origin,target,t-fire,.4,index?'#c399f3':'#8bdaf5',6);
      const age=t-arrive;if(age>=0){damage++;if(age<.2)hit=1;contact(c,H,boss,t,arrive,'#fff0bd');}
    }
    bossMarker(c,H,boss,hit);
    marker(c,H,players[1],'#ec6d91','diamond');marker(c,H,players[0],'#3aa2ff','hex');c.restore();
    // A short battle excerpt: both players damage the same boss health bar.
    rr(c,H,358,137,189,13,6,'#251c30','#6a4768');rr(c,H,361,140,183*(.9-damage*.075),7,3,'#d88aaa');
    c.font='700 11px Arial';c.fillStyle='#e8cadc';c.textAlign='center';c.fillText('BOSS',452,130);
    H.title(c,'ARENA','BOSSKAMPF','#d4a4f4');c.restore();
  }
  function apple(c,H,x,y){
    circle(c,H,x-5,y,10,'#ff526a');circle(c,H,x+5,y,10,'#ff687e');
    c.fillStyle='#ff6376';c.beginPath();c.ellipse(x,y+4,13,11,0,0,Math.PI*2);c.fill();
    c.strokeStyle='#b7834d';c.lineWidth=3;c.beginPath();c.moveTo(x,y-9);c.lineTo(x+1,y-17);c.stroke();
    c.fillStyle='#8fe888';c.beginPath();c.ellipse(x+8,y-14,7,3,-.4,0,Math.PI*2);c.fill();circle(c,H,x-5,y-4,2.1,'#ffd1d7');
  }
  const snakeHistory=[[0,7],[1,7],[2,7],[3,7],[3,6],[3,5],[3,4],[4,4],[5,4],[6,4]];
  const snakeRoute=[[6,4],[7,4],[8,4],[9,4],[10,4],[10,3],[10,2],[11,2],[12,2],[13,2],[14,2],[15,2],[16,2],[16,3],[16,4],[16,5],[16,6],[16,7]];
  function snake(c,t,H){
    t=Math.max(0,Math.min(4.8,t));c.save();bg(c,'#6be6a3');
    rr(c,H,29,123,582,326,13,'#0c211e','#385d4e');
    const cell=32,ox=32,oy=126;
    c.save();c.beginPath();c.rect(32,126,576,320);c.clip();
    for(let row=0;row<10;row++)for(let col=0;col<18;col++){c.fillStyle=(row+col)%2?'#0d2522':'#102b25';c.fillRect(ox+col*cell,oy+row*cell,cell,cell);}
    c.strokeStyle='#28534266';c.lineWidth=1;for(let x=ox;x<=608;x+=32){c.beginPath();c.moveTo(x,oy);c.lineTo(x,446);c.stroke();}for(let y=oy;y<=446;y+=32){c.beginPath();c.moveTo(ox,y);c.lineTo(608,y);c.stroke();}c.restore();
    const step=Math.min(snakeRoute.length-1,Math.floor(t/.26));
    const full=snakeHistory.slice(0,-1).concat(snakeRoute.slice(0,step+1));
    const eaten=step>=6,len=eaten?8:7,body=full.slice(-len);
    for(let i=0;i<body.length;i++){
      const [col,row]=body[i],x=ox+col*cell+2,y=oy+row*cell+2,head=i===body.length-1;
      rr(c,H,x,y+3,28,28,6,'#061611');rr(c,H,x,y,28,28,6,head?'#b9f9cb':'#57d78e',head?'#e0ffe8':'#86edb1');
      rr(c,H,x+4,y+3,20,3,2,'#ffffff25');
      if(head){const prev=full[full.length-2]||[col-1,row];const dx=col-prev[0],dy=row-prev[1];
        const ex=x+14+dx*7,ey=y+14+dy*7;circle(c,H,ex+(dy?5:0),ey+(dx?5:0),2.2,'#10342a');circle(c,H,ex-(dy?5:0),ey-(dx?5:0),2.2,'#10342a');}
    }
    if(!eaten)apple(c,H,ox+10*cell+16,oy+2*cell+16);else apple(c,H,ox+8*cell+16,oy+8*cell+16);
    if(t>1.56&&t<2.1){c.save();c.globalAlpha=1-clamp((t-1.56)/.54);c.font='700 18px Arial';c.fillStyle='#c6ffce';c.textAlign='center';c.fillText('+1',ox+10*cell+16,oy+2*cell-4-(t-1.56)*12);c.restore();}
    H.title(c,'SNAKE','','#6be6a3');c.restore();
  }
  function court(c,H,accent){
    rr(c,H,34,110,572,343,18,'#0b1d2c','#426775');
    const g=c.createLinearGradient(0,111,0,451);g.addColorStop(0,'#242744');g.addColorStop(.5,'#0d2835');g.addColorStop(1,'#103e43');
    rr(c,H,42,118,556,327,12,g);
    c.save();c.globalAlpha=.55;c.strokeStyle=accent;c.lineWidth=1;
    c.beginPath();c.rect(44,120,552,323);c.stroke();c.restore();
  }
  function paddle(c,H,x,y,w,color){
    rr(c,H,x-w/2,y+4,w,15,7,'#03111b');rr(c,H,x-w/2,y,w,14,7,color,'#c1fff133');rr(c,H,x-w/2+13,y+3,w-26,3,2,'#f7fffa70');
  }
  function ball(c,H,p,trail,color){
    if(trail){c.save();c.globalAlpha=.25;H.line(c,trail.map(v=>[v.x,v.y]),color,6);c.restore();}
    circle(c,H,p.x,p.y+3,9,'#0005');circle(c,H,p.x,p.y,9,'#fff3c5');circle(c,H,p.x-2.5,p.y-3,3,'#fff');
  }
  function contact(c,H,p,t,event,color){
    const age=t-event;if(age<0||age>.22)return;c.save();c.globalAlpha=(1-age/.22)*.8;c.strokeStyle=color;c.lineWidth=2;c.beginPath();c.arc(p.x,p.y,11+age*30,0,Math.PI*2);c.stroke();c.restore();
  }
  const breakerRoute=[[0,260,280],[.7,320,403],[2,452,233],[3.3,530,403],[4.8,465,277]];
  function breaker(c,t,H){
    t=Math.max(0,Math.min(4.8,t));c.save();bg(c,'#b39aff');court(c,H,'#9984bd');
    const cols=7,w=66,h=26,gap=8,x0=65,y0=130,colors=['#b39aff','#fc819d','#48ded5'];
    for(let row=0;row<3;row++)for(let col=0;col<cols;col++){
      if(row===2&&col===5&&t>=2)continue;const x=x0+col*(w+gap),y=y0+row*34;
      rr(c,H,x,y+4,w,h,6,'#030e1b');rr(c,H,x,y,w,h,6,colors[row]);rr(c,H,x+5,y+4,w-10,3,2,'#ffffff48');
      circle(c,H,x+w/2,y+16,2.3,'#102536');
    }
    let px;if(t<.7)px=mix(275,290,smooth(t/.7));else px=mix(290,540,smooth((t-.7)/2.6));if(t>=3.3)px=mix(540,490,smooth((t-3.3)/1.5));
    paddle(c,H,px,412,124,'#55ded9');
    const p=pathAt(breakerRoute,t),trail=[.09,.06,.03].map(d=>pathAt(breakerRoute,Math.max(0,t-d)));ball(c,H,p,trail,'#b39aff');
    contact(c,H,{x:320,y:403},t,.7,'#b9fff1');contact(c,H,{x:452,y:233},t,2,'#fff0c3');contact(c,H,{x:530,y:403},t,3.3,'#b9fff1');
    if(t>=2&&t<2.45){c.save();c.globalAlpha=1-clamp((t-2)/.45);c.font='700 17px Arial';c.fillStyle='#c9fff4';c.textAlign='center';c.fillText('+10',452,221-(t-2)*18);c.restore();}
    H.title(c,'NEON','BREAKER','#b39aff');c.restore();
  }
  const rallyRoute=[[0,320,280],[.7,400,405],[2,492,163],[3.3,354,405],[4.6,226,163],[4.8,208,200]];
  function rally(c,t,H){
    t=Math.max(0,Math.min(4.8,t));c.save();bg(c,'#61eadf');court(c,H,'#61eadf');
    c.strokeStyle='#74c6c338';c.lineWidth=1.5;c.setLineDash([7,8]);c.beginPath();c.moveTo(44,284);c.lineTo(596,284);c.stroke();c.setLineDash([]);c.beginPath();c.arc(320,284,39,0,Math.PI*2);c.stroke();
    let bot,top;
    if(t<.7)bot=mix(320,369,smooth(t/.7));else if(t<3.3)bot=mix(369,385,smooth((t-.7)/2.6));else bot=mix(385,290,smooth((t-3.3)/1.5));
    if(t<2)top=mix(360,520,smooth(t/2));else top=mix(520,245,smooth((t-2)/2.6));
    paddle(c,H,top,140,132,'#c398ef');paddle(c,H,bot,414,132,'#51dfd1');
    const p=pathAt(rallyRoute,t),trail=[.09,.06,.03].map(d=>pathAt(rallyRoute,Math.max(0,t-d)));ball(c,H,p,trail,'#fff1bd');
    contact(c,H,{x:400,y:405},t,.7,'#b4fff0');contact(c,H,{x:492,y:163},t,2,'#e8ceff');contact(c,H,{x:354,y:405},t,3.3,'#b4fff0');contact(c,H,{x:226,y:163},t,4.6,'#e8ceff');
    H.title(c,'NEON','RALLY','#61eadf');c.restore();
  }
  function salvageShip(c,H,x,y,angle,thrust=0){
    c.save();c.translate(x,y);c.rotate(angle);
    if(thrust){
      const flame=12+Math.sin(thrust*18)*4;
      poly(c,[[-10,12],[-3,12],[0,12+flame],[3,12],[10,12]],'#ff9d5c');
      poly(c,[[-5,11],[0,11+flame*.58],[5,11]],'#ffe59b');
    }
    c.shadowColor='#54e4ff';c.shadowBlur=12;
    poly(c,[[0,-24],[17,17],[0,10],[-17,17]],'#b8f4ff','#ecffff');
    c.shadowBlur=0;poly(c,[[0,-14],[7,8],[0,4],[-7,8]],'#3187b4');
    rr(c,H,-9,12,18,5,2,'#2bd9dc');c.restore();
  }
  function salvageAsteroid(c,H,x,y,r,rotation=0,alpha=1){
    c.save();c.globalAlpha=alpha;c.translate(x,y);c.rotate(rotation);
    poly(c,[[0,-r],[r*.72,-r*.58],[r*.96,r*.13],[r*.44,r*.86],[-r*.35,r],[-r*.92,r*.27],[-r*.76,-r*.52]],'#8d91a8','#c0c7d7');
    circle(c,H,-r*.27,-r*.22,r*.2,'#6d7188');circle(c,H,r*.3,r*.2,r*.15,'#73788f');
    c.restore();
  }
  function salvageCargo(c,H,x,y,alpha=1){
    c.save();c.globalAlpha=alpha;c.translate(x,y);c.rotate(Math.PI/4);
    rr(c,H,-11,-11,22,22,4,'#f7be57','#fff2ae');rr(c,H,-5,-5,10,10,2,'#fff0ac');c.restore();
  }
  function salvageBase(c,H,x,y,pulse=0){
    c.save();
    if(pulse){c.globalAlpha=(1-pulse)*.72;c.strokeStyle='#73f4da';c.lineWidth=3;c.beginPath();c.arc(x,y,34+pulse*34,0,TAU);c.stroke();c.globalAlpha=1;}
    const glow=c.createRadialGradient(x,y,8,x,y,48);glow.addColorStop(0,'#50efd066');glow.addColorStop(1,'#50efd000');c.fillStyle=glow;c.beginPath();c.arc(x,y,48,0,TAU);c.fill();
    circle(c,H,x,y+5,29,'#05111e');circle(c,H,x,y,29,'#17415c');circle(c,H,x,y,20,'#1ec5b7');circle(c,H,x,y,12,'#d9fff5');circle(c,H,x,y,5,'#17415c');
    c.restore();
  }
  function salvage(c,t,H){
    t=Math.max(0,Math.min(4.8,t));c.save();
    const space=c.createLinearGradient(0,0,640,480);space.addColorStop(0,'#060d20');space.addColorStop(.5,'#0b1830');space.addColorStop(1,'#08121f');c.fillStyle=space;c.fillRect(0,0,640,480);
    const nebula=c.createRadialGradient(430,295,20,430,295,300);nebula.addColorStop(0,'#37655f4d');nebula.addColorStop(.5,'#4d21662b');nebula.addColorStop(1,'#0000');c.fillStyle=nebula;c.fillRect(0,0,640,480);
    c.strokeStyle='#a6e4ee09';c.lineWidth=.7;c.beginPath();for(let x=16;x<640;x+=30){c.moveTo(x,0);c.lineTo(x,480);}for(let y=12;y<480;y+=30){c.moveTo(0,y);c.lineTo(640,y);}c.stroke();
    for(let i=0;i<52;i++){const x=(31+i*137)%632,y=(17+i*83)%470,r=i%9===0?1.4:.8;c.globalAlpha=.28+(i%5)*.1;circle(c,H,x,y,r,i%9===0?'#8defff':'#d7e8ff');}c.globalAlpha=1;
    const route=[[0,188,360],[1.2,256,324],[2.4,311,334],[3.4,353,298],[4.8,412,346]],p=pathAt(route,t);
    const rock=(x,y,r,rotation)=>{
      c.save();c.translate(x,y);c.rotate(rotation);c.shadowColor='#dccbff';c.shadowBlur=5;
      poly(c,[[0,-r],[r*.7,-r*.68],[r,r*.08],[r*.54,r*.76],[-r*.25,r],[-r*.94,r*.35],[-r*.78,-r*.52]],'#0a1427','#e5d9fa');
      c.shadowBlur=0;c.strokeStyle='#a4b4d260';c.lineWidth=.7;
      c.beginPath();c.arc(-r*.24,-r*.14,r*.21,0,TAU);c.stroke();c.beginPath();c.arc(r*.32,r*.29,r*.13,0,TAU);c.stroke();
      H.line(c,[[-r*.56,-r*.68],[-r*.23,-r*.24],[r*.18,-r*.1],[r*.37,-r*.65]],'#acb4d06b',.8);c.restore();
    };
    const star=(x,y,age,r=20)=>{
      if(age<0||age>.5)return;
      const life=1-clamp(age/.5);c.save();c.globalAlpha=life;
      if(age<.09){const size=r*(1-age/.13);c.fillStyle='#fff';c.beginPath();for(let i=0;i<16;i++){const a=i*TAU/16,rr=size*(i%2?.1:i%4?.55:1);if(i)c.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);else c.moveTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}c.closePath();c.fill();}
      const rays=r<20?6:10;c.strokeStyle='#edfff3';c.lineWidth=1;c.beginPath();for(let i=0;i<rays;i++){const a=i*TAU/rays+.2,reach=r*(.25+age*3.6),tail=reach*(.25+age*.8);c.moveTo(x+Math.cos(a)*tail,y+Math.sin(a)*tail);c.lineTo(x+Math.cos(a)*reach,y+Math.sin(a)*reach);}c.stroke();
      if(age>.12){c.globalAlpha=life*.6;c.strokeStyle='#d8ffe8';c.lineWidth=.7;c.beginPath();const shards=r<20?2:4;for(let i=0;i<shards;i++){const a=i*TAU/shards+.4,rr=r*(.35+age*2.5),sx=x+Math.cos(a)*rr,sy=y+Math.sin(a)*rr;c.moveTo(sx-3,sy-3);c.lineTo(sx+4,sy-2);c.lineTo(sx+2,sy+4);}c.stroke();}c.restore();
    };
    rock(102+t*4,223,12,t*.45);rock(60+t*6,395,26,-t*.25);rock(562-t*4,435,11,-t*.7);
    if(t<.83)rock(405,236,28,t*.3);else{const a=t-.83;rock(390+a*11,224-a*7,12,a*.7);rock(421+a*7,248+a*9,13,-a*.6);}
    if(t<1.95)rock(503,362,47,-t*.17);else{const a=t-1.95;rock(478-a*9,344-a*5,27,a*.34);rock(526+a*5,385+a*8,26,-a*.41);}
    // Two ordinary hits teach splitting before the fan weapon and Nova appear.
    for(const [at,end,target]of [[.35,.83,[405,236]],[1.47,1.95,[503,362]]]){
      const age=t-at;if(age>=0&&t<end){const from=pathAt(route,at),u=age/(end-at),tail=Math.max(0,u-.08);H.line(c,[[mix(from.x,target[0],tail),mix(from.y,target[1],tail)],[mix(from.x,target[0],u),mix(from.y,target[1],u)]],'#e4bdff',3);}
      star(target[0],target[1],t-end,26);
    }
    const ufoAt=when=>({x:mix(662,461,smooth((when-1.75)/1.1))+Math.sin(when*2)*5,y:179+Math.sin(when*2.7)*8});
    if(t>=1.75){const u=ufoAt(t);c.save();c.translate(u.x,u.y);c.shadowColor='#ff95ca';c.shadowBlur=7;poly(c,[[-25,0],[-11,-7],[11,-7],[25,0],[15,7],[-15,7]],'#241029','#ffa4d0');c.shadowBlur=0;poly(c,[[-11,-7],[-8,-17],[0,-21],[8,-17],[11,-7]],'#17353b','#a0ffe1');H.line(c,[[-21,0],[21,0]],'#ffbade',1);for(let i=-1;i<=1;i++)circle(c,H,i*9,3,1.2,'#eaffd0');c.restore();}
    const enemyAge=t-2.71;if(enemyAge>=0&&enemyAge<.75){const from=ufoAt(2.71),target=pathAt(route,2.71),u=enemyAge/.75;H.line(c,[[mix(from.x,target.x,Math.max(0,u-.1)),mix(from.y,target.y+35,Math.max(0,u-.1))],[mix(from.x,target.x,u),mix(from.y,target.y+35,u)]],'#9bff65',4);circle(c,H,mix(from.x,target.x,u),mix(from.y,target.y+35,u),2.6,'#f0ffd3');}
    for(const at of [3.2,3.65,4.1]){
      const age=t-at;if(age<0||age>.77)continue;const from=pathAt(route,at),heading=-.56;
      for(let i=-3;i<=3;i++){const a=heading+i*.14,travel=age<.28?age*390:.28*390,x=from.x+Math.cos(a)*travel,y=from.y+Math.sin(a)*travel;if(age<.28){H.line(c,[[x-Math.cos(a)*9,y-Math.sin(a)*9],[x,y]],'#fff',2);}else star(x,y,age-.28,13);}
    }
    const novaAge=t-4.25;if(novaAge>=0&&novaAge<.55){const center=pathAt(route,4.25),u=novaAge/.55,r=12+u*170;c.save();c.globalAlpha=(1-u)*.85;c.lineWidth=2;for(let i=0;i<12;i++){const a=i*TAU/12;c.strokeStyle=i%2?'#e2a3f5':'#a7ffe0';c.beginPath();c.arc(center.x,center.y,r,a+.025,a+TAU/12-.04);c.stroke();}c.restore();}
    // Aim into the action while the ship drifts sideways between shots.
    const aim=t<1.15?Math.atan2(236-p.y,405-p.x):t<2.5?Math.atan2(362-p.y,503-p.x):-.56;
    c.save();c.translate(p.x,p.y);c.rotate(aim+Math.PI/2);c.shadowColor='#9dffe9';c.shadowBlur=9;
    poly(c,[[0,-21],[15,16],[0,8],[-15,16]],'#122b37','#c5ffed');c.shadowBlur=0;H.line(c,[[0,-12],[0,8],[-9,12]],'#8fe6d9',1);H.line(c,[[0,8],[9,12]],'#8fe6d9',1);
    H.line(c,[[-5,17],[0,25+Math.sin(t*26)*3],[5,17]],'#9cecff',1.8);c.restore();
    H.title(c,'NEON','SALVAGE','#63eadb');c.restore();
  }
  return{arena,'arena-zombie':arenaZombie,'arena-boss':arenaBoss,snake,breaker,rally,salvage};
});
