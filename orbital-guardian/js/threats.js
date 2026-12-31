/* Orbital Guardian · threats.js
   Load order 4. Everything that attacks: rocks and comets, alien flocks, the mothership, surface threats
   (riots, outbreaks, rogue AI, megastorms), impact damage, rock path prediction, target picking, missiles and drones. */
/* ================= rocks, aliens, mothership ================= */
const rockMats=[null,MM(0xb9a68c),MM(0xc9925a,0x1a0c00),MM(0xd0584a,0x661410)];rockMats.forEach(m=>m&&(m.flatShading=true));
const cometMat=new THREE.MeshPhongMaterial({color:0xcfe8ff,emissive:0x2a5a8a,flatShading:true,shininess:80});
const ironMat=new THREE.MeshPhongMaterial({color:0x7c8798,emissive:0x0c1018,flatShading:true,shininess:110,specular:0xcfd8e8});
const rockGeo=[0,1,2,3].map(sz=>[0,1].map(()=>{const g=new THREE.IcosahedronGeometry(.3+sz*.35,1),p=g.attributes.position,sd=rnd(0,9);for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=Math.hypot(x,y,z),k=1+.24*Math.sin(x/r*5.1+sd)*Math.cos(y/r*4.3+sd*.7)+.1*Math.sin(z/r*7+sd);p.setXYZ(i,x*k,y*k,z*k)}g.computeVertexNormals();return g}));
function addRock(pos,vel,size,comet,iron){const o=new THREE.Mesh(pick(rockGeo[size]),comet?cometMat:iron?ironMat:rockMats[size]);if(size===3)o.add(glow(0xff4030,5.5,.75));if(comet)o.add(glow(0x9fd8ff,3.2,.65));scene.add(o);o.position.copy(pos);const a={k:'rock',pos,vel,size,hp:iron?4:1,obj:o,hitT:null,comet:!!comet,iron:!!iron,spin:V(rnd(-1,1),rnd(-1,1),rnd(-1,1))};S.ast.push(a);return a}
function rockFrom(dir,size,comet,spread,iron){const d=(dir?dir.clone().add(rndDir().multiplyScalar(spread||.25)).normalize():rndDir()),pos=d.multiplyScalar(SPAWN_D),v=V(rnd(-3,3),rnd(-3,3),rnd(-3,3)).sub(pos).normalize().multiplyScalar(rnd(5,8)/(.6+size*.4)*(comet?1.6:1));
 const a=addRock(pos,v,size,comet,iron);if(size===3){log('Planet-killer detected!');flash('⚠ PLANET-KILLER INBOUND','var(--bad)');sfx('alarm')}return a}
const alienGeo=new THREE.OctahedronGeometry(.5,0),alienMat=new THREE.MeshPhongMaterial({color:0x2f7a24,emissive:0x2a8a1a,shininess:90,specular:0xaaffaa});
function addAlien(pos,dive){const g=new THREE.Group(),m=new THREE.Mesh(alienGeo,alienMat);m.scale.set(.55,.3,1);g.add(m,glow(dive?0xffb040:0x7dff6b,2.4,.7));g.position.copy(pos);scene.add(g);const a={k:'alien',pos,vel:V(0,0,0),size:1,hp:S.t<34*YEAR?2:S.t<44*YEAR?3:4,obj:g,hitT:null,dive};S.ast.push(a);return a}
function spawnAlien(dir){const n=3+Math.floor(S.t/64+Math.max(0,S.pl.length-5)*1.2),d=dir?dir.clone():rndDir();log('Alien flock inbound ('+n+').');flash('Alien flock inbound: they hunt your platforms','#7dff6b');sfx('warn');if(!S.ms.alien){S.ms.alien=1;chron('First alien flock entered orbit.','bad')}
 for(let i=0;i<n;i++)addAlien(d.clone().multiplyScalar(SPAWN_D).add(rndDir().multiplyScalar(3)),Math.random()<.3)}
