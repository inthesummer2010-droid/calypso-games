/* Deterministic, batched New York street frontage and sidewalk details. */
(function (root) {
  'use strict';
  const Props=root.NYStreetProps||(typeof require==='function'?require('./ny-street-props.js'):null);
  const C = {
    iron:[.13,.20,.21], steel:[.50,.59,.60], glass:[.20,.37,.41], stone:[.78,.75,.64],
    brick:[.58,.30,.23], red:[.68,.20,.15], green:[.18,.35,.28], cream:[.92,.86,.70],
    wood:[.49,.33,.22], leaf:[.35,.48,.26], blue:[.16,.37,.49]
  };
  const hash = n => { let a=(Math.floor(n*1009)^0x59371)>>>0;a^=a<<13;a^=a>>>17;a^=a<<5;return(a>>>0)/4294967296; };
  const tint = (c,f) => c.map(v=>v*f);
  const material = (mesh,name) => { if(typeof mesh.material==='function')mesh.material(name); };
  const number = (v,fallback) => Number.isFinite(Number(v))?Number(v):fallback;

  // All flat details face the travel corridor, with a slight offset between layers.
  function face(mesh,x,y,z,w,h,col,facing) {
    const l=z-w/2,r=z+w/2;
    mesh.quad([x,y,l],[x,y,r],[x,y+h,r],[x,y+h,l],col,[facing,0,0]);
  }
  function pavement(mesh,x,y,z,w,d,col) {
    mesh.quad([x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2],col,[0,1,0]);
  }
  function window(mesh,x,y,z,w,h,facing,frame=C.stone,lit=false) {
    material(mesh,'stone');face(mesh,x,y,z,w,h,frame,facing);
    material(mesh,'glass');face(mesh,x+facing*.012,y+.095,z,w-.17,h-.20,lit?[.67,.61,.42]:C.glass,facing);
    material(mesh,'metal');face(mesh,x+facing*.024,y+.095,z,.048,h-.20,frame,facing);
    face(mesh,x+facing*.025,y+h*.52,z,w-.15,.045,frame,facing);
    material(mesh,'stone');mesh.box(x+facing*.065,y-.065,z,.16,.10,w+.08,frame);
  }
  function sign(mesh,key,x,y,z,w,h,facing,fallback) {
    const name=mesh.atlas&&mesh.atlas[key]?key:fallback||key;
    mesh.sign(name,x,y,z,w,h,facing);
  }
  function frontWall(mesh,x,facing,depth,bottom,top,openings,col) {
    // Subdivide only the front wall around actual openings. A dark rectangle
    // laid over a solid box would hide a genuinely recessed shop interior.
    const cuts= open => [Math.max(-depth/2,open.z-open.w/2),Math.min(depth/2,open.z+open.w/2)];
    const zs=[-depth/2,depth/2],ys=[bottom,top];
    for(const o of openings){zs.push(...cuts(o));ys.push(Math.max(bottom,o.y),Math.min(top,o.y+o.h));}
    const axis=values=>[...new Set(values)].sort((a,b)=>a-b),z=axis(zs),y=axis(ys);
    for(let i=0;i<z.length-1;i++)for(let j=0;j<y.length-1;j++){
      const zz=(z[i]+z[i+1])/2,yy=(y[j]+y[j+1])/2;
      if(openings.some(o=>Math.abs(zz-o.z)<o.w/2&&yy>o.y&&yy<o.y+o.h))continue;
      face(mesh,x,y[j],zz,z[i+1]-z[i],y[j+1]-y[j],col,facing);
    }
  }
  function interiorWindow(mesh,x,facing,o,depth,trim,wall) {
    const left=o.z-o.w/2,right=o.z+o.w/2,back=x-facing*depth,top=o.y+o.h;
    // The opening is clear. Reflections occupy only narrow edge strips, so
    // opaque low-cost glazing cannot mask the oven or seating behind it.
    material(mesh,'stone');face(mesh,back,o.y,o.z,o.w,o.h,wall,facing);
    for(const z of [left,right])mesh.quad([x,o.y,z],[back,o.y,z],[back,top,z],[x,top,z],tint(wall,.72),[0,0,z===left?1:-1]);
    mesh.quad([x,top,left],[x,top,right],[back,top,right],[back,top,left],tint(wall,.66),[0,-1,0]);
    material(mesh,'tile');mesh.quad([x,.19,left],[back,.19,left],[back,.19,right],[x,.19,right],[.62,.59,.49],[0,1,0]);
    material(mesh,'metal');
    for(const z of [left,right])face(mesh,x+facing*.042,o.y,z,.095,o.h,trim,facing);
    face(mesh,x+facing*.043,o.y-.075,o.z,o.w+.10,.075,trim,facing);face(mesh,x+facing*.043,top,o.z,o.w+.10,.085,trim,facing);
    material(mesh,'glass');
    for(const [z,s]of [[left,1],[right,-1]])mesh.tri([x+facing*.027,top-.12,z+s*.08],[x+facing*.027,top-.12,z+s*.23],[x+facing*.027,top-.77,z+s*.08],[.41,.50,.47], [facing,0,0]);
  }
  function body(mesh,side,shape,height,col,wall='brick',openings=[]) {
    const width=Math.max(3,number(shape.width,7)),depth=Math.max(3.8,number(shape.depth,11.86)),setback=Math.max(7.6,number(shape.setback,8));
    const x=side*(setback+width/2),front=side*setback,facing=-side;
    material(mesh,wall);
    if(!openings.length)mesh.box(x,.16,0,width,height,depth,col);
    else{
      const rear=front+side*width,bottom=.16,top=height+.16;
      frontWall(mesh,front,facing,depth,bottom,top,openings,col);
      face(mesh,rear,bottom,0,depth,height,col,side);
      for(const z of [-depth/2,depth/2])mesh.quad([front,bottom,z],[rear,bottom,z],[rear,top,z],[front,top,z],col,[0,0,Math.sign(z)]);
      mesh.quad([front,top,-depth/2],[rear,top,-depth/2],[rear,top,depth/2],[front,top,depth/2],col,[0,1,0]);
    }
    material(mesh,'stone');mesh.box(x,.17,0,width+.12,.24,depth+.07,tint(col,.75));
    mesh.box(x,height-.04,0,width+.24,.24,depth+.20,tint(col,.87));
    mesh.box(x,height+.20,0,width,.17,depth,col);
    return {x,front,facing,width,depth,height};
  }
  function roofPlant(mesh,b,seed) {
    material(mesh,'metal');mesh.box(b.x,b.height+.39,-b.depth*.22,1.3,.65,1.1,C.steel);
    material(mesh,'brick');
    for(const z of [b.depth*.24,b.depth*.24+.55])mesh.box(b.x,b.height+.38,z,.55,.8,.40,C.brick);
    if(hash(seed+3)>.5){material(mesh,'metal');mesh.cylinder([b.x,b.height+.38,0],[b.x,b.height+1.6,0],.045,C.iron,5);mesh.cylinder([b.x-.58,b.height+1.3,0],[b.x+.58,b.height+1.3,0],.018,C.iron,4);}
  }
  function rearWing(mesh,b,side,seed,height,col,wall='brick') {
    // A low storefront can share a lot with offices set back from its roof.
    // The wing occupies the rear half of the existing lot, never a new lot.
    const width=b.width*.44,x=b.x+side*b.width*.25,front=x-side*width/2,facing=-side;
    material(mesh,wall);mesh.box(x,b.height+.34,0,width,height-b.height-.34,b.depth-.10,col);
    material(mesh,'stone');mesh.box(x,height-.08,0,width+.08,.19,b.depth-.06,tint(col,.81));
    for(let y=b.height+1.15;y<height-1.55;y+=2.65)for(const z of [-b.depth*.27,b.depth*.27]){
      material(mesh,'stone');face(mesh,front+facing*.022,y,z,1.46,1.71,C.stone,facing);
      material(mesh,'glass');face(mesh,front+facing*.037,y+.08,z,1.29,1.54,hash(seed+y+z)>.88?[.67,.61,.42]:C.glass,facing);
      material(mesh,'metal');face(mesh,front+facing*.048,y+.08,z,.045,1.54,C.stone,facing);
    }
    material(mesh,'metal');mesh.box(x,height+.14,b.depth*.19,.90,.52,.76,C.steel);
  }
  function firehouse(mesh,side,seed,shape) {
    const b=body(mesh,side,shape,12.6,C.brick),f=b.facing,x=b.front+f*.028,d=b.depth;
    material(mesh,'stone');mesh.box(x,3.61,0,.24,.44,d+.05,C.stone);
    for(const z of [-d*.245,d*.245]){
      const w=Math.min(4.55,d*.43);material(mesh,'stone');face(mesh,x+f*.05,.36,z,w+.20,3.04,C.stone,f);
      material(mesh,'metal');face(mesh,x+f*.064,.42,z,w,2.78,[.38,.43,.43],f);
      for(let j=0;j<8;j++)face(mesh,x+f*.078,.54+j*.32,z,w-.13,.024,[.20,.27,.28],f);
      for(const zz of [-.23,.23]){material(mesh,'glass');face(mesh,x+f*.09,2.30,z+zz*w,w*.28,.44,C.glass,f);}
    }
    material(mesh,'metal');face(mesh,x+f*.08,3.99,0,d-.55,.73,C.red,f);
    sign(mesh,'FDNY',x+f*.098,4.08,0,d-.80,.52,f,'HOTEL');
    for(const y of [5.16,8.27])for(let j=0;j<4;j++)window(mesh,x+f*.04,y,-d/2+.94+j*(d-1.88)/3,1.48,2.06,f,C.stone,hash(seed+j+y)>.8);
    // The13stripes/canton/50stars live in ONE opaque atlas surface. Layered
    // coplanar red and blue mesh patches used to flicker as the camera moved.
    const z=d*.40,flagX=x+f*1.02,height=.52,width=height*1.9;
    material(mesh,'metal');mesh.cylinder([x+f*.1,7.1,z],[flagX,7.54,z],.027,C.iron,5);
    // Mesh.sign mirrors its plane orientation by facing. Position the source
    // artwork's left (hoist/canton) edge at the actual mast on either sidewalk.
    material(mesh,'canvas');mesh.sign('USFLAG',flagX,7.01,z+side*width/2,width,height,f);
    roofPlant(mesh,b,seed);
  }
  function library(mesh,side,seed,shape) {
    const b=body(mesh,side,shape,10.4,[.73,.71,.62],'stone'),f=b.facing,x=b.front+f*.035,d=b.depth;
    for(const z of [-d*.30,0,d*.30])window(mesh,x+f*.02,.48,z,Math.min(2.65,d*.245),2.7,f,C.stone,false);
    for(let j=0;j<4;j++){
      const z=-d*.42+j*d*.84/3;
      material(mesh,'stone');mesh.cylinder([x+f*.24,.45,z],[x+f*.24,3.48,z],.145,C.stone,6);
      mesh.box(x+f*.24,.34,z,.39,.18,.39,C.stone);mesh.box(x+f*.24,3.35,z,.40,.21,.40,C.stone);
    }
    material(mesh,'stone');mesh.box(x+f*.22,3.55,0,.51,.66,d-.20,C.stone);
    sign(mesh,'LIBRARY',x+f*.49,3.67,0,d-1,.43,f);
    const span=Math.min(3.2,d*.32);mesh.tri([x+f*.48,4.23,-span],[x+f*.48,4.23,span],[x+f*.48,5.17,0],tint(C.stone,1.03),[f,0,0]);
    for(const y of [5.20,7.61])for(let j=0;j<4;j++)window(mesh,x+f*.03,y,-d/2+.95+j*(d-1.9)/3,1.43,1.91,f,C.stone,hash(seed+j+y)>.84);
    const stepCount=3,tread=.24,rise=.11,stepWidth=Math.min(3.1,d*.37),landingY=.17+stepCount*rise;
    material(mesh,'stone');mesh.box(x+f*.18,.17,0,.36,stepCount*rise,stepWidth,C.stone);
    for(let j=0;j<stepCount;j++){
      const xx=x+f*(.44+j*tread),top=.17+(stepCount-j)*rise;
      mesh.box(xx,.17,0,tread+.025,top-.17,stepWidth,C.stone);
      pavement(mesh,xx,top+.005,0,tread+.04,stepWidth,tint(C.stone,1.10));
    }
    // The entrance sill and both handrails agree with the highest tread.
    material(mesh,'metal');face(mesh,x+f*.048,landingY,0,1.28,2.0,C.iron,f);
    material(mesh,'glass');face(mesh,x+f*.061,landingY+.28,0,1.07,1.51,C.glass,f);
    material(mesh,'metal');face(mesh,x+f*.075,landingY+.15,0,.047,1.78,C.stone,f);
    for(const z of [-stepWidth/2-.055,stepWidth/2+.055]){
      const near=x+f*.30,far=x+f*(.44+(stepCount-.5)*tread),low=.17+rise*.5;
      mesh.cylinder([near,landingY,z],[near,landingY+.82,z],.024,C.iron,4);
      mesh.cylinder([far,low,z],[far,low+.82,z],.024,C.iron,4);
      mesh.cylinder([near,landingY+.82,z],[far,low+.82,z],.026,C.iron,4);
    }
    rearWing(mesh,b,side,seed,15.2+Math.floor(hash(seed+8)*3)*2.65,[.69,.67,.57],'stone');
    material(mesh,'metal');mesh.box(b.x+f*b.width*.17,b.height+.4,-d*.19,1.1,.47,1,C.steel);
  }
  function produce(mesh,x,y,z,col) {
    // Octahedra make a crate of fruit readable with only 24 vertices each.
    const r=.115,top=[x,y+r,z],bottom=[x,y-r,z],ring=[[x-r,y,z],[x,y,z+r],[x+r,y,z],[x,y,z-r]];
    for(let i=0;i<4;i++){mesh.tri(top,ring[i],ring[(i+1)%4],col);mesh.tri(bottom,ring[(i+1)%4],ring[i],col);}
  }
  function market(mesh,side,seed,shape) {
    const b=body(mesh,side,shape,5.15,[.61,.40,.29]),f=b.facing,x=b.front+f*.02,d=b.depth;
    const bays=4;for(let j=0;j<bays;j++)window(mesh,x+f*.02,.43,-d/2+d*(j+.5)/bays,d/bays-.20,2.29,f,C.iron,false);
    material(mesh,'metal');face(mesh,x+f*.052,3.47,0,d-.30,.92,C.green,f);
    sign(mesh,'MARKET',x+f*.07,3.61,0,d-.7,.57,f,'DELI');
    material(mesh,'canvas');const reach=.78;
    for(let j=0;j<8;j++){const z=-d/2+d*(j+.5)/8,col=j%2?C.cream:C.green;mesh.quad([x,3.39,z-d/16],[x,3.39,z+d/16],[x+f*reach,2.90,z+d/16],[x+f*reach,2.90,z-d/16],col);face(mesh,x+f*reach,2.73,z,d/8,.18,col,f);}
    for(const z of [-d*.34,d*.34]){
      material(mesh,'wood');mesh.box(x+f*.27,.18,z,.48,.61,1.63,C.wood);mesh.box(x+f*.27,.75,z,.54,.06,1.72,tint(C.wood,1.21));
      material(mesh,null);for(let j=0;j<5;j++)produce(mesh,x+f*.29,.87,z-.62+j*.3,j%2?[.83,.36,.17]:[.47,.62,.24]);
    }
    rearWing(mesh,b,side,seed,13.8+Math.floor(hash(seed+21)*4)*2.65,[.54,.35,.26]);
    const skylightX=b.x+f*b.width*.20;
    material(mesh,'metal');mesh.box(skylightX,b.height+.40,d*.17,1.0,.40,1.15,C.steel);
    material(mesh,'glass');mesh.quad([skylightX-.64,b.height+.44,-d*.36],[skylightX+.64,b.height+.44,-d*.36],[skylightX+.64,b.height+.80,-d*.12],[skylightX-.64,b.height+.80,-d*.12],[.33,.48,.46]);
  }
  function gallery(mesh,side,seed,shape) {
    const b=body(mesh,side,shape,13.2,[.69,.71,.65],'stone'),f=b.facing,x=b.front+f*.022,d=b.depth;
    for(const y of [.42,4.37,8.20])for(let j=0;j<3;j++)window(mesh,x+f*.03,y,-d/2+d*(j+.5)/3,d/3-.43,2.95,f,C.iron,hash(seed+y+j)>.86);
    material(mesh,'metal');for(let j=0;j<4;j++){const z=-d/2+.14+j*(d-.28)/3;mesh.box(x+f*.11,.25,z,.20,12.7,.19,C.stone);mesh.box(x+f*.12,3.48,z,.24,.20,.44,C.stone);}
    mesh.box(x+f*.13,3.49,0,.31,.52,d+.04,C.stone);sign(mesh,'GALLERY',x+f*.296,3.55,0,d-.6,.37,f);
    // Small paintings behind the ground-floor gallery windows.
    material(mesh,'canvas');for(const z of [-d*.32,d*.32]){face(mesh,x+f*.10,.98,z,1.17,1.47,C.cream,f);face(mesh,x+f*.112,1.16,z-.20,.45,.77,[.68,.36,.26],f);face(mesh,x+f*.115,1.64,z+.19,.40,.43,[.28,.49,.51],f);}
    roofPlant(mesh,b,seed);
  }

  function flowerPot(mesh,x,z,seed){
    material(mesh,'stone');mesh.cylinder([x,.18,z],[x,.53,z],.20,[.54,.30,.20],7,.255);mesh.cylinder([x,.51,z],[x,.57,z],.26,[.69,.41,.26],7);
    material(mesh,'leaf');for(let i=0;i<3;i++){const angle=i*Math.PI*2/3,xx=x+Math.cos(angle)*.13,zz=z+Math.sin(angle)*.13;mesh.cylinder([x,.54,z],[xx,.91,zz],.017,C.green,4);mesh.tri([x,.67,z],[xx+.09,.81,zz],[xx,.74,zz+.10],C.leaf);mesh.tri([x,.67,z],[xx-.08,.78,zz],[xx,.73,zz-.09],C.green);
      material(mesh,null);mesh.sphere(xx,.93,zz,.10,hash(seed+i)>.5?[.94,.59,.35]:[.89,.81,.47],5,2);material(mesh,'leaf');}
  }
  function bistroChair(mesh,x,z,faceDirection){
    material(mesh,'metal');mesh.cylinder([x,.57,z],[x,.615,z],.145,C.green,6);
    for(const dx of [-.10,.10])mesh.cylinder([x+dx,.19,z-faceDirection*.10],[x+dx,.59,z-faceDirection*.10],.022,C.iron,4);
    const backZ=z+faceDirection*.125;
    mesh.cylinder([x-.12,.19,backZ],[x-.12,1.02,backZ],.022,C.iron,4);mesh.cylinder([x+.12,.19,backZ],[x+.12,1.02,backZ],.022,C.iron,4);
    for(const y of [.78,.94])mesh.cylinder([x-.12,y,backZ],[x+.12,y,backZ],.025,C.green,4);
  }
  function bistroTable(mesh,x,z,seed){
    material(mesh,'metal');mesh.cylinder([x,.18,z],[x,.25,z],.20,C.iron,8);mesh.cylinder([x,.22,z],[x,.89,z],.037,C.iron,6);
    material(mesh,'stone');mesh.cylinder([x,.88,z],[x,.928,z],.27,C.cream,9);
    bistroChair(mesh,x,z-.49,-1);bistroChair(mesh,x,z+.49,1);
    material(mesh,'canvas');mesh.box(x+.09,.932,z,.12,.005,.15,C.cream);
    material(mesh,'stone');mesh.cylinder([x-.05,.94,z+.06],[x-.05,1.025,z+.06],.035,[.85,.86,.76],6);
    material(mesh,'metal');mesh.cylinder([x-.05,1.025,z+.06],[x-.05,1.032,z+.06],.040,[.36,.23,.16],6);
    material(mesh,null);
  }
  function menuBoard(mesh,x,z,side){
    const f=-side;material(mesh,'wood');mesh.box(x,.32,z,.070,.90,.65,C.wood);
    material(mesh,'metal');face(mesh,x+f*.039,.39,z,.55,.71,[.15,.23,.22],f);
    sign(mesh,'MENU',x+f*.053,.85,z,.47,.12,f,'COFFEE');
    material(mesh,null);for(let row=0;row<3;row++){face(mesh,x+f*.047,.69-row*.095,z-.07,.29,.018,C.cream,f);face(mesh,x+f*.048,.69-row*.095,z+.17,.055,.018,[.98,.80,.40],f);}
    material(mesh,'wood');for(const zz of [z-.26,z+.26]){mesh.cylinder([x+f*.16,.18,zz],[x,.33,zz],.024,C.wood,5);mesh.cylinder([x-f*.19,.18,zz],[x-f*.01,1.17,zz],.023,C.wood,5);}
  }
  function pastryDisplay(mesh,x,z,facing){
    material(mesh,'wood');mesh.box(x,1.08,z,.18,.045,1.15,[.64,.42,.25]);face(mesh,x+facing*.06,.62,z,1.10,.46,[.25,.31,.25],facing);
    // Shallow window displays stand in front of the warm glazing: the opaque
    // low-cost glass shader still shows real food volumes instead of flat dots.
    material(mesh,null);
    for(let pastry=0;pastry<3;pastry++){const zz=z-.37+pastry*.36;
      for(let crumb=0;crumb<3;crumb++){const angle=(crumb/2-.5)*1.7,xx=x+.052*Math.cos(angle);mesh.sphere(xx,1.17,zz+Math.sin(angle)*.08,.058,[.86-.055*(crumb%2),.62-.04*(crumb%2),.34],5,2,[.78,.75,1]);}
    }
    material(mesh,'stone');mesh.cylinder([x,1.126,z+.62],[x,1.326,z+.62],.070,C.cream,7);material(mesh,'metal');mesh.cylinder([x,1.327,z+.62],[x,1.335,z+.62],.056,[.32,.20,.14],7);
  }
  function pizzaDisplay(mesh,x,z,facing,offset=0){
    material(mesh,'metal');mesh.box(x,1.00+offset,z,.20,.10,1.2,C.steel);material(mesh,null);
    for(let piece=0;piece<3;piece++){
      const zz=z-.35+piece*.35,a=[x-facing*.05,1.13+offset,zz-.12],b=[x-facing*.05,1.13+offset,zz+.12],c=[x+facing*.16,1.13+offset,zz];
      mesh.tri(a,b,c,[.94,.75,.34],[0,1,0]);mesh.tri([a[0],1.095+offset,a[2]],[b[0],1.095+offset,b[2]],[c[0],1.095+offset,c[2]],[.70,.41,.20],[0,-1,0]);
      mesh.cylinder([a[0],1.13+offset,a[2]],[b[0],1.13+offset,b[2]],.035,[.81,.50,.25],6);
      for(const dz of [-.06,.065])mesh.sphere(x+facing*.03,1.15+offset,zz+dz,.025,[.72,.24,.13],5,2,[1,.35,1]);
    }
  }
  function cafe(mesh,side,seed,shape){
    const b=body(mesh,side,shape,4.25,[.57,.39,.29]),f=b.facing,x=b.front,d=b.depth,bayZ=-d*.23,bayHalf=Math.min(1.85,d*.17),outerX=x+f*.76,wood=[.34,.24,.18];
    // A real projecting, three-sided timber bay, rather than a second copy of
    // the same flat shopfront. Its doorway and coffee hatch occupy other bays.
    material(mesh,'wood');mesh.box(x+f*.38,.19,bayZ,.76,.42,bayHalf*2,wood);
    const bay=[[x,.61,bayZ-bayHalf],[outerX,.61,bayZ-bayHalf*.66],[outerX,.61,bayZ+bayHalf*.66],[x,.61,bayZ+bayHalf]];
    material(mesh,'glass');for(let i=0;i<3;i++){const a=bay[i],q=bay[i+1];mesh.quad(a,q,[q[0],2.77,q[2]],[a[0],2.77,a[2]],[.58,.49,.32,.14]);}
    material(mesh,'wood');for(const a of bay)mesh.box(a[0]+f*.015,.57,a[2],.11,2.30,.11,wood);
    mesh.box(outerX+f*.025,1.77,bayZ,.085,.065,bayHalf*1.36,wood);mesh.box(outerX+f*.022,2.72,bayZ,.12,.11,bayHalf*1.38,wood);
    pastryDisplay(mesh,outerX+f*.12,bayZ,f);
    material(mesh,'canvas');mesh.quad([x,3.15,bayZ-bayHalf-.10],[x,3.15,bayZ+bayHalf+.10],[outerX+f*.11,2.88,bayZ+bayHalf+.10],[outerX+f*.11,2.88,bayZ-bayHalf-.10],C.green);
    material(mesh,'wood');mesh.box(outerX+f*.11,2.83,bayZ,.10,.13,bayHalf*2+.25,wood);
    mesh.tri([x,3.17,bayZ-bayHalf-.11],[x,3.17,bayZ+bayHalf+.11],[x+f*.45,3.58,bayZ],C.green,[f,0,0]);
    material(mesh,'wood');face(mesh,x+f*.055,3.32,0,d-.65,.44,wood,f);sign(mesh,hash(seed+301)<.38?'BAKERY':'COFFEE',x+f*.078,3.37,0,d-1,.32,f,'COFFEE');
    // The entrance has its own arched timber lintel, recessed warm glazed door.
    const doorZ=d*.21;material(mesh,'wood');face(mesh,x+f*.045,.23,doorZ,1.24,2.54,wood,f);material(mesh,'glass');face(mesh,x+f*.059,.44,doorZ,.99,2.02,[.53,.47,.32,.13],f);
    material(mesh,'wood');for(let i=0;i<8;i++){const a=i*Math.PI/8,q=(i+1)*Math.PI/8,point=(angle,r)=>[x+f*.067,2.29+Math.sin(angle)*r,doorZ+Math.cos(angle)*r];mesh.quad(point(a,.67),point(q,.67),point(q,.55),point(a,.55),wood,[f,0,0]);}
    mesh.box(x+f*.078,1.19,doorZ,.04,.043,.96,C.cream);
    const hatchZ=d*.365;window(mesh,x+f*.028,.54,hatchZ,Math.min(1.65,d*.15),1.78,f,wood,true);pastryDisplay(mesh,x+f*.18,hatchZ,f);
    // Tables are on the entrance side of the bay so their chairs cannot enter it.
    for(const zz of [d*.09,d*.335])bistroTable(mesh,x+f*.71,zz,seed);
    menuBoard(mesh,x+f*.63,-d*.015,side);flowerPot(mesh,x+f*.40,-d*.44,seed);flowerPot(mesh,x+f*.39,d*.47,seed+1);
    rearWing(mesh,b,side,seed,16.8+Math.floor(hash(seed+511)*3)*2.65,[.59,.43,.32]);
  }
  function roundedDinerBody(mesh,side,shape,openings=[]){
    const width=Math.max(3,number(shape.width,7)),depth=Math.max(3.8,number(shape.depth,11.86)),setback=Math.max(7.6,number(shape.setback,8)),x=side*(setback+width/2),r=Math.min(.78,width*.22,depth*.15),ring=[];
    for(const [cx,cz,start]of [[width/2-r,depth/2-r,0],[-width/2+r,depth/2-r,Math.PI/2],[-width/2+r,-depth/2+r,Math.PI],[width/2-r,-depth/2+r,Math.PI*1.5]])for(let i=0;i<=3;i++){const a=start+i*Math.PI/6;ring.push([x+cx+Math.cos(a)*r,cz+Math.sin(a)*r]);}
    const front=side*setback;
    material(mesh,'metal');for(let i=0;i<ring.length;i++){const a=ring[i],q=ring[(i+1)%ring.length];
      if(openings.length&&Math.abs(a[0]-front)<1e-8&&Math.abs(q[0]-front)<1e-8)frontWall(mesh,front,-side,depth-2*r,.18,3.86,openings,[.62,.65,.63]);
      else mesh.quad([a[0],.18,a[1]],[q[0],.18,q[1]],[q[0],3.86,q[1]],[a[0],3.86,a[1]],[.62,.65,.63]);
      mesh.tri([x,3.86,0],[a[0],3.86,a[1]],[q[0],3.86,q[1]],C.steel,[0,1,0]);}
    const top=(i,z)=>[x-width/2+width*i/10,3.86+.64*Math.sin(i*Math.PI/10),z];
    for(let i=0;i<10;i++){mesh.quad(top(i,-depth/2),top(i+1,-depth/2),top(i+1,depth/2),top(i,depth/2),C.steel);mesh.tri([x,3.86,-depth/2],top(i,-depth/2),top(i+1,-depth/2),C.steel);mesh.tri([x,3.86,depth/2],top(i+1,depth/2),top(i,depth/2),C.steel);}
    material(mesh,'stone');mesh.box(x,.16,0,width,.10,depth,[.45,.46,.43]);
    return {x,front:side*setback,facing:-side,width,depth,height:4.50};
  }
  function neonDinerSign(mesh,x,z,facing){
    material(mesh,'metal');mesh.box(x,2.79,z,.11,2.70,.54,[.22,.39,.42]);
    // Geometry strokes keep the vertical word readable independently of atlas
    // text aspect ratios; each segment has one emissive, non-overlapping face.
    const letters={D:[[[0,0],[0,1]],[[0,1],[.65,1],[1,.76],[1,.24],[.65,0],[0,0]]],I:[[[0,1],[1,1]],[[.5,1],[.5,0]],[[0,0],[1,0]]],N:[[[0,0],[0,1]],[[0,1],[1,0]],[[1,0],[1,1]]],E:[[[1,1],[0,1],[0,0],[1,0]],[[0,.5],[.78,.5]]],R:[[[0,0],[0,1],[.8,1],[1,.76],[.8,.52],[0,.52]],[[.50,.52],[1,0]]]},col=[1,.73,.40,.68];
    const stroke=(a,b,y)=>{const dz=(b[0]-a[0])*.28,dy=(b[1]-a[1])*.36,len=Math.hypot(dz,dy)||1,oz=-dy/len*.016,oy=dz/len*.016,xx=x+facing*.058,point=(v,s)=>[xx,y+v[1]*.36+s*oy,z+(v[0]-.5)*.28+s*oz];mesh.quad(point(a,1),point(b,1),point(b,-1),point(a,-1),col,[facing,0,0]);};
    material(mesh,null);[...'DINER'].forEach((letter,i)=>letters[letter].forEach(line=>{for(let j=0;j<line.length-1;j++)stroke(line[j],line[j+1],4.96-i*.49);}));
  }
  function counterStool(mesh,x,z){
    material(mesh,'metal');mesh.cylinder([x,.18,z],[x,.24,z],.13,C.steel,7);mesh.cylinder([x,.23,z],[x,.79,z],.030,C.steel,6);mesh.cylinder([x,.75,z],[x,.82,z],.135,[.58,.18,.15],8);
  }
  function diner(mesh,side,seed,shape){
    const depth=Math.max(3.8,number(shape.depth,11.86)),radius=Math.min(.78,Math.max(3,number(shape.width,7))*.22,depth*.15),left=-depth*.22,right=depth/2-radius-.11;
    const opening={z:(left+right)/2,w:right-left,y:.58,h:2.09};
    const b=roundedDinerBody(mesh,side,shape,[opening]),f=b.facing,x=b.front,d=b.depth,doorZ=-d*.315;
    material(mesh,'metal');for(const y of [.40,.58,.75])mesh.box(x+f*.033,y,0,.09,.038,d-1.5,[.76,.79,.77]);
    // An entrance at one end and a continuous wraparound counter/window bank.
    window(mesh,x+f*.018,.42,doorZ,1.14,2.49,f,C.steel,false);
    material(mesh,'glass');face(mesh,x+f*.035,.57,doorZ,.94,2.16,[.36,.43,.41],f);material(mesh,'metal');mesh.box(x+f*.062,1.28,doorZ+.35,.045,.25,.040,C.steel);
    interiorWindow(mesh,x,f,opening,1.82,C.steel,[.44,.35,.24]);
    material(mesh,'wood');face(mesh,x-f*1.78,.82,opening.z,opening.w-.12,.53,[.45,.25,.19],f);
    material(mesh,'metal');mesh.box(x-f*.41,1.02,opening.z,.48,.085,opening.w-.19,[.76,.77,.66]);
    for(let i=0;i<3;i++)counterStool(mesh,x-f*1.12,left+opening.w*(i+.5)/3);
    material(mesh,'metal');for(let i=1;i<3;i++)face(mesh,x+f*.047,.58,left+opening.w*i/3,.044,2.09,C.steel,f);
    material(mesh,'metal');mesh.box(x+f*.027,2.87,0,.13,.60,d-1.5,[.23,.38,.43]);sign(mesh,'DINER',x+f*.098,2.96,d*.14,d*.64,.38,f,'HOTEL');
    material(mesh,null);for(const y of [2.78,3.54,3.67])face(mesh,x+f*.104,y,0,d-1.6,.043,[.99,.70,.36,.64],f);
    material(mesh,'metal');mesh.cylinder([x+f*.14,3.76,-d/2+.81],[x+f*.14,3.76,d/2-.81],.093,[.71,.77,.77],9);
    neonDinerSign(mesh,x+f*.55,-d*.395,f);
    // A small breakfast hatch has its own3D coffee pot and plates.
    material(mesh,'metal');mesh.box(x-f*.43,1.13,opening.z,.26,.032,.72,C.steel);mesh.cylinder([x-f*.42,1.15,opening.z-.16],[x-f*.42,1.42,opening.z-.16],.073,C.steel,7);
    material(mesh,'stone');mesh.cylinder([x-f*.39,1.15,opening.z+.20],[x-f*.39,1.174,opening.z+.20],.14,C.cream,8);
    // The set-back offices need a solid footing on the curved metal roof;
    // otherwise their bottom edge hovers above its lower rear shoulder.
    material(mesh,'brick');mesh.box(b.x+side*b.width*.25,3.86,0,b.width*.44,.99,d-.10,[.58,.43,.33]);
    rearWing(mesh,b,side,seed,15.5+Math.floor(hash(seed+511)*3)*2.65,[.58,.43,.33]);
  }
  function pizzaOven(mesh,x,z,facing){
    material(mesh,'brick');mesh.box(x,.20,z,.92,.91,2.10,[.52,.29,.22]);
    const point=(u,v)=>[x+Math.cos(u)*Math.sin(v)*.57,1.12+Math.cos(v)*.88,z+Math.sin(u)*Math.sin(v)*.97];
    for(let row=0;row<4;row++)for(let j=0;j<12;j++){const a=j*Math.PI/6,b=(j+1)*Math.PI/6,v=row*Math.PI/8,q=(row+1)*Math.PI/8;mesh.quad(point(a,v),point(b,v),point(b,q),point(a,q),[.67,.42,.26]);}
    const front=x+facing*.59;material(mesh,null);face(mesh,front,1.19,z,.86,.30,[.15,.16,.14],facing);
    const p=(angle,r)=>[front,1.49+Math.sin(angle)*r,z+Math.cos(angle)*r];
    for(let j=0;j<10;j++){const a=j*Math.PI/10,b=(j+1)*Math.PI/10;mesh.tri([front,1.49,z],p(a,.43),p(b,.43),[.15,.16,.14],[facing,0,0]);mesh.quad(p(a,.55),p(b,.55),p(b,.44),p(a,.44),C.stone,[facing,0,0]);}
    for(const dz of [-.21,0,.20])mesh.tri([front+facing*.004,1.21,z+dz-.07],[front+facing*.004,1.21,z+dz+.08],[front+facing*.004,1.43,z+dz],[1,.56,.18,.65],[facing,0,0]);
    material(mesh,'stone');mesh.box(front+facing*.025,1.10,z,.10,.075,1.17,[.31,.31,.28]);
  }
  function pizzeria(mesh,side,seed,shape){
    const depth=Math.max(3.8,number(shape.depth,11.86)),ovenZ=-depth*.235,serviceZ=depth*.29,doorZ=depth*.07;
    const ovenRoom={z:ovenZ,w:depth*.36,y:.20,h:2.52},hatch={z:serviceZ,w:depth*.245,y:.56,h:1.97};
    const b=body(mesh,side,shape,4.48,[.55,.28,.21],'brick',[ovenRoom,hatch]),f=b.facing,x=b.front,d=b.depth;
    // The oven room is one wide display; the opposite side is an open takeaway
    // hatch with a rolled shutter and long projecting serving counter.
    interiorWindow(mesh,x,f,ovenRoom,2.45,[.75,.66,.50],[.40,.31,.22]);pizzaOven(mesh,x-f*1.05,ovenZ,f);
    material(mesh,'wood');face(mesh,x+f*.029,.50,doorZ,1.13,2.42,[.31,.27,.21],f);material(mesh,'glass');face(mesh,x+f*.043,.72,doorZ,.88,1.94,[.40,.39,.29],f);
    interiorWindow(mesh,x,f,hatch,1.74,C.steel,[.25,.29,.26]);
    material(mesh,'metal');for(let row=0;row<5;row++)mesh.box(x+f*.06,2.56+row*.075,serviceZ,.10,.045,d*.25,C.steel);
    material(mesh,'wood');mesh.box(x-f*.35,1.08,serviceZ,.50,.11,d*.235,[.59,.40,.26]);pizzaDisplay(mesh,x-f*.37,serviceZ,f,.12);
    for(const zz of [serviceZ-.45,serviceZ+.45])counterStool(mesh,x-f*1.10,zz);
    material(mesh,'metal');mesh.box(x+f*.055,3.18,-d*.10,.18,.62,d*.72,C.red);sign(mesh,'PIZZA',x+f*.153,3.29,-d*.10,d*.67,.35,f);
    // Two separate triangular awnings have different spans and heights; no
    // full-width striped terrace template is reused here.
    material(mesh,'canvas');for(const [zz,w,y]of [[ovenZ,d*.38,2.98],[serviceZ,d*.27,2.70]]){mesh.quad([x,y+.18,zz-w/2],[x,y+.18,zz+w/2],[x+f*.72,y-.10,zz+w/2],[x+f*.72,y-.10,zz-w/2],C.red);face(mesh,x+f*.72,y-.27,zz,w,.17,C.cream,f);}
    material(mesh,'metal');mesh.cylinder([x+side*1.6,4.48,ovenZ],[x+side*1.6,5.19,ovenZ],.18,C.steel,8);mesh.cylinder([x+side*1.6,5.16,ovenZ],[x+side*1.6,5.21,ovenZ],.26,C.steel,8);
    // A small original geometric street-art mural on the exposed end wall.
    material(mesh,null);const wall=d/2+.008;for(let j=0;j<4;j++){const xx=side*(Math.abs(x)+1.1+j*.43);mesh.quad([xx,.63,wall],[xx+side*.29,.69,wall],[xx+side*.37,1.59,wall],[xx-side*.07,1.38,wall],j%2?[.74,.43,.29]:[.22,.45,.47],[0,0,1]);}
    rearWing(mesh,b,side,seed,16.8+Math.floor(hash(seed+511)*3)*2.65,[.55,.30,.24]);
  }

  function recordStore(mesh,side,seed,shape){
    const b=body(mesh,side,shape,4.82,[.37,.30,.26]),f=b.facing,x=b.front,d=b.depth,gateZ=-d*.28,paneZ=d*.27,gateW=Math.min(3.65,d*.35),paneW=Math.min(4.05,d*.36);
    // A Chelsea loading-door shop and a broad vinyl window have a different
    // ground-floor silhouette from the repeated restaurant/front-door bays.
    material(mesh,'metal');face(mesh,x+f*.025,.21,gateZ,gateW+.28,2.76,C.iron,f);
    face(mesh,x+f*.035,.27,gateZ,gateW,2.56,[.24,.29,.29],f);
    for(let slat=0;slat<13;slat++)face(mesh,x+f*.047,.30+slat*.185,gateZ,gateW-.05,.035,[.15,.20,.20],f);
    // The art is mounted on the shutter slats, below the shop lettering, with
    // enough depth separation to avoid the old overlapping-wall shimmer.
    material(mesh,null);sign(mesh,'MURALTRAIN',x+f*.066,.63,gateZ,gateW-.30,1.53,f,'GRAFFITI');
    window(mesh,x+f*.032,.38,paneZ,paneW,2.37,f,[.38,.40,.38],false);
    material(mesh,'wood');mesh.box(x+f*.105,1.01,paneZ,.14,.085,paneW-.27,[.41,.32,.23]);
    material(mesh,null);
    for(let i=0;i<4;i++){
      const zz=paneZ-paneW*.35+i*paneW*.235,yy=1.33+(i%2)*.33,r=Math.min(.30,paneW*.085);
      face(mesh,x+f*.117,yy-r-.035,zz,r*2+.08,r*2+.08,[[.64,.38,.26],[.27,.42,.40],[.54,.44,.28],[.30,.31,.43]][i],f);
      const point=a=>[x+f*.13,yy+Math.sin(a)*r,zz+Math.cos(a)*r];
      for(let j=0;j<12;j++)mesh.tri([x+f*.13,yy,zz],point(j*Math.PI/6),point((j+1)*Math.PI/6),[.08,.10,.105],[f,0,0]);
      face(mesh,x+f*.145,yy-.045,zz,.09,.09,[.88,.66,.39],f);
    }
    const doorZ=0,doorW=Math.min(.94,d*.14);material(mesh,'metal');face(mesh,x+f*.029,.25,doorZ,doorW,2.63,C.iron,f);material(mesh,'glass');face(mesh,x+f*.044,.53,doorZ,doorW-.13,2.18,[.30,.35,.32],f);
    material(mesh,'metal');mesh.box(x+f*.15,3.03,0,.30,.70,d-.60,[.22,.25,.30]);sign(mesh,'RECORDS',x+f*.308,3.18,0,d-.9,.38,f,'BOOKS');
    // A shallow metal marquee and roof exhaust are rigid shop features, rather
    // than yet another full-width striped awning or sidewalk terrace.
    mesh.box(x+f*.25,2.90,0,.56,.10,d-.46,[.35,.37,.38]);
    for(const zz of [-d*.35,d*.35])mesh.tri([x+f*.07,2.57,zz],[x+f*.49,2.90,zz],[x+f*.07,2.90,zz],C.iron,[0,0,zz<0?-1:1]);
    rearWing(mesh,b,side,seed,14.35+Math.floor(hash(seed+705)*3)*2.65,[.45,.33,.27]);
    material(mesh,'metal');mesh.cylinder([b.x,4.93,-d*.23],[b.x,5.79,-d*.23],.13,C.steel,7);mesh.cylinder([b.x,5.75,-d*.23],[b.x,5.85,-d*.23],.21,C.iron,7);
  }

  function kindForLot(seed,area='midtown') {
    if(hash(seed+47)>=.26)return null;
    const choices=area==='chelsea'?['gallery','market','library']:area==='soho'?['gallery','market','gallery']:['firehouse','library','market'];
    const base=choices[Math.min(2,Math.floor(hash(seed+131)*3))];
    if(base==='gallery'&&hash(seed+771)<.43)return 'recordstore';
    if(base==='market'&&hash(seed+503)<.68)return hash(seed+811)<.48?'pizzeria':'cafe';
    if(base==='gallery'&&hash(seed+503)<.36)return 'cafe';
    if(area==='midtown'&&base==='firehouse'&&hash(seed+503)<.28)return 'diner';
    return base;
  }
  function lot(mesh,p,side,seed,shape={}) {
    const kind=shape.kind||kindForLot(seed,p.district||'midtown');
    if(!['firehouse','library','market','gallery','cafe','diner','pizzeria','recordstore'].includes(kind))return false;
    mesh.frame(p);({firehouse,library,market,gallery,cafe,diner,pizzeria,recordstore:recordStore})[kind](mesh,side<0?-1:1,seed,shape);material(mesh,null);return true;
  }

  function detailedProp(mesh,id,x,y,z,heading=0) {
    if(!Props?.SHAPES?.[id])return false;
    const origin=mesh.origin,angle=Number.isFinite(mesh.angle)?mesh.angle:Math.atan2(mesh.s,mesh.c),c=Math.cos(angle),s=Math.sin(angle);
    const frame={x:origin[0],y:origin[1],z:origin[2],heading:angle};
    Props.draw(mesh,id,{x:origin[0]+x*c-z*s,y:origin[1]+y,z:origin[2]+x*s+z*c,heading:angle+heading});
    mesh.frame(frame);return true;
  }
  function hydrant(mesh,x,z) {
    if(detailedProp(mesh,'hydrant',x,.17,z))return;
    material(mesh,'metal');mesh.cylinder([x,.17,z],[x,.76,z],.10,C.red,6);
    mesh.cylinder([x,.75,z],[x,.88,z],.14,C.red,6,.052);
    mesh.cylinder([x-.19,.55,z],[x+.19,.55,z],.07,C.red,6);
    mesh.box(x,.18,z,.30,.055,.29,C.iron);
  }
  function bench(mesh,x,z,side) {
    if(detailedProp(mesh,'bench',x,.17,z,side*Math.PI/2))return;
    material(mesh,'metal');for(const zz of [z-.73,z+.73]){mesh.box(x,.18,zz,.07,.43,.08,C.iron);mesh.box(x+side*.35,.18,zz,.07,.83,.08,C.iron);}
    material(mesh,'wood');for(let j=0;j<3;j++)mesh.box(x+side*j*.13,.56,z,.105,.065,1.84,C.wood);
    for(const y of [.76,.94])mesh.box(x+side*.37,y,z,.070,.10,1.84,C.wood);
  }
  function newsstand(mesh,x,z,side) {
    const f=-side,fx=x+f*.58;material(mesh,'metal');mesh.box(x,.17,z,1.12,1.93,2.3,C.green);
    mesh.box(x-.04,2.10,z,1.31,.18,2.56,C.iron);
    material(mesh,'glass');face(mesh,fx,.84,z,2.02,.94,[.24,.32,.32],f);
    material(mesh,'metal');face(mesh,fx+f*.015,1.83,z,2.26,.27,C.green,f);sign(mesh,'NEWS',fx+f*.029,1.87,z,2.1,.20,f);
    material(mesh,'canvas');const colors=[C.cream,[.72,.40,.30],[.44,.58,.61],[.74,.65,.36]];
    for(let row=0;row<2;row++)for(let j=0;j<4;j++){const zz=z-.78+j*.52,yy=.60+row*.54;face(mesh,fx+f*.034,yy,zz,.40,.43,colors[(j+row)%4],f);face(mesh,fx+f*.040,yy+.27,zz,.29,.043,C.iron,f);}
  }
  function foodCart(mesh,x,z,side) {
    if(detailedProp(mesh,'foodCart',x,.17,z,side*Math.PI/2))return;
    const f=-side;material(mesh,'metal');mesh.box(x,.42,z,.86,.78,1.53,C.steel);
    for(const zz of [z-.59,z+.59])mesh.cylinder([x-.45,.32,zz],[x+.45,.32,zz],.16,C.iron,6);
    mesh.box(x,1.20,z,.97,.055,1.64,tint(C.steel,1.12));mesh.cylinder([x,1.25,z],[x,2.31,z],.031,C.iron,5);
    material(mesh,'canvas');const top=[x,2.51,z],rimY=2.17,r=.70;
    for(let i=0;i<8;i++){const a=i*Math.PI/4,b=(i+1)*Math.PI/4;mesh.tri(top,[x+Math.cos(a)*r,rimY,z+Math.sin(a)*r],[x+Math.cos(b)*r,rimY,z+Math.sin(b)*r],i%2?C.cream:C.red);}
    material(mesh,'metal');face(mesh,x+f*.444,.75,z,1.35,.28,C.red,f);sign(mesh,'HOTDOG',x+f*.458,.79,z,1.22,.19,f,'DELI');
    mesh.box(x+f*.11,1.27,z+.41,.26,.28,.28,C.cream);mesh.box(x+f*.12,1.27,z-.41,.20,.17,.28,C.red);
  }
  function bikeRack(mesh,x,z,side) {
    const frame=C.blue;material(mesh,'metal');
    for(const zz of [z-.55,z+.55]){mesh.cylinder([x,.19,zz],[x,.81,zz],.035,frame,5);mesh.cylinder([x,.81,zz],[x+side*.39,.81,zz],.035,frame,5);mesh.cylinder([x+side*.39,.81,zz],[x+side*.39,.19,zz],.035,frame,5);}
    mesh.box(x+side*.2,.18,z,.50,.04,1.35,C.iron);
  }
  function cellar(mesh,x,z,side) {
    // Flush hatch, hinge and drainage grille never obstruct the player lanes.
    material(mesh,'metal');pavement(mesh,x,.171,z,.72,1.24,[.33,.36,.32]);
    for(const dz of [-.45,0,.45])pavement(mesh,x,.177,z+dz,.62,.034,C.iron);
    pavement(mesh,x,.18,z,.03,1.18,C.iron);
    pavement(mesh,side*4.70,.172,z-.87,.28,.72,C.iron);
    for(let j=0;j<5;j++)pavement(mesh,side*4.70,.179,z-1.12+j*.12,.20,.024,C.steel);
  }
  const STREET_SELECTION=Object.freeze({
    midtown:Object.freeze(['newsKiosk','foodCart','busShelter','cityBike','mailBox','payPhone','newsKiosk','busShelter','bench','flowerStand','dumpster','foodCart']),
    chelsea:Object.freeze(['flowerStand','cityBike','bench','foodCart','newsKiosk','mailBox','flowerStand','busShelter','bench','payPhone','dumpster','cityBike']),
    soho:Object.freeze(['flowerStand','newsKiosk','cityBike','foodCart','mailBox','payPhone','flowerStand','bench','newsKiosk','busShelter','dumpster','cityBike'])
  });
  // Existing pavement slots retain their cadence and clearance checks. More
  // distinctive models replace old furniture; they do not add a denser row.
  function furniturePlan(seed,area='midtown',position={}) {
    // Different physical blocks have different shops, but a later lap through
    // the same block gets the same furniture. No run history enters this seed.
    const placeSeed=seed+(Number(position.x)||0)*17+(Number(position.z)||0)*31;
    const choices=STREET_SELECTION[area]||STREET_SELECTION.midtown,index=Math.min(choices.length-1,Math.floor(hash(placeSeed+83)*choices.length)),id=choices[index];
    const left={id,x:-6.20,y:.17,z:id==='dumpster'?-10.5:-11,heading:-Math.PI/2};
    let right;
    const secondary=hash(placeSeed+319);
    if(area==='chelsea'&&secondary<.21)right={id:'bench',x:6.4,y:.17,z:-.95,heading:Math.PI/2};
    else if(secondary<.30)right={id:'mailBox',x:6.3,y:.17,z:-.95,heading:Math.PI/2};
    else if(secondary<.42&&id!=='payPhone')right={id:'payPhone',x:6.30,y:.17,z:-.95,heading:Math.PI/2};
    else right={id:'hydrant',x:5.83,y:.17,z:-.95,heading:0};
    return Object.freeze([Object.freeze(left),Object.freeze(right)]);
  }
  function streetFurniture(mesh,p,seed,options={}) {
    if(options.detail===false)return;mesh.frame(p);
    const area=options.district||p.district||'midtown',plan=furniturePlan(seed,area,p);
    for(const item of plan)detailedProp(mesh,item.id,item.x,item.y,item.z,item.heading);
    if(['cityBike','bench'].includes(plan[0].id))cellar(mesh,7.19,-.95,1);
    material(mesh,null);
  }

  function cornerFrontage(mesh,model,seg,options={}) {
    if(seg.kind!=='corner'||!seg.turnAngle)return;
    const first=model.poseAt(seg.startS),sign=Math.sign(seg.turnAngle),radius=seg.length/Math.abs(seg.turnAngle),setback=Math.max(7.8,number(options.setback,9.1));
    const inner=radius+setback+.32,outer=inner+Math.max(4,number(options.width,6.6))+.10;
    const area=seg.district||'midtown',height=number(options.height,area==='midtown'?16.8:area==='soho'?14.4:12.8),col=area==='chelsea'?[.57,.31,.23]:area==='soho'?[.71,.71,.63]:[.59,.39,.28];
    const centre=[first.x+Math.cos(first.heading)*radius*sign,first.z+Math.sin(first.heading)*radius*sign],y=first.y||0;
    const point=(r,theta,yy)=>[centre[0]-sign*r*Math.cos(theta),y+yy,centre[1]-sign*r*Math.sin(theta)];
    mesh.frame({});material(mesh,area==='soho'?'stone':'brick');
    const pieces=12,wedges=[];
    for(let j=0;j<pieces;j++){
      const a=first.heading+seg.turnAngle*j/pieces,b=first.heading+seg.turnAngle*(j+1)/pieces,m=(a+b)/2,roof=height+[0,2.6,5.2,2.6][Math.floor(j/3)],half=Math.abs(b-a)/2;
      // Compare each narrow facade slice rather than the complete curved lot.
      // The oriented box includes its glazing, but not the empty corner centre.
      const frontRadius=(inner-.014)*Math.cos(half),near=-sign*frontRadius,far=-sign*outer;
      const footprint={left:Math.min(near,far),right:Math.max(near,far),front:-outer*Math.sin(half),back:outer*Math.sin(half),bottom:.16,top:roof};
      const clear=typeof model.sceneryFootprintClear!=='function'||model.sceneryFootprintClear({x:centre[0],y,z:centre[1],heading:m},footprint,seg.id);
      wedges.push({a,b,m,roof,clear});
    }
    for(let j=0;j<pieces;j++){
      const {a,b,m,roof,clear}=wedges[j];if(!clear)continue;const n=[sign*Math.cos(m),0,sign*Math.sin(m)];
      mesh.quad(point(inner,a,.16),point(inner,b,.16),point(inner,b,roof),point(inner,a,roof),col,n);
      mesh.quad(point(outer,b,.16),point(outer,a,.16),point(outer,a,roof),point(outer,b,roof),tint(col,.88),n.map(v=>-v));
      material(mesh,'stone');mesh.quad(point(inner,a,roof),point(inner,b,roof),point(outer,b,roof),point(outer,a,roof),tint(col,.82),[0,1,0]);
      if(j%3===0&&wedges[j-1]?.clear){const prior=wedges[j-1].roof;mesh.quad(point(inner,a,Math.min(roof,prior)),point(outer,a,Math.min(roof,prior)),point(outer,a,Math.max(roof,prior)),point(inner,a,Math.max(roof,prior)),tint(col,.87));}
      if(!wedges[j-1]?.clear)mesh.quad(point(inner,a,.16),point(outer,a,.16),point(outer,a,roof),point(inner,a,roof),col);
      if(!wedges[j+1]?.clear)mesh.quad(point(inner,b,.16),point(outer,b,.16),point(outer,b,roof),point(inner,b,roof),col);
      material(mesh,area==='soho'?'stone':'brick');
      // Small flat windows give an exposed seam the same urban scale as its neighbors.
      if(j%2===0)for(let yy=3.5;yy<roof-1.6;yy+=2.7){
        const span=Math.abs(seg.turnAngle)/pieces*.26,lo=m-span,hi=m+span;material(mesh,'glass');
        mesh.quad(point(inner-.014,lo,yy),point(inner-.014,hi,yy),point(inner-.014,hi,yy+1.55),point(inner-.014,lo,yy+1.55),C.glass,n);
        material(mesh,area==='soho'?'stone':'brick');
      }
    }
    material(mesh,null);
  }
  function cornerDetails(mesh,model,seg) {
    if(seg.kind!=='corner'||!seg.turnAngle)return;
    const outer=-Math.sign(seg.turnAngle),p=model.poseAt(seg.startS+seg.length*.47);mesh.frame(p);
    hydrant(mesh,outer*5.67,0);cellar(mesh,outer*7.15,-.8,outer);material(mesh,null);
  }

  function rearBuilding(mesh,p,side,seed,shape={},model,ownerId) {
    side=side<0?-1:1;
    const area=p.district||'midtown',setback=number(shape.setback,17.5),width=Math.max(.25,number(shape.width,10)),depth=Math.max(.25,number(shape.depth,12));
    const defaultHeight=area==='chelsea'?22+hash(seed+67)*8:area==='soho'?23+hash(seed+67)*9:24+hash(seed+67)*10;
    const height=Math.max(4,number(shape.height,defaultHeight)),top=.16+height,x=side*(setback+width/2),left=x-width/2,right=x+width/2;
    const box={left,right,front:-depth/2,back:depth/2,bottom:-.25,top:top+1.08};
    if(model?.sceneryFootprintClear&&!model.sceneryFootprintClear(p,box,ownerId))return false;
    const palettes=area==='chelsea'?[[.53,.32,.24],[.62,.40,.29],[.59,.43,.34]]:area==='soho'?[[.73,.71,.61],[.66,.66,.60],[.68,.71,.65]]:[[.63,.55,.43],[.58,.38,.29],[.70,.66,.55]],col=palettes[Math.floor(hash(seed+31)*palettes.length)],frame=tint(col,1.16);
    mesh.frame(p);material(mesh,'stone');mesh.box(x,-.25,0,width,.41,depth,tint(col,.75));
    material(mesh,area==='soho'?'stone':'brick');mesh.box(x,.16,0,width-.032,height,depth-.032,col);
    material(mesh,'stone');mesh.box(x,top-.18,0,width,.24,depth,tint(col,.80));
    // Windows on all four exposed sides are flat and inexpensive. Each panel
    // is inset within the tested footprint, including the branch-facing ends.
    const sideColumns=Math.max(1,Math.min(3,Math.floor(depth/3.5))),endColumns=Math.max(1,Math.min(3,Math.floor(width/3.5)));
    const pane=(axis,facing,edge,y,c,w,h,color)=>{
      if(axis==='x')face(mesh,edge,y,c,w,h,color,facing);
      else mesh.quad([c-w/2,y,edge],[c+w/2,y,edge],[c+w/2,y+h,edge],[c-w/2,y+h,edge],color,[0,0,facing]);
    };
    if(shape.shopfront){
      const facing=-side,edge=x+facing*(width/2-.004),choices=area==='chelsea'?['GALLERY','COFFEE','BOOKS']:area==='soho'?['BOUTIQUE','GALLERY','COFFEE']:['PIZZA','DELI','NEWS'];
      const shop=choices[Math.floor(hash(seed+73)*choices.length)],signColor=shop==='PIZZA'?C.red:shop==='BOUTIQUE'?C.iron:C.green;
      material(mesh,'metal');pane('x',facing,edge,.27,0,depth-.30,2.12,C.iron);
      material(mesh,'glass');const bays=Math.max(2,Math.min(4,Math.floor(depth/2.7))),span=(depth-.66)/bays;
      for(let j=0;j<bays;j++)pane('x',facing,edge+facing*.003,.47,-(depth-.66)/2+span*(j+.5),span-.15,1.64,[.24,.43,.44]);
      material(mesh,'metal');pane('x',facing,edge+facing*.004,2.43,0,depth-.25,.66,signColor);
      sign(mesh,shop,edge+facing*.005,2.54,0,depth-.65,.42,facing);
      pane('x',facing,edge+facing*.006,1.26,0,depth-.48,.035,C.stone);
    }
    for(let y=3.3;y<top-2.15;y+=3.3){
      for(const facing of [-1,1]){
        const sideEdge=x+facing*(width/2-.007),endEdge=facing*(depth/2-.007);
        material(mesh,'glass');
        for(let j=0;j<sideColumns;j++){const z=-depth/2+depth*(j+.5)/sideColumns;pane('x',facing,sideEdge,y,z,Math.min(1.52,depth/sideColumns*.58),1.72,hash(seed+y+j*17+facing)>.84?[.74,.64,.41]:C.glass);}
        for(let j=0;j<endColumns;j++){const xx=left+width*(j+.5)/endColumns;pane('z',facing,endEdge,y,xx,Math.min(1.52,width/endColumns*.58),1.72,hash(seed+y+j*29-facing)>.86?[.74,.64,.41]:C.glass);}
        material(mesh,'stone');pane('x',facing,x+facing*(width/2-.002),y-.10,0,depth,.075,frame);pane('z',facing,facing*(depth/2-.002),y-.10,x,width,.075,frame);
      }
    }
    const unitW=Math.min(1.5,width*.27),unitD=Math.min(1.25,depth*.27);
    material(mesh,'metal');mesh.box(x,top+.06,-depth*.17,unitW,.62,unitD,C.steel);
    material(mesh,'stone');mesh.box(x+side*width*.24,top+.06,depth*.18,Math.min(.61,width*.18),.90,Math.min(.60,depth*.18),tint(col,.81));
    material(mesh,null);return true;
  }

  function rearBlocks(mesh,model,seg,options={}) {
    if(!seg||seg.kind!=='street'||typeof model?.poseAt!=='function')return 0;
    const original=seg.original||seg,stride=12,branches=(options.branches||[]).map(Number).filter(Number.isFinite).sort((a,b)=>a-b),setback=number(options.start,17.5),width=number(options.width,10);
    const initial=original.startS===0,ownsInitialBackdrop=initial&&seg.startS===0,origin=initial?model.poseAt(0):null;
    let built=0;
    // A broad side view beside the first park can see behind the starting line.
    // Only that initial block extends three cells back, owned by its first chunk.
    // Other street boundaries and forward cell seeds keep their original layout.
    for(let cell=initial?-3:0,start=original.startS+cell*stride;start<original.endS-.00001;cell++,start=original.startS+cell*stride){
      const end=Math.min(start+stride,original.endS);let pieces=[[start,end]];
      for(const branch of branches){const lo=branch-4.95,hi=branch+4.95,next=[];for(const [a,b]of pieces){if(hi<=a||lo>=b)next.push([a,b]);else{if(lo>a)next.push([a,Math.min(lo,b)]);if(hi<b)next.push([Math.max(hi,a),b]);}}pieces=next;}
      for(const [a,b]of pieces){if(b-a<=1)continue;
        const seed=original.startS+cell*83+Number(original.id||0)*97;
        for(const side of [-1,1]){
          const reservations=(options.frontLots||[]).filter(lot=>lot.side===side&&lot.to>a&&lot.from<b);
          const cuts=[a,b,...reservations.flatMap(lot=>[Math.max(a,lot.from),Math.min(b,lot.to)])].sort((x,y)=>x-y);
          for(let index=0;index<cuts.length-1;index++){
            const lo=cuts[index],hi=cuts[index+1];if(hi-lo<=1)continue;
            const centre=(lo+hi)/2;if(centre<seg.startS&&!(ownsInitialBackdrop&&centre<0)||centre>=seg.endS)continue;
            const at=centre<0?{...origin,x:origin.x+Math.sin(origin.heading||0)*centre,z:origin.z-Math.cos(origin.heading||0)*centre}:model.poseAt(centre);
            const reserve=reservations.find(lot=>centre>=lot.from&&centre<=lot.to);
            const rearSetback=Math.max(setback,reserve?reserve.rear+.12:setback);
            if(rearBuilding(mesh,at,side,seed+side*127,{setback:rearSetback,width,depth:hi-lo,height:options.height},model,original.id))built++;
          }
        }
      }
    }
    material(mesh,null);return built;
  }

  const api=Object.freeze({lot,kindForLot,streetFurniture,furniturePlan,cornerFrontage,cornerDetails,rearBuilding,rearBlocks});
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.NYCityDetails=api;
})(typeof globalThis!=='undefined'?globalThis:this);
