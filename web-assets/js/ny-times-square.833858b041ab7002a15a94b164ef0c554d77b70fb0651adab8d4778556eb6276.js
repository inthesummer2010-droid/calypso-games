/* Original Times Square architecture and silent arcade billboard artwork. */
(function(root){
 'use strict';
 const DARK=[.075,.10,.13],IRON=[.16,.20,.23],CREAM=[.82,.78,.65],RED=[.67,.12,.11],GLASS=[.16,.29,.34];
 const KEYS=Object.freeze(['TS_RUSH','TS_GOLF','TS_TOWER','TS_SHOW','TS_SPACE','SPONSOR','TS_CITY']);
 const STYLES=Object.freeze(['ledTower','broadwayTheatre','showPalace']);
 // A fixed Midtown block, about 1.1 km north of the SoHo start. Keeping this
 // independent of travelled distance prevents Times Square moving between
 // neighborhoods when the player returns after a loop or a subway detour.
 const CENTER=Object.freeze({x:0,z:-1131});
 const BOUNDS=Object.freeze({left:-22,right:22,front:-1221,back:-1041});
 const hash=n=>{let a=(Math.floor(n*1009)^0x59371)>>>0;a^=a<<13;a^=a>>>17;a^=a<<5;return(a>>>0)/4294967296;};
 const num=(n,d)=>Number.isFinite(Number(n))?Number(n):d,tint=(c,k)=>c.map((v,i)=>i<3?v*k:v);
 const mat=(m,n)=>m.material?.(n);
 function contains(p={}){return Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.x>BOUNDS.left&&p.x<BOUNDS.right&&p.z>BOUNDS.front&&p.z<BOUNDS.back;}
 function wayfinding(p={}){
  const x=Number.isFinite(p.x)?p.x:0,z=Number.isFinite(p.z)?p.z:0,heading=Number.isFinite(p.heading)?p.heading:0,dx=CENTER.x-x,dz=CENTER.z-z;
  const distance=Math.abs(dx)+Math.abs(dz),bearing=Math.atan2(dx,-dz)-heading,sector=((Math.round(bearing/(Math.PI/4))%8)+8)%8;
  return Object.freeze({arrived:contains(p),distance,arrow:['↑','↗','→','↘','↓','↙','←','↖'][sector]});
 }
 function describeLot(options={}){
  const shape=options.shape||{},seed=num(options.seed,0),side=options.side===-1?-1:1,width=Math.max(3.2,num(shape.width,7)),depth=Math.max(3.8,num(shape.depth,11.86)),setback=Math.max(7.6,num(shape.setback,8)),floors=Math.max(3,Math.min(9,Math.floor(num(shape.floors,6)))),height=floors*2.6+2.9,reach=Math.min(1.0,setback-6.92),style=STYLES[Math.floor(hash(seed+711)*3)];
  const min=setback-reach-.02,max=setback+width+.13;
  return Object.freeze({style,seed,side,width,depth,setback,floors,height,reach,
   footprint:Object.freeze({left:side<0?-max:min,right:side<0?-min:max,front:-depth/2-.13,back:depth/2+.13,bottom:.15,top:height+8.3}),
   motifs:Object.freeze(style==='ledTower'?['TS_RUSH','TS_TOWER','TS_SPACE']:style==='broadwayTheatre'?['TS_SHOW','TS_GOLF']:['TS_SPACE','TS_SHOW','SPONSOR','TS_CITY'])});
 }
 function surface(mesh,front,facing){
  const p=(out,y,z)=>[front+facing*out,y,z],normal=[facing,0,0];
  const face=(out,y,z,w,h,col)=>mesh.quad(p(out,y,z-w/2),p(out,y,z+w/2),p(out,y+h,z+w/2),p(out,y+h,z-w/2),col,normal);
  const top=(out,back,y,z,w,col)=>mesh.quad(p(back,y,z-w/2),p(out,y,z-w/2),p(out,y,z+w/2),p(back,y,z+w/2),col,[0,1,0]);
  const box=(out,back,y,z,w,h,col)=>{face(out,y,z,w,h,col);top(out,back,y+h,z,w,tint(col,1.07));for(const q of [-1,1])mesh.quad(p(out,y,z+q*w/2),p(back,y,z+q*w/2),p(back,y+h,z+q*w/2),p(out,y+h,z+q*w/2),tint(col,.78),[0,0,q]);};
  return{p,face,top,box,facing};
 }
 function artwork(mesh,s,out,y,z,w,h,key){
  mat(mesh,null);const f=(a,b,c,d,color)=>s.face(out,y+b*h,z+a*w,c*w,d*h,color),tri=(a,b,c,col)=>mesh.tri(s.p(out,y+a[1]*h,z+a[0]*w),s.p(out,y+b[1]*h,z+b[0]*w),s.p(out,y+c[1]*h,z+c[0]*w),col,[s.facing,0,0]);
  const yellow=[1,.73,.22,.74],cyan=[.20,.80,.91,.72],white=[.95,.94,.82,.67],orange=[.98,.35,.18,.66];
  if(key==='TS_RUSH'){
   for(let i=0;i<6;i++)f(-.43+i*.17,.18,.10,.12+i*.037,[.19,.44,.63,.55]);
   f(-.04,.48,.18,.23,orange);f(.025,.73,.14,.13,white);f(-.075,.31,.08,.19,cyan);f(.09,.34,.19,.07,cyan);f(-.15,.59,.18,.065,yellow);f(.14,.54,.13,.06,yellow);f(-.29,.23,.24,.022,white);
  }else if(key==='TS_GOLF'){
   tri([-.46,.25],[.45,.25],[.21,.55],[.16,.64,.36,.55]);f(.13,.39,.021,.43,white);tri([.14,.82],[.14,.64],[.38,.76],orange);
   f(-.22,.34,.13,.095,white);f(.07,.29,.16,.035,DARK);f(-.16,.43,.20,.012,[.64,.89,.67,.5]);
  }else if(key==='TS_TOWER'){
   f(-.24,.28,.12,.40,cyan);f(.24,.28,.12,.40,cyan);f(0,.24,.40,.24,[.19,.53,.78,.60]);
   tri([-.34,.68],[-.14,.68],[-.24,.86],orange);tri([.14,.68],[.34,.68],[.24,.86],orange);
   f(0,.24,.11,.24,DARK);f(-.24,.44,.035,.10,white);f(.24,.44,.035,.10,white);f(0,.49,.08,.12,yellow);
  }else if(key==='TS_SPACE'){
   const stars=[[-.38,.73],[-.24,.36],[.34,.80],[.37,.39],[-.1,.9]];for(const [a,b]of stars)f(a,b,.022,.026,white);
   tri([-.14,.38],[.14,.38],[0,.86],white);tri([-.15,.4],[-.30,.29],[-.14,.66],cyan);tri([.14,.4],[.30,.29],[.14,.66],cyan);tri([-.067,.37],[.067,.37],[0,.19],orange);f(0,.54,.080,.12,cyan);
  }else{
   tri([-.46,.86],[-.46,.25],[-.09,.51],[.46,.20,.62,.66]);tri([.46,.86],[.46,.25],[.09,.51],[.46,.20,.62,.66]);
   f(0,.34,.26,.24,yellow);f(-.071,.48,.035,.058,DARK);f(.071,.48,.035,.058,DARK);tri([-.058,.41],[.058,.41],[0,.37],orange);
  }
 }
 function panel(mesh,s,y,z,w,h,key,seed){
  const palettes={TS_RUSH:[.12,.24,.38,.50],TS_GOLF:[.08,.29,.23,.48],TS_TOWER:[.13,.18,.36,.52],TS_SHOW:[.32,.10,.27,.53],TS_SPACE:[.09,.13,.30,.52],SPONSOR:[.09,.28,.33,.52]},border=seed%2?[.24,.28,.31]:[.31,.35,.38];
  mat(mesh,'metal');s.box(.25,.07,y,z,w,h,border);mat(mesh,null);s.face(.259,y+.10,z,w-.18,h-.20,palettes[key]||palettes.TS_SHOW);
  // Square posters get separate stacked screen segments on tall display walls.
  // Procedural originals provide a visible fallback if no atlas is available.
  if(!mesh.atlas?.[key])artwork(mesh,s,.267,y+.06,z,w-.24,h-.18,key);
  if(mesh.sign&&h>w*1.45){
   const size=Math.min(w-.30,(h-.32)/2),start=y+(h-size*2-.12)/2,second=key==='SPONSOR'?'TS_CITY':'TS_SHOW';
   mesh.sign(key,s.p(.275,0,0)[0],start,z,size,size,s.facing);mesh.sign(second,s.p(.275,0,0)[0],start+size+.12,z,size,size,s.facing);
  }else if(mesh.sign)mesh.sign(key,s.p(.275,0,0)[0],y+.10,z,w-.30,h-.20,s.facing);
  for(const q of [-1,1])s.face(.272,y+.10,z+q*(w/2-.035),.030,h-.20,[.76,.80,.74,.68]);
  s.face(.272,y+h-.045,z,w-.08,.028,[.76,.82,.83,.62]);
 }
 function entry(mesh,s,b,key='TIMES'){
  const span=b.depth*.86;
  mat(mesh,'stone');s.box(.13,.01,.18,0,span,3.05,[.48,.43,.36]);
  for(let j=0;j<3;j++){const z=-span/2+span*(j+.5)/3,w=span/3-.16;mat(mesh,'metal');s.box(.16,.05,.33,z,w,2.58,IRON);mat(mesh,'glass');s.face(.171,.55,z,w-.15,2.18,[.23,.32,.32]);mat(mesh,'metal');s.face(.181,.52,z,.04,2.21,CREAM);mat(mesh,null);s.face(.183,1.07,z-.13,.045,.17,[.85,.75,.45,.2]);}
  mat(mesh,'metal');s.box(b.reach,.15,3.17,0,b.depth-.16,.65,RED);s.top(b.reach,.13,3.82,0,b.depth-.16,[.40,.14,.12]);
  if(mesh.sign)mesh.sign(key,s.p(b.reach+.006,0,0)[0],3.26,0,b.depth-.54,.39,s.facing);
  // Real octagonal marquee bulbs are batched into this lot's static buffer.
  const bulbs=Math.min(13,Math.max(5,Math.floor(b.depth/.75)));mat(mesh,null);
  for(let i=0;i<bulbs;i++)for(const y of [3.19,3.78]){const z=-b.depth*.44+b.depth*.88*i/(bulbs-1),r=.038;for(let k=0;k<6;k++){const a=k/6*Math.PI*2,c=(k+1)/6*Math.PI*2;mesh.tri(s.p(b.reach+.009,y,z),s.p(b.reach+.009,y+Math.cos(a)*r,z+Math.sin(a)*r),s.p(b.reach+.009,y+Math.cos(c)*r,z+Math.sin(c)*r),[1,.77,.34,.83],[s.facing,0,0]);}}
 }
 function endScreens(mesh,b,height,key){
  const x=b.side*(b.setback+b.width/2),w=b.width*.82,h=Math.max(1.45,w*.60),y=Math.min(height-h-.40,5.15);
  for(const q of [-1,1]){const z=q*(b.depth/2+.045);mat(mesh,'metal');mesh.box(x,y,z,w+.10,h+.14,.13,IRON);mat(mesh,null);mesh.quad([x-w/2,y+.06,z+q*.074],[x+w/2,y+.06,z+q*.074],[x+w/2,y+h-.04,z+q*.074],[x-w/2,y+h-.04,z+q*.074],[.22,.27,.39,.56],[0,0,q]);
   // Separate front/rear planes prevent one opaque board hiding its lettering.
   if(mesh.sign)mesh.sign(key,x,y+.17,z+q*.076,w-.14,h-.27,0);
  }
 }
 function shell(mesh,b,height,color,width=b.width,depth=b.depth,bottom=.16){
  const x=b.side*(b.setback+b.width/2);mat(mesh,'stone');mesh.box(x,bottom,0,width,height,depth,color);mat(mesh,'metal');mesh.box(x,bottom+height-.13,0,width+.10,.16,depth+.10,IRON);
  return surface(mesh,x-b.side*width/2,-b.side);
 }
 function ledTower(mesh,b){
  const lower=b.height*.58,mid=b.height*.28,top=b.height*.31,base=shell(mesh,b,lower,[.36,.38,.37]);entry(mesh,base,b,'TIMES');
  panel(mesh,base,4.06,0,b.depth-.32,lower-4.18,'TS_RUSH',b.seed);
  const s1=shell(mesh,b,mid,[.43,.44,.42],b.width*.76,b.depth*.79,lower+.16);panel(mesh,s1,lower+.32,0,b.depth*.75,mid-.38,'TS_TOWER',b.seed+1);
  const s2=shell(mesh,b,top,[.53,.53,.47],b.width*.46,b.depth*.53,lower+mid+.16);panel(mesh,s2,lower+mid+.31,0,b.depth*.49,top-.36,'TS_SPACE',b.seed+2);
  const total=lower+mid+top+.16,x=b.side*(b.setback+b.width/2);mat(mesh,'metal');mesh.box(x,total+.08,0,b.width*.41,.35,b.depth*.48,CREAM);mesh.cylinder([x,total+.40,0],[x,total+1.88,0],.035,IRON,5);mesh.sphere(x,total+1.84,0,.24,[.86,.89,.76,.5],8,4);endScreens(mesh,b,lower,'TS_RUSH');
 }
 function broadwayTheatre(mesh,b){
  const height=Math.max(11.9,b.height*.70),s=shell(mesh,b,height,[.56,.39,.31]);entry(mesh,s,b,'BROADWAY');
  // A large framed playbill dominates the frontage instead of tiny office panes.
  panel(mesh,s,4.35,0,b.depth*.68,height-5.03,'TS_SHOW',b.seed);
  mat(mesh,'stone');for(const z of [-b.depth*.43,b.depth*.43])s.box(.34,.04,4.04,z,.34,height-3.93,CREAM);
  const apex=height+1.1;mat(mesh,'stone');mesh.tri(s.p(.20,height,-b.depth*.46),s.p(.20,height,b.depth*.46),s.p(.20,apex,0),CREAM,[-b.side,0,0]);s.top(.20,.02,height,0,b.depth*.91,CREAM);
  for(const z of [-b.depth*.40,b.depth*.40]){mat(mesh,'metal');s.box(.41,.18,4.33,z,.45,4.7,RED);mat(mesh,null);for(let j=0;j<7;j++)s.face(.418,4.62+j*.57,z,.27,.22,[.98,.79,.42,.73]);}
  const rear=b.width*.41,x=b.side*(b.setback+b.width*.79),rearHeight=Math.max(.35,b.height-height+.94);mat(mesh,'stone');mesh.box(x,height+.22,0,rear,rearHeight,b.depth*.67,[.44,.42,.36]);
  const back=surface(mesh,x-b.side*rear/2,-b.side);for(let yy=height+.85;yy<height+rearHeight-1;yy+=2.2)for(const z of [-b.depth*.20,0,b.depth*.20]){mat(mesh,'metal');back.face(.015,yy,z,Math.min(1.28,b.depth*.17),1.46,CREAM);mat(mesh,'glass');back.face(.026,yy+.07,z,Math.min(1.13,b.depth*.15),1.31,GLASS);mat(mesh,'metal');back.face(.035,yy+.07,z,.028,1.31,IRON);}
  endScreens(mesh,b,height,'TS_GOLF');
 }
 function showPalace(mesh,b){
  const height=b.height*.88,s=shell(mesh,b,height,[.50,.48,.40]);entry(mesh,s,b,'BROADWAY');
  const gap=.32,w=(b.depth-gap-.54)/2;
  panel(mesh,s,4.22,-(w+gap)/2,w,height-4.54,'TS_SPACE',b.seed);panel(mesh,s,4.22,(w+gap)/2,w,height-4.54,'SPONSOR',b.seed+1);
  mat(mesh,'metal');for(const z of [-b.depth*.45,b.depth*.45])s.box(.40,.08,3.85,z,.17,height+.65-3.85,[.67,.49,.22]);
  mat(mesh,'stone');s.box(.28,.04,height+.10,0,b.depth*.91,.31,CREAM);s.box(.23,.02,height+.41,0,b.depth*.71,.44,[.56,.54,.43]);s.box(.20,.02,height+.85,0,b.depth*.45,.38,CREAM);
  // A raised, red stepped viewing pocket occupies the building, not the street.
  const stepWidth=Math.min(2.30,b.depth*.22),stepZ=-b.depth*.31;
  mat(mesh,'stone');for(let i=0;i<3;i++){const out=.22+i*b.reach*.19,y=.17,h=(3-i)*.13;s.box(out+.10,.12,y,stepZ,stepWidth,h,[.63,.15,.12]);}
  if(mesh.sign)mesh.sign('TIMES',s.p(.31,0,0)[0],height+.12,0,b.depth*.75,.20,-b.side);endScreens(mesh,b,height,'TS_SHOW');
 }
 function drawLot(mesh,options={}){
  if(!mesh||!contains(options.pose)||options.shape?.imported)return false;
  const b=describeLot(options),pose=options.pose;mesh.frame(pose);
  if(b.style==='ledTower')ledTower(mesh,b);else if(b.style==='broadwayTheatre')broadwayTheatre(mesh,b);else showPalace(mesh,b);
  mesh.frame(pose);mat(mesh,null);return true;
 }
 const api=Object.freeze({contains,wayfinding,center:CENTER,bounds:BOUNDS,drawLot,describeLot,styles:STYLES,keys:KEYS});
 if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.NYTimesSquare=api;
})(typeof globalThis!=='undefined'?globalThis:this);
