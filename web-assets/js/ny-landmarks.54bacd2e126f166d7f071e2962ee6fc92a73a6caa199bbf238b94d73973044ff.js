/* Manhattan landmarks: static, hand-built architecture for the offline city. */
(function (root) {
  'use strict';

  const STONE = [0.80, 0.76, 0.63], PALE = [0.88, 0.85, 0.72];
  const GLASS = [0.18, 0.31, 0.36], STEEL = [0.77, 0.82, 0.82];
  const DARK = [0.15, 0.23, 0.27], BRONZE = [0.44, 0.37, 0.22];
  const shade = (c, f) => c.map((v, i) => i < 3 ? v * f : v);
  const footprint = (left, right, front, back, top) => Object.freeze({left, right, front, back, bottom: -.20, top});
  // Bounds contain cornices, window relief and the complete spire. Runtime
  // clearance and streaming use the same local coordinates as the geometry.
  const SHAPES = Object.freeze({
    empire: Object.freeze({label: 'Empire State Building', width: 15.6, depth: 18.6, height: 100, footprint: footprint(-7.8, 7.8, -9.3, 9.3, 100)}),
    chrysler: Object.freeze({label: 'Chrysler Building', width: 13.5, depth: 15.5, height: 88, footprint: footprint(-6.75, 6.75, -7.75, 7.75, 88)}),
    flatiron: Object.freeze({label: 'Flatiron Building', width: 13.3, depth: 20.8, height: 42.4, footprint: footprint(-6.65, 6.65, -10.8, 10.0, 42.4)})
  });

  function rectangle(mesh, side, extent, u, y, w, h, col, offset = .012) {
    const e = extent + offset;
    if (side === 0) mesh.quad([u-w/2,y,-e],[u-w/2,y+h,-e],[u+w/2,y+h,-e],[u+w/2,y,-e],col,[0,0,-1]);
    if (side === 1) mesh.quad([e,y,u-w/2],[e,y+h,u-w/2],[e,y+h,u+w/2],[e,y,u+w/2],col,[1,0,0]);
    if (side === 2) mesh.quad([u+w/2,y,e],[u+w/2,y+h,e],[u-w/2,y+h,e],[u-w/2,y,e],col,[0,0,1]);
    if (side === 3) mesh.quad([-e,y,u+w/2],[-e,y+h,u+w/2],[-e,y+h,u-w/2],[-e,y,u-w/2],col,[-1,0,0]);
  }

  function windowedTier(mesh, y, height, width, depth, col, options = {}) {
    mesh.material('stone'); mesh.box(0, y, 0, width, height, depth, col);
    const pitch = options.pitch || 2.7, first = options.first || .65;
    for (let side = 0; side < 4; side++) {
      const span = side % 2 ? depth : width, extent = (side % 2 ? width : depth) / 2;
      const count = Math.max(2, Math.floor((span-1.15) / 1.5)), gap = (span-1.35) / count;
      // Continuous stone piers give the Empire State its strong vertical lines.
      mesh.material('stone');
      for (let j = 0; j <= count; j++) rectangle(mesh, side, extent, -span/2+.68+j*gap, y+.20, .12, height-.35, shade(col, 1.11), .027);
      for (let yy = y+first; yy+1.4 < y+height-.16; yy += pitch) {
        for (let j = 0; j < count; j++) {
          const u = -span/2+.68+(j+.5)*gap;
          mesh.material('glass'); rectangle(mesh, side, extent, u, yy, gap-.32, 1.62, options.glass || GLASS, .032);
          mesh.material('metal'); rectangle(mesh, side, extent, u, yy+.78, gap-.32, .042, shade(col,.59), .037);
        }
      }
    }
    mesh.material('stone');
    mesh.box(0, y+height-.17, 0, width+.13, .17, depth+.13, shade(col,.91));
  }

  function empire(mesh) {
    mesh.material('stone'); mesh.box(0, -.20, 0, 15.6, .43, 18.6, shade(STONE,.76));
    // The broad base narrows in repeated Manhattan zoning setbacks, then rises
    // as a slender shaft into the observation shoulders and broadcast mast.
    windowedTier(mesh,.16,11.84,15,18,STONE,{first:3.0});
    windowedTier(mesh,12,12,13.4,16.2,STONE);
    windowedTier(mesh,24,25,10.7,12.7,STONE);
    windowedTier(mesh,49,24,8.35,10.25,PALE);
    windowedTier(mesh,73,8.8,6.25,7.75,PALE,{pitch:2.4});
    mesh.material('stone'); mesh.box(0,81.8,0,7.0,.65,8.5,shade(PALE,.79));
    windowedTier(mesh,82.45,3.2,5.9,7.35,PALE,{pitch:2.4,first:.45});
    mesh.material('stone'); mesh.box(0,85.65,0,6.6,.50,8.0,shade(PALE,1.05));
    // Observation railings sit on all four shoulders, rather than a blank cap.
    mesh.material('metal');
    for (let side=0;side<4;side++) {
      const span=side%2?7.65:6.25, extent=(side%2?6.25:7.65)/2;
      rectangle(mesh,side,extent,0,86.16,span,.075,DARK,.02);
      for(let u=-span/2+.15;u<span/2;u+=.52) rectangle(mesh,side,extent,u,86.10,.035,.52,DARK,.024);
      rectangle(mesh,side,extent,0,86.60,span,.07,DARK,.02);
    }
    mesh.material('stone'); mesh.box(0,86.16,0,3.7,2.1,4.1,shade(PALE,.96));
    mesh.box(0,88.26,0,2.65,1.05,3.0,shade(PALE,.86));
    mesh.material('metal'); mesh.cylinder([0,89.31,0],[0,93.7,0],1.08,STEEL,12,.57);
    mesh.cylinder([0,93.7,0],[0,97.2,0],.56,shade(STEEL,1.07),10,.27);
    mesh.cylinder([0,97.2,0],[0,100,0],.23,shade(STEEL,1.12),8,.035);
    for (const yy of [90.1,91.1,92.1,93.3]) mesh.cylinder([0,yy,0],[0,yy+.075,0],1.12-(yy-90.1)*.11,DARK,12);
    // Bronze Art Deco entrances and tall display windows occupy every face.
    for(let side=0;side<4;side++) {
      const extent=(side%2?15:18)/2,span=side%2?18:15;
      mesh.material('metal'); rectangle(mesh,side,extent,0,.24,2.0,2.8,BRONZE,.05);
      mesh.material('glass'); rectangle(mesh,side,extent,0,.44,1.60,2.34,GLASS,.06);
      for(const u of [-span*.31,span*.31]) rectangle(mesh,side,extent,u,.47,2.2,2.16,GLASS,.035);
      mesh.material('stone'); rectangle(mesh,side,extent,0,3.08,3.35,.36,PALE,.07);
      mesh.material('metal'); rectangle(mesh,side,extent,0,.46,.06,2.3,BRONZE,.065);
    }
  }

  function facePoint(a, b, u, y, offset = 0) {
    const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
    return [a[0]+dx*u+dz/length*offset, y, a[1]+dz*u-dx/length*offset];
  }
  function faceNormal(a,b){const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);return [dz/length,0,-dx/length];}
  function polygonPrism(mesh, ring, y, height, col) {
    for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length];
      mesh.quad([b[0],y,b[1]],[a[0],y,a[1]],[a[0],y+height,a[1]],[b[0],y+height,b[1]],col,faceNormal(a,b));
      mesh.tri([0,y+height,0],[b[0],y+height,b[1]],[a[0],y+height,a[1]],col,[0,1,0]);
      mesh.tri([0,y,0],[a[0],y,a[1]],[b[0],y,b[1]],col,[0,-1,0]);
    }
  }

  function steelCrown(mesh, y, radius, depth, rise, index) {
    const q=.64,r=radius,d=depth/2;
    const ring=[[-r*q,-d],[r*q,-d],[r,-d*q],[r,d*q],[r*q,d],[-r*q,d],[-r,d*q],[-r,-d*q]];
    const col=shade(STEEL,1.04-index*.014),line=[.92,.95,.94];
    // Each octagonal layer has four rounded steel arches, diagonal shoulders
    // and the characteristic radiating triangular windows under its rim.
    mesh.material('metal');
    for(let face=0;face<ring.length;face++){
      const a=ring[face],b=ring[(face+1)%ring.length],n=faceNormal(a,b),main=face%2===0,peak=rise*(main?1:.55);
      const upper=u=>y+peak*Math.sin(Math.PI*u);
      for(let j=0;j<8;j++){
        const u=j/8,v=(j+1)/8,ta=facePoint(a,b,u,upper(u)),tb=facePoint(a,b,v,upper(v));
        mesh.quad(facePoint(a,b,v,y),facePoint(a,b,u,y),ta,tb,col,n);
        mesh.tri([0,y+rise,0],tb,ta,shade(col,.95));
        mesh.quad(facePoint(a,b,v,upper(v)-.11,.016),facePoint(a,b,u,upper(u)-.11,.016),facePoint(a,b,u,upper(u),.017),facePoint(a,b,v,upper(v),.017),line,n);
      }
      if(main){
        mesh.material('glass');
        for(const u of [.17,.33,.5,.67,.83]){
          const spread=.038,yy=y+peak*(.25+.13*Math.sin(Math.PI*u));
          // Narrow triangles radiate toward the top of the rounded arch.
          mesh.tri(facePoint(a,b,u-spread,yy,.027),facePoint(a,b,u+spread,yy,.027),facePoint(a,b,u+(u-.5)*.08,upper(u)-.30,.027),DARK,n);
        }
        mesh.material('metal');
      }
    }
  }

  function chrysler(mesh) {
    const brick=[.77,.76,.65],ledge=[.87,.84,.70];
    mesh.material('stone'); mesh.box(0,-.20,0,13.5,.43,15.5,shade(brick,.8));
    windowedTier(mesh,.16,13.84,13.0,15.0,brick,{first:3.0});
    windowedTier(mesh,14,10,11.6,13.2,brick);
    windowedTier(mesh,24,23,9.5,11.6,brick);
    windowedTier(mesh,47,11,8.5,10.5,ledge,{pitch:2.5});
    mesh.material('stone'); mesh.box(0,58,0,9.1,.55,11.1,shade(ledge,.8));
    windowedTier(mesh,58.55,3.45,7.6,9.5,ledge,{pitch:2.4,first:.55});
    // Stylized stainless-steel eagle gargoyles mark the shaft's shoulders.
    mesh.material('metal');
    for(const sx of [-1,1])for(const sz of [-1,1]){
      const x=sx*4.02,z=sz*4.90;
      mesh.box(x,58.75,z,.36,.48,.42,STEEL);
      mesh.tri([x-sx*.18,59.15,z-sz*.2],[x+sx*.49,59.05,z+sz*.52],[x+sx*.16,59.47,z+sz*.05],shade(STEEL,1.13));
      mesh.tri([x+sx*.18,59.15,z-sz*.2],[x+sx*.16,59.47,z+sz*.05],[x+sx*.49,59.05,z+sz*.52],STEEL);
    }
    steelCrown(mesh,62,4.25,10.45,4.25,0);
    steelCrown(mesh,65.45,3.7,8.8,3.75,1);
    steelCrown(mesh,68.45,3.10,7.25,3.35,2);
    steelCrown(mesh,71.10,2.47,5.8,2.80,3);
    steelCrown(mesh,73.35,1.85,4.25,2.25,4);
    steelCrown(mesh,75.10,1.25,2.75,1.80,5);
    steelCrown(mesh,76.45,.72,1.60,1.30,6);
    mesh.material('metal'); mesh.cylinder([0,77.7,0],[0,81.0,0],.47,shade(STEEL,1.08),10,.22);
    mesh.cylinder([0,81.0,0],[0,88,0],.21,shade(STEEL,1.12),8,.018);
    for(let side=0;side<4;side++){
      const extent=(side%2?13:15)/2;
      mesh.material('metal'); rectangle(mesh,side,extent,0,.23,2.1,2.68,DARK,.06);
      mesh.material('glass'); rectangle(mesh,side,extent,0,.37,1.68,2.3,GLASS,.075);
      mesh.material('metal'); rectangle(mesh,side,extent,0,.38,.08,2.32,BRONZE,.08);
      mesh.material('stone'); rectangle(mesh,side,extent,0,2.96,3.15,.28,ledge,.055);
    }
  }

  const FLAT_RING = [[-.42,-10.40],[.42,-10.40],[6.4,9.6],[-6.4,9.6]];
  const scaledRing = f => FLAT_RING.map(p=>[p[0]*f,p[1]*f]);
  function edgeRectangle(mesh,a,b,u,y,w,h,col,offset=.014){
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]),half=w/length/2;
    mesh.quad(facePoint(a,b,u+half,y,offset),facePoint(a,b,u-half,y,offset),facePoint(a,b,u-half,y+h,offset),facePoint(a,b,u+half,y+h,offset),col,faceNormal(a,b));
  }
  function flatiron(mesh) {
    const body=[.84,.80,.66],trim=[.91,.87,.73];
    mesh.material('stone');polygonPrism(mesh,scaledRing(1.02),-.20,.46,shade(body,.76));
    polygonPrism(mesh,FLAT_RING,.16,40.8,body);
    // The actual wedge footprint creates two long angled window walls, a wide
    // rear elevation and a narrow windowed nose facing the avenue junction.
    for(let edge=0;edge<FLAT_RING.length;edge++){
      const a=FLAT_RING[edge],b=FLAT_RING[(edge+1)%FLAT_RING.length],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
      const cols=Math.max(1,Math.floor((length-.30)/1.65)),pitch=length/cols;
      mesh.material('stone');
      for(let j=1;j<cols;j++)edgeRectangle(mesh,a,b,j/cols,3.20,.13,36.5,trim,.025);
      for(let floor=0;floor<16;floor++){
        const y=3.38+floor*2.27,top=floor>=14;
        for(let j=0;j<cols;j++){
          const u=(j+.5)/cols,ww=Math.min(1.12,pitch-.25);
          mesh.material('stone');edgeRectangle(mesh,a,b,u,y,ww+.13,1.62,trim,.031);
          mesh.material('glass');edgeRectangle(mesh,a,b,u,y+.09,ww-.14,1.40,GLASS,.043);
          mesh.material('stone');edgeRectangle(mesh,a,b,u,y+.77,ww-.12,.045,body,.047);
          if(top)edgeRectangle(mesh,a,b,u,y+1.49,ww+.22,.095,shade(trim,.89),.051);
        }
      }
      // Broad glazing and recessed doors also wrap around the rear frontage.
      for(let j=0;j<cols;j++){
        const u=(j+.5)/cols,ww=Math.min(1.35,pitch-.18);
        mesh.material('glass');edgeRectangle(mesh,a,b,u,.38,ww,2.25,shade(GLASS,1.06),.036);
        mesh.material('metal');edgeRectangle(mesh,a,b,u,.40,.055,2.25,BRONZE,.041);
      }
      mesh.material('stone');edgeRectangle(mesh,a,b,.5,2.75,length,.18,trim,.045);
    }
    mesh.material('stone');
    for(const y of [3.0,9.95,19.02,28.10,35.12])polygonPrism(mesh,scaledRing(1.01),y,.19,shade(trim,.94));
    polygonPrism(mesh,scaledRing(1.015),39.95,.20,shade(body,.75));
    polygonPrism(mesh,scaledRing(1.028),40.15,.30,trim);
    polygonPrism(mesh,scaledRing(1.035),40.45,.24,shade(trim,.84));
    polygonPrism(mesh,scaledRing(1.035),40.93,.28,trim);
    polygonPrism(mesh,scaledRing(1.01),41.21,.99,shade(body,.95));
    polygonPrism(mesh,scaledRing(1.03),42.2,.20,trim);
    // Small projecting cornice brackets repeat around the triangular perimeter.
    for(let edge=0;edge<FLAT_RING.length;edge++){
      const a=FLAT_RING[edge],b=FLAT_RING[(edge+1)%FLAT_RING.length],count=Math.max(1,Math.floor(Math.hypot(b[0]-a[0],b[1]-a[1])/1.05));
      for(let j=0;j<count;j++)edgeRectangle(mesh,a,b,(j+.5)/count,40.70,.18,.23,trim,.09);
    }
  }

  const MODELS = {empire, chrysler, flatiron};
  function draw(mesh, id, p) {
    const model=MODELS[id]; if(!model)return false;
    mesh.frame(p || {x:0,y:0,z:0,heading:0}); model(mesh); mesh.material(null); return true;
  }
  const api=Object.freeze({draw, SHAPES});
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.NYLandmarks=api;
})(typeof globalThis!=='undefined'?globalThis:this);
