/* Cover art and isolated hover demos. This controller never starts or updates a game. */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports={create:factory};
  else root.HubGamePreviews=factory(root);
})(typeof window==='object'?window:globalThis,function(root){
  'use strict';
  const doc=root.document,scenes=root.HubPreviewScenes,covers=root.HubGameCovers;
  const rows=new Set(),hosts=new WeakMap();
  let active=null,raf=0,lastPaint=-Infinity,inputMode='pointer';
  const reduced=root.matchMedia?.('(prefers-reduced-motion: reduce)');
  const clock=()=>root.performance?.now?.()||0;
  const normalize=id=>['arena-zombie','arena-boss'].includes(id)?id:String(id).startsWith('arena')?'arena':id==='ny'?'newyork':id==='golf'?'minigolf':String(id);
  const motionAllowed=()=>!doc.hidden&&!reduced?.matches&&!doc.body?.classList?.contains?.('hub-still')&&!doc.documentElement?.classList?.contains?.('hub-still')&&root.HubFeedback?.getSettings?.()?.motion!==false;
  if(!doc||!scenes)throw new Error('Hover preview assets are missing');
  const style=doc.createElement('style');
  style.textContent=`
    .hub-game-preview{position:relative!important;display:block;aspect-ratio:4 / 3!important;height:auto!important;overflow:hidden;background:#0b1b2c;isolation:isolate}
    .hub-game-preview>.hub-cover-image,.hub-game-preview>.hub-hover-canvas{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;margin:0!important;display:block;object-fit:contain!important;pointer-events:none;border-radius:inherit;transform:none!important}
    .hub-game-preview>.hub-cover-image{z-index:1}
    .hub-game-preview>.hub-hover-canvas{z-index:2}
    .hub-game-preview>.hub-hover-video{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;object-fit:cover;z-index:2;pointer-events:none}.hub-hover-video[hidden]{display:none!important}
    .hub-game-preview>.hub-hover-canvas[hidden]{display:none!important}
  `;
  doc.head.append(style);

  function stop(row=active){
    if(!row)return;
    if(row.canvas)row.canvas.hidden=true;if(row.video){row.video.pause();row.video.hidden=true;}
    row.host.dataset.previewPlaying='false';delete row.host.dataset.previewTime;delete row.host.dataset.previewCycle;
    if(active===row){active=null;if(raf)root.cancelAnimationFrame(raf);raf=0;}
  }
  function paint(row,now){
    const elapsed=Math.max(0,(now-row.started)/1000),duration=scenes.duration||4.8;
    const time=elapsed%duration;
    scenes.drawDemo(row.ctx,row.game,time);
    row.host.dataset.previewTime=time.toFixed(3);row.host.dataset.previewCycle=String(Math.floor(elapsed/duration));
  }
  function tick(now){
    raf=0;
    if(!active)return;
    if(!motionAllowed()||!active.target.isConnected||active.target.closest?.('[hidden]')||!active.visible){stop();return;}
    if(!active.video&&now-lastPaint>=1000/30){lastPaint=now;paint(active,now);}
    raf=root.requestAnimationFrame(tick);
  }
  function start(row){
    if(active===row||!motionAllowed()||!row.visible||!row.target.isConnected)return;
    row.paintCover?.();
    stop();
    if(row.game==='schrottflitzer'){
      if(!row.video){
        const video=doc.createElement('video');row.video=video;video.className='hub-hover-video';video.muted=true;video.loop=true;video.playsInline=true;video.preload='none';video.poster=covers[ row.game ];video.setAttribute('aria-hidden','true');video.hidden=true;
        for(const [ext,type]of [['webm','video/webm'],['mp4','video/mp4']]){const source=doc.createElement('source');source.src='/spiele/schrottflitzer/preview.'+ext;source.type=type;video.append(source);}row.host.append(video);
      }
      active=row;row.host.dataset.previewPlaying='true';
      const playing=row.video.play();playing?.then(()=>{if(active===row&&motionAllowed())row.video.hidden=false;else row.video.pause();}).catch(()=>{if(active===row)stop(row);});
      raf=root.requestAnimationFrame(tick);return;
    }
    if(!row.canvas){
      row.canvas=doc.createElement('canvas');row.canvas.className='hub-hover-canvas';row.canvas.width=scenes.width;row.canvas.height=scenes.height;row.canvas.setAttribute('aria-hidden','true');row.canvas.hidden=true;row.host.append(row.canvas);row.ctx=row.canvas.getContext('2d');
    }
    if(!row.ctx)return;
    active=row;row.started=clock();lastPaint=-Infinity;row.canvas.hidden=false;row.host.dataset.previewPlaying='true';paint(row,row.started);
    raf=root.requestAnimationFrame(tick);
  }
  function dispose(row){
    if(!rows.has(row))return;
    stop(row);observer?.unobserve(row.target);lazyTasks.delete(row.target);lazyObserver?.unobserve(row.target);
    for(const [type,handler] of row.listeners)row.target.removeEventListener(type,handler);
    row.image.remove();row.canvas?.remove();if(row.video){row.video.pause();row.video.removeAttribute('src');row.video.querySelectorAll('source').forEach(s=>s.remove());row.video.load();row.video.remove();}rows.delete(row);hosts.delete(row.host);
  }
  const lazyTasks=new Map();
  const lazyObserver=typeof root.IntersectionObserver==='function'?new root.IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      const task=lazyTasks.get(entry.target);
      if(task){lazyTasks.delete(entry.target);lazyObserver.unobserve(entry.target);task();}
    }
  },{rootMargin:'280px 0px',threshold:0}):null;
  const observer=typeof root.IntersectionObserver==='function'?new root.IntersectionObserver(entries=>{
    for(const entry of entries)for(const row of rows)if(row.target===entry.target){row.visible=entry.isIntersecting;if(!entry.isIntersecting)stop(row);}
  },{threshold:.02}):null;
  const mutations=typeof root.MutationObserver==='function'?new root.MutationObserver(()=>{
    for(const row of rows)if(!row.host.isConnected||!row.target.isConnected)dispose(row);
  }):null;
  mutations?.observe(doc.body,{childList:true,subtree:true});

  function attach(host,id,{target=host,eager=false}={}){
    const game=normalize(id);
    if(game==='royal'){
      const ctrl=root.HubRoyal.preview(host,target);
      if(ctrl&&!eager&&lazyObserver){
        const room=host.querySelector?.('.royal-preview-room');
        for(const img of host.querySelectorAll?.('img')||[]){img.decoding='async';img.loading='lazy';}
        const fullBg=room?.style?.backgroundImage||'';
        if(fullBg.includes('url(')){
          room.style.backgroundImage='linear-gradient(135deg,#122d22,#0c1e18)';
          lazyTasks.set(target,()=>{if(room.isConnected)room.style.backgroundImage=fullBg;});
          lazyObserver.observe(target);
          const origDispose=ctrl.dispose;
          ctrl.dispose=()=>{lazyTasks.delete(target);lazyObserver.unobserve(target);origDispose?.();};
        }
      }
      return ctrl;
    }
    if(game!=='schrottflitzer'&&!scenes.games.some(item=>item.id===game))return null;
    const existing=hosts.get(host);if(existing)return existing.controller;
    host.classList.add('hub-game-preview');host.dataset.previewGame=game;host.dataset.previewPlaying='false';
    let image;
    if(covers?.[game]){
      image=doc.createElement('img');image.alt='';image.decoding='async';
      if(eager){image.loading='eager';image.fetchPriority='high';image.setAttribute('fetchpriority','high');}
      else{image.loading='lazy';image.fetchPriority='low';image.setAttribute('fetchpriority','low');}
      image.src=covers[game];
    }else{
      // Code-native games keep an opaque still cover below the hover canvas.
      // It stays visible after pointerleave/focusout, while the second canvas is
      // only active during an intentional hover or keyboard focus.
      image=doc.createElement('canvas');
    }
    image.className='hub-cover-image';image.setAttribute('aria-hidden','true');image.width=scenes.width;image.height=scenes.height;host.append(image);
    // Setting either Canvas dimension clears all pixels, even at the same size.
    // Paint only after its final dimensions have been assigned.
    let coverPainted=false;
    const paintCover=()=>{
      if(coverPainted||image.tagName?.toLowerCase()!=='canvas')return;
      coverPainted=true;
      const context=image.getContext('2d');
      if(!context)return;
      if(scenes.drawCover)scenes.drawCover(context,game);else scenes.drawDemo(context,game,0);
    };
    if(image.tagName?.toLowerCase()==='canvas'){
      if(eager||!lazyObserver)paintCover();
      else{lazyTasks.set(target,paintCover);lazyObserver.observe(target);}
    }
    const row={host,target,game,image,canvas:null,ctx:null,visible:true,hovered:false,keyboardFocused:false,listeners:[],started:0,paintCover};
    const listen=(type,fn)=>{row.listeners.push([type,fn]);target.addEventListener(type,fn);};
    listen('pointerenter',event=>{if(event.pointerType==='touch')return;row.hovered=true;row.keyboardFocused=false;start(row);});
    // Leaving the mouse target restores its cover even if a mouse click left a button focused.
    listen('pointerleave',()=>{row.hovered=false;row.keyboardFocused=false;stop(row);});
    listen('focusin',()=>{if(inputMode==='keyboard'){row.keyboardFocused=true;start(row);}});
    listen('focusout',event=>{if(!target.contains(event.relatedTarget)){row.keyboardFocused=false;if(!row.hovered)stop(row);}});
    const controller={stop:()=>stop(row),dispose:()=>dispose(row),host,game};row.controller=controller;
    rows.add(row);hosts.set(host,row);observer?.observe(target);return controller;
  }
  function stopWithin(container){for(const row of rows)if(container.contains(row.host))stop(row);}
  function releaseWithin(container){for(const row of [...rows])if(container.contains(row.host))dispose(row);}
  const keyHandler=event=>{
    if(!['Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key))return;
    inputMode='keyboard';
    for(const row of rows)if(row.target.contains(doc.activeElement)){row.keyboardFocused=true;start(row);break;}
  };
  const pointerHandler=()=>{inputMode='pointer';for(const row of rows)row.keyboardFocused=false;if(active&&!active.hovered)stop();};
  const hiddenHandler=()=>{if(doc.hidden)stop();};
  const reducedHandler=()=>{if(reduced?.matches)stop();};
  doc.addEventListener('keydown',keyHandler,true);doc.addEventListener('pointerdown',pointerHandler,true);doc.addEventListener('visibilitychange',hiddenHandler);
  root.addEventListener?.('pagehide',()=>stop());reduced?.addEventListener?.('change',reducedHandler);
  return {attach,stop:()=>stop(),stopWithin,releaseWithin,
    destroy(){for(const row of [...rows])dispose(row);lazyTasks.clear();lazyObserver?.disconnect();observer?.disconnect();mutations?.disconnect();doc.removeEventListener('keydown',keyHandler,true);doc.removeEventListener('pointerdown',pointerHandler,true);doc.removeEventListener('visibilitychange',hiddenHandler);reduced?.removeEventListener?.('change',reducedHandler);style.remove();}
  };
});
