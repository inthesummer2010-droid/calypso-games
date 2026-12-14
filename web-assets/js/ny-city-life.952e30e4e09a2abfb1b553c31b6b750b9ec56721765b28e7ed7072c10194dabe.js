/* Cosmetic New York sidewalk life. Stable spatial seeds, no gameplay state. */
(function(root){
  'use strict';
  const TAU=Math.PI*2,MAX_PEOPLE=12,MAX_PIGEONS=4,MAX_VERTICES=16000;
  const RADIUS=.40,SWAY=.035,WALK=.55,PAVEMENT_Y=.174;
  const CLEAR=Object.freeze({kinds:Object.freeze(['street','intersection','corner','descent','ascent']),halfWidth:4.55});
  const STYLE=Object.freeze([
    Object.freeze({coat:[.57,.44,.29],pants:[.17,.23,.28],skin:[.65,.44,.29],hair:[.13,.09,.07],bag:[.28,.18,.11]}),
    Object.freeze({coat:[.19,.34,.40],pants:[.15,.18,.22],skin:[.85,.65,.49],hair:[.17,.12,.09],bag:[.41,.29,.18]}),
    Object.freeze({coat:[.47,.21,.22],pants:[.25,.28,.26],skin:[.43,.29,.20],hair:[.08,.065,.052],bag:[.35,.28,.18]}),
    Object.freeze({coat:[.29,.37,.25],pants:[.22,.20,.18],skin:[.76,.55,.38],hair:[.19,.15,.12],bag:[.28,.25,.21]}),
    Object.freeze({coat:[.41,.38,.34],pants:[.14,.24,.34],skin:[.62,.41,.27],hair:[.08,.07,.06],bag:[.38,.27,.16]}),
    Object.freeze({coat:[.18,.24,.35],pants:[.44,.39,.30],skin:[.89,.72,.57],hair:[.34,.25,.16],bag:[.34,.21,.16]})
  ]);
  const hash=n=>{let a=(Math.floor(n*1009)^0x7a59371)>>>0;a^=a<<13;a^=a>>>17;a^=a<<5;return(a>>>0)/4294967296;};
  const finite=(v,f=0)=>Number.isFinite(Number(v))?Number(v):f;
  const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
  const norm=v=>{const l=Math.hypot(...v)||1;return v.map(q=>q/l);};
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const tint=(c,v)=>c.map(q=>q*v);
  const posed=(road,along,lateral)=>Object.freeze({
    x:road.x+Math.sin(road.heading)*along+Math.cos(road.heading)*lateral,
    y:PAVEMENT_Y,z:road.z-Math.cos(road.heading)*along+Math.sin(road.heading)*lateral,
    heading:road.heading,district:road.district
  });
  function bound(type,lateral){
    const radius=type==='person'?RADIUS:.27,travel=type==='person'?WALK:.24;
    return Object.freeze({left:lateral-SWAY-radius,right:lateral+SWAY+radius,
      front:-travel-radius,back:travel+radius,bottom:-.006,top:type==='person'?1.84:.48});
  }
  function clear(model,road,at,box){
    return !model.sceneryRoadFootprintClear||model.sceneryRoadFootprintClear(at,box,road.key,CLEAR);
  }
  function plan(model,time=0,options={}){
    if(!model||typeof model.cityRoads!=='function')return Object.freeze([]);
    const position=options.position||model.pose||{x:0,y:0,z:0};
    // Indoor life must not appear at street height through stair/platform walls.
    if(finite(position.y)<-1.2||['station','tunnel'].includes(position.kind))return Object.freeze([]);
    const radius=clamp(finite(options.radius,110),20,160),limit=clamp(Math.floor(finite(options.limit,10)),0,MAX_PEOPLE),pigeonLimit=clamp(Math.floor(finite(options.pigeons,4)),0,MAX_PIGEONS);
    const candidates=[],birds=[],keys=new Set(),roads=model.cityRoads(position,radius+20)||[];
    for(const road of roads){
      if(!road||keys.has(road.key)||road.kind!=='street'||!Number.isFinite(road.heading))continue;keys.add(road.key);
      for(let cell=0,along=17;along<road.length-8;cell++,along=17+cell*16){
        for(const side of [-1,1]){
          const seed=finite(road.seed)+cell*977+side*313,at=posed(road,along,0),distance=Math.hypot(at.x-finite(position.x),at.z-finite(position.z));
          if(distance>radius)continue;
          const common={roadKey:road.key,road:Object.freeze({x:road.x,y:road.y||0,z:road.z,heading:road.heading,district:road.district}),along,side,seed,distance};
          const fixedCell=cell%3===0,guaranteedSide=(Math.floor(cell/3)+Math.floor(hash(finite(road.seed)+337)*2))%2?1:-1;
          if(fixedCell?side===guaranteedSide:hash(seed+131)<.32){
            const lateral=side*5.64,swept=bound('person',lateral);
            if(clear(model,road,at,swept))candidates.push(Object.freeze({...common,id:'life:'+road.key+':person:'+side+':'+cell,type:'person',anchor:at,lateral,swept,
              style:Math.floor(hash(seed+317)*STYLE.length),role:hash(seed+719)<.24?'coffee':'walker',phase:hash(seed+997)*TAU,speed:.58+hash(seed+1217)*.19}));
          }
          if(hash(seed+1811)<.095){
            const lateral=side*6.84,swept=bound('pigeon',lateral);
            if(clear(model,road,at,swept))birds.push(Object.freeze({...common,id:'life:'+road.key+':pigeon:'+side+':'+cell,type:'pigeon',anchor:at,lateral,swept,phase:hash(seed+2017)*TAU,speed:.77+hash(seed+2137)*.31}));
          }
        }
      }
    }
    const nearer=(a,b)=>a.distance-b.distance||a.id.localeCompare(b.id);
    return Object.freeze([...candidates.sort(nearer).slice(0,limit),...birds.sort(nearer).slice(0,pigeonLimit)]);
  }
  function poseAt(actor,time=0){
    const t=Math.max(0,finite(time)),phase=t*actor.speed+actor.phase,walking=actor.type==='person'&&actor.role==='walker',bird=actor.type==='pigeon';
    const along=actor.along+(walking?Math.sin(phase)*WALK:bird?Math.sin(phase*.53)*.24:0),lateral=actor.lateral+(walking?Math.cos(phase)*SWAY:bird?Math.sin(phase*.31)*.022:0);
    const base=posed(actor.road,along,lateral);
    // An elliptical patrol turns the body smoothly at each end; it never snaps
    // through 180 degrees or walks across the adjoining furniture cell.
    const heading=base.heading+(walking?Math.atan2(-Math.sin(phase)*SWAY,Math.cos(phase)*WALK):bird?Math.atan2(-Math.cos(phase*.31)*.022,Math.cos(phase*.53)*.24):actor.side>0?-Math.PI/2:Math.PI/2);
    return Object.freeze({...base,heading,phase,walking});
  }
  // Slim tapered tubes omit concealed end caps, keeping the dynamic buffer small.
  function tube(mesh,a,b,r,col,sides=5,rt=r){
    const axis=norm(b.map((v,i)=>v-a[i])),reference=Math.abs(axis[1])>.9?[1,0,0]:[0,1,0],u=norm(cross(axis,reference)),v=cross(axis,u);
    const point=(p,t,rr)=>p.map((q,i)=>q+(u[i]*Math.cos(t)+v[i]*Math.sin(t))*rr);
    for(let i=0;i<sides;i++){
      const a0=i/sides*TAU,a1=(i+1)/sides*TAU,m=(a0+a1)/2,slope=(r-rt)/Math.hypot(...b.map((q,k)=>q-a[k])),normal=t=>norm(u.map((q,j)=>q*Math.cos(t)+v[j]*Math.sin(t)+axis[j]*slope)),n=normal(m),pa=point(a,a0,r),pb=point(a,a1,r),pc=point(b,a1,rt),pd=point(b,a0,rt);
      if(typeof mesh.vertex==='function'){
        const na=normal(a0),nb=normal(a1);
        for(const[p,q]of[[pa,na],[pb,nb],[pc,nb],[pa,na],[pc,nb],[pd,na]])mesh.vertex(p,q,col);
      }else mesh.quad(pa,pb,pc,pd,col,n);
    }
  }
  function skin(mesh,x,y,z,rx,ry,rz,col,sides=8,rings=4){
    // No zero-area pole quads: the poles close with single triangles.
    const p=(u,v)=>[x+rx*Math.sin(v)*Math.cos(u),y+ry*Math.cos(v),z+rz*Math.sin(v)*Math.sin(u)];
    const triangle=(a,b,c)=>{
      if(typeof mesh.vertex!=='function'){mesh.tri(a,b,c,col);return;}
      // Smooth ellipsoid normals preserve rounded faces without spending
      // another ring of triangles on every animated head and hand.
      for(const point of[a,b,c])mesh.vertex(point,norm([(point[0]-x)/(rx*rx),(point[1]-y)/(ry*ry),(point[2]-z)/(rz*rz)]),col);
    };
    for(let j=0;j<rings;j++)for(let i=0;i<sides;i++){
      const a=i/sides*TAU,b=(i+1)/sides*TAU,v=j/rings*Math.PI,w=(j+1)/rings*Math.PI;
      if(j===0)triangle(p(a,0),p(b,w),p(a,w));
      else if(j===rings-1)triangle(p(a,v),p(b,v),p(a,Math.PI));
      else{triangle(p(a,v),p(b,v),p(b,w));triangle(p(a,v),p(b,w),p(a,w));}
    }
  }
  function shoe(mesh,x,y,z,col){
    // Two elliptical outlines form a rounded toe and snug ankle. The bottom
    // lies on the pavement, so the footwear has neither a block toe nor a gap.
    const low=t=>[x+Math.cos(t)*.071,y,z-.037+Math.sin(t)*.137],high=t=>[x+Math.cos(t)*.052,y+.086,z+.009+Math.sin(t)*.103];
    for(let i=0;i<6;i++){
      const a=i/6*TAU,b=(i+1)/6*TAU,n=norm([Math.cos((a+b)/2),.20,Math.sin((a+b)/2)]);
      mesh.quad(low(a),high(a),high(b),low(b),col,n);
      mesh.tri([x,y+.086,z+.009],high(b),high(a),col,[0,1,0]);
    }
  }
  function coat(mesh,col,bounce,variant=0){
    // Hem, waist, upper chest and neckline form a sewn garment. The last band
    // slopes back into the collar instead of ending in a flat shoulder shelf.
    const profiles=[
      [.744,.164,.104,.156,.192], // tailored long coat
      [.852,.173,.113,.180,.201], // padded commuter jacket
      [.877,.146,.099,.157,.186], // short casual jacket
      [.824,.164,.105,.166,.190], // knitted cardigan
      [.779,.176,.111,.173,.197], // loose raincoat
      [.868,.143,.098,.155,.183]  // fitted sports jacket
    ],p=profiles[variant%profiles.length],rings=[[p[0]+bounce,p[1],p[2]],[1.035+bounce,p[3],p[2]],[1.230+bounce,p[4],.106],[1.326+bounce,.075,.069]],sides=6;
    const point=(ring,t)=>[Math.cos(t)*ring[1],ring[0],Math.sin(t)*ring[2]];
    const normal=(j,t)=>{
      const r=rings[j],lo=rings[Math.max(0,j-1)],hi=rings[Math.min(3,j+1)],drx=(hi[1]-lo[1])/(hi[0]-lo[0]),drz=(hi[2]-lo[2])/(hi[0]-lo[0]);
      return norm([Math.cos(t)/r[1],-drx/r[1]*Math.cos(t)**2-drz/r[2]*Math.sin(t)**2,Math.sin(t)/r[2]]);
    };
    for(let j=0;j<3;j++)for(let i=0;i<sides;i++){
      const a=i/sides*TAU,b=(i+1)/sides*TAU,l=rings[j],h=rings[j+1],m=(a+b)/2;
      if(typeof mesh.vertex==='function'){
        const pa=point(l,a),pb=point(h,a),pc=point(h,b),pd=point(l,b),na=normal(j,a),nb=normal(j+1,a),nc=normal(j+1,b),nd=normal(j,b);
        for(const[p,n]of[[pa,na],[pb,nb],[pc,nc],[pa,na],[pc,nc],[pd,nd]])mesh.vertex(p,n,col);
      }else mesh.quad(point(l,a),point(h,a),point(h,b),point(l,b),col,norm([Math.cos(m)/l[1],-(h[1]-l[1])/((h[0]-l[0])*l[1]),Math.sin(m)/l[2]]));
    }
    for(let i=0;i<sides;i++){
      const a=i/sides*TAU,b=(i+1)/sides*TAU;
      mesh.tri([0,rings[0][0],0],point(rings[0],a),point(rings[0],b),col,[0,-1,0]);
      mesh.tri([0,rings[3][0],0],point(rings[3],b),point(rings[3],a),col,[0,1,0]);
    }
  }
  function hair(mesh,y,col,style){
    // Six stable silhouettes: cropped, full crown, cap, curls, longer hair and
    // a close cap. A longer back section does not cover the eyes or cheeks.
    // The outside of this eight-sided ring must clear the nine-sided head even
    // halfway between corners; otherwise little patches of scalp poke out.
    const cap=style%3===2,lower=[y+.050,.130,.122],upper=[y+(style===1?.138:style===3?.127:.119),style===1?.102:.092,style===1?.095:.084],top=[style===3?.007:0,y+(style===1?.162:.151),-.003];
    for(let i=0;i<8;i++){
      const a=i/8*TAU,b=(i+1)/8*TAU,p=(r,t)=>[Math.cos(t)*r[1],r[0]-(r===lower&&!cap?Math.abs(Math.cos(t))*.066+Math.max(0,Math.sin(t))*(style===4?.155:.110):0),-.003+Math.sin(t)*r[2]],m=(a+b)/2;
      mesh.quad(p(lower,a),p(upper,a),p(upper,b),p(lower,b),col,norm([Math.cos(m),.35,Math.sin(m)]));
      mesh.tri(p(upper,a),top,p(upper,b),col);
    }
    const part=style%2?-.048:.036;
    mesh.tri([-.098,y+.065,-.111],[part,y+.086,-.129],[part+.035,y+.048,-.131],col);
    mesh.tri([part,y+.086,-.129],[.098,y+.065,-.111],[part+.035,y+.048,-.131],col);
  }
  function elbow(shoulder,wrist,side){
    // Two fixed arm lengths share an elbow. Coffee changes the target hand,
    // rather than pulling a single forearm past its shoulder attachment.
    const delta=wrist.map((v,i)=>v-shoulder[i]),distance=Math.hypot(...delta),axis=norm(delta),upper=.230,lower=.228,reach=Math.min(distance,upper+lower-.002),along=(upper*upper-lower*lower+reach*reach)/(2*reach),height=Math.sqrt(Math.max(0,upper*upper-along*along)),wish=[side*.07,-1,.35],dot=wish.reduce((sum,q,i)=>sum+q*axis[i],0),bend=norm(wish.map((q,i)=>q-dot*axis[i]));
    return shoulder.map((q,i)=>q+axis[i]*along+bend[i]*height);
  }
  function shadow(mesh,rx,rz){
    for(let i=0;i<10;i++){
      const a=i/10*TAU,b=(i+1)/10*TAU;
      mesh.tri([0,-.005,0],[Math.cos(b)*rx,-.005,Math.sin(b)*rz],[Math.cos(a)*rx,-.005,Math.sin(a)*rz],[.33,.35,.32],[0,1,0]);
    }
  }
  function person(mesh,actor,p,time){
    const variant=actor.style%STYLE.length,s=STYLE[variant],coffee=actor.role==='coffee',cycle=time*3.5+actor.phase,bounce=p.walking?.008*(1-Math.cos(cycle*2)):.0035*Math.sin(time*.85+actor.phase),sipWeight=coffee?Math.pow(Math.max(0,Math.sin(time*.62+actor.phase)),2):0,sip=.140*sipWeight,hip=.80+bounce,head=1.456+bounce;
    mesh.frame(p);mesh.material(null);shadow(mesh,.20,.28);
    mesh.material('canvas');coat(mesh,s.coat,bounce,variant);mesh.material(null);
    const lapel=[.67,.62,.50];
    if(variant===0||variant===4){
      mesh.tri([-.104,1.266+bounce,-.087],[-.031,1.109+bounce,-.110],[0,1.310+bounce,-.078],tint(s.coat,1.16));
      mesh.tri([.104,1.266+bounce,-.087],[0,1.310+bounce,-.078],[.031,1.109+bounce,-.110],tint(s.coat,1.07));
    }else{
      // A narrow zip and small stitched pockets distinguish shorter jackets.
      mesh.quad([-.008,.931+bounce,-.114],[-.008,1.311+bounce,-.082],[.008,1.311+bounce,-.082],[.008,.931+bounce,-.114],tint(s.coat,.67));
      mesh.quad([.072,.964+bounce,-.106],[.072,.980+bounce,-.106],[.134,.997+bounce,-.106],[.134,.981+bounce,-.106],tint(s.coat,.75));
    }
    mesh.quad([-.026,1.267+bounce,-.091],[-.026,1.325+bounce,-.073],[.026,1.325+bounce,-.073],[.026,1.267+bounce,-.091],variant===5?[.75,.79,.81]:lapel);
    tube(mesh,[0,1.307+bounce,0],[0,1.363+bounce,0],.055,s.skin,5);
    skin(mesh,0,head,-.003,.120,.145,.112,s.skin,9,4);
    for(const side of [-1,1])skin(mesh,side*.119,head-.004,.005,.019,.035,.023,s.skin,3,2);
    hair(mesh,head,variant%3===2?tint(s.coat,.66):s.hair,variant);
    if(variant%3===2){
      // A close brim and contrast collar distinguish casual jackets from coats.
      mesh.quad([-.104,head+.042,-.078],[.104,head+.042,-.078],[.102,head+.029,-.145],[-.102,head+.029,-.145],tint(s.coat,.66),[0,1,0]);
      mesh.quad([-.070,1.318+bounce,-.073],[-.070,1.332+bounce,-.073],[.070,1.332+bounce,-.073],[.070,1.318+bounce,-.073],tint(s.coat,.70),[0,0,-1]);
    }
    // Facial marks sit outside the rounded skin, rather than being swallowed
    // by the head mesh as the old flat eye/mouth decals were.
    for(const x of[-.043,.043])mesh.quad([x-.009,head+.018,-.120],[x-.009,head+.029,-.120],[x+.009,head+.029,-.120],[x+.009,head+.018,-.120],[.075,.072,.065],[0,0,-1]);
    mesh.tri([-.016,head-.010,-.118],[.014,head-.010,-.118],[0,head-.011,-.136],tint(s.skin,.91));
    mesh.quad([-.015,head-.042,-.116],[-.015,head-.036,-.116],[.015,head-.036,-.116],[.015,head-.042,-.116],tint(s.skin,.58),[0,0,-1]);
    for(const side of [-1,1]){
      const angle=cycle+(side<0?0:Math.PI),stride=p.walking?Math.sin(angle)*.155:0,lift=p.walking?Math.pow(Math.max(0,Math.cos(angle)),2)*.064:0;
      const ankle=[side*.083,.090+lift,stride],knee=[side*.088,.447+bounce*.35+lift*.35,stride*.45-.036-lift*.65];
      tube(mesh,[side*.083,hip,.018],knee,.071,s.pants,6,.057);
      tube(mesh,knee,ankle,.057,tint(s.pants,.97),5,.043);shoe(mesh,ankle[0],lift,ankle[2],variant===5?[.30,.32,.31]:[.145,.16,.17]);
      const swing=p.walking?-Math.sin(angle)*.100:0,shoulder=[side*.171,1.223+bounce,.004],hand=coffee&&side>0?[.225-.150*sipWeight,1.208+bounce+sip,-.177+.012*sipWeight]:[side*.230,.858+bounce,swing];
      const joint=elbow(shoulder,hand,side);
      mesh.material('canvas');tube(mesh,shoulder,joint,.056,s.coat,6,.046);skin(mesh,...joint,.047,.047,.047,s.coat,4,2);
      tube(mesh,joint,hand,.044,s.coat,6,.031);mesh.material(null);skin(mesh,...hand,.032,.043,.031,s.skin,5,2);
    }
    if(coffee){
      const x=.225-.150*sipWeight,z=-.187+.012*sipWeight,top=[x-.023*sipWeight,1.307+bounce+sip,z+.016*sipWeight],lid=[top[0]-.0023*sipWeight,top[1]+.012,top[2]+.0016*sipWeight];
      mesh.material('canvas');mesh.cylinder([x,1.189+bounce+sip,z],top,.029,[.75,.69,.54],5,.037);
      mesh.material(null);mesh.cylinder(top,lid,.039,[.89,.87,.80],5);
    }else if(variant===1||variant===5){
      mesh.material('canvas');mesh.beveled(0,1.035+bounce,.162,.239,.284,.105,.028,s.bag);mesh.material(null);
      for(const side of[-1,1])mesh.quad([side*.115,1.268+bounce,-.093],[side*.090,.981+bounce,-.118],[side*.112,.984+bounce,-.118],[side*.137,1.268+bounce,-.093],tint(s.bag,.80));
      mesh.quad([-.087,1.026+bounce,.217],[.087,1.026+bounce,.217],[.087,1.052+bounce,.217],[-.087,1.052+bounce,.217],tint(s.bag,.58),[0,0,1]);
    }else{
      mesh.material('canvas');mesh.beveled(.288,.805+bounce,.045,.119,.21,.135,.018,s.bag);
      mesh.material(null);tube(mesh,[.118,1.244+bounce,.033],[.288,1.011+bounce,.045],.012,tint(s.bag,.83),4);
      mesh.quad([-.12,1.247+bounce,-.122],[.14,.846+bounce,-.124],[.166,.851+bounce,-.124],[-.096,1.254+bounce,-.122],tint(s.bag,.76));
      mesh.quad([.248,.917+bounce,-.0305],[.248,.933+bounce,-.0305],[.328,.933+bounce,-.0305],[.328,.917+bounce,-.0305],tint(s.bag,.59),[0,0,-1]);
    }
    mesh.material(null);
  }
  function pigeon(mesh,actor,p,time){
    const phase=time*actor.speed+actor.phase,peck=.034*Math.pow(Math.max(0,Math.sin(phase*1.6)),2),step=Math.sin(phase*3)*.017;
    mesh.frame(p);mesh.material(null);shadow(mesh,.11,.17);
    const gray=[.48,.51,.51],wing=[.30,.34,.36],neck=[.25,.36,.33];
    skin(mesh,0,.168,.021,.103,.104,.146,gray,10,4);
    // The neck blends into breast and head. Flat front panels formerly hung
    // down like a necktie, and the large detached head resembled a bobble toy.
    tube(mesh,[0,.218,-.072],[0,.279-peck,-.111-peck*.58],.057,neck,6,.048);
    skin(mesh,0,.281-peck,-.121-peck*.58,.057,.059,.061,[.39,.43,.44],7,4);
    for(const side of [-1,1]){
      const outline=[[side*.078,.232,-.074],[side*.103,.233,.003],[side*.112,.194,.101],[side*.074,.141,.173],[side*.058,.136,.101],[side*.091,.178,-.040]],centre=[side*.117,.190,.054];
      for(let i=0;i<6;i++)mesh.tri(centre,outline[i],outline[(i+1)%6],i<2?tint(gray,.88):wing);
      for(const z of[.051,.092])mesh.quad([side*.113,.211,z-.012],[side*.112,.175,z+.036],[side*.114,.173,z+.044],[side*.115,.209,z-.004],[.16,.21,.24]);
      const footZ=side*step;tube(mesh,[side*.033,.098,.025],[side*.035,.013,footZ],.008,[.55,.29,.27],3);
      for(const[dx,dz]of[[-.021,-.049],[0,-.055],[.021,-.045],[.009,.027]]){
        const x=side*.035,y=.004,l=x+dx,z=footZ+dz,r=.0035;
        mesh.quad([x-r,y,footZ],[l-r,y,z],[l+r,y,z],[x+r,y,footZ],[.61,.32,.29]);
      }
      const x=side*.058,yy=.286-peck,zz=-.139-peck*.58;
      mesh.quad([x,yy-.008,zz-.008],[x,yy+.009,zz-.008],[x,yy+.009,zz+.009],[x,yy-.008,zz+.009],[.81,.52,.23]);
      mesh.quad([x+side*.001,yy-.004,zz-.004],[x+side*.001,yy+.005,zz-.004],[x+side*.001,yy+.005,zz+.005],[x+side*.001,yy-.004,zz+.005],[.065,.07,.065]);
    }
    for(let i=0;i<3;i++){
      const x=(i-1)*.029,col=i%2?[.24,.28,.30]:[.31,.35,.36];
      mesh.tri([x-.022,.163,.118],[x+.023,.163,.118],[x+.030,.137,.226],col);
    }
    const bill=[0,.267-peck,-.218-peck*.58];
    mesh.tri([-.013,.280-peck,-.178-peck*.58],[.013,.280-peck,-.178-peck*.58],bill,[.52,.47,.38]);
    mesh.tri([.013,.280-peck,-.178-peck*.58],[0,.267-peck,-.180-peck*.58],bill,[.42,.38,.31]);
    mesh.tri([0,.267-peck,-.180-peck*.58],[-.013,.280-peck,-.178-peck*.58],bill,[.45,.41,.34]);
    mesh.material(null);
  }
  function draw(mesh,actors,time=0){
    if(!mesh||!Array.isArray(actors))return 0;
    const before=mesh.data?.length||0,t=Math.max(0,finite(time));let people=0,birds=0;
    for(const actor of actors){
      if(!actor?.road||!Number.isFinite(actor.along)||!Number.isFinite(actor.lateral))continue;
      const p=poseAt(actor,t);
      if(actor.type==='person'&&people++<MAX_PEOPLE)person(mesh,actor,p,t);
      else if(actor.type==='pigeon'&&birds++<MAX_PIGEONS)pigeon(mesh,actor,p,t);
    }
    mesh.frame({});mesh.material(null);return ((mesh.data?.length||before)-before)/12;
  }
  const api=Object.freeze({plan,poseAt,draw,limits:Object.freeze({people:MAX_PEOPLE,pigeons:MAX_PIGEONS,vertices:MAX_VERTICES}),STYLE});
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.NYCityLife=api;
})(typeof globalThis!=='undefined'?globalThis:this);
