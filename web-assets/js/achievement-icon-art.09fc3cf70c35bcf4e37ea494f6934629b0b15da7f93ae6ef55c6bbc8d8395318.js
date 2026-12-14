/* Original achievement illustrations. Geometry stays crisp at small sizes;
   status has a separate lock/check shape and never depends on colour alone. */
(function(root){
  'use strict';
  const COLORS={hub:'#f4bf62',arena:'#75bcff',snake:'#79dd98',breaker:'#bb9cff',rally:'#68ddcd',orbit:'#ffbf73',prism:'#e9a0e4',cloud:'#91d5ff',tower:'#addc70',crystalrun:'#62e3d9',newyork:'#ffd26c',minigolf:'#9dde83',royal:'#e1c58e',salvage:'#75f3d6'};
  const MOTIFS=['cards','controller','team','stopwatch','target','power','weapon','boss','revive','speed','shield','ghost','frost','shrink','robot','map','modes','snake','apple','snake-length','combo','variants','paddle','bricks','score','levels','rocket','star','gem','merge','tile','cloud','jump','platform','tower','cannon','wave','upgrade','castle-shield','coin','morph','recycle','roster','storm','endless','compass','distance','worlds','mission','nyc','turn','subway','golf','golf-party','calendar','quest','easter','album'];
  function mix(a,b,t){const ca=a.slice(1).match(/../g).map(x=>parseInt(x,16)),cb=b.slice(1).match(/../g).map(x=>parseInt(x,16));return '#'+ca.map((x,i)=>Math.round(x+(cb[i]-x)*t).toString(16).padStart(2,'0')).join('');}
  function art(c,done,color){
    const ink='#102339',main=done?color:'#9aafc0',light=done?'#f2f5dd':'#c8d3dc',gold=done?'#ffd479':'#8295a8',pink=done?'#f58eac':'#a6a8bc',blue=done?'#75c8ff':'#8fa6bb',green=done?'#83dfa2':'#99b2ab';
    function line(points,fill=ink,width=4){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=fill;c.lineWidth=width;c.stroke();}
    function path(commands,fill,stroke=ink,width=4){c.beginPath();commands(c);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}}
    function disk(x,y,r,fill=main,stroke=ink,width=4){path(c=>c.arc(x,y,r,0,Math.PI*2),fill,stroke,width);}
    function box(x,y,w,h,fill=main,r=6,stroke=ink,width=4){path(c=>c.roundRect(x,y,w,h,r),fill,stroke,width);}
    function poly(points,fill=main,stroke=ink,width=4){path(c=>{points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();},fill,stroke,width);}
    function star(x,y,r=14,fill=gold){const p=[];for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.46:r;p.push([x+Math.cos(a)*rr,y+Math.sin(a)*rr]);}poly(p,fill,ink,3);}
    function arc(x,y,r,a,b,stroke=main,width=5){path(c=>c.arc(x,y,r,a,b),null,stroke,width);}
    function text(label,x,y,size=17,fill=ink){c.save();c.fillStyle=fill;c.font='900 '+size+'px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(String(label),x,y);c.restore();}
    function bolt(x=64,y=60,s=1,fill=gold){poly([[x+7*s,y-29*s],[x-21*s,y+4*s],[x-3*s,y+4*s],[x-9*s,y+29*s],[x+24*s,y-8*s],[x+4*s,y-8*s]],fill);}
    function gem(x,y,r=22,fill=main){poly([[x,y-r],[x+r*.76,y-r*.37],[x+r*.66,y+r*.47],[x,y+r],[x-r*.66,y+r*.47],[x-r*.76,y-r*.37]],fill);poly([[x,y-r],[x+r*.76,y-r*.37],[x,y],[x-r*.76,y-r*.37]],mix(fill,light,.4),null);poly([[x,y],[x+r*.76,y-r*.37],[x+r*.66,y+r*.47],[x,y+r]],mix(fill,ink,.16),null);line([[x,y-r],[x,y+r]],mix(fill,ink,.2),2);}
    function apple(x,y,r=18){path(c=>{c.moveTo(x,y-r*.65);c.bezierCurveTo(x+r*.8,y-r*1.15,x+r*1.15,y-r*.17,x+r*.77,y+r*.61);c.bezierCurveTo(x+r*.45,y+r*1.1,x+r*.12,y+r*.87,x,y+r*.87);c.bezierCurveTo(x-r*.14,y+r*.87,x-r*.63,y+r*1.1,x-r*.92,y+r*.35);c.bezierCurveTo(x-r*1.14,y-r*.42,x-r*.63,y-r*1.1,x,y-r*.65);},pink);line([[x,y-r*.63],[x-2,y-r*1.28]],ink,4);path(c=>{c.moveTo(x,y-r*.96);c.quadraticCurveTo(x+r*.55,y-r*1.48,x+r*.7,y-r*.98);c.quadraticCurveTo(x+r*.35,y-r*.6,x,y-r*.96);},green,ink,2);arc(x-r*.32,y-r*.06,r*.36,Math.PI,Math.PI*1.48,light,3);}
    function cloud(x=64,y=68,s=1){path(c=>{c.moveTo(x-27*s,y+10*s);c.bezierCurveTo(x-43*s,y+7*s,x-38*s,y-14*s,x-24*s,y-13*s);c.bezierCurveTo(x-23*s,y-38*s,x+11*s,y-39*s,x+17*s,y-15*s);c.bezierCurveTo(x+38*s,y-21*s,x+45*s,y+9*s,x+24*s,y+10*s);c.closePath();},light);}
    function shield(x=64,y=58,s=1){poly([[x-27*s,y-25*s],[x,y-33*s],[x+27*s,y-25*s],[x+24*s,y+11*s],[x,y+32*s],[x-24*s,y+11*s]],main);poly([[x,y-24*s],[x+19*s,y-18*s],[x+16*s,y+7*s],[x,y+22*s]],mix(main,light,.35),null);}
    function tower(x=64,y=62,s=1,fill=main){box(x-22*s,y-13*s,44*s,39*s,fill,3);poly([[x-27*s,y-13*s],[x-27*s,y-27*s],[x-14*s,y-27*s],[x-14*s,y-19*s],[x-6*s,y-19*s],[x-6*s,y-27*s],[x+6*s,y-27*s],[x+6*s,y-19*s],[x+14*s,y-19*s],[x+14*s,y-27*s],[x+27*s,y-27*s],[x+27*s,y-13*s]],light);box(x-7*s,y+5*s,14*s,21*s,ink,7,null);line([[x-17*s,y-3*s],[x-7*s,y-3*s]],mix(fill,light,.4),3);line([[x+9*s,y+7*s],[x+17*s,y+7*s]],mix(fill,light,.4),3);}
    function robot(x=64,y=61,s=1){line([[x,y-30*s],[x,y-39*s]],main,4);disk(x,y-40*s,4*s,gold,ink,2);box(x-26*s,y-25*s,52*s,46*s,main,10);box(x-29*s,y-9*s,5*s,16*s,light,2);box(x+24*s,y-9*s,5*s,16*s,light,2);box(x-18*s,y-12*s,36*s,16*s,ink,6,null);disk(x-9*s,y-4*s,3*s,light,null);disk(x+9*s,y-4*s,3*s,light,null);line([[x-10*s,y+12*s],[x+10*s,y+12*s]],ink,4);}
    function controller(x=64,y=58,s=1){path(c=>{c.moveTo(x-18*s,y-16*s);c.lineTo(x+18*s,y-16*s);c.quadraticCurveTo(x+30*s,y-16*s,x+36*s,y+8*s);c.quadraticCurveTo(x+42*s,y+29*s,x+24*s,y+26*s);c.lineTo(x+10*s,y+12*s);c.lineTo(x-10*s,y+12*s);c.lineTo(x-24*s,y+26*s);c.quadraticCurveTo(x-42*s,y+29*s,x-36*s,y+8*s);c.quadraticCurveTo(x-30*s,y-16*s,x-18*s,y-16*s);},main);line([[x-26*s,y+1*s],[x-10*s,y+1*s]],ink,5);line([[x-18*s,y-7*s],[x-18*s,y+9*s]],ink,5);disk(x+17*s,y-3*s,4*s,gold,ink,2);disk(x+26*s,y+6*s,4*s,pink,ink,2);}
    function snake(x=64,y=60,s=1,long=false){path(c=>{c.moveTo(x-28*s,y+20*s);c.lineTo(x-6*s,y+20*s);c.quadraticCurveTo(x+13*s,y+20*s,x+13*s,y+3*s);c.lineTo(x+13*s,y-10*s);c.quadraticCurveTo(x+13*s,y-23*s,x+28*s,y-23*s);},null,ink,18*s);path(c=>{c.moveTo(x-28*s,y+20*s);c.lineTo(x-6*s,y+20*s);c.quadraticCurveTo(x+13*s,y+20*s,x+13*s,y+3*s);c.lineTo(x+13*s,y-10*s);c.quadraticCurveTo(x+13*s,y-23*s,x+28*s,y-23*s);},null,green,12*s);box(x+18*s,y-33*s,23*s,21*s,green,8*s);disk(x+32*s,y-28*s,2.6*s,ink,null);disk(x+32*s,y-19*s,2.6*s,ink,null);line([[x-23*s,y+17*s],[x-23*s,y+23*s]],mix(green,ink,.2),2);line([[x-12*s,y+17*s],[x-12*s,y+23*s]],mix(green,ink,.2),2);if(long){path(c=>{c.moveTo(x-28*s,y+20*s);c.quadraticCurveTo(x-47*s,y+20*s,x-37*s,y-1*s);c.quadraticCurveTo(x-30*s,y-16*s,x-14*s,y-11*s);},null,ink,18*s);path(c=>{c.moveTo(x-28*s,y+20*s);c.quadraticCurveTo(x-47*s,y+20*s,x-37*s,y-1*s);c.quadraticCurveTo(x-30*s,y-16*s,x-14*s,y-11*s);},null,green,12*s);}}
    function paddle(x,y,s=1){box(x-25*s,y-5*s,50*s,11*s,main,5*s);line([[x-15*s,y],[x+15*s,y]],light,2);}
    function flag(x=75,y=32,s=1){line([[x,y],[x,y+42*s]],light,5*s);poly([[x+2*s,y],[x+28*s,y+8*s],[x+2*s,y+18*s]],pink,ink,3);}
    function ball(x,y,r=10){disk(x,y,r,light);arc(x,y,r*.55,Math.PI*1.1,Math.PI*1.75,blue,4);}
    function numberTile(x,y,s=1,label='2',fill=main){box(x-24*s,y-24*s,48*s,48*s,fill,9*s);poly([[x-19*s,y-18*s],[x+19*s,y-18*s],[x,y-4*s]],mix(fill,light,.4),null);poly([[x+19*s,y-18*s],[x+19*s,y+18*s],[x+8*s,y+18*s],[x,y-4*s]],mix(fill,ink,.12),null);text(label,x,y+4*s,String(label).length>3?14*s:20*s);}
    function timer(x=64,y=59,s=1){box(x-7*s,y-33*s,14*s,7*s,gold,2*s);line([[x,y-27*s],[x,y-22*s]],ink,4);disk(x,y+1*s,25*s,light);arc(x,y+1*s,20*s,Math.PI*1.05,Math.PI*1.9,main,4);line([[x,y-14*s],[x,y+1*s],[x+11*s,y+9*s]],ink,4);disk(x,y+1*s,3*s,main,ink,1);}
    function shoe(x=65,y=66,s=1){path(c=>{c.moveTo(x-22*s,y-20*s);c.lineTo(x-6*s,y-20*s);c.lineTo(x+2*s,y-3*s);c.lineTo(x+26*s,y+7*s);c.quadraticCurveTo(x+31*s,y+12*s,x+26*s,y+19*s);c.lineTo(x-29*s,y+19*s);c.lineTo(x-26*s,y+5*s);c.closePath();},main);line([[x-26*s,y+12*s],[x+25*s,y+12*s]],light,4);line([[x-5*s,y-5*s],[x+4*s,y-11*s]],ink,3);line([[x+4*s,y],[x+11*s,y-5*s]],ink,3);}
    function smallCheck(x,y,s=1){line([[x-7*s,y],[x-1*s,y+6*s],[x+10*s,y-8*s]],ink,5*s);}
    return {ink,main,light,gold,pink,blue,green,line,path,disk,box,poly,star,arc,text,bolt,gem,apple,cloud,shield,tower,robot,controller,snake,paddle,flag,ball,numberTile,timer,shoe,smallCheck};
  }
  function drawMotif(c,s,p){
    const {ink,main,light,gold,pink,blue,green,line,path,disk,box,poly,star,arc,text,bolt,gem,apple,cloud,shield,tower,robot,controller,snake,paddle,flag,ball,numberTile,timer,shoe,smallCheck}=p;
    const tier=Math.max(1,Math.min(4,Number(s.tier)||1)),detail=String(s.detail||''),value=s.symbol;
    switch(s.motif){
      case 'controller':controller(64,58,.9);if(tier>1)star(64,31,9,gold);break;
      case 'team':disk(45,42,11,main);disk(80,42,11,green);box(29,56,32,25,main,12);box(64,56,32,25,green,12);line([[51,68],[66,76],[79,65]],light,5);if(tier>1)star(64,25,9);break;
      case 'stopwatch':if(s.game==='prism'){timer(75,62,.79);numberTile(40,43,.53,'2',main);}else{timer(64,59,1.05);if(s.game==='orbit')star(38,31,10);if(tier>2)star(87,39,9);}break;
      case 'target':disk(64,58,29,light);disk(64,58,20,pink);disk(64,58,10,light);disk(64,58,3,ink,null);line([[83,36],[66,55]],gold,7);poly([[78,34],[94,29],[91,45]],gold);break;
      case 'power':if(detail==='special-event'){arc(64,59,31,Math.PI*.08,Math.PI*.85,main,5);arc(64,59,31,Math.PI*1.08,Math.PI*1.85,pink,5);bolt(64,59,.83,light);star(36,32,9);star(92,83,9);}else{bolt(62,60,1.1);if(tier>1){disk(88,38,7,blue);disk(35,75,6,pink);}if(tier>2)star(89,77,8);}break;
      case 'weapon':poly([[39,34],[49,28],[82,61],[76,70],[69,74],[37,41]],light);line([[42,72],[72,42]],main,9);line([[42,82],[29,69]],gold,9);if(tier>1){poly([[82,27],[91,36],[54,73],[46,64]],blue);line([[77,72],[94,55]],gold,7);}break;
      case 'boss':poly([[38,40],[30,23],[48,34]],gold);poly([[90,40],[99,23],[80,34]],gold);box(35,34,58,53,pink,18);line([[47,47],[58,51]],ink,5);line([[80,47],[70,51]],ink,5);disk(51,56,3,ink,null);disk(76,56,3,ink,null);box(48,69,33,10,ink,5,null);poly([[53,68],[60,68],[57,76]],light,ink,1);poly([[73,68],[80,68],[77,76]],light,ink,1);if(tier>1)star(64,27,7);break;
      case 'revive':disk(64,61,28,main);poly([[57,40],[71,40],[71,54],[85,54],[85,68],[71,68],[71,82],[57,82],[57,68],[43,68],[43,54],[57,54]],light,ink,3);arc(64,58,36,Math.PI*.9,Math.PI*1.8,gold,5);poly([[92,29],[97,46],[79,42]],gold,ink,2);break;
      case 'speed':shoe(71,65,.9);line([[26,39],[48,39]],gold,5);line([[23,52],[39,52]],gold,5);line([[27,64],[38,64]],gold,5);break;
      case 'shield':shield();if(detail==='crystal-clean-run')gem(64,54,17,light);else star(64,55,14,light);break;
      case 'ghost':path(c=>{c.moveTo(36,82);c.lineTo(36,52);c.bezierCurveTo(36,19,92,19,92,52);c.lineTo(92,82);c.lineTo(80,75);c.lineTo(69,83);c.lineTo(57,75);c.lineTo(46,83);c.closePath();},light);disk(53,52,5,ink,null);disk(75,52,5,ink,null);arc(64,62,7,0,Math.PI,main,3);break;
      case 'frost':for(let i=0;i<6;i++){const a=i*Math.PI/3;c.save();c.translate(64,59);c.rotate(a);line([[0,0],[0,-30]],blue,6);line([[-8,-23],[0,-16],[8,-23]],light,4);c.restore();}disk(64,59,5,light,ink,2);break;
      case 'shrink':robot(64,65,.55);poly([[30,30],[30,49],[49,49]],gold,ink,3);line([[28,28],[46,46]],gold,5);poly([[98,30],[98,49],[79,49]],gold,ink,3);line([[100,28],[82,46]],gold,5);break;
      case 'robot':robot();if(tier>1)star(87,28,10);break;
      case 'map':poly([[27,37],[49,29],[76,37],[99,29],[99,78],[76,87],[49,79],[27,87]],light);poly([[49,29],[76,37],[76,87],[49,79]],main,ink,3);line([[49,31],[49,76]],mix(main,ink,.2),2);disk(73,55,11,pink,ink,3);poly([[65,64],[81,64],[73,77]],pink,ink,3);disk(73,55,4,light,ink,1);break;
      case 'modes':controller(64,59,.75);for(const [x,y,fill] of [[39,31,green],[64,27,gold],[89,31,pink]])disk(x,y,7,fill,ink,2);break;
      case 'snake':snake(58,61,.8);if(tier>1)apple(37,37,10);break;
      case 'snake-length':snake(62,60,.79,true);line([[32,87],[91,87]],light,3);for(let x=32;x<96;x+=10)line([[x,83],[x,90]],main,3);if(tier>1)star(89,30,9);break;
      case 'apple':if(tier>1){apple(41,62,14);apple(84,60,15);apple(65,39,15);}else{box(32,62,63,24,gold,3);line([[39,76],[87,76]],ink,3);apple(49,56,15);apple(80,51,16);}break;
      case 'combo':if(s.game==='rally'){paddle(46,83,.67);paddle(83,34,.67);ball(65,59,12);line([[38,39],[48,50]],gold,4);line([[82,69],[89,79]],gold,4);box(23,25,30,21,light,5);text(value||'15',38,36,14);}else{snake(61,65,.67);star(38,35,15);text(value||'5',38,37,16);line([[74,30],[82,25]],gold,4);line([[83,37],[94,37]],gold,4);}break;
      case 'variants':snake(56,57,.58);disk(38,77,8,green,ink,3);disk(62,81,8,blue,ink,3);disk(86,77,8,pink,ink,3);break;
      case 'paddle':if(/rally|court|win|streak|long|hit/.test(detail)){paddle(43,34,.67);paddle(83,82,.67);ball(63,56,12);line([[56,38],[63,43]],gold,3);line([[71,68],[76,74]],gold,3);if(/victory|win/.test(detail))star(92,31,10);if(/hits/.test(detail)){line([[29,56],[39,61]],gold,3);line([[32,67],[43,69]],gold,3);}}else{paddle(64,81,1.1);ball(68,53,13);line([[40,34],[51,43]],gold,4);line([[48,30],[60,39]],gold,4);}break;
      case 'bricks':for(let i=0;i<5;i++){const x=31+(i%3)*24,y=35+Math.floor(i/3)*20;box(x,y,21,15,i%2?main:light,3,ink,3);}poly([[81,56],[91,57],[94,64],[83,67]],pink,ink,2);ball(80,84,9);line([[82,71],[86,77]],gold,3);break;
      case 'score':if(s.game==='breaker'){box(30,34,30,15,main,3);box(64,34,32,15,light,3);paddle(64,85,.8);ball(57,68,8);star(85,68,12);}else if(s.game==='orbit'){arc(62,60,28,Math.PI*.2,Math.PI*1.6,blue,4);star(62,56,21);star(93,35,8);}else{disk(64,57,29,main);star(64,57,19);}break;
      case 'levels':box(29,65,23,18,main,3);box(52,48,23,35,blue,3);box(75,29,23,54,light,3);star(63,29,10);text(value||'5',87,62,18);break;
      case 'rocket':poly([[62,29],[80,54],[77,71],[64,82],[50,71],[46,54]],light);poly([[48,60],[35,78],[50,76]],main);poly([[79,60],[94,78],[78,76]],main);disk(63,52,8,blue,ink,3);poly([[55,80],[64,95],[72,80]],gold);star(91,31,8);break;
      case 'star':star(64,60,29);if(tier>1){star(31,31,9,light);star(99,42,8,main);}if(s.game==='newyork'){box(27,84,73,5,main,2,ink,2);line([[32,87],[32,76]],main,4);line([[94,87],[94,76]],main,4);}break;
      case 'gem':if(/clean|flawless/.test(detail)){shield(64,60,.9);gem(64,55,19,light);}else if(tier>1){gem(42,68,17,blue);gem(85,69,17,main);gem(64,43,22,light);}else gem(64,58,32);break;
      case 'merge':numberTile(44,56,.65,'2',green);numberTile(84,56,.65,'2',blue);line([[50,82],[77,82]],gold,5);poly([[75,75],[87,82],[75,89]],gold,ink,2);star(64,28,8);break;
      case 'tile':numberTile(64,59,1.2,value||s.value||'512');if(tier>1){star(30,30,8);star(98,87,8,light);}break;
      case 'cloud':cloud(65,66,.85);star(67,34,14);break;
      case 'jump':cloud(65,76,.8);line([[64,60],[64,32]],main,8);poly([[48,44],[64,25],[80,44]],main);if(value)text(value,64,77,14);break;
      case 'platform':box(27,75,32,12,main,4);box(68,42,33,12,main,4);ball(44,61,9);path(c=>{c.moveTo(47,45);c.quadraticCurveTo(59,20,81,32);},null,gold,4);poly([[74,27],[90,36],[77,40]],gold,ink,2);break;
      case 'tower':if(detail==='tower-construction'){tower(50,69,.82);line([[76,79],[90,37]],gold,8);poly([[79,29],[96,34],[98,46],[79,40]],light);}else if(detail==='siege-challenge'){tower(71,64,.85);line([[25,39],[47,52]],gold,5);poly([[43,41],[54,57],[37,54]],pink,ink,2);disk(30,74,8,gold,ink,3);}else{tower(64,64,1.05);line([[65,36],[65,22]],ink,4);poly([[67,22],[83,26],[67,33]],pink,ink,2);}break;
      case 'cannon':box(28,76,74,11,light,4);disk(64,64,21,main);path(c=>{c.moveTo(48,52);c.lineTo(76,32);c.lineTo(92,49);c.lineTo(61,66);c.closePath();},gold);path(c=>c.ellipse(84,40,7,12,-.7,0,Math.PI*2),ink,light,3);disk(64,64,7,light,ink,3);line([[29,38],[37,47]],pink,4);star(35,30,7);break;
      case 'wave':tower(81,67,.62);for(const [x,y] of [[32,48],[46,60],[31,73]]){disk(x,y,8,pink,ink,3);disk(x+3,y-2,2,ink,null);}poly([[52,28],[76,28],[76,35],[89,35],[66,52],[44,35],[52,35]],main);break;
      case 'upgrade':tower(49,71,.65);poly([[77,83],[77,52],[64,52],[84,28],[104,52],[91,52],[91,83]],gold);break;
      case 'castle-shield':tower(47,64,.68);shield(80,65,.67);smallCheck(80,66,.85);break;
      case 'coin':disk(48,74,20,gold);disk(77,62,20,gold);disk(57,40,20,gold);for(const [x,y] of [[48,74],[77,62],[57,40]]){arc(x,y,14,Math.PI*.8,Math.PI*1.75,light,3);text('$',x,y+1,18);}break;
      case 'morph':gem(64,59,23,main);bolt(63,60,.5,light);for(const [x,y,fill] of [[35,34,green],[93,34,blue],[64,87,pink]])tower(x,y,.28,fill);line([[44,43],[52,50]],gold,4);line([[84,43],[76,50]],gold,4);line([[64,75],[64,79]],gold,4);break;
      case 'recycle':tower(64,64,.63);arc(64,58,32,Math.PI*.2,Math.PI*.98,green,6);poly([[31,48],[31,66],[47,60]],green,ink,2);arc(64,58,32,Math.PI*1.22,Math.PI*1.99,gold,6);poly([[95,64],[96,47],[80,53]],gold,ink,2);break;
      case 'roster':for(const [x,y,fill] of [[30,68,green],[46,45,gold],[64,68,main],[82,45,pink],[98,68,blue]])tower(x,y,.36,fill);line([[25,87],[102,87]],light,4);break;
      case 'storm':cloud(64,43,.68);bolt(74,70,.7,gold);for(let i=0;i<3;i++){c.save();c.translate(37,74);c.rotate(i*Math.PI/3);line([[0,-11],[0,11]],blue,4);c.restore();}disk(37,74,3,light,ink,1);break;
      case 'endless':tower(63,48,.62);path(c=>{c.moveTo(64,78);c.bezierCurveTo(34,48,22,96,47,91);c.bezierCurveTo(58,89,71,62,84,65);c.bezierCurveTo(108,70,91,107,64,78);},null,ink,12);path(c=>{c.moveTo(64,78);c.bezierCurveTo(34,48,22,96,47,91);c.bezierCurveTo(58,89,71,62,84,65);c.bezierCurveTo(108,70,91,107,64,78);},null,gold,7);break;
      case 'compass':disk(64,59,31,light);disk(64,59,24,main,ink,2);poly([[69,32],[55,65],[63,60],[72,66]],pink);poly([[69,32],[55,65],[61,93],[73,61]],light,ink,3);poly([[69,32],[55,65],[64,59]],pink,ink,2);disk(64,59,4,gold,ink,1);break;
      case 'distance':if(detail==='city-route'){box(29,37,13,30,blue,2);box(43,29,14,37,main,2);line([[49,22],[49,28]],gold,3);}else{line([[30,39],[46,39]],main,4);line([[26,51],[42,51]],main,4);}shoe(72,63,.72);poly([[30,83],[99,83],[99,94],[30,94]],light,ink,3);for(let x=35;x<100;x+=12)line([[x,84],[x,89]],ink,2);break;
      case 'worlds':disk(63,59,30,blue);path(c=>{c.moveTo(36,48);c.lineTo(49,39);c.lineTo(58,42);c.lineTo(62,52);c.lineTo(52,60);c.lineTo(49,75);c.lineTo(42,78);c.lineTo(38,65);c.closePath();},green,ink,2);path(c=>{c.moveTo(67,36);c.lineTo(84,45);c.lineTo(91,62);c.lineTo(78,63);c.lineTo(73,78);c.lineTo(64,68);c.lineTo(70,55);c.lineTo(64,47);c.closePath();},green,ink,2);arc(63,60,39,Math.PI*.9,Math.PI*1.9,gold,3);star(97,55,8);if(tier>1)star(30,83,8);break;
      case 'mission':box(37,30,52,59,light,6);box(50,26,26,9,main,3);gem(64,53,14);line([[48,76],[57,82],[78,69]],green,6);break;
      case 'nyc':box(29,50,19,35,blue,2);box(49,42,20,43,light,2);box(71,54,23,31,main,2);poly([[50,42],[53,42],[53,33],[57,33],[57,23],[61,23],[61,33],[65,33],[65,42],[69,42]],light,ink,3);for(let x=34;x<94;x+=8)line([[x,61],[x,67]],ink,3);line([[29,87],[96,87]],gold,4);apple(87,34,10);break;
      case 'turn':poly([[32,83],[48,83],[48,54],[76,54],[76,69],[99,46],[76,24],[76,39],[32,39]],main);line([[39,72],[39,47],[82,47]],light,3);break;
      case 'subway':box(34,28,60,61,main,14);box(42,39,44,24,ink,6);box(47,44,14,14,blue,2,null);box(67,44,14,14,blue,2,null);disk(46,74,5,light,ink,2);disk(82,74,5,light,ink,2);line([[46,90],[40,96]],light,4);line([[81,90],[87,96]],light,4);line([[57,74],[71,74]],ink,3);break;
      case 'golf':path(c=>c.ellipse(81,84,17,8,0,0,Math.PI*2),ink,main,4);flag(81,28,1.25);ball(42,78,13);line([[25,60],[35,66]],gold,4);line([[29,52],[41,60]],gold,4);break;
      case 'golf-party':flag(74,27,.9);for(const [x,y,fill] of [[34,61,main],[54,67,blue],[75,74,pink],[96,81,gold]])disk(x,y,9,fill,ink,3);line([[28,89],[97,89]],light,3);break;
      case 'cards':box(24,32,44,63,light,6);box(57,25,44,63,main,6);poly([[47,46],[38,60],[47,73],[56,60]],pink);poly([[79,39],[68,54],[79,68],[90,54]],light);break;
      case 'calendar':box(32,35,64,55,light,6);box(32,35,64,17,main,4,ink,3);line([[45,27],[45,43]],gold,5);line([[82,27],[82,43]],gold,5);smallCheck(64,71,1.25);break;
      case 'quest':poly([[28,35],[46,28],[78,38],[101,31],[101,81],[78,88],[46,78],[28,86]],light);poly([[46,28],[78,38],[78,88],[46,78]],main,ink,2);line([[37,63],[54,67],[65,54],[86,60]],ink,3);disk(37,63,4,gold,ink,2);star(85,57,10);break;
      case 'easter':path(c=>{c.moveTo(38,68);c.bezierCurveTo(38,38,64,19,64,19);c.bezierCurveTo(64,19,90,38,90,68);c.bezierCurveTo(90,101,38,101,38,68);},main);line([[42,67],[52,59],[64,67],[76,59],[87,67]],pink,7);for(const [x,y] of [[53,45],[75,45],[52,80],[76,80]])disk(x,y,3,gold,ink,1);break;
      case 'album':box(29,26,70,65,main,7);line([[39,27],[39,89]],gold,5);box(47,36,19,19,light,4,ink,2);star(56,45,6,gold);box(74,36,17,19,light,4,ink,2);gem(82,45,6,blue);box(47,63,19,19,light,4,ink,2);smallCheck(56,72,.45);box(74,63,17,19,light,4,ink,2);disk(82,72,4,pink,ink,1);break;
      default:controller(64,58,.9);
    }
    // Numeric targets are only rendered when the catalogue requests them.
    // Tile and combo numbers already belong to their illustrated object.
    if(value!==undefined&&!['tile','combo','jump','levels'].includes(s.motif)){
      const label=String(value),w=Math.max(24,Math.min(45,12+label.length*8));box(64-w/2,87,w,17,light,5,ink,2);text(label,64,96,label.length>4?10:12);
    }
  }
  function draw(c,spec,done=true,size=96){
    if(!c)return;const s=spec||{},scale=Math.max(1,Number(size)||96)/128,color=COLORS[s.game]||COLORS.hub;
    c.save();c.scale(scale,scale);c.clearRect(0,0,128,128);c.lineCap='round';c.lineJoin='round';
    const p=art(c,!!done,color),points=[[35,8],[93,8],[120,35],[120,91],[93,119],[35,119],[8,91],[8,35]];
    const base=c.createLinearGradient(24,12,96,118);base.addColorStop(0,done?'#314761':'#283848');base.addColorStop(1,'#101f32');
    p.poly(points,base,done?'#e3bd70':'#60788f',4);p.poly([[38,15],[90,15],[113,38],[113,88],[90,111],[38,111],[15,88],[15,38]],null,done?mix(color,'#13253b',.37):'#3f566c',2);
    c.save();c.globalAlpha=done?.12:.07;p.disk(64,58,40,color,null);c.restore();
    // All central subjects are original geometric drawings, independent of font emoji.
    drawMotif(c,s,p);
    const tier=Math.max(1,Math.min(4,Number(s.tier)||1)),gap=11,start=64-(tier-1)*gap/2;
    for(let i=0;i<tier;i++)p.poly([[start+i*gap-3,108],[start+i*gap,105],[start+i*gap+3,108],[start+i*gap,112]],done?'#f7d78f':'#8fa4b8',p.ink,1);
    if(s.status!==false){const status=done?'#8de7b5':'#e1d5b5';p.disk(104,101,16,status,p.ink,4);
      if(done)p.line([[95,101],[102,108],[114,95]],p.ink,5);
      else{p.path(c=>{c.moveTo(98,99);c.lineTo(98,94);c.arc(104,94,6,Math.PI,0);c.lineTo(110,99);},null,p.ink,4);p.box(95,98,18,14,p.ink,3,null);p.disk(104,104,2.2,status,null);p.line([[104,105],[104,108]],status,2);}}
    c.restore();
  }
  const api=Object.freeze({draw,MOTIFS:Object.freeze(MOTIFS),COLORS:Object.freeze(COLORS)});
  if(typeof module==='object'&&module.exports)module.exports=api;else root.HubAchievementArt=api;
})(typeof window==='object'?window:globalThis);
