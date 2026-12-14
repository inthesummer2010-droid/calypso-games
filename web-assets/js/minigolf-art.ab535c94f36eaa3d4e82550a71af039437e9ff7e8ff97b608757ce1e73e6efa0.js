/* Hand-built park dioramas for the shared Minigolf Cup courses and physics. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MinigolfArt = api;
})(typeof window === 'object' ? window : globalThis, function () {
  'use strict';
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const alphaColors = new Map();
  function withAlpha(color,alpha,fallback='#e66447') {
    const key=String(color)+'|'+alpha+'|'+fallback;
    if(alphaColors.has(key))return alphaColors.get(key);
    const source=typeof color==='string'?color.trim():'',hex=/^#([\da-f]{3}|[\da-f]{6}|[\da-f]{8})$/i.exec(source);
    let channels=null,opacity=1;
    if(hex){
      const value=hex[1].length===3?hex[1].replace(/./g,c=>c+c):hex[1];
      channels=[parseInt(value.slice(0,2),16),parseInt(value.slice(2,4),16),parseInt(value.slice(4,6),16)];
      if(value.length===8)opacity=parseInt(value.slice(6),16)/255;
    }else{
      const rgb=/^rgba?\(([^)]+)\)$/i.exec(source);
      if(rgb){
        const parts=rgb[1].replace(/[,/]/g,' ').trim().split(/\s+/);
        if((parts.length===3||parts.length===4)&&parts.every(v=>/^[+-]?(?:\d+\.?\d*|\.\d+)%?$/.test(v))){
          channels=parts.slice(0,3).map(v=>clamp(parseFloat(v)*(v.endsWith('%')?2.55:1),0,255));
          if(parts.length===4)opacity=clamp(parseFloat(parts[3])/(parts[3].endsWith('%')?100:1),0,1);
        }
      }
    }
    const result=channels?'rgba('+channels.join(',')+','+(opacity*clamp(Number(alpha)||0,0,1))+')':withAlpha(fallback,alpha,'#e66447');
    if(alphaColors.size>=128)alphaColors.clear();
    alphaColors.set(key,result);return result;
  }
  const PALS = [
    {sky:['#e0eef2','#f8f2db'],grass:'#71ad61',light:'#83bb70',dark:'#599449',rim:'#e7d3a8',side:'#b79c70',wood:'#b37b45',woodTop:'#dfb978',wallSide:'#8f5935',water:'#48a9bf',waterDeep:'#1f668c',sand:'#f0d191',tree:'#51834d',flower:'#ffdf88',flag:'#e66447'},
    {sky:['#e6eef6','#f7eee2'],grass:'#71a881',light:'#83b88d',dark:'#57916a',rim:'#ddd8cc',side:'#a5ab9e',wood:'#a2afb0',woodTop:'#e2e6d9',wallSide:'#748b8d',water:'#66b2cc',waterDeep:'#337c9d',sand:'#f0d6a7',tree:'#497565',flower:'#eba3ac',flag:'#ab638e'},
    {sky:['#e0ebf0','#f5e9c8'],grass:'#99ac5f',light:'#afbd73',dark:'#829648',rim:'#d9c9a4',side:'#af9869',wood:'#bd7758',woodTop:'#e4b08c',wallSide:'#865648',water:'#5faaa8',waterDeep:'#327a82',sand:'#ebcc8d',tree:'#697849',flower:'#ef9e58',flag:'#df8644'}
  ];
  const STYLE_PALS = {
    garden:PALS[0],stone:PALS[1],autumn:PALS[2],
    meadow:{...PALS[0],sky:['#e3f0ea','#fbf1ce'],grass:'#83b465',light:'#94c675',dark:'#6a9750',flower:'#edb555',flag:'#d88148'},
    botanical:{...PALS[0],sky:['#dceee8','#f6efdf'],grass:'#6caf7a',light:'#88be8a',dark:'#4e9362',rim:'#eedcb5',wood:'#bd8193',woodTop:'#e7c3b4',wallSide:'#946c75',tree:'#507f5e',flower:'#ec9cae',flag:'#c5638b'},
    coast:{...PALS[0],sky:['#d3edf3','#faf0d5'],grass:'#85b890',light:'#99c99e',dark:'#699a77',rim:'#f0d8b0',side:'#c6aa7c',wood:'#ba946c',woodTop:'#ecd0a2',wallSide:'#a17b5a',water:'#5cc9d3',waterDeep:'#3098ae',sand:'#f5deac',tree:'#62957b',flower:'#f5b75b',flag:'#3c91b5'},
    lily:{...PALS[0],sky:['#e3eee2','#f9eed6'],grass:'#79aa65',light:'#94be79',dark:'#608d51',rim:'#dad7af',side:'#a5ac79',water:'#65b3a0',waterDeep:'#3b897d',wood:'#bd9464',woodTop:'#e4c391',wallSide:'#8e714e',tree:'#678c50',flower:'#eba6bd',flag:'#c16b99'},
    clockwork:{...PALS[1],sky:['#e5e7ed','#f6eacf'],grass:'#7da08a',light:'#98b69a',dark:'#668572',rim:'#ded9ca',side:'#aaa594',wood:'#a6b8af',woodTop:'#dbe4d5',wallSide:'#6d8981',flower:'#e0b65e',flag:'#d39042'},
    alpine:{...PALS[1],sky:['#d9e9ef','#eaf0e3'],grass:'#6b9e79',light:'#88b68f',dark:'#507b5d',rim:'#d7d8c9',side:'#929d92',wood:'#9f9981',woodTop:'#d9d2b1',wallSide:'#6f7c72',tree:'#416e59',flower:'#d4c397',flag:'#e06e4b'}
  };
  const STYLE_VARIANTS = {garden:0,meadow:0,botanical:0,coast:0,lily:0,stone:1,clockwork:1,alpine:1,autumn:2};
  const PLAYER_COLORS = ['#2579b6','#d76849','#8a67b2','#d69a27'];
  const NO_COURSE = {start:[125,480],cup:[770,126],par:3,walls:[[260,95,30,240],[460,250,30,260],[610,100,25,170]],sand:[[350,380,90,75]],water:[[535,135,65,90]]};
  const noise = (i) => { const v = Math.sin(i * 91.927 + 3.1) * 43758.5453; return v - Math.floor(v); };
  function makeCanvas(canvas, w, h) {
    const doc = canvas?.ownerDocument || (typeof document === 'object' ? document : null);
    if (!doc?.createElement) return null;
    try { const out=doc.createElement('canvas');out.width=w;out.height=h;return out; }
    catch { return null; }
  }
  function context2d(canvas) {
    try { return canvas?.getContext?.('2d') || null; } catch { return null; }
  }
  class Renderer {
    constructor(canvas) {
      this.canvas=canvas;this.ctx=context2d(canvas);this.width=0;this.height=0;this.dpr=1;
      this.rotation=0;this.scale=1;this.tilt=.84;this.cx=0;this.cy=0;this.cache=null;this.cacheKey='';this.cacheCourse=null;this.solidCacheKey='';this.solidCache=new Map();this.bakingSolids=false;this.particles=[];this.previous=null;this.disposed=false;this.materials=new Map();this.motionQuery=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
    }
    resize(width,height,dpr=1) {
      const w=Math.max(1,Number(width)||1),h=Math.max(1,Number(height)||1),ratio=clamp(Number(dpr)||1,1,2);
      if(w===this.width&&h===this.height&&ratio===this.dpr)return;
      this.width=w;this.height=h;this.dpr=ratio;this.rotation=w<h*.95?-Math.PI/2:0;
      this.canvas.width=Math.round(w*ratio);this.canvas.height=Math.round(h*ratio);
      // The rim and decorative planting lie outside the playable footprint.
      const portrait=this.rotation!==0;this.scale=Math.min(w/(portrait?744:1050),h/(portrait?900:660));
      this.cx=w/2;this.cy=h*.54;this.cacheKey='';this.materials.clear();
    }
    project(x,y,z=0) { return this._project(x,y,z+13); }
    _project(x,y,z=0) {
      const cos=Math.cos(this.rotation),sin=Math.sin(this.rotation),dx=x-450,dy=y-300;
      return {x:this.cx+(dx*cos-dy*sin)*this.scale,y:this.cy+(dx*sin+dy*cos)*this.scale*this.tilt-z*this.scale};
    }
    unproject(x,y) {
      const u=(x-this.cx)/this.scale,v=(y-this.cy+13*this.scale)/(this.scale*this.tilt),cos=Math.cos(this.rotation),sin=Math.sin(this.rotation);
      return {x:450+u*cos+v*sin,y:300-u*sin+v*cos};
    }
    _path(points,z=0) {
      const c=this.ctx;c.beginPath();points.forEach((p,i)=>{const a=this._project(p[0],p[1],p[2]??z);if(i)c.lineTo(a.x,a.y);else c.moveTo(a.x,a.y);});c.closePath();
    }
    _poly(points,fill,stroke,z=0,line=1) {
      const c=this.ctx;c.lineCap='round';c.lineJoin='round';this._path(points,z);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=Math.max(.55,line*this.scale);c.stroke();}
    }
    _rect(x,y,w,h,fill,stroke,z=0,line=1) {this._poly([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill,stroke,z,line);}
    // Gradients use projected coordinates and are reused until the viewport changes.
    _gradient(x,y,w,h,colors,z=13) {
      const key=[x,y,w,h,z,...colors].join('|');if(this.materials.has(key))return this.materials.get(key);
      const a=this._project(x,y,z),b=this._project(x+w,y+h,z),g=this.ctx.createLinearGradient(a.x,a.y,b.x,b.y);
      colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));this.materials.set(key,g);return g;
    }
    _line(points,color,width=1,z=0) {
      const c=this.ctx;c.lineCap='round';c.lineJoin='round';c.beginPath();points.forEach((p,i)=>{const a=this._project(p[0],p[1],p[2]??z);if(i)c.lineTo(a.x,a.y);else c.moveTo(a.x,a.y);});c.strokeStyle=color;c.lineWidth=Math.max(.6,width*this.scale);c.stroke();
    }
    _ellipse(x,y,rx,ry,fill,z=0,stroke=null) {
      const c=this.ctx,p=this._project(x,y,z),portrait=this.rotation!==0;c.beginPath();c.ellipse(p.x,p.y,(portrait?ry:rx)*this.scale,(portrait?rx:ry)*this.scale*this.tilt,0,0,TAU);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=Math.max(.75,1.5*this.scale);c.stroke();}
    }
    _roundPath(x,y,w,h,radius=5,z=13) {
      // The view only rotates by quarter turns. Use the same smooth screen-space
      // contour everywhere, without rounding some projected coordinates to pixels.
      const c=this.ctx,a=this._project(x,y,z),b=this._project(x+w,y+h,z);
      c.beginPath();c.roundRect(Math.min(a.x,b.x),Math.min(a.y,b.y),Math.abs(b.x-a.x),Math.abs(b.y-a.y),Math.min(radius*this.scale,Math.abs(b.x-a.x)/2,Math.abs(b.y-a.y)/2));
    }
    _roundRect(x,y,w,h,fill,stroke,z=13,radius=5,line=1.5) {
      const c=this.ctx;this._roundPath(x,y,w,h,radius,z);
      if(fill){c.fillStyle=fill;c.fill();}
      if(stroke){c.lineCap='round';c.lineJoin='round';c.lineWidth=Math.max(.75,line*this.scale);c.strokeStyle=stroke;c.stroke();}
    }
    _box(x,y,w,h,z,top,side,edge,baseHeight=0) {
      const c=this.ctx,s=this.scale,a=this._project(x,y,z),b=this._project(x+w,y+h,z),left=Math.min(a.x,b.x),upper=Math.min(a.y,b.y),width=Math.abs(a.x-b.x),height=Math.abs(a.y-b.y),lift=Math.max(0,(z-baseHeight)*s),radius=Math.min(5*s,width/2,height/2);
      c.save();c.shadowColor='#173d2926';c.shadowBlur=5*s;c.shadowOffsetY=2*s;
      c.beginPath();c.roundRect(left,upper,width,height+lift,radius);c.fillStyle=side;c.fill();c.restore();
      this._roundRect(x,y,w,h,top,edge,z,5);
      const sheen=c.createLinearGradient(0,upper,0,upper+Math.max(1,height));sheen.addColorStop(0,'#fff9e32b');sheen.addColorStop(1,'#fff9e300');
      this._roundRect(x,y,w,h,sheen,null,z,5);
    }
    _static(course,pal) {
      const c=this.ctx,w=this.width,h=this.height,s=this.scale;
      const bg=c.createLinearGradient(0,0,0,h);bg.addColorStop(0,pal.sky[0]);bg.addColorStop(1,pal.sky[1]);c.fillStyle=bg;c.fillRect(0,0,w,h);
      // A warm park path surrounds an elevated lawn. Its edge is a visual rim,
      // while ball centres are still constrained by the original 45..855 bounds.
      this._ellipse(458,315,507,327,'#3a584a16');
      this._roundRect(-15,-22,930,644,'#eee1c2','#fff4dc',0,5);
      for(let i=0;i<70;i++){const x=-5+noise(i+30)*910,y=-14+noise(i+90)*625;this._line([[x,y],[x+4,y+2]],'#c5b89726',1);}
      this._box(28,28,844,544,12,pal.rim,pal.side,'#fff1d1');
      const near=this._project(36,36,13),far=this._project(864,564,13),grass=c.createLinearGradient(near.x,near.y,far.x,far.y);
      grass.addColorStop(0,pal.light);grass.addColorStop(1,pal.grass);
      this._roundRect(36,36,828,528,grass,null,13,5);
      this._roundPath(36,36,828,528,5,13);c.save();c.clip();
      for(let x=36;x<864;x+=48)this._rect(x,36,24,528,'#f1f6d908',null,13);
      // Regular, low-contrast blades stay stable when the course is redrawn.
      for(let row=0;row<14;row++)for(let col=0;col<24;col++){
        const x=48+col*35+(row%2)*6,y=52+row*37;
        this._line([[x,y+2],[x+1,y-1]],withAlpha(pal.dark,24/255,'#599449'),.7,13);
      }
      const center=this._project(450,300,13),shade=c.createRadialGradient(center.x,center.y,100*s,center.x,center.y,470*s);
      shade.addColorStop(0,'#244e3500');shade.addColorStop(1,'#244e351b');c.fillStyle=shade;c.fillRect(0,0,w,h);c.restore();
      this._roundRect(36,36,828,528,null,'#f2edc3',13,5);
      // Discrete brass fasteners make the edge read as constructed stonework.
      for(let x=60;x<855;x+=62){this._ellipse(x,31,1.7,1.7,'#c09b57',13);this._ellipse(x,569,1.7,1.7,'#c09b57',13);}
      for(let y=65;y<545;y+=65){this._ellipse(31,y,1.7,1.7,'#c09b57',13);this._ellipse(869,y,1.7,1.7,'#c09b57',13);}
      // Hazards keep the exact rectangular footprint used by the existing model.
      for(const r of course.sand||[])this._sand(r,pal);
      for(const r of course.water||[])this._waterBase(r,pal);
      for(const r of course.bridges||[])this._bridge(r,pal);
      for(const r of course.boosts||[])this._boostBase(r,pal);
      for(const g of course.gates||[])this._gateTrack(g);
      // Tee markings are helpful orientation clues and carry no collision.
      const tee=course.start||[125,480];this._ellipse(tee[0],tee[1],27,24,'#bddd9a73',13);this._ellipse(tee[0],tee[1],25,22,'#ffffff00',13,'#eff7c5');
      const pt=this._project(tee[0]-28,tee[1],13);c.save();c.translate(pt.x,pt.y);c.rotate(this.rotation);c.fillStyle='#f6f5d0';c.font=`700 ${Math.max(8,s*10)}px system-ui`;c.textAlign='center';c.textBaseline='middle';c.fillText('TEE',0,0);c.restore();
    }
    _sand([x,y,w,h],pal) {
      const c=this.ctx,a=this._project(x,y,13),b=this._project(x+w,y+h,13),g=c.createLinearGradient(a.x,a.y,b.x,b.y);
      g.addColorStop(0,'#f3dca9');g.addColorStop(1,pal.sand);
      this._roundRect(x,y,w,h,g,'#f7e6bc',13,10);
      this._roundPath(x+2,y+2,w-4,h-4,8,13);c.save();c.clip();
      for(let i=0;i<65;i++){const xx=x+5+noise(i+x)*Math.max(1,w-10),yy=y+5+noise(i+y+5)*Math.max(1,h-10);this._ellipse(xx,yy,.7+noise(i)*.8,.6,'#b3914a30',13);}
      for(let i=0;i<3;i++){const yy=y+12+i*(h-22)/3;this._line([[x+8,yy],[x+w-8,yy]],'#fff0c94a',1,13);}
      c.restore();
    }
    _waterBase([x,y,w,h],pal) {
      const c=this.ctx,a=this._project(x,y,13),b=this._project(x+w,y+h,13);
      // All shore layers remain inside the original hazardous rectangle.
      c.save();c.shadowColor='#214d4430';c.shadowBlur=4*this.scale;
      this._roundRect(x+1,y+1,w-2,h-2,'#d6d4ad',null,13,14);c.restore();
      this._roundRect(x+2,y+2,w-4,h-4,'#e8e7c7',null,13,13);
      const water=c.createLinearGradient(a.x,a.y,b.x,b.y);
      water.addColorStop(0,'#7ecbd9');water.addColorStop(.55,'#64becb');water.addColorStop(1,'#4bafaf');
      this._roundRect(x+4,y+4,w-8,h-8,water,'#c4ece3',13,11);
      const reflect=c.createLinearGradient(a.x,a.y,b.x,b.y);reflect.addColorStop(0,'#e8fcf122');reflect.addColorStop(1,'#2c838a16');
      this._roundRect(x+5,y+5,w-10,h-10,reflect,null,13,10);
      this._roundPath(x+5,y+5,w-10,h-10,10,13);c.save();c.clip();
      this._ellipse(x+w*.28,y+h*.25,w*.26,Math.min(12,h*.12),'#e4f9ee12',13);
      for(let i=0;i<4;i++){const xx=x+10+i*(w-20)/3;this._line([[xx,y+6],[xx+3,y+6]],'#f5f8db70',1,13);}
      c.restore();
    }
    _water(r,time,pal) {
      const [x,y,w,h]=r,c=this.ctx;this._roundPath(x+5,y+5,w-10,h-10,10,13);c.save();c.clip();
      const rows=Math.max(3,Math.min(13,Math.ceil(h/32)));
      for(let i=0;i<rows;i++){
        const yy=y+12+(i+.5)*(h-24)/rows,shift=Math.sin(time*.85+i*1.7)*2.5;
        c.beginPath();
        for(let j=0;j<=12;j++){
          const xx=x+8+j*(w-16)/12,p=this._project(xx+shift,yy+Math.sin(j*.75+i+time*.7)*1.7,13);
          if(j)c.lineTo(p.x,p.y);else c.moveTo(p.x,p.y);
        }
        c.strokeStyle=i%2?'#e1faf337':'#d9f7f154';c.lineWidth=Math.max(.65,1.1*this.scale);c.stroke();
      }
      for(let i=0;i<3;i++){
        const xx=x+w*(.23+i*.26)+Math.sin(time*.6+i)*2,yy=y+h*(.24+(i%2)*.43),alpha=.32+Math.sin(time*.8+i)*.08;
        c.globalAlpha=alpha;this._ellipse(xx,yy,3.5,1,'#f1fff5',13);
        if(i===1)this._line([[xx,yy-2],[xx,yy+2]],'#f1fff5',.8,13);
      }
      c.restore();
    }
    _lilies(r,bridges,time) {
      const [x,y,w,h]=r;
      for(let i=0;i<8;i++){
        const xx=x+17+noise(i+201)*Math.max(1,w-34),yy=y+22+noise(i+731)*Math.max(1,h-44);
        if((bridges||[]).some(b=>xx>b.x-11&&xx<b.x+b.w+11&&yy>b.y-11&&yy<b.y+b.h+11))continue;
        this._ellipse(xx,yy,7.5,6,'#407f59aa',13);this._line([[xx,yy],[xx+5,yy-4]],'#75ad7e',1,13);
        if(i%3===0){const p=this._project(xx,yy,15),c=this.ctx,s=this.scale;for(let j=0;j<5;j++){const a=j/5*TAU+Math.sin(time*.5)*.05;c.beginPath();c.ellipse(p.x+Math.cos(a)*2*s,p.y+Math.sin(a)*1.5*s,2.4*s,1.9*s,a,0,TAU);c.fillStyle='#f3c9d7';c.fill();}c.fillStyle='#efce71';c.beginPath();c.arc(p.x,p.y,1.4*s,0,TAU);c.fill();}
      }
    }
    _bridge(r,pal) {
      if(this._drawSolid('bridge',r))return;
      const {x,y,w,h}=r,c=this.ctx;
      // Every plank is inside the model's safe deck; the pale border is paint,
      // not a raised railing or a second collision shape.
      this._roundRect(x,y,w,h,'#c3a06c','#fff1d1',13,5);
      this._roundPath(x,y,w,h,5,13);c.save();c.clip();
      const across=w>h;
      if(across){for(let xx=x+14;xx<x+w;xx+=14)this._line([[xx,y],[xx,y+h]],'#8263434a',1,13);this._line([[x,y+3],[x+w,y+3]],'#f5e3b76b',1.5,13);this._line([[x,y+h-3],[x+w,y+h-3]],'#f5e3b76b',1.5,13);}
      else {for(let yy=y+14;yy<y+h;yy+=14)this._line([[x,yy],[x+w,yy]],'#8263434a',1,13);this._line([[x+3,y],[x+3,y+h]],'#f5e3b76b',1.5,13);this._line([[x+w-3,y],[x+w-3,y+h]],'#f5e3b76b',1.5,13);}
      const length=across?w:h;
      for(let i=8;i<length-6;i+=24){if(across){this._ellipse(x+i,y+4,1,1,'#705846',13);this._ellipse(x+i,y+h-4,1,1,'#705846',13);}else {this._ellipse(x+4,y+i,1,1,'#705846',13);this._ellipse(x+w-4,y+i,1,1,'#705846',13);}}
      c.restore();
    }
    _boostBase(r,pal) {
      const {x,y,w,h}=r,c=this.ctx,a=this._project(x,y,13),b=this._project(x+w,y+h,13);
      c.save();c.shadowColor='#f1bd5060';c.shadowBlur=9*this.scale;
      this._roundRect(x+1,y+1,w-2,h-2,'#bc8947',null,13,9);c.restore();
      const face=c.createLinearGradient(a.x,a.y,b.x,b.y);face.addColorStop(0,'#edc875');face.addColorStop(1,'#e3b25d');
      this._roundRect(x+1,y+1,w-2,h-4,face,'#f8df9e',13,9);
      this._roundRect(x+4,y+4,w-8,h-10,null,'#fff1c039',13,6,.8);
    }
    _boost(r,time) {
      const {x,y,w,h}=r,c=this.ctx,dx=Number(r.dx)||0,dy=Number(r.dy)||0,length=Math.hypot(dx,dy)||1,ux=dx/length,uy=dy/length;
      this._roundPath(x+4,y+4,w-8,h-10,6,13);c.save();c.clip();
      const extent=Math.abs(ux)*w+Math.abs(uy)*h,spacing=24,shift=(time*14)%spacing;
      for(let i=-1;i<=Math.ceil(extent/spacing)+1;i++){
        const d=i*spacing-extent*.5+shift,cx=x+w*.5+ux*d,cy=y+h*.5+uy*d,fade=Math.max(0,1-Math.abs(d)/(extent*.5+8));
        c.globalAlpha=.16+.7*fade;
        this._line([[cx-ux*5-uy*7,cy-uy*5+ux*7],[cx+ux*3,cy+uy*3],[cx-ux*5+uy*7,cy-uy*5-ux*7]],'#fff7da',3,13);
      }
      c.restore();
    }
    _bumper(r,pal,time) {
      // Only the rigid body is baked. Time-dependent accents belong here, live.
      if(!this._drawSolid('bumper',r))this._bumperBase(r,pal);
    }
    _bumperBase(r,pal) {
      const {x,y}=r,rad=Math.max(3,Number(r.r)||18),p=this._project(x,y,13),top=this._project(x,y,27),c=this.ctx;
      c.save();c.shadowColor='#173d2926';c.shadowBlur=5*this.scale;this._ellipse(x+3,y+4,rad+1,rad*.77,'#193c3326',13);c.restore();
      const rx=rad*this.scale,ry=rad*this.scale*this.tilt;
      c.beginPath();c.ellipse(p.x,p.y,rx,ry,0,0,TAU);c.fillStyle='#4e7168';c.fill();
      c.beginPath();c.moveTo(top.x-rx,top.y);c.lineTo(p.x-rx,p.y);c.bezierCurveTo(p.x-rx,p.y+ry*1.35,p.x+rx,p.y+ry*1.35,p.x+rx,p.y);c.lineTo(top.x+rx,top.y);c.fillStyle='#46796d';c.fill();
      this._ellipse(x,y,rad,rad,'#83b894',27,'#fff1d1');this._ellipse(x,y,rad*.76,rad*.76,pal.woodTop,27,'#536c5340');
      this._ellipse(x,y,rad*.2,rad*.2,'#e9eac6',28,'#7c936653');
      for(let i=0;i<8;i++){const a=i/8*TAU;this._ellipse(x+Math.cos(a)*rad*.83,y+Math.sin(a)*rad*.83,1,1,'#e3eacc',28);}
      // The rubber stripe marks the full physical radius; the wooden inset is
      // decoration and does not shrink the collider.
    }
    _gateRect(g,time,model) {
      const helper=model.constructor?.gateRect||(typeof globalThis==='object'?globalThis.Minigolf?.Model?.gateRect:null);
      if(typeof helper==='function')return helper(g,time);
      const offset=Math.sin(time*TAU/(Number(g.period)||1)+(Number(g.phase)||0))*(Number(g.travel)||0);
      return [g.x+(g.axis==='x'?offset:0),g.y+(g.axis==='y'?offset:0),g.w,g.h];
    }
    _gate(g,time,model,pal) {
      const r=this._gateRect(g,time,model),[x,y,w,h]=r,z=31;
      this._box(x,y,w,h,z,'#94b8ad','#517c72','#edf3d9',13);
      // Alternating bands identify a moving park boom, while its rectangle is
      // exactly the one used by the shared model at this simulation time.
      this._roundPath(x,y,w,h,5,z);this.ctx.save();this.ctx.clip();
      const stripe=w>h;
      if(stripe){for(let xx=x-10;xx<x+w;xx+=24)this._poly([[xx,y],[xx+9,y],[xx+9+h,y+h],[xx+h,y+h]],'#426e6385',null,z);}
      else {for(let yy=y-10;yy<y+h;yy+=24)this._poly([[x,yy],[x,yy+9],[x+w,yy+9+w],[x+w,yy+w]],'#426e6385',null,z);}
      this.ctx.restore();
      const center=[x+w/2,y+h/2];this._ellipse(center[0],center[1],3,3,'#e9d49b',z);
    }
    _gateTrack(g) {
      const travel=Math.abs(Number(g.travel)||0),mx=g.x+g.w/2,my=g.y+g.h/2;
      const a=g.axis==='x'?[mx-travel,my]:[mx,my-travel],b=g.axis==='x'?[mx+travel,my]:[mx,my+travel];
      this._line([a,b],'#24493b38',2,13);this._ellipse(...a,2.5,2.5,'#eeead09c',13);this._ellipse(...b,2.5,2.5,'#eeead09c',13);
    }
    _wall(r,pal,variant) {
      if(this._drawSolid('wall',r))return;
      const [x,y,w,h]=r,c=this.ctx,z=32;
      this._box(x,y,w,h,z,pal.woodTop,pal.wallSide,'#fff1d1',13);
      this._roundPath(x,y,w,h,5,z);c.save();c.clip();
      // All materials use the same quiet seams, oriented across the long axis.
      if(h>=w){for(let yy=y+24;yy<y+h-4;yy+=32)this._line([[x+2,yy],[x+w-2,yy]],'#715d482b',.9,z);}
      else {for(let xx=x+24;xx<x+w-4;xx+=32)this._line([[xx,y+2],[xx,y+h-2]],'#715d482b',.9,z);}
      c.restore();
    }
    _drawSolid(kind,r) {
      if(this.bakingSolids)return false;
      const index=this.cacheCourse?.[kind==='wall'?'walls':kind==='bumper'?'bumpers':'bridges']?.indexOf(r)??-1;
      const sprite=this.solidCache.get(kind+':'+index);if(!sprite)return false;
      const anchor=this._project(kind==='wall'?r[0]:r.x,kind==='wall'?r[1]:r.y,13);
      this.ctx.drawImage(sprite.canvas,sprite.x+(anchor.x-sprite.anchor.x),sprite.y+(anchor.y-sprite.anchor.y),sprite.w,sprite.h);return true;
    }
    _cacheSolids(course,pal,variant) {
      this.solidCache.clear();
      // Keys use the current course and array index, never obstacle identity or
      // bumper position. A moving bumper translates the same rigid-body sprite.
      const actual=this.ctx;this.bakingSolids=true;
      try{
        for(const kind of ['wall','bumper','bridge']){
          const items=(kind==='wall'?course.walls:kind==='bumper'?course.bumpers:course.bridges)||[];
          for(let index=0;index<items.length;index++){
            const r=items[index],rad=kind==='bumper'?Math.max(3,Number(r.r)||18):0,wx=kind==='wall'?r[0]:r.x-rad,wy=kind==='wall'?r[1]:r.y-rad,ww=kind==='wall'?r[2]:kind==='bumper'?rad*2:r.w,wh=kind==='wall'?r[3]:kind==='bumper'?rad*2:r.h,z=kind==='wall'?32:kind==='bumper'?28:13;
            const a=this._project(wx,wy,z),b=this._project(wx+ww,wy+wh,z),pad=(kind==='bumper'?12:8)*this.scale;
            const x=Math.floor((Math.min(a.x,b.x)-pad)*this.dpr)/this.dpr,y=Math.floor((Math.min(a.y,b.y)-pad)*this.dpr)/this.dpr,w=Math.ceil((Math.max(a.x,b.x)+pad-x)*this.dpr),h=Math.ceil((Math.max(a.y,b.y)+(z-13)*this.scale+pad-y)*this.dpr);
            const canvas=makeCanvas(this.canvas,w,h),ctx=context2d(canvas);if(!ctx)continue;
            try{
              this.ctx=ctx;ctx.setTransform(this.dpr,0,0,this.dpr,-x*this.dpr,-y*this.dpr);ctx.lineCap='round';ctx.lineJoin='round';
              if(kind==='wall')this._wall(r,pal,variant);else if(kind==='bumper')this._bumperBase(r,pal);else this._bridge(r,pal);
            }finally{this.ctx=actual;}
            this.solidCache.set(kind+':'+index,{canvas,x,y,w:canvas.width/this.dpr,h:canvas.height/this.dpr,anchor:this._project(kind==='wall'?r[0]:r.x,kind==='wall'?r[1]:r.y,13)});
          }
        }
      }finally{this.ctx=actual;this.bakingSolids=false;}
    }
    _tree(x,y,size,pal,time,variant=0) {
      const c=this.ctx,p=this._project(x,y,13),s=this.scale*size,wind=Math.sin(time*.9+x*.1)*s*.07;
      this._ellipse(x+6,y+5,size*.55,size*.24,'#28593d26',13);
      c.fillStyle='#8c684a';c.beginPath();c.roundRect(p.x-s*.07,p.y-s*.74,s*.14,s*.74,Math.max(1,s*.04));c.fill();
      c.strokeStyle='#9c7852';c.lineWidth=Math.max(1,s*.06);c.beginPath();c.moveTo(p.x,p.y-s*.2);c.lineTo(p.x-s*.14,p.y-s*.85);c.moveTo(p.x,p.y-s*.35);c.lineTo(p.x+s*.17,p.y-s*.93);c.stroke();
      const shades=[pal.tree,variant===2?'#ad874b':'#709657',variant===2?'#d3aa61':'#87ab6b'];
      for(let i=0;i<5;i++){c.beginPath();c.ellipse(p.x+((i%3)-1)*s*.25+wind,p.y-s*(.83+Math.floor(i/3)*.26),s*(i===4?.36:.32),s*.29,0,0,TAU);c.fillStyle=shades[i%3];c.fill();}
      c.beginPath();c.ellipse(p.x-s*.16+wind,p.y-s*1.1,s*.19,s*.11,-.35,0,TAU);c.fillStyle='#bfd38b45';c.fill();
      for(let i=0;i<11;i++){const xx=p.x+(noise(i+x)-.5)*s*.78+wind,yy=p.y-s*(.69+noise(i+y)*.55);c.beginPath();c.ellipse(xx,yy,s*.045,s*.022,-.4,0,TAU);c.fillStyle=i%2?'#c8d79155':'#26492d17';c.fill();}
    }
    _planter(x,y,w,h,pal,time) {
      this._ellipse(x+w/2,y+h/2+4,w*.6,h*.7,'#36523c20',13);this._box(x,y,w,h,21,pal.rim,pal.side,'#fff1d160');
      for(let i=0;i<8;i++){const xx=x+3+noise(i+x)*Math.max(1,w-6),yy=y+3+noise(i+y)*Math.max(1,h-6),p=this._project(xx,yy,22+noise(i+32)*5),r=Math.max(1.5,this.scale*3);this._ellipse(xx,yy,4,4,pal.tree,21);this.ctx.fillStyle=i%2?pal.flower:'#faf4d3';this.ctx.beginPath();this.ctx.arc(p.x+Math.sin(time*.8+i)*r*.15,p.y-r,r,0,TAU);this.ctx.fill();}
    }
    _bench(x,y,rot,pal) {
      // Decorative furniture is always outside the playable bounds.
      const c=this.ctx,p=this._project(x,y,13),s=this.scale;c.save();c.translate(p.x,p.y);c.rotate(rot);
      c.fillStyle='#3d55493b';c.fillRect(-23*s,4*s,51*s,10*s);c.fillStyle='#6e6857';c.fillRect(-17*s,0,4*s,11*s);c.fillRect(15*s,0,4*s,11*s);
      for(let i=0;i<3;i++){c.fillStyle=i%2?'#c39861':'#dcba82';c.fillRect(-24*s,(-10+i*4)*s,48*s,3*s);}
      c.fillStyle='#b58655';c.fillRect(-24*s,-23*s,48*s,8*s);c.fillStyle='#edc98a';c.fillRect(-24*s,-24*s,48*s,2*s);c.restore();
    }
    _shrub(x,y,pal,time) {
      const c=this.ctx,p=this._project(x,y,13),s=this.scale,wind=Math.sin(time*.8+x)*s;
      this._ellipse(x+2,y+2,13,9,'#2e4e3b20',13);
      for(let i=0;i<4;i++){c.beginPath();c.ellipse(p.x+(i%2?6:-5)*s+wind,p.y-(4+Math.floor(i/2)*5)*s,(i%2?8:7)*s,6*s,0,0,TAU);c.fillStyle=i%2?'#88a75d':pal.tree;c.fill();}
      c.beginPath();c.ellipse(p.x-3*s+wind,p.y-11*s,5*s,2.4*s,-.2,0,TAU);c.fillStyle='#d0d79950';c.fill();
    }
    _lamp(x,y) {
      const c=this.ctx,p=this._project(x,y,13),top=this._project(x,y,61),s=this.scale;
      this._ellipse(x+2,y+2,9,5,'#264d3026',13);c.strokeStyle='#65745f';c.lineWidth=Math.max(1,2*s);c.beginPath();c.moveTo(p.x,p.y);c.lineTo(top.x,top.y);c.stroke();
      c.fillStyle='#5c6c5c';c.fillRect(top.x-5*s,top.y-12*s,10*s,12*s);c.fillStyle='#fff0b6';c.fillRect(top.x-3*s,top.y-10*s,6*s,8*s);
      c.fillStyle='#657460';c.beginPath();c.moveTo(top.x-7*s,top.y-12*s);c.lineTo(top.x,top.y-17*s);c.lineTo(top.x+7*s,top.y-12*s);c.closePath();c.fill();
    }
    _pine(x,y,size,pal,time) {
      const c=this.ctx,p=this._project(x,y,13),s=this.scale*size,wind=Math.sin(time*.9+x)*s*.015;
      this._ellipse(x+4,y+3,size*.4,size*.18,'#234d3426',13);c.fillStyle='#8c7452';c.fillRect(p.x-s*.05,p.y-s*.36,s*.1,s*.36);
      for(let i=0;i<3;i++){const top=p.y-s*(1.07-i*.24),base=p.y-s*(.35-i*.04),half=s*(.27+i*.07);c.beginPath();c.moveTo(p.x+wind,top);c.lineTo(p.x+half,base);c.lineTo(p.x-half,base);c.closePath();c.fillStyle=['#88af88','#659479',pal.tree][i];c.fill();c.beginPath();c.moveTo(p.x+wind,top);c.lineTo(p.x-half,base);c.lineTo(p.x-s*.04,base);c.closePath();c.fillStyle='#bdd0ab22';c.fill();}
    }
    _windmill(x,y,time,pal) {
      const c=this.ctx,p=this._project(x,y,13),s=this.scale,hub={x:p.x,y:p.y-44*s};
      this._ellipse(x+7,y+5,17,7,'#31543825',13);c.fillStyle='#e5d4ab';c.beginPath();c.moveTo(p.x-12*s,p.y);c.lineTo(p.x-7*s,p.y-53*s);c.lineTo(p.x+7*s,p.y-53*s);c.lineTo(p.x+12*s,p.y);c.closePath();c.fill();
      c.fillStyle='#b88d64';c.beginPath();c.moveTo(p.x-10*s,p.y-52*s);c.lineTo(p.x,p.y-64*s);c.lineTo(p.x+10*s,p.y-52*s);c.closePath();c.fill();c.fillStyle='#947b58';c.fillRect(p.x-3*s,p.y-12*s,6*s,12*s);
      c.save();c.translate(hub.x,hub.y);c.rotate(time*.5);for(let i=0;i<4;i++){c.save();c.rotate(i*TAU/4);c.fillStyle='#a88961';c.fillRect(0,-1*s,34*s,2*s);c.strokeStyle='#f0e2bb';c.lineWidth=Math.max(.5,s);c.strokeRect(9*s,-5*s,22*s,9*s);for(let j=0;j<4;j++){c.beginPath();c.moveTo((10+j*6)*s,-5*s);c.lineTo((10+j*6)*s,4*s);c.stroke();}c.restore();}c.fillStyle='#f4e7bf';c.beginPath();c.arc(0,0,3*s,0,TAU);c.fill();c.restore();
    }
    _flag(course,pal,time) {
      const c=this.ctx,[x,y]=course.cup,p=this._project(x,y,13),tip=this._project(x,y,72),s=this.scale;
      c.save();c.shadowColor='#173f3430';c.shadowBlur=5*s;this._ellipse(x+3,y+4,20,14,'#234c3530',13);c.restore();
      // The opening is exactly the model's 17-unit sinking radius.
      const well=c.createRadialGradient(p.x-s,p.y-3*s,1*s,p.x,p.y,17*s);well.addColorStop(0,'#163b31');well.addColorStop(1,'#315746');this._ellipse(x,y,17,17,well,13,'#d5dfac');this._ellipse(x,y-1,13,12,'#173d32',13);
      this._ellipse(x+1,y+8,10,3,'#a5bc8938',13);
      c.strokeStyle='#e4dfbf';c.lineWidth=Math.max(1.3,3*s);c.beginPath();c.moveTo(p.x,p.y);c.lineTo(tip.x,tip.y);c.stroke();c.strokeStyle='#ffffffbd';c.lineWidth=Math.max(.7,s);c.beginPath();c.moveTo(p.x-s,p.y);c.lineTo(tip.x-s,tip.y);c.stroke();
      const wave=Math.sin(time*2.7)*s*3,ww=31*s,hh=20*s;c.beginPath();c.moveTo(tip.x,tip.y);c.bezierCurveTo(tip.x+ww*.4,tip.y+wave,tip.x+ww*.7,tip.y-wave,tip.x+ww,tip.y+hh*.24+wave);c.lineTo(tip.x+ww,tip.y+hh+wave);c.bezierCurveTo(tip.x+ww*.65,tip.y+hh-wave,tip.x+ww*.3,tip.y+hh+wave,tip.x,tip.y+hh);c.closePath();const cloth=c.createLinearGradient(tip.x,tip.y,tip.x+ww,tip.y+hh);cloth.addColorStop(0,withAlpha(pal.flag,1));cloth.addColorStop(1,withAlpha(pal.flag,223/255));c.fillStyle=cloth;c.fill();c.strokeStyle='#763b351e';c.lineWidth=Math.max(.6,s);c.stroke();
      c.fillStyle='#fff5d7';c.font=`800 ${Math.max(7,12*s)}px system-ui`;c.textAlign='center';c.textBaseline='middle';c.fillText(String((course.number||1)),tip.x+ww*.42,tip.y+hh*.52+wave*.1);
    }
    _ball(b,index,active,time,motion=true,number=false) {
      if(b.sunk)return;const c=this.ctx,s=this.scale,p=this._project(b.x,b.y,22),r=9*s;
      c.save();c.shadowColor='#163e3240';c.shadowBlur=4*s;this._ellipse(b.x+2,b.y+3,10,7,'#193d3038',13);c.restore();
      if(active){this._ellipse(b.x,b.y,15+(motion?Math.sin(time*2)*.8:0),15+(motion?Math.sin(time*2)*.8:0),'#fff8d900',13,withAlpha(PLAYER_COLORS[index%4],156/255,'#2579b6'));}
      const g=c.createRadialGradient(p.x-r*.4,p.y-r*.55,0,p.x,p.y,r);g.addColorStop(0,'#ffffff');g.addColorStop(.6,'#f0f4ed');g.addColorStop(1,'#c9d8ce');c.fillStyle=g;c.beginPath();c.arc(p.x,p.y,r,0,TAU);c.fill();c.strokeStyle='#3d63414a';c.lineWidth=Math.max(.6,.9*s);c.stroke();
      c.save();c.beginPath();c.arc(p.x,p.y,r-.5*s,0,TAU);c.clip();c.translate(p.x,p.y);c.rotate(motion?-.3+(b.x+b.y)*.04:-.3);c.fillStyle=PLAYER_COLORS[index%4];c.fillRect(-r,-1.3*s,r*2,2.6*s);c.restore();
      if(s>.45){for(let i=0;i<5;i++){const aa=i*2.7;c.fillStyle='#76987d30';c.beginPath();c.arc(p.x+Math.cos(aa)*r*.52,p.y+Math.sin(aa)*r*.54,.65*s,0,TAU);c.fill();}}
      c.fillStyle='#ffffffbd';c.beginPath();c.ellipse(p.x-r*.29,p.y-r*.38,r*.3,r*.16,-.55,0,TAU);c.fill();
      c.strokeStyle='#ffffff55';c.lineWidth=Math.max(.5,s*.7);c.beginPath();c.arc(p.x,p.y,r*.82,.35,1.75);c.stroke();
      if(active&&number){const badge=Math.max(5.5,6.5*s),by=p.y-r-badge*1.4;c.save();c.fillStyle=PLAYER_COLORS[index%4];c.beginPath();c.arc(p.x,by,badge,0,TAU);c.fill();c.fillStyle='#ffffff';c.font=`800 ${Math.max(8,9*s)}px system-ui`;c.textAlign='center';c.textBaseline='middle';c.fillText(String(index+1),p.x,by+.4);c.restore();}
    }
    _aim(model) {
      const b=model.ball||model.balls?.[model.player||0];if(!b||b.sunk||Math.hypot(b.vx||0,b.vy||0)>5||!model.aim)return;
      const c=this.ctx,aim=model.aim,power=clamp(model.power||0,0,1),length=32+power*100,start=this._project(b.x,b.y,13),end=this._project(b.x+aim[0]*length,b.y+aim[1]*length,13),dx=end.x-start.x,dy=end.y-start.y,angle=Math.atan2(dy,dx),s=this.scale;
      this._roundPath(36,36,828,528,5,13);c.save();c.clip();
      c.lineCap='round';c.lineJoin='round';c.setLineDash([Math.max(3,6*s),Math.max(3,6*s)]);c.beginPath();c.moveTo(start.x,start.y);c.lineTo(end.x,end.y);
      c.strokeStyle='#fff9e2e6';c.lineWidth=Math.max(2.8,4.4*s);c.stroke();c.strokeStyle='#355e49';c.lineWidth=Math.max(1.4,2.3*s);c.stroke();c.setLineDash([]);
      c.save();c.translate(end.x,end.y);c.rotate(angle);c.beginPath();c.moveTo(-4*s,-4*s);c.lineTo(3*s,0);c.lineTo(-4*s,4*s);c.strokeStyle='#fff9e2e6';c.lineWidth=Math.max(2.8,4.4*s);c.stroke();c.strokeStyle='#355e49';c.lineWidth=Math.max(1.4,2.3*s);c.stroke();c.restore();
      // The guide describes shot direction and strength, not a simulated bounce.
      const handle=this._project(b.x-aim[0]*(20+power*44),b.y-aim[1]*(20+power*44),13);c.strokeStyle='#886b3f';c.lineWidth=Math.max(1.7,3*s);c.beginPath();c.moveTo(handle.x,handle.y);c.lineTo(start.x-dx/(length||1)*14,start.y-dy/(length||1)*14);c.stroke();c.restore();
    }
    _decorate(pal,time,variant,style) {
      const objects=[{kind:'tree',x:4,y:18,size:48},{kind:'tree',x:889,y:42,size:43},{kind:'tree',x:909,y:545,size:45},{kind:'tree',x:-10,y:559,size:39},{kind:'planter',x:175,y:-4,w:42,h:14},{kind:'planter',x:640,y:582,w:47,h:14}];
      for(let i=0;i<3;i++){objects.push({kind:'shrub',x:7,y:125+i*133});objects.push({kind:'shrub',x:896,y:155+i*123});}
      if(variant===1){objects.push({kind:'lamp',x:12,y:58});objects.push({kind:'lamp',x:885,y:457});}
      objects.sort((a,b)=>this._project(a.x,a.y).y-this._project(b.x,b.y).y).forEach(o=>{if(o.kind==='tree'){if(style==='alpine')this._pine(o.x,o.y,o.size,pal,time);else this._tree(o.x,o.y,o.size,pal,time,variant);}else if(o.kind==='shrub')this._shrub(o.x,o.y,pal,time);else if(o.kind==='lamp')this._lamp(o.x,o.y);else this._planter(o.x,o.y,o.w,o.h,pal,time);});
      this._bench(465,4,this.rotation,pal);this._bench(460,597,this.rotation,pal);
      if(style==='meadow')this._windmill(915,320,time,pal);
    }
    _confetti(model,time,motion=true) {
      const hole=model.hole||0,flags=(model.balls||[]).map(b=>!!b.sunk),prior=this.previous;
      if(!motion){this.particles.length=0;this.previous={hole,flags};return;}
      if(prior&&prior.hole===hole)flags.forEach((sunk,i)=>{if(sunk&&!prior.flags[i])this._burst(model.course?.cup||NO_COURSE.cup,time);});
      if(prior&&hole>prior.hole)this._burst(model.course?.start||NO_COURSE.start,time);
      this.previous={hole,flags};const c=this.ctx;
      this.particles=this.particles.filter(p=>time-p.t<1.35&&time>=p.t);
      for(const p of this.particles){const age=time-p.t,k=age/1.35,pp=this._project(p.x+Math.cos(p.a)*p.v*age,p.y+Math.sin(p.a)*p.v*age,13+Math.max(0,60*age-48*age*age));c.save();c.globalAlpha=1-k;c.translate(pp.x,pp.y);c.rotate(age*5+p.a);c.fillStyle=p.color;c.fillRect(-2*this.scale,-2*this.scale,4*this.scale,3*this.scale);c.restore();}
    }
    _burst([x,y],time) {this.particles=this.particles.slice(-60);for(let i=0;i<20;i++)this.particles.push({x,y,t:time,a:i/20*TAU,v:20+noise(i)*32,color:['#edb955','#f5e8b4','#e87350','#6599a7'][i%4]});}
    resetFeedback(){this.particles.length=0;this.previous=null;}
    render(model,options={}) {
      if(this.disposed||!this.ctx)return;
      if(!this.width)this.resize(this.canvas.clientWidth||this.canvas.width||900,this.canvas.clientHeight||this.canvas.height||600,1);
      const course=model.course||NO_COURSE,baseVariant=((model.hole||0)%3+3)%3,style=course.style||['garden','stone','autumn'][baseVariant],variant=STYLE_VARIANTS[style]??baseVariant,pal=STYLE_PALS[style]||PALS[variant],elapsed=Number(options.time)||0,motion=options.motion!==false&&!this.motionQuery?.matches,time=motion?elapsed:0,physicsTime=Number.isFinite(Number(model.time))?Number(model.time):elapsed,c=this.ctx;
      c.setTransform(this.dpr,0,0,this.dpr,0,0);c.lineJoin='round';c.lineCap='round';
      // Only scenery contributes to this key. Bumper position and live state
      // must not invalidate a full-size canvas on every animation frame.
      const key=JSON.stringify([this.width,this.height,this.dpr,variant,style,course.start,course.cup,course.walls,course.water,course.sand,course.bridges,course.boosts,course.gates]);
      const solidKey=JSON.stringify([this.width,this.height,this.dpr,variant,style,(course.walls||[]).map(r=>[r[2],r[3]]),(course.bumpers||[]).map(r=>Math.max(3,Number(r.r)||18)),(course.bridges||[]).map(r=>[r.w,r.h])]);
      const courseChanged=course!==this.cacheCourse;this.cacheCourse=course;
      if(courseChanged||solidKey!==this.solidCacheKey){this.solidCacheKey='';this._cacheSolids(course,pal,variant);this.solidCacheKey=solidKey;}
      if(courseChanged||key!==this.cacheKey){
        this.cacheKey='';this.cache=null;
        const canvas=makeCanvas(this.canvas,this.canvas.width,this.canvas.height),cached=context2d(canvas);
        if(cached){
          const actual=this.ctx;
          try{this.ctx=cached;cached.setTransform(this.dpr,0,0,this.dpr,0,0);cached.lineJoin='round';cached.lineCap='round';this._static(course,pal);}
          finally{this.ctx=actual;}
          this.cache=canvas;
        }
        this.materials.clear();this.cacheKey=key;
      }
      if(this.cache)c.drawImage(this.cache,0,0,this.width,this.height);else this._static(course,pal);
      for(const r of course.water||[])this._water(r,time,pal);
      if(style==='lily')for(const r of course.water||[])this._lilies(r,course.bridges,time);
      for(const r of course.bridges||[])this._bridge(r,pal);
      for(const r of course.boosts||[])this._boost(r,motion?physicsTime:0);
      this._decorate(pal,time,variant,style);
      if(model.phase==='playing'&&!options.preview)this._aim(model);
      const objects=[];(course.walls||[]).forEach(r=>objects.push({kind:'wall',r,y:Math.max(...[[r[0],r[1]],[r[0]+r[2],r[1]],[r[0],r[1]+r[3]],[r[0]+r[2],r[1]+r[3]]].map(p=>this._project(...p).y))}));
      objects.push({kind:'flag',y:this._project(...course.cup).y});
      (course.bumpers||[]).forEach(r=>objects.push({kind:'bumper',r,y:this._project(r.x,r.y+(Number(r.r)||18)).y}));
      (course.gates||[]).forEach(g=>{const r=this._gateRect(g,physicsTime,model);objects.push({kind:'gate',g,y:Math.max(...[[r[0],r[1]],[r[0]+r[2],r[1]],[r[0],r[1]+r[3]],[r[0]+r[2],r[1]+r[3]]].map(p=>this._project(...p).y))});});
      (model.balls||[]).forEach((b,i)=>objects.push({kind:'ball',b,i,y:this._project(b.x,b.y).y}));
      objects.sort((a,b)=>a.y-b.y).forEach(o=>{if(o.kind==='wall')this._wall(o.r,pal,variant);else if(o.kind==='flag')this._flag({...course,number:(model.hole||0)+1},pal,time);else if(o.kind==='bumper')this._bumper(o.r,pal,time);else if(o.kind==='gate')this._gate(o.g,physicsTime,model,pal);else this._ball(o.b,o.i,o.i===(model.player||0)&&model.phase==='playing',time,motion,(model.players||model.balls?.length||1)>1);});
      if(!options.preview)this._confetti(model,time,motion);
    }
    dispose(){this.disposed=true;this.cache=null;this.cacheCourse=null;this.materials.clear();this.solidCache.clear();this.particles.length=0;this.previous=null;}
  }
  let previewRenderer=null;
  function drawPreview(ctx,width,height,time=0,course=NO_COURSE) {
    if(!previewRenderer||previewRenderer.disposed){const canvas=makeCanvas(ctx.canvas,Math.round(width),Math.round(height));if(!canvas||!context2d(canvas))return;previewRenderer=new Renderer(canvas);}
    const transform=ctx.getTransform?.(),ratio=transform?Math.max(Math.hypot(transform.a,transform.b),Math.hypot(transform.c,transform.d)):1;
    previewRenderer.resize(width,height,ratio);
    const start=course.start||NO_COURSE.start,model={phase:'menu',hole:0,course,player:0,balls:[{x:start[0],y:start[1],vx:0,vy:0,sunk:false}],aim:[1,-.2],power:.5};
    previewRenderer.render(model,{time,preview:true});ctx.drawImage(previewRenderer.canvas,0,0,width,height);
  }
  return {Renderer,drawPreview,PLAYER_COLORS};
});
