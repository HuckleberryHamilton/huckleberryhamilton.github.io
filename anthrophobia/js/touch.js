'use strict';
/* PHONES AND TABLETS. Decides whether to show on-screen controls, and turns thumbs into the same key presses the desktop uses.
   Left thumb: a stick that appears where you touch. Right side: drag to look. Buttons: Use (E), your power (Q), Hunt (F), map (M), pause (P).
   The first guess is the device's main pointer. After that whatever is really used wins: a touch brings the controls up, a mouse click or WASD puts them away. */
const Touch={ on:matchMedia('(pointer:coarse)').matches&&navigator.maxTouchPoints>0, x:0, y:0, walk:null, turned:false,
  phone:matchMedia('(pointer:coarse)').matches&&navigator.maxTouchPoints>0, // fixed for the visit: picks the graphics range in perf.js
  set(v){ if(this.on===v&&this.done) return; this.done=true; this.on=v; document.documentElement.classList.toggle('touch',v); this.reset(); if(v&&document.pointerLockElement){ ui.had=false; document.exitPointerLock(); } this.turn(); },
  reset(){ this.x=this.y=0; this.walk=null; const s=$('stick'); if(s) s.hidden=true; },
  key(code){ dispatchEvent(new KeyboardEvent('keydown',{code})); dispatchEvent(new KeyboardEvent('keyup',{code})); },
  look(dx,dy){ if(game.mode!=='play') return; const k=.0052*cfg.sens, m=game.me; m.yaw-=dx*k; m.pitch=Math.max(-1.45,Math.min(1.45,m.pitch-dy*k)); },
  /* the prompts are written for a keyboard; say the same thing for a thumb */
  words(s){ return this.on?s.replace(/^E: /,'').replace('Hold click: lift','Hold Lift: pick up').replace(/^Release to throw/,'Drag to aim, let go to throw'):s; },
  label(g){ const T=g.target,b=$('tuse'); const s=g.held?'Throw':T&&T.isProp?'Lift':'Use'; if(b.textContent!==s) b.textContent=s; b.classList.toggle('ready',!!g.held||!!T&&!(T.isWard&&T.type!=='sensor')); },
  /* full screen and sideways, where the browser allows it (Android). iPhones ignore this and use the Home Screen steps instead */
  async wide(){ if(!this.on) return; const d=document,r=d.documentElement; try{ if(!d.fullscreenElement&&r.requestFullscreen) await r.requestFullscreen({navigationUI:'hide'}); }catch(e){} try{ await screen.orientation?.lock?.('landscape'); }catch(e){} },
  /* held upright during a night: stop the clock until the phone is turned */
  turn(){ const tall=this.on&&innerHeight>innerWidth, live=typeof game!=='undefined'&&game; $('turn').hidden=!(tall&&live&&(game.mode==='play'||game.mode==='pause')); if(!live) return;
    if(tall&&game.mode==='play'&&!game.ending){ ui.pause(); this.turned=true; } else if(!tall&&this.turned){ this.turned=false; if(game.mode==='pause') ui.resume(); } },
  init(){ this.set(this.on);
    addEventListener('pointerdown',e=>{ if(e.pointerType==='touch') this.set(true); else if(e.pointerType==='mouse') this.set(false); },true);
    addEventListener('keydown',e=>{ if(e.isTrusted&&['KeyW','KeyA','KeyS','KeyD'].includes(e.code)) this.set(false); },true);
    addEventListener('resize',()=>this.turn()); document.addEventListener('visibilitychange',()=>{ if(document.hidden&&game.mode==='play') ui.pause(); });
    const pad=$('pad'), stick=$('stick'), nub=stick.firstElementChild, R=52, at=new Map();
    const quiet=el=>{ for(const n of ['touchstart','touchmove','touchend']) el.addEventListener(n,e=>{ if(e.cancelable) e.preventDefault(); },{passive:false}); el.addEventListener('contextmenu',e=>e.preventDefault()); }; // no pretend mouse clicks, zooming or long-press menus
    const grip=(el,id)=>{ try{ el.setPointerCapture(id); }catch(e){} };
    const drag=e=>{ const p=at.get(e.pointerId); if(!p) return; this.look(e.clientX-p.x,e.clientY-p.y); p.x=e.clientX; p.y=e.clientY; };
    quiet(pad);
    pad.addEventListener('pointerdown',e=>{ if(e.pointerType==='mouse') return; grip(pad,e.pointerId);
      if(this.walk===null&&e.clientX<innerWidth*.42){ this.walk=e.pointerId; this.ox=e.clientX; this.oy=e.clientY; stick.hidden=false; stick.style.transform=`translate(${e.clientX}px,${e.clientY}px)`; nub.style.transform=''; } else at.set(e.pointerId,{x:e.clientX,y:e.clientY}); });
    pad.addEventListener('pointermove',e=>{ if(e.pointerId!==this.walk) return drag(e); let x=e.clientX-this.ox,y=e.clientY-this.oy; const l=Math.hypot(x,y); if(l>R){ x*=R/l; y*=R/l; } nub.style.transform=`translate(${x}px,${y}px)`; const f=l<7?0:1; this.x=f*x/R; this.y=-f*y/R; });
    const up=e=>{ at.delete(e.pointerId); if(e.pointerId===this.walk) this.reset(); }; for(const n of ['pointerup','pointercancel','lostpointercapture']) pad.addEventListener(n,up);
    /* a thumb resting on a button can still drag to aim, so you can lift something and swing it round before letting go */
    const button=(id,down,off)=>{ const b=$(id); quiet(b); b.addEventListener('pointerdown',e=>{ if(!this.on||e.pointerType==='mouse') return; grip(b,e.pointerId); at.set(e.pointerId,{x:e.clientX,y:e.clientY}); b.classList.add('down'); down(); }); b.addEventListener('pointermove',drag); const end=e=>{ if(!at.delete(e.pointerId)) return; b.classList.remove('down'); off?.(); }; b.addEventListener('pointerup',end); b.addEventListener('pointercancel',end); b.addEventListener('lostpointercapture',end); };
    button('tuse',()=>this.key('KeyE'),()=>{ if(game.held&&game.mode==='play') this.key('KeyE'); });
    button('kfr',()=>this.key('KeyF')); button('kqr',()=>this.key('KeyQ')); button('mapp',()=>this.key('KeyM')); button('tpause',()=>{},()=>ui.pause());
    for(const id of ['begin','again','resume']) $(id).addEventListener('click',()=>{ this.wide(); this.turn(); }); } };