function spawnMother(dir){const g=new THREE.Group(),spin=new THREE.Group();g.add(spin);
 const hullM=new THREE.MeshPhongMaterial({color:0x4a5a4a,shininess:80,specular:0x99ff99,emissive:0x0a1a0a});const disc=new THREE.Mesh(new THREE.SphereGeometry(2.2,32,12),hullM);disc.scale.set(1,.28,1);spin.add(disc);
 const dome=new THREE.Mesh(new THREE.SphereGeometry(.9,20,10,0,TAU,0,Math.PI/2),new THREE.MeshPhongMaterial({color:0x7dff6b,emissive:0x2a7a1a,transparent:true,opacity:.85,shininess:120}));dome.position.y=.35;spin.add(dome);
 const rg=new THREE.Mesh(new THREE.TorusGeometry(2.25,.09,8,48),new THREE.MeshBasicMaterial({color:0x7dff6b}));rg.rotation.x=Math.PI/2;spin.add(rg);
 for(let i=0;i<12;i++){const l=new THREE.Mesh(new THREE.SphereGeometry(.1,6,4),new THREE.MeshBasicMaterial({color:i%2?0xffb040:0x7dff6b})),an=i/12*TAU;l.position.set(Math.cos(an)*1.9,-.25,Math.sin(an)*1.9);spin.add(l)}
 const under=glow(0x7dff6b,7,.55);under.position.y=-.7;g.add(under);
 const d=dir?dir.clone().normalize():rndDir();g.position.copy(d.multiplyScalar(72));scene.add(g);
 S.ast.push({k:'mother',pos:g.position.clone(),vel:V(0,0,0),size:4,hp:18,hp0:18,obj:g,spin,hitT:null,spawnT:6,beamT:12});
 flash('☠ MOTHERSHIP ENTERING ORBIT','#7dff6b');sfx('alarm');log('A mothership has arrived.');chron('An alien mothership entered Earth orbit.','bad')}
function motherUpdate(a,dt){const L=a.pos.length();let want;
 if(L>24)want=a.pos.clone().normalize().multiplyScalar(-3.4);
 else{const tan=V(0,1,0).cross(a.pos);if(tan.lengthSq()<.01)tan.set(1,0,0);want=tan.normalize().multiplyScalar(2.6).addScaledVector(a.pos.clone().normalize(),(22-L)*.8)}
 a.vel.lerp(want,Math.min(1,dt*1.5));a.pos.addScaledVector(a.vel,dt);a.obj.position.copy(a.pos);a.obj.quaternion.setFromUnitVectors(V(0,1,0),a.pos.clone().normalize());a.spin.rotation.y+=dt*.9;
 if(Math.random()<dt*25){const r=rndDir();r.y*=.2;puff(a.pos.clone().addScaledVector(r.normalize(),2.2),[.3,1,.4],.8,.6)}
 a.spawnT-=dt;if(a.spawnT<=0&&L<40){a.spawnT=9;for(let i=0;i<2;i++)addAlien(a.pos.clone().add(rndDir().multiplyScalar(2.5)),Math.random()<.4);sfx('warn')}
 a.beamT-=dt;if(a.beamT<=0&&L<30){a.beamT=10;const n=a.pos.clone().normalize(),s=n.clone().multiplyScalar(R),sh=shieldAt(ldir(n),2);
  if(sh){addBeam(a.pos,s.clone().multiplyScalar(1.09),0x7dff6b,1.6,.45);shieldHit(sh,2,s.clone().multiplyScalar(1.09));flash('⛨ A shield dome blocked the harvest beam','#5cd8ff');return}
  addBeam(a.pos,s,0x7dff6b,1.6,.45);damage(ldir(n),.13,2,'alien');explode(s,0x7dff6b,1.3);addShock(s,0x7dff6b,4);hurt(.35,'Mothership harvest beam','alien',ldir(n));flash('The mothership is harvesting the surface','#7dff6b')}}
