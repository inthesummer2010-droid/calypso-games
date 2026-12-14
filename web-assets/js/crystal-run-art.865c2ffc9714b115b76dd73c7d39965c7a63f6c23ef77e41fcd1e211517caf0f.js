/* Crystal Run: handcrafted fantasy scenery and an articulated expedition scout.
   Rendering only. The original game owns movement, spawning and every hit. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.CrystalRunArt=api;})(typeof window==='object'?window:globalThis,function(root){
  'use strict';
  const TAU=Math.PI*2,CHUNK=16,PLAYER_Z=-2.2;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mul=(c,k,e=c[3]||0)=>[c[0]*k,c[1]*k,c[2]*k,e];
  const norm=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n);},sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const hash=n=>{let x=(Math.floor(n*1009)^0x347b91)>>>0;x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296;};
  const THEMES={
    canyon:{id:'canyon',top:[.18,.48,.66],bottom:[.85,.91,.80],stone:[.77,.73,.57],stoneAlt:[.64,.64,.51],bank:[.29,.53,.40],rock:[.61,.34,.43],cliff:[.45,.61,.54],cliffDark:[.25,.40,.39],decorCrystal:[.66,.40,.91,.26],river:[.18,.66,.70,.18],leaf:[.23,.56,.32],flower:[.92,.70,.79],night:0},
    ember:{id:'ember',top:[.30,.53,.72],bottom:[1,.86,.65],stone:[.78,.67,.47],stoneAlt:[.74,.62,.43],bank:[.58,.47,.30],rock:[.67,.47,.34],cliff:[.72,.47,.31],cliffDark:[.54,.36,.25],decorCrystal:[1,.70,.32,.22],river:[.71,.58,.40,0],leaf:[.52,.55,.30],flower:[.95,.74,.39],night:0},
    aurora:{id:'aurora',top:[.055,.105,.24],bottom:[.37,.53,.59],stone:[.51,.61,.66],stoneAlt:[.44,.56,.60],bank:[.22,.38,.39],rock:[.46,.48,.62],cliff:[.31,.41,.49],cliffDark:[.21,.29,.37],decorCrystal:[.42,.76,.88,.34],river:[.19,.51,.56,.18],leaf:[.28,.46,.45],flower:[.56,.78,.80],night:1}
  };
  const DEFAULT_PALETTE={suit:[.08,.52,.61],head:[.71,.86,.92],trim:[.18,.78,.71],frame:[.07,.19,.30],arm:[.15,.62,.70],leg:[.11,.37,.52],boot:[.06,.20,.31],visor:[.15,.36,.48],light:[.31,.96,.85],badge:[.96,.78,.42]};
  function multiply(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o;}
  function perspective(fov,aspect,near,far){const f=1/Math.tan(fov/2),d=1/(near-far);return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*d,-1,0,0,2*far*near*d,0]);}
  function lookAt(eye,target){const z=norm(sub(eye,target)),x=norm(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-x[0]*eye[0]-x[1]*eye[1]-x[2]*eye[2],-y[0]*eye[0]-y[1]*eye[1]-y[2]*eye[2],-z[0]*eye[0]-z[1]*eye[1]-z[2]*eye[2],1]);}
  class Mesh{
    constructor(){this.data=[];}
    vertex(p,n,c){this.data.push(...p,...n,c[0],c[1],c[2],c[3]||0);}
    tri(a,b,c,col,normal){const n=normal||norm(cross(sub(b,a),sub(c,a)));this.vertex(a,n,col);this.vertex(b,n,col);this.vertex(c,n,col);}
    quad(a,b,c,d,col,normal){this.tri(a,b,c,col,normal);this.tri(a,c,d,col,normal);}
    box(x,y,z,w,h,d,col){const l=x-w/2,r=x+w/2,f=z-d/2,k=z+d/2,t=y+h;
      this.quad([l,y,k],[r,y,k],[r,t,k],[l,t,k],col,[0,0,1]);this.quad([r,y,f],[l,y,f],[l,t,f],[r,t,f],col,[0,0,-1]);this.quad([l,y,f],[l,y,k],[l,t,k],[l,t,f],col,[-1,0,0]);this.quad([r,y,k],[r,y,f],[r,t,f],[r,t,k],col,[1,0,0]);this.quad([l,t,k],[r,t,k],[r,t,f],[l,t,f],col,[0,1,0]);this.quad([l,y,f],[r,y,f],[r,y,k],[l,y,k],col,[0,-1,0]);}
    bevel(x,y,z,w,h,d,b,col){const q=Math.min(b,w/3,d/3),l=x-w/2,r=x+w/2,f=z-d/2,k=z+d/2,ring=[[l+q,f],[r-q,f],[r,f+q],[r,k-q],[r-q,k],[l+q,k],[l,k-q],[l,f+q]];
      for(let i=0;i<8;i++){const a=ring[i],b=ring[(i+1)%8],n=norm([(a[0]+b[0])/2-x,0,(a[1]+b[1])/2-z]);this.quad([a[0],y,a[1]],[b[0],y,b[1]],[b[0],y+h,b[1]],[a[0],y+h,a[1]],col,n);this.tri([x,y+h,z],[b[0],y+h,b[1]],[a[0],y+h,a[1]],col,[0,1,0]);}}
    sphere(x,y,z,r,col,stretch=[1,1,1],sides=10,rings=6){const p=(u,v)=>[x+r*stretch[0]*Math.sin(v)*Math.cos(u),y+r*stretch[1]*Math.cos(v),z+r*stretch[2]*Math.sin(v)*Math.sin(u)],normal=(u,v)=>norm([Math.sin(v)*Math.cos(u)/stretch[0],Math.cos(v)/stretch[1],Math.sin(v)*Math.sin(u)/stretch[2]]);
      for(let j=0;j<rings;j++)for(let i=0;i<sides;i++){const a=i/sides*TAU,b=(i+1)/sides*TAU,c=j/rings*Math.PI,d=(j+1)/rings*Math.PI,vertices=[[a,c],[b,c],[b,d],[a,c],[b,d],[a,d]];for(const [u,v]of vertices)this.vertex(p(u,v),normal(u,v),col);}}
    cylinder(a,b,r,col,sides=8,topRadius=r){const axis=norm(sub(b,a)),ref=Math.abs(axis[1])>.9?[1,0,0]:[0,1,0],u=norm(cross(axis,ref)),v=cross(axis,u);
      for(let i=0;i<sides;i++){const at=t=>u.map((e,j)=>e*Math.cos(t)+v[j]*Math.sin(t)),n=at(i/sides*TAU),q=at((i+1)/sides*TAU),p=a.map((e,j)=>e+n[j]*r),p2=a.map((e,j)=>e+q[j]*r),t=b.map((e,j)=>e+n[j]*topRadius),t2=b.map((e,j)=>e+q[j]*topRadius),normal=norm(n.map((e,j)=>e+q[j]+axis[j]*(r-topRadius)/(Math.hypot(...sub(b,a))||1)));this.quad(p,p2,t2,t,col,normal);this.tri(a,p2,p,col,axis.map(e=>-e));this.tri(b,t,t2,col,axis);}}
    ring(x,y,z,outer,inner,col,sides=24){for(let i=0;i<sides;i++){const a=i/sides*TAU,b=(i+1)/sides*TAU,p=r=>[x+Math.cos(a)*r,y,z+Math.sin(a)*r],q=r=>[x+Math.cos(b)*r,y,z+Math.sin(b)*r];this.quad(p(inner),p(outer),q(outer),q(inner),col,[0,1,0]);}}
    disk(x,y,z,rx,rz,col,sides=18){for(let i=0;i<sides;i++){const a=i/sides*TAU,b=(i+1)/sides*TAU;this.tri([x,y,z],[x+Math.cos(a)*rx,y,z+Math.sin(a)*rz],[x+Math.cos(b)*rx,y,z+Math.sin(b)*rz],col,[0,1,0]);}}
    rock(x,y,z,rx,rz,height,seed,col){const sides=7,rings=[];for(let j=0;j<4;j++){const yy=y+[0,.24,.73,1][j]*height,rr=[.78,1,.77,.13+hash(seed+77)*.35][j];rings.push(Array.from({length:sides},(_,i)=>{const a=i/sides*TAU+.13*j,k=(.86+.14*hash(seed+i*3+j*19))*rr;return[x+Math.cos(a)*rx*k,yy+(j&&j<3?(hash(seed+i+41)-.5)*height*.12:0),z+Math.sin(a)*rz*k];}));}
      for(let j=0;j<3;j++)for(let i=0;i<sides;i++){const k=(i+1)%sides,c=mul(col,.86+hash(seed+j*7+i)*.22),a=rings[j][i],b=rings[j][k],q=rings[j+1][k];let n=norm(cross(sub(b,a),sub(q,a)));const mid=[(a[0]+b[0]+q[0])/3-x,(a[1]+b[1]+q[1])/3-y-height/2,(a[2]+b[2]+q[2])/3-z];if(n.reduce((s,e,i)=>s+e*mid[i],0)<0)n=n.map(e=>-e);this.quad(a,b,q,rings[j+1][i],c,n);}for(let i=0;i<sides;i++)this.tri([x,y+height,z],rings[3][i],rings[3][(i+1)%sides],mul(col,.94),[0,1,0]);}
    mesa(x,y,z,rx,rz,height,seed,col){const levels=[[0,1],[.28,.99],[.28,.79],[.63,.77],[.63,.61],[.98,.57]],sides=8,rings=levels.map(([f,r])=>Array.from({length:sides},(_,i)=>{const a=i/sides*TAU,k=(.9+.1*hash(seed+i))*r;return[x+Math.cos(a)*rx*k,y+f*height,z+Math.sin(a)*rz*k];}));
      for(let j=0;j<rings.length-1;j++)for(let i=0;i<sides;i++){const k=(i+1)%sides,a=rings[j][i],b=rings[j][k],n=levels[j][0]===levels[j+1][0]?[0,1,0]:norm([(a[0]+b[0])/2-x,0,(a[2]+b[2])/2-z]);this.quad(a,b,rings[j+1][k],rings[j+1][i],mul(col,.86+j*.025+(i%2)*.035),n);}for(let i=0;i<sides;i++)this.tri([x,y+height*.98,z],rings[5][i],rings[5][(i+1)%sides],mul(col,1.06),[0,1,0]);}
    crystal(x,y,z,r,height,angle,col){const sides=6,rings=[];for(const [yy,rr]of [[0,0],[.14,.67],[.67,1],[.84,.75],[1,0]])rings.push(Array.from({length:sides},(_,i)=>{const a=i/sides*TAU+angle;return[x+Math.cos(a)*r*rr,y+height*yy,z+Math.sin(a)*r*rr];}));
      for(let j=0;j<4;j++)for(let i=0;i<sides;i++){const k=(i+1)%sides,c=mul(col,.76+(i%3)*.14+(j===2?.12:0),Math.min(1,(col[3]||0)+(j===3?.12:0))),a=rings[j][i],b=j===0?rings[j+1][k]:rings[j][k],q=j===0?rings[j+1][i]:j===3?rings[j+1][i]:rings[j+1][k];let n=norm(cross(sub(b,a),sub(q,a)));const mid=[(a[0]+b[0]+q[0])/3-x,(a[1]+b[1]+q[1])/3-y-height/2,(a[2]+b[2]+q[2])/3-z];if(n.reduce((s,e,i)=>s+e*mid[i],0)<0)n=n.map(e=>-e);if(j===0||j===3)this.tri(a,b,q,c,n);else this.quad(a,b,q,rings[j+1][i],c,n);}}
    leaf(a,b,width,col){const mid=a.map((v,i)=>(v+b[i])/2),side=norm(cross(sub(b,a),[0,1,0])).map(v=>v*width);this.tri(a,mid.map((v,i)=>v+side[i]),b,col);this.tri(a,b,mid.map((v,i)=>v-side[i]),mul(col,.86));}
  }
  const SKY_CODE=`uniform vec3 uSkyTop;uniform vec3 uSkyBottom;uniform float uNight;uniform float uTime;
    float hash2(vec2 p){\n#ifdef GL_FRAGMENT_PRECISION_HIGH\nhighp vec2 q=mod(p,vec2(289.0));highp float h=fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);\n#else\nfloat h=fract(sin(dot(mod(p,vec2(61.0)),vec2(127.1,311.7)))*43758.5453);\n#endif\nreturn h;}
    vec3 skyColor(vec2 uv){vec3 color=mix(uSkyBottom,uSkyTop,smoothstep(.12,1.0,uv.y));
      // Broad atmosphere and a soft sun halo; no textures or extra render pass.
      float horizon=exp(-abs(uv.y-.32)*9.0);
      color=mix(color,mix(vec3(1.0,.94,.79),vec3(.45,.69,.73),uNight),horizon*.17);
      vec2 sunDelta=(uv-vec2(.76,.78))*vec2(1.25,1.0);
      float halo=exp(-dot(sunDelta,sunDelta)*19.0);
      color=mix(color,vec3(1.0,.96,.83),halo*.24*(1.0-uNight));
      float cloud=(sin(uv.x*8.0+uTime*.018)+sin(uv.x*19.0-uv.y*12.0+uTime*.012))*.5;
      float haze=smoothstep(.48,.80,uv.y)*(1.0-smoothstep(.82,.99,uv.y))*smoothstep(.40,.96,cloud)*.15;
      color=mix(color,vec3(.99,.97,.90),haze*(1.0-uNight));
      if(uNight>0.0){vec2 starCell=floor(uv*vec2(210.0,135.0));vec2 starLocal=fract(uv*vec2(210.0,135.0))-.5;
      float star=step(.988,hash2(starCell))*(1.0-smoothstep(.03,.19,length(starLocal)))*smoothstep(.5,.9,uv.y);
      float ribbon=uv.y-.74-.045*sin(uv.x*8.0+uTime*.06)-.025*sin(uv.x*19.0-uTime*.04);
      float glow=exp(-abs(ribbon)*35.0)*.25+exp(-abs(ribbon+.065)*53.0)*.12;
      color+=uNight*(vec3(.39,.86,.74)*glow+vec3(.55,.40,.84)*exp(-abs(ribbon-.04)*24.0)*.09+vec3(.72,.79,.98)*star*.7);}return color;}`;
  const VERTEX=`attribute vec3 aPosition;attribute vec3 aNormal;attribute vec4 aColor;uniform mat4 uMatrix;uniform float uOffset;varying vec3 vNormal;varying vec4 vColor;varying vec3 vWorld;
    void main(){vWorld=aPosition+vec3(0.0,0.0,uOffset);vNormal=aNormal;vColor=aColor;gl_Position=uMatrix*vec4(vWorld,1.0);}`;
  const FRAGMENT=`precision mediump float;varying vec3 vNormal;varying vec4 vColor;varying vec3 vWorld;uniform vec3 uEye;uniform vec2 uResolution;${SKY_CODE}
    void main(){vec3 n=normalize(vNormal),l=normalize(vec3(-.35,.85,.43)),view=normalize(uEye-vWorld);float hemi=n.y*.5+.5;
      // Wrapped diffuse and sky fill preserve silhouettes in all three worlds.
      float wrapped=max((dot(n,l)+.28)/1.28,0.0);
      vec3 ambient=mix(vec3(.30,.36,.37),vec3(.47,.57,.62),hemi);
      vec3 daylight=ambient+vec3(.57,.49,.35)*wrapped;
      vec3 lighting=mix(daylight,mix(vec3(.30,.39,.51),vec3(.53,.66,.79),hemi)+vec3(.25,.29,.32)*wrapped,uNight);
      float emission=clamp(vColor.a,0.0,1.0);
      float facing=clamp(dot(n,view),0.0,1.0),invF=1.0-facing,rim=invF*invF*invF;
      float spec=max(dot(n,normalize(l+view)),0.0);
      float gloss=pow(spec,38.0)*mix(.035,.52,emission)+pow(spec,9.0)*emission*.12;
      vec3 shaded=vColor.rgb*mix(lighting,vec3(1.13),emission)+mix(vec3(1.0,.95,.83),vec3(.77,.94,1.0),uNight)*gloss;
      shaded+=mix(vColor.rgb,vec3(.72,1.0,.96),.36)*rim*emission*.24;
      float depth=max(0.0,-vWorld.z),fog=smoothstep(36.0,70.0,depth);fog*=fog;
      if(fog>0.0){vec3 sky=skyColor(gl_FragCoord.xy/uResolution);
      vec3 mist=mix(uSkyBottom,sky,smoothstep(34.0,68.0,depth));
      shaded=mix(shaded,mist,fog);}
      gl_FragColor=vec4(shaded,1.0);}`;
  const SKY_VERTEX=`attribute vec2 aPosition;varying vec2 vUv;void main(){vUv=aPosition*.5+.5;gl_Position=vec4(aPosition,1.0,1.0);}`;
  const SKY_FRAGMENT=`precision mediump float;varying vec2 vUv;${SKY_CODE}void main(){gl_FragColor=vec4(skyColor(vUv),1.0);}`;
  function shader(gl,type,source){const out=gl.createShader(type);gl.shaderSource(out,source);gl.compileShader(out);if(!gl.getShaderParameter(out,gl.COMPILE_STATUS)){const msg=gl.getShaderInfoLog(out);gl.deleteShader(out);throw Error('Crystal scenery shader: '+msg);}return out;}
  function program(gl,vertex,fragment){const out=gl.createProgram(),vs=shader(gl,gl.VERTEX_SHADER,vertex),fs=shader(gl,gl.FRAGMENT_SHADER,fragment);gl.attachShader(out,vs);gl.attachShader(out,fs);gl.linkProgram(out);gl.deleteShader(vs);gl.deleteShader(fs);if(!gl.getProgramParameter(out,gl.LINK_STATUS)){const msg=gl.getProgramInfoLog(out);gl.deleteProgram(out);throw Error('Crystal scenery program: '+msg);}return out;}
  function scenery(chunk,theme){const m=new Mesh(),start=-chunk*CHUNK,end=start-CHUNK,seed=chunk*13+109;
    // One continuous solid deck under all three lanes; seam lines never imply
    // holes or jump mechanics that the original game does not contain.
    m.box(0,-.34,start-8,7.9,.43,16.02,theme.stoneAlt);
    for(let row=0;row<4;row++)for(let lane=0;lane<3;lane++){const z=start-row*4-2,x=(lane-1)*2.4,c=mul(theme.stone,.95+hash(seed+row*3+lane)*.09);m.bevel(x,.07,z,2.34,.07,3.94,.12,c);if(hash(seed+lane+row*17)>.58)m.leaf([x-.7,.147,z+.4],[x+.05,.147,z-.1],.018,mul(theme.stone,.78));}
    for(const side of [-1,1]){
      m.box(side*4.2,-.18,start-8,.56,.50,16,theme.bank);m.box(side*5.55,-.54,start-8,2.18,.18,16,theme.river);m.bevel(side*6.69,-.60,start-8,.86,.28,16,.10,mul(theme.bank,.94));m.bevel(side*7.46,-.63,start-8,.9,.67,16,.14,mul(theme.bank,.88));
      // The two fine lane inlays remain visible in every selected world.
      m.box(side*1.2,.15,start-8,.035,.008,16,[.87,.85,.68,.1]);
      for(let i=0;i<8;i++){const z=start-i*2-1; m.bevel(side*4.13,.30,z,.54,.14,1.92,.08,mul(theme.stone,.90));
        if(theme.id==='ember'){if(i%2===0)m.rock(side*(5.1+hash(seed+i)*.8),-.36,z,.12,.17,.12,seed+i,mul(theme.bank,1.16));}
        else if(i%2===0){m.leaf([side*5.06,-.348,z],[side*5.75,-.348,z-.1],.015,mul(theme.river,1.13,.16));m.leaf([side*5.55,-.347,z-.5],[side*6.14,-.347,z-.35],.012,mul(theme.river,.87,.12));}}
      for(let row=0;row<3;row++){const z=start-row*5.4-1.5,j=seed+row*37+side*8,height=2.3+hash(j)*4.4,x=side*(7.0+hash(j+1)*1.5);
        if(theme.id==='ember'){m.mesa(side*(8.1+hash(j+1)*1.3),-.60,z,2.0+hash(j+2)*.9,2.6,height+1.0,j,theme.cliff);m.mesa(side*11.7,-.7,z-1.4,3.2,3.2,height+2.0,j+100,theme.cliffDark);}
        else if(theme.id==='aurora'){m.rock(side*(6.7+hash(j+1)*1.2),-.60,z,.72+hash(j+2)*.65,1.1,6.5+hash(j+3)*3.4,j,theme.cliff);m.rock(side*9.3,-.7,z-1.1,1.7,2.2,8.6+hash(j+7)*3.0,j+100,theme.cliffDark);}
        else {m.rock(x,-.60,z,1.1+hash(j+2)*1.9,1.65+hash(j+3)*1.1,height,j,mul(theme.cliff,.92+hash(j+4)*.12));m.rock(side*(8.8+hash(j+7)*2),-.7,z-1.1,1.8,2.2,height*1.15,j+100,theme.cliffDark);}
        const cx=side*(6.5+hash(j+5)*.4),cz=z+1.6;
        m.rock(cx,-.4,cz,.65,.65,.45,j+9,theme.bank);
        const count=theme.id==='canyon'?3:theme.id==='aurora'?1:row===1?1:0;for(let k=0;k<count;k++)m.crystal(cx+side*k*.31,-.08,cz+(k-1)*.19,.20+hash(j+k+5)*.14,.65+hash(j+k+8)*1.6,k*.7,theme.decorCrystal);
        if(theme.id==='canyon'){m.rock(side*4.75,-.40,z+1.6,.38,.40,.45,j+81,mul(theme.bank,1.03));fern(m,side*4.75,.05,z+1.6,j,theme);}
        else if(theme.id==='aurora'&&row!==1){m.rock(side*4.9,-.40,z+1.6,.44,.46,.48,j+81,mul(theme.bank,1.03));for(let k=0;k<2;k++)mushroom(m,side*(4.88+k*.18),.07,z+1.5+(k-1)*.28,.35+hash(j+k)*.25,.18+hash(j+k+9)*.10);}
        else {m.rock(side*4.95,-.08,z+.7,.26,.28,.35,j,theme.bank);}
      }
    }
    // Tall ruined arches are scenery: their pillars stay beyond the walking
    // surface and the lowest stone is more than five metres above the scout.
    if(theme.id==='aurora'?chunk%2===0:chunk%5===2){const grotto=theme.id==='aurora',height=grotto?6.8:3.65;for(const side of [-1,1]){m.rock(side*5.7,-.1,start-8,.62,.75,height,seed+side,mul(theme.cliff,.95));if(!grotto)m.bevel(side*5.7,height-.50,start-8,.98,.75,.98,.13,theme.stoneAlt);}
      const radius=5.7;for(let i=0;i<13;i++){const a=i/13*Math.PI,b=(i+1)/13*Math.PI,aa=[Math.cos(a)*radius,height+Math.sin(a)*(grotto?1.8:2.25)],bb=[Math.cos(b)*radius,height+Math.sin(b)*(grotto?1.8:2.25)];
        if(theme.id==='canyon'){const depth=.7;m.quad([aa[0],aa[1],start-8+depth],[bb[0],bb[1],start-8+depth],[bb[0],bb[1]+.40,start-8+depth],[aa[0],aa[1]+.40,start-8+depth],mul(theme.stone,.95));m.quad([aa[0],aa[1]+.40,start-8+depth],[bb[0],bb[1]+.40,start-8+depth],[bb[0],bb[1]+.40,start-8-depth],[aa[0],aa[1]+.40,start-8-depth],theme.stone);}
        else m.cylinder([aa[0],aa[1],start-8],[bb[0],bb[1],start-8],grotto?.34:.43,mul(theme.cliff,1.08),7);
      }}
    return m;
  }
  function fern(m,x,y,z,seed,theme){const height=.28+hash(seed)*.23;for(let i=0;i<5;i++){const a=i/5*TAU;m.leaf([x,y,z],[x+Math.cos(a)*.35,y+height,z+Math.sin(a)*.35],.06,theme.leaf);m.leaf([x,y+height*.3,z],[x+Math.cos(a+.15)*.49,y+height*.4,z+Math.sin(a+.15)*.49],.07,mul(theme.leaf,1.12));}
    if(hash(seed+39)>.66){m.cylinder([x+.12,y,z],[x+.12,y+.37,z],.018,theme.leaf,5);m.sphere(x+.12,y+.38,z,.053,theme.flower,[1,1,1],6,3);}}
  function mushroom(m,x,y,z,height,r){m.cylinder([x,y,z],[x,y+height,z],.033,[.58,.71,.68,.07],5,.026);m.sphere(x,y+height,z,r,[.37,.83,.73,.27],[1,.42,1],6,3);m.disk(x,y+height-r*.15,z,r*.8,r*.8,[.72,.90,.76,.20],8);for(let i=0;i<3;i++){const a=i/3*TAU;m.disk(x+Math.cos(a)*r*.46,y+height+r*.32,z+Math.sin(a)*r*.46,.018,.018,[.79,.98,.85,.4],5);}}
  function palette(skin){const own=skin?.palette||(skin?.suit?skin:root.CrystalRun?.SKINS?.find(s=>s.id===skin)?.palette),out={...DEFAULT_PALETTE,...own};for(const key of Object.keys(out))out[key]=[out[key][0],out[key][1],out[key][2],0];return out;}
  function scout(m,model,time,p,motion=true){const x=Number(model.playerX)||0,z=PLAYER_Z,run=model.phase==='playing'||model.phase==='preview'||(model.phase==='menu'&&Number(model.distance)>0),phase=motion?(Number(model.distance)||0)*1.75:0,bob=motion?(run?Math.sin(phase*2)*.022:Math.sin(time*1.8)*.012):0,y=.15+bob;
    m.disk(x,.158,z,.38,.30,[.28,.37,.32,.03]);m.disk(x,.159,z,.23,.22,[.22,.31,.29]);
    for(const side of [-1,1]){const a=phase+(side<0?0:Math.PI),stride=run?Math.sin(a)*.28:0,lift=run?Math.max(0,-Math.cos(a))*.16:0,hip=[x+side*.15,y+.68,z],knee=[x+side*.17,y+.36+lift*.32,z+stride*.35-.04],ankle=[x+side*.17,y+.03+lift,z+stride];
      m.cylinder(hip,knee,.09,p.leg,9,.08);m.sphere(...knee,.092,p.trim,[1,.90,1],9,5);m.cylinder(knee,ankle,.067,p.leg,8,.058);m.sphere(ankle[0],ankle[1]+.045,ankle[2]-.052,.12,p.boot,[.90,.68,1.50],10,5);m.bevel(ankle[0],ankle[1]-.007,ankle[2]-.045,.21,.024,.31,.035,p.frame);
      const swing=run?-Math.sin(a)*.22:Math.sin(time*1.2+side)*.015,shoulder=[x+side*.31,y+1.09,z],elbow=[x+side*.37,y+.91,z+swing*.64],hand=[x+side*.36,y+.78,z+swing];m.sphere(...shoulder,.105,p.trim,[1,1,1],8,4);m.cylinder(shoulder,elbow,.075,p.arm,8,.062);m.sphere(...elbow,.069,p.frame,[1,1,1],8,4);m.cylinder(elbow,hand,.062,p.arm,8,.055);m.sphere(...hand,.071,p.head,[1,1.06,1],8,5);
    }
    m.sphere(x,y+.93,z,.36,p.suit,[.82,1.01,.56],12,7);m.bevel(x,y+.68,z+.03,.47,.085,.33,.08,p.frame);m.sphere(x,y+1.08,z+.16,.25,p.frame,[.9,1.02,.5],10,6);m.bevel(x,y+.82,z+.245,.32,.40,.12,.045,p.suit);m.bevel(x,y+1.03,z+.315,.20,.065,.027,.018,mul(p.light,1,.45));m.bevel(x,y+.91,z+.315,.12,.08,.026,.017,p.badge);m.cylinder([x,y+1.19,z],[x,y+1.29,z],.105,p.frame,10);
    m.sphere(x,y+1.40,z,.25,p.head,[1,1.12,.92],14,8);m.sphere(x,y+1.39,z-.20,.20,p.visor,[1,.55,.32],12,5);m.bevel(x,y+1.55,z+.018,.43,.035,.39,.09,p.trim);
    for(let i=0;i<3;i++)m.bevel(x,y+1.39+i*.025,z+.232,.13,.009,.012,.005,mul(p.trim,.65));
    for(const side of [-1,1])m.sphere(x+side*.24,y+1.39,z,.067,p.trim,[.62,1,1],8,5);
    if(Number(model.invulnerable)>0){const shield=[.65,.95,.92,.42];for(let i=0;i<12;i++){const a=i/12*TAU;m.sphere(x+Math.cos(a)*.45,y+.98+Math.sin(a)*.53,z+.02,.017,shield,[1,1,1],5,3);}}
  }
  function hazard(m,o,x,theme,time,rockShape,motion=true){const z=Number(o.z)||0;if(o.type==='rock'){m.disk(x,.155,z,.82,.91,mul(theme.stone,.62));m.rock(x,.145,z,.79,.89,rockShape.height,rockShape.seed,theme.rock);m.rock(x-.25,.20,z+.14,.30,.36,.62,7,mul(theme.rock,1.05));}
    else if(o.type==='spike'){m.disk(x,.154,z,.81,.90,mul(theme.stone,.62));m.bevel(x,.145,z,1.48,.11,1.68,.11,[.28,.27,.29]);m.bevel(x,.255,z,1.40,.024,1.59,.10,[.56,.21,.17]);for(const xx of [-.45,0,.45])for(const zz of [-.42,.30]){m.cylinder([x+xx,.275,z+zz],[x+xx,.88+(xx===0?.16:0),z+zz],.17,[.79,.25,.17],6,.012);m.disk(x+xx,.276,z+zz,.19,.19,[.31,.21,.20]);}for(const xx of [-.63,.63])m.bevel(x+xx,.285,z,.045,.01,1.16,.009,[.93,.61,.33]);}
    else if(o.type==='crystal'){const spin=motion?(o.spin||0):0,bob=motion?Math.sin(spin*1.5)*.07:0;m.ring(x,.158,z,.40,.35,[.56,.98,.88,.55]);m.disk(x,.154,z,.34,.34,mul(theme.stone,.72));m.disk(x,.155,z,.21,.21,[.46,.77,.68,.2]);m.crystal(x,.34+bob,z,.32,.97,spin,[.26,.92,.80,.52]);m.crystal(x-.09,.64+bob,z+.16,.043,.17,-(spin),[.90,1,.91,.70]);if(motion)for(let i=0;i<3;i++){const a=(spin)+i/3*TAU;m.sphere(x+Math.cos(a)*.37,.63+bob+Math.sin(a*2)*.12,z+Math.sin(a)*.37,.018,[.85,1,.85,.6],[1,1,1],5,3);}}
  }
  // Ephemeral renderer feedback; no save data or game-state writes.
  class RunFeedback{
    constructor(){this.reset();}
    reset(){this.model=null;this.lastElapsed=0;this.gems=0;this.hits=0;this.events=[];}
    update(model){
      const elapsed=Number(model.elapsed)||0,gems=Number(model.gems)||0,hits=Number(model.hits)||0;
      if(this.model!==model||elapsed<this.lastElapsed||gems<this.gems||hits<this.hits||model.phase==='menu'){
        this.model=model;this.lastElapsed=elapsed;this.gems=gems;this.hits=hits;this.events=[];return this.events;
      }
      this.events=this.events.filter(e=>elapsed-e.at<.6);
      if(['playing','over'].includes(model.phase)){
        if(gems>this.gems)this.events.push({kind:'pickup',at:elapsed,x:Number(model.playerX)||0,distance:Number(model.distance)||0});
        if(hits>this.hits)this.events.push({kind:'hit',at:elapsed,x:Number(model.playerX)||0,distance:Number(model.distance)||0});
      }
      this.events=this.events.slice(-8);this.lastElapsed=elapsed;this.gems=gems;this.hits=hits;return this.events;
    }
    append(mesh,model,motion=true){for(const e of this.update(model)){
      const age=Math.max(0,(Number(model.elapsed)||0)-e.at),p=clamp(age/.6,0,1),fade=1-p,green=e.kind==='pickup',color=green?[.43,.98,.81,.65]:[1,.28,.18,.65],z=PLAYER_Z+(Number(model.distance)||0)-e.distance;
      const ease=1-(1-p)*(1-p),radius=motion?.40+ease*.52:.58,y=.18+(green&&motion?p*.25:0),tint=mul(color,.65+fade*.35,color[3]*fade);
      mesh.ring(e.x,y,z,radius,radius-.045*fade,tint,green?24:8);
      if(motion)for(let i=0;i<(green?6:4);i++){const a=i/(green?6:4)*TAU+(green?.30:-.15),r=.26+ease*.47,height=.42+(green?Math.sin(p*Math.PI*.8)*(.55+(i%3)*.12):p*.24);mesh.crystal(e.x+Math.cos(a)*r,height,z+Math.sin(a)*r,.026*fade,.12*fade,a,tint);}
    }}
  }
  class Renderer{
    constructor(canvas){this.canvas=canvas;this.motionQuery=root.matchMedia?.('(prefers-reduced-motion: reduce)');this.disposed=false;this.staticKey='';this.staticCount=0;this.dynamicCount=0;this.drawCalls=0;this.rockShapes=new WeakMap();this.feedback=new RunFeedback();this.gl=canvas.getContext('webgl',{alpha:false,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false})||canvas.getContext('experimental-webgl');if(!this.gl)return;
      const gl=this.gl;this.sceneProgram=program(gl,VERTEX,FRAGMENT);this.skyProgram=program(gl,SKY_VERTEX,SKY_FRAGMENT);this.staticBuffer=gl.createBuffer();this.dynamicBuffer=gl.createBuffer();this.skyBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.skyBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]),gl.STATIC_DRAW);this.attrs={pos:gl.getAttribLocation(this.sceneProgram,'aPosition'),normal:gl.getAttribLocation(this.sceneProgram,'aNormal'),color:gl.getAttribLocation(this.sceneProgram,'aColor')};this.uniforms={};for(const name of ['uMatrix','uOffset','uEye','uResolution','uSkyTop','uSkyBottom','uNight','uTime'])this.uniforms[name]=gl.getUniformLocation(this.sceneProgram,name);this.skyUniforms={};for(const name of ['uSkyTop','uSkyBottom','uNight','uTime'])this.skyUniforms[name]=gl.getUniformLocation(this.skyProgram,name);this.skyPos=gl.getAttribLocation(this.skyProgram,'aPosition');this.resize(canvas.width||900,canvas.height||600);
    }
    resize(width,height,dpr=1){const ratio=clamp(Number(dpr)||1,1,2);this.width=Math.max(1,Math.floor((Number(width)||1)*ratio));this.height=Math.max(1,Math.floor((Number(height)||1)*ratio));if(this.canvas.width!==this.width)this.canvas.width=this.width;if(this.canvas.height!==this.height)this.canvas.height=this.height;}
    _bind(buffer){const gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,buffer);for(const id of [this.attrs.pos,this.attrs.normal,this.attrs.color])gl.enableVertexAttribArray(id);gl.vertexAttribPointer(this.attrs.pos,3,gl.FLOAT,false,40,0);gl.vertexAttribPointer(this.attrs.normal,3,gl.FLOAT,false,40,12);gl.vertexAttribPointer(this.attrs.color,4,gl.FLOAT,false,40,24);}
    _theme(theme,time,uniforms){const gl=this.gl;gl.uniform3fv(uniforms.uSkyTop,theme.top);gl.uniform3fv(uniforms.uSkyBottom,theme.bottom);gl.uniform1f(uniforms.uNight,theme.night);gl.uniform1f(uniforms.uTime,time);}
    _rockAppearance(o){
      let shape=this.rockShapes.get(o);
      if(!shape){const initialSpin=Number.isFinite(Number(o.spin))?Number(o.spin):0,id=Number.isFinite(Number(o.id))?Number(o.id):0;shape=Object.freeze({seed:Math.floor(initialSpin*111)+id*9973,height:1.1+(Math.sin(initialSpin)+1)*.035});this.rockShapes.set(o,shape);}
      return shape;
    }
    _appendObject(mesh,o,x,theme,time,motion=true){hazard(mesh,o,x,theme,time,o.type==='rock'?this._rockAppearance(o):null,motion);}
    draw(model,time=0,skin='classic',world='canyon',options={}){
      if(this.disposed||!this.gl)return;const gl=this.gl,theme=THEMES[typeof world==='string'?world:world?.id]||THEMES.canyon,distance=Number(model.distance)||0,motion=options.motion!==false&&!this.motionQuery?.matches,clock=motion?(Number(time)||0):0,chunk=Math.floor(distance/CHUNK),key=theme.id+':'+chunk;
      if(this.canvas.width!==this.width||this.canvas.height!==this.height)this.resize(this.canvas.width,this.canvas.height);
      if(key!==this.staticKey){const data=[];for(let i=chunk-1;i<=chunk+6;i++)for(const value of scenery(i,theme).data)data.push(value);gl.bindBuffer(gl.ARRAY_BUFFER,this.staticBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);this.staticCount=data.length/10;this.staticKey=key;}
      const dynamic=new Mesh();for(const o of model.objects||[]){if(['rock','spike','crystal'].includes(o.type)&&o.z<9&&o.z>-75)this._appendObject(dynamic,o,model.lanes?.[o.lane]??[-2.4,0,2.4][o.lane]??0,theme,clock,motion);}scout(dynamic,model,clock,palette(skin),motion);if(!options.preview&&options.feedback!==false)this.feedback.append(dynamic,model,motion);else this.feedback.reset();const dynLen=dynamic.data.length;gl.bindBuffer(gl.ARRAY_BUFFER,this.dynamicBuffer);if(!this.dynScratch||this.dynScratch.length<dynLen){this.dynScratch=new Float32Array(Math.max(dynLen,8192));gl.bufferData(gl.ARRAY_BUFFER,this.dynScratch.byteLength,gl.DYNAMIC_DRAW);}this.dynScratch.set(dynamic.data);gl.bufferSubData(gl.ARRAY_BUFFER,0,this.dynScratch.subarray(0,dynLen));this.dynamicCount=dynLen/10;
      const aspect=this.width/this.height,portrait=aspect<.85,preview=!!options.preview,eye=preview?[.15,2.7,4.30]:[0,portrait?5.6:3.40,portrait?10.9:5.45],target=preview?[0,1.0,-9]:[0,.73,portrait?-13:-15],fov=preview?49*Math.PI/180:portrait?Math.max(62*Math.PI/180,2*Math.atan(Math.tan(18.5*Math.PI/180)/aspect)):54*Math.PI/180,projection=perspective(fov,aspect,.1,130),matrix=multiply(projection,lookAt(eye,target));
      gl.viewport(0,0,this.canvas.width,this.canvas.height);gl.clearColor(...theme.bottom,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);this.drawCalls=0;
      gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.useProgram(this.skyProgram);gl.bindBuffer(gl.ARRAY_BUFFER,this.skyBuffer);gl.enableVertexAttribArray(this.skyPos);gl.vertexAttribPointer(this.skyPos,2,gl.FLOAT,false,0,0);this._theme(theme,clock,this.skyUniforms);gl.drawArrays(gl.TRIANGLES,0,6);this.drawCalls++;
      gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.useProgram(this.sceneProgram);this._theme(theme,clock,this.uniforms);gl.uniformMatrix4fv(this.uniforms.uMatrix,false,matrix);gl.uniform3fv(this.uniforms.uEye,eye);gl.uniform2f(this.uniforms.uResolution,this.canvas.width,this.canvas.height);gl.uniform1f(this.uniforms.uOffset,distance);this._bind(this.staticBuffer);gl.drawArrays(gl.TRIANGLES,0,this.staticCount);this.drawCalls++;
      gl.uniform1f(this.uniforms.uOffset,0);this._bind(this.dynamicBuffer);gl.drawArrays(gl.TRIANGLES,0,this.dynamicCount);this.drawCalls++;this.lastTheme=theme.id;this.lastDistance=distance;this.lastMatrix=matrix;this.lastEye=eye;
    }
    dispose(){if(this.disposed)return;this.disposed=true;this.rockShapes=new WeakMap();this.feedback.reset();const gl=this.gl;if(!gl)return;for(const b of [this.staticBuffer,this.dynamicBuffer,this.skyBuffer])gl.deleteBuffer(b);for(const p of [this.sceneProgram,this.skyProgram])gl.deleteProgram(p);this.staticCount=this.dynamicCount=0;gl.getExtension('WEBGL_lose_context')?.loseContext();}
    destroy(){this.dispose();}
  }
  return {Renderer,RunFeedback,THEMES,Mesh,CHUNK,PLAYER_Z,perspective,lookAt,multiply};
});
