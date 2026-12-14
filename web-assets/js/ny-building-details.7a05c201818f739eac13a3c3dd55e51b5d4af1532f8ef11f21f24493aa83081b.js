/* Original, batched Manhattan facades. Uses the renderer's existing material atlas. */
(function (root) {
  'use strict';
  const hash=n=>{let a=(Math.floor(n*1009)^0x59371)>>>0;a^=a<<13;a^=a>>>17;a^=a<<5;return(a>>>0)/4294967296;};
  const identityHash=n=>{let a=(Math.floor(n*1009)^0x75e14789)>>>0;a=Math.imul(a^(a>>>16),0x7feb352d);a=Math.imul(a^(a>>>15),0x846ca68b);return((a^(a>>>16))>>>0)/4294967296;};
  const shade=(c,k)=>c.map((v,i)=>i<3?v*k:v),mix=(a,b,k)=>a.map((v,i)=>v*(1-k)+b[i]*k);
  const IRON=[.14,.18,.18],DARK=[.075,.105,.115],SILL=[.69,.66,.58];
  const PALETTES=Object.freeze({
    chelsea:Object.freeze([[.53,.28,.21],[.64,.36,.25],[.46,.29,.24],[.66,.44,.33]]),
    soho:Object.freeze([[.78,.76,.68],[.54,.62,.57],[.69,.69,.65],[.78,.70,.60]]),
    midtown:Object.freeze([[.69,.64,.53],[.56,.38,.29],[.75,.72,.64],[.55,.51,.44]])
  });
  const SHOPS=Object.freeze({chelsea:['COFFEE','BOOKS','RECORDS','LAUNDRY','DELI','PIZZA','BARBER','GALLERY','BAKERY'],soho:['BOUTIQUE','GALLERY','RECORDS','BOOKS','COFFEE','BARBER','BAKERY','PIZZA'],midtown:['DELI','PIZZA','NEWS','COFFEE','LAUNDRY','BARBER','BAKERY','BOOKS']});
  const SHOP_COLORS=Object.freeze({COFFEE:[.19,.31,.30],BAKERY:[.48,.23,.19],PIZZA:[.49,.18,.14],BOOKS:[.19,.32,.24],GALLERY:[.22,.25,.26],DELI:[.18,.35,.26],NEWS:[.23,.30,.34],BOUTIQUE:[.34,.25,.33],RECORDS:[.24,.23,.34],LAUNDRY:[.20,.37,.43],BARBER:[.43,.23,.22]});
  const shopKey=(area,seed,index)=>{const keys=SHOPS[area]||SHOPS.midtown;return keys[(Math.floor(identityHash(seed+72)*keys.length)+index)%keys.length];};
  const material=(mesh,name)=>mesh.material?.(name);
  const finite=(n,fallback)=>Number.isFinite(n)?n:fallback;

  function paintMasonry(nativeCanvas,importedImage) {
    // Reuse two opaque surface photographs from the already bundled, credited
    // model atlas. Grayscale detail is multiplied by the native facade colours;
    // the imported texture and the native lettering tiles remain untouched.
    const sourceWidth=importedImage?.naturalWidth||importedImage?.width||0,sourceHeight=importedImage?.naturalHeight||importedImage?.height||0;
    if(!nativeCanvas||nativeCanvas.width<512||nativeCanvas.height<1792||sourceWidth<2048||sourceHeight<512)return false;
    const document=nativeCanvas.ownerDocument||root.document,create=()=>{
      if(document?.createElement){const tile=document.createElement('canvas');tile.width=tile.height=248;return tile;}
      return typeof root.OffscreenCanvas==='function'?new root.OffscreenCanvas(248,248):null;
    };
    const prepared=[];
    try {
      for(const spec of [{source:2,target:0,tone:.86,contrast:.74},{source:15,target:1,tone:.93,contrast:.47}]){
        const tile=create(),ctx=tile?.getContext('2d',{willReadFrequently:true});if(!ctx)return false;
        const x=(spec.source%8)*256+4,y=Math.floor(spec.source/8)*256+4;
        ctx.drawImage(importedImage,x,y,248,248,0,0,248,248);
        const pixels=ctx.getImageData(0,0,248,248),data=pixels.data;let sum=0,count=0;
        for(let i=0;i<data.length;i+=4)if(data[i+3]>127){sum+=data[i]*.2126+data[i+1]*.7152+data[i+2]*.0722;count++;}
        if(!count)return false;
        const mean=Math.max(1,sum/count);
        for(let i=0;i<data.length;i+=4){
          const luminance=data[i]*.2126+data[i+1]*.7152+data[i+2]*.0722;
          const normalized=data[i+3]>127?Math.max(.48,Math.min(1,spec.tone+spec.contrast*(luminance/mean-1))):spec.tone;
          const value=Math.round(normalized*255);data[i]=data[i+1]=data[i+2]=value;data[i+3]=255;
        }
        ctx.putImageData(pixels,0,0);prepared.push({tile,target:spec.target});
      }
    }catch(error){return false;}
    // Prepare both photographs before changing the destination. The 4px gutters
    // wrap all four edges and corners, keeping filtered repeats inside this tile.
    const ctx=nativeCanvas.getContext('2d');if(!ctx)return false;
    for(const {tile,target} of prepared){
      const x=target*256,y=1536;
      ctx.drawImage(tile,x+4,y+4);
      ctx.drawImage(tile,244,0,4,248,x,y+4,4,248);
      ctx.drawImage(tile,0,0,4,248,x+252,y+4,4,248);
      ctx.drawImage(tile,0,244,248,4,x+4,y,248,4);
      ctx.drawImage(tile,0,0,248,4,x+4,y+252,248,4);
      ctx.drawImage(tile,244,244,4,4,x,y,4,4);
      ctx.drawImage(tile,0,244,4,4,x+252,y,4,4);
      ctx.drawImage(tile,244,0,4,4,x,y+252,4,4);
      ctx.drawImage(tile,0,0,4,4,x+252,y+252,4,4);
    }
    return true;
  }

  function profile(district,seed,depth=11.86,height=18.5) {
    if(district&&typeof district==='object'){const o=district;district=o.district;seed=finite(o.seed,0);depth=finite(o.depth,11.86);height=finite(o.height,finite(o.floors,6)*2.6+2.9);}
    seed=finite(seed,0);
    const area=PALETTES[district]?district:'midtown',r=hash(seed+118),kind=area==='chelsea'?(r<.47?'brownstone':'tenement'):area==='soho'?(r<.76?'castiron':'loft'):r<.26?'artdeco':r<.60?'limestone':r<.82?'tenement':'modern';
    const palette={brownstone:[[.47,.29,.22],[.55,.35,.25],[.59,.40,.29]],tenement:PALETTES[area],castiron:PALETTES.soho,loft:[[.49,.31,.23],[.59,.37,.26],[.44,.32,.28]],artdeco:[[.69,.68,.60],[.70,.65,.53],[.62,.64,.58]],limestone:[[.73,.71,.62],[.70,.65,.55],[.65,.64,.56]],modern:[[.48,.57,.58],[.60,.64,.61],[.49,.53,.51]]}[kind],wall=palette[Math.floor(hash(seed+41)*palette.length)],cast=kind==='castiron',brick=kind==='tenement'||kind==='loft',brown=kind==='brownstone',modern=kind==='modern',trim=modern?[.26,.34,.35]:cast?shade(wall,1.1):brown?shade(wall,1.15):brick?SILL:shade(wall,1.1);
    return {district:area,kind,wall,wallColor:wall,trim,trimColor:trim,
      fireEscapes:['brownstone','tenement','castiron','loft'].includes(kind),material:brick?'brick':'stone',bays:Math.max(2,Math.min(4,Math.floor(depth/2.35))),
      windowHeight:cast||modern?1.99:brown?1.87:brick?1.79:1.84,
      windowRatio:modern?.83:cast?.76:brown?.60:brick?.59:.67,
      bayWindow:brown||kind==='limestone'&&hash(seed+208)>.56,
      shopColor:brown?[.27,.20,.16]:modern?[.17,.24,.25]:area==='chelsea'?(r>.5?[.25,.33,.28]:[.40,.22,.18]):area==='soho'?(r>.5?[.24,.29,.29]:[.33,.30,.28]):(r>.5?[.27,.35,.31]:[.30,.27,.23]),
      curtain:area==='soho'?[.48,.52,.49]:[.48,.44,.36]};
  }

  // Facade coordinates are metres out from the old wall, height, and frontage.
  // A skin in front of the old flat windows has actual openings: glass sits
  // behind its jambs. The .31m inset still conceals the former projecting sills.
  function surface(mesh,front,facing) {
    const p=(out,y,z)=>[front+facing*out,y,z],n=[facing,0,0];
    const face=(out,y,z,w,h,c)=>mesh.quad(p(out,y,z-w/2),p(out,y,z+w/2),p(out,y+h,z+w/2),p(out,y+h,z-w/2),c,n);
    const top=(out,back,y,z,w,c)=>mesh.quad(p(back,y,z-w/2),p(out,y,z-w/2),p(out,y,z+w/2),p(back,y,z+w/2),c,[0,1,0]);
    const pier=(out,back,y,z,w,h,c)=>{face(out,y,z,w,h,c);for(const s of [-1,1])mesh.quad(p(out,y,z+s*w/2),p(back,y,z+s*w/2),p(back,y+h,z+s*w/2),p(out,y+h,z+s*w/2),shade(c,.85),[0,0,s]);};
    const band=(out,back,y,z,w,h,c)=>{face(out,y,z,w,h,c);top(out,back,y+h,z,w,shade(c,1.06));mesh.quad(p(out,y,z-w/2),p(back,y,z-w/2),p(back,y,z+w/2),p(out,y,z+w/2),shade(c,.70),[0,-1,0]);};
    return {p,face,top,pier,band};
  }

  function window(mesh,s,z,y,w,h,look,seed,upper=false) {
    const {p,face,top}=s,front=.43,inside=.326,glass=.329,frame=.353,jamb=shade(look.wall,.64);
    // Side and head reveals produce their own light and shadow when viewed obliquely.
    material(mesh,look.material);
    if(!upper)for(const q of [-1,1])mesh.quad(p(front,y,z+q*w/2),p(inside,y,z+q*w/2),p(inside,y+h,z+q*w/2),p(front,y+h,z+q*w/2),jamb,[0,0,-q]);
    if(!upper)mesh.quad(p(front,y+h,z-w/2),p(front,y+h,z+w/2),p(inside,y+h,z+w/2),p(inside,y+h,z-w/2),shade(jamb,.78),[0,-1,0]);
    const lit=hash(seed+17)>.84,glassColor=lit?[.41,.37,.27,.035]:look.kind==='modern'?mix([.12,.245,.285],[.24,.35,.385],hash(seed+11)):mix([.115,.18,.205],[.22,.29,.31],hash(seed+11));
    material(mesh,'glass');face(glass,y+.025,z,w-.045,h-.045,glassColor);
    if(!upper){
      // Unequal blinds and subdued diagonal reflections break up identical panes.
      material(mesh,null);
      if(hash(seed+27)>.55){const closed=hash(seed+32),cw=w*(closed>.78?.88:.29),cz=closed>.78?z:z+(hash(seed+38)>.5?1:-1)*(w-cw)/2;face(glass+.003,y+h*(closed>.78?.20:.08),cz,cw,h*(closed>.78?.76:.85),shade(look.curtain,.84+closed*.26));}
      else mesh.tri(p(glass+.004,y+h-.06,z-w/2+.04),p(glass+.004,y+h-.06,z+w/2-.04),p(glass+.004,y+h*.22,z-w/2+.04),shade(glassColor,1.15),[s.facing||1,0,0]);
    }
    material(mesh,look.kind==='castiron'?'metal':'wood');
    const frameColor=look.kind==='castiron'?shade(look.trim,.69):IRON;
    if(!upper)face(frame,y+.025,z,.041,h-.045,frameColor);
    face(frame+.002,y+h*.47,z,w-.04,.05,frameColor);
    material(mesh,'stone');face(.485,y-.072,z,w+.15,.09,look.trim);if(!upper)top(.485,.315,y+.018,z,w+.15,shade(look.trim,1.04));
    // Thin raised lintels and iron spandrels make brick and cast-iron buildings distinct.
    if(!upper){material(mesh,look.kind==='castiron'||look.kind==='modern'?'metal':'stone');face(.449,y+h+.036,z,w+.10,.10,shade(look.trim,look.kind==='castiron'?.83:1));}
  }

  function arch(mesh,s,z,bottom,spring,radius,look,out=.51,thickness=.13) {
    // A real curved stone ring with radial joints and an inset inner reveal.
    // Its seven individual voussoirs have oblique faces, not a flat arch decal.
    material(mesh,'stone');const inner=radius-thickness,segments=7;
    for(let i=0;i<segments;i++){
      const a=i*Math.PI/segments+.012,b=(i+1)*Math.PI/segments-.012,at=(r,t,o=out)=>s.p(o,spring+Math.sin(t)*r,z+Math.cos(t)*r);
      mesh.quad(at(inner,a),at(radius,a),at(radius,b),at(inner,b),shade(look.trim,i%2?.94:1.04),[s.facing,0,0]);
      mesh.quad(at(inner,a),at(inner,b),at(inner,b,.335),at(inner,a,.335),shade(look.trim,.58));
    }
    for(const q of [-1,1])s.pier(out,.334,bottom,z+q*(radius-thickness/2),thickness,spring-bottom,shade(look.trim,.93));
    s.band(out+.035,out-.01,spring+radius-.11,z,.16,.18,shade(look.trim,1.12));
  }

  function bayWindow(mesh,s,z,y,w,h,look,seed) {
    // Three glazed facets project from the recess as a shallow polygonal bay.
    // Leave the fire-escape side free; projection fits inside the old canopy.
    const points=[[-w/2,.43],[-w*.31,.91],[w*.31,.91],[w/2,.43]],bottom=y-.095,top=y+h+.115;
    material(mesh,'stone');
    for(let i=0;i<3;i++){
      const [za,oa]=points[i],[zb,ob]=points[i+1],dz=zb-za,dd=ob-oa,n=[s.facing*dz/Math.hypot(dz,dd),0,-dd/Math.hypot(dz,dd)];
      mesh.quad(s.p(oa,bottom,z+za),s.p(ob,bottom,z+zb),s.p(ob,bottom+.14,z+zb),s.p(oa,bottom+.14,z+za),look.trim,n);
      mesh.quad(s.p(oa,top-.12,z+za),s.p(ob,top-.12,z+zb),s.p(ob,top,z+zb),s.p(oa,top,z+za),shade(look.trim,.91),n);
      material(mesh,'glass');mesh.quad(s.p(oa+.004,y+.06,z+za),s.p(ob+.004,y+.06,z+zb),s.p(ob+.004,y+h-.035,z+zb),s.p(oa+.004,y+h-.035,z+za),mix([.17,.23,.235],[.27,.33,.30],hash(seed+i*17)),n);
      material(mesh,'wood');mesh.quad(s.p(oa+.016,y+h*.5,z+za),s.p(ob+.016,y+h*.5,z+zb),s.p(ob+.016,y+h*.5+.055,z+zb),s.p(oa+.016,y+h*.5+.055,z+za),shade(look.trim,.67),n);
      material(mesh,'stone');mesh.quad(s.p(.32,bottom,z+za),s.p(.32,bottom,z+zb),s.p(ob,bottom,z+zb),s.p(oa,bottom,z+za),shade(look.trim,.63),[0,-1,0]);
      mesh.quad(s.p(.32,top,z+za),s.p(oa,top,z+za),s.p(ob,top,z+zb),s.p(.32,top,z+zb),shade(look.trim,1.05),[0,1,0]);
    }
    material(mesh,'wood');for(const [dz,out] of points)s.pier(out+.021,out-.01,y+.04,z+dz,.044,h-.06,shade(look.trim,.71));
  }

  function architecturalDetails(mesh,s,depth,height,floors,look,seed,spacing,w) {
    if(look.bayWindow){const z=-depth/2+spacing*.5;for(let fl=0;fl<Math.min(3,floors);fl++)bayWindow(mesh,s,z,3.32+fl*2.6,w,look.windowHeight,look,seed+fl*31);}
    if(look.kind==='brownstone'){
      // Row-house rusticated ground floor, arched raised doorway and carved heads.
      material(mesh,'stone');for(const y of [.33,.68,1.03,1.38,1.73,2.08])for(const z of [-depth/2+.26,depth/2-.26])s.band(.495,.43,y,z,.34,.045,shade(look.trim,.79));
      if(hash(seed+24)>.18)arch(mesh,s,-depth*.37,.83,2.04,.59,look,.50,.13);
      for(let fl=1;fl<floors;fl++)for(let j=1;j<look.bays;j++){const z=-depth/2+(j+.5)*spacing,y=3.32+fl*2.6+look.windowHeight;material(mesh,'stone');s.band(.52,.43,y+.03,z,w+.17,.11,look.trim);if(fl<4)s.band(.47,.43,y+.14,z,w+.28,.055,shade(look.trim,.90));}
    }else if(look.kind==='tenement'||look.kind==='loft'){
      // Pediment lintels and terracotta reliefs differ from the iron loft frontage.
      const floor=Math.max(0,floors-1),y=3.32+floor*2.6+look.windowHeight+.055;
      material(mesh,'stone');for(let j=0;j<look.bays;j++){const z=-depth/2+(j+.5)*spacing;s.band(.51,.43,y,z,w+.12,.10,look.trim);mesh.tri(s.p(.505,y+.11,z-w*.46),s.p(.505,y+.11,z+w*.46),s.p(.505,y+.38,z),shade(look.trim,1.08),[s.facing,0,0]);}
      for(let j=1;j<look.bays;j++){const z=-depth/2+j*spacing;s.face(.47,height-.70,z,.24,.26,shade(look.trim,.89));s.face(.485,height-.655,z,.13,.17,shade(look.trim,1.08));}
    }else if(look.kind==='castiron'){
      // Segmented arched caps and bracket pairs echo SoHo's cast-iron lofts.
      for(let j=0;j<look.bays;j++){const z=-depth/2+(j+.5)*spacing,y=3.32+Math.max(0,floors-1)*2.6+look.windowHeight-.13;arch(mesh,s,z,y-.01,y,w*.49+.08,look,.48,.085);}
      material(mesh,'metal');for(let j=0;j<=look.bays;j++){const z=-depth/2+j*spacing;for(const q of [-1,1])s.pier(.53,.43,height-.58,z+q*.105,.08,.26,shade(look.trim,.86));}
    }else if(look.kind==='artdeco'){
      // Full-height grouped ribs terminate at staggered crowns with chevrons.
      material(mesh,'stone');for(let j=0;j<=look.bays;j++){const z=-depth/2+j*spacing,central=Math.abs(z)<depth*.2,top=height+(central?1.10:.67);for(const q of [-1,1])s.pier(.52,.43,3.15,z+q*.10,.055,top-3.15,shade(look.trim,q>0?1.08:.90));s.band(.565,.43,top-.13,z,.28,.13,look.trim);}
      for(let j=0;j<look.bays;j++){const z=-depth/2+(j+.5)*spacing;material(mesh,'metal');mesh.tri(s.p(.486,height-.62,z-w*.36),s.p(.486,height-.26,z),s.p(.486,height-.62,z+w*.36),[.48,.40,.245],[s.facing,0,0]);material(mesh,'stone');s.face(.50,height+.05,z,w*.7,.19,shade(look.trim,.87));}
    }else if(look.kind==='limestone'){
      material(mesh,'stone');for(const z of [-depth/2+.13,depth/2-.13]){for(let y=3.20;y<height-.6;y+=.65){if(y<12)s.pier(.485,.43,y,z,.26,.29,shade(look.trim,.95));else s.face(.485,y,z,.26,.29,shade(look.trim,.95));}}
      for(let j=0;j<look.bays;j++){const z=-depth/2+(j+.5)*spacing,y=3.32+look.windowHeight+.075;s.band(.55,.43,y,z,w+.21,.115,look.trim);mesh.tri(s.p(.545,y+.115,z-w*.47),s.p(.545,y+.115,z+w*.47),s.p(.545,y+.36,z),shade(look.trim,1.09),[s.facing,0,0]);}
    }else if(look.kind==='modern'){
      material(mesh,'metal');for(let fl=0;fl<floors;fl++){const y=3.32+fl*2.6-.18;s.band(.47,.43,y,0,depth,.12,[.20,.28,.29]);}
      for(let j=1;j<look.bays;j++){const z=-depth/2+j*spacing;s.pier(.46,.43,3.13,z,.055,height-3.20,[.35,.43,.44]);}
      s.band(.57,.43,height-.19,0,depth+.1,.20,[.24,.31,.32]);
    }
    if(['tenement','loft'].includes(look.kind)&&hash(seed+147)>.35){
      // Window air conditioners are small modelled boxes with louvres, underside
      // brackets and a darker front grill, kept off the fire-escape bay.
      for(let fl=0;fl<Math.min(floors,6);fl+=2){const z=-depth/2+spacing*(look.bays>2?1.5:.5),y=3.40+fl*2.6;material(mesh,'metal');s.pier(.75,.35,y,z,.66,.32,[.47,.49,.45]);s.face(.758,y+.035,z,.54,.25,[.22,.28,.28]);for(let j=0;j<4;j++)s.face(.765,y+.057+j*.05,z,.53,.014,[.54,.55,.49]);s.top(.75,.35,y+.32,z,.66,[.61,.62,.56]);for(const q of [-1,1])mesh.tri(s.p(.36,y-.14,z+q*.25),s.p(.70,y,z+q*.25),s.p(.36,y,z+q*.25),IRON,[0,0,q]);}
    }
    if(look.kind==='limestone'){
      // A low central rooftop pediment has a thick cap and a recessed roundel.
      material(mesh,'stone');const half=Math.min(depth*.24,2.3),base=height+.61,apex=base+.68;
      mesh.tri(s.p(.51,base,-half),s.p(.51,base,half),s.p(.51,apex,0),shade(look.trim,1.02),[s.facing,0,0]);
      mesh.quad(s.p(.51,base,-half),s.p(.36,base,-half),s.p(.36,apex,0),s.p(.51,apex,0),shade(look.trim,.81));
      mesh.quad(s.p(.51,apex,0),s.p(.36,apex,0),s.p(.36,base,half),s.p(.51,base,half),shade(look.trim,.90));
      material(mesh,'metal');s.face(.515,base+.16,0,.20,.20,shade(look.trim,.49));
    }
  }

  function rooftop(mesh,s,front,side,width,depth,height,look,seed) {
    if(!['brownstone','tenement','loft'].includes(look.kind))return;
    const x=front+side*Math.min(width*.28,1.9),z=-depth*.34,y=height+.39;
    material(mesh,'brick');mesh.box(x,y,z,.67,1.05,.80,shade(look.wall,.83));
    material(mesh,'stone');mesh.box(x,y+.98,z,.80,.12,.92,shade(look.trim,.87));
    material(mesh,'metal');mesh.box(x,y+1.10,z,.35,.07,.42,DARK);
    material(mesh,'brick');mesh.box(x+side*.92,y,z+.24,.47,.70,.55,shade(look.wall,.94));material(mesh,'stone');mesh.box(x+side*.92,y+.65,z+.24,.59,.10,.65,shade(look.trim,.84));
  }

  function cornice(mesh,s,depth,height,look,seed) {
    if(look.kind==='modern'){
      material(mesh,'metal');s.band(.48,.31,height-.10,0,depth+.10,.18,shade(look.trim,.93));s.band(.43,.31,height+.08,0,depth,.32,shade(look.wall,.93));s.band(.51,.31,height+.40,0,depth+.06,.08,look.trim);return;
    }
    material(mesh,look.kind==='castiron'?'metal':'stone');
    s.band(.51,.30,height-.30,0,depth+.06,.14,shade(look.trim,.78));
    s.band(.59,.31,height-.16,0,depth+.15,.16,look.trim);
    s.band(.49,.32,height,0,depth+.10,.12,shade(look.trim,.95));
    material(mesh,look.material);s.band(.43,.32,height+.12,0,depth,.38,shade(look.wall,.94));
    material(mesh,'stone');s.band(.50,.31,height+.50,0,depth+.11,.085,shade(look.trim,1.04));
    // A few corbels give the crown a visible rhythm without rows of tiny bricks.
    if(look.kind==='castiron'||hash(seed+29)>.66){const count=Math.max(3,Math.min(7,Math.floor(depth/1.6)));for(let j=0;j<count;j++)s.pier(.535,.42,height-.46,-depth/2+depth*(j+.5)/count,.17,.19,shade(look.trim,.92));}
    if(['brownstone','limestone','tenement'].includes(look.kind)){material(mesh,'stone');const count=Math.min(12,Math.floor(depth/.68));for(let j=0;j<count;j++)s.band(.58,.43,height-.06,-depth/2+depth*(j+.5)/count,.19,.11,shade(look.trim,.88));}
    if(look.kind==='brownstone'){material(mesh,'stone');s.band(.49,.40,height+.61,0,depth*.58,.13,look.trim);s.band(.46,.40,height+.74,0,depth*.27,.12,shade(look.trim,.94));}
  }

  function shopDisplay(mesh,s,z,width,key,seed) {
    // Displays occupy the shallow inset between the glazing (.34m) and the
    // masonry frame (.47m), never the pavement side of the shop wall.
    const w=Math.max(.35,Math.min(width-.10,1.45)),half=w/2;
    const block=(out,y,z,w,h,depth,c)=>{s.pier(out,out-depth,y,z,w,h,c);s.top(out,out-depth,y+h,z,w,shade(c,1.08));};
    const warm=['COFFEE','BAKERY','PIZZA','DELI'].includes(key);
    material(mesh,null);s.face(.349,.72,z,w,1.04,warm?[.33,.245,.145,.28]:[.245,.285,.28,.10]);
    if(key==='COFFEE'){
      material(mesh,'wood');block(.397,.84,z,w,.08,.046,[.34,.24,.16]);
      material(mesh,null);block(.402,.94,z-half*.49,.15,.23,.061,[.88,.82,.66]);s.face(.405,1.06,z-half*.49,.17,.047,[.29,.43,.39]);
      block(.392,.94,z+half*.30,.30,.30,.045,[.30,.34,.33]);s.face(.399,1.00,z+half*.30,.20,.087,[.57,.66,.62]);
      s.face(.409,.975,z+half*.30,.11,.031,[.72,.46,.20,.20]);
      for(const dz of [-.055,.055])s.face(.403,1.325,z+half*.30+dz,.035,.075,[.70,.72,.64]);
      // One visible hanging pendant and a bright warm disk above the counter.
      material(mesh,'metal');s.face(.365,1.77,z,.035,.10,IRON);mesh.tri(s.p(.383,1.77,z-.19),s.p(.383,1.77,z+.19),s.p(.383,1.88,z),[.35,.30,.23],[s.facing,0,0]);material(mesh,null);s.face(.386,1.744,z,.26,.026,[.96,.69,.32,.62]);
    }else if(key==='BAKERY'||key==='PIZZA'){
      material(mesh,'wood');s.band(.395,.346,.84,z,w,.085,[.47,.32,.19]);
      material(mesh,null);for(let j=0;j<3;j++){const dz=z-half*.68+j*half*.68;
        if(key==='PIZZA'){mesh.tri(s.p(.399,1.01,dz-.12),s.p(.399,1.01,dz+.12),s.p(.399,1.31,dz),[.92,.67,.26],[s.facing,0,0]);s.face(.403,1.015,dz,.24,.042,[.70,.34,.13]);s.face(.406,1.11,dz,.057,.050,[.70,.24,.15]);}
        else{block(.399,.95,dz,.21,.12,.037,[.77,.48,.22]);s.face(.407,1.032,dz,.12,.022,[.96,.75,.40]);}
      }
      s.face(.383,1.52,z,w*.73,.10,[.76,.65,.43,.16]);
    }else if(key==='RECORDS'){
      // A record store has full-size vinyl discs and album sleeves, not the
      // same restaurant window recoloured. These sit outside the opaque pane.
      material(mesh,'wood');s.band(.397,.346,.84,z,w,.073,[.27,.24,.23]);
      material(mesh,null);
      const count=w>.90?3:2,step=w/count;
      for(let j=0;j<count;j++){
        const zz=z-w/2+step*(j+.5),r=Math.min(.145,step*.40),yy=1.22+j%2*.10;
        s.face(.397,.94,zz,step*.80,.50,[[.69,.34,.28],[.29,.44,.43],[.60,.49,.27]][j%3]);
        for(let i=0;i<12;i++){const a=i*Math.PI/6,b=(i+1)*Math.PI/6;mesh.tri(s.p(.407,yy,zz),s.p(.407,yy+Math.sin(a)*r,zz+Math.cos(a)*r),s.p(.407,yy+Math.sin(b)*r,zz+Math.cos(b)*r),[.075,.085,.09],[s.facing,0,0]);}
        s.face(.411,yy-.026,zz,.052,.052,[.85,.63,.35]);
      }
      s.face(.402,1.66,z,w*.82,.05,[.90,.75,.53]);
    }else if(key==='LAUNDRY'){
      const count=2,step=w/count;
      for(let j=0;j<count;j++){
        const zz=z-w/2+step*(j+.5),r=Math.min(.132,step*.37),yy=1.14;
        material(mesh,'metal');block(.401,.86,zz,step*.89,.52,.055,[.64,.69,.67]);
        material(mesh,null);s.face(.409,1.27,zz-step*.24,.085,.046,[.19,.32,.34]);s.face(.409,1.27,zz+step*.18,.055,.046,[.71,.30,.19]);
        for(let i=0;i<8;i++){const a=i*Math.PI/4,b=(i+1)*Math.PI/4,p=(angle,rr)=>s.p(.415,yy+Math.sin(angle)*rr,zz+Math.cos(angle)*rr);mesh.quad(p(a,r),p(b,r),p(b,r*.76),p(a,r*.76),[.82,.84,.77],[s.facing,0,0]);mesh.tri(s.p(.414,yy,zz),p(a,r*.75),p(b,r*.75),[.16,.29,.32],[s.facing,0,0]);}
      }
      material(mesh,null);s.face(.4,1.65,z,w*.77,.068,[.84,.86,.72]);
    }else if(key==='BARBER'){
      // Mirror, chair back, seat and footrest form one readable salon station.
      material(mesh,null);s.face(.387,1.19,z,w*.48,.50,[.52,.62,.62]);s.face(.402,1.12,z,w*.54,.062,[.80,.77,.66]);
      block(.407,.91,z,w*.30,.19,.06,[.57,.25,.21]);s.face(.414,.89,z,w*.39,.063,[.22,.25,.24]);
      s.face(.410,.78,z,w*.05,.15,[.65,.67,.61]);s.face(.413,.745,z,w*.34,.04,[.65,.67,.61]);
      for(const dz of [-w*.24,w*.24])s.face(.408,.98,z+dz,w*.07,.033,[.68,.69,.63]);
    }else if(key==='BOOKS'||key==='NEWS'){
      material(mesh,'wood');s.band(.395,.346,.83,z,w,.065,[.37,.29,.20]);
      material(mesh,null);const colors=[[.59,.28,.20],[.30,.43,.39],[.65,.55,.31],[.35,.38,.52]];
      for(let j=0;j<4;j++){const dz=z-half*.70+j*w*.23,height=.24+hash(seed+j*41)*.22;block(.405,.92,dz,w*.16,height,.035,colors[j]);s.face(.410,1.005,dz,w*.115,.021,[.82,.77,.59]);}
      s.face(.375,1.55,z,w*.71,.076,[.70,.66,.47,.10]);
    }else if(key==='GALLERY'||key==='BOUTIQUE'){
      material(mesh,'wood');s.band(.397,.346,.85,z,w*.86,.83,[.46,.38,.27]);material(mesh,null);s.face(.403,.90,z,w*.79,.72,[.86,.79,.62]);
      mesh.tri(s.p(.409,.92,z-w*.35),s.p(.409,.92,z+w*.33),s.p(.409,1.51,z+w*.13),[.24,.40,.43],[s.facing,0,0]);mesh.tri(s.p(.413,1.16,z-w*.32),s.p(.413,1.54,z-w*.28),s.p(.413,1.45,z+w*.19),[.63,.28,.23],[s.facing,0,0]);
    }else{
      material(mesh,'wood');s.band(.395,.346,.84,z,w,.08,[.35,.30,.20]);material(mesh,null);
      for(let j=0;j<3;j++)block(.407,.96,z-half*.7+j*half*.7,w*.19,.18,.035,j===1?[.74,.53,.18]:[.42,.58,.29]);
    }
    // A small OPEN light appears on its own plane, distinct from the transom.
    if(typeof mesh.sign==='function'&&hash(seed+19)>.42)mesh.sign('OPEN',s.p(.415,0,0)[0],1.82,z,Math.min(.60,w*.55),.12,s.facing);
  }

  function shopIcon(mesh,s,z,key,color) {
    // Three-dimensional icons stay below the canvas, above head height and
    // inside its footprint; no new poles or props obstruct the pavement.
    const out=.86,back=.79,y=2.015;
    material(mesh,'metal');s.pier(out,back,y+.23,z,.028,.12,IRON);
    material(mesh,null);
    if(key==='COFFEE'){
      s.pier(out,back,y,z,.29,.24,[.90,.83,.66]);s.top(out,back,y+.24,z,.29,[.49,.32,.20]);
      s.face(out+.006,y+.085,z,.29,.057,color);for(const [dz,h,yy] of [[.196,.029,y+.06],[.196,.029,y+.18],[.229,.135,y+.06]])s.face(out+.010,yy,z+dz,h===.135?.031:.075,h,[.90,.83,.66]);
    }else if(key==='PIZZA'){
      for(const o of [out,back])mesh.tri(s.p(o,y,z-.20),s.p(o,y,z+.20),s.p(o,y+.31,z),[.95,.68,.22],[s.facing,0,0]);s.top(out,back,y,z,.40,[.75,.32,.13]);s.face(out+.005,y+.065,z,.092,.058,[.71,.23,.14]);
    }else if(key==='BAKERY'){
      s.pier(out,back,y+.045,z,.39,.17,[.82,.49,.22]);s.top(out,back,y+.215,z,.39,[.97,.74,.40]);for(const dz of [-.11,0,.11])s.face(out+.006,y+.12,z+dz,.032,.09,[.95,.71,.35]);
    }else if(key==='GALLERY'){
      s.pier(out,back,y,z,.33,.27,[.71,.60,.37]);s.face(out+.006,y+.035,z,.265,.19,[.32,.47,.43]);mesh.tri(s.p(out+.010,y+.04,z-.12),s.p(out+.010,y+.20,z),s.p(out+.010,y+.04,z+.12),[.92,.71,.44],[s.facing,0,0]);
    }else if(key==='BARBER'){
      // A cylindrical striped barber pole is a real small model: its bands
      // wrap around the cylinder instead of lying on a rectangular shop sign.
      const radius=.082,base=1.65,point=(a,y)=>s.p(out+Math.cos(a)*radius,y,z+Math.sin(a)*radius);
      material(mesh,'metal');s.face(out,base+.39,z,.028,.23,IRON);material(mesh,null);
      for(let band=0;band<3;band++)for(let i=0;i<6;i++){const a=i*Math.PI/3,b=(i+1)*Math.PI/3,y=base+band*.13;mesh.quad(point(a,y),point(b,y),point(b,y+.13),point(a,y+.13),[[.78,.24,.19],[.90,.86,.71],[.20,.36,.47]][band]);}
      for(const y of [base-.033,base+.39])s.band(out+.09,back-.03,y,z,.19,.033,[.64,.67,.63]);
    }
  }

  function produceCrate(mesh,s,z,width) {
    const w=Math.max(.27,Math.min(.79,width*.65));
    material(mesh,'wood');s.pier(.66,.37,.35,z,w,.24,[.49,.35,.22]);s.top(.66,.37,.59,z,w,[.64,.46,.28]);
    s.face(.668,.405,z,w*.92,.022,[.27,.23,.18]);s.face(.668,.49,z,w*.92,.022,[.27,.23,.18]);
    material(mesh,null);
    for(let i=0;i<4;i++){
      const zz=z-w*.36+i*w*.24,r=Math.min(.067,w*.10),top=s.p(.56,.72,zz),bottom=s.p(.56,.59,zz),ring=[s.p(.56-r,.654,zz),s.p(.56,.654,zz+r),s.p(.56+r,.654,zz),s.p(.56,.654,zz-r)],color=i%2?[.80,.30,.16]:[.52,.66,.27];
      for(let j=0;j<4;j++){mesh.tri(top,ring[j],ring[(j+1)%4],color);mesh.tri(bottom,ring[(j+1)%4],ring[j],color);}
    }
  }

  function storefront(mesh,s,depth,look,seed) {
    const count=depth>8.4?3:2,spacing=depth/count,margin=.14,bottom=.33,top=2.36;
    const stoop=hash(seed+24)>(look.district==='chelsea'?.18:.58),stoopZ=-depth*.37;
    material(mesh,look.kind==='castiron'?'metal':'stone');
    s.band(.45,.31,.17,0,depth,.15,shade(look.trim,.78));
    for(let j=0;j<=count;j++)s.pier(.46,.31,bottom,-depth/2+j*spacing,j===0||j===count?.28:.22,2.77,look.trim);
    for(let j=0;j<count;j++){
      const z=-depth/2+(j+.5)*spacing,w=spacing-margin*2,raised=stoop&&Math.abs(stoopZ-z)<spacing/2,doorSide=raised?-1:hash(seed+j*27+51)>.5?1:-1,doorWidth=Math.min(.91,w*.31),doorZ=raised?stoopZ:z+doorSide*(w-doorWidth)/2,doorBottom=raised?.83:bottom,doorHeight=top-doorBottom,key=shopKey(look.district,seed,j),shopColor=SHOP_COLORS[key]||look.shopColor;
      material(mesh,'glass');s.face(.332,bottom,z,w,top-bottom,[.15,.225,.235]);
      material(mesh,look.kind==='tenement'||look.kind==='brownstone'?'wood':'metal');s.face(.358,doorBottom,doorZ,doorWidth,doorHeight,shade(shopColor,.72));
      material(mesh,'glass');s.face(.365,doorBottom+.23,doorZ,doorWidth-.14,doorHeight-.37,[.23,.31,.30]);
      material(mesh,'metal');s.face(.384,doorBottom+.24,doorZ,doorWidth-.12,.048,shade(look.trim,.55));
      s.face(.385,doorBottom+.72,doorZ-doorSide*(doorWidth/2-.13),.035,.29,shade(look.trim,1.05));
      // Stable address plaques and inset letter slots give each entrance an
      // identifiable detail while staying behind its existing frontage limit.
      material(mesh,'metal');s.face(.390,doorBottom+.13,doorZ,.29,.042,shade(look.trim,.63));
      material(mesh,null);s.face(.392,doorBottom+.14,doorZ,.24,.016,DARK);
      const address=10+Math.floor(hash(seed+j*97+614)*89),numberY=doorBottom+doorHeight-.23,numberX=s.p(.397,0,0)[0];
      s.face(.394,numberY,doorZ,.21,.17,[.15,.20,.22]);
      if(typeof mesh.sign==='function')for(const [i,n]of String(address).split('').entries())mesh.sign('N'+n,numberX,numberY+.013,doorZ+(i-.5)*.083,.070,.145,s.facing);
      const paneWidth=raised?z+w/2-doorZ-doorWidth/2-.11:w-doorWidth-.11,paneZ=raised?(z+w/2+doorZ+doorWidth/2+.11)/2:z-doorSide*(doorWidth+.09)/2;
      material(mesh,'glass');s.face(.34,bottom+.22,paneZ,paneWidth,1.56,mix([.22,.30,.31],[.32,.38,.35],hash(seed+j*11+2)));
      // Actual side jambs, a soffit and a sill put the shallow display inside
      // a readable opening. These are especially visible when passing a shop.
      material(mesh,look.kind==='castiron'?'metal':'stone');
      for(const zz of [paneZ-paneWidth/2,paneZ+paneWidth/2])mesh.quad(s.p(.47,.55,zz),s.p(.335,.55,zz),s.p(.335,2.10,zz),s.p(.47,2.10,zz),shade(look.trim,.68),[0,0,zz<paneZ?1:-1]);
      mesh.quad(s.p(.47,2.10,paneZ-paneWidth/2),s.p(.47,2.10,paneZ+paneWidth/2),s.p(.335,2.10,paneZ+paneWidth/2),s.p(.335,2.10,paneZ-paneWidth/2),shade(look.trim,.62),[0,-1,0]);
      s.top(.47,.335,.555,paneZ,paneWidth,shade(look.trim,.94));
      material(mesh,null);s.face(.347,bottom+.38,paneZ,paneWidth,.055,[.12,.18,.18]);
      s.face(.347,1.86,paneZ,paneWidth,.035,shade(look.trim,.61));
      material(mesh,look.kind==='tenement'||look.kind==='brownstone'?'wood':'metal');s.face(.39,bottom,paneZ,paneWidth,.22,shopColor);
      s.face(.375,2.04,z,w,.048,shade(look.trim,.61));
      material(mesh,'glass');s.face(.334,2.10,z,w,.24,[.26,.33,.32]);
      material(mesh,'metal');s.band(.48,.31,2.38,z,w,.76,shopColor);
      if(typeof mesh.sign==='function')mesh.sign(key,s.p(.505,0,0)[0],2.825,z,w-.21,.29,s.facing);
      shopDisplay(mesh,s,paneZ,paneWidth,key,seed+j*73);
      if(key==='DELI'&&paneWidth>.67)produceCrate(mesh,s,paneZ,paneWidth);
      if(paneWidth>.75&&(key==='BARBER'||j===count-1&&['COFFEE','BAKERY','PIZZA','GALLERY'].includes(key)))shopIcon(mesh,s,paneZ,key,shopColor);
      // Door tread, lettering fascia and individual frames read at pavement level.
      material(mesh,'stone');s.top(.53,.32,doorBottom,doorZ,doorWidth+.11,shade(look.trim,.79));
      if(j===count-1&&hash(seed+15)>.35){material(mesh,null);s.face(.478,.73,z+(w/2-.16)*-doorSide,.25,.48,[.12,.16,.15]);for(let q=0;q<3;q++)s.face(.479,.83+q*.105,z+(w/2-.16)*-doorSide,.16,.014,[.56,.56,.45]);}
    }
    // Each business gets its own coloured cloth, sewn valance and stripe rhythm.
    // The outer silhouette retains the old protected canopy footprint.
    const reach=1.055;
    for(let j=0;j<count;j++){
      const key=shopKey(look.district,seed,j),color=SHOP_COLORS[key]||look.shopColor,awning=look.kind==='modern'?[.26,.38,.39]:shade(color,.93),left=-depth/2+j*spacing+.13,right=-depth/2+(j+1)*spacing-.13,center=(left+right)/2;
      if(['RECORDS','LAUNDRY','GALLERY','BOOKS'].includes(key)){
        // Galleries and record shops use shallow flat metal/glass canopies;
        // laundromats have a ribbed metal hood. Food shops retain cloth roofs.
        material(mesh,key==='GALLERY'?'glass':'metal');const edge=key==='LAUNDRY'?.75:.86;
        mesh.quad(s.p(.43,2.57,left),s.p(.43,2.57,right),s.p(edge,2.57,right),s.p(edge,2.57,left),key==='GALLERY'?[.38,.49,.48]:awning,[0,1,0]);
        s.face(edge,2.485,center,right-left,.085,shade(awning,.68));
        for(const zz of [left+.10,right-.10])mesh.tri(s.p(.44,2.37,zz),s.p(edge-.03,2.50,zz),s.p(.44,2.50,zz),IRON,[0,0,zz<center?-1:1]);
        if(key==='LAUNDRY'){material(mesh,'metal');for(let rib=0;rib<4;rib++)s.face(edge+.006,2.505,left+(right-left)*(rib+.5)/4,.025,.043,[.76,.77,.68]);}
        continue;
      }
      material(mesh,look.kind==='modern'?'glass':look.kind==='limestone'||look.kind==='artdeco'?'metal':'canvas');
      mesh.quad(s.p(.43,2.79,left),s.p(.43,2.79,right),s.p(reach,2.43,right),s.p(reach,2.43,left),awning,[s.facing*.50,.866,0]);
      s.face(reach,2.23,center,right-left,.20,shade(awning,.85));
      for(const z of [left,right])mesh.tri(s.p(.43,2.79,z),s.p(reach,2.43,z),s.p(.43,2.43,z),shade(awning,.73),[0,0,Math.sign(z-center)]);
      s.face(reach+.003,2.24,center,right-left,.027,shade(look.trim,.92));
      if((key==='BAKERY'||key==='PIZZA'||key==='DELI')&&look.kind!=='modern'){
        material(mesh,'canvas');for(let stripe=0;stripe<3;stripe++){const z=left+(right-left)*(stripe+.5)/3,sw=Math.min(.19,(right-left)/8);mesh.quad(s.p(.432,2.793,z-sw/2),s.p(.432,2.793,z+sw/2),s.p(reach+.002,2.433,z+sw/2),s.p(reach+.002,2.433,z-sw/2),[.86,.80,.65],[s.facing*.5,.866,0]);s.face(reach+.005,2.245,z,sw,.185,[.86,.80,.65]);}
      }
    }
    // Narrow display mullions, a kick plate and a menu beside the threshold.
    material(mesh,'metal');for(let j=0;j<count;j++){const z=-depth/2+(j+.5)*spacing;s.face(.364,.56,z,.041,1.28,shade(look.trim,.62));s.face(.377,.37,z,spacing-.30,.055,shade(look.trim,.72));}
    material(mesh,'stone');s.band(.49,.32,3.15,0,depth,.11,look.trim);
  }

  function upperTiers(mesh,front,side,width,depth,height,look,seed) {
    if(look.kind!=='artdeco')return;
    const center=front+side*(width/2+.018),facing=-side;
    // The native Midtown silhouette has three roof setbacks. Give those walls
    // office windows and coping, rather than leaving large unpainted boxes.
    for(const tier of [{w:.73,d:.8,y:.42,h:3.5,rows:2,bays:3},{w:.50,d:.55,y:3.92,h:2.9,rows:1,bays:3},{w:.24,d:.35,y:6.82,h:2,rows:1,bays:2}]){
      const tw=width*tier.w,td=depth*tier.d,x=center-side*(tw/2+.027),s=surface(mesh,x,facing);
      material(mesh,'stone');s.face(.0,height+tier.y,0,td,tier.h,shade(look.wall,.92));
      for(let row=0;row<tier.rows;row++)for(let j=0;j<tier.bays;j++){
        const z=-td/2+(j+.5)*td/tier.bays,w=Math.min(1.32,td/tier.bays*.63),y=height+tier.y+.36+row*1.43,h=tier.rows===2?1.04:Math.min(1.75,tier.h-.70);
        material(mesh,'metal');s.face(.02,y,z,w+.11,h+.09,shade(look.trim,.66));
        material(mesh,'glass');s.face(.034,y+.04,z,w,h,[.15,.225,.255]);
        material(mesh,'metal');s.face(.040,y+.04,z,.04,h,shade(look.trim,.69));
      }
      material(mesh,'stone');s.band(.09,-.02,height+tier.y+tier.h-.08,0,td+.04,.10,shade(look.trim,.93));
    }
  }

  function returns(mesh,front,facing,side,width,depth,floors,height,look,seed) {
    // Windows wrap onto the two party-wall ends visible while approaching a lot.
    // Each uses four quads; no extra boxes or hidden wall faces are generated.
    const count=look.kind==='modern'&&width>5.8?3:width>5.8?2:1,step=width/count;
    for(const direction of [-1,1]){
      const z=direction*(depth/2+.026),normal=[0,0,direction],face=(x,y,w,h,c,offset=0)=>mesh.quad([x-w/2,y,z+direction*offset],[x+w/2,y,z+direction*offset],[x+w/2,y+h,z+direction*offset],[x-w/2,y+h,z+direction*offset],c,normal);
      for(let fl=0;fl<floors;fl++){
        const y=3.40+fl*2.6;if(y+1.68>height-.25)break;
        for(let j=0;j<count;j++){
          const x=front+side*(.035+(j+.5)*step),w=Math.min(look.kind==='modern'?1.65:1.25,step*(look.kind==='modern'?.80:.57));
          material(mesh,look.material);face(x,y-.05,w+.16,1.78,shade(look.trim,.70));
          material(mesh,'glass');face(x,y+.035,w,1.59,hash(seed+fl*14+j+direction)>.9?[.36,.34,.27]:[.15,.23,.255],.012);
          // Upper party-wall windows are tiny from the street camera. Keep
          // their full silhouettes while spending the saved mullion geometry
          // on the varied shop models that the player can actually approach.
          if(fl>=5)continue;
          material(mesh,'metal');face(x,y+.035,.037,1.59,IRON,.021);
          material(mesh,'stone');face(x,y-.095,w+.22,.07,look.trim,.055);
          if(fl<4&&['brownstone','limestone'].includes(look.kind)){material(mesh,'stone');face(x,y+1.77,w+.26,.065,shade(look.trim,.93),.043);}
        }
        if(look.kind==='modern'||look.kind==='artdeco'){material(mesh,'metal');face(front+side*(width/2+.018),y-.20,width-.12,.11,shade(look.trim,.74),.033);}
      }
    }
    material(mesh,'metal');mesh.box(front+facing*.48,.30,-depth/2+.22,.072,height-.34,.072,shade(look.shopColor,.62));
  }

  function streetArt(mesh,front,side,width,depth,look,seed) {
    // Art occupies the unglazed bottom of one party wall, never a shop window.
    // A seed tied to the physical lot makes it stable when revisiting a block.
    const chance=look.district==='chelsea'?.72:look.district==='soho'?.58:.27;
    if(identityHash(seed+421)>chance||typeof mesh.sign!=='function')return;
    const direction=identityHash(seed+428)>.5?1:-1,z=direction*(depth/2+.056),w=Math.min(width-1.20,4.35),x=front+side*(width*.52),key=['MURALTRAIN','MURALBLOCK','MURALBIRD'][Math.floor(identityHash(seed+432)*3)];
    material(mesh,look.material);const bottom=.40,h=1.80,back=z-direction*.004;
    // Slightly irregular old painted surround keeps a mural embedded in the
    // masonry. Its opaque atlas picture cannot flicker with the wall behind it.
    mesh.quad([x-w/2-.08,bottom-.035,back],[x+w/2+.055,bottom-.035,back],[x+w/2+.055,bottom+h+.04,back],[x-w/2-.08,bottom+h+.04,back],shade(look.wall,.87),[0,0,direction]);
    material(mesh,null);mesh.sign(key,x,bottom,z,w,h,0);
  }

  function facadeFlag(mesh,s,side,depth,look,seed) {
    // A minority of ordinary lots carry a visible flag as well as civic lots.
    // The mount stays on the left end, clear of the fire-escape frontage.
    if(depth<8.4||identityHash(seed+1086)>.17||typeof mesh.sign!=='function')return;
    const w=1.28,h=w/1.9,y=4.02,z=-depth/2+w*.51+.04,out=.995,facing=-side,hoist=z+(facing===1?w/2:-w/2),tip=y+h+.028;
    material(mesh,'metal');
    const a=s.p(.46,tip-.32,hoist),b=s.p(out,tip,hoist);
    mesh.quad([a[0],a[1],a[2]-.018],[b[0],b[1],b[2]-.018],[b[0],b[1],b[2]+.018],[a[0],a[1],a[2]+.018],IRON,[0,1,0]);
    mesh.quad([a[0],a[1]-.018,a[2]],[b[0],b[1]-.018,b[2]],[b[0],b[1]+.018,b[2]],[a[0],a[1]+.018,a[2]],IRON,[0,0,1]);
    // Two outward-facing copies avoid disappearing when approaching a flag
    // from the opposite street direction. Both reuse the correct US artwork.
    material(mesh,'canvas');mesh.sign('USFLAG',s.p(out,0,0)[0],y,z,w,h,facing);
    mesh.sign('USFLAG',s.p(out-.006,0,0)[0],y,z,w,h,-facing);
  }

  function draw(mesh,options={}) {
    if(options.imported)return false;
    const p=options.pose||{},side=options.side===-1?-1:1,seed=finite(options.seed,0),width=Math.max(3.2,finite(options.width,7)),depth=Math.max(3.8,finite(options.depth,11.86)),height=Math.max(6,finite(options.height,18.5));
    const facing=-side,front=finite(options.facex,side*finite(options.setback,8)-side*.018),floors=Math.max(1,Math.min(9,Math.floor(finite(options.floors,Math.floor((height-2.9)/2.6))),Math.floor((height-2.72)/2.6)));
    const look=profile(options.district||p.district,seed,depth,height),s=surface(mesh,front,facing);s.facing=facing;
    mesh.frame(p);
    const spacing=depth/look.bays,w=spacing*look.windowRatio,first=3.32,h=look.windowHeight;
    material(mesh,look.material);
    // Tall piers and horizontal spandrels form one perforated masonry surface.
    // Texture provides brick/mortar detail, avoiding thousands of brick solids.
    for(let j=0;j<=look.bays;j++){
      const pw=j===0||j===look.bays?(spacing-w)/2:spacing-w,z=j===0?-depth/2+pw/2:j===look.bays?depth/2-pw/2:-depth/2+j*spacing;
      s.pier(.43,.313,3.11,z,pw,height-3.11,look.wall);
    }
    let previous=3.11;
    for(let fl=0;fl<floors;fl++){
      const y=first+fl*2.6;material(mesh,look.material);if(y>previous)s.band(.43,.314,previous,0,depth,y-previous,look.wall);
      // Narrower, correctly spaced bays also continue up tall buildings. Keep
      // their silhouettes while using the tiny upper windows' geometry for
      // the much more visible ground-floor models and facade flags.
      for(let j=0;j<look.bays;j++)window(mesh,s,-depth/2+(j+.5)*spacing,y,w,h,look,seed+fl*73+j*19,fl>3);
      previous=y+h;
    }
    material(mesh,look.material);if(previous<height)s.band(.43,.314,previous,0,depth,height-previous,look.wall);
    if(look.kind==='castiron'){
      // Cast-iron columns have fluted-looking raised ribs, base shoes and capitals.
      material(mesh,'metal');for(let j=1;j<look.bays;j++){
        const z=-depth/2+j*spacing;s.pier(.475,.43,3.11,z,.085,height-3.40,shade(look.trim,.90));
        for(const y of [3.15,height-.45])s.band(.495,.42,y,z,.26,.15,look.trim);
      }
      for(let fl=1;fl<floors;fl+=2)s.band(.469,.43,first+fl*2.6-.23,0,depth,.10,shade(look.trim,.89));
    }else if(look.kind==='limestone'||look.kind==='brownstone'){
      material(mesh,'stone');s.band(.463,.43,first+2.6-.23,0,depth,.11,shade(look.trim,.91));
    }
    storefront(mesh,s,depth,look,seed);
    cornice(mesh,s,depth,height,look,seed);
    architecturalDetails(mesh,s,depth,height,floors,look,seed,spacing,w);
    returns(mesh,front,facing,side,width,depth,floors,height,look,seed);
    streetArt(mesh,front,side,width,depth,look,seed);
    facadeFlag(mesh,s,side,depth,look,seed);
    upperTiers(mesh,front,side,width,depth,height,look,seed);
    rooftop(mesh,s,front,side,width,depth,height,look,seed);
    mesh.frame(p);material(mesh,null);
    return true;
  }
  const api=Object.freeze({draw,profile,paintMasonry,PALETTES});
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.NYBuildingDetails=api;
})(typeof globalThis!=='undefined'?globalThis:this);
