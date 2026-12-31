/* Orbital Guardian · view.js
   Load order 9. Camera framing, bloom, the per-frame visual update (labels, rings, buildings, overlay),
   the ground-track map and the Deep Watch radar. */
/* ================= camera (always frames the planet in the free space between sheets) ================= */
let yaw=.6,pitch=.36,dist=190,zoomMul=1,focusMul=1,camGoal=null,focus=null,offY=0,insetTop=70,insetBot=90;const camT=V(0,0,0),ORIGIN=V(0,0,0),rc=new THREE.Raycaster();
function setFocus(p){focus=p||null;focusMul=1}
function measure(){const vh=view.clientHeight,hb=$('hud').getBoundingClientRect().bottom+6;let top=hb;if(mapOpen){const r=$('mapSheet').getBoundingClientRect(),cw=view.clientWidth/2;if(r.right>cw-240&&r.left<cw+240)top=Math.max(top,r.bottom+6)}const b=$('bottom').getBoundingClientRect(),bot=Math.max(0,vh-b.top+6);
 {const t=$('tut');if(S.train&&t.offsetHeight&&innerWidth<700&&!drOpen)top=Math.max(top,t.getBoundingClientRect().bottom+6)}
 if(Math.abs(top-insetTop)>.5||Math.abs(bot-insetBot)>.5){insetTop=top;insetBot=bot;const st=document.documentElement.style;st.setProperty('--top',top+'px');st.setProperty('--bot',bot+'px')}
 const hv=hb+'px';if(measure.hb!==hv){measure.hb=hv;document.documentElement.style.setProperty('--hudb',hv)}}
function placeCam(rdt){const w=view.clientWidth,h=view.clientHeight,freeH=Math.max(140,h-insetTop-insetBot),asp=w/h,k=1-Math.pow(.03,rdt);
 const tanH=Math.tan(25*D2R),E=focus?4:16.5,fit=E/(tanH*Math.min(freeH/h,asp)),goal=S.started?(focus?Math.max(5,fit)*focusMul:fit*zoomMul):fit*2.6;
 dist+=(goal-dist)*k;camT.lerp(focus?focus.pos:ORIGIN,focus?Math.min(1,rdt*10):k);offY+=((insetTop-insetBot)/2-offY)*Math.min(1,rdt*8);
 /* keep the near plane well in front of the camera when zoomed out: phones and the bloom pass use a coarse depth buffer, and with near at .1
    the molten core (8 units inside the crust) bled through the planet as an orange ring */
 camera.near=clamp((dist-30)*.3,.1,40);
 camera.setViewOffset(w,h,0,-offY,w,h);
 camera.position.set(dist*Math.cos(pitch)*Math.sin(yaw),dist*Math.sin(pitch),dist*Math.cos(pitch)*Math.cos(yaw)).add(camT);
 if(S.shake>.05&&!RM)camera.position.add(V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(S.shake*.08));camera.lookAt(camT)}
/* ================= bloom ================= */
let composer=null,fxOn=store.get('fx',true);
try{if(THREE.EffectComposer&&THREE.UnrealBloomPass&&THREE.RenderPass){composer=new THREE.EffectComposer(renderer);composer.addPass(new THREE.RenderPass(scene,camera));composer.addPass(new THREE.UnrealBloomPass(new THREE.Vector2(512,512),.75,.45,.8))}}catch(e){composer=null}
function resize(){const w=view.clientWidth,h=view.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();if(composer)composer.setSize(w,h);htmlCache.map=null}
/* ================= per-frame visuals + labels ================= */
const LBL=$('labels'),lpool=[];let lused=0;const _c=V(0,0,0);
function label(pos,html,cls,surface){const c=camera.position;if(surface){if(_c.copy(pos).normalize().dot(_t.copy(c).sub(pos))<0)return}else{const d=pos.clone().sub(c),t=-c.dot(d)/d.lengthSq();if(t>0&&t<1&&c.clone().addScaledVector(d,t).length()<R)return}
 const v=pos.clone().project(camera);if(v.z>1||Math.abs(v.x)>1.1||Math.abs(v.y)>1.1)return;const el=lpool[lused]||(lpool[lused]=LBL.appendChild(document.createElement('div')));lused++;
 el.style.transform=`translate(${((v.x+1)/2*view.clientWidth).toFixed(1)}px,${((1-v.y)/2*view.clientHeight).toFixed(1)}px) translate(-50%,-140%)`;if(el._h!==html){el.innerHTML=html;el._h=html}if(el._c!==cls){el.className='lb '+cls;el._c=cls}el.style.display=''}
