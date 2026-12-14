/* Neon Breaker: an original, offline arcade game for the shared hub. */
(function(root){
  'use strict';
  const W=1100,H=650,STEP=1/120,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const COPY=((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{
    de:{title:'NEON BREAKER',tag:'Fünf Level. Ein Ball. Dein Timing.',play:'SPIEL STARTEN',again:'NOCHMAL SPIELEN',hub:'ZUM HUB',back:'ZURÜCK',resume:'WEITERSPIELEN',pause:'PAUSE',over:'GAME OVER',won:'ALLE LEVEL GESCHAFFT!',level:'LEVEL',score:'PUNKTE',best:'REKORD',lives:'LEBEN',launch:'Klicken oder Leertaste: Ball starten',control:'Maus / Touch ziehen · A D / ← → · Esc: Pause',demo:'Automatische Vorschau',wide:'BREITER SCHLÄGER',slow:'ZEITLUPE',life:'EXTRA-LEBEN',next:'LEVEL GESCHAFFT',exit:'Runde verlassen?',exitNote:'Deine aktuelle Runde wird beendet.',on:'Ton: an',off:'Ton: aus',ready:'BEREIT?',legend:'Breiter Schläger · Zeitlupe · Extra-Leben'},
    en:{title:'NEON BREAKER',tag:'Five levels. One ball. Your timing.',play:'START GAME',again:'PLAY AGAIN',hub:'BACK TO HUB',back:'BACK',resume:'CONTINUE',pause:'PAUSE',over:'GAME OVER',won:'ALL LEVELS CLEARED!',level:'LEVEL',score:'SCORE',best:'BEST',lives:'LIVES',launch:'Click or Space to launch the ball',control:'Mouse / drag touch · A D / ← → · Esc: Pause',demo:'Automatic preview',wide:'WIDE PADDLE',slow:'SLOW MOTION',life:'EXTRA LIFE',next:'LEVEL CLEARED',exit:'Leave this round?',exitNote:'Your current round will end.',on:'Sound: on',off:'Sound: off',ready:'READY?',legend:'Wide paddle · Slow motion · Extra life'},
    fr:{title:'NEON BREAKER',tag:'Cinq niveaux. Une balle. Votre rythme.',play:'JOUER',again:'REJOUER',hub:'RETOUR AU HUB',back:'RETOUR',resume:'CONTINUER',pause:'PAUSE',over:'PARTIE TERMINÉE',won:'TOUS LES NIVEAUX RÉUSSIS !',level:'NIVEAU',score:'POINTS',best:'RECORD',lives:'VIES',launch:'Clic ou Espace : lancer la balle',control:'Souris / glisser · A D / ← → · Échap : pause',demo:'Démonstration automatique',wide:'RAQUETTE LARGE',slow:'RALENTI',life:'VIE SUPPLÉMENTAIRE',next:'NIVEAU RÉUSSI',exit:'Quitter cette partie ?',exitNote:'La partie en cours sera terminée.',on:'Son : activé',off:'Son : coupé',ready:'PRÊT ?',legend:'Raquette large · Ralenti · Vie'},
    es:{title:'NEON BREAKER',tag:'Cinco niveles. Una pelota. Tu ritmo.',play:'JUGAR',again:'JUGAR DE NUEVO',hub:'VOLVER AL HUB',back:'VOLVER',resume:'CONTINUAR',pause:'PAUSA',over:'FIN DEL JUEGO',won:'¡TODOS LOS NIVELES SUPERADOS!',level:'NIVEL',score:'PUNTOS',best:'RÉCORD',lives:'VIDAS',launch:'Clic o Espacio: lanzar la pelota',control:'Ratón / arrastrar · A D / ← → · Esc: pausa',demo:'Demostración automática',wide:'PALA ANCHA',slow:'CÁMARA LENTA',life:'VIDA EXTRA',next:'NIVEL SUPERADO',exit:'¿Salir de la partida?',exitNote:'La partida actual terminará.',on:'Sonido: sí',off:'Sonido: no',ready:'¿LISTO?',legend:'Pala ancha · Cámara lenta · Vida'}
  });
  const PALETTE=['#41e3da','#56a4ff','#a28aff','#fc8cc9','#ffd16d'];
  const LAYOUTS=[
    ['1111111111','1111111111','1111111111','1111111111'],
    ['0022222200','0221111220','2211111122','0111111110','0011111100'],
    ['2111221112','1212112121','1121221211','0112112110','0021221200'],
    ['2222222222','1100000011','1122222211','1111111111','0222222220','0011111100'],
    ['0033333300','0322222230','3221111223','3212222123','0221111220','0012222100']
  ];
  function levelBricks(level){const rows=LAYOUTS[level-1];return rows.flatMap((row,y)=>[...row].flatMap((hp,x)=>hp==='0'?[]:[{x:60+x*99,y:128+y*36,w:89,h:26,hp:+hp,max:+hp,color:PALETTE[(y+level-1)%5]}]));}
  class Model{
    constructor(options={}){this.options=options;this.random=options.random||Math.random;this.phase='menu';this.level=1;this.score=0;this.lives=3;this.destroyed=0;this.collected=0;this.combo=0;this.acc=0;this.fx=[];this.drops=[];this.trail=[];this.wide=0;this.slow=0;this.best=Number(options.best)||0;this.paddle={x:550,y:587,w:144,h:16};this.ball={x:550,y:570,vx:0,vy:0,r:9};this.target=null;this.axis=0;this.bricks=levelBricks(1);this.reported=false;this.flash=0;}
    sound(name){try{this.options.onSound?.(name);}catch{}}
    start(){this.elapsed=0;this.level=1;this.score=0;this.lives=3;this.destroyed=0;this.collected=0;this.reported=false;this.setup();this.sound('start');}
    setup(){this.bricks=levelBricks(this.level);this.phase='ready';this.acc=0;this.wide=0;this.slow=0;this.combo=0;this.drops=[];this.fx=[];this.trail=[];this.paddle.x=550;this.paddle.w=144;this.target=null;this.axis=0;this.attach();}
    attach(){this.ball.x=this.paddle.x;this.ball.y=this.paddle.y-this.ball.r;this.ball.vx=0;this.ball.vy=0;}
    speed(){return Math.min(650,360+(this.level-1)*42+this.destroyed*.7)*(this.slow>0?.72:1);}
    launch(){if(this.phase!=='ready')return;const speed=this.speed();this.ball.vx=speed*.32;this.ball.vy=-Math.sqrt(speed*speed-this.ball.vx*this.ball.vx);this.phase='playing';this.acc=0;this.sound('resume');}
    pause(){if(!['ready','playing','between'].includes(this.phase))return;this.beforePause=this.phase;this.phase='paused';this.acc=0;this.sound('pause');}
    resume(){if(this.phase!=='paused')return;this.phase=this.beforePause||'ready';this.acc=0;this.sound('resume');}
    burst(x,y,color,count=12){for(let i=0;i<count;i++){const angle=this.random()*Math.PI*2,speed=60+this.random()*140;this.fx.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:.35+this.random()*.35,max:.7,color});}if(this.fx.length>240)this.fx.splice(0,this.fx.length-240);}
    hit(brick){brick.hp--;this.burst(this.ball.x,this.ball.y,brick.color,brick.hp?5:14);this.sound('brick');this.score+=10*this.level;
      if(brick.hp===0){this.destroyed++;this.combo++;this.score+=20+Math.min(this.combo,10)*5;if(this.destroyed%7===0){const type=['wide','slow','life'][Math.floor(this.random()*3)];this.drops.push({x:brick.x+brick.w/2,y:brick.y,type});}}
      if(!this.bricks.some(b=>b.hp>0)){this.drops=[];this.score+=250*this.level;this.sound('win');if(this.level===LAYOUTS.length){this.phase='won';this.finish();}else{this.phase='between';this.countdown=1.8;this.lives=Math.min(5,this.lives+1);}}
    }
    finish(){if(this.reported)return;this.reported=true;this.best=Math.max(this.best,this.score);try{this.options.onRoundEnd?.({elapsed:this.elapsed||0,score:this.score,level:this.level,bricks:this.destroyed,collected:this.collected,won:this.phase==='won'});}catch{}}
    lose(){this.lives--;this.combo=0;this.trail=[];this.flash=.25;this.sound('damage');if(this.lives<=0){this.phase='over';this.sound('gameover');this.finish();}else{this.phase='ready';this.wide=0;this.slow=0;this.drops=[];this.paddle.w=144;this.attach();}}
    collect(type){this.collected++;if(type==='wide')this.wide=12;else if(type==='slow')this.slow=10;else this.lives=Math.min(5,this.lives+1);this.sound('bonus_'+type);this.burst(this.paddle.x,this.paddle.y,'#ffd16d',20);}
    frame(dt){if(!['ready','playing','between'].includes(this.phase))return;this.acc+=clamp(Number(dt)||0,0,.1);while(this.acc>=STEP){this.acc-=STEP;this.step(STEP);if(!['ready','playing','between'].includes(this.phase)){this.acc=0;break;}}}
    step(dt){this.elapsed=(this.elapsed||0)+dt;
      this.flash=Math.max(0,this.flash-dt);this.fx=this.fx.filter(p=>{p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=110*dt;return p.life>0;});
      if(this.phase==='between'){this.countdown-=dt;if(this.countdown<=0){this.level++;this.setup();}return;}
      this.wide=Math.max(0,this.wide-dt);this.slow=Math.max(0,this.slow-dt);this.paddle.w=this.wide>0?216:144;
      const movement=this.target===null?this.axis*760*dt:clamp(this.target-this.paddle.x,-1400*dt,1400*dt);this.paddle.x=clamp(this.paddle.x+movement,20+this.paddle.w/2,W-20-this.paddle.w/2);
      if(this.phase==='ready'){this.attach();return;}
      for(let i=this.drops.length-1;i>=0;i--){const d=this.drops[i];d.y+=145*dt;if(d.y>=this.paddle.y-12&&d.y<=this.paddle.y+22&&Math.abs(d.x-this.paddle.x)<this.paddle.w/2+13){this.collect(d.type);this.drops.splice(i,1);}else if(d.y>H+25)this.drops.splice(i,1);}
      const ball=this.ball,len=Math.hypot(ball.vx,ball.vy)||1,speed=this.speed();ball.vx=ball.vx/len*speed;ball.vy=ball.vy/len*speed;
      const substeps=Math.max(1,Math.ceil(speed*dt/4)),part=dt/substeps;
      for(let i=0;i<substeps;i++){
        const oldX=ball.x,oldY=ball.y;ball.x+=ball.vx*part;ball.y+=ball.vy*part;
        if(ball.x<20+ball.r&&ball.vx<0){ball.x=20+ball.r;ball.vx*=-1;this.sound('bounce');}
        if(ball.x>W-20-ball.r&&ball.vx>0){ball.x=W-20-ball.r;ball.vx*=-1;this.sound('bounce');}
        if(ball.y<92+ball.r&&ball.vy<0){ball.y=92+ball.r;ball.vy*=-1;this.sound('bounce');}
        if(ball.vy>0&&oldY+ball.r<=this.paddle.y&&ball.y+ball.r>=this.paddle.y&&Math.abs(ball.x-this.paddle.x)<=this.paddle.w/2+ball.r){
          const offset=clamp((ball.x-this.paddle.x)/(this.paddle.w/2),-.95,.95),angle=offset*1.04;ball.vx=Math.sin(angle)*speed;ball.vy=-Math.cos(angle)*speed;ball.y=this.paddle.y-ball.r-.1;this.combo=0;this.sound('paddle');this.burst(ball.x,ball.y,'#41e3da',5);
        }
        for(const brick of this.bricks){
          if(!brick.hp)continue;const nearX=clamp(ball.x,brick.x,brick.x+brick.w),nearY=clamp(ball.y,brick.y,brick.y+brick.h),dx=ball.x-nearX,dy=ball.y-nearY;
          if(dx*dx+dy*dy>ball.r*ball.r)continue;
          if(oldY<=brick.y-ball.r){ball.y=brick.y-ball.r-.1;ball.vy=-Math.abs(ball.vy);}else if(oldY>=brick.y+brick.h+ball.r){ball.y=brick.y+brick.h+ball.r+.1;ball.vy=Math.abs(ball.vy);}
          else if(oldX<brick.x){ball.x=brick.x-ball.r-.1;ball.vx=-Math.abs(ball.vx);}else if(oldX>brick.x+brick.w){ball.x=brick.x+brick.w+ball.r+.1;ball.vx=Math.abs(ball.vx);}else{ball.y=ball.vy>0?brick.y-ball.r-.1:brick.y+brick.h+ball.r+.1;ball.vy*=-1;}
          this.hit(brick);break;
        }
        if(this.phase!=='playing')break;if(ball.y>H+ball.r){this.lose();break;}
      }
      this.trail.push({x:ball.x,y:ball.y});if(this.trail.length>14)this.trail.shift();
    }
  }
  function box(c,x,y,w,h,r,fill,stroke){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=1.5;c.stroke();}}
  function txt(c,value,x,y,size=24,color='#edf6ff',max=1000,bold=false){c.save();c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.font=`${bold?'700':'400'} ${size}px Arial`;const ratio=Math.min(1,max/Math.max(1,c.measureText(String(value)).width));c.font=`${bold?'700':'400'} ${size*ratio}px Arial`;c.fillText(String(value),x,y,max);c.restore();}
  // Normalize only drawing inputs; keep the original theme and skin data intact.
  const artColors=new Map();
  function artParse(input){
    if(typeof input!=='string')return null;
    if(artColors.has(input))return artColors.get(input);
    const text=input.trim();let result=null;
    if(/^#(?:[\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/i.test(text)){
      let hex=text.slice(1).toLowerCase();
      if(hex.length<5)hex=[...hex].map(ch=>ch+ch).join('');
      result='#'+hex+(hex.length===6?'ff':'');
    }else{
      const match=/^rgba?\(([^()]*)\)$/i.exec(text);
      if(match){
        const parts=match[1].trim().split(/\s*[,/]\s*|\s+/),values=[];
        if(parts.length===3||parts.length===4){
          for(let i=0;i<parts.length;i++){
            const part=parts[i];
            if(!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?%?$/i.test(part)){values.length=0;break;}
            const n=parseFloat(part),limit=i===3?1:255,v=part.endsWith('%')?n*limit/100:n;
            if(!Number.isFinite(v)){values.length=0;break;}
            values.push(Math.round(clamp(v,0,limit)*(i===3?255:1)));
          }
          if(values.length===parts.length){if(values.length===3)values.push(255);result='#'+values.map(n=>n.toString(16).padStart(2,'0')).join('');}
        }
      }
    }
    if(artColors.size>=256)artColors.clear();artColors.set(input,result);return result;
  }
  function artColor(value,fallback='#41e3da'){return artParse(value)||artParse(fallback)||'#41e3daff';}
  // Match an already scaled destination context, including DPR transforms.
  function artScale(c){const t=c.getTransform?.(),scale=t?Math.max(1,Math.hypot(t.a,t.b),Math.hypot(t.c,t.d)):1;return Number.isFinite(scale)?scale:1;}
  function artAlpha(color,alpha){const hex=artColor(color),a=Number.isFinite(alpha)?clamp(alpha,0,1):0;return hex.slice(0,7)+Math.round(parseInt(hex.slice(7),16)*a).toString(16).padStart(2,'0');}
  // Transparent padding keeps the radial falloff clear of the sprite edges.
  const glowSprites=new Map();
  let glowScale=1;
  function drawingCanvas(w,h,ratio=1){
    if(typeof document==='undefined'||!document.createElement)return null;
    try{const canvas=document.createElement('canvas');canvas.width=Math.ceil(w*ratio);canvas.height=Math.ceil(h*ratio);const c=canvas.getContext?.('2d');if(!c||typeof c.createRadialGradient!=='function')return null;if(ratio!==1)c.scale(ratio,ratio);return {canvas,c};}catch{return null;}
  }
  function glowPaint(c,color){const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,artAlpha(color,128/255));g.addColorStop(.45,artAlpha(color,38/255));g.addColorStop(1,artAlpha(color,0));return g;}
  function paddedGlow(c,color,x,y,w,h,alpha=1,ratio=1){
    if(w<=0||h<=0)return;
    color=artColor(color);
    if(glowScale!==ratio){for(const canvas of glowSprites.values())if(canvas){canvas.width=0;canvas.height=0;}glowSprites.clear();glowScale=ratio;}
    if(!glowSprites.has(color)){
      const art=drawingCanvas(128,128,ratio);
      if(art){art.c.translate(64,64);art.c.scale(56,56);art.c.fillStyle=glowPaint(art.c,color);art.c.fillRect(-1,-1,2,2);}
      glowSprites.set(color,art?.canvas||null);
    }
    const sprite=glowSprites.get(color);c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=alpha;
    if(sprite&&typeof c.drawImage==='function')c.drawImage(sprite,x-w/2,y-h/2,w,h);
    else{c.translate(x,y);c.scale(w*56/128,h*56/128);c.fillStyle=glowPaint(c,color);c.fillRect(-1,-1,2,2);}c.restore();
  }
  // ---- Render-only helpers (no game state is read for logic or written here) ----
  const reducedMotion=(()=>{let q=null;try{q=root.matchMedia?.('(prefers-reduced-motion: reduce)')||null;}catch{}return ()=>!!(q&&q.matches)||root.HubFeedback?.getSettings?.()?.motion===false;})();
  const clock=()=>(typeof performance==='object'&&performance.now?performance.now():Date.now())/1000;
  function rgb(hex){const n=parseInt(String(hex).slice(1,7),16)||0;return [n>>16&255,n>>8&255,n&255];}
  function mix(hex,to,t){const a=rgb(hex),b=rgb(to);return `rgb(${a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(',')})`;}
  function rgba(hex,a){const [r,g,b]=rgb(hex);return `rgba(${r},${g},${b},${a})`;}
  function makeCanvas(w,h){try{if(typeof document!=='object'||!document.createElement)return null;const cv=document.createElement('canvas');cv.width=Math.ceil(w);cv.height=Math.ceil(h);return cv.getContext&&cv.getContext('2d')?cv:null;}catch{return null;}}
  function capsule(c,x,y,w,h){const r=h/2;c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.arc(x+w-r,y+r,r,-Math.PI/2,Math.PI/2);c.lineTo(x+r,y+h);c.arc(x+r,y+r,r,Math.PI/2,Math.PI*1.5);c.closePath();}
  const SPRITES=new Map();
  function sprite(key,w,h,paint){if(SPRITES.has(key))return SPRITES.get(key);const cv=makeCanvas(w,h);if(cv)paint(cv.getContext('2d'));if(SPRITES.size>80){for(const k of SPRITES.keys()){if(k!=='bg'){SPRITES.delete(k);break;}}}SPRITES.set(key,cv);return cv;}
  function paintBackground(c){
    const bg=c.createLinearGradient(0,0,W*.4,H);bg.addColorStop(0,'#071321');bg.addColorStop(.55,'#0d1428');bg.addColorStop(1,'#1a1231');c.fillStyle=bg;c.fillRect(0,0,W,H);
    for(const [x,y,r,col] of [[230,170,420,'rgba(65,227,218,.10)'],[880,230,460,'rgba(162,138,255,.11)'],[550,640,520,'rgba(252,140,201,.07)']]){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,W,H);}
    c.fillStyle='rgba(120,170,230,.14)';for(let x=38;x<W-20;x+=36)for(let y=110;y<H;y+=36){c.beginPath();c.arc(x,y,1.1,0,Math.PI*2);c.fill();}
    const floor=c.createLinearGradient(0,H-90,0,H);floor.addColorStop(0,'rgba(65,227,218,0)');floor.addColorStop(1,'rgba(65,227,218,.07)');c.fillStyle=floor;c.fillRect(20,H-90,W-40,90);
    // Neon walls exactly where the ball rebounds (x=20, x=W-20, y=92).
    c.save();c.lineCap='round';for(const [w,a] of [[7,.10],[3,.28],[1.4,.85]]){c.strokeStyle=`rgba(86,200,255,${a})`;c.lineWidth=w;c.beginPath();c.moveTo(20,H);c.lineTo(20,104);c.arcTo(20,92,32,92,12);c.lineTo(W-32,92);c.arcTo(W-20,92,W-20,104,12);c.lineTo(W-20,H);c.stroke();}c.restore();
    const vig=c.createRadialGradient(W/2,H/2,H*.35,W/2,H/2,H*.95);vig.addColorStop(0,'rgba(0,0,0,0)');vig.addColorStop(1,'rgba(0,0,0,.08)');c.fillStyle=vig;c.fillRect(0,0,W,H);
  }
  function paintBrick(c,x,y,w,h,color,hp,max){
    const r=8;
    const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,mix(color,'#ffffff',.20));g.addColorStop(.48,color);g.addColorStop(1,mix(color,'#0a1022',.24));box(c,x,y,w,h,r,g);
    if(max>1){const core=c.createLinearGradient(x,0,x+w,0);core.addColorStop(0,'rgba(10,16,34,0)');core.addColorStop(.5,`rgba(10,16,34,${.08*max})`);core.addColorStop(1,'rgba(10,16,34,0)');box(c,x+4,y+4,w-8,h-8,r-3,core);}
    c.save();box(c,x,y,w,h,r);c.clip();
    const gloss=c.createLinearGradient(0,y,0,y+h*.55);gloss.addColorStop(0,'rgba(255,255,255,.62)');gloss.addColorStop(1,'rgba(255,255,255,0)');box(c,x+2.5,y+1.5,w-5,h*.48,r-2.5,gloss);
    c.fillStyle='rgba(255,255,255,.13)';c.beginPath();c.moveTo(x+w*.1,y);c.lineTo(x+w*.3,y);c.lineTo(x+w*.2,y+h);c.lineTo(x,y+h);c.closePath();c.fill();
    if(hp<max){c.strokeStyle='rgba(6,14,28,.55)';c.lineWidth=1.3;c.lineJoin='round';c.beginPath();const s=max-hp;c.moveTo(x+w*.62,y);c.lineTo(x+w*.58,y+h*.35);c.lineTo(x+w*.68,y+h*.55);c.lineTo(x+w*.64,y+h);if(s>1){c.moveTo(x+w*.58,y+h*.35);c.lineTo(x+w*.44,y+h*.42);c.lineTo(x+w*.38,y+h*.7);}c.stroke();c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=.8;c.beginPath();c.moveTo(x+w*.62+1,y);c.lineTo(x+w*.58+1,y+h*.35);c.lineTo(x+w*.68+1,y+h*.55);c.stroke();}
    c.restore();
    c.strokeStyle='rgba(255,255,255,.6)';c.lineWidth=1.2;box(c,x+.6,y+.6,w-1.2,h-1.2,r-.6);c.stroke();
    c.strokeStyle='rgba(4,10,22,.4)';c.lineWidth=1.6;c.beginPath();c.moveTo(x+r,y+h-.8);c.lineTo(x+w-r,y+h-.8);c.stroke();
    for(let i=0;i<hp;i++){const px=x+w/2+(i-(hp-1)/2)*12,py=y+h*.6;c.fillStyle='rgba(8,18,34,.6)';c.beginPath();c.arc(px,py,3.6,0,Math.PI*2);c.fill();const dot=c.createRadialGradient(px-.6,py-.9,.2,px,py,2.4);dot.addColorStop(0,'#ffffff');dot.addColorStop(1,mix(color,'#ffffff',.5));c.fillStyle=dot;c.beginPath();c.arc(px,py,2.2,0,Math.PI*2);c.fill();}
  }
  const BRICK_PAD=28;
  function brickSprite(color,hp,max,w,h){return sprite(`b|${color}|${hp}|${max}|${w}|${h}`,w+BRICK_PAD*2,h+BRICK_PAD*2,c=>{c.save();c.shadowColor=rgba(color,.85);c.shadowBlur=11;box(c,BRICK_PAD+1,BRICK_PAD+2,w-2,h-2,8,rgba(color,.7));c.restore();paintBrick(c,BRICK_PAD,BRICK_PAD,w,h,color,hp,max);});}
  function glow(c,color,x,y,r,alpha=1){paddedGlow(c,color,x,y,r*2,r*2,alpha,artScale(c));}
  // Cosmetic per-model memory: hit flashes and brick shards. Purely visual, deterministic, never read by the Model.
  const DECO=new WeakMap();
  function decoFor(m){let d=DECO.get(m);if(!d){d={bricks:new WeakMap(),shards:[],pops:[],t:clock(),seed:1};DECO.set(m,d);}return d;}
  function hash(d){d.seed=(d.seed*1103515245+12345)&0x7fffffff;return d.seed/0x7fffffff;}
  function spawnShards(d,brick,reduced){
    d.pops.push({x:brick.x,y:brick.y,w:brick.w,h:brick.h,color:brick.color,life:.32});if(d.pops.length>12)d.pops.shift();
    if(reduced)return;
    for(let i=0;i<10;i++){const a=hash(d)*Math.PI*2,s=50+hash(d)*170;d.shards.push({x:brick.x+brick.w*(.15+hash(d)*.7),y:brick.y+brick.h*(.2+hash(d)*.6),vx:Math.cos(a)*s,vy:Math.sin(a)*s-60,rot:hash(d)*6,vr:(hash(d)-.5)*14,size:3+hash(d)*5,life:.55+hash(d)*.35,max:.9,color:brick.color});}
    if(d.shards.length>140)d.shards.splice(0,d.shards.length-140);
  }
  function drawGameHUD(c,m,tr,light=false){
    const x=34,width=W-68,quarter=width/4,inside=quarter-28;
    box(c,x,24,width,56,12,light?'#f7fafc':'#151f31',light?'#7796aa':'#35455e');
    txt(c,`${tr('score')}  ${m.score}`,x+quarter*.5,52,24,light?'#183043':'#eff8ff',inside,true);txt(c,`${tr('level')}  ${m.level} / 5`,x+quarter*1.5,52,24,light?'#006a71':'#41e3da',inside,true);txt(c,`${tr('lives')}  ${m.lives}`,x+quarter*2.5,52,24,light?'#ad285c':'#fc8cc9',inside,true);txt(c,`${tr('best')}  ${Math.max(m.best,m.score)}`,x+quarter*3.5,52,24,light?'#825000':'#ffd16d',inside,true);
  }
  function drawGame(c,m,tr){
    const reduced=reducedMotion(),t=reduced?0:clock(),d=decoFor(m),nowT=clock(),live=['ready','playing','between','won'].includes(m.phase)||d.shards.length>0||d.pops.length>0,dt=live?Math.min(.05,Math.max(0,nowT-d.t)):0;d.t=nowT;
    c.clearRect(0,0,W,H);const bgs=sprite('bg',W,H,paintBackground);if(bgs)c.drawImage(bgs,0,0);else paintBackground(c);
    if(!reduced){c.save();c.globalCompositeOperation='lighter';glow(c,'#41e3da',550+Math.sin(t*.21)*330,300+Math.cos(t*.17)*90,240,.10);glow(c,'#a28aff',550+Math.cos(t*.15)*360,340+Math.sin(t*.19)*110,260,.10);c.restore();}
    drawGameHUD(c,m,tr);
    // Bricks: cached sprites drawn inside the unchanged collision rectangles.
    for(const brick of m.bricks){
      let info=d.bricks.get(brick);if(!info){info={hp:brick.hp,f:0};d.bricks.set(brick,info);}
      else if(brick.hp<info.hp){info.f=reduced?0:1;if(brick.hp===0)spawnShards(d,brick,reduced);info.hp=brick.hp;}else if(brick.hp>info.hp)info.hp=brick.hp;
      info.f=Math.max(0,info.f-dt*6);
      if(!brick.hp)continue;const {x,y,w,h}=brick;
      const s=brickSprite(brick.color,brick.hp,brick.max,w,h);if(s)c.drawImage(s,x-BRICK_PAD,y-BRICK_PAD);else paintBrick(c,x,y,w,h,brick.color,brick.hp,brick.max);
      if(info.f>0){box(c,x,y,w,h,8,`rgba(255,255,255,${info.f*.65})`);}
    }
    for(let i=d.pops.length-1;i>=0;i--){const p=d.pops[i];p.life-=dt;if(p.life<=0){d.pops.splice(i,1);continue;}const k=1-p.life/.32,e=reduced?0:k*7;c.save();c.globalAlpha=(1-k)*.9;box(c,p.x-e,p.y-e,p.w+e*2,p.h+e*2,8+e,reduced?rgba(p.color,.35):null,null);if(!reduced){c.strokeStyle=p.color;c.lineWidth=2.4*(1-k)+.6;c.stroke();}c.restore();}
    // Ball trail: tapered additive ribbon from the existing trail positions.
    const tr2=m.trail;if(tr2.length>1&&!reduced){c.save();c.globalCompositeOperation='lighter';c.lineCap='round';c.lineJoin='round';const n=tr2.length;for(let i=1;i<n;i++){const k=i/n;c.strokeStyle=`rgba(117,211,255,${k*.55})`;c.lineWidth=Math.max(1,m.ball.r*2*k*.95);c.beginPath();c.moveTo(tr2[i-1].x,tr2[i-1].y);c.lineTo(tr2[i].x,tr2[i].y);c.stroke();}c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=2;c.beginPath();c.moveTo(tr2[Math.max(0,n-6)].x,tr2[Math.max(0,n-6)].y);for(let i=Math.max(0,n-5);i<n;i++)c.lineTo(tr2[i].x,tr2[i].y);c.stroke();c.restore();}
    else if(tr2.length>1){for(const [i,p] of tr2.entries()){c.beginPath();c.arc(p.x,p.y,Math.max(1,m.ball.r*i/14),0,Math.PI*2);c.fillStyle=`rgba(117,211,255,${i/42})`;c.fill();}}
    // Paddle: capsule with glow, same logical rectangle.
    c.save();const pw=m.paddle.w,ph=m.paddle.h,px=m.paddle.x-pw/2,py=m.paddle.y;
    const look=root.HubUnlocks?.skin('breaker',m.cosmetic||root.HubCollection?.selected('breaker'));const edge=look?.edge||'#c6ffff',body=look?.color||'#41e3da';
    const aura=m.wide>0?'#ffd16d':m.slow>0?'#a28aff':(look?.color&&/^#[0-9a-f]{6}/i.test(look.color)?look.color:'#41e3da');const pulse=reduced?1:.85+.15*Math.sin(t*4);
    // The whole halo, including its transparent border, fits beside both walls.
    paddedGlow(c,aura,m.paddle.x,py+ph/2,pw+36,ph+80,.55*pulse,artScale(c));
    const metal=c.createLinearGradient(0,py,0,py+ph);metal.addColorStop(0,edge);metal.addColorStop(.38,body);metal.addColorStop(1,look?.color?mix(/^#[0-9a-f]{6}/i.test(look.color)?look.color:'#21657a','#06101c',.45):'#1d5a6e');capsule(c,px,py,pw,ph);c.fillStyle=metal;c.fill();c.shadowBlur=0;
    c.strokeStyle='rgba(225,255,255,.85)';c.lineWidth=1.2;c.stroke();
    const gl=c.createLinearGradient(0,py+1,0,py+ph*.55);gl.addColorStop(0,'rgba(255,255,255,.75)');gl.addColorStop(1,'rgba(255,255,255,0)');capsule(c,px+5,py+1.5,pw-10,ph*.45);c.fillStyle=gl;c.fill();
    capsule(c,px+18,py+ph*.55,pw-36,4);c.fillStyle='rgba(6,22,36,.55)';c.fill();capsule(c,m.paddle.x-pw*.18,py+ph*.55+1,pw*.36,2);c.fillStyle=`rgba(180,255,246,${.6+.4*pulse-.4})`;c.fill();
    for(const ex of [px+ph/2,px+pw-ph/2]){const cg=c.createRadialGradient(ex,py+ph/2,0,ex,py+ph/2,ph/2);cg.addColorStop(0,'rgba(255,255,255,.9)');cg.addColorStop(.5,rgba(aura,.5));cg.addColorStop(1,rgba(aura,0));c.fillStyle=cg;c.beginPath();c.arc(ex,py+ph/2,ph/2,0,Math.PI*2);c.fill();}
    c.restore();
    // Ball: halo, glassy orb and specular highlight.
    const bx=m.ball.x,by=m.ball.y,br=m.ball.r;c.save();c.globalCompositeOperation='lighter';glow(c,'#7cc8ff',bx,by,br*(reduced?3:3.2+.3*Math.sin(t*6)),.55);c.restore();
    const orb=c.createRadialGradient(bx-3,by-3,1,bx,by,br);orb.addColorStop(0,'#ffffff');orb.addColorStop(.45,'#e8f8ff');orb.addColorStop(1,'#6fb0e4');c.beginPath();c.arc(bx,by,br,0,Math.PI*2);c.fillStyle=orb;c.fill();c.strokeStyle='rgba(21,52,71,.8)';c.lineWidth=1.2;c.stroke();
    c.fillStyle='rgba(255,255,255,.95)';c.beginPath();c.ellipse(bx-br*.35,by-br*.4,br*.32,br*.2,-.6,0,Math.PI*2);c.fill();
    // Power-up capsules (same positions as before).
    for(const dr of m.drops){const color=dr.type==='life'?'#fc8cc9':dr.type==='slow'?'#9b9dff':'#ffd16d';c.save();c.translate(dr.x,dr.y);
      if(!reduced){c.globalCompositeOperation='lighter';glow(c,color,0,0,30+3*Math.sin(t*5+dr.x),.35);c.globalCompositeOperation='source-over';}
      const pg=c.createLinearGradient(0,-15,0,15);pg.addColorStop(0,'#2a3d58');pg.addColorStop(1,'#121c2c');box(c,-18,-15,36,30,11,pg,color);const hs=c.createLinearGradient(0,-15,0,0);hs.addColorStop(0,'rgba(255,255,255,.22)');hs.addColorStop(1,'rgba(255,255,255,0)');box(c,-16,-13.5,32,13,9,hs);
      c.strokeStyle=color;c.fillStyle=color;c.lineWidth=2;c.lineJoin='round';c.lineCap='round';
      if(dr.type==='life'){c.beginPath();c.moveTo(0,10);c.bezierCurveTo(-18,-1,-8,-14,0,-6);c.bezierCurveTo(8,-14,18,-1,0,10);c.fill();}
      else if(dr.type==='slow'){c.beginPath();c.moveTo(-7,-9);c.lineTo(7,-9);c.lineTo(7,-5);c.lineTo(-7,5);c.lineTo(-7,9);c.lineTo(7,9);c.lineTo(7,5);c.lineTo(-7,-5);c.closePath();c.stroke();c.fillRect(-4,5,8,2);}
      else{box(c,-6,-3,12,6,2,color);for(const side of [-1,1]){c.beginPath();c.moveTo(side*8,0);c.lineTo(side*13,0);c.moveTo(side*10,-4);c.lineTo(side*14,0);c.lineTo(side*10,4);c.stroke();}}c.restore();
    }
    // Particles: model sparks plus cosmetic shards (disabled with reduced motion).
    if(!reduced){
      c.save();c.globalCompositeOperation='lighter';for(const p of m.fx){const k=clamp(p.life/.7,0,1);c.globalAlpha=k;c.fillStyle=p.color;c.beginPath();c.arc(p.x,p.y,1+2.4*k,0,Math.PI*2);c.fill();}c.globalAlpha=1;c.restore();
      for(let i=d.shards.length-1;i>=0;i--){const s=d.shards[i];s.life-=dt;if(s.life<=0){d.shards.splice(i,1);continue;}s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=420*dt;s.rot+=s.vr*dt;c.save();c.globalAlpha=clamp(s.life/s.max,0,1);c.translate(s.x,s.y);c.rotate(s.rot);box(c,-s.size/2,-s.size/3,s.size,s.size*.66,1.5,s.color);c.fillStyle='rgba(255,255,255,.5)';c.fillRect(-s.size/2+1,-s.size/3+.5,s.size-2,1);c.restore();}
    }else if(d.shards.length)d.shards.length=0;
    if(m.wide>0){box(c,140,606,260,28,14,'rgba(255,209,109,.10)','rgba(255,209,109,.35)');box(c,146,628,Math.max(3,248*clamp(m.wide/12,0,1)),3,1.5,'rgba(255,209,109,.8)');txt(c,`${tr('wide')} ${Math.ceil(m.wide)}s`,270,620,17,'#ffd16d',470);}
    if(m.slow>0){box(c,680,606,260,28,14,'rgba(188,184,255,.10)','rgba(188,184,255,.35)');box(c,686,628,Math.max(3,248*clamp(m.slow/10,0,1)),3,1.5,'rgba(188,184,255,.8)');txt(c,`${tr('slow')} ${Math.ceil(m.slow)}s`,810,620,17,'#bcb8ff',470);}
    if(m.flash>0){const v=c.createRadialGradient(W/2,370,120,W/2,370,640);v.addColorStop(0,`rgba(255,50,80,${m.flash*(reduced?.06:.2)})`);v.addColorStop(1,`rgba(255,50,80,${Math.min(reduced?.2:.55,m.flash*(reduced?.25:.6))})`);c.fillStyle=v;c.fillRect(0,90,W,H-90);}
  }
  let active=null;
  function menuPalette(){return root.HubAppearance?.resolved==='light'?{light:true,ink:'#183043',muted:'#405a6c',demo:'#405a6c',control:'#405a6c',note:'#405a6c',accent:'#006a71',gold:'#825000',danger:'#ad285c',focus:'#006a71'}:{light:false,ink:'#f4fbff',muted:'#b6c6db',demo:'#91abc5',control:'#c2d4eb',note:'#b9cce2',accent:'#41e3da',gold:'#ffd16d',danger:'#fc8cc9',focus:'#b9fff2'};}
  class View{
    constructor(options){
      this.options=options;this.keys=new Set();this.closed=false;this.confirm=false;this.selected=0;this.lastTime=performance.now();this.previousButtons='';this.gpButtons=[];this.gpAxis=0;
      this.model=new Model(options);this.demo=new Model({random:()=>.45});this.demo.start();this.demo.launch();this.audio=options.audio;
      this.host=document.createElement('section');this.host.className='breaker-game-view';this.host.setAttribute('role','dialog');this.host.setAttribute('aria-modal','true');this.host.setAttribute('aria-label','Neon Breaker');Object.assign(this.host.style,{position:'fixed',inset:'0',zIndex:'10000',background:'#080e18',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',fontFamily:'Arial,sans-serif',overflow:'hidden'});
      this.wrapper=document.createElement('div');Object.assign(this.wrapper.style,{position:'relative',flex:'0 0 auto'});this.canvas=document.createElement('canvas');this.canvas.width=W;this.canvas.height=H;this.canvas.tabIndex=0;this.canvas.setAttribute('aria-label','Neon Breaker');Object.assign(this.canvas.style,{position:'absolute',inset:'0',width:'100%',height:'100%',touchAction:'none'});this.ctx=this.canvas.getContext('2d');this.actions=document.createElement('div');Object.assign(this.actions.style,{position:'absolute',inset:'0',pointerEvents:'none'});this.wrapper.append(this.canvas,this.actions);this.host.append(this.wrapper);
      this.toolbar=document.createElement('div');this.toolbar.className='breaker-game-toolbar';Object.assign(this.toolbar.style,{display:'flex',gap:'8px',justifyContent:'center',flexWrap:'wrap',padding:'10px 8px',boxSizing:'border-box',maxWidth:'100%',flexShrink:'0'});this.host.append(this.toolbar);document.body.append(this.host);
      this.exitButton=this.control(this.tr('hub'),()=>this.requestExit());this.pauseButton=this.control(this.tr('pause'),()=>this.togglePause());this.muteButton=this.control('',()=>{this.audio?.setSettings({muted:!this.audio.getSettings().muted});this.syncMute();});this.syncMute();
      this.keydown=e=>{this.audio?.unlock();if(e.code==='Tab'){const all=Array.from(this.host.querySelectorAll('button,canvas')).filter(n=>!n.hidden&&!n.closest('[hidden]')),first=all[0],last=all[all.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}return;}if(e.target.tagName==='BUTTON'&&['Enter','Space'].includes(e.code))return;e.stopImmediatePropagation();if(['ArrowLeft','ArrowRight','KeyA','KeyD','Space','Enter','Escape','KeyP','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();this.keys.add(e.code);if(!e.repeat)this.handleKey(e.code);};
      this.keyup=e=>{this.keys.delete(e.code);};this.resizeListener=()=>this.resize();this.blur=()=>{this.keys.clear();if(['playing','ready','between'].includes(this.model.phase))this.model.pause();};this.visibility=()=>{if(document.hidden)this.blur();};
      window.addEventListener('keydown',this.keydown,true);window.addEventListener('keyup',this.keyup,true);window.addEventListener('resize',this.resizeListener);window.addEventListener('blur',this.blur);document.addEventListener('visibilitychange',this.visibility);
      const point=e=>{const r=this.canvas.getBoundingClientRect();if(r.width<=0||r.height<=0)return null;const x=(e.clientX-r.left)*W/r.width;return Number.isFinite(x)?x:null;};
      this.canvas.addEventListener('pointermove',e=>{const x=point(e);if(x!==null)this.model.target=x;});this.canvas.addEventListener('pointerdown',e=>{e.preventDefault();const x=point(e);if(x===null)return;this.audio?.unlock();this.model.target=x;this.canvas.setPointerCapture?.(e.pointerId);this.model.launch();});
      if(typeof window.ResizeObserver==='function'){
        this.layoutObserver=new window.ResizeObserver(()=>{if(!this.closed)this.resize();});
        this.layoutObserver.observe(this.host);for(const child of this.host.children)if(child!==this.wrapper)this.layoutObserver.observe(child);
        if(typeof window.MutationObserver==='function'){this.layoutMutation=new window.MutationObserver(()=>{if(this.closed)return;for(const child of this.host.children)if(child!==this.wrapper)this.layoutObserver.observe(child);this.resize();});this.layoutMutation.observe(this.host,{childList:true});}
      }
      this.resize();if(window.requestAnimationFrame)window.requestAnimationFrame(()=>{if(!this.closed)this.resize();});this.canvas.focus();this.buttons=[];this.draw();const frame=now=>{if(this.closed)return;const dt=Math.min(.05,Math.max(0,(now-this.lastTime)/1000));this.lastTime=now;this.update(dt);this.draw();this.raf=requestAnimationFrame(frame);};this.raf=requestAnimationFrame(frame);
    }
    tr(key){const language=typeof this.options.language==='function'?this.options.language():this.options.language;return (COPY[language]||COPY.de)[key]||key;}
    control(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;Object.assign(b.style,{color:'#eafaff',background:'#20334a',border:'1px solid #59718c',borderRadius:'8px',padding:'10px 16px',minHeight:'40px',font:'600 14px Arial',cursor:'pointer',whiteSpace:'normal',maxWidth:'100%'});b.addEventListener('keydown',e=>e.stopPropagation());b.addEventListener('click',()=>{this.audio?.unlock();this.model.sound('click');fn();});this.toolbar.append(b);return b;}
    syncMute(){this.muteButton.textContent=this.tr(this.audio?.getSettings().muted?'off':'on');}
    resize(){
      const host=this.host,vw=window.innerWidth,vh=window.innerHeight;
      let toolbarHeight=0;for(const child of host.children){if(child===this.wrapper)continue;const cs=window.getComputedStyle?.(child);if(cs&&(cs.display==='none'||cs.position==='absolute'||cs.position==='fixed'))continue;toolbarHeight+=(child.getBoundingClientRect?.().height||0)+(parseFloat(cs?.marginTop)||0)+(parseFloat(cs?.marginBottom)||0);}
      if(this.layoutWidth===vw&&this.layoutHeight===vh&&this.layoutSiblings===toolbarHeight)return;
      this.layoutWidth=vw;this.layoutHeight=vh;this.layoutSiblings=toolbarHeight;
      const style=window.getComputedStyle?.(host),rect=host.getBoundingClientRect?.(),padX=(parseFloat(style?.paddingLeft)||0)+(parseFloat(style?.paddingRight)||0),padY=(parseFloat(style?.paddingTop)||0)+(parseFloat(style?.paddingBottom)||0);
      const width=Math.max(0,Math.min(vw,host.clientWidth||rect?.width||vw)-padX),height=Math.max(0,Math.min(vh,host.clientHeight||rect?.height||vh)-padY);
      const scale=Math.max(.1,Math.min(Math.max(0,width-16)/W,Math.max(0,height-toolbarHeight-16)/H)),cssWidth=W*scale+'px',cssHeight=H*scale+'px';
      if(this.wrapper.style.width!==cssWidth)this.wrapper.style.width=cssWidth;
      if(this.wrapper.style.height!==cssHeight)this.wrapper.style.height=cssHeight;
    }
    togglePause(){if(this.confirm)return;if(this.model.phase==='paused')this.model.resume();else this.model.pause();}
    requestExit(){if(!this.confirm)this.beforeConfirm=this.model.phase;if(['menu','over','won'].includes(this.model.phase)){this.exit();return;}this.model.pause();this.confirm=true;this.selected=0;}
    exit(){this.close();this.options.onExit?.();}
    close(){if(this.closed)return;this.closed=true;cancelAnimationFrame(this.raf);this.layoutObserver?.disconnect();this.layoutMutation?.disconnect();window.removeEventListener('keydown',this.keydown,true);window.removeEventListener('keyup',this.keyup,true);window.removeEventListener('resize',this.resizeListener);window.removeEventListener('blur',this.blur);document.removeEventListener('visibilitychange',this.visibility);this.host.remove();if(active===this)active=null;}
    handleKey(code){
      if(this.confirm){if(code==='Escape'){this.confirm=false;if(this.beforeConfirm!=='paused')this.model.resume();}else if(code==='ArrowDown'||code==='ArrowUp')this.selected=1-this.selected;else if(code==='Enter'||code==='Space')this.buttons[this.selected]?.action();return;}
      if(['menu','over','won','paused'].includes(this.model.phase)&&this.buttons.length){
        if(code==='ArrowDown'||code==='ArrowUp'){this.selected=(this.selected+(code==='ArrowDown'?1:-1)+this.buttons.length)%this.buttons.length;return;}
        if(code==='Enter'||code==='Space'){this.buttons[this.selected]?.action();return;}
      }
      if(['Escape','KeyP'].includes(code)){this.togglePause();return;}
      if(['Space','Enter'].includes(code)){if(this.model.phase==='menu'||this.model.phase==='over'||this.model.phase==='won')this.model.start();else if(this.model.phase==='paused')this.model.resume();else this.model.launch();return;}
      if(['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(code))this.model.target=null;
    }
    update(dt){
      let pads=[];try{pads=Array.from(navigator.getGamepads?.()||[]);}catch{}const gp=pads.find(p=>p&&p.connected!==false);if(this.hadPad&&!gp)this.blur();this.hadPad=!!gp;
      this.model.axis=(this.keys.has('ArrowRight')||this.keys.has('KeyD')?1:0)-(this.keys.has('ArrowLeft')||this.keys.has('KeyA')?1:0);
      if(gp){if(gp.buttons?.[1]?.pressed&&!this.gpButtons[1]){if(this.confirm){this.confirm=false;if(this.beforeConfirm!=='paused')this.model.resume();}else if(this.model.phase==='paused')this.model.resume();else this.requestExit();}const axis=gp.axes?.[0]||0,left=gp.buttons?.[14]?.pressed,right=gp.buttons?.[15]?.pressed;if(Math.abs(axis)>.15||left||right){this.model.axis=left?-1:right?1:axis;this.model.target=null;}for(const [index,code] of [[12,'ArrowUp'],[13,'ArrowDown'],[0,'Enter'],[9,'Escape']])if(gp.buttons?.[index]?.pressed&&!this.gpButtons[index])this.handleKey(code);this.gpButtons=gp.buttons.map(b=>b.pressed);}else this.gpButtons=[];
      if(this.model.phase==='menu'){this.demo.target=this.demo.ball.x;if(this.demo.phase==='ready')this.demo.launch();if(['over','won'].includes(this.demo.phase))this.demo.start();this.demo.frame(dt);}else if(!this.confirm)this.model.frame(dt);
    }
    draw(){
      const m=this.model,menu=m.phase==='menu',menuState=this.confirm?'confirm':m.phase;if(this.menuState!==menuState){this.selected=0;this.menuState=menuState;}drawGame(this.ctx,menu?this.demo:m,k=>this.tr(k));this.buttons=[];this.syncMute();
      const c=this.ctx,p=menuPalette();
      if(menu){this.overlay();for(let i=0;i<5;i++)box(c,414+i*56,132,44,9,3,PALETTE[i]);txt(c,'01 / 05',550,167,17,p.muted);txt(c,this.tr('title'),550,232,64,p.ink,760,true);txt(c,this.tr('tag'),550,293,26,p.muted,800);const guide=typeof this.options.onGuide==='function';this.button('play',this.tr('play'),350,guide?345:355,400,64,()=>m.start(),true);if(guide)this.button('guide',(((v)=>globalThis.HubI18n?.extendCopies?.(v)||v)(/* locale-copy */{de:'Anleitung ansehen',en:'View guide',fr:'Voir le guide',es:'Ver la guía'}))[typeof this.options.language==='function'?this.options.language():this.options.language]||'View guide',350,420,400,52,()=>this.options.onGuide());this.button('hub',this.tr('hub'),400,guide?482:438,300,52,()=>this.exit());txt(c,this.tr('demo'),550,guide?560:548,18,p.demo,900);txt(c,this.tr('control'),550,guide?592:585,19,p.control,960);}
      else if(this.confirm){this.overlay();txt(c,this.tr('exit'),550,235,48,p.gold,840,true);txt(c,this.tr('exitNote'),550,303,23,p.note,900);this.button('back',this.tr('back'),345,357,410,60,()=>{this.confirm=false;m.resume();},true);this.button('exit',this.tr('hub'),345,440,410,60,()=>this.exit());}
      else if(m.phase==='paused'){this.overlay();txt(c,this.tr('pause'),550,236,60,p.accent,800,true);this.button('resume',this.tr('resume'),345,343,410,65,()=>m.resume(),true);this.button('exit',this.tr('hub'),345,433,410,56,()=>this.requestExit());}
      else if(['over','won'].includes(m.phase)){this.overlay();txt(c,this.tr(m.phase==='won'?'won':'over'),550,208,56,m.phase==='won'?p.accent:p.danger,940,true);txt(c,`${this.tr('score')}: ${m.score}   ·   ${this.tr('best')}: ${m.best}`,550,285,28,p.gold,880);this.button('again',this.tr('again'),350,354,400,64,()=>m.start(),true);this.button('hub',this.tr('hub'),400,440,300,52,()=>this.exit());}
      else if(m.phase==='ready'){txt(c,this.tr('ready'),550,415,46,'#41e3da',900,true);txt(c,this.tr('launch'),550,466,22,'#e0edff',970);}
      else if(m.phase==='between'){txt(c,this.tr('next'),550,410,48,'#41e3da',940,true);}
      if(!menu)txt(c,this.tr('legend'),550,642,14,p.light&&(['paused','over','won'].includes(m.phase)||this.confirm)?p.muted:'#aebed7',1050);
      if(this.buttons[this.selected]){const b=this.buttons[this.selected];box(c,b.x-4,b.y-4,b.w+8,b.h+8,15,null,p.focus);}
      this.syncButtons();
    }
    overlay(){const p=menuPalette();this.ctx.fillStyle=p.light?'rgba(242,248,250,.96)':'rgba(4,9,18,.77)';this.ctx.fillRect(0,0,W,H);box(this.ctx,110,105,880,515,24,p.light?'rgba(255,255,255,.98)':'rgba(17,29,46,.94)',p.light?'#7796aa':'#405579');if(p.light)drawGameHUD(this.ctx,this.model.phase==='menu'?this.demo:this.model,k=>this.tr(k),true);}
    button(id,label,x,y,w,h,action,accent=false){const p=menuPalette();box(this.ctx,x,y,w,h,12,accent?'#116a73':p.light?'#e5eef4':'#29334b',p.light?'#628194':accent?'#6ef5e2':'#778cab');txt(this.ctx,label,x+w/2,y+h/2,27,p.light&&!accent?p.ink:'#f4fcff',w-34,true);this.buttons.push({id,label,x,y,w,h,action:()=>{this.model.sound('click');action();}});}
    syncButtons(){const sig=this.buttons.map(b=>b.id+b.label).join('|');if(sig===this.previousButtons)return;this.previousButtons=sig;this.actions.replaceChildren();for(const b of this.buttons){const node=document.createElement('button');node.type='button';node.textContent=b.label;node.setAttribute('aria-label',b.label);if(b.id==='guide'){node.className='hub-menu-guide';node.dataset.hubGuideGame='breaker';}Object.assign(node.style,{position:'absolute',left:b.x/W*100+'%',top:b.y/H*100+'%',width:b.w/W*100+'%',height:b.h/H*100+'%',background:'transparent',color:'transparent',border:'0',borderRadius:'12px',padding:'0',cursor:'pointer',pointerEvents:'auto',fontSize:'1px'});node.addEventListener('click',()=>{this.audio?.unlock();b.action();});node.addEventListener('focus',()=>{this.selected=this.buttons.findIndex(item=>item.id===b.id);node.style.outline='none';});node.addEventListener('blur',()=>{node.style.outline='none';});node.addEventListener('keydown',e=>e.stopPropagation());this.actions.append(node);}}
  }
  const api={Model,View,LAYOUTS,drawGame,COPY,open(options={}){active?.close();active=new View(options);return active;},close(){active?.close();},isOpen(){return !!active;},getButtons(){return active?.buttons||[];}};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.NeonBreaker=api;
})(typeof window==='object'?window:globalThis);