function rmAst(a){scene.remove(a.obj);const i=S.ast.indexOf(a);if(i>=0)S.ast.splice(i,1)}
/* ================= surface threats ================= */
/* threats pick targets that make sense: riots break out in cities, outbreaks where people are, rogue AIs go after infrastructure */
const wpick=(a,w)=>{let t=0;for(const x of a)t+=w(x);let r=Math.random()*t;for(const x of a){r-=w(x);if(r<=0)return x}return a[a.length-1]};
function spawnThr(o){const l=cells.filter(live);if(!l.length)return;const yr=S.t/YEAR,rift=!o&&riftSpot();let ki=o?o.ki:rift?4:Math.floor(Math.random()*Math.min(4,1+yr/3.5));if(!o&&!rift){if(ki!==2&&yr>7&&Math.random()<(S.mod.aiK-1)*.25)ki=2;else if(ki!==0&&Math.random()<(S.mod.riotK-1)*.25)ki=0}const k=KINDS[ki];let c;
 if(o)c=cells[o.ci];else if(rift)c=rift;else if(ki===0&&S.cities.some(x=>live(x.cell))&&Math.random()<.5)c=wpick(S.cities.filter(x=>live(x.cell)),x=>Math.sqrt(x.cell.pop)+1).cell;else if(ki===1)c=wpick(l,x=>Math.sqrt(x.pop)+.5);else if(ki===2&&S.blds.length&&Math.random()<.5)c=pick(S.blds).cell;else c=pick(l);if(!c)c=pick(l);
 const T=o?o.T:(yr<6?36:yr<14?30:yr<30?26:24)*S.mod.thr*(ki===1&&medAt(c.dir)?1.6:1);
 const m=new THREE.Group(),rg=new THREE.Mesh(new THREE.RingGeometry(.6,.9,32),new THREE.MeshBasicMaterial({color:k[1],side:THREE.DoubleSide,transparent:true,depthWrite:false}));m.add(rg);
 const pil=new THREE.Mesh(new THREE.CylinderGeometry(.05,.11,3.4,6,1,true),new THREE.MeshBasicMaterial({color:k[1],transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false}));pil.rotation.x=Math.PI/2;pil.position.z=1.7;m.add(pil);
 m.position.copy(c.dir).multiplyScalar(surfR(terrain(c.dir))+R*.012);m.quaternion.setFromUnitVectors(V(0,0,1),c.dir);m.visible=!!(o&&o.seen);planet.add(m);
 S.thr.push({id:S.tid++,c,t:o?o.t:T,T,ki,k:k[0],col:k[1],type:k[2],counter:k[3],m,rg,seen:!!(o&&o.seen),miss:'',st:null,clean:false,sn:0})}
function rmThr(h){planet.remove(h.m);const i=S.thr.indexOf(h);if(i>=0)S.thr.splice(i,1);for(const p of S.pl)if(p.draft&&p.draft.tgt===h.id)p.draft.tgt=null}
function impact(a){const n=a.pos.clone().normalize(),ld=ldir(n),hf=a.shd?.55:1,r=[0,.1,.3,.7][a.size]*hf,k=damage(ld,r,1,'impact'),s=n.clone().multiplyScalar(R*1.04);
 if(!RM)S.shake=Math.max(S.shake,a.size*5);explode(s,0xffb450,a.size*.9+.4);burst(s,[.45,.35,.25],a.size*14,a.size*2.5,1.6,1.4,.8);if(a.size>1)addShock(a.pos,0xffb450,a.size*3);sfx(a.size>2?'big':'boom');
 if(a.size===3){chron('A planet-killer struck Earth.','bad');S.ms.pkHit=(S.ms.pkHit||0)+1}if(a.wv===1&&S.vis)S.vis.hit++;if(a.wv>=3&&S.wake)S.wake.hit++;
 if(a.size===1&&!k)hurt(.03,'','impact',ld);else hurt([0,.2,1.6,6][a.size]*hf,['','Small impact','Crater impact','PLANET-KILLER strike'][a.size],'impact',ld)}
/* rock trajectory prediction (with centre-of-mass pull) */
const PM=40,predGeo=new THREE.BufferGeometry();predGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(PM*30*2*3),3));predGeo.setAttribute('color',new THREE.BufferAttribute(new Float32Array(PM*30*2*3),3));
const predLines=new THREE.LineSegments(predGeo,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));predLines.frustumCulled=false;scene.add(predLines);
const markPool=[];function marker(i){if(!markPool[i]){const m=new THREE.Mesh(new THREE.RingGeometry(.45,.7,4),new THREE.MeshBasicMaterial({color:0xff5040,side:THREE.DoubleSide,transparent:true,depthWrite:false}));scene.add(m);markPool[i]=m}return markPool[i]}
function predictRocks(){const pa=predGeo.attributes.position.array,ca=predGeo.attributes.color.array;let v=0,mk=0;S.preds=[];
 for(const a of S.ast){if(a.k!=='rock')continue;a.hitT=null;const p=a.pos.clone(),vel=a.vel.clone(),dt=.1,path=[p.clone()];let hit=null;
  for(let t=dt;t<=15;t+=dt){vel.addScaledVector(IMW,IM_PULL*dt);p.addScaledVector(vel,dt);if(Math.round(t/dt)%5===0)path.push(p.clone());if(p.length()<=R){hit={t,pos:p.clone().setLength(R*1.01)};path.push(p.clone());break}}
  if(!hit)continue;a.hitT=hit.t;S.preds.push({a,hit});const col=a.size===3?[1,.25,.2]:a.size===2?[.9,.45,.2]:[.45,.3,.25];
  for(let i=0;i<path.length-1&&v<PM*30*2-2;i++){const f=1-i/path.length;for(const q of[path[i],path[i+1]]){pa[v*3]=q.x;pa[v*3+1]=q.y;pa[v*3+2]=q.z;ca[v*3]=col[0]*f;ca[v*3+1]=col[1]*f;ca[v*3+2]=col[2]*f;v++}}
  if(a.size>1&&mk<20){const m=marker(mk++);m.visible=true;m.position.copy(hit.pos);m.quaternion.setFromUnitVectors(V(0,0,1),hit.pos.clone().normalize());m.scale.setScalar(a.size*.8)}}
 for(let i=mk;i<markPool.length;i++)markPool[i].visible=false;predGeo.setDrawRange(0,v);predGeo.attributes.position.needsUpdate=predGeo.attributes.color.needsUpdate=true}