let ovSig='',ovT=0;
function visuals(rdt){const p=S.sel,wp=p&&p.kind!=='arr',now=performance.now()/1000;
 flushSurface();if(cityDirty)buildCities();bldVisuals(rdt,now);
 {const sig=S.place+'|'+(hoverCell&&hoverCell.idx)+'|'+S.gsel+'|'+S.blds.length+'|'+S.cities.length;if(sig!==ovSig||((S.place||S.gsel!=null)&&now-ovT>.5)){ovSig=sig;ovT=now;paintOverlay()}}
 atmo.material.uniforms.sv.value.copy(SUN).transformDirection(camera.matrixWorldInverse);lMat.uniforms.sun.value.copy(ldir(SUN));if(lightsDirty)updLights();
 for(const q of S.pl){q.body.material.emissive.setHex(q===p?0x2a4466:0);q.gl.material.opacity=q===p?.95:.45;q.lights.forEach((l,i)=>l.material.opacity=Math.sin(now*3+q.id+i*1.7)>.55?1:.12);
  if(q.modG)for(const m of q.modG.children)for(const c of m.children){if(c.userData.spin)c.rotation.x+=rdt*2.4;if(c.userData.spinZ)c.rotation.z+=rdt*(q.cd.some(v=>v>0)?22:3)}}
 ring.visible=foot.visible=tether.visible=!!p;ghostRing.visible=!!(p&&p.draft);
 if(p){const a=p.pos.clone().normalize(),h=halfR(p.rf),e1=a.clone().cross(Math.abs(a.y)<.9?V(0,1,0):V(1,0,0)).normalize(),e2=a.clone().cross(e1),fa=foot.geometry.attributes.position.array;
  foot.visible=wp;for(let i=0;i<=64;i++){const f=i/64*TAU,v=a.clone().multiplyScalar(Math.cos(h)).addScaledVector(e1,Math.sin(h)*Math.cos(f)).addScaledVector(e2,Math.sin(h)*Math.sin(f)).multiplyScalar(R*1.04);fa[i*3]=v.x;fa[i*3+1]=v.y;fa[i*3+2]=v.z}foot.geometry.attributes.position.needsUpdate=true;
  const sp=a.clone().multiplyScalar(R*1.04);tether.geometry.attributes.position.array.set([p.pos.x,p.pos.y,p.pos.z,sp.x,sp.y,sp.z]);tether.geometry.attributes.position.needsUpdate=true;
  const ra=ring.geometry.attributes.position.array;for(let i=0;i<=96;i++)ra.set(orbitXYZ(p.rf,p.inc,p.node,i/96*TAU),i*3);ring.geometry.attributes.position.needsUpdate=true;
  if(p.draft){const ga=ghostRing.geometry.attributes.position.array;for(let i=0;i<=96;i++)ga.set(orbitXYZ(LR[p.draft.layer],p.draft.inc,p.node,i/96*TAU),i*3);ghostRing.geometry.attributes.position.needsUpdate=true}}
 {const up=wp?p.slots.filter(s=>MODS[s].range):[];if(wp&&droneCap(p))up.push('drone');rangeGlow.visible=up.length>0;if(up.length){rangeGlow.position.copy(p.pos);rangeGlow.scale.setScalar(Math.max(...up.map(s=>MODS[s].range))*RK())}}
 {const L=S.pl.filter(q=>q.slots.includes('link')),la=linkGeo.attributes.position.array;let v=0;if(L.length>=2)for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length&&v<298;j++){la.set([L[i].pos.x,L[i].pos.y,L[i].pos.z,L[j].pos.x,L[j].pos.y,L[j].pos.z],v*3);v+=2}linkGeo.setDrawRange(0,v);linkGeo.attributes.position.needsUpdate=true;linkLines.material.opacity=S.linkOn?.5+.2*Math.sin(now*3):.12}
 comMark.position.copy(IMW).normalize().multiplyScalar(R*1.7);comMark.visible=IM.length()>.01;comMark.rotation.y+=rdt*2;
 const danger=S.ast.some(a=>a.size>=3)?.35+.25*Math.sin(now*5):0;S.hurtP*=Math.pow(.2,rdt);$('vig').style.opacity=RM?Math.min(.5,S.hurtP):Math.max(danger,Math.min(.8,S.hurtP));
 lused=0;
 for(const q of S.pl)label(q.pos,`#${q.id}`,q===p?'sel':'pl',false);
 for(const h of S.thr)if(h.seen)label(wdir(h.c).multiplyScalar(R*1.4),`<span style="color:${hex(h.col)}">${h.k} ${Math.ceil(sec(h.t))}s</span>`,'th',true);
 for(const pr of S.preds)if(pr.a.size>1)label(pr.hit.pos.clone().multiplyScalar(1.02),`☄ ${pr.a.size===3?'PLANET-KILLER ':''}${sec(pr.hit.t).toFixed(0)}s`,'rk',true);
 for(const a of S.ast)if(a.k==='mother')label(a.pos.clone().add(a.pos.clone().normalize().multiplyScalar(2)),`MOTHERSHIP<i class="hb" style="width:${(a.hp/a.hp0*100).toFixed(0)}%"></i>`,'ms',false);
 if(IM.length()>.01)label(comMark.position.clone(),'<span style="color:#ffd24a">◆ heavy side</span>','pl',false);
 for(const ct of S.cities)if(ct.lvl>=4||S.gsel===ct.cell.idx)label(wdir(ct.cell).multiplyScalar(R*1.07),esc(ct.name),'ct',true);
 if(S.place&&hoverCell){const ok=canPlace(S.place,hoverCell);label(wdir(hoverCell).multiplyScalar(R*1.08),`${BLD[S.place].ic} ${ok?BLD[S.place].n:'Can\'t build here'}`,ok?'pv':'pv no',true)}
 for(let i=lused;i<lpool.length;i++)lpool[i].style.display='none'}
