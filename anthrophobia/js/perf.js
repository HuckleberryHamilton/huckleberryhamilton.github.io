'use strict';
/* PERFORMANCE. Four ideas, in the order they matter:
   1. See:    only rooms you can see through open doorways are drawn (Sight).
   2. Shadow: a shadow map is redrawn only when something that casts into it has moved (Shadows).
   3. Scale:  resolution and effects follow the machine's real frame times (Q).
   4. Warm:   every shader, texture and mesh is sent to the graphics card at load, so no room hitches on first sight (warmUp). */

/* ---------- 1. what can be seen ---------- */
const Sight={ rooms:new Set(), depth:new Map(), _v:[], _m:new THREE.Matrix4(),
  /* sort every static thing under the room it stands in; rooms switch on and off as a whole */
  build(){ for(const r of [...ROOMS,ROOM.yard]){ r.grp=new THREE.Group(); r.grp.matrixAutoUpdate=false; r.doors=OPENINGS.filter(o=>o.a===r.id||o.b===r.id); houseGroup.add(r.grp); }
    const live=new Set([...Object.values(RIGS).filter(o=>o&&o.isObject3D),...USABLES.map(u=>u.fx).filter(Boolean)]), doors=new Set(DOORS.map(d=>d.piv)), props=new Map(PROPS.map(p=>[p.mesh,p]));
    for(const o of [...houseGroup.children]){ if(ROOMS.some(r=>r.grp===o)||o===ROOM.yard.grp||doors.has(o)) continue; const pr=props.get(o), q=o.position, r=o.userData.room||(pr&&pr.room)||roomAt(q.x,q.z,q.y<-.25?1:0)||ROOM.yard; r.grp.add(o);
      if(!live.has(o)) o.traverse(c=>{ c.updateMatrix(); c.matrixAutoUpdate=false; }); }
    for(const d of DOORS){ d.ra=ROOM[d.o.a]; d.rb=ROOM[d.o.b]; d.me.updateMatrix(); d.me.matrixAutoUpdate=false; } },
  /* the doorway as a rectangle on screen, clipped to what we are already looking through */
  portal(o,cam,w){ const P=this._v, hs=o.h, corners=o.wall==='z'?[[o.from,o.y,o.at],[o.to,o.y,o.at],[o.to,o.y+hs,o.at],[o.from,o.y+hs,o.at]]:[[o.at,o.y,o.from],[o.at,o.y,o.to],[o.at,o.y+hs,o.to],[o.at,o.y+hs,o.from]]; const e=cam.matrixWorldInverse.elements, pe=cam.projectionMatrix.elements, N=-.06; let n=0;
    for(const [x,y,z] of corners){ const v=P[n]||(P[n]=[0,0,0]); v[0]=e[0]*x+e[4]*y+e[8]*z+e[12]; v[1]=e[1]*x+e[5]*y+e[9]*z+e[13]; v[2]=e[2]*x+e[6]*y+e[10]*z+e[14]; n++; }
    let x0=9,x1=-9,y0=9,y1=-9,any=false; const add=(x,y,z)=>{ const sx=pe[0]*x/-z,sy=pe[5]*y/-z; if(sx<x0)x0=sx; if(sx>x1)x1=sx; if(sy<y0)y0=sy; if(sy>y1)y1=sy; any=true; };
    for(let i=0;i<4;i++){ const a=P[i],b=P[(i+1)%4]; if(a[2]<N) add(a[0],a[1],a[2]); if((a[2]<N)!==(b[2]<N)){ const t=(N-a[2])/(b[2]-a[2]); add(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,N); } }
    if(!any) return null; x0=Math.max(x0,w[0]);x1=Math.min(x1,w[1]);y0=Math.max(y0,w[2]);y1=Math.min(y1,w[3]); return x0<x1&&y0<y1?[x0,x1,y0,y1]:null; },
  look(cam,room,ghostly){ const S=this.rooms,D=this.depth; S.clear(); D.clear(); const c=cam.position; const go=(r,w,d,from)=>{ S.add(r); if(!D.has(r)||D.get(r)>d) D.set(r,d); if(d>6) return; for(const o of r.doors){ if(o===from) continue; const n=ROOM[o.a===r.id?o.b:o.a]; const pl=o.wall==='z'?c.z-o.at:c.x-o.at, al=o.wall==='z'?c.x:c.z; const inside=Math.abs(pl)<.4&&al>o.from-.35&&al<o.to+.35&&c.y>o.y-.4&&c.y<o.y+o.h+.5; if(!inside&&o.doorObj&&o.doorObj.open<.015) continue; const q=inside?w:this.portal(o,cam,w); /* a ghost can be halfway through a shut door */ if(q) go(n,q,d+1,o); } }; go(room,[-1.02,1.02,-1.02,1.02],0,null);
    if(ghostly){ const L=c.y<0?1:0; for(const r of ROOMS){ if(S.has(r)||(r.y0<0?1:0)!==L&&r.id!=='stairs') continue; if(c.x>r.x0-.45&&c.x<r.x1+.45&&c.z>r.z0-.45&&c.z<r.z1+.45) go(r,[-1.02,1.02,-1.02,1.02],1,null); } } return S; },
  /* rooms light can reach: a few doorways out, through open doors only */
  reach(room,hops,out){ if(!room) return out; const go=(r,h)=>{ const was=out.get(r); if(was!==undefined&&was>=h) return; out.set(r,h); if(!h) return; for(const o of r.doors) if(!(o.doorObj&&o.doorObj.open<.015)) go(ROOM[o.a===r.id?o.b:o.a],h-1); }; go(room,hops); return out; },
  show(set){ for(const r of ROOMS) r.grp.visible=r.grp.matrixWorldAutoUpdate=set.has(r); ROOM.yard.grp.visible=set.has(ROOM.yard); for(const d of DOORS) d.piv.visible=set.has(d.ra)||set.has(d.rb); } };