/* ================= targeting & damage ================= */
function tScore(a){if(a.drill)return null;if(S.mod.ignoreSmall&&a.k==='rock'&&a.size===1)return null;let s=(a.hitT!=null||a.dive?500:0)+(a.k==='mother'?420:a.k==='alien'?260:a.size*80)-2*a.pos.length();if(S.mod.pkFirst&&(a.size>=3))s+=900;return s}
function pickTarget(pos,rg){let b=null,bs=-1e9;for(const a of S.ast){if(a.pos.distanceTo(pos)>rg)continue;const s=tScore(a);if(s!==null&&s>bs){bs=s;b=a}}return b}
function pickTargets(pos,rg,n){return S.ast.filter(a=>a.pos.distanceTo(pos)<=rg&&tScore(a)!==null).sort((x,y)=>tScore(y)-tScore(x)).slice(0,n)}
/* salvage is worth less every year after the twentieth: there is so much of it. Late in a run the money has to come from cities */
const glut=()=>1-.75*late(S.t/YEAR);
function hitAst(a,dmg,src){if(!S.ast.includes(a))return false;a.hp-=dmg;
 if(a.hp>0){burst(a.pos,a.k==='rock'?[1,.75,.45]:[.5,1,.45],a.k==='mother'?8:3,a.k==='mother'?6:3,.35,.4);return false}
 rmAst(a);if(a.k==='rock'&&a.size>=3){if(!RM)S.slow=1.3;chron('Shot down a planet-killer.','ok');S.ms.pkDown=(S.ms.pkDown||0)+1}if(a.wv===1&&S.vis)S.vis.down++;if(a.wv===3&&S.wake)S.wake.down++;
 if(a.k==='mother'){S.cr+=220*glut();explode(a.pos,0x7dff6b,4.5);explode(a.pos,0xffffff,2);sfx('big');if(!RM)S.shake=12;flash('✓ Mothership destroyed','var(--ok)');chron('Destroyed an alien mothership.','ok');return true}
 S.cr+=(a.k==='alien'?40:5*a.size+(a.iron?10:0))*glut();explode(a.pos,a.k==='alien'?0x7dff6b:a.comet?0x9fd8ff:0xffb070,a.k==='alien'?.9:a.size*.7+.4);sfx('boom',140);
 if(a.k==='rock'&&a.size>1&&src!=='lance'){const ax=a.vel.clone().cross(rndDir()).normalize();for(const sg of[-1,1]){const r=addRock(a.pos.clone(),a.vel.clone().applyAxisAngle(ax,sg*.35),a.size-1,a.comet);if(a.wv)r.wv=a.wv>=3?4:2}}
 return true}
/* ================= missiles & drones ================= */
const misGeo=new THREE.CylinderGeometry(.05,.07,.5,6);misGeo.rotateX(Math.PI/2);const misMat=new THREE.MeshPhongMaterial({color:0xdddddd,emissive:0x552200});
function launchMissile(p,t,i){const o=new THREE.Mesh(misGeo,misMat);o.visible=false;o.add(glow(0xffa040,1.1,.9));scene.add(o);S.mis.push({p,t,obj:o,pos:p.pos.clone(),vel:p.pos.clone().normalize().multiplyScalar(5).add(rndDir().multiplyScalar(3)),life:5,delay:i*.15})}
function rmMis(m){scene.remove(m.obj);S.mis.splice(S.mis.indexOf(m),1)}
function misUpdate(dt){for(const m of S.mis.slice()){
 if(m.delay>0){m.delay-=dt;if(S.pl.includes(m.p))m.pos.copy(m.p.pos);if(m.delay<=0){m.obj.visible=true;sfx('missile',60);burst(m.pos,[1,.7,.4],5,2,.3,.5)}continue}
 if(!S.ast.includes(m.t))m.t=pickTarget(m.pos,30);m.life-=dt;
 if(!m.t||m.life<=0){rmMis(m);explode(m.pos,0xffa050,.35);continue}
 const to=m.t.pos.clone().sub(m.pos),d=to.length(),spd=Math.min(30,8+(5-m.life)*10);m.vel.lerp(to.multiplyScalar(spd/Math.max(d,.01)),Math.min(1,dt*4));m.pos.addScaledVector(m.vel,dt);if(m.pos.length()<R*1.1)m.pos.setLength(R*1.1);
 m.obj.position.copy(m.pos);m.obj.lookAt(_t.copy(m.pos).add(m.vel));puff(m.pos,[1,.6,.25],.75,.32,null,.15);if(Math.random()<.5)puff(m.pos,[.22,.2,.19],1.2,1.2,null,.2);
 if(d<.9){hitAst(m.t,1.25,'missile');rmMis(m);explode(m.pos,0xffa050,.7)}}}