/* ================= ground-track map ================= */
const MAP=$('map'),mx=MAP.getContext('2d'),GW=120,GH=60,grid=new Int16Array(GW*GH),gdir=new Float32Array(GW*GH*3);
const base=document.createElement('canvas');base.width=GW;base.height=GH;const bctx=base.getContext('2d'),bimg=bctx.createImageData(GW,GH);
for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){const lat=Math.PI/2-(y+.5)/GH*Math.PI,lon=-Math.PI+(x+.5)/GW*TAU,dx=Math.cos(lat)*Math.cos(lon),dy=Math.sin(lat),dz=Math.cos(lat)*Math.sin(lon),i=y*GW+x;let b=-2,bi=0;
 for(const c of cells){const d=c.dir.x*dx+c.dir.y*dy+c.dir.z*dz;if(d>b){b=d;bi=c.idx}}grid[i]=bi;gdir[i*3]=dx;gdir[i*3+1]=dy;gdir[i*3+2]=dz}
let MWp=320,MHp=160;const mX=lon=>(lon+Math.PI)/TAU*MWp,mY=lat=>(Math.PI/2-lat)/Math.PI*MHp,ll=s=>[Math.atan2(s[2],s[0]),Math.asin(clamp(s[1],-1,1))];
function mapPath(o,T,n){const pts=[];for(let i=0;i<=n;i++){const t=i/n*T,[lo,la]=ll(subAt(o,t));pts.push([mX(lo),mY(la),t])}return pts}
function stroke(pts){mx.beginPath();let px=null;for(const[x,y]of pts){if(px===null||Math.abs(x-px)>MWp/2)mx.moveTo(x,y);else mx.lineTo(x,y);px=x}mx.stroke()}
function drawMap(){if(!mapOpen)return;const dpr=Math.min(2,devicePixelRatio||1),w=MAP.clientWidth;if(!w)return;MWp=w;MHp=w/2;if(MAP.width!==Math.round(w*dpr)){MAP.width=Math.round(w*dpr);MAP.height=Math.round(MHp*dpr)}
 const a=planet.rotation.y,ca=Math.cos(a),sa=Math.sin(a),sx=SUN.x*ca-SUN.z*sa,sy=SUN.y,sz=SUN.x*sa+SUN.z*ca,D=bimg.data;
 for(let i=0;i<GW*GH;i++){const col=cellCol(cells[grid[i]]),l=gdir[i*3]*sx+gdir[i*3+1]*sy+gdir[i*3+2]*sz,k=l>0?.55+.45*l:.3;D[i*4]=col[0]*255*k;D[i*4+1]=col[1]*255*k;D[i*4+2]=col[2]*255*k;D[i*4+3]=255}
 bctx.putImageData(bimg,0,0);mx.setTransform(dpr,0,0,dpr,0,0);mx.imageSmoothingEnabled=true;mx.drawImage(base,0,0,MWp,MHp);
 mx.strokeStyle='#ffffff14';mx.lineWidth=1;for(const la of[-60,-30,0,30,60]){mx.beginPath();mx.moveTo(0,mY(la*D2R));mx.lineTo(MWp,mY(la*D2R));mx.stroke()}
 mx.lineCap='round';mx.lineJoin='round';mx.font=`600 ${MWp<340?9:10}px Chakra Petch, sans-serif`;const p=S.sel,ppr=MHp/Math.PI;
 for(const q of S.pl){if(q===p)continue;const o=orbitOf(q);mx.strokeStyle='#9fb4d855';mx.lineWidth=1;stroke(mapPath(o,12,30));const[lo,la]=ll(subAt(o,0));mx.fillStyle='#9fb4d8';mx.beginPath();mx.arc(mX(lo),mY(la),3,0,TAU);mx.fill();mx.fillText('#'+q.id,mX(lo)+5,mY(la)-4)}
 if(p){const o=orbitOf(p),T=lapT(o),pts=mapPath(o,T,180);
  if(p.kind!=='arr'){mx.strokeStyle='#5cd8ff22';mx.lineWidth=2*halfR(o.rf)*ppr;stroke(pts)}mx.strokeStyle='#5cd8ff';mx.lineWidth=1.6;stroke(pts);
  mx.fillStyle='#bff6ff';for(let t=5;t<T;t+=5){const[lo,la]=ll(subAt(o,t)),x=mX(lo),y=mY(la);mx.beginPath();mx.arc(x,y,2,0,TAU);mx.fill();if(t%10===0)mx.fillText(sec(t)+'s',x+4,y+10)}
  if(p.draft){const od=orbitOf(p,p.draft),dp=mapPath(od,lapT(od),180);mx.strokeStyle='#ffa24a22';mx.lineWidth=2*halfR(od.rf)*ppr;stroke(dp);mx.setLineDash([5,4]);mx.strokeStyle='#ffa24a';mx.lineWidth=1.6;stroke(dp);mx.setLineDash([])}
  const[lo,la]=ll(subAt(o,0));mx.strokeStyle='#fff';mx.lineWidth=1.5;mx.beginPath();mx.arc(mX(lo),mY(la),halfR(o.rf)*ppr,0,TAU);mx.stroke();mx.fillStyle='#fff';mx.beginPath();mx.arc(mX(lo),mY(la),4,0,TAU);mx.fill();mx.fillText('#'+p.id,mX(lo)+6,mY(la)-6)}
 for(const pr of S.preds){const[lo,la]=ll(ldir(pr.hit.pos.clone().normalize()).toArray()),x=mX(lo),y=mY(la),r=2+pr.a.size*2;mx.strokeStyle='#ff5a4a';mx.lineWidth=1.5;mx.beginPath();mx.moveTo(x-r,y-r);mx.lineTo(x+r,y+r);mx.moveTo(x+r,y-r);mx.lineTo(x-r,y+r);mx.stroke();if(pr.a.size>1){mx.fillStyle='#ff8a7a';mx.fillText(sec(pr.hit.t).toFixed(0)+'s',x+r+2,y+3)}}
 for(const a of S.ast)if(a.k==='mother'){const[lo,la]=ll(ldir(a.pos.clone().normalize()).toArray()),x=mX(lo),y=mY(la);mx.fillStyle='#7dff6b';mx.beginPath();mx.moveTo(x,y-7);mx.lineTo(x+7,y);mx.lineTo(x,y+7);mx.lineTo(x-7,y);mx.fill()}
 /* ground layer: shields as rings, buildings as icons, cities as gold dots */
 for(const b of S.blds){const x=mX(b.cell.lon),y=mY(b.cell.lat),B=BLD[b.k];if(b.k==='shield'&&b.on){mx.strokeStyle='#5cd8ff88';mx.lineWidth=1.2;mx.beginPath();mx.arc(x,y,B.rad*ppr,0,TAU);mx.stroke()}mx.fillStyle=b.on?B.col:'#ff5a4a';mx.textAlign='center';mx.fillText(B.ic,x,y+4);mx.textAlign='left'}
 for(const ct of S.cities){const x=mX(ct.cell.lon),y=mY(ct.cell.lat);mx.fillStyle='#ffd27a';mx.strokeStyle='#05070d';mx.lineWidth=1;mx.beginPath();mx.arc(x,y,1.2+ct.lvl*.9,0,TAU);mx.fill();mx.stroke()}
 if(S.gsel!=null){const c=cells[S.gsel];mx.strokeStyle='#5cd8ff';mx.lineWidth=1.5;mx.strokeRect(mX(c.lon)-5,mY(c.lat)-5,10,10)}
 for(const h of S.thr){if(!h.seen)continue;const x=mX(h.c.lon),y=mY(h.c.lat),c=hex(h.col);
  if(p&&p.draft&&p.draft.tgt===h.id){mx.strokeStyle='#ffa24a';mx.lineWidth=2;mx.beginPath();mx.arc(x,y,12,0,TAU);mx.stroke()}
  mx.fillStyle=c;mx.beginPath();mx.arc(x,y,4.5,0,TAU);mx.fill();mx.strokeStyle=c;mx.lineWidth=2.5;mx.beginPath();mx.arc(x,y,8,-Math.PI/2,-Math.PI/2+TAU*h.t/h.T);mx.stroke();mx.fillStyle='#fff';mx.fillText(Math.ceil(sec(h.t))+'s',x+10,y+4)}}