/* ---------- 2. shadows ---------- */
const Shadows={ rt:null, cam:null, lampKey:'', tick:0, a:new Map(), all:new Set(), torchOn:false,
  init(g){ g.r.shadowMap.autoUpdate=false; for(const l of [g.torch,g.lamp]) l.shadow.autoUpdate=false; this.rt=new THREE.WebGLRenderTarget(1,1); this.cam=new THREE.PerspectiveCamera(1,1,.1,1); this.cam.position.set(0,9000,0); this.cam.updateMatrixWorld(); },
  /* does his flashlight reach anything on screen? */
  relevant(g,seen){ const h=g.hunter; if(!h||h.gone||h.light<.02) return false; this.a.clear(); Sight.reach(h.room||(h.pos.z>13.5?ROOM.foyer:null),3,this.a); for(const r of this.a.keys()) if(seen.has(r)) return true; return false; },
  run(g,seen){ this.tick++; const T=Q.tier; let need=false; this.all.clear();
    const on=this.torchOn=g.mode!=='menu'&&this.relevant(g,seen); if(on&&(T.torchEvery===1||this.tick%T.torchEvery===0||this.force)){ g.torch.shadow.needsUpdate=true; need=true; for(const r of this.a.keys()) this.all.add(r); }
    const L=g.shL; if(L&&T.lamp){ this.a.clear(); Sight.reach(L.room,2,this.a); let live=this.force||g.shRoomKey!==L||g.mode==='choose'; if(!live){ for(const d of DOORS) if(d.open!==d.target&&(this.a.has(d.ra)||this.a.has(d.rb))){ live=true; break; } } if(!live) for(const p of g.moving) if(this.a.has(p.room)){ live=true; break; } if(!live&&g.hunter&&!g.hunter.gone){ const r=g.hunter.room; if(r&&(this.a.get(r)??-1)>=1) live=true; } if(!live) for(const u of USABLES) if(u.active&&u.rig&&this.a.has(u.room)){ live=true; break; } if(!live&&(g.falling||g.toppling>0&&g.toppling<1||RIGS.hatchT>-2)) live=true; if(!live&&g.lampStill>0) live=true;
      if(live){ g.shRoomKey=L; g.lamp.shadow.needsUpdate=true; need=true; for(const r of this.a.keys()) this.all.add(r); } }
    this.force=false; if(!need) return; const h=g.hunter; if(g.mode!=='menu'&&(!h||h.gone||(h.room&&h.room!==ROOM.yard))&&(!g.shL||g.shL.room!==ROOM.yard)) this.all.delete(ROOM.yard); Sight.show(this.all); if(h) h.body.visible=true; g.r.shadowMap.needsUpdate=true; g.r.setRenderTarget(this.rt); g.r.render(g.scene,this.cam); } };