const droneGeo=new THREE.ConeGeometry(.12,.42,5);droneGeo.rotateX(Math.PI/2);const droneMat=new THREE.MeshPhongMaterial({color:0xcfe8ff,emissive:0x2a8070});
function spawnDrone(p){const o=new THREE.Mesh(droneGeo,droneMat);o.add(glow(0x8affd0,1,.85));o.position.copy(p.pos);scene.add(o);p.drones.push({pos:p.pos.clone(),vel:V(0,0,0),ang:rnd(0,TAU),cd:0,obj:o,tg:null});burst(p.pos,[.5,1,.85],5,2,.4,.4)}
function killDrone(p,d,boom){scene.remove(d.obj);p.drones.splice(p.drones.indexOf(d),1);if(boom)explode(d.pos,0x8affd0,.45)}
function droneStep(p,dt){const cap=droneCap(p);while(p.drones.length>cap)killDrone(p,p.drones[p.drones.length-1],false);if(p.drones.length<cap){p.droneT-=dt;if(p.droneT<=0){spawnDrone(p);p.droneT=5}}
 const rg=DRONE_RANGE*RK();
 for(const d of p.drones.slice()){d.cd-=dt;d.ang+=dt*1.7;let tg=d.tg;if(!tg||!S.ast.includes(tg)||tg.pos.distanceTo(p.pos)>rg)tg=d.tg=pickTarget(p.pos,rg);let want;
  if(tg){const to=tg.pos.clone().sub(d.pos),dist=to.length();if(dist>3.2)want=to.normalize().multiplyScalar(13);else{want=to.clone().cross(d.pos).normalize().multiplyScalar(8)}
   if(dist<5&&d.cd<=0){d.cd=.6*S.mod.cd;addBeam(d.pos,tg.pos,0x8affd0,.12,.03);sfx('drone',70);hitAst(tg,.34,'drone')}}
  else{want=p.pos.clone().add(V(Math.cos(d.ang),Math.sin(d.ang*.7)*.6,Math.sin(d.ang)).multiplyScalar(2.4)).sub(d.pos).multiplyScalar(3);if(want.length()>14)want.setLength(14)}
  d.vel.lerp(want,Math.min(1,dt*4));d.pos.addScaledVector(d.vel,dt);if(d.pos.length()<R*1.12)d.pos.setLength(R*1.12);d.obj.position.copy(d.pos);if(d.vel.lengthSq()>.01)d.obj.lookAt(_t.copy(d.pos).add(d.vel));
  if(Math.random()<dt*12)puff(d.pos,[.35,.9,.8],.35,.3,null,.1);
  for(const a of S.ast)if(a.k==='alien'&&a.pos.distanceTo(d.pos)<.8){hitAst(a,1,'drone');killDrone(p,d,true);break}}}
function killPlat(p){explode(p.pos,HGLOW[p.hull],3);explode(p.pos,0xffffff,1.4);addShock(p.pos,0xff8050,3);sfx('big');for(const d of p.drones.slice())killDrone(p,d,true);scene.remove(p.obj);S.pl.splice(S.pl.indexOf(p),1);S.hist.lost++;
 if(S.sel===p){S.sel=S.pl[0]||null;pickSlot=-1}if(focus===p)setFocus(null);log(HULLS[p.hull].n+' #'+p.id+' lost.');flash(HULLS[p.hull].n+' #'+p.id+' destroyed','var(--bad)');chron(`Lost ${HULLS[p.hull].n} #${p.id}.`,'bad')}
