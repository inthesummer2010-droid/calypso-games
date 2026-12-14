/* Shared arcade chrome; previews are decorative and never advance real games. */
(function(){
  const colors={schrottflitzer:'#f6ad62',royal:'#e3c58a',newyork:'#ffd06b',minigolf:'#a6c88c',salvage:'#75f3d6',hub:'#49ded6',arena:'#60a5ff',snake:'#6be6a3',breaker:'#b39aff',rally:'#61eadf',orbit:'#ffc772',prism:'#efaddf',cloud:'#9dd7ff',tower:'#ffbd72',crystalrun:'#63eedb'};
  const style=document.createElement('style');
  style.textContent=`
    :root{color-scheme:dark;--hub-accent:#49ded6}
    #infoPanel button,.hub-game-toolbar button{transition:background .15s,border-color .15s;box-shadow:none}
    #infoPanel button:hover,.hub-game-toolbar button:hover{background:var(--hub-ui-soft,#304d63)!important;border-color:var(--hub-accent)!important}
    #infoPanel button:active,.hub-game-toolbar button:active{transform:translateY(1px);box-shadow:inset 0 1px 3px #0002}
    #infoPanel section{box-shadow:0 4px 18px #0001}
    .hub-game-toolbar{border-radius:16px;background:#111e30ee;border:1px solid #334863;padding:8px!important;box-sizing:border-box}
    #hubToast{position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:12000;max-width:min(420px,calc(100vw - 32px));box-sizing:border-box;padding:13px 20px;border:1px solid var(--hub-accent);border-radius:14px;background:#142238f5;box-shadow:0 8px 32px #0006;color:#eff8ff;font:600 16px/1.45 Arial,sans-serif;text-align:center;white-space:pre-line;overflow-wrap:anywhere;pointer-events:none}
    #hubToast[hidden]{display:none}
    #hubToast.achievement-toast{text-align:left;padding:12px 16px;width:min(420px,calc(100vw - 32px))}#hubToast .achievement-toast-row{display:grid;grid-template-columns:48px minmax(0,1fr);align-items:center;gap:12px;padding:5px 0}#hubToast .achievement-toast-row canvas{position:static!important;width:48px;height:48px;flex-shrink:0}#hubToast .achievement-toast-row small{display:block;font-size:11px;font-weight:600;color:#bce9cc}#hubToast .achievement-toast-row strong{display:block;font-size:15px;line-height:1.3;overflow-wrap:anywhere}
    @media(prefers-reduced-motion:reduce){#infoPanel button,.hub-game-toolbar button{transition:none;transform:none!important}}
    .hub-still button{transition:none!important;transform:none!important}
  `;
  document.head.append(style);
  const toast=document.createElement('div');toast.id='hubToast';toast.hidden=true;toast.setAttribute('role','status');toast.setAttribute('aria-live','polite');document.body.append(toast);
  let expiry=0,current='hub',achievementQueue=[],appliedAccent='',appliedStill=null;
  function showAchievementBatch(){
    const batch=achievementQueue.splice(0,3);if(!batch.length){toast.hidden=true;return;}
    toast.replaceChildren();toast.className='achievement-toast';toast.style.borderColor='#b6a477';
    for(const item of batch){const row=document.createElement('div');row.className='achievement-toast-row';const icon=document.createElement('canvas');icon.width=icon.height=112;icon.setAttribute('aria-hidden','true');icon.dataset.achievementIconId=item.achievement.id;row.append(icon);HubAchievements.drawBadge(icon.getContext('2d'),item.achievement,true,112);const copy=document.createElement('div'),label=document.createElement('small'),name=document.createElement('strong');label.textContent=item.label;name.textContent=item.name;copy.append(label,name);row.append(copy);toast.append(row);}
    toast.hidden=false;expiry=performance.now()+3600;
  }
  function pill(c,x,y,w,h,color){c.fillStyle=color;c.beginPath();c.roundRect?c.roundRect(x,y,w,h,Math.min(h/2,12)):c.rect(x,y,w,h);c.fill();}
  function circle(c,x,y,r,color){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();}
  window.HubPresentation={
    color:game=>colors[game]||colors.hub,
    theme(game){current=colors[game]?game:'hub';const accent=colors[current];if(accent!==appliedAccent){appliedAccent=accent;document.documentElement.style.setProperty?.('--hub-accent',accent);}},
    motion(enabled){const still=!enabled;if(still!==appliedStill){appliedStill=still;document.body.classList.toggle('hub-still',still);}},
    notify(text,game=current){toast.className='';toast.textContent=text;toast.style.borderColor=colors[game]||colors.hub;toast.hidden=false;expiry=performance.now()+3600;},
    notifyAchievements(list,{label='',translate=x=>x}={}){if(!Array.isArray(list)||!list.length)return;for(const achievement of list)achievementQueue.push({achievement,label,name:translate(achievement.name)});if(achievementQueue.length>96)achievementQueue=achievementQueue.slice(-96);if(toast.hidden||toast.className!=='achievement-toast')showAchievementBatch();},
    tick(){if(!toast.hidden&&performance.now()>expiry){if(achievementQueue.length)showAchievementBatch();else toast.hidden=true;}},
    preview(c,game,x,y,w,h,time=0){
      if(document.body.classList?.contains?.('hub-still')||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)time=0;
      c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.fillStyle='#0b1525';c.fillRect(x,y,w,h);
      c.strokeStyle='#1e3248';c.lineWidth=1;for(let i=0;i<w;i+=32){c.beginPath();c.moveTo(x+i,y);c.lineTo(x+i,y+h);c.stroke();}for(let j=0;j<h;j+=32){c.beginPath();c.moveTo(x,y+j);c.lineTo(x+w,y+j);c.stroke();}
      if(game==='arena'){
        // The thumbnail uses the same top-down arena layout as the real menu:
        // two runners, four cover blocks and small pickups inside a bounded map.
        const bx=x+68,by=y+13,bw=w-136,bh=h-26,cx=bx+bw/2,cy=by+bh/2;
        pill(c,bx,by,bw,bh,'#111a2b');c.strokeStyle='#586b8d66';c.lineWidth=1.5;c.strokeRect(bx+1,by+1,bw-2,bh-2);
        c.strokeStyle='#263a55';c.lineWidth=1;for(let gx=bx+22;gx<bx+bw;gx+=22){c.beginPath();c.moveTo(gx,by+4);c.lineTo(gx,by+bh-4);c.stroke();}for(let gy=by+14;gy<by+bh;gy+=18){c.beginPath();c.moveTo(bx+4,gy);c.lineTo(bx+bw-4,gy);c.stroke();}
        for(const [ox,oy,ow,oh] of [[cx-50,cy-4,31,8],[cx+19,cy-4,31,8],[cx-4,cy-39,8,25],[cx-4,cy+14,8,25]])pill(c,ox,oy,ow,oh,'#667594');
        const a=time*.9,p1={x:bx+bw*.23+Math.sin(a)*18,y:cy-17+Math.cos(a*.8)*12},p2={x:bx+bw*.77+Math.sin(a+.8)*18,y:cy+17+Math.cos(a*.75)*12};
        for(const [p,fill,edge] of [[p1,colors.arena,'#b9d5ff'],[p2,'#fa93b3','#ffe0eb']]){circle(c,p.x,p.y,11,'#070c16');circle(c,p.x,p.y,8,fill);circle(c,p.x-2,p.y-2,2.3,edge);circle(c,p.x+3,p.y-2,2.3,edge);pill(c,p.x-4,p.y+2,8,2,1,'#152237');}
        for(const [px,py] of [[bx+bw*.17,by+12],[bx+bw*.84,by+14],[bx+bw*.28,by+bh-13],[bx+bw*.72,by+bh-13]]){circle(c,px,py,5,'#ffd166');circle(c,px,py,2,'#fff2b4');}
      }else if(game==='snake'){
        const dx=Math.sin(time*.7)*14,cell=18,headX=x+w*.59+dx,headY=y+h*.51+Math.sin(time*.55)*9;
        // A bent, grid-snapped body makes the familiar Snake path legible at card size.
        const path=[[-7,1],[-6,1],[-5,1],[-4,1],[-3,1],[-2,1],[-2,0],[-1,0],[0,0]];
        path.forEach(([px,py],i)=>{const sx=headX+px*cell,sy=headY+py*cell;pill(c,sx-cell/2,sy-cell/2,cell-2,cell-2,i===path.length-1?'#b6ffd9':colors.snake);if(i===path.length-1){circle(c,sx+3,sy-3,1.7,'#133528');circle(c,sx+3,sy+3,1.7,'#133528');}});
        const foodX=x+w*.83,foodY=y+h*.39;circle(c,foodX,foodY,10,'#ff7d92');pill(c,foodX-2,foodY-17,4,8,'#a5ef96');
      }else{
        for(let row=0;row<4;row++)for(let col=0;col<10;col++){const px=x+20+col*(w-40)/10,pw=(w-50)/10,py=y+14+row*22;pill(c,px,py,pw,15,[colors.breaker,'#63a6ff','#49ded6','#fa93b3'][row]);pill(c,px+4,py+3,pw-8,2,'#ffffff55');}
        // Keep a real paddle hit in the loop long enough to read in the thumbnail.
        const cycle=3.2,elapsed=((time%cycle)+cycle)%cycle,bottomHold=.70,upTime=.95,topHold=.60,downTime=.95,top=y+60,bottom=y+h-41,
          ballX=x+w*.5+Math.sin(time*1.25)*w*.22,ease=n=>{n=Math.max(0,Math.min(1,n));return n*n*(3-2*n);};let ballY,contact='';
        if(elapsed<bottomHold){ballY=bottom;contact='paddle';}
        else if(elapsed<bottomHold+upTime)ballY=bottom-ease((elapsed-bottomHold)/upTime)*(bottom-top);
        else if(elapsed<bottomHold+upTime+topHold){ballY=top;contact='brick';}
        else ballY=top+ease((elapsed-bottomHold-upTime-topHold)/downTime)*(bottom-top);
        const paddleX=ballX;pill(c,paddleX-40,y+h-35,80,9,contact==='paddle'?'#e9dcff':colors.breaker);
        if(contact){c.globalAlpha=.55;c.strokeStyle=contact==='paddle'?'#d9cbff':'#fff2a8';c.lineWidth=2;c.beginPath();c.arc(ballX,ballY,13,0,Math.PI*2);c.stroke();c.globalAlpha=1;}
        c.save();c.globalAlpha=.35;c.fillStyle='#d9cbff';c.beginPath();c.ellipse(ballX,ballY+7,7,3,0,0,7);c.fill();c.restore();
        c.shadowColor='#fff';c.shadowBlur=9;circle(c,ballX,ballY,6,'#fff8de');c.shadowBlur=0;
      }
      const accent=colors[game]||colors.hub,glow=c.createRadialGradient(x+w*.5,y+h*.52,4,x+w*.5,y+h*.52,w*.72);glow.addColorStop(0,accent+'16');glow.addColorStop(1,accent+'00');c.fillStyle=glow;c.fillRect(x,y,w,h);
      c.save();c.globalAlpha=.7;for(let i=0;i<7;i++){const px=x+((i*83+time*(i%2?12:-8)+w*2)%w),py=y+24+(i*37)%(Math.max(1,h-48));circle(c,px,py,1.2+(i%3)*.45,i%2?'#fff2c2':accent);}c.restore();
      c.strokeStyle='#ffffff22';c.lineWidth=1;c.strokeRect(x+.5,y+.5,w-1,h-1);
      const sweep=(time*.18)%1;c.globalAlpha=.8;c.fillStyle=accent;c.fillRect(x+8,y+h-3,(w-16)*sweep,2);c.globalAlpha=1;
      c.restore();
    },
    tinySecret(c,kind,elapsed,w,h,motion=true){
      const t=elapsed/1000,fade=Math.min(1,t*3,(5-t)*3);if(fade<=0)return;
      const phase=motion?t:2;c.save();c.globalAlpha=fade;
      if(kind==='hub'){
        const x=w*.13+Math.sin(phase)*28,y=h*.17+Math.sin(phase*2)*8;
        c.fillStyle='#4fe3dd';c.beginPath();c.ellipse(x,y,33,10,0,0,Math.PI*2);c.fill();
        c.fillStyle='#b9fff2';c.beginPath();c.ellipse(x,y-9,16,14,0,Math.PI,Math.PI*2);c.fill();
        for(let i=0;i<3;i++)circle(c,x-18+i*18,y+1,3,'#ffe193');
        for(let i=0;i<5;i++)circle(c,x+(i-2)*17,y+22+i%2*10,1.5,'#b9fff2');
      }else if(kind==='snake'){
        const x=75,y=h-75;
        for(let i=0;i<5;i++)circle(c,x+i*10,y+Math.sin(phase*4-i*.7)*4,8,'#8ef0ac');
        circle(c,x+48,y-4,12,'#c1ffcf');circle(c,x+45,y-7,2,'#132c2b');circle(c,x+53,y-7,2,'#132c2b');
        c.fillStyle='#ffe38b';c.beginPath();c.moveTo(x+38,y-15);c.lineTo(x+36,y-26);c.lineTo(x+44,y-20);c.lineTo(x+49,y-29);c.lineTo(x+54,y-19);c.lineTo(x+62,y-24);c.lineTo(x+60,y-14);c.closePath();c.fill();
      }else{
        const x=motion?70+(w-140)*(t/5):w*.73,y=85+Math.sin(phase*2)*8;
        for(let i=12;i>=0;i--)circle(c,x-i*7,y-i*.8,Math.max(1,6-i*.4),`rgba(179,154,255,${(13-i)/16})`);
        c.fillStyle='#fff4b4';c.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2?5:11;const px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;if(i)c.lineTo(px,py);else c.moveTo(px,py);}c.closePath();c.fill();
      }
      c.restore();
    },
    ducks(c,elapsed){
      const t=elapsed/1000,fade=Math.min(1,t*2,(8-t)*2);if(fade<=0)return;
      c.save();c.globalAlpha=fade;
      for(let i=0;i<5;i++){
        const x=400+t*105-i*60,y=1015-Math.abs(Math.sin(t*5-i*.6))*12;
        c.save();c.translate(x,y);c.rotate(Math.sin(t*4+i)*.06);
        c.fillStyle=i?'#ffd66d':'#fff0a0';c.beginPath();c.ellipse(0,0,20,13,0,0,Math.PI*2);c.fill();circle(c,13,-15,11,c.fillStyle);
        pill(c,21,-16,12,5,'#ffab52');circle(c,16,-18,2,'#1c2434');
        c.strokeStyle='#d7993c';c.lineWidth=2;c.beginPath();c.arc(-4,-1,8,0,Math.PI);c.stroke();
        if(i===0){c.fillStyle='#ffe77c';c.beginPath();c.moveTo(4,-26);c.lineTo(3,-37);c.lineTo(11,-31);c.lineTo(16,-40);c.lineTo(20,-29);c.lineTo(27,-35);c.lineTo(24,-25);c.closePath();c.fill();}
        c.restore();
      }
      c.restore();
    }
  };
})();