/* ---------- 3. quality ---------- */
const TIERS={ high:{name:'High',msaa:4,ao:true,bloom:true,lamp:true,torch:1024,lampSize:2048,torchEvery:1,dust:true}, medium:{name:'Medium',msaa:2,ao:true,bloom:true,lamp:true,torch:1024,lampSize:1024,torchEvery:2,dust:true}, low:{name:'Low',msaa:0,ao:false,bloom:false,lamp:false,torch:512,lampSize:512,torchEvery:2,dust:false} };
/* phones: many small pixels and a small graphics chip, so sharper steps with fewer effects */
const LADDER=Touch.phone?[['medium',1.75],['medium',1.4],['low',1.5],['low',1.25],['low',1],['low',.8]]:[['high',1.5],['high',1.25],['high',1],['high',.85],['medium',1],['medium',.85],['medium',.72],['low',.8],['low',.62]];
const Q={ mode:'auto', at:2, tier:TIERS.high, scale:1, ms:16, fps:60, d:[], calm:0, ceil:0, hold:0, tried:[], locked:0,
  init(){ const old=store.get('low',false); this.mode=store.get('gfx',old?'low':'auto'); this.first=Touch.phone?0:this.start(); this.at=Math.max(this.first,Math.min(LADDER.length-1,store.get(this.key,this.start()))); this.pick(); },
  key:Touch.phone?'gfxAtTouch':'gfxAt',
  start(){ if(Touch.phone) return 2; const d=window.devicePixelRatio||1; return d>=1.25?1:2; },
  pick(){ const [t,s]=this.mode==='auto'?LADDER[this.at]:this.mode==='high'?['high',Touch.phone?2:1.5]:this.mode==='medium'?['medium',Touch.phone?1.5:1]:['low',Touch.phone?1.1:.75]; this.tier=TIERS[t]; this.scale=s; },
  set(m){ this.mode=m; store.set('gfx',m); this.d.length=0; this.ceil=0; this.locked=0; if(m==='auto') this.at=this.start(); this.apply(); },
  apply(){ this.pick(); if(!game) return; for(const [l,k] of [[game.torch,this.tier.torch],[game.lamp,this.tier.lampSize]]){ const s=l.shadow; if(s.mapSize.x!==k){ s.mapSize.set(k,k); s.map?.dispose(); s.map=null; } } Shadows.force=true; game.size(); },
  ratio(w,h){ const pr=Math.min(Touch.phone||this.mode==='auto'||this.mode==='high'?Math.max(window.devicePixelRatio||1,.5):1,this.scale)*(this.scale<1&&(window.devicePixelRatio||1)<1?window.devicePixelRatio:1); const cap=Math.sqrt(3.7e6/(w*h)); return Math.min(pr,cap); },
  /* called once per drawn frame with the time since the last one */
  frame(ms){ if(ms>250){ this.d.length=0; return; } this.d.push(ms); if(this.d.length<45) return; const s=this.d.slice().sort((a,b)=>a-b), med=s[22], slow=s[38]; this.d.length=0; this.ms=med; this.fps=Math.round(1000/(s.reduce((a,b)=>a+b,0)/45)); if(this.mode!=='auto') return; const now=performance.now(); if(now<this.locked) return;
    if(this.wait>0){ this.wait--; return; }
    if(med>19||slow>30){ this.calm=0; if(++this.hold<2) return; this.hold=0; // too slow: step down, unless stepping down has been shown not to help
      if(this.tried.length>=2&&this.tried[0]-med<this.tried[0]*.08){ this.at=Math.max(this.first,this.at-2); this.tried.length=0; this.locked=now+90000; this.apply(); return; } if(this.at<LADDER.length-1){ this.tried.push(med); if(this.tried.length>2) this.tried.shift(); this.ceil=this.at+1; this.at++; this.wait=1; store.set(this.key,this.at); this.apply(); } }
    else { this.hold=0; this.tried.length=0; if(++this.calm>14&&this.at>this.first&&med<17.6&&slow<22){ if(this.at-1<this.ceil&&this.calm<60) return; this.calm=0; this.at--; this.wait=1; store.set(this.key,this.at); this.apply(); } } } };

