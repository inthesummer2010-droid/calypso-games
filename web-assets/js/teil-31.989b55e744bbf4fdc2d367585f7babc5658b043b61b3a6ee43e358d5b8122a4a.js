/* Arena artwork only: no changes to collisions, timing, damage or item effects. */
const ArenaArtwork=window.ArenaArtwork=(()=>{
  const query=window.matchMedia?.('(prefers-reduced-motion: reduce)'), floors=new Map();
  const motion=()=>!query?.matches&&window.HubFeedback?.getSettings?.()?.motion!==false&&!document.documentElement?.classList?.contains('hub-still');
  function floor(c,light=false){
    let sprite=floors.get(light);
    if(!sprite){
      sprite=document.createElement('canvas');sprite.width=WIDTH;sprite.height=HEIGHT;
      const p=sprite.getContext('2d'),g=p.createLinearGradient(0,0,WIDTH*.65,HEIGHT);
      g.addColorStop(0,light?'#edf5f9':'#142337');g.addColorStop(1,light?'#e1edf4':'#17293a');
      p.fillStyle=g;p.fillRect(0,0,WIDTH,HEIGHT);
      for(const [x,y,r,color]of [[260,160,900,light?'rgba(135,210,225,.18)':'rgba(62,144,175,.12)'],[1640,920,820,light?'rgba(170,161,222,.1)':'rgba(107,84,162,.1)']]){
        const wash=p.createRadialGradient(x,y,0,x,y,r);wash.addColorStop(0,color);wash.addColorStop(1,'rgba(0,0,0,0)');p.fillStyle=wash;p.fillRect(0,0,WIDTH,HEIGHT);
      }
      p.lineWidth=1;p.strokeStyle=light?'rgba(81,122,151,.075)':'rgba(150,189,219,.055)';p.beginPath();
      for(let x=0;x<WIDTH;x+=60){p.moveTo(x+.5,0);p.lineTo(x+.5,HEIGHT);}
      for(let y=0;y<HEIGHT;y+=60){p.moveTo(0,y+.5);p.lineTo(WIDTH,y+.5);}p.stroke();
      // Fixed stippling is baked once; it never consumes the game's RNG.
      p.fillStyle=light?'rgba(63,102,133,.08)':'rgba(193,219,238,.055)';
      for(let i=0;i<5200;i++){const x=(i*137.53)%WIDTH,y=(i*79.79)%HEIGHT;p.fillRect(x,y,1,i%5===0?2:1);}
      const v=p.createRadialGradient(WIDTH*.5,HEIGHT*.44,HEIGHT*.2,WIDTH*.5,HEIGHT*.5,WIDTH*.63);
      v.addColorStop(0,'rgba(3,9,19,0)');v.addColorStop(1,light?'rgba(45,79,110,.08)':'rgba(3,9,19,.12)');p.fillStyle=v;p.fillRect(0,0,WIDTH,HEIGHT);
      floors.set(light,sprite);
    }
    c.drawImage(sprite,0,0);
  }
  return {motion,floor};
})();
(()=>{
  // Install a drawing-only glow renderer; fixed-size sprites replace stepped rings.
  const glowSprites=new Map();
  blitGlow=function(c,x,y,r,color,maxAlpha=70){
    const key=`${color.slice(0,3).join(',')}:${maxAlpha}`;
    let sprite=glowSprites.get(key);
    if(!sprite){
      sprite=document.createElement('canvas');sprite.width=sprite.height=128;
      const p=sprite.getContext('2d'),g=p.createRadialGradient(64,64,0,64,64,64),a=Math.min(.8,maxAlpha/100);
      g.addColorStop(0,toRGB(color,a));g.addColorStop(.38,toRGB(color,a*.4));g.addColorStop(.72,toRGB(color,a*.11));g.addColorStop(1,toRGB(color,0));
      p.fillStyle=g;p.fillRect(0,0,128,128);
      if(glowSprites.size>=48)glowSprites.delete(glowSprites.keys().next().value);glowSprites.set(key,sprite);
    }
    c.drawImage(sprite,x-r,y-r,r*2,r*2);
  };
  const circle=(c,x,y,r,fill)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();};
  const path=(c,points,fill,stroke)=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.stroke();}};
  function symbol(c,type){
    c.lineWidth=2.6;c.lineCap='round';c.lineJoin='round';c.strokeStyle='#f5fbff';c.fillStyle='#f5fbff';
    if(type==='bomb'){
      c.strokeStyle='#ffbd74';c.beginPath();c.moveTo(3,-8);c.bezierCurveTo(1,-17,12,-10,10,-18);c.stroke();
      circle(c,10,-17,3,'#ffe884');c.fillStyle='#a4b5cf';c.fillRect(-4,-10,8,5);
      circle(c,0,3,11,'#50617c');circle(c,2,5,8,'#1b263b');circle(c,-4,-1,3,'#d8edff');
      c.strokeStyle='#ffe6a0';for(let a=0;a<Math.PI*2;a+=Math.PI/2){c.beginPath();c.moveTo(10+Math.cos(a)*5,-17+Math.sin(a)*5);c.lineTo(10+Math.cos(a)*7,-17+Math.sin(a)*7);c.stroke();}
    }else if(type==='sword'){
      c.rotate(.62);path(c,[[-4,6],[-4,-10],[0,-17],[4,-10],[4,6]],'#d9edff');path(c,[[0,-15],[4,-9],[4,5],[0,5]],'#87b0d6');
      c.fillStyle='#ffc777';roundRect(c,-10,3,20,5,2);c.fill();c.fillStyle='#a57266';roundRect(c,-3,8,6,9,2);c.fill();circle(c,0,18,3,'#ffc777');
    }else if(type==='ice'||type==='freeze'){
      c.strokeStyle='#b4f5ff';for(let i=0;i<6;i++){c.save();c.rotate(i*Math.PI/3);c.beginPath();c.moveTo(0,0);c.lineTo(0,-14);c.moveTo(0,-8);c.lineTo(-4,-11);c.moveTo(0,-8);c.lineTo(4,-11);c.stroke();c.restore();}circle(c,0,0,3,'#ffffff');
    }else if(type==='fire'){
      c.beginPath();c.moveTo(0,-17);c.bezierCurveTo(12,-8,4,-5,10,-8);c.bezierCurveTo(21,10,7,20,-4,14);c.bezierCurveTo(-17,9,-10,-3,-6,-8);c.bezierCurveTo(-7,0,1,-1,0,-17);c.fillStyle='#ff8c53';c.fill();
      c.beginPath();c.moveTo(2,-2);c.bezierCurveTo(12,12,3,16,-3,10);c.bezierCurveTo(-7,6,1,5,2,-2);c.fillStyle='#ffe49b';c.fill();
    }else if(type==='shock'){
      path(c,[[1,-16],[-10,2],[-2,2],[-5,17],[12,-5],[3,-5],[7,-16]],'#fff2a6');
    }else if(type==='shield'){
      c.beginPath();c.moveTo(0,-14);c.quadraticCurveTo(7,-9,12,-10);c.lineTo(11,1);c.quadraticCurveTo(8,10,0,15);c.quadraticCurveTo(-8,10,-11,1);c.lineTo(-12,-10);c.quadraticCurveTo(-7,-9,0,-14);c.fillStyle='#74e3ee';c.fill();c.strokeStyle='#d5ffff';c.stroke();
      c.strokeStyle='#164259';c.beginPath();c.moveTo(-5,0);c.lineTo(-1,4);c.lineTo(6,-4);c.stroke();
    }else if(type==='ghost'){
      c.beginPath();c.moveTo(-11,12);c.lineTo(-11,-2);c.bezierCurveTo(-11,-17,11,-17,11,-2);c.lineTo(11,12);c.lineTo(6,8);c.lineTo(0,13);c.lineTo(-6,8);c.closePath();c.fill();circle(c,-4,-2,2.2,'#17273e');circle(c,4,-2,2.2,'#17273e');
    }else if(type==='speed'){
      c.strokeStyle='#ffe283';c.lineWidth=4;for(const x of [-7,4]){c.beginPath();c.moveTo(x-4,-9);c.lineTo(x+4,0);c.lineTo(x-4,9);c.stroke();}
    }else if(type==='teleport'){
      c.strokeStyle='#efacff';c.beginPath();c.ellipse(-9,0,4,13,0,0,Math.PI*2);c.stroke();c.beginPath();c.ellipse(9,0,4,13,0,0,Math.PI*2);c.stroke();c.strokeStyle='#fff';c.beginPath();c.moveTo(-6,0);c.lineTo(6,0);c.moveTo(2,-4);c.lineTo(6,0);c.lineTo(2,4);c.stroke();
    }else if(type==='shrink'){
      c.strokeStyle='#ceff9d';for(let i=0;i<4;i++){c.save();c.rotate(i*Math.PI/2);c.beginPath();c.moveTo(0,-15);c.lineTo(0,-6);c.moveTo(-4,-10);c.lineTo(0,-6);c.lineTo(4,-10);c.stroke();c.restore();}circle(c,0,0,2,'#fff');
    }else if(type==='rampage'){
      c.strokeStyle='#ffbac1';c.lineWidth=3.5;for(let i=-1;i<=1;i++){c.beginPath();c.moveTo(i*7-3,-12);c.quadraticCurveTo(i*7+7,0,i*7-2,13);c.stroke();}
    }else{
      const points=[];for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2?6:14;points.push([Math.cos(a)*r,Math.sin(a)*r]);}path(c,points,'#ffe495');
    }
  }
  const badgeSprites=new Map();
  function badge(c,item,weapon=false){
    const r=item.radius,key=`${r}:${item.type}:${item.color.join(',')}:${weapon}`;
    let sprite=badgeSprites.get(key);
    if(!sprite){
      sprite=document.createElement('canvas');const pad=16; sprite.width=sprite.height=Math.ceil((r+pad)*2);
      const p=sprite.getContext('2d');p.translate(r+pad,r+pad);
      const aura=p.createRadialGradient(0,0,r*.6,0,0,r+pad);
      aura.addColorStop(0,toRGB(item.color,.24));aura.addColorStop(.6,toRGB(item.color,.1));aura.addColorStop(1,toRGB(item.color,0));circle(p,0,0,r+pad,aura);
      const body=p.createLinearGradient(-r,-r,r,r);
      body.addColorStop(0,'#3b526f');body.addColorStop(.45,'#1e334e');body.addColorStop(1,'#0c1a30');circle(p,0,0,r,body);
      p.strokeStyle=toRGB(item.color,.9);p.lineWidth=weapon?3:2;p.beginPath();p.arc(0,0,r-1,0,Math.PI*2);p.stroke();
      p.beginPath();p.arc(0,0,r-5,Math.PI*1.08,Math.PI*1.85);p.strokeStyle='rgba(234,251,255,.42)';p.lineWidth=1.5;p.stroke();
      p.save();p.scale(r/24,r/24);symbol(p,item.type);p.restore();
      if(badgeSprites.size>=48)badgeSprites.delete(badgeSprites.keys().next().value);badgeSprites.set(key,sprite);
    }
    drawSoftShadow(c,item.x,item.y,r);
    c.drawImage(sprite,item.x-sprite.width/2,item.y-sprite.height/2);
  }
  WeaponDrop.prototype.draw=function(c){badge(c,this,true);};
  PowerUp.prototype.draw=function(c){badge(c,this);};
  const oldAttack=PlayerAttack.prototype.draw;
  PlayerAttack.prototype.draw=function(c){if(!this.active)return;if(this.type!=='bomb'){oldAttack.call(this,c);return;}badge(c,{x:this.x,y:this.y,radius:24,type:'bomb',color:ORANGE},true);};
  Boss.prototype.draw=function(c){
    c.save();c.translate(this.x,this.y);c.scale(this.radius/70,this.radius/70);
    const aiming=this.state==='dash_aim',nova=this.state==='nova';
    drawSoftShadow(c,0,0,70);blitGlow(c,0,0,94,[157,98,213],52);
    const body=c.createRadialGradient(-23,-30,4,0,0,76);body.addColorStop(0,'#b46bdd');body.addColorStop(.6,'#723fac');body.addColorStop(1,'#38245f');
    circle(c,0,0,68,body);c.strokeStyle='#251837';c.lineWidth=5;c.stroke();
    for(const side of [-1,1]){c.save();c.scale(side,1);c.beginPath();c.moveTo(36,-46);c.quadraticCurveTo(53,-47,49,-72);c.quadraticCurveTo(70,-48,55,-29);c.closePath();c.fillStyle='#ffdcab';c.fill();c.strokeStyle='#6d3d62';c.lineWidth=3;c.stroke();c.restore();}
    // Eye sockets, pale irises and sloping eyebrows give the face expression.
    for(const side of [-1,1]){const x=side*23;c.fillStyle='#332149';c.beginPath();c.ellipse(x,-12,20,17,-side*.15,0,Math.PI*2);c.fill();c.fillStyle=aiming?'#ffc17c':'#c4fff2';c.beginPath();c.ellipse(x,-11,14,11,-side*.18,0,Math.PI*2);c.fill();circle(c,x-side*3,-9,5,'#202c43');circle(c,x-side*3-1,-12,1.8,'#fff');c.strokeStyle='#382044';c.lineWidth=7;c.beginPath();c.moveTo(x-side*16,-28);c.lineTo(x+side*12,-33);c.stroke();}
    c.fillStyle='#211b34';c.beginPath();c.moveTo(-30,15);c.quadraticCurveTo(0,23,30,15);c.quadraticCurveTo(25,43,0,42);c.quadraticCurveTo(-25,43,-30,15);c.fill();
    c.fillStyle='#fff0d7';roundRect(c,-20,20,9,10,3);c.fill();roundRect(c,11,20,9,10,3);c.fill();c.fillStyle='#dc7b9d';c.beginPath();c.ellipse(0,36,11,4,0,0,Math.PI*2);c.fill();
    c.strokeStyle='#bb7fd3';c.lineWidth=3;c.beginPath();c.arc(-35,6,9,.4,1.8);c.stroke();c.beginPath();c.arc(35,6,9,1.3,2.7);c.stroke();
    const status=this.stun_timer>0?'#d6a5ff':this.slow_timer>0?'#91e8ff':this.burn_timer>0?'#ffb06a':aiming?'#ff617d':nova?'#ffe29b':null;
    if(status){c.beginPath();c.arc(0,0,77,0,Math.PI*2);c.strokeStyle=status;c.lineWidth=4;c.setLineDash(this.stun_timer>0?[6,9]:[]);c.stroke();c.setLineDash([]);}
    c.restore();
  };
})();
