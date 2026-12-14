/* Original Manhattan street furniture, built once into the city's static mesh. */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  const IRON = [.17,.23,.24], STEEL = [.69,.75,.75], EDGE = [.86,.89,.86];
  const WOOD = [.50,.33,.19], DARK = [.08,.12,.13], RED = [.78,.16,.12];
  const shade = (c, f) => c.map((v,i) => i < 3 ? v*f : v);
  const norm = v => {const n=Math.hypot(...v);return v.map(x=>x/n);};
  function shape(label, left, right, front, back, top, eye, target) {
    return Object.freeze({label, width:right-left, depth:back-front, height:top,
      footprint:Object.freeze({left,right,front,back,bottom:0,top}),
      preview:Object.freeze({eye:Object.freeze(eye),target:Object.freeze(target)})});
  }
  // Full bounds include the tank ladder, umbrella and the individual trash bags.
  // X is width, Z is depth; the ground plane is Y=0 and +Z is the front.
  const SHAPES = Object.freeze({
    hydrant:shape('Cast iron fire hydrant',-.34,.34,-.275,.30,1.03,[1.5,1.2,1.9],[0,.48,0]),
    waterTank:shape('Wooden rooftop water tank',-1.45,1.45,-1.45,1.57,5.02,[6.8,4.9,7.5],[0,2.5,0]),
    foodCart:shape('Stainless steel food cart',-1.04,1.04,-.65,.65,2.72,[3.4,2.1,4.2],[0,1.3,0]),
    bench:shape('Wood and iron park bench',-1.10,1.10,-.48,.42,1.20,[3,1.9,3],[0,.55,0]),
    dumpster:shape('Steel dumpster and trash bags',-1.43,1.51,-.65,.66,1.58,[4,2.2,3.8],[0,.7,0]),
    busShelter:shape('Glazed New York bus shelter',-1.38,1.38,-.55,.55,2.66,[4.6,2.7,4.8],[0,1.32,0]),
    cityBike:shape('City bicycle and locking rack',-.99,1,-.34,.36,1.26,[3.2,1.8,3.2],[0,.62,0]),
    newsKiosk:shape('Neighborhood newspaper kiosk',-1.32,1.32,-.58,.58,2.62,[4.2,2.4,4.5],[0,1.27,0]),
    mailBox:shape('Rounded neighborhood mailbox',-.39,.39,-.422,.437,1.49,[2.3,1.8,2.5],[0,.74,0]),
    flowerStand:shape('Flower stall with buckets and canopy',-1.04,1.04,-.57,.57,2.48,[3.5,2.3,3.8],[0,1.2,0]),
    payPhone:shape('Street telephone with hood and handset',-.43,.43,-.33,.38,2.17,[2.7,2.2,3.2],[0,1.05,0])
  });

  // A revolved profile gives collars and domes real depth. Explicit normals
  // keep the surfaces finite even where the profile closes at its centre.
  function lathe(mesh,x,z,profile,col,sides=16) {
    for(let j=0;j<profile.length-1;j++) {
      const [y,r]=profile[j],[yy,rr]=profile[j+1],dy=yy-y,dr=rr-r;
      for(let i=0;i<sides;i++) {
        const t=i/sides*TAU,u=(i+1)/sides*TAU,m=(t+u)/2;
        const a=[x+Math.cos(t)*r,y,z+Math.sin(t)*r],b=[x+Math.cos(u)*r,y,z+Math.sin(u)*r];
        const c=[x+Math.cos(u)*rr,yy,z+Math.sin(u)*rr],d=[x+Math.cos(t)*rr,yy,z+Math.sin(t)*rr];
        const n=norm([Math.cos(m)*dy,-dr,Math.sin(m)*dy]);
        if(r===0) mesh.tri(a,d,c,col,n);
        else if(rr===0) mesh.tri(a,c,b,col,n);
        else mesh.quad(a,d,c,b,col,n);
      }
    }
  }
  function rod(mesh,a,b,r,col=IRON,sides=6) {mesh.cylinder(a,b,r,col,sides);}
  // Omit hidden end discs where a rod meets another solid. This preserves the
  // visible contour without spending vertices on a cap inside the furniture.
  function sleeve(mesh,a,b,r,col=IRON,sides=6,endCap=false,phase=0) {
    const axis=norm(b.map((v,i)=>v-a[i])),ref=Math.abs(axis[1])>.9?[1,0,0]:[0,1,0];
    const cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const u=norm(cross(axis,ref)),v=cross(axis,u);
    const point=(o,t)=>o.map((q,j)=>q+(u[j]*Math.cos(t)+v[j]*Math.sin(t))*r);
    for(let i=0;i<sides;i++) {
      const t=i/sides*TAU+phase,tt=(i+1)/sides*TAU+phase,m=(t+tt)/2;
      const p=point(a,t),q=point(a,tt),s=point(b,tt),t2=point(b,t);
      mesh.quad(p,q,s,t2,col,u.map((n,j)=>n*Math.cos(m)+v[j]*Math.sin(m)));
      if(endCap)mesh.tri(b,t2,s,col,axis);
    }
  }
  function flatHub(mesh,x,y,z,r,sign) {
    for(let i=0;i<6;i++) {
      const t=i/6*TAU,u=(i+1)/6*TAU,a=[x+Math.cos(t)*r,y+Math.sin(t)*r,z],b=[x+Math.cos(u)*r,y+Math.sin(u)*r,z];
      mesh.tri([x,y,z],sign>0?a:b,sign>0?b:a,STEEL,[0,0,sign]);
    }
  }
  function tubePath(mesh,points,r,col=IRON,sides=6) {
    for(let i=0;i<points.length-1;i++) sleeve(mesh,points[i],points[i+1],r,col,sides);
  }
  function bolt(mesh,a,b,r=.024,col=STEEL) {rod(mesh,a,b,r,col,6);}
  function chamfer(mesh,x,y,z,w,h,d,q,col) {
    const l=x-w/2,r=x+w/2,f=z-d/2,k=z+d/2;
    q=Math.min(q,w/3,d/3);
    const ring=[[l+q,f],[r-q,f],[r,f+q],[r,k-q],[r-q,k],[l+q,k],[l,k-q],[l,f+q]];
    for(let i=0;i<8;i++) {
      const a=ring[i],b=ring[(i+1)%8],n=norm([b[1]-a[1],0,a[0]-b[0]]);
      mesh.quad([a[0],y,a[1]],[a[0],y+h,a[1]],[b[0],y+h,b[1]],[b[0],y,b[1]],col,n);
      mesh.tri([x,y+h,z],[b[0],y+h,b[1]],[a[0],y+h,a[1]],col,[0,1,0]);
      mesh.tri([x,y,z],[a[0],y,a[1]],[b[0],y,b[1]],col,[0,-1,0]);
    }
  }

  function hydrant(mesh) {
    mesh.material('metal');
    lathe(mesh,0,0,[[0,0],[0,.235],[.04,.275],[.09,.275],[.125,.225],[.16,.205]],shade(RED,.88),8);
    lathe(mesh,0,0,[[.15,.181],[.64,.174],[.675,.226],[.715,.226],[.755,.173]],RED,12);
    // Narrow raised casting ribs retain the round silhouette at close range.
    for(let i=0;i<8;i++) {
      const t=i/8*TAU,x=Math.cos(t)*.174,z=Math.sin(t)*.174;
      sleeve(mesh,[x,.22,z],[x,.635,z],.012,shade(RED,i%2?.85:1.03),3);
    }
    lathe(mesh,0,0,[[.754,.173],[.805,.172],[.865,.151],[.922,.115],[.959,.061],[.972,0]],shade(RED,1.06),12);
    lathe(mesh,0,0,[[.675,.227],[.690,.227]],shade(RED,.64),12);
    // Two side hose caps, a forward pumper cap, hexagonal bosses and screws.
    for(const s of [-1,1]) {
      sleeve(mesh,[s*.135,.46,0],[s*.267,.46,0],.091,shade(RED,.87),8);
      sleeve(mesh,[s*.255,.46,0],[s*.292,.46,0],.112,shade(RED,.66),8);
      sleeve(mesh,[s*.293,.46,0],[s*.319,.46,0],.096,shade(RED,1.07),8,true);
      sleeve(mesh,[s*.314,.46,0],[s*.337,.46,0],.044,IRON,6,true);
      for(const a of [-.65,.65]) sleeve(mesh,[s*.316,.46+Math.sin(a)*.067,Math.cos(a)*.067],[s*.331,.46+Math.sin(a)*.067,Math.cos(a)*.067],.012,shade(RED,.59),6,true);
    }
    sleeve(mesh,[0,.46,.135],[0,.46,.234],.107,shade(RED,.9),8);
    sleeve(mesh,[0,.46,.224],[0,.46,.265],.131,shade(RED,.65),8);
    sleeve(mesh,[0,.46,.265],[0,.46,.285],.111,shade(RED,1.1),8,true);
    sleeve(mesh,[0,.46,.281],[0,.46,.30],.048,IRON,6,true);
    for(let i=0;i<4;i++) {
      const t=(i+.5)/4*TAU,x=Math.cos(t)*.218,z=Math.sin(t)*.218;
      sleeve(mesh,[x,.10,z],[x,.125,z],.018,shade(RED,.63),6,true);
    }
    sleeve(mesh,[0,.969,0],[0,1.02,0],.039,IRON,6,true);
    // A short chain on each hose cap is readable without a costly torus mesh.
    for(const s of [-1,1]) {
      const p=[[s*.28,.39,.04],[s*.24,.32,.07],[s*.18,.31,.095],[s*.15,.37,.115]];
      for(let i=0;i<p.length-1;i++)sleeve(mesh,p[i],p[i+1],.009,IRON,4);
    }
  }

  function waterTank(mesh) {
    mesh.material('metal');
    for(const x of [-.86,.86]) for(const z of [-.86,.86]) {
      mesh.box(x,0,z,.30,.065,.30,shade(IRON,.8));
      sleeve(mesh,[x,.05,z],[x,1.66,z],.066,IRON,6);
      mesh.box(x,1.52,z,.30,.10,.30,IRON);
    }
    for(const s of [-1,1]) {
      sleeve(mesh,[-.86,.18,s*.86],[.86,1.48,s*.86],.026,shade(IRON,1.2),4);
      sleeve(mesh,[.86,.18,s*.86],[-.86,1.48,s*.86],.026,shade(IRON,1.2),4);
      sleeve(mesh,[s*.86,.18,-.86],[s*.86,1.48,.86],.026,shade(IRON,1.2),4);
      sleeve(mesh,[s*.86,.18,.86],[s*.86,1.48,-.86],.026,shade(IRON,1.2),4);
    }
    mesh.box(0,1.53,0,2.3,.13,2.3,IRON);
    mesh.material('wood');
    rod(mesh,[0,1.65,0],[0,4.20,0],1.358,shade(WOOD,.65),24);
    // Individually shaded wooden staves leave thin, dark joints between boards.
    const staves=32;
    for(let i=0;i<staves;i++) {
      const a=(i+.035)/staves*TAU,b=(i+.965)/staves*TAU,m=(a+b)/2;
      const p=t=>[Math.cos(t)*1.386,Math.sin(t)*1.386],u=p(a),v=p(b),c=shade(WOOD,.86+(i%7)*.035);
      mesh.quad([u[0],1.66,u[1]],[u[0],4.20,u[1]],[v[0],4.20,v[1]],[v[0],1.66,v[1]],c,[Math.cos(m),0,Math.sin(m)]);
      const q=[Math.cos(a)*1.36,Math.sin(a)*1.36];
      mesh.quad([q[0],1.66,q[1]],[q[0],4.20,q[1]],[u[0],4.20,u[1]],[u[0],1.66,u[1]],shade(c,.75),[Math.sin(a),0,-Math.cos(a)]);
    }
    mesh.material('metal');
    for(const y of [1.78,2.91,4.06]) {
      lathe(mesh,0,0,[[y-.043,1.385],[y-.043,1.422],[y+.043,1.422],[y+.043,1.385]],shade(STEEL,.58),24);
      for(let i=0;i<4;i++) {
        const t=(i+.125)/4*TAU,c=Math.cos(t),s=Math.sin(t);
        sleeve(mesh,[c*1.421,y,s*1.421],[c*1.443,y,s*1.443],.023,shade(STEEL,.78),6,true);
      }
    }
    lathe(mesh,0,0,[[4.195,0],[4.195,1.448],[4.285,1.448],[4.92,.055],[4.985,0]],shade(IRON,1.13),24);
    for(let i=0;i<8;i++) {
      const t=(i+.5)/8*TAU,c=Math.cos(t),s=Math.sin(t);
      sleeve(mesh,[c*1.44,4.29,s*1.44],[c*.07,4.92,s*.07],.012,shade(STEEL,.69),3);
    }
    lathe(mesh,0,0,[[4.95,0],[4.95,.07],[5.02,0]],STEEL,10);
    // The ladder stands clear of the barrel, with top grab rails bending in.
    for(const x of [-.24,.24]) tubePath(mesh,[[x,.15,1.522],[x,4.32,1.522],[x,4.45,1.46],[x,4.45,1.32]],.031,shade(STEEL,.64),6);
    for(let i=0;i<13;i++) sleeve(mesh,[-.24,.27+i*.303,1.522],[.24,.27+i*.303,1.522],.025,shade(STEEL,.80),4);
    for(const y of [1.73,3.71]) for(const x of [-.24,.24]) sleeve(mesh,[x,y,1.33],[x,y,1.522],.023,IRON,4);
  }

  function bottle(mesh,x,y,z,col,height) {
    mesh.material(null);
    lathe(mesh,x,z,[[y,0],[y,.045],[y+height*.72,.045],[y+height,.018]],col,6);
    lathe(mesh,x,z,[[y+height,.024],[y+height+.025,.02],[y+height+.072,0]],shade(col,.62),6);
  }
  function foodCart(mesh) {
    mesh.material('metal');
    // Four rubber wheels with separate steel hubs and a visible lower frame.
    for(const x of [-.76,.76]) for(const z of [-.485,.485]) {
      const side=Math.sign(z);
      mesh.material(null);sleeve(mesh,[x,.17,z-side*.052],[x,.17,z+side*.052],.17,DARK,6,true,Math.PI/6);
      mesh.material('metal');flatHub(mesh,x,.17,z+side*.055,.065,side);
      mesh.box(x,.18,z,.10,.23,.10,IRON);
    }
    mesh.box(0,.29,0,1.74,.08,.94,IRON);
    chamfer(mesh,0,.36,0,1.80,.81,.99,.07,STEEL);
    mesh.box(0,1.17,0,2.08,.065,1.20,EDGE);
    mesh.quad([-.88,1.115,.52],[.88,1.115,.52],[.88,1.147,.52],[-.88,1.147,.52],shade(IRON,1.7),[0,0,1]);
    // Door panels, folded edges, latch, vent slots and a slim serving ledge.
    for(const x of [-.45,.45]) {
      mesh.quad([x-.4125,.47,.511],[x+.4125,.47,.511],[x+.4125,1.01,.511],[x-.4125,1.01,.511],shade(STEEL,.93),[0,0,1]);
      sleeve(mesh,[x-.12,.995,.524],[x+.12,.995,.524],.018,IRON,3);
    }
    mesh.quad([-.0085,.42,.525],[.0085,.42,.525],[.0085,1.12,.525],[-.0085,1.12,.525],shade(IRON,1.4),[0,0,1]);
    mesh.box(0,.80,.537,.025,.065,.037,IRON);
    for(let i=0;i<5;i++) {
      const y=.56+i*.055;
      mesh.quad([-.725,y,.520],[-.295,y,.520],[-.295,y+.018,.520],[-.725,y+.018,.520],shade(IRON,1.5),[0,0,1]);
    }
    mesh.box(0,.86,.595,1.91,.045,.11,STEEL);
    const handle=[[1.00,.70,-.35],[1.015,1.00,-.35],[1.015,1.00,.35],[1.00,.70,.35]];
    for(let i=0;i<handle.length-1;i++)sleeve(mesh,handle[i],handle[i+1],.020,IRON,3);
    // Glazed display at the left, open serving aperture and framed side panes.
    mesh.box(-.37,1.235,-.02,1.05,.055,.74,shade(STEEL,.87));
    const xl=-.895,xr=.155,zf=.35,zb=-.39,y=1.29,top=1.85;
    mesh.material('glass');
    mesh.quad([xl,y,zb],[xl,top,zb],[xr,top,zb],[xr,y,zb],[.36,.57,.61],[0,0,-1]);
    mesh.quad([xl,y,zf],[xl,top,zf],[xl,top,zb],[xl,y,zb],[.46,.65,.67],[-1,0,0]);
    mesh.quad([xr,y,zb],[xr,top,zb],[xr,top,zf],[xr,y,zf],[.36,.57,.61],[1,0,0]);
    // Small highlights make the glazing legible under the material shading.
    mesh.material(null);
    mesh.quad([xl-.002,1.44,.13],[xl-.002,1.52,.13],[xl-.002,1.76,-.21],[xl-.002,1.67,-.21],[.76,.88,.85,.13],[-1,0,0]);
    mesh.material('metal');
    for(const x of [xl,xr]) for(const z of [zf,zb]) sleeve(mesh,[x,y,z],[x,top,z],.018,EDGE,3);
    mesh.box(-.37,top,-.02,1.10,.038,.79,STEEL);
    sleeve(mesh,[xl,top,zf],[xr,top,zf],.020,EDGE,3);
    // The open front reveals trays and several small, individually drawn rolls.
    mesh.box(-.38,1.29,.11,.85,.035,.39,IRON);
    mesh.material(null);
    for(let i=0;i<5;i++) sleeve(mesh,[-.70+i*.153,1.36,-.06],[-.70+i*.153,1.36,.20],.048,[.82,.56,.29],6,true);
    mesh.material('metal');mesh.box(.56,1.239,-.02,.66,.034,.55,IRON);
    for(let i=0;i<6;i++) sleeve(mesh,[.27+i*.115,1.292,-.25],[.27+i*.115,1.292,.21],.011,STEEL,3);
    mesh.material(null);
    for(let i=0;i<3;i++) sleeve(mesh,[.35+i*.16,1.338,-.18],[.35+i*.16,1.338,.05],.031,[.61,.24,.12],5,true);
    bottle(mesh,.37,1.29,.39,[.91,.67,.13],.18);
    bottle(mesh,.54,1.29,.39,[.84,.20,.12],.22);
    bottle(mesh,.72,1.29,.39,[.89,.87,.74],.16);
    // Compact oval umbrella: alternating panels, scalloped hem and underside ribs.
    mesh.material('metal');sleeve(mesh,[.20,1.25,-.055],[.20,2.69,-.055],.026,STEEL,6);
    const cx=.20,cz=-.055,r=.79,rz=.74;
    for(let i=0;i<10;i++) {
      const a=i/10*TAU,b=(i+1)/10*TAU,m=(a+b)/2;
      const p=(t,rr,yy)=>[cx+Math.cos(t)*rr,yy,cz+Math.sin(t)*rr*rz];
      const col=i%2?[.92,.87,.72]:[.83,.18,.13],n=norm([Math.cos(m)*.3,.79,Math.sin(m)*.3/rz]);
      mesh.material('canvas');
      mesh.tri([cx,2.72,cz],p(b,.36,2.61),p(a,.36,2.61),col,n);
      mesh.quad(p(a,.36,2.61),p(b,.36,2.61),p(b,r,2.40),p(a,r,2.40),col,n);
      mesh.quad(p(a,r,2.40),p(b,r,2.40),p(b,r,2.34),p(a,r,2.34),shade(col,.85),[Math.cos(m),0,Math.sin(m)]);
      mesh.tri(p(a,r,2.34),p(b,r,2.34),p(m,r,2.30),shade(col,.85),[Math.cos(m),0,Math.sin(m)]);
      mesh.material('metal');sleeve(mesh,[cx,2.68,cz],p(a,r*.985,2.392),.009,shade(IRON,1.35),3);
    }
  }

  function bench(mesh) {
    mesh.material('metal');
    for(const x of [-.83,.83]) {
      for(const z of [-.28,.28]) {
        mesh.box(x,0,z,.22,.045,.23,IRON);
        tubePath(mesh,[[x,.045,z],[x,.20,z*.8],[x,.44,z*.63]],.044,IRON,6);
      }
      mesh.box(x,.425,0,.14,.07,.66,IRON);
      tubePath(mesh,[[x,.47,-.27],[x,.72,-.32],[x,1.165,-.439]],.034,IRON,6);
    }
    rod(mesh,[-.83,.265,-.235],[.83,.265,-.235],.029,IRON,6);
    mesh.material('wood');
    for(let i=0;i<5;i++) {
      const z=-.23+i*.115,col=shade(WOOD,.89+(i%3)*.065);
      chamfer(mesh,0,.474,z,2.17,.074,.101,.019,col);
    }
    for(let i=0;i<4;i++) {
      const y=.705+i*.123,z=-.331-i*.032;
      chamfer(mesh,0,y,z,2.17,.092,.074,.018,shade(WOOD,.90+(i%3)*.07));
    }
    mesh.material('metal');
    for(const x of [-1.035,1.035]) {
      tubePath(mesh,[[x,.51,-.28],[x,.715,-.275],[x,.803,-.18],[x,.832,-.035],[x,.799,.15],[x,.715,.275],[x,.52,.31]],.031,IRON,6);
      sleeve(mesh,[x,.53,.31],[x,.45,.26],.033,IRON,6);
    }
    // Eight dark bolt heads pin the exposed back boards to the iron supports.
    for(const x of [-.83,.83]) for(let i=0;i<4;i++) {
      const y=.747+i*.123,z=-.331-i*.032;
      bolt(mesh,[x,y,z+.039],[x,y,z+.047],.012,shade(IRON,.65));
    }
  }

  function trashBag(mesh,x,z,size,col) {
    mesh.material(null);
    const profile=[[.016,.09],[.085,.24],[.23,.30],[.40,.275],[.54,.135],[.585,.066],[.64,.055],[.67,.015]];
    const sides=11;
    for(let j=0;j<profile.length-1;j++) for(let i=0;i<sides;i++) {
      const a=i/sides*TAU,b=(i+1)/sides*TAU,m=(a+b)/2;
      const p=(k,t)=>{const [y,r]=profile[k],lump=1+.07*Math.sin(t*3+k*.8);return [x+Math.cos(t)*r*lump*size,y*size,z+Math.sin(t)*r*lump*size*.84];};
      const [y,r]=profile[j],[yy,rr]=profile[j+1];
      mesh.quad(p(j,a),p(j+1,a),p(j+1,b),p(j,b),shade(col,.83+(i%4)*.055),norm([Math.cos(m)*(yy-y),r-rr,Math.sin(m)*(yy-y)/.84]));
    }
    // Gathered neck, tied knot and short tails distinguish bags from rocks.
    lathe(mesh,x,z,[[.585*size,.071*size],[.614*size,.071*size]],shade(col,.57),8);
    mesh.tri([x,.626*size,z],[x-.018*size,.663*size,z+.045*size],[x-.105*size,.701*size,z+.019*size],shade(col,1.21));
    mesh.tri([x,.626*size,z],[x+.105*size,.686*size,z-.016*size],[x+.023*size,.675*size,z+.028*size],shade(col,.9));
  }
  function dumpster(mesh) {
    const x=-.35,GREEN=[.22,.36,.29];
    mesh.material('metal');
    for(const xx of [-1.09,.39]) for(const zz of [-.405,.405]) {
      mesh.box(xx,.14,zz,.11,.17,.13,IRON);
      mesh.material(null);rod(mesh,[xx-.055,.10,zz],[xx+.055,.10,zz],.10,DARK,10);
      mesh.material('metal');rod(mesh,[xx-.058,.10,zz],[xx+.058,.10,zz],.044,STEEL,6);
    }
    chamfer(mesh,x,.255,0,1.88,1.11,1.06,.07,GREEN);
    mesh.box(x,.30,.537,1.69,.96,.023,shade(GREEN,.90));
    for(const xx of [-1.05,.35]) mesh.box(xx,.35,.563,.045,.86,.025,shade(GREEN,1.13));
    mesh.box(x,.375,.561,1.59,.035,.025,shade(GREEN,.7));
    mesh.box(x,1.13,.559,1.64,.031,.024,shade(GREEN,1.1));
    mesh.box(x,1.33,0,2.08,.105,1.20,shade(GREEN,.67));
    // Twin closed lids have folded rim edges and raised reinforcing ribs.
    for(const xx of [-.868,.168]) {
      chamfer(mesh,xx,1.435,.018,1.015,.075,1.23,.039,shade(GREEN,.9));
      for(const z of [-.36,.0,.36]) mesh.box(xx,1.51,z,.86,.036,.043,shade(GREEN,1.1));
      tubePath(mesh,[[xx-.11,1.49,.489],[xx-.11,1.55,.489],[xx+.11,1.55,.489],[xx+.11,1.49,.489]],.015,IRON,4);
    }
    rod(mesh,[-1.40,1.439,-.60],[.70,1.439,-.60],.036,IRON,8);
    for(const xx of [-1.315,.615]) {
      tubePath(mesh,[[xx,.72,-.15],[xx+(xx<0?-.08:.08),.72,-.15],[xx+(xx<0?-.08:.08),.72,.16],[xx,.72,.16]],.020,IRON,5);
    }
    mesh.material(null);
    mesh.box(-.68,.93,.579,.46,.20,.005,[.72,.70,.51]);
    mesh.box(-.68,.96,.586,.30,.032,.007,[.22,.28,.22]);
    mesh.box(-.68,1.014,.586,.30,.017,.007,[.22,.28,.22]);
    trashBag(mesh,1.075,.275,1.03,[.12,.14,.145]);
    trashBag(mesh,1.215,-.325,.85,[.19,.21,.20]);
  }

  function label(mesh,key,x,y,z,w,h) {
    if(mesh.atlas?.[key])mesh.sign(key,x,y,z,w,h);
  }
  function glazedPanel(mesh,l,r,b,t,z) {
    mesh.material('glass');mesh.quad([l,b,z],[r,b,z],[r,t,z],[l,t,z],[.36,.54,.56],[0,0,1]);
    mesh.material(null);
    // The angled reflection is geometry, so glass reads even without an image.
    mesh.quad([l+.08,b+.18,z+.003],[l+.19,b+.18,z+.003],[r-.13,t-.10,z+.003],[r-.25,t-.10,z+.003],[.68,.79,.76,.13],[0,0,1]);
  }
  function busShelter(mesh) {
    mesh.material('metal');
    for(const x of [-1.23,1.23]){
      mesh.box(x,0,-.39,.26,.07,.28,shade(IRON,.83));
      mesh.box(x,.07,-.39,.083,2.41,.086,STEEL);
      mesh.box(x,.19,.37,.065,2.21,.065,STEEL);
      sleeve(mesh,[x,2.38,-.39],[x,2.45,.39],.042,STEEL,4);
    }
    // Broad glazed rear and short transparent return panels, open at the front.
    glazedPanel(mesh,-1.18,1.18,.19,2.30,-.44);
    for(const x of [-1.23,1.23]){
      const side=Math.sign(x);mesh.material('glass');
      const pane=[[x,.21,-.39],[x,.21,.35],[x,2.30,.35],[x,2.30,-.39]];
      if(side>0)pane.reverse();mesh.quad(...pane,[.31,.48,.50],[side,0,0]);
      mesh.material('metal');mesh.box(x,2.28,-.02,.070,.055,.80,STEEL);
    }
    mesh.material('metal');chamfer(mesh,0,2.45,0,2.76,.11,1.10,.085,shade(IRON,1.07));
    mesh.box(0,2.57,-.01,2.66,.052,.96,STEEL);
    mesh.material('glass');mesh.box(0,2.622,-.01,2.50,.038,.87,[.41,.57,.56]);
    // Cantilever seat, individual planks and supports inside the shelter.
    mesh.material('metal');for(const x of [-.66,.66]){
      sleeve(mesh,[x,.05,-.23],[x,.53,-.23],.034,IRON,5);
      sleeve(mesh,[x,.52,-.23],[x,.52,.18],.028,IRON,4);
    }
    mesh.material('wood');for(const z of [-.18,-.05,.08])chamfer(mesh,0,.52,z,1.68,.069,.105,.018,shade(WOOD,.90));
    mesh.material('metal');mesh.box(-.90,.94,-.390,.42,.63,.035,IRON);
    mesh.material(null);mesh.box(-.90,1.03,-.363,.35,.45,.013,[.85,.86,.79]);
    for(let j=0;j<5;j++)mesh.box(-.90,1.06+j*.065,-.352,.26,.020,.008,[.25,.38,.43]);
    mesh.material('metal');mesh.box(.99,1.72,.38,.30,.56,.04,[.18,.41,.54]);
    label(mesh,'MTA',.99,1.80,.405,.26,.26);
    mesh.material('metal');mesh.box(0,2.26,.408,1.64,.16,.041,IRON);
    label(mesh,'MTA',0,2.285,.431,1.49,.11);
  }
  function wheel(mesh,x,y,z,r) {
    // Twelve curved rim sections with four tube faces form a real hollow wheel.
    const sides=16,tubeSides=4,tube=.027;
    mesh.material(null);
    const point=(t,a)=>[x+Math.cos(t)*(r+Math.cos(a)*tube),y+Math.sin(t)*(r+Math.cos(a)*tube),z+Math.sin(a)*tube];
    for(let i=0;i<sides;i++)for(let j=0;j<tubeSides;j++){
      const t=i/sides*TAU,u=(i+1)/sides*TAU,a=j/tubeSides*TAU,b=(j+1)/tubeSides*TAU,m=(t+u)/2,n=(a+b)/2;
      mesh.quad(point(t,a),point(u,a),point(u,b),point(t,b),DARK,[Math.cos(m)*Math.cos(n),Math.sin(m)*Math.cos(n),Math.sin(n)]);
    }
    mesh.material('metal');
    for(let j=0;j<8;j++){const t=j/8*TAU;sleeve(mesh,[x,y,z],[x+Math.cos(t)*(r-.033),y+Math.sin(t)*(r-.033),z],.006,STEEL,3);}
    sleeve(mesh,[x,y,z-.050],[x,y,z+.050],.043,STEEL,6,true);
  }
  function cityBike(mesh) {
    wheel(mesh,-.65,.343,.17,.313);wheel(mesh,.65,.343,.17,.313);
    mesh.material('metal');
    const blue=[.17,.45,.62],bb=[-.15,.35,.17],rear=[-.65,.343,.17],seat=[-.32,.82,.17],head=[.40,.81,.17],front=[.65,.343,.17];
    for(const [a,b]of [[bb,rear],[rear,seat],[seat,bb],[bb,head],[seat,head],[head,front]])sleeve(mesh,a,b,.029,blue,5);
    sleeve(mesh,[-.32,.70,.17],[-.34,.99,.17],.016,STEEL,5);
    mesh.material(null);chamfer(mesh,-.37,.98,.17,.38,.062,.19,.035,DARK);
    mesh.material('metal');sleeve(mesh,[.40,.74,.17],[.43,1.09,.17],.016,STEEL,5);
    tubePath(mesh,[[.43,1.09,.17],[.44,1.18,.17],[.44,1.18,-.09],[.41,1.13,-.15]],.020,IRON,5);
    tubePath(mesh,[[.43,1.18,.17],[.44,1.18,.32],[.39,1.13,.33]],.020,IRON,5);
    mesh.material(null);sleeve(mesh,[.41,1.13,-.16],[.35,1.13,-.16],.035,DARK,5,true);
    sleeve(mesh,[.39,1.13,.33],[.33,1.13,.33],.035,DARK,5,true);
    // Chain wheel, crank and two pedals are distinct from the triangular frame.
    mesh.material('metal');sleeve(mesh,[-.15,.35,.16],[-.15,.35,.215],.111,shade(STEEL,.57),12,true);
    sleeve(mesh,[-.15,.35,.222],[-.24,.225,.222],.014,IRON,4);
    sleeve(mesh,[-.15,.35,.12],[-.05,.47,.12],.014,IRON,4);
    mesh.material(null);mesh.box(-.25,.21,.285,.14,.026,.15,DARK);mesh.box(-.05,.46,.052,.14,.026,.15,DARK);
    mesh.material('metal');sleeve(mesh,[-.65,.33,.22],[-.18,.28,.22],.008,shade(STEEL,.55),3);
    sleeve(mesh,[-.65,.355,.22],[-.15,.438,.22],.008,shade(STEEL,.55),3);
    // Modest rear carrier and an inverted-U locking rack behind the bicycle.
    for(const z of [.075,.265])sleeve(mesh,[-.87,.73,z],[-.43,.73,z],.012,STEEL,4);
    for(const x of [-.85,-.46])sleeve(mesh,[x,.73,.075],[x,.73,.265],.012,STEEL,4);
    tubePath(mesh,[[-.72,.02,-.25],[-.72,.80,-.25],[-.65,.90,-.25],[.54,.90,-.25],[.64,.80,-.25],[.64,.02,-.25]],.043,shade(STEEL,.55),6);
    for(const x of [-.72,.64])mesh.box(x,0,-.25,.18,.035,.18,IRON);
    sleeve(mesh,[-.32,.73,-.25],[-.32,.73,.17],.016,shade(STEEL,.5),5);
    mesh.material('metal');mesh.box(.84,.07,-.20,.32,1.15,.085,[.15,.40,.53]);label(mesh,'BIKE',.84,.97,-.152,.27,.13);
    mesh.material(null);mesh.box(.84,1.22,-.20,.26,.04,.072,[.55,.72,.71]);
  }
  function newsKiosk(mesh) {
    const green=[.19,.34,.29];mesh.material('metal');
    chamfer(mesh,0,0,-.08,2.38,.16,.92,.065,shade(IRON,.78));
    chamfer(mesh,0,.16,-.08,2.24,2.20,.90,.064,green);
    chamfer(mesh,0,2.36,0,2.64,.14,1.16,.085,shade(IRON,1.18));
    mesh.box(0,2.50,-.08,2.44,.06,.92,STEEL);
    // Serving aperture has a dark recessed back, shelves and separate glazing.
    mesh.material(null);mesh.box(0,1.03,.382,1.94,1.04,.018,DARK);
    mesh.material('glass');mesh.box(-.77,1.08,.405,.38,.88,.023,[.29,.46,.45]);
    mesh.material('metal');mesh.box(0,.99,.435,2.00,.07,.22,STEEL);
    mesh.box(0,2.12,.403,2.10,.17,.06,shade(green,.82));label(mesh,'NEWS',0,2.135,.439,1.95,.12);
    for(const x of [-.52,.27,.88])mesh.box(x,1.09,.42,.035,.99,.038,STEEL);
    // Paper bundles and visible folded magazines in a stepped display rack.
    const covers=[[.87,.83,.69],[.50,.66,.69],[.79,.40,.28],[.68,.62,.38],[.78,.72,.61]];
    for(let row=0;row<2;row++)for(let j=0;j<5;j++){
      const x=-.86+j*.43,y=.25+row*.34,z=.485+row*.04;mesh.material('canvas');
      mesh.box(x,y,z,.33,.29,.028,covers[(j+row)%covers.length]);
      mesh.material(null);mesh.box(x,y+.21,z+.016,.25,.030,.006,DARK);
      mesh.box(x-.041,y+.10,z+.017,.10,.066,.006,shade(covers[(j+row+2)%covers.length],.8));
    }
    mesh.material('metal');for(const y of [.23,.57])mesh.box(0,y,.48,2.15,.035,.12,STEEL);
    mesh.material('canvas');for(let j=0;j<3;j++)mesh.box(.15+j*.20,1.08,.457,.17,.073,.12,covers[j]);
    mesh.material('metal');mesh.box(-1.05,1.19,.462,.074,.14,.047,STEEL);
    mesh.box(0,.16,-.537,1.78,.88,.014,shade(green,.83));
    for(let j=0;j<6;j++)mesh.box(0,.28+j*.093,-.552,1.46,.022,.014,IRON);
    // Low sloped crown gives the kiosk a recognisable metal roof silhouette.
    mesh.quad([-1.22,2.56,-.54],[1.22,2.56,-.54],[1.22,2.62,-.08],[-1.22,2.62,-.08],shade(STEEL,.70));
    mesh.quad([-1.22,2.62,-.08],[1.22,2.62,-.08],[1.22,2.56,.47],[-1.22,2.56,.47],shade(STEEL,.88));
  }
  function mailBox(mesh) {
    const blue=[.12,.29,.45];mesh.material('metal');
    for(const x of [-.27,.27])for(const z of [-.26,.26]){
      mesh.box(x,0,z,.18,.046,.20,shade(IRON,.84));
      sleeve(mesh,[x,.04,z],[x,.47,z],.042,shade(blue,.88),6);
    }
    chamfer(mesh,0,.40,0,.78,.73,.76,.066,blue);
    // An arched hood, not a rectangular box. Twelve strips close both end caps.
    const r=.39,base=1.10,zf=.40,zb=-.39,top=1.49;
    for(let j=0;j<12;j++){
      const a=j/12*Math.PI,b=(j+1)/12*Math.PI,m=(a+b)/2;
      const p=(t,z)=>[Math.cos(t)*r,base+Math.sin(t)*r,z];
      mesh.quad(p(a,zf),p(a,zb),p(b,zb),p(b,zf),shade(blue,.87+.14*Math.sin(m)),[Math.cos(m),Math.sin(m),0]);
      mesh.tri([0,base,zf],p(a,zf),p(b,zf),shade(blue,.91),[0,0,1]);
      mesh.tri([0,base,zb],p(b,zb),p(a,zb),shade(blue,.80),[0,0,-1]);
    }
    mesh.box(0,.96,.405,.58,.11,.040,DARK);
    mesh.box(0,.941,.427,.62,.025,.007,STEEL);
    sleeve(mesh,[-.16,1.085,.423],[.16,1.085,.423],.014,STEEL,5);
    label(mesh,'MAIL',0,.55,.389,.55,.18);
    mesh.material(null);mesh.box(0,.80,.399,.21,.065,.012,[.84,.85,.78]);
    mesh.material('metal');mesh.box(0,.44,-.396,.60,.54,.020,shade(blue,.82));
    mesh.box(.21,.69,-.414,.037,.074,.015,STEEL);
  }
  function flower(mesh,x,y,z,col) {
    mesh.material('leaf');sleeve(mesh,[x,y-.21,z],[x,y,z],.012,[.24,.43,.25],4);
    mesh.tri([x,y-.14,z],[x-.07,y-.10,z+.014],[x,y-.06,z],[.30,.48,.26]);
    // Five folded petal pairs have a scalloped contour rather than colored cubes.
    mesh.material(null);
    for(let j=0;j<5;j++){
      const a=j/5*TAU,b=(j+.5)/5*TAU,c=(j+1)/5*TAU,r=.071;
      mesh.tri([x,y+.006,z],[x+Math.cos(a)*r,y+.049,z+Math.sin(a)*r],[x+Math.cos(b)*r,y+.010,z+Math.sin(b)*r],col);
      mesh.tri([x,y+.006,z],[x+Math.cos(b)*r,y+.010,z+Math.sin(b)*r],[x+Math.cos(c)*r,y+.049,z+Math.sin(c)*r],shade(col,.88));
    }
    mesh.tri([x-.026,y+.021,z-.016],[x+.023,y+.023,z-.016],[x,y+.024,z+.027],[.91,.64,.15]);
  }
  function flowerStand(mesh) {
    mesh.material('wood');
    for(const x of [-.83,.83])for(const z of [-.35,.35])mesh.box(x,0,z,.11,.71,.11,shade(WOOD,.86));
    for(const y of [.21,.70])mesh.box(0,y,0,1.92,.070,.86,WOOD);
    mesh.material('metal');
    for(const x of [-.91,.91])sleeve(mesh,[x,.05,-.38],[x,2.39,-.38],.023,STEEL,5);
    sleeve(mesh,[-.94,2.35,-.40],[.94,2.35,-.40],.027,STEEL,5);
    const green=[.19,.40,.29],cream=[.89,.84,.69];
    for(let j=0;j<8;j++){
      const x=-1.04+j*.26;mesh.material('canvas');
      mesh.quad([x,2.48,-.57],[x,2.24,.57],[x+.26,2.24,.57],[x+.26,2.48,-.57],j%2?cream:green);
      mesh.quad([x,2.12,.57],[x+.26,2.12,.57],[x+.26,2.24,.57],[x,2.24,.57],j%2?cream:green,[0,0,1]);
    }
    const colors=[[.82,.24,.33],[.96,.70,.25],[.86,.77,.83],[.55,.41,.70]];
    for(let j=0;j<4;j++){
      const x=-.69+j*.46;mesh.material('metal');
      lathe(mesh,x,.10,[[.77,0],[.77,.12],[1.09,.15],[1.11,.15],[1.11,.115]],shade(STEEL,.73),10);
      for(let k=0;k<3;k++)flower(mesh,x+Math.cos(k/3*TAU)*.065,1.30+(k%2)*.07,.10+Math.sin(k/3*TAU)*.07,colors[j]);
      mesh.material('metal');lathe(mesh,x,-.29,[[.28,0],[.28,.11],[.60,.13],[.60,.09]],shade(STEEL,.64),8);
      flower(mesh,x,.82,-.29,colors[(j+1)%4]);
    }
    mesh.material('wood');mesh.box(0,.71,.443,1.86,.092,.048,shade(WOOD,1.10));
    mesh.material(null);mesh.box(0,.30,.449,.63,.26,.021,DARK);
    label(mesh,'MARKET',0,.35,.463,.56,.17);
  }
  function payPhone(mesh) {
    mesh.material('metal');chamfer(mesh,0,0,-.015,.54,.065,.53,.06,IRON);
    mesh.box(0,.065,-.06,.22,1.14,.24,shade(STEEL,.72));
    chamfer(mesh,0,1.0,-.07,.73,1.03,.43,.052,shade(STEEL,.80));
    mesh.box(-.395,1.03,-.015,.070,.99,.58,STEEL);mesh.box(.395,1.03,-.015,.070,.99,.58,STEEL);
    mesh.quad([-.43,2.02,-.33],[.43,2.02,-.33],[.43,2.17,.19],[-.43,2.17,.19],shade(STEEL,1.05));
    mesh.quad([-.43,2.17,.19],[.43,2.17,.19],[.43,2.10,.38],[-.43,2.10,.38],shade(STEEL,.83));
    // Recessed fascia, receiver and curly cable make the old phone readable.
    mesh.material(null);mesh.box(0,1.18,.155,.52,.65,.020,[.17,.23,.24]);
    mesh.box(.09,1.68,.173,.26,.088,.018,[.48,.62,.58]);
    mesh.material('metal');
    for(let row=0;row<4;row++)for(let col=0;col<3;col++)mesh.box(.00+col*.081,1.38+row*.063,.181,.051,.039,.012,STEEL);
    mesh.box(.16,1.23,.181,.14,.071,.015,IRON);mesh.box(.16,1.29,.192,.096,.020,.010,STEEL);
    mesh.material(null);tubePath(mesh,[[-.20,1.76,.20],[-.26,1.69,.22],[-.26,1.40,.22],[-.20,1.34,.20]],.040,DARK,6);
    sleeve(mesh,[-.20,1.76,.20],[-.20,1.76,.32],.066,DARK,8,true);
    sleeve(mesh,[-.20,1.34,.20],[-.20,1.34,.32],.066,DARK,8,true);
    const cord=[];for(let i=0;i<23;i++){const t=i/22;cord.push([-.19+.023*Math.sin(t*TAU*6),1.29-t*.28,.23+.023*Math.cos(t*TAU*6)]);}tubePath(mesh,cord,.008,DARK,3);
    mesh.material('metal');mesh.box(0,1.03,.249,.60,.033,.17,STEEL);
    mesh.material(null);mesh.box(0,1.91,.179,.55,.060,.017,[.31,.47,.57]);
    label(mesh,'PHONE',0,1.918,.190,.47,.049);
  }

  const BUILDERS=Object.freeze({hydrant,waterTank,foodCart,bench,dumpster,busShelter,cityBike,newsKiosk,mailBox,flowerStand,payPhone});
  function draw(mesh,id,p={}) {
    const builder=Object.prototype.hasOwnProperty.call(BUILDERS,id)&&BUILDERS[id];
    if(!builder) return false;
    mesh.frame(p);builder(mesh);mesh.material(null);return true;
  }
  const api=Object.freeze({draw,SHAPES});
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.NYStreetProps=api;
})(typeof globalThis!=='undefined'?globalThis:this);