MAP.addEventListener('pointerdown',e=>{const r=MAP.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let hit=null;for(const h of S.thr)if(h.seen&&Math.hypot(mX(h.c.lon)-x,mY(h.c.lat)-y)<14)hit=h;
 if(hit){lookAt(wdir(hit.c));return}const lon=x/MWp*TAU-Math.PI,lat=Math.PI/2-y/MHp*Math.PI;lookAt(V(Math.cos(lat)*Math.cos(lon),Math.sin(lat),Math.cos(lat)*Math.sin(lon)).applyQuaternion(planet.quaternion))});
function lookAt(d){setFocus(null);camGoal={yaw:Math.atan2(d.x,d.z),pitch:clamp(Math.asin(d.y),-1.3,1.3)}}
/* ================= Deep Watch radar ================= */
function drawRadar(){if(drOpen!=='deep')return;const cv=$('radar'),w=cv.clientWidth;if(!w)return;const dpr=Math.min(2,devicePixelRatio||1),h=w*.8;if(cv.width!==Math.round(w*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr)}
 const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);const cx=w/2,cy=h/2,Rm=Math.min(cx,cy)-16,MAXY=13,rOf=e=>Math.min(1,yrs(e)/MAXY)*Rm,now=performance.now()/1000;
 for(const[lo,hi,col,name]of[[0,3,'92,200,255','Inner system'],[3,8,'255,180,80','Saturn belt'],[8,13,'180,140,255','Oort cloud']]){g.beginPath();g.arc(cx,cy,rOf(hi*YEAR),0,TAU);g.arc(cx,cy,rOf(lo*YEAR),0,TAU,true);g.fillStyle=`rgba(${col},.06)`;g.fill();g.strokeStyle=`rgba(${col},.35)`;g.lineWidth=1;g.beginPath();g.arc(cx,cy,rOf(hi*YEAR),0,TAU);g.stroke();g.fillStyle=`rgba(${col},.8)`;g.font='600 10px Chakra Petch, sans-serif';g.textAlign='center';g.fillText(name,cx,cy-rOf(hi*YEAR)+12)}
 {const sx=cx+Math.cos(-.6)*rOf(5.5*YEAR),sy=cy+Math.sin(-.6)*rOf(5.5*YEAR);g.fillStyle='#d9b77a';g.beginPath();g.arc(sx,sy,4,0,TAU);g.fill();g.strokeStyle='#d9b77a';g.beginPath();g.ellipse(sx,sy,8,2.5,-.3,0,TAU);g.stroke()}
 const sw=now*1.3%TAU,gr=g.createConicGradient?g.createConicGradient(sw-.6,cx,cy):null;if(gr){gr.addColorStop(0,'rgba(92,216,255,0)');gr.addColorStop(.09,'rgba(92,216,255,.18)');gr.addColorStop(.1,'rgba(92,216,255,0)');g.fillStyle=gr;g.beginPath();g.arc(cx,cy,Rm,0,TAU);g.fill()}
 g.fillStyle='#4ab0ff';g.beginPath();g.arc(cx,cy,5,0,TAU);g.fill();g.strokeStyle='#4ab0ff55';g.beginPath();g.arc(cx,cy,9,0,TAU);g.stroke();
 g.textAlign='left';for(const o of S.deep){const D=DEEP[o.type],r=rOf(o.eta),x=cx+Math.cos(o.ang)*r,y=cy+Math.sin(o.ang)*r;g.setLineDash([2,4]);g.strokeStyle=D.col+'66';g.beginPath();g.moveTo(x,y);g.lineTo(cx,cy);g.stroke();g.setLineDash([]);
  if(o.type==='wand'){const pr=.5+.5*Math.sin(now*3);g.fillStyle=D.col+'33';g.beginPath();g.arc(x,y,9+o.mass*1.4+pr*3,0,TAU);g.fill()}g.fillStyle=D.col;g.beginPath();g.arc(x,y,o.type==='shard'?3:o.type==='wand'?4+o.mass*.8:5,0,TAU);g.fill();if(o.ping>0){g.strokeStyle=D.col;g.globalAlpha=o.ping;g.beginPath();g.arc(x,y,5+(1-o.ping)*16,0,TAU);g.stroke();g.globalAlpha=1;o.ping-=.02}
  g.fillStyle='#e2ebff';g.font='600 10px Chakra Petch, sans-serif';g.fillText(`${yrs(o.eta).toFixed(1)}y`,x+(o.type==='wand'?12+o.mass*1.4:7),y+3)}
 for(const f of radarFx.slice()){f.t-=.016;const r=rOf(f.o.eta),x=cx+Math.cos(f.o.ang)*r,y=cy+Math.sin(f.o.ang)*r,k=1-f.t/1.2;g.strokeStyle=f.ok?'#6be08f':'#ff6b5c';g.lineWidth=2;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+(x-cx)*Math.min(1,k*2),cy+(y-cy)*Math.min(1,k*2));g.stroke();if(k>.5){g.globalAlpha=1-k;g.beginPath();g.arc(x,y,(k-.5)*40,0,TAU);g.stroke();g.globalAlpha=1}g.lineWidth=1;if(f.t<=0)radarFx.splice(radarFx.indexOf(f),1)}}