/* ---------- 4. preloading and cleaning up ---------- */
function warmUp(g){ const vis=[]; g.scene.traverse(o=>{ vis.push([o,o.visible,o.frustumCulled]); o.visible=true; o.frustumCulled=false; }); const rt=new THREE.WebGLRenderTarget(16,16,{type:THREE.HalfFloatType}); g.scene.updateMatrixWorld(true); g.r.setRenderTarget(rt); g.torch.shadow.needsUpdate=g.lamp.shadow.needsUpdate=true; g.r.shadowMap.needsUpdate=true; g.r.render(g.scene,g.cam); g.post.draw(new THREE.Scene(),g.cam); g.r.setRenderTarget(null); rt.dispose(); for(const [o,v,f] of vis){ o.visible=v; o.frustumCulled=f; } Shadows.force=true; }
/* room materials are shared for the whole session; everything else goes with its owner */
function disposeTree(o){ if(!o) return; o.removeFromParent(); const keep=new Set(Object.values(matCache)); o.userData.gone=true; o.traverse(c=>{ if(!c.userData.shared) c.geometry?.dispose(); const m=c.material; if(m&&!keep.has(m)) m.dispose(); }); }

/* ---------- 5. reflections and bounced light. At load each room is photographed in all directions from its middle; polished floors,
   glass and metal mirror that picture, and walls take its soft light. It dims with the room's lamps. ---------- */
const Probes={ size:128, blank:null, pm:null,
  init(r){ this.pm=new THREE.PMREMGenerator(r); this.rt=new THREE.WebGLCubeRenderTarget(this.size,{type:THREE.HalfFloatType,generateMipmaps:false}); this.cam=new THREE.CubeCamera(.08,60,this.rt); this.cam.update(r,new THREE.Scene()); this.blank=this.pm.fromCubemap(this.rt.texture).texture; },
  of(r){ return r.env||this.blank; },
  bake(g){ const eye=SHARED.uEyeC.value.clone(); SHARED.uEyeC.value.setRGB(0,0,0); for(const r of ROOMS){ r.level=1; } for(const r of ROOMS) g.fillRoom(r); const dust=g.dust.visible, sky=g.skyMesh.visible; g.dust.visible=g.skyMesh.visible=false; for(const l of LAMPS) l.share=1;
    for(const r of ROOMS){ g.fillRoom(r); const set=new Set([r]); for(const o of r.doors) if(!o.front) set.add(ROOM[o.a===r.id?o.b:o.a]); Sight.show(set); this.cam.position.copy(r.probe||(r.probe=new THREE.Vector3(r.cx,r.y0+1.5,r.cz))); if(r.id==='stairs') this.cam.position.set(11.8,.2,4); this.cam.update(g.r,g.scene); r.env=this.pm.fromCubemap(this.rt.texture).texture; }
    for(const r of ROOMS) for(const m of r.mats||[]) m.envMap=r.env; g.dust.visible=dust; g.skyMesh.visible=sky; SHARED.uEyeC.value.copy(eye); this.rt.dispose(); this.pm.dispose(); },
  dim(r,k){ const v=Math.round(k*100)/100; if(r.envI===v) return; r.envI=v; if(r.mats) for(const m of r.mats) m.envMapIntensity=v; } };
