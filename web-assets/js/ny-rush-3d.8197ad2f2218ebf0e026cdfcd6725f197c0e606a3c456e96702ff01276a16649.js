/* New York Rush: hand-built, offline WebGL scenery and articulated characters. */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2, clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const IDENTITY=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
  const Landmarks=root.NYLandmarks||(typeof require==='function'?require('./ny-landmarks.js'):null);
  const Props=root.NYStreetProps||(typeof require==='function'?require('./ny-street-props.js'):null);
  const BuildingDetails=root.NYBuildingDetails||(typeof require==='function'?require('./ny-building-details.js'):null);
  const TimesSquare=root.NYTimesSquare||(typeof require==='function'?require('./ny-times-square.js'):null);
  const SignArt=root.NYSignArt||(typeof require==='function'?require('./ny-sign-art.js'):null);
  const CityLife=root.NYCityLife||(typeof require==='function'?require('./ny-city-life.js'):null);
  const Imported=root.NYImportedCity||null;
  // One stable city location per landmark. Their distant crowns use a longer
  // haze range, while all three static buffers still have a fixed upper bound.
  const LANDMARK_SITES=Object.freeze([
    Object.freeze({id:'empire',x:-20,y:0,z:-300,heading:0}),
    Object.freeze({id:'chrysler',x:20,y:0,z:-360,heading:0}),
    Object.freeze({id:'flatiron',x:-37,y:0,z:-450,heading:.20})
  ]);
  const C = {
    road: [0.235, 0.27, 0.30], curb: [0.67, 0.66, 0.59], walk: [0.72, 0.70, 0.64],
    white: [0.94, 0.91, 0.79], iron: [0.12, 0.19, 0.20], glass: [0.18, 0.35, 0.43],
    gold: [1, 0.69, 0.13], red: [0.83, 0.21, 0.13], green: [0.14, 0.35, 0.27],
    orange: [0.98, 0.48, 0.14], tile: [0.84, 0.85, 0.78], steel: [0.53, 0.63, 0.66]
  };
  const scale = (a, f) => [a[0] * f, a[1] * f, a[2] * f];
  const MATERIALS=Object.freeze({brick:0,stone:1,asphalt:2,concrete:3,metal:4,wood:5,tile:6,glass:7,canvas:8,leaf:9});
  // A phone can show two real pixels per CSS pixel without asking a large
  // laptop screen to allocate a four-times-larger colour/depth buffer.
  const RENDER_QUALITY=Object.freeze({pixelBudget:2800000,maxPhoneRatio:2.25,maxDesktopRatio:2,minAdaptiveScale:.62,slowFrameMs:29,fastFrameMs:19,sampleFrames:90});
  function renderResolution(width,height,dpr=1,scale=1,gpuLimit=4096){
    width=Math.max(1,Number(width)||1);height=Math.max(1,Number(height)||1);
    const requested=clamp(Number(dpr)||1,.5,width<800?RENDER_QUALITY.maxPhoneRatio:RENDER_QUALITY.maxDesktopRatio),budget=Math.sqrt(RENDER_QUALITY.pixelBudget/(width*height)),maximum=Math.min(requested,budget,gpuLimit/width,gpuLimit/height);
    const ratio=maximum*clamp(Number(scale)||1,RENDER_QUALITY.minAdaptiveScale,1);
    return {width:Math.max(1,Math.floor(width*ratio)),height:Math.max(1,Math.floor(height*ratio)),ratio,requestedRatio:requested,pixelBudget:RENDER_QUALITY.pixelBudget};
  }
  const DISTRICT = {
    midtown: {station:'42ST',street:'BROADWAY',cross:'7AV',shops:['DELI','PIZZA','HOTEL','NEWS'],tree:.32},
    chelsea: {station:'23ST',street:'W23',cross:'CHELSEA',shops:['COFFEE','GALLERY','BOOKS','DELI'],tree:.78},
    soho: {station:'CANAL',street:'SPRING',cross:'SOHO',shops:['BOUTIQUE','GALLERY','COFFEE','BOOKS'],tree:.18}
  };
  const district = id => DISTRICT[id] || DISTRICT.midtown;
  const hash = n => { let a = (Math.floor(n * 1009) ^ 0x59371) >>> 0; a ^= a << 13; a ^= a >>> 17; a ^= a << 5; return (a >>> 0) / 4294967296; };
  const norm = a => { const m = Math.hypot(a[0], a[1], a[2]) || 1; return a.map(v => v / m); };
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  function multiply(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }
  function perspective(fov, aspect, near, far) { const f = 1 / Math.tan(fov / 2), d = 1 / (near - far); return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * d, -1, 0, 0, 2 * far * near * d, 0]); }
  function lookAt(eye, target) { const z = norm(sub(eye, target)), x = norm(cross([0, 1, 0], z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -x[0] * eye[0] - x[1] * eye[1] - x[2] * eye[2], -y[0] * eye[0] - y[1] * eye[1] - y[2] * eye[2], -z[0] * eye[0] - z[1] * eye[1] - z[2] * eye[2], 1]); }

  // One interleaved triangle stream batches every architectural detail in a block.
  class Mesh {
    constructor(atlas) { this.data = []; this.importedInstances=[]; this.atlas = atlas; this.frame({ x: 0, y: 0, z: 0, heading: 0 }); }
    importedInstance(id,p){
      const shape=Imported?.SHAPES?.[id];if(!shape)return false;
      const c=Math.cos(p.heading||0),s=Math.sin(p.heading||0),x=p.x||0,y=p.y||0,z=p.z||0,bounds={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};
      for(const xx of [shape.bounds.min[0],shape.bounds.max[0]])for(const yy of [shape.bounds.min[1],shape.bounds.max[1]])for(const zz of [shape.bounds.min[2],shape.bounds.max[2]]){const point=[x+xx*c-zz*s,y+yy,z+xx*s+zz*c];for(let axis=0;axis<3;axis++){bounds.min[axis]=Math.min(bounds.min[axis],point[axis]);bounds.max[axis]=Math.max(bounds.max[axis],point[axis]);}}
      this.importedInstances.push({id,bounds,matrix:new Float32Array([c,0,s,0,0,1,0,0,-s,0,c,0,x,y,z,1])});return true;
    }
    frame(p) { this.origin = [p.x || 0, p.y || 0, p.z || 0]; this.c = Math.cos(p.heading || 0); this.s = Math.sin(p.heading || 0); this.currentMaterial=null; return this; }
    material(name) { this.currentMaterial=Object.prototype.hasOwnProperty.call(MATERIALS,name)?MATERIALS[name]:null;return this; }
    point(v) { return [this.origin[0] + v[0] * this.c - v[2] * this.s, this.origin[1] + v[1], this.origin[2] + v[0] * this.s + v[2] * this.c]; }
    direction(v) { return [v[0] * this.c - v[2] * this.s, v[1], v[0] * this.s + v[2] * this.c]; }
    vertex(p, n, col, uv) { const w = this.point(p), q = this.direction(n); this.data.push(w[0], w[1], w[2], q[0], q[1], q[2], col[0], col[1], col[2], col[3] === undefined ? 0 : col[3], uv ? uv[0] : this.currentMaterial===null?-1:-2-this.currentMaterial, uv ? uv[1] : -1); }
    tri(a, b, c, col, normal, uv) { const n = normal || norm(cross(sub(b, a), sub(c, a))); this.vertex(a, n, col, uv && uv[0]); this.vertex(b, n, col, uv && uv[1]); this.vertex(c, n, col, uv && uv[2]); }
    quad(a, b, c, d, col, n, uv) { this.tri(a, b, c, col, n, uv && [uv[0], uv[1], uv[2]]); this.tri(a, c, d, col, n, uv && [uv[0], uv[2], uv[3]]); }
    box(x, y, z, w, h, d, col) {
      const l = x - w / 2, r = x + w / 2, b = y, t = y + h, f = z - d / 2, k = z + d / 2;
      this.quad([l,b,k],[r,b,k],[r,t,k],[l,t,k],col,[0,0,1]);
      this.quad([r,b,f],[l,b,f],[l,t,f],[r,t,f],col,[0,0,-1]);
      this.quad([l,b,f],[l,b,k],[l,t,k],[l,t,f],col,[-1,0,0]);
      this.quad([r,b,k],[r,b,f],[r,t,f],[r,t,k],col,[1,0,0]);
      this.quad([l,t,k],[r,t,k],[r,t,f],[l,t,f],col,[0,1,0]);
      this.quad([l,b,f],[r,b,f],[r,b,k],[l,b,k],col,[0,-1,0]);
    }
    facade(x,y,z,w,h,col,facing){this.quad([x,y,z-w/2],[x,y,z+w/2],[x,y+h,z+w/2],[x,y+h,z-w/2],col,[facing,0,0]);}
    beveled(x, y, z, w, h, d, bevel, col) {
      const l=x-w/2,r=x+w/2,f=z-d/2,k=z+d/2,q=Math.min(bevel,w/3,d/3);
      const ring=[[l+q,f],[r-q,f],[r,f+q],[r,k-q],[r-q,k],[l+q,k],[l,k-q],[l,f+q]];
      for(let i=0;i<8;i++){const a=ring[i],b=ring[(i+1)%8];this.quad([a[0],y,a[1]],[a[0],y+h,a[1]],[b[0],y+h,b[1]],[b[0],y,b[1]],col);this.tri([x,y+h,z],[b[0],y+h,b[1]],[a[0],y+h,a[1]],col,[0,1,0]);}
    }
    cylinder(a, b, radius, col, sides=10, radiusTop) {
      const axis=norm(sub(b,a)), ref=Math.abs(axis[1])>.9?[1,0,0]:[0,1,0],u=norm(cross(axis,ref)),v=cross(axis,u),rt=radiusTop===undefined?radius:radiusTop;
      for(let i=0;i<sides;i++){const t=i/sides*TAU,t2=(i+1)/sides*TAU,n=[u[0]*Math.cos(t)+v[0]*Math.sin(t),u[1]*Math.cos(t)+v[1]*Math.sin(t),u[2]*Math.cos(t)+v[2]*Math.sin(t)],n2=[u[0]*Math.cos(t2)+v[0]*Math.sin(t2),u[1]*Math.cos(t2)+v[1]*Math.sin(t2),u[2]*Math.cos(t2)+v[2]*Math.sin(t2)],p=a.map((e,j)=>e+n[j]*radius),p2=a.map((e,j)=>e+n2[j]*radius),q=b.map((e,j)=>e+n[j]*rt),q2=b.map((e,j)=>e+n2[j]*rt);this.quad(p,p2,q2,q,col);this.tri(a,p2,p,col,scale(axis,-1));this.tri(b,q,q2,col,axis);}
    }
    sphere(x,y,z,r,col,sides=10,rings=6,stretch,smoothNormals=false) {
      const k=stretch||[1,1,1],p=(u,v)=>[x+r*k[0]*Math.sin(v)*Math.cos(u),y+r*k[1]*Math.cos(v),z+r*k[2]*Math.sin(v)*Math.sin(u)],normal=q=>norm([(q[0]-x)/(k[0]*k[0]),(q[1]-y)/(k[1]*k[1]),(q[2]-z)/(k[2]*k[2])]);
      for(let j=0;j<rings;j++)for(let i=0;i<sides;i++){const u=i/sides*TAU,u2=(i+1)/sides*TAU,v=j/rings*Math.PI,v2=(j+1)/rings*Math.PI,a=p(u,v),b=p(u2,v),c=p(u2,v2),d=p(u,v2);if(smoothNormals){for(const q of [a,b,c,a,c,d])this.vertex(q,normal(q),col);}else this.quad(a,b,c,d,col);}
    }
    disk(x,y,z,rx,rz,col) { for(let i=0;i<20;i++){const t=i/20*TAU,q=(i+1)/20*TAU;this.tri([x,y,z],[x+Math.cos(t)*rx,y,z+Math.sin(t)*rz],[x+Math.cos(q)*rx,y,z+Math.sin(q)*rz],col,[0,1,0]);} }
    sign(name,x,y,z,w,h,facing=0) {
      const tile=this.atlas[name];if(!tile)return;const requestedHeight=h;w=Math.min(w,h*tile[4]);h=w/tile[4];y+=(requestedHeight-h)/2;const u=[[tile[0],tile[1]],[tile[2],tile[1]],[tile[2],tile[3]],[tile[0],tile[3]]],c=[1,1,1,tile[5]==='wall-art'?0:tile[5]==='billboard'?(name==='GRAFFITI'?.03:.88):.45];
      if(facing===1)this.quad([x,y,z+w/2],[x,y,z-w/2],[x,y+h,z-w/2],[x,y+h,z+w/2],c,[1,0,0],u);
      else if(facing===-1)this.quad([x,y,z-w/2],[x,y,z+w/2],[x,y+h,z+w/2],[x,y+h,z-w/2],c,[-1,0,0],u);
      else { this.quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],c,[0,0,1],u);const v=u.map(q=>q.slice());this.quad([x+w/2,y,z-.004],[x-w/2,y,z-.004],[x-w/2,y+h,z-.004],[x+w/2,y+h,z-.004],c,[0,0,-1],v); }
    }
  }

  const SIGN_SPECS = [
    ['DELI','DELI & GROCERY','#164e38','#fff4c6'],['PIZZA','NEW YORK PIZZA','#9d3020','#fff3cf'],
    ['COFFEE','CORNER COFFEE','#263b42','#f4dfb7'],['HOTEL','HOTEL • NYC','#eee3bf','#263536'],
    ['BROADWAY','BROADWAY','#12663e','#f9f2d5'],['7AV','7 AVENUE','#12663e','#f9f2d5'],
    ['SUBWAY','SUBWAY','#1f302c','#f9f5df'],['42ST','42 ST — TIMES SQ','#142826','#f9f5df'],
    ['UPTOWN','UPTOWN  →','#152b25','#f9f5df'],['DOWNTOWN','←  DOWNTOWN','#152b25','#f9f5df'],
    ['EXIT','EXIT  ↑','#153d2f','#fff2d2'],['MTA','MTA • NEW YORK CITY','#e5e9e4','#263f58'],
    ['TAXI','NYC  TAXI','#ffcc39','#253036'],['NEWS','CITY NEWS','#21433e','#f5e9cd'],
    ['WORK','DUCK  ↓','#326879','#fff1cf'],['METRO','A   C   E   •   1   2   3','#172c28','#f5ead1'],
    ['ROUTE','NEXT BLOCK  →','#153b32','#f2e9d0'],['LIBRARY','PUBLIC LIBRARY','#dacdac','#394345'],
    ['23ST','23 ST','#142826','#f9f5df'],['CANAL','CANAL ST','#142826','#f9f5df'],
    ['W23','W 23 ST','#12663e','#f9f2d5'],['CHELSEA','CHELSEA','#12663e','#f9f2d5'],
    ['SPRING','SPRING ST','#12663e','#f9f2d5'],['SOHO','SOHO','#12663e','#f9f2d5'],
    ['GALLERY','ART GALLERY','#ece4cc','#293a38'],['BOUTIQUE','SOHO BOUTIQUE','#342d38','#fff1d4'],
    ['PHONE','PUBLIC TELEPHONE','#315578','#f4eee0'],
    ['BAKERY','NEIGHBORHOOD BAKERY','#704936','#ffe6b8'],['OPEN','OPEN','#293f38','#ffc978'],
    ['DINER','NEW YORK DINER','#34606b','#fff1d8'],['MENU','COFFEE · PASTRIES','#233b39','#ffecc0'],
    ['BOOKS','BOOKS & PAPER','#244b40','#fff3cf'],
    ['FDNY','FDNY • ENGINE 7','#922b25','#fff0d1'],['MARKET','CORNER BODEGA','#245941','#fff2c8'],
    ['MAIL','US POST OFFICE','#254661','#f4f0df'],['PARK','PUBLIC COURTYARD','#27533a','#e5f0ce'],
    ['BIKE','CITI BIKE','#246c8f','#e9f5f4'],['HOTDOG','HOT DOGS • PRETZELS','#f2bf52','#47332b'],
    ['TIMES','TIMES SQUARE','#182f45','#f4e4bf'],['USFLAG','','#faf9ef','#16355e'],
    ['RECORDS','VINYL & RECORDS','#322936','#f6df9d'],['LAUNDRY','WASH & FOLD','#345c6b','#f5eee0'],
    ['BARBER','NEIGHBORHOOD BARBER','#7b3b39','#fff1d4'],
    ['MURALTRAIN','','#ad6952','#ad6952'],['MURALBLOCK','','#dbba86','#dbba86'],['MURALBIRD','','#234c59','#234c59'],
    ['NUMBERS','','#23343b','#f3e1b4'],['TAGS','','#a0aaa0','#a0aaa0']
  ];
  // Tileable surface paintings share the existing sign atlas: no image downloads,
  // extra textures or per-frame painting. Mipmaps keep distant masonry stable.
  function paintMaterial(ctx,index){
    const size=256,paint=document.createElement('canvas');paint.width=paint.height=size;
    const c=paint.getContext('2d'),pixels=c.createImageData(size,size);
    let seed=1031+index*491;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      let tone=.94+(random()-.5)*(index===2?.30:.10);
      const brickRow=Math.floor(y/16),brickX=(x+(brickRow%2)*18)%36,brickMortar=index===0&&(y%16<2||brickX<2);
      if(index===0){if(brickMortar)tone=.67+.035*random();else tone*=.89+.14*hash(brickRow*41+Math.floor((x+(brickRow%2)*18)/36));}
      if(index===1){if(y%64<2||x%128<2)tone=.70;else tone*=.98+.045*Math.sin(x*.10)*Math.sin(y*.17)-.035*Math.max(0,Math.sin(x*.021+y*.039));}
      if(index===3){if(x%128<2||y%128<2)tone=.63;else tone*=.98+.025*Math.sin(x*.16+y*.06);}
      if(index===4){tone=.83+.09*Math.sin(y*.055)+.02*Math.sin(x*2.2);if(x%128<2)tone=.64;}
      if(index===5){tone*=.89+.11*Math.sin(y*.10+Math.sin(x*.023)*1.3);if(y%64<2)tone=.60;}
      if(index===6){const row=Math.floor(y/32),xx=(x+(row%2)*32)%64;if(xx<2||y%32<2)tone=.64;else tone*=.965+.025*hash(row*41+Math.floor((x+(row%2)*32)/64));}
      if(index===7)tone=.83+.13*(y/size)+.055*Math.sin((x+y)*.025);
      if(index===8)tone=.95+.009*Math.sin(x*Math.PI/2)+.008*Math.sin(y*Math.PI/2)+(random()-.5)*.012;
      if(index===9)tone=.90+.045*Math.sin(x*.067+y*.043)+.035*Math.sin(x*.029-y*.097)+(random()-.5)*.04;
      const i=(y*size+x)*4,value=Math.round(clamp(tone,0,1)*255),warm=index===0&&!brickMortar?.97+.03*hash(brickRow*31+Math.floor(x/36)):1;
      pixels.data[i]=value;pixels.data[i+1]=Math.round(value*(brickMortar?1.04:warm));pixels.data[i+2]=Math.round(value*(brickMortar?1.10:index===0?warm*.96:index===1?.98:1));pixels.data[i+3]=255;
    }
    c.putImageData(pixels,0,0);
    if(index===2||index===3){
      // Broad low-contrast weathering and fine mineral grains survive mipmaps;
      // the surface has no regularly spaced crack lines across the horizon.
      for(let i=0;i<4;i++){const xx=24+random()*205,yy=24+random()*205,r=12+random()*25,g=c.createRadialGradient(xx,yy,0,xx,yy,r);g.addColorStop(0,index===2?'rgba(38,40,41,.14)':'rgba(70,68,62,.065)');g.addColorStop(1,'rgba(70,70,65,0)');c.fillStyle=g;c.fillRect(xx-r,yy-r,r*2,r*2);}
      for(let i=0;i<430;i++){const xx=4+random()*248,yy=4+random()*248;c.fillStyle=i%3?'rgba(255,250,230,.065)':'rgba(28,33,31,.10)';c.fillRect(xx,yy,1+random()*1.4,1+random()*1.2);}
    }
    if(index===4){c.strokeStyle='rgba(250,252,248,.065)';c.lineWidth=.65;for(let i=0;i<40;i++){const yy=4+random()*248;c.beginPath();c.moveTo(5,yy);c.lineTo(251,yy+(random()-.5)*1.5);c.stroke();}}
    if(index===5){for(let i=0;i<3;i++){const xx=38+i*77,yy=37+random()*167;c.strokeStyle='rgba(45,37,25,.13)';c.lineWidth=1;for(let j=1;j<4;j++){c.beginPath();c.ellipse(xx,yy,j*5,j*12,.08,0,TAU);c.stroke();}}}
    const x=(index%8)*256,y=1536+Math.floor(index/8)*256;ctx.drawImage(paint,x,y);
    // Wrapped four-pixel gutters prevent another material bleeding into a tile.
    ctx.drawImage(paint,248,4,4,248,x, y+4,4,248);ctx.drawImage(paint,4,4,4,248,x+252,y+4,4,248);
    ctx.drawImage(paint,4,248,248,4,x+4,y,248,4);ctx.drawImage(paint,4,4,248,4,x+4,y+252,248,4);
  }
  function makeAtlas(gl) {
    const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=2048;
    const ctx=canvas.getContext('2d'),atlas={};ctx.fillStyle='#263b37';ctx.fillRect(0,0,canvas.width,canvas.height);
    SIGN_SPECS.forEach((s,i)=>{const x=(i%4)*512,y=Math.floor(i/4)*128;let font=48;ctx.font='700 '+font+'px Arial, sans-serif';while(ctx.measureText(s[1]).width>454&&font>30){font--;ctx.font='700 '+font+'px Arial, sans-serif';}const w=Math.max(180,Math.ceil(ctx.measureText(s[1]).width+46)),h=96;ctx.fillStyle=s[2];ctx.fillRect(x,y,w,h);ctx.strokeStyle=s[3];ctx.lineWidth=3;ctx.strokeRect(x+7,y+7,w-14,h-14);ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=s[3];ctx.fillText(s[1],x+w/2,y+h/2+1);atlas[s[0]]=[(x+2)/canvas.width,1-(y+h-2)/canvas.height,(x+w-2)/canvas.width,1-(y+2)/canvas.height,(w-4)/(h-4)];});
    if(SignArt){const i=SIGN_SPECS.findIndex(spec=>spec[0]==='USFLAG'),x=(i%4)*512,y=Math.floor(i/4)*128,w=228,h=120;SignArt.flag(ctx,x+2,y+2,w,h);atlas.USFLAG=[(x+2)/canvas.width,1-(y+h+2)/canvas.height,(x+w+2)/canvas.width,1-(y+2)/canvas.height,1.9];}
    if(SignArt?.paintMural)for(const key of SignArt.MURAL_KEYS){const i=SIGN_SPECS.findIndex(s=>s[0]===key),x=(i%4)*512+6,y=Math.floor(i/4)*128+4,w=360,h=120;if(i<0)continue;SignArt.paintMural(ctx,key,x,y,w,h);atlas[key]=[x/canvas.width,1-(y+h)/canvas.height,(x+w)/canvas.width,1-y/canvas.height,3,'wall-art'];}
    {const i=SIGN_SPECS.findIndex(s=>s[0]==='NUMBERS'),x=(i%4)*512,y=Math.floor(i/4)*128;ctx.fillStyle='#26343a';ctx.fillRect(x,y,512,120);ctx.font='700 78px Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#f5e5b6';for(let n=0;n<10;n++){const xx=x+n*50;ctx.fillText(String(n),xx+25,y+60);atlas['N'+n]=[(xx+3)/2048,1-(y+110)/2048,(xx+47)/2048,1-(y+10)/2048,.44,'address'];}}
    if(SignArt?.paintGraffiti){const i=SIGN_SPECS.findIndex(s=>s[0]==='TAGS'),x=(i%4)*512,y=Math.floor(i/4)*128;for(const [q,key]of ['TAGWILD','TAGTHROW'].entries()){const xx=x+q*256+3;SignArt.paintGraffiti(ctx,key,xx,y+4,250,120);atlas[key]=[xx/2048,1-(y+124)/2048,(xx+250)/2048,1-(y+4)/2048,250/120,'wall-art'];}}
    for(const index of Object.values(MATERIALS))paintMaterial(ctx,index);
    const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);const aniso=gl.getExtension('EXT_texture_filter_anisotropic')||gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));return {atlas,texture,canvas};
  }
  const VERTEX=`attribute vec3 aPosition; attribute vec3 aNormal; attribute vec4 aColor; attribute vec2 aUv;
    uniform mat4 uMatrix; uniform mat4 uInstance; uniform vec3 uEye; varying vec3 vNormal; varying vec4 vColor; varying vec2 vUv; varying vec3 vViewOffset; varying vec3 vWorldPosition;
    void main(){vec4 world=uInstance*vec4(aPosition,1.0);gl_Position=uMatrix*world;vNormal=(uInstance*vec4(aNormal,0.0)).xyz;vColor=aColor;vUv=aUv;vViewOffset=world.xyz-uEye;vWorldPosition=world.xyz;}`;
  const FRAGMENT=`#ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    varying vec3 vNormal; varying vec4 vColor; varying vec2 vUv; varying vec3 vViewOffset; varying vec3 vWorldPosition;
    uniform sampler2D uAtlas; uniform sampler2D uImportedAtlas; uniform sampler2D uBillboards; uniform vec3 uFog; uniform vec3 uLight; uniform float uIndoor; uniform float uFogEnd;
    void main(){vec3 base=vColor.rgb;vec3 normal=normalize(vNormal);float material=-1.0;
    if(vColor.a>1.5){float index=floor(vColor.a+.5)-2.0;vec2 cell=vec2(mod(index,8.0)*256.0+4.0,(3.0-floor(index/8.0))*256.0+4.0);
      vec2 tileScale=vec2(248.0/2048.0,248.0/1024.0),uv=cell/vec2(2048.0,1024.0)+vec2(fract(vUv.x),1.0-fract(vUv.y))*tileScale;
      #ifdef NY_MATERIAL_GRADIENTS
      vec4 importedColor=texture2DGradEXT(uImportedAtlas,uv,dFdx(vUv)*tileScale*vec2(1.0,-1.0),dFdy(vUv)*tileScale*vec2(1.0,-1.0));
      #else
      vec4 importedColor=texture2D(uImportedAtlas,uv);
      #endif
      if(importedColor.a<.5)discard;base*=importedColor.rgb;
    }
    else if(vUv.x>=2.0)base*=texture2D(uBillboards,vec2(vUv.x-2.0,vUv.y)).rgb;
    else if(vUv.x>=0.0){vec4 painted=texture2D(uAtlas,vUv);if(painted.a<.5)discard;base*=painted.rgb;}
    else if(vUv.x< -1.5){float index=floor(-vUv.x+.5)-2.0;material=index;if(index<8.5){vec2 surface=abs(normal.y)>.65?vWorldPosition.xz:abs(normal.x)>.65?vWorldPosition.zy:vWorldPosition.xy;
      float tileSize=index<.5?1.2:index<1.5?2.4:index<3.5?3.2:2.0;vec2 repeat=fract(surface/tileSize);
      vec2 uv=vec2((mod(index,8.0)*256.0+4.0+repeat.x*248.0)/2048.0,1.0-(1536.0+floor(index/8.0)*256.0+4.0+(1.0-repeat.y)*248.0)/2048.0);
      #ifdef NY_MATERIAL_GRADIENTS
      vec3 surfaceColor=texture2DGradEXT(uAtlas,uv,dFdx(surface/tileSize)*(248.0/2048.0),dFdy(surface/tileSize)*(248.0/2048.0)).rgb;
      #else
      vec3 surfaceColor=texture2D(uAtlas,uv).rgb;
      #endif
      base*=mix(surfaceColor,vec3(.94),smoothstep(110.0,190.0,length(vViewOffset)));}}
    vec3 lightDirection=normalize(uLight),viewDirection=normalize(-vViewOffset);float sun=max(dot(normal,lightDirection),0.0);
    // Blue sky fill and warmer sunlight separate stone mouldings from their
    // recessed windows without adding a costly full-scene shadow pass.
    float sky=.5+.5*normal.y;vec3 daylight=vec3(.34,.40,.47)+vec3(.69,.58,.40)*sun+vec3(.08,.095,.105)*sky;
    vec3 lighting=mix(daylight,vec3(.79+.21*sun),uIndoor),shaded=base*lighting;
    if(material>6.5&&material<7.5){
      float fresnel=.12+.38*pow(1.0-abs(dot(normal,viewDirection)),4.0);vec3 reflected=reflect(-viewDirection,normal);
      vec3 skyline=mix(vec3(.43,.49,.48),vec3(.67,.81,.91),smoothstep(-.25,.7,reflected.y));
      float glint=pow(max(dot(reflected,lightDirection),0.0),36.0)*.28;
      shaded=mix(shaded,skyline,fresnel*(1.0-uIndoor*.85))+vec3(1.0,.90,.72)*glint*(1.0-uIndoor);
    }else if(material>3.5&&material<4.5){float glint=pow(max(dot(normal,normalize(lightDirection+viewDirection)),0.0),24.0);shaded+=vec3(.10,.11,.12)*glint*(1.0-uIndoor*.5);}
    else if(material>5.5&&material<6.5){float glaze=pow(max(dot(normal,normalize(lightDirection+viewDirection)),0.0),42.0);shaded+=vec3(.035,.041,.038)*glaze;}
    // Painted lettering and warm lit windows retain their intended colours.
    shaded=mix(shaded,base,vColor.a>1.5?0.0:clamp(vColor.a,0.0,1.0));
    float fog=smoothstep(uFogEnd*.43,uFogEnd,length(vViewOffset));gl_FragColor=vec4(mix(shaded,uFog,fog),1.0);}`;
  function shader(gl,type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const e=gl.getShaderInfoLog(s);gl.deleteShader(s);throw new Error('New York 3D shader: '+e);}return s;}

  function lamp(mesh,x,z,style=0){
    mesh.cylinder([x,.17,z],[x,5.2,z],.07,C.iron,7);mesh.box(x,.17,z,.4,.3,.4,C.iron);mesh.cylinder([x,5.1,z],[x+(x>0?-1:1)*.8,5.4,z],.055,C.iron,6);const ex=x+(x>0?-1:1)*.8;mesh.beveled(ex,5.25,z,.52,.12,.32,.06,C.iron);mesh.box(ex,5.24,z,.43,.03,.23,[1,.88,.52,.4]);
    if(style){mesh.box(x,3.0,z,.33,.85,.27,C.iron);for(let i=0;i<3;i++)mesh.sphere(x,3.65-i*.24,z+.15,.083,i===2?[.19,.78,.40,.45]:scale(i===0?C.red:[1,.66,.13],.22),8,4);
      mesh.box(x,2.30,z,.39,.53,.24,C.iron);const face=z+.126,walk=[.86,.96,.83,.35];mesh.sphere(x,2.69,face,.047,walk,6,3);mesh.box(x,2.51,face,.045,.13,.023,walk);mesh.cylinder([x,2.57,face],[x-.10,2.51,face],.018,walk,5);mesh.cylinder([x,2.57,face],[x+.10,2.64,face],.018,walk,5);mesh.cylinder([x,2.52,face],[x-.085,2.37,face],.019,walk,5);mesh.cylinder([x,2.52,face],[x+.08,2.37,face],.019,walk,5);}
  }
  function tree(mesh,x,z){
    const seed=mesh.origin[0]*.31+mesh.origin[2]*.47+x*17+z*29,tone=hash(seed),bark=[.29,.23,.17],leaf=[.24+tone*.05,.38+tone*.05,.19+tone*.025];
    mesh.material('concrete');mesh.box(x,.17,z,1.7,.045,1.7,[.49,.48,.40]);mesh.material('metal');
    for(const offset of [-.65,-.32,0,.32,.65]){mesh.box(x+offset,.219,z,.035,.012,1.45,C.iron);mesh.box(x,.22,z+offset,1.45,.012,.035,C.iron);}
    mesh.material('wood');mesh.cylinder([x,.23,z],[x+.035,2.9,z-.035],.115,bark,9,.062);
    for(const [dx,dy,dz]of [[-.47,2.72,-.24],[.54,2.9,.23],[.08,3.3,-.48],[-.25,3.55,.25]])mesh.cylinder([x,1.95,z],[x+dx,dy,z+dz],.053,bark,7,.019);
    // Smooth, gently varied crowns use unpatterned leaf colour. Projected
    // masonry-style atlas UVs produced checker patches and seams on spheres.
    mesh.material('leaf');
    const crowns=[[-.47,3.02,-.27,.66,[.97,1.14,.93]],[.54,3.12,.20,.67,[1.10,1.13,.96]],[.06,3.30,-.40,.68,[.92,1.10,.99]],[-.30,3.65,.26,.69,[1.05,1.06,.90]],[.31,3.74,-.04,.65,[1.10,1.08,.95]]];
    crowns.forEach(([dx,y,dz,r,stretch],i)=>mesh.sphere(x+dx,y+(hash(seed+i*23)-.5)*.10,z+dz,r,scale(leaf,.93+i*.032),12,5,stretch,true));mesh.material(null);
  }
  function waterTank(mesh,x,y,z){
    if(Props?.SHAPES?.waterTank){
      const origin=mesh.origin,c=mesh.c,s=mesh.s,heading=Math.atan2(s,c);
      Props.draw(mesh,'waterTank',{x:origin[0]+x*c-z*s,y:origin[1]+y,z:origin[2]+x*s+z*c,heading});
      mesh.frame({x:origin[0],y:origin[1],z:origin[2],heading});return;
    }
    const wood=[.44,.32,.21];for(const dx of [-.7,.7])for(const dz of [-.7,.7])mesh.cylinder([x+dx,y,z+dz],[x+dx,y+1.2,z+dz],.065,C.iron,6);
    mesh.cylinder([x,y+1.0,z],[x,y+3.1,z],1.12,wood,14);for(const yy of [1.15,2,2.95])mesh.cylinder([x,y+yy,z],[x,y+yy+.10,z],1.15,C.iron,14);
    mesh.cylinder([x,y+3.1,z],[x,y+3.65,z],1.25,C.iron,14,.10);
  }
  function building(mesh,p,side,seed,low=false,shape={}){
    const area=p.district||'midtown',style=district(area),soho=area==='soho',chelsea=area==='chelsea';
    mesh.frame(p);const rnd=hash(seed),w=shape.width??(6.2+rnd*2.2),d=shape.depth??(8.2+hash(seed+4)*2.2),floors=shape.floors??(low?3:chelsea?3+Math.floor(hash(seed+1)*3):soho?4+Math.floor(hash(seed+1)*2):5+Math.floor(hash(seed+1)*5)),h=floors*2.6+2.9,x=side*((shape.setback??8)+w/2),z=0,profile=BuildingDetails?.profile?.({district:area,seed,depth:d,height:h,floors}),art=profile?profile.kind==='artdeco':!chelsea&&!soho&&hash(seed+5)>.65;
    const imported=Imported?.SHAPES?.cornerBlock;
    if(!low&&imported&&shape.imported&&d>=imported.width+.1&&w>=imported.depth){
      const localX=side*((shape.setback??8)+imported.depth/2),c=Math.cos(p.heading||0),s=Math.sin(p.heading||0);
      mesh.importedInstance('cornerBlock',{x:p.x+localX*c,y:(p.y||0)+.16,z:p.z+localX*s,heading:(p.heading||0)+side*Math.PI/2});
      mesh.frame(p);
      // Narrow adjoining party walls join the asset to the established lot.
      // Its two houses, fire escapes and proportions remain the original model.
      const gap=(d-imported.width)/2;mesh.material('brick');
      for(const direction of [-1,1]){const zz=direction*(imported.width/2+gap/2);mesh.box(localX,.16,zz,imported.depth,imported.height*.88,gap,[.47,.35,.27]);mesh.material('stone');mesh.box(localX,imported.height*.88+.16,zz,imported.depth+.1,.15,gap,[.63,.60,.51]);mesh.material('brick');}
      mesh.material(null);return;
    }
    if(!low&&TimesSquare?.drawLot(mesh,{pose:p,side,seed,shape:{...shape,width:w,depth:d,floors}})){mesh.frame(p);return;}
    const palettes=soho?[[.83,.81,.70],[.69,.75,.69],[.67,.69,.65],[.77,.69,.57]]:chelsea?[[.57,.29,.21],[.48,.25,.20],[.63,.40,.27],[.70,.50,.36]]:[[.62,.36,.25],[.55,.28,.20],[.73,.51,.35],[.49,.42,.34],[.78,.73,.58]],col=profile?.wallColor||palettes[Math.floor(rnd*palettes.length)],facex=x-side*(w/2+.018),facing=-side;
    mesh.material(profile?.material||(soho||art?'stone':'brick'));mesh.box(x,.16,z,w,h,d,col);mesh.material('stone');mesh.box(x,.18,z,w+.25,.32,d+.25,[.40,.39,.33]);mesh.box(x,h-.20,z,w+.55,.45,d+.4,scale(col,.81));mesh.box(x,h+.25,z,w,.22,d,scale(col,1.1));mesh.material(null);
    if(art){mesh.box(x,h+.42,z,w*.73,3.5,d*.8,scale(col,.97));mesh.box(x,h+3.92,z,w*.50,2.9,d*.55,scale(col,1.05));mesh.box(x,h+6.82,z,w*.24,2.0,d*.35,scale(col,.91));}
    if(!BuildingDetails?.draw){
    // A renderer without the detailed facade module retains its original
    // shop/windows. With it, those covered faces would only waste GPU memory.
    // Stone frames, recessed glass and projecting ledges make the facades readable.
    for(let fl=0;fl<floors;fl++){
      const yy=3.3+fl*2.6;mesh.box(facex,.16+yy-.35,0,.13,.12,d,scale(col,1.13));
      for(let j=0;j<4;j++){const zz=-d/2+1.1+j*(d-2.2)/3,lit=hash(seed+fl*19+j*4)>.77,frame=soho?[.84,.84,.73]:[.76,.71,.57],wh=soho?1.93:1.65,ww=soho?1.68:1.15;
        mesh.material('stone');mesh.facade(facex-side*.08,yy,zz,ww,wh,frame,facing);
        mesh.material('glass');mesh.facade(facex-side*.105,yy+.09,zz,ww-.20,wh-.23,lit?[.88,.74,.43,.12]:C.glass,facing);
        mesh.material(null);mesh.facade(facex-side*.13,yy+.72,zz,ww-.16,.055,frame,facing);mesh.facade(facex-side*.135,yy+.1,zz,.065,wh-.24,frame,facing);mesh.box(facex-side*.13,yy-.1,zz,.33,.12,ww+.13,frame);}
    }
    // Brick courses and warm ground-floor shopfronts.
    // Mortar and brick grain live in the material atlas instead of thousands
    // of tiny hidden wall faces, so more detail does not increase draw cost.
    // Sparse brick patches and limestone pilasters keep neighboring blocks distinct.
    if(hash(seed+29)>.67){for(const zz of [-d/2+.32,d/2-.32])mesh.box(facex-side*.075,2.98,zz,.17,h-3.1,.24,[.72,.66,.53]);}
    for(let j=0;j<3;j++){const zz=-d/2+1.35+j*(d-2.7)/2;mesh.facade(facex-side*.04,.38,zz,2.15,2.0,[.18,.25,.25],facing);mesh.material('glass');mesh.facade(facex-side*.085,.5,zz,1.86,1.72,[.29,.48,.51],facing);mesh.material(null);mesh.facade(facex-side*.11,.43,zz,.08,1.88,[.68,.61,.46],facing);}
    const shop=style.shops[Math.floor(hash(seed+32)*style.shops.length)];mesh.box(facex-side*.1,2.39,0,.26,.85,d-.3,C.iron);mesh.sign(shop,facex-side*.242,2.44,0,d-.7,.73,facing);
    for(let j=0;j<11;j++)mesh.box(facex-side*.52,2.15,-d/2+.2+j*(d-.4)/11,1.05,.1,(d-.4)/11,soho?[.84,.81,.69]:j%2===0?[.22,.40,.31]:[.91,.84,.65]);
    if(soho){for(let j=0;j<5;j++){const zz=-d/2+.3+j*(d-.6)/4;mesh.box(facex-side*.15,3.0,zz,.28,h-3.0,.23,[.83,.83,.72]);mesh.box(facex-side*.18,h-.55,zz,.42,.29,.58,[.87,.87,.77]);}mesh.box(facex-side*.18,h-.12,0,.45,.18,d+.1,[.87,.87,.77]);}
    }
    if(profile?.fireEscapes!==false&&hash(seed+8)>.34){
      // A NYC fire escape has real balconies, railings, ladders and diagonal stairs.
      const zz=d*.27,xx=facex-side*.5;for(let f=0;f<Math.min(floors,5);f++){const yy=3.0+f*2.6;mesh.box(xx,yy,zz,1.03,.12,2.4,C.iron);mesh.cylinder([xx-side*.52,yy,zz-1.2],[xx-side*.52,yy+.76,zz-1.2],.035,C.iron,5);mesh.cylinder([xx-side*.52,yy,zz+1.2],[xx-side*.52,yy+.76,zz+1.2],.035,C.iron,5);mesh.cylinder([xx-side*.52,yy+.76,zz-1.2],[xx-side*.52,yy+.76,zz+1.2],.035,C.iron,5);for(let j=0;j<5;j++)mesh.cylinder([xx-side*.52,yy,zz-1.1+j*.55],[xx-side*.52,yy+.75,zz-1.1+j*.55],.022,C.iron,5);if(f>0){mesh.cylinder([xx,yy,zz-1],[xx,yy-2.6,zz+1],.055,C.iron,5);for(let j=0;j<9;j++)mesh.box(xx,yy-j*.29,zz-1+j*.22,.76,.065,.18,C.iron);}}
    }
    if((!profile||['castiron','loft','tenement','brownstone'].includes(profile.kind))&&hash(seed+3)>(soho?.18:chelsea?.72:.45))waterTank(mesh,x,h+.45,-d*.23);
    mesh.box(x-side*.6,h+.43,d*.24,1.65,.95,1.5,[.33,.39,.38]);
    // The tread, landing, door and handrails all rise towards the house.
    if(hash(seed+24)>(chelsea?.18:.58)){
      const doorZ=-d*.37;mesh.material('stone');
      for(let j=0;j<4;j++){const height=(4-j)*.16;mesh.box(facex-side*(.25+j*.26),.18,doorZ,.29,height,1.2,[.60,.55,.45]);mesh.box(facex-side*(.25+j*.26),.18+height,doorZ,.30,.024,1.24,[.76,.71,.61]);}
      mesh.box(facex-side*.09,.18,doorZ,.18,.64,1.24,[.60,.55,.45]);mesh.material('wood');mesh.facade(facex-side*.155,.83,doorZ,1.03,1.47,[.25,.32,.28],facing);mesh.material(null);
      for(const zz of [doorZ-.65,doorZ+.65]){mesh.cylinder([facex-side*1.1,.34,zz],[facex-side*1.1,1.22,zz],.036,C.iron,6);mesh.cylinder([facex-side*.16,.82,zz],[facex-side*.16,1.70,zz],.036,C.iron,6);mesh.cylinder([facex-side*1.1,1.22,zz],[facex-side*.16,1.70,zz],.045,C.iron,6);}
    }
    mesh.frame(p);BuildingDetails?.draw(mesh,{pose:p,side,seed,width:w,height:h,depth:d,facex,floors,district:area,bodyColor:col});mesh.frame(p);

  }
  const SURFACE_CLEARANCE=Object.freeze({kinds:['street','corner','descent','ascent'],halfWidth:4.55});
  function sceneryClear(model,p,box,ownerId){return !model.sceneryFootprintClear||model.sceneryFootprintClear(p,box,ownerId,SURFACE_CLEARANCE);}
  function clearLamp(mesh,model,p,x,z,ownerId,style=0){
    // Test the entire fixture, including its overhanging head, as one object.
    const head=x+(x>0?-1:1)*.8;
    if(!sceneryClear(model,p,{left:Math.min(x-.2,head-.26),right:Math.max(x+.2,head+.26),front:z-.2,back:z+.2,bottom:.17,top:5.5},ownerId))return;
    mesh.frame(p);lamp(mesh,x,z,style);
  }
  function clearTree(mesh,model,p,x,z,ownerId){
    if(!sceneryClear(model,p,{left:x-1.16,right:x+1.33,front:z-1.1,back:z+1.1,bottom:.17,top:4.5},ownerId))return;
    mesh.frame(p);tree(mesh,x,z);
  }
  function clearStreetPost(mesh,model,p,area,x,z,ownerId){
    if(!sceneryClear(model,p,{left:x-1.2,right:x+1.2,front:z-.12,back:z+.12,bottom:.17,top:4.95},ownerId))return;
    mesh.frame(p);streetPost(mesh,area,x,z);
  }
  function clearFurniture(mesh,model,p,ownerId,draw){
    // Legacy furniture variants contain independent objects on both sidewalks.
    // Inspect their actual triangles per side so a crossing on one pavement
    // cannot remove the unobstructed furniture on the opposite pavement.
    const detail=new Mesh(mesh.atlas);draw(detail);
    const c=Math.cos(p.heading||0),s=Math.sin(p.heading||0),groups=[[],[]];
    for(let i=0;i<detail.data.length;i+=36){const x=(detail.data[i]-p.x)*c+(detail.data[i+2]-p.z)*s;const group=groups[x<0?0:1];for(let j=0;j<36;j++)group.push(detail.data[i+j]);}
    for(const data of groups){if(!data.length)continue;const box={left:Infinity,right:-Infinity,front:Infinity,back:-Infinity,bottom:Infinity,top:-Infinity};
      for(let i=0;i<data.length;i+=12){const dx=data[i]-p.x,dz=data[i+2]-p.z,x=dx*c+dz*s,z=-dx*s+dz*c,y=data[i+1]-(p.y||0);box.left=Math.min(box.left,x);box.right=Math.max(box.right,x);box.front=Math.min(box.front,z);box.back=Math.max(box.back,z);box.bottom=Math.min(box.bottom,y);box.top=Math.max(box.top,y);}
      if(sceneryClear(model,p,box,ownerId))for(const value of data)mesh.data.push(value);
    }
    mesh.frame(p);mesh.material(null);
  }

  function cornerShop(mesh,model,seg){
    // The inner pavement is only 3.3 m from the turn centre. A compact corner
    // storefront fits there; a regular full-depth building crosses the road.
    const first=model.poseAt(seg.startS),sign=Math.sign(seg.turnAngle),radius=seg.length/Math.abs(seg.turnAngle),outer=-sign;
    const center={x:first.x+Math.cos(first.heading)*radius*sign,y:first.y,z:first.z+Math.sin(first.heading)*radius*sign,heading:first.heading+seg.turnAngle/2};mesh.frame(center);
    if(model.sceneryFootprintClear&&!model.sceneryFootprintClear(center,{left:-2.04,right:2.04,front:-2.04,back:2.04,bottom:.16,top:11},seg.id))return;
    const col=seg.district==='soho'?[.77,.76,.65]:seg.district==='chelsea'?[.59,.32,.23]:[.66,.44,.31],frame=[.84,.78,.63],glass=[.22,.39,.40];
    mesh.material(seg.district==='soho'?'stone':'brick');mesh.box(0,.16,0,3.8,9.4,3.8,col);mesh.material('stone');mesh.box(0,.16,0,4.02,.26,4.02,frame);mesh.box(0,9.34,0,4.1,.35,4.1,scale(col,.82));mesh.box(0,9.69,0,3.85,.18,3.85,frame);mesh.material(null);
    for(const side of [-1,1])for(const z of [-.95,.95])for(const yy of [3.5,6.1]){mesh.box(side*1.92,yy,z,.08,1.78,1.10,frame);mesh.box(side*1.975,yy+.10,z,.03,1.52,.84,glass);mesh.box(side*2.00,yy+.1,z,.018,1.52,.05,frame);mesh.box(side*2.0,yy+.76,z,.018,.05,.88,frame);}
    for(const z of [-1.925,1.925])for(const x of [-.95,.95])for(const yy of [3.5,6.1]){mesh.box(x,yy,z,1.1,1.78,.08,frame);mesh.box(x,yy+.1,z+Math.sign(z)*.06,.84,1.52,.03,glass);}
    mesh.box(outer*1.94,.4,0,.07,1.9,2.9,glass);mesh.box(outer*1.995,.4,0,.03,1.9,.07,frame);mesh.box(outer*1.98,2.4,0,.09,.67,3.55,C.green);mesh.sign(district(seg.district).shops[0],outer*2.036,2.44,0,3.36,.48,outer);
    for(let i=0;i<7;i++)mesh.box(outer*2.2,2.22,-1.6+i*.46,.50,.10,.46,i%2?C.walk:C.green);
    mesh.box(-.6,9.87,.5,1.0,.85,.8,[.34,.37,.33]);mesh.cylinder([.8,9.86,-.6],[.8,10.7,-.6],.075,C.iron,7);
    // A set-back inner block fills the view behind the small corner shop.
    // Its front corners remain inside the 3.3 m inner pavement boundary.
    const wingX=-outer*5.55,wingHeight=seg.district==='midtown'?23.6:18.4;
    if(!model.sceneryFootprintClear||model.sceneryFootprintClear(center,{left:wingX-7,right:wingX+7,front:-2.8,back:2.8,bottom:.16,top:wingHeight+.4},seg.id)){
      mesh.material(seg.district==='soho'?'stone':'brick');mesh.box(wingX,.16,0,14,wingHeight,5.6,col);mesh.material('stone');mesh.box(wingX,wingHeight-.12,0,14,.25,5.6,scale(col,.83));
      for(let yy=11.6;yy<wingHeight-1.6;yy+=2.6)for(const zz of [-1.8,0,1.8]){mesh.material('glass');mesh.facade(outer*1.465,yy,zz,1.25,1.65,glass,outer);}mesh.material(null);
    }
  }

  function skylineBlock(mesh,p,side,seed,setback=34,model,ownerId){
    // These silhouettes belong to a street block, rather than following and
    // rotating with the camera as the former background skyline did.
    mesh.frame(p);const x=side*setback,w=8+hash(seed)*6,d=10+hash(seed+4)*7,h=24+hash(seed+8)*36,col=p.district==='chelsea'?[.54,.42,.33]:p.district==='soho'?[.64,.64,.56]:[.52,.58,.56];
    if(model?.sceneryFootprintClear&&!model.sceneryFootprintClear(p,{left:x-w/2-.3,right:x+w/2+.3,front:-d/2-.3,back:d/2+.3,bottom:.16,top:h+12},ownerId))return;
    mesh.material(p.district==='midtown'?'stone':'brick');mesh.box(x,-.2,0,w,h,d,col);mesh.material('stone');mesh.box(x,h-.2,0,w+.38,.28,d+.38,scale(col,.85));
    for(let floor=3;floor<h-2;floor+=3.3){
      mesh.material('glass');
      for(const facing of [-1,1]){
        for(let z=-d/2+1.15;z<d/2-.8;z+=2.5)mesh.facade(x+facing*(w/2+.025),floor,z,1.22,1.76,[.25,.40,.43],facing);
        for(let xx=-w/2+1.1;xx<w/2-.8;xx+=2.5){const edge=facing*(d/2+.025);mesh.quad([x+xx-.61,floor,edge],[x+xx+.61,floor,edge],[x+xx+.61,floor+1.76,edge],[x+xx-.61,floor+1.76,edge],[.25,.40,.43],[0,0,facing]);}
      }
    }mesh.material(null);
    if(hash(seed+5)>.5){mesh.box(x,h+.1,0,w*.68,3.4,d*.7,scale(col,.94));mesh.box(x,h+3.5,0,w*.35,3.3,d*.4,scale(col,.88));mesh.cylinder([x,h+6.8,0],[x,h+11.6,0],.08,C.iron,5);}
  }

  function subwayPortal(mesh,p,exit){
    mesh.frame(p);const green=C.green;
    // Entrance globes and green guard rails remain outside all three travel lanes.
    for(const side of [-1,1]){const x=side*5.1,z0=exit?-1:2,z1=exit?5:-5;for(let i=0;i<=5;i++){const z=z0+(z1-z0)*i/5;mesh.cylinder([x,.05,z],[x,1.05,z],.045,green,6);}mesh.cylinder([x,1.05,z0],[x,1.05,z1],.065,green,6);mesh.cylinder([x,.54,z0],[x,.54,z1],.045,green,6);mesh.cylinder([x,0,z0],[x,2.5,z0],.10,green,8);mesh.sphere(x,2.65,z0,.25,[.75,.86,.59,.22],10,6);mesh.box(side*4.95,0,.25,.42,5.80,.42,green);}
    mesh.box(0,5.1,.2,10.15,.70,.40,green);mesh.sign(exit?'EXIT':'SUBWAY',0,5.20,.415,4.7,.48);mesh.box(0,4.33,.2,6.4,.44,.38,C.iron);mesh.sign(district(p.district).station,0,4.385,.41,6.0,.33);
  }
  function subwayCar(mesh,p,x,z,seed){
    mesh.frame(p);const silver=[.63,.69,.70],dark=[.12,.22,.26];
    mesh.beveled(x,-.25,z,2.6,2.8,12,.20,silver);mesh.beveled(x,2.53,z,2.45,.42,11.8,.28,[.49,.58,.60]);mesh.box(x,-.47,z,2.30,.35,11.4,dark);
    for(const side of [-1,1]){const xx=x+side*1.315;for(let j=0;j<8;j++){
      const zz=z-4.8+j*1.37;mesh.box(xx,.9,zz,.035,.85,.9,dark);mesh.box(xx+side*.024,1.04,zz,.015,.57,.76,[.23,.40,.44]);
      if(j===2||j===5){mesh.box(xx,.03,zz,.038,2.25,1.2,[.47,.57,.61]);mesh.box(xx+side*.03,1,zz,.017,.73,.90,dark);mesh.box(xx+side*.055,.1,zz,.025,2.05,.038,C.steel);}
    }for(let yy=.05;yy<.8;yy+=.18)mesh.box(xx,yy,z,.02,.025,11.5,[.46,.57,.60]);mesh.sign('MTA',xx+side*.041,.25,z+3.8,1.1,.35,side);}
    mesh.box(x,.78,z+6.015,1.8,1.1,.04,dark);mesh.box(x,1.02,z+6.04,1.5,.68,.02,[.22,.39,.45]);mesh.sign(district(p.district).station,x,2.0,z+6.025,2.12,.40);for(const side of [-1,1]){mesh.sphere(x+side*.83,.60,z+6.035,.105,[.96,.87,.59,.8],8,4);for(const zz of [-4.25,-3.45,3.45,4.25])mesh.cylinder([x+side*.62,.14,z+zz],[x+side*.84,.14,z+zz],.28,dark,10);}
  }
  function underground(mesh,model,seg){
    const station=seg.kind==='station',area=seg.district||'midtown',style=district(area),trim=area==='soho'?[.44,.28,.24]:area==='chelsea'?[.28,.39,.33]:C.green;
    for(let s=seg.startS;s<seg.endS;s+=5){const n=Math.min(5,seg.endS-s),p=model.poseAt(s+n/2);mesh.frame(p);
      mesh.box(0,-.72,0,24,.14,n+.04,[.29,.33,.30]);
      if(station){mesh.box(0,-.34,0,10.8,.34,n+.04,[.60,.62,.55]);mesh.box(0,.002,0,10.8,.012,n+.04,area==='soho'?[.73,.72,.63]:[.67,.67,.57]);for(let x=-5.0;x<5.2;x+=1.2)mesh.box(x,.017,0,.022,.006,n,[.51,.53,.47]);mesh.box(0,.017,0,10.8,.006,.022,[.51,.53,.47]);}
      else {mesh.material('tile');mesh.box(0,-.34,0,10.8,.34,n+.04,[.48,.51,.45]);mesh.material(null);for(const side of [-1,1]){mesh.box(side*5.24,.04,0,.17,.82,n+.04,C.iron);mesh.box(side*5.24,.86,0,.22,.05,n+.04,C.steel);}}
      const wall=12;for(const side of [-1,1]){mesh.material('tile');mesh.box(side*wall,-.65,0,.50,6.02,n+.04,station?C.tile:[.43,.49,.46]);mesh.material('metal');mesh.box(side*(wall-.26),.8,0,.05,.22,n,trim);mesh.box(side*(wall-.26),3.35,0,.05,.16,n,trim);mesh.material(null);}
      mesh.box(0,5.32,0,wall*2+.55,.35,n+.04,[.27,.35,.34]);mesh.box(0,5.08,0,wall*2,.24,.18,C.iron);mesh.box(-2.7,5.15,0,.25,.055,3.3,[1,.93,.73,.65]);mesh.box(2.7,5.15,0,.25,.055,3.3,[1,.93,.73,.65]);
      // Two continuous train tracks flank a separate central walking platform.
      for(const x of [-8.1,8.1]){mesh.material('stone');mesh.box(x,-.55,0,4.2,.08,n,[.29,.30,.26]);mesh.material('metal');for(const side of [-1,1]){mesh.box(x+side*.72,-.30,0,.12,.04,n,C.iron);mesh.box(x+side*.72,-.26,0,.078,.12,n,C.steel);}mesh.material('wood');for(let ss=Math.ceil(s/.68)*.68;ss<s+n;ss+=.68){const zz=s+n/2-ss;mesh.box(x,-.44,zz,2.7,.14,.21,[.34,.30,.23]);}mesh.material(null);}
      if(station)for(const side of [-1,1]){mesh.box(side*4.75,0,0,.4,5.31,.42,trim);mesh.box(side*4.75,4.9,0,.74,.28,.75,trim);mesh.box(side*4.75,0,0,.61,.28,.62,[.28,.36,.31]);mesh.box(side*5.13,.025,0,.34,.012,n,[.88,.76,.28]);}
    }
    // Utility runs and service bays distinguish the tunnel from the passenger
    // platform. They remain outside both tracks and the playable walkway.
    if(!station)for(let s=seg.startS+5,index=0;s<seg.endS-4;s+=15,index++){
      mesh.frame(model.poseAt(s));
      for(const side of [-1,1]){
        mesh.material('metal');for(const yy of [3.91,4.12])mesh.cylinder([side*11.60,yy,-6],[side*11.60,yy,6],.055,[.28,.35,.36],6);
        for(const zz of [-5,0,5])mesh.box(side*11.64,3.78,zz,.13,.46,.065,C.steel);
        mesh.material('stone');mesh.box(side*11.44,-.42,0,.42,5.37,.44,[.38,.43,.40]);
        if((index+(side===1?1:0))%2===0){mesh.material('metal');mesh.box(side*11.44,1.12,4,.42,1.02,.78,[.32,.40,.40]);mesh.box(side*11.20,1.18,4,.035,.88,.66,[.45,.51,.49]);for(let yy=1.46;yy<1.86;yy+=.1)mesh.box(side*11.17,yy,4,.02,.026,.47,C.iron);}
        mesh.material(null);const key=(index+(side===1?1:0))%2?'TAGWILD':'TAGTHROW';mesh.sign(key,side*11.705,1.05,side===1?-2.6:2.6,4.65,2.23,-side);
      }
    }
    if(station)railMouths(mesh,model.poseAt(seg.startS),-1);
    else railMouths(mesh,model.poseAt(seg.endS),1);
    if(station){for(let s=seg.startS+9;s<seg.endS-4;s+=18){const p=model.poseAt(s);mesh.frame(p);mesh.box(0,4.32,0,5.2,.79,.12,C.iron);mesh.sign(style.station,0,4.42,.072,4.85,.59);for(const xx of [-2.0,2.0])mesh.box(xx,5.11,0,.05,.21,.08,C.iron);subwayCar(mesh,p,8.1,0,seg.id);if(Math.floor((s-seg.startS)/18)%2===0)subwayCar(mesh,p,-8.1,0,seg.id+1);mesh.frame(p);mesh.box(-3.95,.28,0,.75,.22,3.1,[.43,.35,.22]);mesh.box(-4.25,.48,0,.15,.6,3.1,[.43,.35,.22]);for(const zz of [-1.1,1.1])mesh.box(-3.95,0,zz,.6,.3,.2,C.iron);mesh.sign('EXIT',-11.73,2.3,0,3.4,.75,1);}}
    // Painted panels fill the quiet end of the platform and adjoining tunnel.
    // They sit on the existing side walls, never across the pedestrian opening.
    for(const s of (station?[seg.endS-8]:[seg.startS+8,seg.endS-8])){
      if(s<seg.startS+4||s>seg.endS-4)continue;
      mesh.frame(model.poseAt(s));mesh.material(null);
      for(const side of [-1,1]){
        const x=side*11.72,face=-side,key=side<0?'MURALTRAIN':'MURALBLOCK';
        mesh.facade(x,1.03,0,6.45,2.24,[.20,.28,.29],face);
        mesh.sign(key,x-side*.016,1.10,0,6.15,2.05,face);
      }
    }
  }
  function railMouths(mesh,p,direction){
    // Side tracks enter their own dark tubes beside the staircase. The centre
    // opening belongs to pedestrians; trains never drive onto that platform.
    mesh.frame(p);for(const side of [-1,1]){
      const x=side*8.1,length=16,z=-direction*length/2;
      mesh.material('stone');mesh.box(x,-.72,z,4.8,.17,length,[.25,.29,.27]);mesh.box(x,4.6,z,5.2,.55,length,[.29,.34,.31]);
      for(const edge of [-1,1])mesh.box(x+edge*2.35,-.65,z,.45,5.27,length,[.38,.42,.37]);
      mesh.material('metal');for(const edge of [-1,1]){mesh.box(x+edge*.72,-.30,z,.12,.04,length,C.iron);mesh.box(x+edge*.72,-.26,z,.078,.12,length,C.steel);}
      mesh.material('wood');for(let s=.34;s<length;s+=.68)mesh.box(x,-.44,-direction*s,2.7,.14,.21,[.34,.30,.23]);
      mesh.material(null);mesh.box(x,-.65,-direction*(length-.1),4.7,5.3,.25,[.075,.10,.095]);
      for(const xx of [side*5.75,side*11.6])mesh.box(xx,-.65,0,1.05,6.02,.48,C.tile);
    }
  }
  function sweptBox(mesh,a,b,left,right,bottom,top,col){
    mesh.frame({});const topA=Array.isArray(top)?top[0]:top,topB=Array.isArray(top)?top[1]:top,point=(p,x,y)=>[p.x+Math.cos(p.heading)*x,p.y+y,p.z+Math.sin(p.heading)*x],al=point(a,left,bottom),ar=point(a,right,bottom),bl=point(b,left,bottom),br=point(b,right,bottom),at=point(a,left,topA),au=point(a,right,topA),bt=point(b,left,topB),bu=point(b,right,topB);
    mesh.quad(at,au,bu,bt,col);mesh.quad(al,bl,br,ar,col);mesh.quad(al,at,bt,bl,col);mesh.quad(ar,br,bu,au,col);mesh.quad(al,ar,au,at,col);mesh.quad(bl,bt,bu,br,col);
  }
  function slope(mesh,model,seg){
    const descent=seg.kind==='descent',ceiling=4.5,wall=[.75,.75,.64],treads=Math.ceil(seg.length/.75),run=seg.length/treads;
    for(let i=0;i<treads;i++){const s=seg.startS+i*run,end=seg.startS+(i+1)*run,a=model.poseAt(s),b=model.poseAt(end),height=Math.max(a.y,b.y),mid={x:(a.x+b.x)/2,y:height,z:(a.z+b.z)/2,heading:a.heading};
      // Horizontal treads and exposed vertical risers replace the old slope.
      // A solid closed base continues beneath the stair without a visible ramp.
      mesh.frame(mid);mesh.material('stone');mesh.box(0,-.86,0,9,.86,run,[.64,.65,.56]);mesh.material(null);
      const edge=descent?-run/2+.03:run/2-.03;mesh.box(0,.002,edge,8.96,.018,.06,[.85,.79,.61]);
      for(const side of [-1,1]){const inner=side*4.5,outer=side*5.25,wallTop=[Math.min(ceiling+.32,.38-a.y),Math.min(ceiling+.32,.38-b.y)];sweptBox(mesh,a,b,Math.min(inner,outer),Math.max(inner,outer),-.86,wallTop,wall);mesh.frame({});const from=[a.x+Math.cos(a.heading)*side*4.40,a.y+1.08,a.z+Math.sin(a.heading)*side*4.40],to=[b.x+Math.cos(b.heading)*side*4.40,b.y+1.08,b.z+Math.sin(b.heading)*side*4.40];mesh.cylinder(from,to,.046,C.green,7);}
      mesh.frame(a);if(i%4===0)for(const side of [-1,1])mesh.cylinder([side*4.40,.10,0],[side*4.40,1.08,0],.036,C.green,6);
      // Keep the opening genuinely open: an underground lintel begins only
      // where it can fit below the street, rather than cutting across the sky.
      const covered=Math.max(a.y,b.y)+ceiling+.36<-.28;if(covered){sweptBox(mesh,a,b,-5.25,5.25,ceiling,ceiling+.36,[.39,.44,.39]);mesh.frame(model.poseAt((s+end)/2));if(i%7===0)for(const side of [-1,1])mesh.box(side*2.9,ceiling-.045,0,.70,.035,.40,[1,.93,.73,.5]);}
    }
    const bottom=model.poseAt(descent?seg.endS:seg.startS);mesh.frame(bottom);
    // Door jambs and lintel close the transition into the wider station/tunnel.
    for(const side of [-1,1])for(const x of [5.8,11.7])mesh.box(side*x,-.86,0,1.15,6.55,.48,wall);mesh.box(0,ceiling,0,10.2,1.18,.48,wall);
    subwayPortal(mesh,model.poseAt(descent?seg.startS:seg.endS),!descent);
  }

  function layoutClear(model,p,box,ownerId){return !model?.sceneryLayoutClear||model.sceneryLayoutClear(p,box,ownerId);}
  function layoutBox(mesh,model,p,ownerId,x,y,z,w,h,d,col){
    if(!layoutClear(model,p,{left:x-w/2,right:x+w/2,front:z-d/2,back:z+d/2},ownerId))return false;
    mesh.box(x,y,z,w,h,d,col);return true;
  }
  function crosswalk(mesh,model,p,ownerId){for(let x=-4.12;x<4.3;x+=.82)layoutBox(mesh,model,p,ownerId,x,.014,0,.42,.012,3.25,C.white);}
  function streetPost(mesh,area,x=-5.55,z=2.8){const d=district(area);mesh.cylinder([x,.17,z],[x,4.94,z],.064,C.iron,7);mesh.box(x,.17,z,.22,.17,.22,C.iron);mesh.box(x,4.39,z,2.36,.50,.095,C.green);mesh.sign(d.street,x,4.43,z+.053,2.24,.42);mesh.sign(d.street,x,4.43,z-.053,2.24,.42);mesh.box(x,3.85,z,2.1,.47,.095,C.green);mesh.sign(d.cross,x,3.89,z+.053,2.00,.39);mesh.sign(d.cross,x,3.89,z-.053,2.00,.39);}
  function pocketPlaza(mesh,p,side,initial=false){
    // Fill the whole reserved courtyard, up to the cross-street pavement and
    // rear buildings. The opening before the first full lot is a real garden.
    const front=-6.05,back=initial?18:6,depth=back-front,centre=(front+back)/2;
    mesh.frame(p);mesh.material('concrete');mesh.box(side*12.6,.16,centre,9.8,.035,depth,C.walk);
    mesh.material('leaf');mesh.box(side*14.78,.198,centre,4.95,.024,depth-.38,[.34,.47,.25]);
    mesh.material('stone');mesh.box(side*17.35,.198,centre,.24,.22,depth,[.64,.62,.52]);
    for(const z of [front+.12,back-.12])mesh.box(side*14.78,.198,z,4.95,.20,.22,[.64,.62,.52]);
    mesh.material('concrete');mesh.box(side*14.78,.232,0,4.71,.016,1.22,[.75,.73,.65]);mesh.material(null);
    for(const z of [-3.85,3.45,...(initial?[10.3,15.5]:[])]){mesh.material('stone');mesh.box(side*14.4,.225,z,1.72,.17,1.46,[.48,.51,.37]);mesh.material('leaf');mesh.box(side*14.4,.396,z,1.51,.026,1.28,[.34,.43,.23]);mesh.material(null);tree(mesh,side*14.4,z);}
    for(const z of [front+.8,back-.8])for(const offset of [12.9,15.9]){mesh.material('leaf');mesh.sphere(side*offset,.55,z,.39,[.29,.43,.23],7,3,[1.2,.75,1]);mesh.material(null);for(let i=0;i<3;i++)mesh.sphere(side*(offset-.2+i*.2),.86,z,.06,i%2?[.93,.66,.31]:[.79,.37,.41],5,3);}
    for(const z of [-1.9,1.9]){
      if(Props?.SHAPES?.bench){const c=Math.cos(p.heading||0),s=Math.sin(p.heading||0),x=side*9.4;Props.draw(mesh,'bench',{x:p.x+x*c-z*s,y:(p.y||0)+.17,z:p.z+x*s+z*c,heading:(p.heading||0)+side*Math.PI/2});mesh.frame(p);}
      else{mesh.material('wood');mesh.box(side*9.4,.63,z,.65,.10,1.7,[.48,.32,.21]);mesh.box(side*9.75,.69,z,.095,.48,1.7,[.48,.32,.21]);mesh.material('metal');for(const zz of [z-.65,z+.65])mesh.box(side*9.4,.21,zz,.59,.42,.065,C.iron);mesh.material(null);}
    }
    mesh.box(side*8.3,.21,0,.11,1.40,.12,C.iron);mesh.box(side*8.3,1.16,0,.12,.43,2.1,C.green);mesh.sign('PARK',side*8.22,1.19,0,1.96,.36,-side);mesh.material(null);
  }
  function lotClear(model,p,side,shape,ownerId){
    if(!model.sceneryFootprintClear)return true;
    const x=side*(shape.setback+shape.width/2);
    return model.sceneryFootprintClear(p,{left:x-shape.width/2-1.45,right:x+shape.width/2+1.45,front:-shape.depth/2-.3,back:shape.depth/2+.3,bottom:.16,top:90},ownerId);
  }
  function sideStreet(mesh,model,p,ownerId,seed){
    // A cross street continues into a real block. Its mouth remains open;
    // buildings face its sidewalks and a T-junction closes the distant view.
    const details=root.NYCityDetails,clear=box=>!model.sceneryFootprintClear||model.sceneryFootprintClear(p,box,ownerId,{kinds:['street','corner','descent','ascent'],halfWidth:4.55});
    const crossCentre=64,roadEnd=crossCentre-3.25;
    for(const side of [-1,1]){
      for(let from=4.55;from<roadEnd-.00001;from+=6){
        const to=Math.min(roadEnd,from+6),left=Math.min(side*from,side*to),right=Math.max(side*from,side*to),x=side*(from+to)/2,w=to-from;
        mesh.frame(p);
        if(clear({left,right,front:-3.25,back:3.25,bottom:-.06,top:.17})){
          mesh.material('asphalt');for(let a=left;a<right-.00001;a+=1){const b=Math.min(right,a+1);layoutBox(mesh,model,p,ownerId,(a+b)/2,-.06,0,b-a,.03,6.5,C.road);}
          if(from>16){mesh.material(null);layoutBox(mesh,model,p,ownerId,x,-.012,0,Math.min(2,w),.008,.055,C.white);}
        }
        for(const z of [-4.05,4.05])if(clear({left,right,front:z-.8,back:z+.8,bottom:.01,top:.17})){
          mesh.material('concrete');mesh.box(x,.04,z,w,.12,1.6,C.walk);
          mesh.material('stone');mesh.box(x,-.06,Math.sign(z)*3.25,w,.22,.08,C.curb);
        }
      }
      // The first secondary row already supplies the walls at 17.5–27.5m.
      // Begin the perpendicular lots beyond it, avoiding overlapping buildings.
      for(const [from,to]of [[27.5,39.5],[39.5,51.5],[51.5,59.8]]){
        const distance=(from+to)/2,q={...p,x:p.x+Math.cos(p.heading)*side*distance,z:p.z+Math.sin(p.heading)*side*distance,heading:p.heading+side*Math.PI/2};
        for(const edge of [-1,1])details?.rearBuilding(mesh,q,edge,seed+side*137+from+edge*11,{setback:5.05,width:8.5,depth:to-from,height:(p.district==='midtown'?29:21)+Math.floor(hash(seed+from+edge)*4)*3.1,shopfront:true},model,ownerId);
      }
      mesh.frame(p);
      const left=Math.min(side*(crossCentre-3.25),side*(crossCentre+3.25)),right=Math.max(side*(crossCentre-3.25),side*(crossCentre+3.25));
      if(clear({left,right,front:-19,back:19,bottom:-.06,top:.17})){
        mesh.material('asphalt');for(let z=-19;z<19;z+=2)layoutBox(mesh,model,p,ownerId,side*crossCentre,-.06,z+1,6.5,.03,2,C.road);
        mesh.material(null);for(const z of [-17,-11,-5,1,7,13])layoutBox(mesh,model,p,ownerId,side*crossCentre,-.012,z,.06,.008,2,C.white);
      }
      for(const offset of [-4.05,4.05]){
        const x=side*(crossCentre+offset);
        for(const [from,to]of offset<0?[[-19,-3.25],[3.25,19]]:[[-19,19]])if(clear({left:x-.8,right:x+.8,front:from,back:to,bottom:.01,top:.17})){
          mesh.material('concrete');mesh.box(x,.04,(from+to)/2,1.6,.12,to-from,C.walk);
        }
      }
      details?.rearBuilding(mesh,p,side,seed+side*173,{setback:69,width:10,depth:38,height:p.district==='midtown'?35:27},model,ownerId);
      // Side-street lamps share the existing block mesh and never animate/upload.
      for(const distance of [30,48])for(const edge of [-1,1]){
        const x=side*distance,z=edge*4.30;
        if(clear({left:x-.3,right:x+.3,front:z-.3,back:z+.3,bottom:.16,top:5.4})){
          mesh.frame(p);mesh.material('metal');mesh.cylinder([x,.16,z],[x,4.9,z],.055,C.iron,6);mesh.box(x,4.9,z,.42,.10,.75,C.iron);mesh.box(x,4.87,z,.30,.018,.58,[.92,.88,.69,.3]);
        }
      }
    }
    mesh.frame(p);mesh.material(null);crosswalk(mesh,model,p,ownerId);clearStreetPost(mesh,model,p,p.district,-5.55,5.25,ownerId);
    for(const side of [-1,1])if(clear({left:side*6.8-.45,right:side*6.8+.45,front:5.05,back:6.2,bottom:.16,top:5.5})){
      mesh.material('metal');mesh.cylinder([side*6.8,.16,5.6],[side*6.8,5.35,5.6],.073,C.iron,6);
      mesh.box(side*6.8,4.30,5.58,.42,1.12,.32,[.93,.66,.12]);
      for(let i=0;i<3;i++)mesh.box(side*6.8,4.43+i*.31,5.77,.26,.22,.038,C.iron);
      // Front-facing, legible discs on the three vertically stacked lenses.
      for(let i=0;i<3;i++)mesh.sphere(side*6.8,4.47+i*.31,5.806,.076,i===0?[.26,.67,.32,.35]:i===1?[.52,.39,.12]:[.56,.21,.15],7,3,[1,1,.12]);
      if(TimesSquare?.contains(p)&&side===-1){mesh.box(side*6.8,3.52,5.58,2.5,.45,.12,C.iron);mesh.sign('TIMES',side*6.8,3.55,5.65,2.38,.36);}
    }mesh.material(null);
  }
  function importedFrontLots(model,original,branches,stairOpening){
    const shape=Imported?.SHAPES?.cornerBlock;if(!shape||stairOpening)return [];
    const lots=[],stride=11.8,span=stride+11.86;
    for(let index=2;index<1000;index+=2){
      const first=original.startS+(original.cityRoad?12:9)+index*stride,second=first+stride;if(second>=original.endS-8)break;
      const centre=(first+second)/2,from=first-5.93,to=second+5.93;
      if(original.cityRoad&&from<original.startS+78&&to>original.startS+62)continue;
      if(branches.some(branch=>Math.abs(centre-branch)<span/2+3.4))continue;
      const p=model.poseAt(centre);
      for(const side of [-1,1]){
        const seed=centre+(original.seed??Number(original.id||0))*97+side*13;
        if(hash(seed+36)<=.65)continue;
        const footprint={width:shape.depth+.03,depth:span,setback:8,imported:true};
        if(lotClear(model,p,side,footprint,original.id))lots.push({side,from,to,first,second,centre,p,seed,shape:footprint,rear:8+footprint.width});
      }
    }
    return lots;
  }
  function street(mesh,model,seg){
    const corner=seg.kind==='corner',step=corner?1.0:2.0,area=seg.district||'midtown',style=district(area),original=seg.original||seg,details=root.NYCityDetails,stairOpening=['descent','ascent'].includes(seg.overheadKind);
    const each=(offset,stride,endOffset,fn)=>{const first=original.startS+offset,last=Math.min(seg.endS,original.endS-endOffset);for(let s=first+Math.max(0,Math.ceil((seg.startS-first)/stride))*stride;s<last-.00001;s+=stride)fn(s);};
    const subwayAhead=!seg.surfaceAbove&&!corner&&model.poseAt(original.endS+.01).kind==='descent';
    const branchS=original.startS+17,branches=original.cityRoad||corner||stairOpening?[]:[branchS,...(subwayAhead?[original.endS-12]:[])],branchCuts=branches.flatMap(s=>[s-3.25,s+3.25]).sort((a,b)=>a-b);
    const pavements=[],roads=[];
    if(!original.cityRoad&&original.startS===0&&seg.startS===0){
      // The follow camera begins behind the runner, so the starting avenue
      // must already continue there instead of exposing the terrain plane.
      roads.push(()=>{const p=model.poseAt(0);mesh.frame(p);mesh.material('asphalt');for(let z=0;z<24;z+=2)for(let x=-4.55;x<4.549;x+=1.1375)layoutBox(mesh,model,p,original.id,x+.56875,-.06,z+1,1.1375,.03,2,C.road);});
      for(const side of [-1,1])pavements.push(()=>{const p=model.poseAt(0);if(!sceneryClear(model,p,{left:Math.min(side*4.46,side*7.7),right:Math.max(side*4.46,side*7.7),front:0,back:24,bottom:-.06,top:.17},original.id))return;mesh.frame(p);mesh.material('concrete');mesh.box(side*6.1,.04,12,3.2,.12,24,C.walk);mesh.material('stone');mesh.box(side*4.5,-.06,12,.08,.22,24,C.curb);});
      roads.push(()=>{const p=model.poseAt(0);mesh.frame(p);mesh.material(null);for(const z of [3,8.6,14.2,19.8])for(const x of [-1.2,1.2])layoutBox(mesh,model,p,original.id,x,.005,z,.075,.008,1.9,C.white);});
    }
    for(let s=seg.startS;s<seg.endS;){const nextCut=branchCuts.find(c=>c>s+.00001)||Infinity,end=Math.min(seg.endS,s+step,nextCut),a=model.poseAt(s),b=model.poseAt(end),ar=[Math.cos(a.heading),0,Math.sin(a.heading)],br=[Math.cos(b.heading),0,Math.sin(b.heading)];mesh.frame({});
      const point=(p,r,x,y)=>[p.x+r[0]*x,p.y+y,p.z+r[2]*x];
      const groundWidth=corner?8:45;
      const portalOpening=original.cityRoad&&!layoutClear(model,model.poseAt((s+end)/2),{left:-5.25,right:5.25,front:-(end-s)/2,back:(end-s)/2},original.id);
      mesh.material(null);for(const span of stairOpening||portalOpening?[[-groundWidth,-5.25],[5.25,groundWidth]]:[[-groundWidth,groundWidth]])mesh.quad(point(a,ar,span[0],-.25),point(a,ar,span[1],-.25),point(b,br,span[1],-.25),point(b,br,span[0],-.25),[.61,.59,.50],[0,1,0]);
      if(!stairOpening){const plaza=subwayAhead&&(s+end)/2>=original.endS-8,mid=model.poseAt((s+end)/2),half=(end-s)/2;
        roads.push(()=>{mesh.frame({});mesh.material(plaza?'concrete':area==='soho'?'brick':'asphalt');
          const paint=(left,right)=>{if(layoutClear(model,mid,{left,right,front:-half,back:half},original.id))mesh.quad(point(a,ar,left,-.03),point(a,ar,right,-.03),point(b,br,right,-.03),point(b,br,left,-.03),plaza?C.walk:area==='soho'?[.37,.38,.34]:C.road,[0,1,0]);};
          if(layoutClear(model,mid,{left:-4.55,right:4.55,front:-half,back:half},original.id))paint(-4.55,4.55);
          else for(let left=-4.55;left<4.549;left+=1.1375)paint(left,left+1.1375);
        });
      }
      if(corner||stairOpening||branches.every(branch=>Math.abs((s+end)/2-branch)>=3.25-.00001))for(const side of [-1,1]){
        const l=side*(stairOpening?5.25:4.5),r=side*7.7,mid=model.poseAt((s+end)/2);
        if(model.sceneryFootprintClear&&!model.sceneryFootprintClear(mid,{left:Math.min(l,r),right:Math.max(l,r),front:-(end-s)/2,back:(end-s)/2,bottom:.01,top:.30},original.id,{kinds:['street','corner','descent','ascent'],halfWidth:4.55}))continue;
        pavements.push(()=>{mesh.frame({});mesh.material('concrete');mesh.quad(point(a,ar,l,.16),point(a,ar,r,.16),point(b,br,r,.16),point(b,br,l,.16),C.walk,[0,1,0]);mesh.material('stone');mesh.quad(point(a,ar,l,-.06),point(a,ar,l,.16),point(b,br,l,.16),point(b,br,l,-.06),C.curb);mesh.material(null);mesh.quad(point(a,ar,l,.165),point(a,ar,l+side*.12,.165),point(b,br,l+side*.12,.165),point(b,br,l,.165),[.85,.81,.69],[0,1,0]);});}
      s=end;
    }
    // Only the lower ground is independent of crossing priority. Stale cached
    // asphalt and paint must disappear while their bounded rebuild is queued.
    mesh.safeCount=mesh.data.length/12;for(const draw of roads)draw();for(const draw of pavements)draw();mesh.material(null);
    if(!stairOpening)each(2,5.6,0,s=>{if(subwayAhead&&s>original.endS-10)return;const p=model.poseAt(s);mesh.frame(p);for(const x of [-1.2,1.2])layoutBox(mesh,model,p,original.id,x,.005,0,.075,.008,1.9,C.white);});
    if(corner){
      // The actual curved path has a crossing at both ends and corner street signs.
      for(const ss of [seg.startS-3,seg.endS+3]){const p=model.poseAt(ss);mesh.frame(p);crosswalk(mesh,model,p,original.id);clearLamp(mesh,model,p,-5.15,-3.0,original.id,1);clearLamp(mesh,model,p,5.15,-3.0,original.id,1);clearStreetPost(mesh,model,p,area,-5.55,2.8,original.id);}
      details?.cornerFrontage(mesh,model,seg,{setback:9.1,width:6.6});
      details?.cornerFrontage(mesh,model,seg,{setback:17.18,width:10,height:area==='midtown'?29:23});
      const outer=-Math.sign(seg.turnAngle);for(const fraction of [.12,.373,.627,.88]){const p=model.poseAt(seg.startS+seg.length*fraction),seed=seg.startS+fraction*731,shape={width:6.6,depth:6.4,setback:9.1,floors:(area==='midtown'?5:3)+Math.floor(hash(seed+9)*3)};if(lotClear(model,p,outer,shape,original.id))building(mesh,p,outer,seed,false,shape);}
      cornerShop(mesh,model,seg);
      for(const fraction of [.2,.75]){const p=model.poseAt(seg.startS+seg.length*fraction);clearTree(mesh,model,p,outer*6.3,0,original.id);}
      for(const fraction of [.13,.50,.87])skylineBlock(mesh,model.poseAt(seg.startS+seg.length*fraction),outer,seg.startS+fraction*901,38,model,original.id);
      if(details?.cornerDetails){const p=model.poseAt(seg.startS+seg.length*.47);clearFurniture(mesh,model,p,original.id,detail=>details.cornerDetails(detail,model,seg));}
      return;
    }
    const plazaS=original.startS+(original.cityRoad?70:6);if(!stairOpening&&plazaS>=seg.startS&&plazaS<seg.endS){const p=model.poseAt(plazaS),initial=!original.cityRoad&&original.startS===0;for(const side of [-1,1])if(!model.sceneryFootprintClear||model.sceneryFootprintClear(p,{left:Math.min(side*7.7,side*17.5),right:Math.max(side*7.7,side*17.5),front:-6.05,back:initial?18:6,bottom:.16,top:8},original.id))pocketPlaza(mesh,p,side,initial);}
    // One full-size two-house model occupies two ordinary lots. Ownership by
    // its centre keeps it whole when those lots straddle a streaming boundary.
    const frontLots=importedFrontLots(model,original,branches,stairOpening);
    for(const lot of frontLots)if(lot.centre>=seg.startS&&lot.centre<seg.endS)building(mesh,lot.p,lot.side,lot.seed,false,lot.shape);
    each(original.cityRoad?12:9,11.8,8,s=>{if(!stairOpening&&branches.some(branch=>Math.abs(s-branch)<9.2)||original.cityRoad&&Math.abs(s-original.startS-70)<14)return;const p=model.poseAt(s),seed=s+(original.seed??Number(seg.id||0))*97;for(const side of [-1,1]){
      if(frontLots.some(lot=>lot.side===side&&(Math.abs(s-lot.first)<.001||Math.abs(s-lot.second)<.001)))continue;
      const lotSeed=seed+side*13,shape={width:6.2+hash(lotSeed)*2.2,depth:11.86,setback:8};if(lotClear(model,p,side,shape,original.id)){if(TimesSquare?.contains(p))building(mesh,p,side,lotSeed,false,shape);else if(!details?.lot(mesh,p,side,lotSeed,shape))building(mesh,p,side,lotSeed,false,shape);}
    }});
    // The small lot beyond a side street joins its corner to the first full lot.
    const joinS=original.startS+24.25;if(!original.cityRoad&&!stairOpening&&joinS>=seg.startS&&joinS<seg.endS){const p=model.poseAt(joinS);for(const side of [-1,1]){const shape={width:6.7,depth:4.6,setback:8,floors:area==='midtown'?6:4};if(lotClear(model,p,side,shape,original.id))building(mesh,p,side,joinS+side*31,false,shape);}}
    details?.rearBlocks(mesh,model,seg,{branches,frontLots});
    each(36,31,32,s=>{if(branches.some(branch=>Math.abs(s-branch)<24))return;const p=model.poseAt(s);for(const side of [-1,1])skylineBlock(mesh,p,side,s+side*181,55,model,original.id);});
    each(3,16,0,s=>{const p=model.poseAt(s);clearLamp(mesh,model,p,-5.15,0,original.id,hash(s)>.7?1:0);clearLamp(mesh,model,p,5.15,-5,original.id);if(hash(s+2)<style.tree)clearTree(mesh,model,p,-6.15,-6,original.id);if(hash(s+11)<style.tree)clearTree(mesh,model,p,6.15,-10,original.id);
      clearFurniture(mesh,model,p,original.id,detail=>{detail.frame(p);detail.box(-5.25,.17,-2,.55,.83,.55,C.green);detail.box(-5.25,.94,-2,.64,.09,.65,[.16,.29,.22]);detail.box(5.35,.17,-8,.50,.96,.58,[.18,.35,.49]);detail.sign('NEWS',5.35,.40,-7.699,.42,.32);});
      if(area==='chelsea')clearFurniture(mesh,model,p,original.id,detail=>{detail.frame(p);detail.box(6.1,.25,-3,1.5,.45,.6,[.46,.31,.21]);for(const xx of [5.7,6.1,6.5])detail.sphere(xx,.85,-3,.3,[.34,.49,.24],7,4);});
      if(details?.streetFurniture)clearFurniture(mesh,model,p,original.id,detail=>details.streetFurniture(detail,p,s,{district:area}));
    });
    for(const branch of branches)if(branch>=seg.startS&&branch<seg.endS&&original.length>35){
      sideStreet(mesh,model,model.poseAt(branch),original.id,branch);
    }
    // Traffic turns at a real cross street before a paved pedestrian forecourt.
    // The station entrance belongs to this plaza rather than an asphalt lane.
    const forecourtS=original.endS-6.7;
    if(subwayAhead&&forecourtS>=seg.startS&&forecourtS<seg.endS){const p=model.poseAt(forecourtS);mesh.frame(p);for(const side of [-1,1]){mesh.material('metal');mesh.cylinder([side*4.1,-.03,0],[side*4.1,.78,0],.11,C.green,8);mesh.material(null);mesh.sphere(side*4.1,.80,0,.12,C.gold,8,4);const shape={width:6.7,depth:6.1,setback:8,floors:area==='midtown'?5:4},lotPose=model.poseAt(original.endS-3.05);if(lotClear(model,lotPose,side,shape,original.id))building(mesh,lotPose,side,original.endS+side*53,false,shape);}}
  }

  function surfaceBoxBounds(p,box){
    const c=Math.cos(p.heading||0),s=Math.sin(p.heading||0),bounds={min:[Infinity,-.2,Infinity],max:[-Infinity,.2,-Infinity]};
    for(const x of [box.left,box.right])for(const z of [box.front,box.back]){const xx=p.x+x*c-z*s,zz=p.z+x*s+z*c;bounds.min[0]=Math.min(bounds.min[0],xx);bounds.max[0]=Math.max(bounds.max[0],xx);bounds.min[2]=Math.min(bounds.min[2],zz);bounds.max[2]=Math.max(bounds.max[2],zz);}
    return bounds;
  }
  function portalBounds(portal){
    const end=portal.end||{x:portal.x+Math.sin(portal.heading)*portal.length,z:portal.z-Math.cos(portal.heading)*portal.length},x=Math.abs(Math.cos(portal.heading))*5.25,z=Math.abs(Math.sin(portal.heading))*5.25;
    return {min:[Math.min(portal.x,end.x)-x,-.2,Math.min(portal.z,end.z)-z],max:[Math.max(portal.x,end.x)+x,.2,Math.max(portal.z,end.z)+z]};
  }
  function citySurfaceClear(portals,p,box){const bounds=surfaceBoxBounds(p,box);return !portals.some(portal=>boundsIntersect(bounds,portalBounds(portal)));}
  function cityRoadModel(model,road){
    const start=road.canonicalStart,c=Math.cos(start.heading),s=Math.sin(start.heading),portals=road.portals||[];
    return {
      poseAt(distance,lateral=0){const along=distance-1000;return {x:start.x+s*along+c*lateral,y:0,z:start.z-c*along+s*lateral,heading:start.heading,kind:'street',district:road.district};},
      sceneryFootprintClear(p,box,ownerId,options){return !model.sceneryRoadFootprintClear||model.sceneryRoadFootprintClear(p,box,road.key,options);},
      sceneryLayoutClear(p,box){return citySurfaceClear(portals,p,box);}
    };
  }
  function cityIntersection(mesh,model,node,portals){
    const p={...node,heading:0},r=node.radius||11,wide=6.35,clear=box=>citySurfaceClear(portals,p,box);
    mesh.frame(p);mesh.material(null);
    for(let x=-r;x<r;x+=2)for(let z=-r;z<r;z+=2){const right=Math.min(r,x+2),back=Math.min(r,z+2);if(clear({left:x,right,front:z,back}))mesh.quad([x,-.25,z],[right,-.25,z],[right,-.25,back],[x,-.25,back],[.61,.59,.50],[0,1,0]);}
    mesh.safeCount=mesh.data.length/12;
    const paint=(left,right,front,back,y,col)=>{
      if(clear({left,right,front,back})){mesh.quad([left,y,front],[right,y,front],[right,y,back],[left,y,back],col,[0,1,0]);return;}
      for(let x=left;x<right-.00001;x+=1)for(let z=front;z<back-.00001;z+=1){const xx=Math.min(right,x+1),zz=Math.min(back,z+1);if(clear({left:x,right:xx,front:z,back:zz}))mesh.quad([x,y,z],[xx,y,z],[xx,y,zz],[x,y,zz],col,[0,1,0]);}
    };
    mesh.material(node.district==='soho'?'brick':'asphalt');const col=node.district==='soho'?[.37,.38,.34]:C.road;
    paint(-wide,wide,-wide,wide,-.03,col);for(const side of [-1,1]){const a=side<0?-r:wide,b=side<0?-wide:r;paint(-4.55,4.55,a,b,-.03,col);paint(a,b,-4.55,4.55,-.03,col);}
    for(const sx of [-1,1])for(const sz of [-1,1]){
      // Houses and props change Mesh.frame. Each corner pavement belongs to
      // the fixed junction origin, regardless of the preceding corner's house.
      mesh.frame(p);mesh.material('concrete');
      const rectangle=(x1,x2,z1,z2)=>{const box={left:Math.min(sx*x1,sx*x2),right:Math.max(sx*x1,sx*x2),front:Math.min(sz*z1,sz*z2),back:Math.max(sz*z1,sz*z2)};paint(box.left,box.right,box.front,box.back,.16,C.walk);};
      rectangle(wide,r,4.55,r);rectangle(4.55,wide,wide,r);
      const corner={...p,x:p.x+sx*8.7,z:p.z+sz*8.7};
      if(clear({left:sx*8.7-.8,right:sx*8.7+.8,front:sz*8.7-.8,back:sz*8.7+.8})){mesh.frame(p);mesh.material(null);lamp(mesh,sx*8.7,sz*8.7,1);}
      mesh.frame(p);mesh.material(null);
      if(model.sceneryRoadFootprintClear?.(corner,{left:-1.2,right:1.2,front:-.15,back:.15,bottom:.17,top:5},null,{halfWidth:4.55}))streetPost(mesh,node.district,sx*8.1,sz*8.1);
      const housePose={...p,z:p.z+sz*12.2},house={width:4.1,depth:4.1,setback:10.15,floors:3};
      if(!model.sceneryRoadFootprintClear||model.sceneryRoadFootprintClear(housePose,{left:Math.min(sx*10.15,sx*14.25)-.8,right:Math.max(sx*10.15,sx*14.25)+.8,front:-2.4,back:2.4,bottom:.16,top:15},null,{halfWidth:4.55}))building(mesh,housePose,sx,node.seed+sx*133+sz*147,true,house);
    }
    mesh.frame(p);mesh.material(null);
    for(const side of [-1,1])for(let x=-4.1;x<4.2;x+=.82){paint(x,x+.42,side*9.3-.75,side*9.3+.75,.014,C.white);paint(side*9.3-.75,side*9.3+.75,x,x+.42,.014,C.white);}
    if(node.station&&clear({left:-10,right:-7,front:7,back:10})){mesh.box(-8.7,1.92,8.55,2.45,.6,.10,C.green);mesh.sign('SUBWAY',-8.7,2.00,8.606,2.24,.40);mesh.sphere(-10.1,2.03,8.55,.13,[.24,.66,.35,.25],8,4);mesh.sphere(-7.3,2.03,8.55,.13,[.24,.66,.35,.25],8,4);}
  }

  function taxi(mesh,p){
    mesh.frame(p);const yellow=[.99,.71,.10],trim=[.21,.25,.26],glass=[.16,.33,.40];
    mesh.disk(0,.022,0,1.0,1.95,[.16,.18,.17]);mesh.beveled(0,.27,0,1.82,.64,3.72,.20,yellow);mesh.beveled(0,.88,.06,1.64,.23,3.28,.16,[1,.76,.17]);
    // A narrower cabin, sloped front glass, separate doors and a real roof sign.
    const l=-.76,r=.76,front=-.91,back=.88;mesh.quad([l,.94,front],[r,.94,front],[.63,1.34,-.52],[-.63,1.34,-.52],glass);
    mesh.quad([r,.96,back],[l,.96,back],[-.65,1.35,.55],[.65,1.35,.55],glass);
    for(const side of [-1,1]){mesh.quad([side*.77,.98,-.84],[side*.77,.98,.80],[side*.64,1.35,.54],[side*.64,1.35,-.49],glass);mesh.box(side*.765,.97,-.01,.047,.38,.075,yellow);mesh.box(side*.92,.44,-.11,.026,.36,.027,trim);mesh.box(side*.92,.86,.35,.035,.06,.20,trim);mesh.box(side*.96,1.02,-.72,.22,.11,.27,yellow);mesh.box(side*.925,.31,.15,.018,.035,2.8,trim);}
    mesh.beveled(0,1.34,.02,1.36,.11,1.28,.10,yellow);mesh.box(0,1.45,.02,.66,.025,.37,trim);mesh.sign('TAXI',0,1.475,.225,.66,.175);mesh.box(0,1.475,.02,.66,.175,.35,C.gold);
    for(const side of [-1,1])for(const z of [-1.16,1.16]){mesh.cylinder([side*.75,.35,z],[side*.99,.35,z],.33,[.10,.13,.14],12);mesh.cylinder([side*.993,.35,z],[side*1.001,.35,z],.19,[.68,.73,.71],10);mesh.cylinder([side*1.003,.35,z],[side*1.013,.35,z],.067,trim,8);}
    mesh.box(0,.40,1.885,1.62,.12,.10,[.73,.76,.69]);mesh.box(0,.40,-1.885,1.62,.12,.10,[.73,.76,.69]);mesh.box(0,.65,-1.868,.72,.14,.034,trim);
    for(const side of [-1,1]){mesh.box(side*.65,.68,-1.861,.31,.18,.045,[1,.95,.73,.45]);mesh.box(side*.65,.67,1.865,.30,.17,.04,[.77,.18,.11]);}mesh.box(0,.42,1.948,.37,.16,.025,[.90,.75,.39]);
  }
  function star(mesh,p,time,seed){
    mesh.frame(p);const angle=time*1.8+seed,c=Math.cos(angle),s=Math.sin(angle),front=[],back=[];
    const turn=(x,y,z)=>[x*c-z*s,y,x*s+z*c];
    // The complete solid rotates together. Fixed unrotated centre points made
    // the old collectible collapse into a zero-width plane when seen side-on.
    for(let i=0;i<10;i++){const a=i/10*TAU+Math.PI/2,r=i%2===0?.43:.19,x=Math.cos(a)*r,y=1.12+Math.sin(a)*r;front.push(turn(x,y,.075));back.push(turn(x,y,-.075));}
    const crown=turn(0,1.12,.115),reverse=turn(0,1.12,-.115);
    for(let i=0;i<10;i++){const j=(i+1)%10;mesh.tri(crown,front[i],front[j],[1,.73,.12,.4]);mesh.tri(reverse,back[j],back[i],[1,.82,.22,.4]);mesh.quad(front[i],back[i],back[j],front[j],i%2?[.86,.51,.07,.15]:[1,.66,.10,.2]);}
    mesh.disk(0,.025,0,.38,.28,[.39,.36,.22]);
  }
  function hazard(mesh,p,type,time,seed){
    if(type==='cab'){taxi(mesh,p);return;}if(type==='star'){star(mesh,p,time,seed);return;}mesh.frame(p);
    if(type==='barrier'){
      mesh.disk(0,.015,0,1.08,.43,[.21,.23,.21]);for(const x of [-.73,.73]){mesh.box(x,0,0,.19,.83,.20,C.iron);mesh.box(x,0,0,.4,.09,.65,C.iron);}mesh.box(0,.35,0,1.78,.19,.15,C.white);mesh.box(0,.65,0,1.78,.28,.22,C.orange);for(let x=-.8;x<.8;x+=.32)mesh.box(x,.65,.115,.15,.28,.015,C.white);for(const x of [-.63,.63])mesh.sphere(x,.96,0,.079,[1,.67,.13,.6],8,4);
    }else if(type==='sign'){
      for(const x of [-.9,.9]){mesh.box(x,0,0,.085,2.15,.1,C.iron);mesh.box(x,0,0,.35,.08,.45,C.iron);}mesh.box(0,1.10,0,1.88,1.03,.17,[.20,.43,.54]);mesh.sign('WORK',0,1.29,.095,1.70,.63);mesh.box(0,1.11,.11,1.87,.10,.02,C.white);
    }else{
      const wood=[.59,.39,.22];mesh.box(0,0,0,1.67,.99,1.1,wood);for(const z of [-.562,.562]){for(const x of [-.67,.67])mesh.box(x,.03,z,.10,.93,.06,[.77,.58,.34]);for(const y of [.13,.82])mesh.box(0,y,z,1.6,.085,.06,[.77,.58,.34]);for(let x=-.4;x<.5;x+=.26)mesh.box(x,0,z,.022,.99,.021,[.40,.28,.18]);}mesh.box(0,.995,0,1.72,.025,1.14,[.68,.47,.27]);
    }
  }
  const RUNNER_GAIT=Object.freeze({cycleDistance:4.4,stanceFraction:.23,upperLeg:.475,lowerLeg:.475,upperArm:.29,forearm:.28});
  const smooth=t=>{const n=clamp(t,0,1);return n*n*(3-2*n);};
  const blend=(a,b,t)=>a+(b-a)*t;
  // Solve the knee forward (-Z) with fixed thigh and shin lengths.
  function legKnee(hip,ankle){
    const dy=ankle[1]-hip[1],dz=ankle[2]-hip[2],distance=Math.max(.00001,Math.hypot(dy,dz)),a=RUNNER_GAIT.upperLeg,b=RUNNER_GAIT.lowerLeg,d=Math.min(distance,a+b-.00001),along=(a*a-b*b+d*d)/(2*d),bend=Math.sqrt(Math.max(0,a*a-along*along)),uy=dy/distance,uz=dz/distance;
    return [hip[0],hip[1]+uy*along-uz*bend,hip[2]+uz*along+uy*bend];
  }
  function footClearance(model,distance,baseY,z,pitch){
    const c=Math.cos(pitch),s=Math.sin(pitch);let ankle=.14+(walkableHeight(model,Math.max(0,distance-z))-baseY);
    // Ground the rigid shoe at its corners, including the sloped subway floor.
    for(const y of [-.12,.07])for(const zz of [-.24,.15]){const localY=y*c-zz*s,localZ=y*s+zz*c,ground=walkableHeight(model,Math.max(0,distance-z-localZ))-baseY;ankle=Math.max(ankle,ground+.018-localY);}
    return ankle;
  }
  function walkableHeight(model,s){
    const p=model.poseAt?.(s),seg=model._segmentAt?.(s);
    if(!seg||!['descent','ascent'].includes(seg.kind))return p?.y||0;
    const count=Math.ceil(seg.length/.75),run=seg.length/count,index=Math.min(count-1,Math.max(0,Math.floor((s-seg.startS)/run))),t=(index+(seg.rise>0?1:0))/count;
    return seg.y+(seg.rise||0)*t;
  }
  // Pure and distance-based: speed changes alter cadence without jumping pose.
  function runnerPose(model={}){
    const distance=Math.max(0,Number(model.distance)||0),cycle=(distance/RUNNER_GAIT.cycleDistance)%1,jump=Math.max(0,Number(model.jumpHeight)||0),jumpTimer=Math.max(0,Number(model.jump)||0),sliding=!jumpTimer&&!jump&&Number(model.slide)>0,base=model.poseAt?.(distance)||{y:0,kind:'street'},rise=((model.poseAt?.(distance+.65)?.y||0)-(model.poseAt?.(Math.max(0,distance-.65))?.y||0))/1.3,stairWeight=smooth(Math.abs(rise)/.2),jumpProgress=jumpTimer?clamp(1-jumpTimer/.94,0,1):0,tuck=jumpTimer?Math.sin(jumpProgress*Math.PI):jump?1:0,bounce=sliding?0:.018*(1-Math.cos(cycle*TAU*2)),hipY=jump+(sliding?.35:.88+bounce-stairWeight*.08),pose={cycle,mode:sliding?'slide':jumpTimer||jump?'jump':'run',bodyY:sliding?0:hipY-.88,jump,legs:[],arms:[]};
    for(const side of [-1,1]){
      const step=(cycle+(side===1?.5:0))%1,stance=step<RUNNER_GAIT.stanceFraction,span=RUNNER_GAIT.cycleDistance*RUNNER_GAIT.stanceFraction;let z,lift,pitch;
      if(stance){const t=step/RUNNER_GAIT.stanceFraction;z=-span/2+step*RUNNER_GAIT.cycleDistance;lift=0;pitch=.12*(1-smooth(t/.2))-.30*smooth((t-.77)/.23);}
      else{const t=(step-RUNNER_GAIT.stanceFraction)/(1-RUNNER_GAIT.stanceFraction);z=span/2-span*smooth(t);lift=.30*Math.sin(t*Math.PI)**2;pitch=blend(-.30,.12,smooth(t))+.34*Math.sin(t*Math.PI);}
      if(tuck){z=blend(z,side===-1?-.23:.12,tuck);lift=blend(lift,.25+(side===1?.045:0),tuck);pitch=blend(pitch,.12,tuck);}
      if(sliding){z=side===-1?-.59:-.13;lift=0;pitch=.11;}
      pitch+=Math.atan(rise);const ground=(model.poseAt?.(Math.max(0,distance-z))?.y||0)-(base.y||0),hip=[side*.16,hipY,sliding?.05:0],ankle=[side*.18,jump+footClearance(model,distance,base.y||0,z,pitch)+lift,z],knee=legKnee(hip,ankle);
      pose.legs.push({side,step,stance:stance&&!tuck&&!sliding,hip,knee,ankle,pitch,ground,lift});
      if(sliding)pose.arms.push({side,shoulder:[side*.29,.54,-.21],elbow:[side*.34,.41,-.39],hand:[side*.29,.37,-.60]});
      else{const shoulder=[side*.31,pose.bodyY+1.30,-.055],angle=blend(-z/(span/2)*.65,-.86,tuck),foreAngle=angle-1.18,elbow=[side*.34,shoulder[1]-Math.cos(angle)*RUNNER_GAIT.upperArm,shoulder[2]+Math.sin(angle)*RUNNER_GAIT.upperArm],hand=[side*.29,elbow[1]-Math.cos(foreAngle)*RUNNER_GAIT.forearm,elbow[2]+Math.sin(foreAngle)*RUNNER_GAIT.forearm];pose.arms.push({side,shoulder,elbow,hand});}
    }
    return pose;
  }
  function runFeedback(mesh,model,p,options={}){
    if(options.preview)return;
    const motion=options.motion!==false;
    // Existing model events own lifetime and position. Rendering neither adds
    // rewards nor keeps a second event history across restarts or pauses.
    for(const spark of (model.sparks||[]).slice(-8)){
      if(!(spark.life>0))continue;
      const age=clamp(1-spark.life/(spark.duration||.5),0,1),fade=1-age;
      mesh.frame({x:spark.x,y:spark.y,z:spark.z,heading:0});
      if(spark.color==='#fb7185'){
        const radius=motion ? .30+age*.72 : .52,width=motion ? .045+fade*.04 : .065,col=scale([1,.39,.29,.45],.55+fade*.45);
        for(let i=0;i<16;i++){if(i%4===3)continue;const a=i/16*TAU,b=(i+1)/16*TAU;
          mesh.quad([Math.cos(a)*radius,-.35,Math.sin(a)*radius],[Math.cos(b)*radius,-.35,Math.sin(b)*radius],[Math.cos(b)*(radius+width),-.35,Math.sin(b)*(radius+width)],[Math.cos(a)*(radius+width),-.35,Math.sin(a)*(radius+width)],col);
        }
      }else{
        for(let i=0;i<6;i++){
          const a=i/6*TAU,reach=motion ? .13+age*.75 : .22,x=Math.cos(a)*reach,y=motion?Math.sin(a*2)*reach*.35+age*.30:Math.sin(a)*.18,z=Math.sin(a)*reach,r=motion ? .075*(.4+fade*.6) : .075,col=[1,.77,.15,.35];
          const top=[x,y+r*1.7,z],bottom=[x,y-r*1.7,z],rim=[[x-r,y,z],[x,y,z-r],[x+r,y,z],[x,y,z+r]];
          for(let j=0;j<4;j++){mesh.tri(top,rim[j],rim[(j+1)%4],col);mesh.tri(bottom,rim[(j+1)%4],rim[j],scale(col,.78));}
        }
      }
    }
    if(!(model.invulnerable>0)||model.phase==='over'||model.phase==='menu')return;
    mesh.frame(p);const col=scale([.39,.90,.79,.24],Math.min(1,.6+model.invulnerable*1.6));
    for(let i=0;i<16;i++){if(i%4===3)continue;const a=i/16*TAU,b=(i+1)/16*TAU;
      mesh.quad([Math.cos(a)*.73,.038,Math.sin(a)*.73],[Math.cos(b)*.73,.038,Math.sin(b)*.73],[Math.cos(b)*.80,.038,Math.sin(b)*.80],[Math.cos(a)*.80,.038,Math.sin(a)*.80],col);
    }
  }
  // Only visual geometry lives here. The exported gait and all contact points
  // above remain the authority for running, stairs, jumping and sliding.
  const RUNNER_COLORS={skin:[.80,.55,.37],pants:[.26,.39,.51],jacket:[.79,.31,.22],sleeve:[.74,.28,.20],cuff:[.24,.31,.32],bag:[.13,.40,.44],pocket:[.20,.49,.51],strap:[.10,.28,.31],reflector:[.76,.84,.78,.08],cap:[.16,.25,.30],hair:[.20,.15,.12],shoe:[.32,.43,.47],sole:[.84,.86,.79]};
  let runnerGeometry=null;
  const runnerRig=new Float64Array(12),runnerPart=new Float64Array(12),runnerJointA=new Float64Array(3),runnerJointB=new Float64Array(3),runnerJointC=new Float64Array(3);
  function runnerRounded(mesh,x,y,z,w,h,d,r,col){
    // Six broad panels, twelve bevels and eight corners. Shared boundary
    // normals soften the low-poly silhouette with only 44 triangles per box.
    const half=[w/2,h/2,d/2],inner=half.map(v=>v-r),center=[x,y,z],axisNormal=(axis,sign)=>{const n=[0,0,0];n[axis]=sign;return n;};
    const vertex=(q,n)=>mesh.vertex(q.map((v,i)=>v+center[i]),n,col),quad=(a,b,c,d,na,nb)=>{vertex(a,na);vertex(b,na);vertex(c,nb);vertex(a,na);vertex(c,nb);vertex(d,nb);};
    for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
      const a=(axis+1)%3,b=(axis+2)%3,points=[];
      for(const pair of [[-1,-1],[1,-1],[1,1],[-1,1]]){const q=[0,0,0];q[axis]=sign*half[axis];q[a]=pair[0]*inner[a];q[b]=pair[1]*inner[b];points.push(q);}
      const n=axisNormal(axis,sign);quad(points[0],points[1],points[2],points[3],n,n);
    }
    for(let axis=0;axis<3;axis++)for(const sa of [-1,1])for(const sb of [-1,1]){
      const a=(axis+1)%3,b=(axis+2)%3,points=[];
      for(const pair of [[-1,0],[1,0],[1,1],[-1,1]]){const q=[0,0,0];q[axis]=pair[0]*inner[axis];q[a]=sa*(pair[1]?inner[a]:half[a]);q[b]=sb*(pair[1]?half[b]:inner[b]);points.push(q);}
      quad(points[0],points[1],points[2],points[3],axisNormal(a,sa),axisNormal(b,sb));
    }
    for(const sx of [-1,1])for(const sy of [-1,1])for(const sz of [-1,1]){
      const signs=[sx,sy,sz];
      for(let axis=0;axis<3;axis++)vertex(inner.map((v,i)=>signs[i]*(axis===i?half[i]:v)),axisNormal(axis,signs[axis]));
    }
  }
  function runnerParts(){
    if(runnerGeometry)return runnerGeometry;
    const parts={},c=RUNNER_COLORS,build=(name,draw)=>{const m=new Mesh({});draw(m);parts[name]=new Float32Array(m.data);},orb=(m,x,y,z,r,color,stretch)=>m.sphere(x,y,z,r,color,10,5,stretch,true);
    build('orb',m=>m.sphere(0,0,0,1,[1,1,1],10,4,undefined,true));
    build('limb',m=>{
      // Unit tapered sleeve/trouser segment: interpolate radial normals rather
      // than assigning one flat normal to an entire cylinder face.
      for(let i=0;i<12;i++){
        const a=i/12*TAU,b=(i+1)/12*TAU,na=norm([Math.cos(a),.18,Math.sin(a)]),nb=norm([Math.cos(b),.18,Math.sin(b)]),p=[Math.cos(a),0,Math.sin(a)],q=[Math.cos(b),0,Math.sin(b)],r=[q[0]*.82,1,q[2]*.82],s=[p[0]*.82,1,p[2]*.82];
        for(const v of [[p,na],[q,nb],[r,nb],[p,na],[r,nb],[s,na]])m.vertex(v[0],v[1],[1,1,1]);
        m.tri([0,0,0],q,p,[1,1,1],[0,-1,0]);m.tri([0,1,0],s,r,[1,1,1],[0,1,0]);
      }
    });
    // Upper-body assets use the hip as origin, so a small lean never moves
    // the model's root, feet, physical height or collision representation.
    build('torso',m=>{
      runnerRounded(m,0,.245,-.025,.49,.51,.32,.065,c.jacket);
      runnerRounded(m,0,.025,-.018,.43,.065,.30,.022,c.cuff);
      orb(m,0,.468,.045,.13,c.sleeve,[1.28,.40,.95]); // folded hood
      orb(m,0,.51,-.035,.085,c.skin,[.86,1.10,.84]);
      m.box(0,.09,-.191,.017,.37,.012,c.cuff); // jacket zip
      for(const side of [-1,1]){
        runnerRounded(m,side*.194,.286,-.096,.047,.355,.24,.022,c.strap);
        m.box(side*.196,.2185,-.223,.049,.063,.014,c.reflector);
      }
    });
    build('head',m=>{
      orb(m,0,.72,-.048,.225,c.skin,[.94,1.04,.92]);
      orb(m,0,.79,.059,.183,c.hair,[1.09,.63,.56]);
      for(const side of [-1,1])orb(m,side*.210,.715,-.032,.043,c.skin,[.65,1,.75]);
      // A shallow cap, curved forward bill and rear adjustment tab read well
      // from the follow camera without the former rectangular hair slab.
      orb(m,0,.855,-.044,.225,c.cap,[1,.48,.95]);
      orb(m,0,.842,-.218,.19,[.20,.31,.35],[1,.115,.82]);
      runnerRounded(m,0,.83,.164,.12,.035,.018,.008,c.strap);
      m.box(0,.821,.176,.044,.020,.008,c.reflector);
    });
    build('bag',m=>{
      runnerRounded(m,0,.272,.234,.426,.475,.255,.074,c.bag);
      runnerRounded(m,0,.174,.369,.32,.217,.087,.034,c.pocket);
      m.box(0,.254,.414,.26,.016,.012,c.strap);
      m.box(.103,.2145,.425,.018,.047,.012,[.94,.66,.35]);
      m.box(0,.128,.418,.153,.026,.013,c.reflector);
      for(const side of [-1,1]){
        runnerRounded(m,side*.214,.183,.242,.059,.173,.13,.025,c.strap);
        runnerRounded(m,side*.216,.241,.249,.064,.024,.13,.009,c.pocket);
      }
      // Closed top handle, held close to the pack rather than floating above it.
      m.cylinder([-.067,.491,.227],[-.067,.529,.227],.015,c.strap,8);
      m.cylinder([-.067,.529,.227],[.067,.529,.227],.015,c.strap,8);
      m.cylinder([.067,.529,.227],[.067,.491,.227],.015,c.strap,8);
    });
    // Broader bevels soften the toe and heel; the sole keeps its contact height.
    build('shoeUpper',m=>runnerRounded(m,0,-.022,-.045,.234,.145,.354,.064,c.shoe));
    build('shoeDetails',m=>{
      runnerRounded(m,0,-.107,-.045,.242,.026,.370,.012,c.sole);
      runnerRounded(m,0,-.116,-.044,.234,.008,.360,.003,c.cuff);
      runnerRounded(m,0,.043,.052,.20,.045,.133,.018,c.pants);
      for(const side of [-1,1])m.box(side*.110,-.035,-.026,.008,.022,.12,c.reflector);
      for(const z of [-.069,-.114])m.cylinder([-.059,.057,z],[.059,.057,z],.008,c.sole,6);
      runnerRounded(m,0,-.025,.135,.074,.044,.012,.005,c.jacket);
    });
    parts.floatCount=parts.torso.length+parts.head.length+parts.bag.length+8*(parts.orb.length+parts.limb.length)+2*(parts.shoeUpper.length+parts.shoeDetails.length);
    runnerGeometry=parts;return parts;
  }
  function runnerTransform(out,x,y,z,pitch=0,roll=0){
    const a=Math.cos(pitch),b=Math.sin(pitch),c=Math.cos(roll),d=Math.sin(roll);
    out[0]=c;out[1]=d;out[2]=0;out[3]=-d*a;out[4]=c*a;out[5]=b;out[6]=d*b;out[7]=-c*b;out[8]=a;out[9]=x;out[10]=y;out[11]=z;return out;
  }
  function runnerPoint(out,rig,p,baseY){
    const x=p[0],y=p[1]-baseY,z=p[2];
    out[0]=rig[0]*x+rig[3]*y+rig[6]*z+rig[9];out[1]=rig[1]*x+rig[4]*y+rig[7]*z+rig[10];out[2]=rig[2]*x+rig[5]*y+rig[8]*z+rig[11];return out;
  }
  function runnerDraw(mesh,data,t,sx=1,sy=1,sz=1,color){
    const c=mesh.c,s=mesh.s,ox=mesh.origin[0],oy=mesh.origin[1],oz=mesh.origin[2],out=mesh.runnerBuffer||mesh.data;
    let offset=mesh.runnerBuffer?mesh.runnerCount:out.length;
    // Reuse the baked vertices and fixed scratch matrices. No per-vertex
    // vectors, regenerated primitives or new typed arrays in the frame loop.
    for(let i=0;i<data.length;i+=12){
      const x=data[i]*sx,y=data[i+1]*sy,z=data[i+2]*sz,px=t[0]*x+t[3]*y+t[6]*z+t[9],py=t[1]*x+t[4]*y+t[7]*z+t[10],pz=t[2]*x+t[5]*y+t[8]*z+t[11],nx=data[i+3]/sx,ny=data[i+4]/sy,nz=data[i+5]/sz,ax=t[0]*nx+t[3]*ny+t[6]*nz,ay=t[1]*nx+t[4]*ny+t[7]*nz,az=t[2]*nx+t[5]*ny+t[8]*nz,k=1/(Math.sqrt(ax*ax+ay*ay+az*az)||1);
      out[offset++]=ox+px*c-pz*s;out[offset++]=oy+py;out[offset++]=oz+px*s+pz*c;
      out[offset++]=(ax*c-az*s)*k;out[offset++]=ay*k;out[offset++]=(ax*s+az*c)*k;
      out[offset++]=color?color[0]:data[i+6];out[offset++]=color?color[1]:data[i+7];out[offset++]=color?color[2]:data[i+8];
      out[offset++]=color?(color[3]||0):data[i+9];out[offset++]=data[i+10];out[offset++]=data[i+11];
    }
    if(mesh.runnerBuffer)mesh.runnerCount=offset;
  }

  function runnerSegment(mesh,parts,a,b,radius,color){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],length=Math.sqrt(dx*dx+dy*dy+dz*dz),ux=length?dx/length:0,uy=length?dy/length:1,uz=length?dz/length:0,t=runnerPart;
    // Project a reference axis into the radial plane; use Y near the X axis.
    const refX=Math.abs(ux)<.9,dot=refX?ux:uy,ax=(refX?1:0)-ux*dot,ay=(refX?0:1)-uy*dot,az=-uz*dot,k=1/Math.sqrt(ax*ax+ay*ay+az*az);
    t[0]=ax*k;t[1]=ay*k;t[2]=az*k;t[3]=ux;t[4]=uy;t[5]=uz;t[6]=(ay*uz-az*uy)*k;t[7]=(az*ux-ax*uz)*k;t[8]=(ax*uy-ay*ux)*k;t[9]=a[0];t[10]=a[1];t[11]=a[2];
    runnerDraw(mesh,parts.limb,t,radius,length||.001,radius,color);
  }
  function runnerBall(mesh,parts,p,radius,color,sx=1,sy=1,sz=1){
    runnerTransform(runnerPart,p[0],p[1],p[2]);runnerDraw(mesh,parts.orb,runnerPart,radius*sx,radius*sy,radius*sz,color);
  }
  function runnerShoe(mesh,foot,pitch,col){
    const parts=runnerParts();runnerTransform(runnerPart,foot[0],foot[1],foot[2],pitch);
    runnerDraw(mesh,parts.shoeUpper,runnerPart,1,1,1,col);runnerDraw(mesh,parts.shoeDetails,runnerPart);
  }
  function runner(mesh,p,model,time,preview,motion=true){
    mesh.frame(p);mesh.runnerCount=0;const pose=runnerPose(model),parts=runnerParts(),c=RUNNER_COLORS,y=pose.bodyY,sliding=pose.mode==='slide',cycle=pose.cycle*TAU,bob=motion&&!sliding?Math.sin(cycle*2)*.008:0;
    const first=mesh.runnerBuffer?mesh.runnerCount:mesh.data.length,lean=motion&&!preview?(mesh.runnerLean||0):0;
    // Slide uses the same torso, head and pack, rotated down around the hips.
    // The original ankle/knee/hand targets continue to define every action.
    const hipY=sliding?.35:y+.88,pitch=sliding?-1.10:-.09;
    runnerTransform(runnerRig,0,hipY,sliding?.05:0,pitch,lean);
    runnerDraw(mesh,parts.torso,runnerRig);
    // Small secondary motion uses distance, never a random seed or a clock.
    const headBob=motion&&!sliding?Math.sin(cycle*2+.3)*.006:0;
    runnerRig[10]+=headBob;runnerDraw(mesh,parts.head,runnerRig);runnerRig[10]-=headBob;
    runnerRig[10]+=bob;runnerDraw(mesh,parts.bag,runnerRig);runnerRig[10]-=bob;
    for(const leg of pose.legs){
      runnerSegment(mesh,parts,leg.hip,leg.knee,.112,c.pants);runnerBall(mesh,parts,leg.knee,.095,c.pants);
      runnerSegment(mesh,parts,leg.knee,leg.ankle,.093,c.pants);runnerShoe(mesh,leg.ankle,leg.pitch,c.shoe);
    }
    const jumpTuck=pose.mode==='jump'?(Number(model.jump)>0?Math.sin(clamp(1-Number(model.jump)/.94,0,1)*Math.PI):1):0;
    for(const arm of pose.arms){
      // Existing slide targets are already crouched; standing targets follow
      // the upper-body lean without changing the underlying exported pose.
      let shoulder=arm.shoulder,elbow=arm.elbow,hand=arm.hand;
      if(!sliding){
        // Rotate the existing bent arm around its shoulder during a jump;
        // this raises the hands without stretching either arm segment.
        const a=jumpTuck*.38,cs=Math.cos(a),sn=Math.sin(a);
        for(let i=0;i<2;i++){const source=i?hand:elbow,out=i?runnerJointC:runnerJointB,dy=source[1]-shoulder[1],dz=source[2]-shoulder[2];out[0]=source[0];out[1]=shoulder[1]+dy*cs-dz*sn;out[2]=shoulder[2]+dy*sn+dz*cs;}
        elbow=runnerPoint(runnerJointB,runnerRig,runnerJointB,hipY);hand=runnerPoint(runnerJointC,runnerRig,runnerJointC,hipY);shoulder=runnerPoint(runnerJointA,runnerRig,shoulder,hipY);
      }
      runnerBall(mesh,parts,shoulder,.077,c.jacket);runnerSegment(mesh,parts,shoulder,elbow,.075,c.jacket);
      runnerBall(mesh,parts,elbow,.063,c.sleeve);runnerSegment(mesh,parts,elbow,hand,.061,c.sleeve);
      runnerBall(mesh,parts,hand,.066,c.skin,.96,1.18,1);
    }
    if(!preview&&Number(model.invulnerable)>0){
      // A gentle colour pulse keeps the silhouette visible during protection.
      // Reduced motion retains a steady highlight instead of blinking.
      const flash=motion?.10+.12*(.5+.5*Math.cos((Number(time)||0)*TAU*2)):.12;
      const data=mesh.runnerBuffer||mesh.data,end=mesh.runnerBuffer?mesh.runnerCount:data.length;
      for(let i=first;i<end;i+=12){data[i+6]=blend(data[i+6],.86,flash);data[i+7]=blend(data[i+7],.91,flash);data[i+8]=blend(data[i+8],.87,flash);}
    }
  }

  function terrain(mesh,model,center){
    mesh.frame({});const range=320,cx=Math.round(center.x/75)*75,cz=Math.round(center.z/75)*75;
    const left=cx-range,right=cx+range,front=cz-range,back=cz+range,holes=[];
    for(const seg of model.segments||[])if((seg.kind==='descent'||seg.kind==='ascent')&&(!model.scenerySegmentVisible||model.scenerySegmentVisible(seg))){
      const a=model.poseAt(seg.startS),b=model.poseAt(seg.endS),corners=[];
      // A stairway has straight, cardinal edges. Cut its exact footprint rather
      // than dropping whole terrain tiles around it. A tiny wall overlap seals
      // rounding differences without putting ground over the walkable steps.
      for(const p of [a,b])for(const side of [-1,1])corners.push([p.x+Math.cos(p.heading)*side*5.24,p.z+Math.sin(p.heading)*side*5.24]);
      const hole={l:Math.min(...corners.map(p=>p[0])),r:Math.max(...corners.map(p=>p[0])),f:Math.min(...corners.map(p=>p[1])),b:Math.max(...corners.map(p=>p[1]))};
      if(hole.r>left&&hole.l<right&&hole.b>front&&hole.f<back)holes.push(hole);
    }
    const xs=[left,right],zs=[front,back];
    for(const h of holes){for(const x of [h.l,h.r])if(x>left&&x<right)xs.push(x);for(const z of [h.f,h.b])if(z>front&&z<back)zs.push(z);}
    const xCuts=[...new Set(xs)].sort((a,b)=>a-b),zCuts=[...new Set(zs)].sort((a,b)=>a-b),y=-.32;
    for(let i=0;i<xCuts.length-1;i++)for(let j=0;j<zCuts.length-1;j++){
      const x=xCuts[i],xx=xCuts[i+1],z=zCuts[j],zz=zCuts[j+1],mx=(x+xx)/2,mz=(z+zz)/2;
      if(xx-x<.0001||zz-z<.0001||holes.some(h=>mx>h.l&&mx<h.r&&mz>h.f&&mz<h.b))continue;
      mesh.quad([x,y,z],[xx,y,z],[xx,y,zz],[x,y,zz],[.61,.59,.50],[0,1,0]);
    }
  }

  const STREAMING=Object.freeze({fogOutside:215,fogInside:128,drawPadding:20,preparePadding:55,cacheRadius:260,cacheByteBudget:60*1024*1024,prefetchChunkBytes:3*1024*1024,itemRadius:230,chunkLength:32,chunksPerFrame:1,hazardsPerFrame:4});
  const CAMERA=Object.freeze({eyeEase:12,lookEase:5.5,maxYawSpeed:2.2,maxPitchSpeed:1.4,ambientEase:4,maxAmbientSpeed:1.25});
  const angleDifference=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
  function boundsDistance(bounds,eye){let square=0;for(let axis=0;axis<3;axis++){const d=Math.max(bounds.min[axis]-eye[axis],0,eye[axis]-bounds.max[axis]);square+=d*d;}return Math.sqrt(square);}
  function boundsIntersect(a,b){for(let axis=0;axis<3;axis++)if(a.max[axis]<b.min[axis]||b.max[axis]<a.min[axis])return false;return true;}
  function inFrustum(bounds,matrix){
    // Each clip plane is linear. Its farthest box corner tells whether all
    // eight corners are outside, without allocating/translating those corners.
    const lo=bounds.min,hi=bounds.max;
    for(let axis=0;axis<3;axis++)for(let side=-1;side<=1;side+=2){
      const a=matrix[3]+side*matrix[axis],b=matrix[7]+side*matrix[4+axis],c=matrix[11]+side*matrix[8+axis],d=matrix[15]+side*matrix[12+axis];
      if(a*(a<0?lo[0]:hi[0])+b*(b<0?lo[1]:hi[1])+c*(c<0?lo[2]:hi[2])+d<0)return false;
    }
    return true;
  }
  function segmentBounds(model,seg){
    const bounds={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};
    // Include the terminal side-street block at 79m before its mesh is uploaded.
    for(let i=0;i<=8;i++){const p=model.poseAt(seg.startS+seg.length*i/8);for(const [axis,value,padding]of [[0,p.x,82],[1,p.y,90],[2,p.z,82]]){bounds.min[axis]=Math.min(bounds.min[axis],value-(axis===1?2:padding));bounds.max[axis]=Math.max(bounds.max[axis],value+padding);}}
    return bounds;
  }

  class Renderer {
    constructor(canvas) {
      if(!canvas||typeof canvas.getContext!=='function')throw new Error('New York Rush requires a canvas.');
      const gl=canvas.getContext('webgl',{antialias:true,alpha:false,powerPreference:'high-performance'})||canvas.getContext('experimental-webgl',{antialias:true,alpha:false});
      if(!gl)throw new Error('WebGL is not available.');this.canvas=canvas;this.gl=gl;this.cache=new Map();this.hazardCache=new Map();this.landmarkCache=new Map();this.landmarkClearance=new Map();this.segmentMeta=new WeakMap();this.itemMeta=new WeakMap();this.pendingChunks=0;this.pendingHazards=0;this.disposed=false;this.eye=null;this.target=null;this.lastTime=null;this.width=1;this.height=1;
      this.adaptiveScale=1;this.qualitySamples=[];this.qualityAdjustmentCount=0;this.qualityFastWindows=0;this.gpuResolutionLimit=Math.min(4096,Number(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))||4096);
      this.materialGradients=!!(gl.getExtension('OES_standard_derivatives')&&gl.getExtension('EXT_shader_texture_lod'));
      // Derivatives from the unwrapped world coordinates keep tile seams from
      // selecting an atlas-wide mip level and creating dotted dark lines.
      const fragment=this.materialGradients?'#extension GL_OES_standard_derivatives : enable\n#extension GL_EXT_shader_texture_lod : enable\n#define NY_MATERIAL_GRADIENTS\n'+FRAGMENT:FRAGMENT;
      const v=shader(gl,gl.VERTEX_SHADER,VERTEX),f=shader(gl,gl.FRAGMENT_SHADER,fragment),program=gl.createProgram();gl.attachShader(program,v);gl.attachShader(program,f);gl.linkProgram(program);gl.deleteShader(v);gl.deleteShader(f);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('New York 3D program: '+gl.getProgramInfoLog(program));this.program=program;
      this.attributes={};for(const n of ['aPosition','aNormal','aColor','aUv'])this.attributes[n]=gl.getAttribLocation(program,n);this.uniforms={};for(const n of ['uMatrix','uInstance','uEye','uAtlas','uImportedAtlas','uBillboards','uFog','uLight','uIndoor','uFogEnd'])this.uniforms[n]=gl.getUniformLocation(program,n);const a=makeAtlas(gl);this.atlas=a.atlas;this.texture=a.texture;this.nativeAtlasCanvas=a.canvas;this.dynamic=gl.createBuffer();gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);this.resize(canvas.clientWidth||canvas.width||640,canvas.clientHeight||canvas.height||480,1);
      if(!this.materialGradients){gl.bindTexture(gl.TEXTURE_2D,this.texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);const aniso=gl.getExtension('EXT_texture_filter_anisotropic')||gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,1);}
      gl.useProgram(program);gl.uniformMatrix4fv(this.uniforms.uInstance,false,IDENTITY);
      this.makeBillboardTexture();Imported?.preload?.();this.loadImportedTexture();this.bindTextures();
    }
    makeBillboardTexture(){
      if(!SignArt)return;const gl=this.gl,canvas=document.createElement('canvas');canvas.width=2048;canvas.height=1024;this.billboardCanvas=canvas;this.billboardTexture=gl.createTexture();this.billboardRevision=-1;this.refreshBillboards();
    }
    refreshBillboards(){
      if(!SignArt||!this.billboardCanvas||this.billboardRevision===SignArt.revision)return;
      const gl=this.gl;Object.assign(this.atlas,SignArt.paintBillboards(this.billboardCanvas));gl.activeTexture(gl.TEXTURE0+2);gl.bindTexture(gl.TEXTURE_2D,this.billboardTexture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,this.billboardCanvas);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);this.billboardRevision=SignArt.revision;gl.activeTexture(gl.TEXTURE0);
    }
    loadImportedTexture(){
      if(!Imported?.textureDataUrl||typeof root.Image!=='function')return;
      const gl=this.gl,texture=gl.createTexture();this.importedTexture=texture;
      gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      const image=new root.Image();this.importedImage=image;
      image.onload=()=>{if(this.disposed)return;gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,this.materialGradients?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.texture);
        if(BuildingDetails?.paintMasonry?.(this.nativeAtlasCanvas,image)){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,this.nativeAtlasCanvas);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,this.materialGradients?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);this.photoMasonryReady=true;}
        this.importedTextureReady=true;this.textureDirty=true;this.importedImage=null;};
      image.onerror=()=>{this.importedImage=null;};image.src=Imported.textureDataUrl;
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.texture);
    }
    bindTextures(){
      const gl=this.gl;
      // Native lettering and painted city materials always share unit 0.
      // Imported photos have independent UVs and must remain on unit 1, even
      // while their image is loading or another draw changed the active unit.
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.texture);gl.uniform1i(this.uniforms.uAtlas,0);
      gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.importedTexture||this.texture);gl.uniform1i(this.uniforms.uImportedAtlas,1);gl.activeTexture(gl.TEXTURE0+2);gl.bindTexture(gl.TEXTURE_2D,this.billboardTexture||this.texture);gl.uniform1i(this.uniforms.uBillboards,2);gl.activeTexture(gl.TEXTURE0);
    }
    resize(width,height,dpr=1){if(this.disposed)return;this.width=Math.max(1,width);this.height=Math.max(1,height);this.requestedDpr=Number(dpr)||1;const resolution=renderResolution(this.width,this.height,this.requestedDpr,this.adaptiveScale,this.gpuResolutionLimit);this.resolution=resolution;if(this.canvas.width!==resolution.width)this.canvas.width=resolution.width;if(this.canvas.height!==resolution.height)this.canvas.height=resolution.height;this.gl.viewport(0,0,resolution.width,resolution.height);}
    sampleFrame(milliseconds,eligible=true){
      // Camera changes and newly generated chunks are one-off CPU costs. Only
      // settled, visible frames can trade a little sharpness for responsiveness.
      if(this.disposed||!eligible||this.stats?.builtChunks||this.stats?.builtHazards||!Number.isFinite(milliseconds)||milliseconds<4||milliseconds>120)return;
      this.qualitySamples.push(milliseconds);if(this.qualitySamples.length<RENDER_QUALITY.sampleFrames)return;
      this.averageFrameMs=this.qualitySamples.reduce((sum,ms)=>sum+ms,0)/this.qualitySamples.length;this.qualitySamples.length=0;
      let next=this.adaptiveScale;
      if(this.averageFrameMs>RENDER_QUALITY.slowFrameMs){next=Math.max(RENDER_QUALITY.minAdaptiveScale,this.adaptiveScale-.12);this.qualityFastWindows=0;}
      else if(this.averageFrameMs<RENDER_QUALITY.fastFrameMs){if(++this.qualityFastWindows>=3){next=Math.min(1,this.adaptiveScale+.06);this.qualityFastWindows=0;}}
      else this.qualityFastWindows=0;
      if(Math.abs(next-this.adaptiveScale)>.001){this.adaptiveScale=next;this.qualityAdjustmentCount++;this.resize(this.width,this.height,this.requestedDpr);}
    }
    get quality(){return {...this.resolution,cssWidth:this.width,cssHeight:this.height,requestedDpr:this.requestedDpr,adaptiveScale:this.adaptiveScale,averageFrameMs:this.averageFrameMs||0,adjustments:this.qualityAdjustmentCount,atlasWidth:this.nativeAtlasCanvas?.width||0,photoMasonryReady:!!this.photoMasonryReady,materialGradients:this.materialGradients};}
    upload(mesh){const gl=this.gl,b=gl.createBuffer(),data=new Float32Array(mesh.data),bounds={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};for(let i=0;i<data.length;i+=12)for(let axis=0;axis<3;axis++){bounds.min[axis]=Math.min(bounds.min[axis],data[i+axis]);bounds.max[axis]=Math.max(bounds.max[axis],data[i+axis]);}for(const instance of mesh.importedInstances||[])for(let axis=0;axis<3;axis++){bounds.min[axis]=Math.min(bounds.min[axis],instance.bounds.min[axis]);bounds.max[axis]=Math.max(bounds.max[axis],instance.bounds.max[axis]);}gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);return {buffer:b,count:data.length/12,bounds,bytes:data.byteLength,importedInstances:mesh.importedInstances||[]};}
    sharedImported(id){
      const cache=this.importedCache??=new Map();let block=cache.get(id);if(block)return block;if(!Imported?.SHAPES?.[id])return null;if(Imported.ready&&!Imported.ready()){Imported.preload?.();return null;}
      // All placed copies reference this one unmodified local-space asset.
      // Their translation and rotation are supplied as a uniform per draw.
      const mesh=new Mesh(this.atlas);Imported.draw(mesh,id,{});block={...this.upload(mesh),id};cache.set(id,block);this.stats.builtImported++;this.stats.staticBytes+=block.bytes;return block;
    }
    chunks(model,seg){
      let chunks=this.segmentMeta.get(seg);if(chunks)return chunks;
      const key=String(seg.id)+':'+seg.kind+':'+seg.startS+':'+seg.endS+':'+seg.x+':'+seg.z+':'+seg.turnAngle+':'+seg.district+':'+seg.y+':'+seg.heading+':'+seg.rise;
      chunks=[];const length=seg.kind==='street'?STREAMING.chunkLength:seg.length;
      for(let s=seg.startS,index=0;s<seg.endS-.00001;s+=length,index++){
        const end=Math.min(s+length,seg.endS),part=seg.kind==='street'?{...seg,startS:s,endS:end,length:end-s,original:seg}:seg;
        const bounds=segmentBounds(model,part);chunks.push({key:key+':'+index,part,segmentId:seg.id,kind:seg.kind,startS:s,endS:end,bounds,clearanceBounds:{min:bounds.min.slice(),max:bounds.max.slice()}});
      }
      if(['descent','station','tunnel','ascent'].includes(seg.kind)){
        const aboveModel={poseAt:(s,lateral=0)=>({...model.poseAt(s,lateral),y:0,kind:'street'})},original={...seg,kind:'street',y:0,rise:0,overheadKind:seg.kind};
        for(let s=seg.startS,index=0;s<seg.endS-.00001;s+=STREAMING.chunkLength,index++){
          const end=Math.min(s+STREAMING.chunkLength,seg.endS),part={...original,startS:s,endS:end,length:end-s,original,surfaceAbove:true};
          const bounds=segmentBounds(aboveModel,part);chunks.push({key:key+':above:'+index,part,segmentId:seg.id,kind:'surfaceAbove',startS:s,endS:end,bounds,clearanceBounds:{min:bounds.min.slice(),max:bounds.max.slice()}});
        }
      }
      this.segmentMeta.set(seg,chunks);return chunks;
    }
    cityChunks(model,road){
      const meta=this.cityMeta??=new Map();let chunks=meta.get(road.key);
      if(!chunks){
        // A positive synthetic distance keeps legacy facade helpers from
        // extending every city link behind its first endpoint. It has no
        // relationship to gameplay distance or travel direction.
        const original={...road,id:road.seed,kind:'street',startS:1000,endS:1000+road.length,cityRoad:true},surface=cityRoadModel(model,road);chunks=[];
        for(let s=1000,index=0;s<1000+road.length-.00001;s+=STREAMING.chunkLength,index++){
          const end=Math.min(s+STREAMING.chunkLength,1000+road.length),part={...original,startS:s,endS:end,length:end-s,original},bounds=segmentBounds(surface,part);
          chunks.push({key:road.key+':'+index,part,segmentId:road.key,kind:'street',startS:s,endS:end,bounds,clearanceBounds:{min:bounds.min.slice(),max:bounds.max.slice()}});
        }meta.set(road.key,chunks);
      }
      for(const chunk of chunks)chunk.cityRoad=road;return chunks;
    }
    cityJunctionChunk(node,portals){
      const meta=this.cityMeta??=new Map();let chunks=meta.get(node.key);
      if(!chunks){const r=node.radius||11,bounds={min:[node.x-r,-.3,node.z-r],max:[node.x+r,6,node.z+r]};chunks=[{key:node.key,part:{...node,cityJunction:true,kind:'intersection'},segmentId:node.key,kind:'intersection',startS:0,endS:0,bounds,clearanceBounds:{min:bounds.min.slice(),max:bounds.max.slice()}}];meta.set(node.key,chunks);}
      chunks[0].cityPortals=portals;return chunks[0];
    }
    prepareScenery(model,distance){
      if(this.sceneModel!==model){
        // Menu and round share the same fixed city. Keep its checked buffers;
        // active signatures below still reject changed subway openings.
        const sharedCity=typeof model.cityRoads==='function'&&typeof this.sceneModel?.cityRoads==='function';
        for(const [key,block]of this.cache)if(!sharedCity||!String(key).startsWith('road:')&&!String(key).startsWith('junction:')){this.gl.deleteBuffer(block.buffer);this.cache.delete(key);}
        for(const cache of [this.hazardCache,this.landmarkCache]){for(const block of cache.values())this.gl.deleteBuffer(block.buffer);cache.clear();}
        this.segmentMeta=new WeakMap();this.cityMeta=new Map();this.itemMeta=new WeakMap();this.landmarkClearance.clear();this.cacheDeferrals=new Map();this.sceneModel=model;this.scenerySnapshot=null;this.terrainKey=null;this.lifeStamp=null;this.lifeActors=[];this.lifeFrameKey=null;this.lifeData=null;this.eye=null;this.target=null;this.lastDistance=undefined;
      }
      const stamp=(model.geometryRevision||0)+':'+(model.routeRevision||0)+':'+Math.floor(distance/8);
      if(this.scenerySnapshot?.stamp===stamp)return;
      const visible=(model.segments||[]).filter(seg=>!model.scenerySegmentVisible||model.scenerySegmentVisible(seg)),corridors=[];
      for(const seg of visible){const token=[seg.id,seg.kind,seg.startS,seg.endS,seg.x,seg.y,seg.z,seg.heading,seg.turnAngle,seg.rise].join(',');for(const footprint of model.segmentFootprints?.(seg)||[])corridors.push({bounds:footprint.bounds,segmentId:seg.id,token});}
      const city=typeof model.cityRoads==='function'&&(model.segments||[]).some(seg=>seg.roadKey||seg.junctionKey),roads=city?model.cityRoads(model.pose,STREAMING.cacheRadius+45):[],junctions=city?model.cityJunctions(model.pose,STREAMING.cacheRadius+45):[];
      this.scenerySnapshot={stamp,visible,corridors,city,roads,junctions,portals:roads[0]?.portals||[],fallback:typeof model.segmentFootprints!=='function'?String(model.routeRevision||0):''};
      if(city){const keys=new Set([...roads,...junctions].map(item=>item.key));for(const key of this.cityMeta?.keys()||[])if(!keys.has(key))this.cityMeta.delete(key);}
    }
    scenerySignature(bounds,ownerId){
      const tokens=new Set();for(const corridor of this.scenerySnapshot.corridors)if(corridor.segmentId!==ownerId&&boundsIntersect(bounds,corridor.bounds))tokens.add(corridor.token+':'+(this.sceneModel?.sceneryLayoutDominates?.(corridor.segmentId,ownerId)?'D':'W'));
      return this.scenerySnapshot.fallback+':'+Array.from(tokens).join(';');
    }
    citySignature(bounds,key){
      // Openings are fixed for this scenery snapshot. Reuse their bounds and
      // each chunk's signature until geometry/direction/8m streaming changes.
      // Route-dominance signatures remain live because they depend on distance.
      const snapshot=this.scenerySnapshot,cache=snapshot.citySignatures??=new WeakMap(),old=cache.get(bounds);
      if(old?.key===key)return old.value;
      const openings=snapshot.portalSignatures??=snapshot.portals.map(portal=>({bounds:portalBounds(portal),token:[portal.key,portal.x,portal.z,portal.heading,portal.length,portal.rise].join(',')})),tokens=[];
      for(const opening of openings)if(boundsIntersect(bounds,opening.bounds))tokens.push(opening.token);
      tokens.sort();const value=key+':'+tokens.join(';');cache.set(bounds,{key,value});return value;
    }
    bind(buffer){const gl=this.gl,a=this.attributes;gl.bindBuffer(gl.ARRAY_BUFFER,buffer);for(const [name,size,offset] of [['aPosition',3,0],['aNormal',3,12],['aColor',4,24],['aUv',2,40]]){gl.enableVertexAttribArray(a[name]);gl.vertexAttribPointer(a[name],size,gl.FLOAT,false,48,offset);}}
    render(model,options={}){
      if(this.disposed||!model||typeof model.poseAt!=='function')return;const gl=this.gl,distance=Number(model.distance)||0,time=options.time===undefined?(Number(model.time)||0):options.time,preview=!!options.preview,p=model.pose||model.poseAt(distance,Number(model.lateral)||0),base=model.poseAt(distance),h=p.heading||0,forward=[Math.sin(h),0,-Math.cos(h)],right=[Math.cos(h),0,Math.sin(h)],aspect=this.width/this.height;
      this.refreshBillboards();this.textureDirty=false;this.stats={builtChunks:0,builtHazards:0,builtLandmarks:0,builtImported:0,staticBytes:0,dynamicBytes:0,drawnChunks:0,drawnHazards:0,drawnLandmarks:0,drawnImported:0,drawnPeople:0,drawnBirds:0,lifeVertices:0};
      this.prepareScenery(model,distance);
      const onStairs=base.kind==='descent'||base.kind==='ascent',look=model.poseAt(distance+(onStairs?8:aspect<.75?11:13)),indoor=['station','tunnel','descent','ascent'].includes(base.kind),jump=Number(model.jumpHeight)||0,back=onStairs?6.2:aspect<.8?clamp(6/aspect,8.6,13.5):7.4,cameraGround=model.poseAt(Math.max(0,distance-back)),eyeHeight=onStairs||cameraGround.kind==='descent'||cameraGround.kind==='ascent'?2.2:(aspect<.75?3.4:3.6),extension=Math.max(0,back-distance),lateral=(Number(model.lateral)||0)*.12,desiredEye=[cameraGround.x-Math.sin(cameraGround.heading)*extension+Math.cos(cameraGround.heading)*lateral,cameraGround.y+eyeHeight+Math.min(jump*.17,.30),cameraGround.z+Math.cos(cameraGround.heading)*extension+Math.sin(cameraGround.heading)*lateral],desiredTarget=[look.x+(p.x-base.x)*.05,look.y+1.16,look.z+(p.z-base.z)*.05];
      const resetCamera=!this.eye||!Number.isFinite(time)||this.lastDistance===undefined||Math.abs(distance-this.lastDistance)>30;
      if(resetCamera){this.eye=desiredEye;this.target=desiredTarget;}else{
        const dt=clamp(time-(this.lastTime||0),.001,.08),eyeEase=1-Math.exp(-dt*CAMERA.eyeEase),lookEase=1-Math.exp(-dt*CAMERA.lookEase),offset=sub(this.target,this.eye),yaw=Math.atan2(offset[0],-offset[2]),pitch=Math.atan2(offset[1],Math.hypot(offset[0],offset[2]));
        for(let i=0;i<3;i++)this.eye[i]+=(desiredEye[i]-this.eye[i])*eyeEase;
        const aim=sub(desiredTarget,this.eye),desiredYaw=Math.atan2(aim[0],-aim[2]),desiredPitch=Math.atan2(aim[1],Math.hypot(aim[0],aim[2])),nextYaw=yaw+clamp(angleDifference(desiredYaw,yaw)*lookEase,-CAMERA.maxYawSpeed*dt,CAMERA.maxYawSpeed*dt),nextPitch=pitch+clamp((desiredPitch-pitch)*lookEase,-CAMERA.maxPitchSpeed*dt,CAMERA.maxPitchSpeed*dt),range=Math.max(3,Math.hypot(...aim)),level=Math.cos(nextPitch)*range;
        // Branch previews may move when a late choice is changed. Smooth the
        // viewing angles independently of the runner's exact physical pose.
        this.target=[this.eye[0]+Math.sin(nextYaw)*level,this.eye[1]+Math.sin(nextPitch)*range,this.eye[2]-Math.cos(nextYaw)*level];
      }
      // The camera can still be on the stair when the runner reaches a hall,
      // or underground after the runner exits. Height gives both boundaries
      // one continuous blend; time damping also softens the changed eye height.
      const desiredIndoorWeight=smooth((.5-this.eye[1])/3),ambientDt=clamp(time-(this.lastTime??time),.001,.08);
      this.indoorWeight=resetCamera||!Number.isFinite(this.indoorWeight)?desiredIndoorWeight:this.indoorWeight+clamp((desiredIndoorWeight-this.indoorWeight)*(1-Math.exp(-ambientDt*CAMERA.ambientEase)),-CAMERA.maxAmbientSpeed*ambientDt,CAMERA.maxAmbientSpeed*ambientDt);
      const indoorWeight=this.indoorWeight;
      const leanDt=Number.isFinite(time)&&Number.isFinite(this.lastTime)?clamp(time-this.lastTime,0,.05):0,laneWidth=root.NYRushWorld?.LANE_WIDTH||2.4,targetLean=-clamp(((Number(model.lane??1)||0)-1)*laneWidth-(Number(model.lateral)||0),-.85,.85)*.085;
      if(preview||options.motion===false||resetCamera)this.runnerLean=0;
      else this.runnerLean=(this.runnerLean||0)+(targetLean-(this.runnerLean||0))*(1-Math.exp(-12*leanDt));
      this.lastTime=time;this.lastDistance=distance;const fog=[.67,.81,.91].map((v,i)=>v*(1-indoorWeight)+[.29,.37,.35][i]*indoorWeight),fogEnd=STREAMING.fogOutside*(1-indoorWeight)+STREAMING.fogInside*indoorWeight,projection=perspective((aspect<.8?68:64)*Math.PI/180,aspect,.25,650),matrix=multiply(projection,lookAt(this.eye,this.target)),preparedMatrix=multiply(projection,lookAt(desiredEye,desiredTarget));gl.clearColor(fog[0],fog[1],fog[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(this.program);gl.uniformMatrix4fv(this.uniforms.uMatrix,false,matrix);gl.uniform3fv(this.uniforms.uEye,this.eye);gl.uniform3fv(this.uniforms.uFog,fog);gl.uniform3f(this.uniforms.uLight,-.45,.82,.38);gl.uniform1f(this.uniforms.uIndoor,indoorWeight);gl.uniform1f(this.uniforms.uFogEnd,fogEnd);this.bindTextures();
      gl.uniformMatrix4fv(this.uniforms.uInstance,false,IDENTITY);
      {const key=Math.round(base.x/75)+':'+Math.round(base.z/75)+':'+this.scenerySnapshot.visible.filter(s=>s.kind==='descent'||s.kind==='ascent').map(s=>s.id+','+s.x+','+s.z+','+s.heading+','+s.endS).join(';');if(key!==this.terrainKey){if(this.terrain)gl.deleteBuffer(this.terrain.buffer);const ground=new Mesh(this.atlas);terrain(ground,model,base);this.terrain=this.upload(ground);this.terrainKey=key;}this.bind(this.terrain.buffer);gl.drawArrays(gl.TRIANGLES,0,this.terrain.count);}
      // Route distance alone cannot tell whether an old street is still in the
      // camera image after a turn. Keep and draw blocks by their world bounds.
      const active=new Map(),candidates=[],deferrals=this.cacheDeferrals??=new Map();let cacheBytes=[...this.cache.values()].reduce((sum,block)=>sum+block.bytes,0);
      const sources=[];
      if(this.scenerySnapshot.city){for(const road of this.scenerySnapshot.roads)sources.push(...this.cityChunks(model,road));for(const node of this.scenerySnapshot.junctions)sources.push(this.cityJunctionChunk(node,this.scenerySnapshot.portals));}
      for(const seg of model.segments||[]){if(this.scenerySnapshot.city&&['street','corner','intersection'].includes(seg.kind))continue;const segmentVisible=!model.scenerySegmentVisible||model.scenerySegmentVisible(seg);if(!segmentVisible&&['descent','ascent'].includes(seg.kind))continue;for(const chunk of this.chunks(model,seg)){
        if(this.scenerySnapshot.city&&chunk.part.surfaceAbove)continue;
        if(!segmentVisible&&!chunk.part.surfaceAbove)continue;
        if(chunk.part.surfaceAbove&&model.scenerySegmentVisible&&!model.scenerySegmentVisible(chunk.part.original))continue;
        sources.push(chunk);
      }}
      for(const chunk of sources){
        // Underground meshes never clip against road clearance. Applying the
        // moving route-dominance signature to them used to invalidate intact
        // walls and ceilings, briefly drawing zero vertices during a rebuild.
        const undergroundChunk=!chunk.part.surfaceAbove&&['descent','station','tunnel','ascent'].includes(chunk.kind);
        const block=this.cache.get(chunk.key),signature=chunk.cityRoad||chunk.part.cityJunction?this.citySignature(chunk.clearanceBounds,chunk.segmentId):undergroundChunk?'underground:'+chunk.key:this.scenerySignature(chunk.clearanceBounds,chunk.segmentId),bounds=(block?.clearanceSignature??chunk.bounds.signature)===signature?(block?.bounds||chunk.bounds):chunk.clearanceBounds,range=boundsDistance(bounds,this.eye);
        if(range>STREAMING.cacheRadius)continue;active.set(chunk.key,signature);
        const visible=range<=fogEnd+STREAMING.drawPadding&&inFrustum(bounds,matrix)||boundsDistance(bounds,desiredEye)<=fogEnd+STREAMING.drawPadding&&inFrustum(bounds,preparedMatrix);
        if((!block||block.clearanceSignature!==signature)&&range<=fogEnd+STREAMING.preparePadding){
          // Conservative architecture bounds span several neighboring lots.
          // Their nearest edge can be at the camera even for a road behind it.
          // Queue by the actual road centreline, not that misleading edge.
          let focus;
          if(chunk.cityRoad){const road=chunk.cityRoad,a=road.canonicalStart,s=(chunk.startS+chunk.endS)/2-1000;focus={x:a.x+Math.sin(a.heading)*s,z:a.z-Math.cos(a.heading)*s};}
          else if(chunk.part.cityJunction)focus=chunk.part;
          else focus=model.poseAt((chunk.startS+chunk.endS)/2);
          const dx=focus.x-this.eye[0],dz=focus.z-this.eye[2],behind=dx*forward[0]+dz*forward[2]<-15;
          candidates.push({...chunk,clearanceSignature:signature,visible,priority:Math.hypot(dx,dz)+(visible?0:500)+(behind?500:0)-(chunk.part.cityJunction?10:0)});
        }
      }
      for(const [key,block]of this.cache)if(!active.has(key)){gl.deleteBuffer(block.buffer);this.cache.delete(key);cacheBytes-=block.bytes;}
      for(const key of deferrals.keys())if(!active.has(key))deferrals.delete(key);
      candidates.sort((a,b)=>a.priority-b.priority);
      // Visible architecture always wins. An optional block behind the camera
      // is prepared only when its estimated upload fits the remaining reserve.
      // A budget eviction remains deferred until its bounds enter the view or
      // its route geometry changes, so a paused camera never rebuilds it again.
      const queued=candidates.filter(chunk=>chunk.visible||(deferrals.get(chunk.key)!==chunk.clearanceSignature&&cacheBytes+Math.max(0,(chunk.bounds.bytes||STREAMING.prefetchChunkBytes)-(this.cache.get(chunk.key)?.bytes||0))<=STREAMING.cacheByteBudget));
      for(const chunk of queued.slice(0,STREAMING.chunksPerFrame)){
        const mesh=new Mesh(this.atlas),seg=chunk.part;
        if(seg.cityJunction)cityIntersection(mesh,model,seg,chunk.cityPortals||[]);
        else if(chunk.cityRoad)street(mesh,cityRoadModel(model,chunk.cityRoad),seg);
        else if(seg.surfaceAbove){const aboveModel={poseAt:(s,lateral=0)=>({...model.poseAt(s,lateral),y:0,kind:'street'}),sceneryFootprintClear:model.sceneryFootprintClear?.bind(model),sceneryLayoutClear:model.sceneryLayoutClear?.bind(model)};street(mesh,aboveModel,seg);}
        else if(seg.kind==='descent'||seg.kind==='ascent')slope(mesh,model,seg);else if(seg.kind==='station'||seg.kind==='tunnel')underground(mesh,model,seg);else street(mesh,model,seg);
        const block={...this.upload(mesh),safeCount:mesh.safeCount,segmentId:chunk.segmentId,kind:chunk.kind,startS:chunk.startS,endS:chunk.endS,routeRevision:model.routeRevision||0,clearanceSignature:chunk.clearanceSignature};const previous=this.cache.get(chunk.key);if(previous)gl.deleteBuffer(previous.buffer);
        // Resolve the conservative estimate once. Reusing that real bound after
        // eviction prevents far chunks from being rebuilt on every frame.
        chunk.bounds.min=block.bounds.min;chunk.bounds.max=block.bounds.max;chunk.bounds.signature=chunk.clearanceSignature;chunk.bounds.bytes=block.bytes;
        this.cache.set(chunk.key,block);cacheBytes+=block.bytes-(previous?.bytes||0);deferrals.delete(chunk.key);this.stats.builtChunks++;this.stats.staticBytes+=block.bytes;
      }
      if(cacheBytes>STREAMING.cacheByteBudget){
        const direction=norm(sub(this.target,this.eye)),reserve=[...this.cache.entries()].filter(([,block])=>(boundsDistance(block.bounds,this.eye)>fogEnd+STREAMING.drawPadding||!inFrustum(block.bounds,matrix))&&(boundsDistance(block.bounds,desiredEye)>fogEnd+STREAMING.drawPadding||!inFrustum(block.bounds,preparedMatrix)));
        const score=block=>{const dx=(block.bounds.min[0]+block.bounds.max[0])/2-this.eye[0],dz=(block.bounds.min[2]+block.bounds.max[2])/2-this.eye[2];return boundsDistance(block.bounds,this.eye)+2*Math.max(0,-dx*direction[0]-dz*direction[2]);};
        reserve.sort((a,b)=>score(b[1])-score(a[1]));
        for(const [key,block]of reserve){if(cacheBytes<=STREAMING.cacheByteBudget)break;gl.deleteBuffer(block.buffer);this.cache.delete(key);cacheBytes-=block.bytes;deferrals.set(key,active.get(key));}
      }
      this.pendingChunks=Math.max(0,queued.length-this.stats.builtChunks);
      for(const [key,block]of this.cache){if(!active.has(key))continue;if(boundsDistance(block.bounds,this.eye)>fogEnd+STREAMING.drawPadding||!inFrustum(block.bounds,matrix))continue;const count=block.clearanceSignature===active.get(key)?block.count:(block.safeCount||0);if(!count)continue;this.bind(block.buffer);gl.drawArrays(gl.TRIANGLES,0,count);this.stats.drawnChunks++;}
      for(const [key,block]of this.cache){if(block.clearanceSignature!==active.get(key))continue;for(const instance of block.importedInstances||[]){if(boundsDistance(instance.bounds,this.eye)>fogEnd+STREAMING.drawPadding||!inFrustum(instance.bounds,matrix))continue;const shared=this.sharedImported(instance.id);if(!shared)continue;gl.uniformMatrix4fv(this.uniforms.uInstance,false,instance.matrix);this.bind(shared.buffer);gl.drawArrays(gl.TRIANGLES,0,shared.count);this.stats.drawnImported++;}}
      gl.uniformMatrix4fv(this.uniforms.uInstance,false,IDENTITY);
      for(const [key,block]of this.cache)if(!active.has(key)){gl.deleteBuffer(block.buffer);this.cache.delete(key);}
      if(Landmarks){
        let landmarkPending=0;const landmarkFog=500*(1-indoorWeight)+fogEnd*indoorWeight;
        gl.uniform1f(this.uniforms.uFogEnd,landmarkFog);
        for(const site of LANDMARK_SITES){
          const shape=Landmarks.SHAPES[site.id];if(!shape)continue;
          const box=shape.footprint,radius=Math.hypot(shape.width,shape.depth)/2+.5;
          const estimate={min:[site.x-radius,site.y+box.bottom,site.z-radius],max:[site.x+radius,site.y+box.top,site.z+radius]};
          const old=this.landmarkCache.get(site.id),range=boundsDistance(old?.bounds||estimate,this.eye);
          if(range>480){if(old){gl.deleteBuffer(old.buffer);this.landmarkCache.delete(site.id);}continue;}
          const signature=this.scenerySignature(estimate,null);let clear=this.landmarkClearance.get(site.id);if(!clear||clear.signature!==signature||clear.model!==model){clear={model,signature,allowed:!model.sceneryFootprintClear||model.sceneryFootprintClear(site,box,null)};this.landmarkClearance.set(site.id,clear);}
          if(!clear.allowed){if(old){gl.deleteBuffer(old.buffer);this.landmarkCache.delete(site.id);}continue;}
          let block=old;
          if(!block&&range<=480){
            if(this.stats.builtLandmarks>=1){landmarkPending++;continue;}
            const landmark=new Mesh(this.atlas);Landmarks.draw(landmark,site.id,site);block={...this.upload(landmark),id:site.id};this.landmarkCache.set(site.id,block);this.stats.builtLandmarks++;this.stats.staticBytes+=block.bytes;
          }
          if(block&&range<=landmarkFog+STREAMING.drawPadding&&inFrustum(block.bounds,matrix)){this.bind(block.buffer);gl.drawArrays(gl.TRIANGLES,0,block.count);this.stats.drawnLandmarks++;}
        }
        this.pendingChunks+=landmarkPending;
        gl.uniform1f(this.uniforms.uFogEnd,fogEnd);
      }
      const mesh=new Mesh(this.atlas),hazardActive=new Set(),hazardCandidates=[];
      for(const item of model.items||[]){
        if(item.hit||model.sceneryItemVisible&&!model.sceneryItemVisible(item))continue;let meta=this.itemMeta.get(item);
        if(!meta){const ip=model.poseAt(item.s,(item.lane-1)*2.4),bounds={min:[ip.x-3,ip.y-.2,ip.z-3],max:[ip.x+3,ip.y+3,ip.z+3]};meta={ip,bounds,key:item.id+':'+item.type+':'+item.s+':'+item.lane+':'+ip.x+':'+ip.y+':'+ip.z};this.itemMeta.set(item,meta);}
        const {ip,bounds,key}=meta,range=boundsDistance(bounds,this.eye);
        if(range>Math.min(STREAMING.itemRadius,fogEnd+STREAMING.preparePadding))continue;
        const visible=range<=fogEnd+STREAMING.drawPadding&&inFrustum(bounds,matrix);
        if(item.type==='star'){if(visible)star(mesh,ip,options.motion===false?0:time,Number(item.id)||item.s);continue;}
        hazardActive.add(key);const block=this.hazardCache.get(key);
        if(!block)hazardCandidates.push({item,meta,priority:range+(visible?0:300)});
      }
      hazardCandidates.sort((a,b)=>a.priority-b.priority);
      for(const {item,meta}of hazardCandidates.slice(0,STREAMING.hazardsPerFrame)){
        const hazardMesh=new Mesh(this.atlas);hazard(hazardMesh,meta.ip,item.type,time,Number(item.id)||item.s);const block={...this.upload(hazardMesh),itemId:item.id};this.hazardCache.set(meta.key,block);this.stats.builtHazards++;this.stats.staticBytes+=block.bytes;
      }
      this.pendingHazards=Math.max(0,hazardCandidates.length-this.stats.builtHazards);
      for(const [key,block]of this.hazardCache){if(!hazardActive.has(key)){gl.deleteBuffer(block.buffer);this.hazardCache.delete(key);continue;}if(boundsDistance(block.bounds,this.eye)>fogEnd+STREAMING.drawPadding||!inFrustum(block.bounds,matrix))continue;this.bind(block.buffer);gl.drawArrays(gl.TRIANGLES,0,block.count);this.stats.drawnHazards++;}
      runFeedback(mesh,model,p,options);
      // Keep the runner's transformed vertices in one fixed CPU/GPU buffer.
      // Only pose coordinates change; no geometry or large arrays are rebuilt.
      if(!this.runnerMesh){
        const floatCount=runnerParts().floatCount;this.runnerMesh=new Mesh(this.atlas);this.runnerMesh.runnerBuffer=new Float32Array(floatCount);this.runnerUpload=this.runnerMesh.runnerBuffer.subarray(0,floatCount);this.runnerBuffer=gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER,this.runnerBuffer);gl.bufferData(gl.ARRAY_BUFFER,typeof gl.bufferSubData==='function'?floatCount*4:this.runnerMesh.runnerBuffer,gl.DYNAMIC_DRAW);
      }
      // Original ground-contact shadow stays in the main mesh, outside the rig.
      mesh.frame(p);const shadowRadius=Math.max(.26,.45-Math.max(0,Number(model.jumpHeight)||0)*.05);
      mesh.disk(.07,.021,.08,shadowRadius*1.38,.49,[.31,.34,.34]);
      mesh.disk(.035,.023,.04,shadowRadius*1.12,.40,[.23,.27,.28]);
      mesh.disk(0,.025,0,shadowRadius*.80,.29,[.15,.19,.21]);
      this.runnerMesh.runnerLean=this.runnerLean;
      runner(this.runnerMesh,p,model,time,preview,options.motion!==false);
      const mainCount=mesh.data.length/12;
      let lifeData=null;
      if(CityLife&&this.scenerySnapshot.city&&indoorWeight<.15&&options.cityLife!==false){
        // Anchors are bounded by the same physical city and entrance revision.
        // Only their small animated poses change each frame; no city buffers,
        // gameplay objects or persistent crowd history are added.
        const stamp=this.scenerySnapshot.stamp+':'+base.kind+':'+Math.floor(base.y);
        if(this.lifeStamp!==stamp){this.lifeActors=CityLife.plan(model,time,{position:base,radius:110,limit:12,pigeons:4});this.lifeStamp=stamp;}
        const visible=this.lifeActors.filter(actor=>{const q=CityLife.poseAt(actor,time),top=actor.type==='pigeon'?.6:1.9,bounds={min:[q.x-.45,q.y-.05,q.z-.45],max:[q.x+.45,q.y+top,q.z+.45]};return boundsDistance(bounds,this.eye)<=110&&inFrustum(bounds,matrix);});
        // Secondary sidewalk animation refreshes at 30 Hz. Keep one small CPU
        // triangle array between frames instead of rebuilding every coat, hand
        // and bird at the runner's full frame rate.
        const frameKey=stamp+':'+Math.floor(Math.max(0,Number(time)||0)*30)+':'+visible.map(actor=>actor.id).join(',');
        if(this.lifeFrameKey!==frameKey){const actorsMesh=new Mesh(this.atlas);CityLife.draw(actorsMesh,visible,time);this.lifeData=new Float32Array(actorsMesh.data);this.lifeFrameKey=frameKey;}
        lifeData=this.lifeData;this.stats.lifeVertices=lifeData.length/12;
        this.stats.drawnPeople=visible.filter(actor=>actor.type==='person').length;this.stats.drawnBirds=visible.filter(actor=>actor.type==='pigeon').length;
      }
      const dynamicData=new Float32Array(mesh.data.length+(lifeData?.length||0));dynamicData.set(mesh.data);if(lifeData)dynamicData.set(lifeData,mesh.data.length);this.stats.dynamicBytes=dynamicData.byteLength;gl.bindBuffer(gl.ARRAY_BUFFER,this.dynamic);gl.bufferData(gl.ARRAY_BUFFER,dynamicData,gl.DYNAMIC_DRAW);this.bind(this.dynamic);gl.drawArrays(gl.TRIANGLES,0,mainCount);
      if(this.stats.lifeVertices){gl.uniform1f(this.uniforms.uFogEnd,Math.min(fogEnd,110));gl.drawArrays(gl.TRIANGLES,mainCount,this.stats.lifeVertices);gl.uniform1f(this.uniforms.uFogEnd,fogEnd);}
      gl.bindBuffer(gl.ARRAY_BUFFER,this.runnerBuffer);if(typeof gl.bufferSubData==='function')gl.bufferSubData(gl.ARRAY_BUFFER,0,this.runnerUpload);else gl.bufferData(gl.ARRAY_BUFFER,this.runnerUpload,gl.DYNAMIC_DRAW);this.bind(this.runnerBuffer);gl.drawArrays(gl.TRIANGLES,0,this.runnerMesh.runnerCount/12);this.stats.dynamicBytes+=this.runnerMesh.runnerBuffer.byteLength;
    }
    dispose(){if(this.disposed)return;const gl=this.gl;for(const b of this.cache.values())gl.deleteBuffer(b.buffer);this.cache.clear();for(const b of this.hazardCache.values())gl.deleteBuffer(b.buffer);this.hazardCache.clear();for(const b of this.landmarkCache.values())gl.deleteBuffer(b.buffer);this.landmarkCache.clear();for(const b of this.importedCache?.values()||[])gl.deleteBuffer(b.buffer);this.importedCache?.clear();this.landmarkClearance.clear();this.segmentMeta=new WeakMap();this.cityMeta?.clear();this.scenerySnapshot=null;this.nativeAtlasCanvas=null;this.billboardCanvas=null;this.lifeStamp=null;this.lifeActors=[];this.lifeFrameKey=null;this.lifeData=null;this.itemMeta=new WeakMap();if(this.terrain)gl.deleteBuffer(this.terrain.buffer);gl.deleteBuffer(this.dynamic);if(this.runnerBuffer)gl.deleteBuffer(this.runnerBuffer);this.runnerBuffer=null;this.runnerMesh=null;this.runnerUpload=null;this.runnerLean=0;gl.deleteTexture(this.texture);if(this.billboardTexture)gl.deleteTexture(this.billboardTexture);this.billboardTexture=null;if(this.importedImage)this.importedImage.onload=this.importedImage.onerror=null;this.importedImage=null;if(this.importedTexture)gl.deleteTexture(this.importedTexture);gl.deleteProgram(this.program);this.disposed=true;const lose=typeof gl.getExtension==='function'&&gl.getExtension('WEBGL_lose_context');if(lose&&typeof lose.loseContext==='function')lose.loseContext();}
  }
  const api={Renderer,STREAMING,MATERIALS,RENDER_QUALITY,renderResolution,runnerPose,RUNNER_GAIT,LANDMARK_SITES};if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.NYRush3D=api;
})(typeof globalThis!=='undefined'?globalThis:this);
