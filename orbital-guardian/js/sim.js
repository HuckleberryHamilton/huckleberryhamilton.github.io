/* Orbital Guardian · sim.js
   Load order 6. The fixed-step simulation (step), Deep Watch long-range objects, crisis directive cards,
   and the end-of-run screens. Pending events in S.pend are plain data so they survive a save. */
/* ================= simulation step ================= */
/* how far into the hard years we are: 0 until year 20, 1 at year 50 and after */
const late=yr=>clamp((yr-20)/30,0,1);
function fireCd(p,i,base){let c=base*S.mod.cd*(p.upl?.7:1);if(p.slots[i]==='split')c*=S.mod.splitCd;if(p.slots[i]==='rod')c*=S.mod.rodCd;p.cd[i]=c;if(S.mod.jam&&Math.random()<S.mod.jam){p.cd[i]=8;burst(p.pos,[1,.6,.2],10,3,.5,.5);if(p===S.sel)flash(`#${p.id} ${MODS[p.slots[i]].sh} jammed`,'var(--warn)')}}
function step(dt){calcMod();const M=S.mod;
 S.t+=dt;S.cr+=dt*income();if(M.drain)hurt(M.drain*dt,'','policy');const yr=S.t/YEAR;if(S.train)trainTick(dt);
 planet.rotation.y+=ROT*dt;clouds.rotation.y+=dt*.012;planet.updateMatrixWorld();IMW=IM.clone().applyQuaternion(planet.quaternion);
 {const ln=S.pl.filter(q=>q.slots.includes('link')).length,on=ln>=3;S.linkN=ln;if(on!==S.linkOn){S.linkOn=on;flash(on?'◬ Triangulation net online: +15% strike cone, +25% weapon range':'◬ Triangulation net lost (needs 3 uplinks)',on?'var(--ok)':'var(--bad)');log(on?'Triangulation net online.':'Triangulation net offline.');if(on&&!S.ms.link){S.ms.link=1;chron('Triangulation net came online.','ok')}}}
 S.ast_t-=dt*M.rocks;if(S.ast_t<=0){const r=Math.random();let sz=1;if(yr>=22){const k=clamp((yr-22)/28,0,1);sz=r<.4-.2*k?1:r<.8-.15*k?2:3}else if(yr>=10)sz=r<.4?1:r<.8?2:3;else if(yr>=3)sz=r<.5?1:r<.88?2:3;else if(yr>=1)sz=r<.7?1:2;{const co=sz===2&&yr>=5&&Math.random()<.25;rockFrom(null,sz,co,undefined,sz>=2&&!co&&Math.random()<ironP(yr))}S.ast_t=Math.max(2.6-late(yr)*1.45,rnd(7,10)-yr*.35)}
 S.thr_t-=dt;if(S.thr_t<=0&&yr>2){spawnThr();S.thr_t=Math.max(7-late(yr)*4,rnd(15,21)-yr*.8)}
 S.alien_t-=dt;if(S.alien_t<=0&&yr>8){spawnAlien();S.alien_t=Math.max(14-late(yr)*6,rnd(30,45)-yr)}
 S.dir_t-=dt;if(S.dir_t<=0){S.dir_t=4*YEAR;S.offer=true}
 deepTick(dt);groundTick(dt);act2Tick(dt);
 S.sp-=dt;if(S.sp<=0){S.sp=8;if(!M.noSpread)for(const c of cells.filter(c=>c.s===3)){if(Math.random()>.55*M.spread)continue;const nb=cells.filter(o=>live(o)&&o.dir.dot(c.dir)>Math.cos(.2)&&!medAt(o.dir));if(nb.length){const o=pick(nb);cellDies(o,'spore',.25);o.s=3;updCell(o);hurt(.03,'','spore',o.dir)}}}
 if(M.selfHeal){S.healAcc+=M.selfHeal*dt;while(S.healAcc>=1){S.healAcc--;const sc=cells.filter(c=>c.s===1||c.s===2);if(sc.length){const c=pick(sc);c.s=0;updCell(c)}}}
 for(const p of S.pl.slice()){const H=HULLS[p.hull];
  p.th=(p.th+omegaO(p.rf,p.trim)*H.spd*comF(p.pos)*dt)%TAU;const t=LR[p.layer];let moving=false;
  if(Math.abs(p.rf-t)>.05){p.rf+=Math.sign(t-p.rf)*5*dt;moving=true}else p.rf=t;
  if(Math.abs(p.inc-p.incT)>.01){p.inc+=Math.sign(p.incT-p.inc)*.6*dt;moving=true}else p.inc=p.incT;
  p.fuel=Math.min(100,p.fuel+H.regen*M.fuel*dt);p.cd=p.cd.map(v=>Math.max(0,v-dt));
  p.pos=orbitPos(p,p.th);p.obj.position.copy(p.pos);orientPlat(p);
  if(moving&&Math.random()<dt*40){_t.copy(_y).multiplyScalar(-3);puff(p.pos,[.5,.75,1],.7,.5,_t,.6)}
  if(p.kind==='arr')continue;
  droneStep(p,dt);
  const pu=p.pos.clone().normalize(),cs=Math.cos(halfR(p.rf));
  p.slots.forEach((s,i)=>{
   if(s==='defl'){const rg=MODS.defl.range*RK()*(p.upl?1.15:1);let on=false;for(const a of S.ast){if(a.k!=='rock'||a.pos.distanceTo(p.pos)>rg)continue;const vn=a.vel.clone().normalize(),tc=-a.pos.dot(vn);if(tc<=0)continue;const cl=a.pos.clone().addScaledVector(vn,tc);
     if(cl.length()<R+2.5){const push=cl.length()>.05?cl.normalize():rndDir().cross(vn).normalize();a.vel.addScaledVector(push,DEFL_F*dt);on=true;if(p.cd[i]<=0)addBeam(p.pos,a.pos,0x8dff9b,.2,.04)}}
    if(on&&p.cd[i]<=0)p.cd[i]=.3;return}
   if(s==='drone'||s==='link'||p.cd[i]>0)return;
   if(s==='purge'){const sp=cells.filter(c=>c.s===3&&wdir(c).dot(pu)>cs);if(sp.length){const c0=sp.reduce((b,c)=>c.dir.dot(pu)>b.dir.dot(pu)?c:b),cn=Math.cos(.36);let n=0;for(const c of cells)if(c.s===3&&c.dir.dot(c0.dir)>cn){c.s=2;updCell(c);n++}
     const w=wdir(c0).multiplyScalar(R);fireCd(p,i,6);addBeam(p.pos,w,0xe0ff60,.8,.25);addShock(w,0xe0ff60,6);explode(w,0xe0ff60,1.6);S.cr+=n*2;sfx('zap');log('#'+p.id+' purged '+n+' infested patches.');flash('☢ Purged '+n+' infested patches','#e0ff60')}return}
   if(s==='heal'){{const rf=S.thr.find(h=>h.counter==='heal'&&wdir(h.c).dot(pu)>cs);if(rf){const w=wdir(rf.c).multiplyScalar(R);rmThr(rf);fireCd(p,i,3.5);addBeam(p.pos,w,0x9dff7a,.9,.12);burst(w,[.5,1,.4],18,2,1.2,.8);S.cr+=30;sfx('zap');log('Rift sealed by #'+p.id+'.');flash('✓ Rift sealed','var(--ok)');return}}if(M.heal<=0)return;const c=cells.find(c=>(c.s===1||c.s===2)&&wdir(c).dot(pu)>cs);if(c){c.s=5;updCell(c);setPop(c,Math.max(c.pop,.5*CAPK));fireCd(p,i,3.5/M.heal);const w=wdir(c).multiplyScalar(R);addBeam(p.pos,w,0x9dff7a,.7,.06);burst(w,[.5,1,.4],10,1.5,1,.6)}return}
   if(GROUND.has(s)){const fr=M.frenzy&&s==='rod';
    const cand=S.thr.filter(h=>wdir(h.c).dot(pu)>cs&&(h.counter===s||(s==='rod'&&(h.counter==='rod'||(!h.clean&&h.sn>1.2))))).sort((a,b)=>((a.counter===s?0:1)-(b.counter===s?0:1))||a.t-b.t),tg=cand[0];
    if(tg){const w=wdir(tg.c).multiplyScalar(R);rmThr(tg);fireCd(p,i,fr?.4:MODS[s].cd);addBeam(p.pos,w,MODS[s].col,.35,s==='rod'?.1:.07);explode(w,MODS[s].col,.9);sfx(s==='rod'?'rod':'zap');
     if(tg.counter===s){S.cr+=30;log(tg.k+' neutralised by #'+p.id+'.');flash('✓ '+tg.k+' neutralised','var(--ok)');if(fr){damage(tg.c.dir,.1,2,'crude');hurt(.1,'','crude',tg.c.dir)}}
     else{S.cr+=10;S.hist.crude++;damage(tg.c.dir,.14,2,'crude');hurt(.35,'','crude',tg.c.dir);log(tg.k+' stopped by a rod. The crude strike scorched the land; '+MODS[tg.counter].n+' would have been clean.')}return}
    if(s==='rod'){const sp=cells.find(c=>c.s===3&&wdir(c).dot(pu)>cs);if(sp){sp.s=2;updCell(sp);fireCd(p,i,2.2);addBeam(p.pos,wdir(sp).multiplyScalar(R),0xff7850,.25,.08);return}
     if(fr){const l=cells.filter(c=>live(c)&&wdir(c).dot(pu)>cs);if(l.length){const c=pick(l),w=wdir(c).multiplyScalar(R);damage(c.dir,.08,2,'crude');hurt(.04,'','crude',c.dir);addBeam(p.pos,w,0xff7850,.3,.1);explode(w,0xff7850,.7);fireCd(p,i,1.2)}}}
    return}
   if(s==='split'||s==='lance'||s==='pd'){const Md=MODS[s],tg=pickTarget(p.pos,Md.range*RK()*(p.upl?1.15:1));if(!tg)return;
    if(s==='pd'){fireCd(p,i,Md.cd);tracer(p.pos,tg.pos,[1,.85,.4]);hitAst(tg,.25,'pd');sfx('pd',45);return}
    if(s==='lance'){fireCd(p,i,Md.cd);addBeam(p.pos,tg.pos,Md.col,.45,.13);addFx(p.pos,.8,Md.col);sfx('laser');hitAst(tg,tg.k==='mother'?4:tg.iron?2:99,'lance');return}
    fireCd(p,i,Md.cd);addBeam(p.pos,tg.pos,Md.col,.22,.05);sfx('laser');hitAst(tg,1,'split');return}
   if(s==='missile'){const ts=pickTargets(p.pos,MODS.missile.range*RK()*(p.upl?1.15:1),4);if(!ts.length)return;fireCd(p,i,MODS.missile.cd);for(let k=0;k<4;k++)launchMissile(p,ts[k%ts.length],k)}})}
 misUpdate(dt);
 for(const a of S.ast.slice()){if(!S.ast.includes(a))continue;
  if(a.k==='mother'){motherUpdate(a,dt);continue}
  if(a.k==='alien'){let tp=null,td=1e9;for(const p of S.pl){const d=p.pos.distanceTo(a.pos);if(d<td){td=d;tp=p}}
   const want=V(0,0,0);if(a.dive&&a.pos.length()<56)want.copy(a.pos).negate().normalize().multiplyScalar(9);else if(tp)want.copy(tp.pos).sub(a.pos).normalize().multiplyScalar(6.5);
   const m=V(0,0,0),av=V(0,0,0),sep=V(0,0,0);let k=0;for(const o of S.ast){if(o===a||o.k!=='alien')continue;const d=o.pos.distanceTo(a.pos);if(d<12){k++;m.add(o.pos);av.add(o.vel);if(d<3&&d>0)sep.add(a.pos.clone().sub(o.pos).normalize())}}
   if(k)want.addScaledVector(m.divideScalar(k).sub(a.pos),.25).addScaledVector(av.divideScalar(k),.4).addScaledVector(sep,4);
   const L=want.length()||1;want.multiplyScalar(Math.min(L,a.dive?9:7)/L);a.vel.lerp(want,Math.min(1,dt*2));if(Math.random()<dt*14)puff(a.pos,a.dive?[1,.6,.2]:[.4,1,.35],.45,.4,null,.1)}
  else{a.vel.addScaledVector(IMW,IM_PULL*dt*(a.wv?WAND_PULL:1));const L=a.pos.length();if(a.comet&&Math.random()<dt*60)puff(a.pos,[.5,.75,1],1.1,1.1,a.vel.clone().multiplyScalar(-.15),.25);if(a.size===3&&Math.random()<dt*40)puff(a.pos,[1,.3,.15],1.6,.7,null,.4);if(L<R*1.6&&Math.random()<dt*60)puff(a.pos,[1,.55,.2],.5+a.size*.4,.5,null,.3)}
  a.pos.addScaledVector(a.vel,dt);a.obj.position.copy(a.pos);if(a.k==='alien')a.obj.lookAt(_t.copy(a.pos).add(a.vel));else{a.obj.rotation.x+=a.spin.x*dt;a.obj.rotation.y+=a.spin.y*dt}
  if(a.k!=='mother'&&!a.shd&&a.pos.length()<R*1.1){const sh=shieldAt(ldir(a.pos.clone().normalize()));if(sh){if(a.k==='rock'&&a.size>=3){a.shd=true;shieldHit(sh,sh.ch,a.pos.clone());flash('⛨ A shield broke the planet-killer\'s fall: it lands at half strength','#5cd8ff')}else{shieldHit(sh,a.k==='alien'?1:a.size,a.pos.clone());rmAst(a);S.cr+=a.k==='alien'?20:3;continue}}}
  let hit=false;for(const p of S.pl){if(a.pos.distanceTo(p.pos)<1.1){p.hp-=a.k==='alien'?1:a.size;hit=true;explode(p.pos,0xff5050,1);log(HULLS[p.hull].n+' #'+p.id+' hit!');sfx('hit');if(p.hp<=0)killPlat(p);break}}
  if(hit){rmAst(a);continue}
  if(a.pos.length()>130){rmAst(a);continue}
  if(a.pos.length()<=(a.k==='alien'?R*1.05:R)){rmAst(a);if(a.k==='alien'){const n=a.pos.clone().normalize(),s=n.clone().multiplyScalar(R*1.06);damage(ldir(n),.16,2,'alien');explode(s,0x7dff6b,1.6);addShock(a.pos,0x7dff6b,5);if(!RM)S.shake=Math.max(S.shake,6);sfx('boom');flash('👾 Alien ship crashed into the surface','#7dff6b');hurt(.35,'Alien ship crashed','alien',ldir(n))}else impact(a)}}
 const arr=S.pl.some(q=>q.kind==='arr');
 for(const h of S.thr.slice()){h.t-=dt;if(h.seen)h.sn+=dt;const wd=wdir(h.c);
  for(const q of S.pl){if(!covers(q,wd))continue;const i=q.slots.findIndex(s=>s===h.counter||s==='rod');if(i<0)h.miss='#'+q.id+' flew over it with no '+MODS[h.counter].n+' or Kinetic Rod fitted';else if(q.cd[i]>0)h.miss='#'+q.id+' flew over it while reloading'}
  if(!h.seen&&(arr||M.reveal||h.t<=h.T*.55||S.pl.some(q=>covers(q,wd)))){h.seen=true;h.m.visible=true;log(h.k+' detected. Needs '+MODS[h.counter].n+' (or a rod).');if(S.autoP)S.paused=true;flash('⚠ '+h.k+' detected: '+sec(h.t).toFixed(0)+'s');sfx('warn')}
  h.rg.scale.setScalar(1+.2*Math.sin(S.t*6));h.rg.material.opacity=h.t<6?.5+.5*Math.sin(S.t*14):1;
  if(h.t<=0){rmThr(h);const why=h.miss||(h.st&&h.st.best?'nearest pass was #'+h.st.best.id+' at '+sec(h.st.best.e).toFixed(0)+'s, too late':'no armed platform passed over it in time');
   const w=wd.clone().multiplyScalar(R);explode(w,h.col,1.4);addShock(w,h.col,4);
   if(h.type===3){riftOpens(h)}else if(h.type===2){if(live(h.c))cellDies(h.c,'threat',.3);h.c.s=3;updCell(h.c);hurt(1.4,h.k+' spreading','threat',h.c.dir)}else{damage(h.c.dir,.22,2,'threat');h.c.s=2;updCell(h.c);hurt(1.4,h.k+' devastated a region','threat',h.c.dir)}
   log('Why: '+why+'.');flash('✕ '+h.k+' hit: '+why,'var(--bad)');if(!RM)S.shake=8;sfx('boom')}}
 S.beams=S.beams.filter(b=>{b.t-=dt;const f=Math.max(0,b.t/b.T);b.m.material.opacity=f;b.m.scale.x=b.m.scale.z=b.W*(.35+.65*f);if(b.t<=0){scene.remove(b.m);b.m.material.dispose();return false}return true});
 S.fx=S.fx.filter(f=>{f.r+=dt*10;f.s.scale.setScalar(f.r);f.s.material.opacity=Math.max(0,1-f.r/f.m);if(f.r>=f.m){scene.remove(f.s);f.s.material.dispose();return false}return true});
 S.shake*=Math.pow(.02,dt);
 for(const th of[75,50,25,10])if(S.surv<th&&!S.ms['s'+th]){S.ms['s'+th]=1;chron(`Survival fell below ${th}%.`,'bad')}
 if(S.train)return;
 if(!S.won&&S.surv>0&&!S.paused&&winReady()){if(S.act<2)offerStay();else holdEnd(WIN_YEAR)}
 if((S.floorAll?S.surv:S.popT/P0*100)<=S.floor||!cells.some(live))end()}
const CITYPAY=[0,.02,.05,.09,.14];
/* credits per unit of time: a base share of the world's economy plus what its cities pay. Bigger cities pay more. */
function income(){let c=0;for(const x of S.cities)c+=CITYPAY[x.lvl];return S.mod.income*(1.6*(.4+.6*clamp(S.popT/P0,0,1.2))+c)}
function holdEnd(y){S.won=true;S.paused=true;chron(`Held the sky for ${y} years. ${fmtPop(S.popT+S.off)} people survive (${S.surv.toFixed(0)}%).`,'ok');clearSave();best(y);winEnding(y)}
/* ================= Deep Watch: tomorrow's problems ================= */
const DEEP={pk:{n:'Rogue planetoid',ic:'●',col:'#ff6b5c',strike:260,frag:140,arr:'a planet-killer and two big rocks'},swarm:{n:'Comet swarm',ic:'☄',col:'#9fd8ff',strike:180,frag:100,arr:'eight fast comets'},armada:{n:'Alien armada',ic:'◆',col:'#7dff6b',strike:340,frag:0,arr:'two alien flocks and a mothership'},shard:{n:'Debris shard',ic:'•',col:'#ffb070',strike:110,frag:0,arr:'two rocks'}};
const zone=eta=>yrs(eta)>8?'Oort cloud':yrs(eta)>3?'Saturn belt':'Inner system';
const strikeP=o=>{if(S.mod.strikeSure)return 1;const y=yrs(o.eta);return clamp((y>8?.9:y>3?.75:.55)+S.mod.strike,0,.97)};
function spawnDeep(type,eta,ang){const o={id:S.did++,type,eta,eta0:eta,ang:ang??rnd(0,TAU),ping:1};S.deep.push(o);return o}
function deepTick(dt){S.deep_t-=dt;wandTick(dt);
 if(S.deep_t<=0&&S.deep.filter(o=>o.type!=='wand'&&o.type!=='wake').length<(S.act<2?4:6)){const yr=S.t/YEAR,ty=yr>8&&Math.random()<.45+.15*late(yr)?'armada':Math.random()<.55?'pk':'swarm',eta=rnd(8.5,12)*YEAR,o=spawnDeep(ty,eta);
  flash(`☄ Deep Watch: ${DEEP[ty].n.toLowerCase()} detected in the Oort cloud, ${yrs(eta).toFixed(1)} years out`,'#9fd8ff');sfx('warn');log(`${DEEP[ty].n} detected (ETA ${yrs(eta).toFixed(1)} y).`);chron(`Detected a ${DEEP[ty].n.toLowerCase()} in the Oort cloud, ${yrs(eta).toFixed(0)} years out.`);S.deep_t=rnd(4.5,6.5)*(1-late(yr)*.4)*YEAR}
 for(const o of S.deep.slice()){const z0=zone(o.eta);o.eta-=dt;if(z0!==zone(o.eta)&&o.eta>0){flash(`☄ ${DEEP[o.type].n} has entered the ${zone(o.eta)}`,'#9fd8ff');o.ping=1}if(o.eta<=0){S.deep.splice(S.deep.indexOf(o),1);arrive(o)}}
 for(const e of S.pend.slice())if(S.t>=e.at){S.pend.splice(S.pend.indexOf(e),1);runPend(e)}}
/* pending events are plain data (not closures) so a save can hold them */
function runPend(e){const d=V(...e.d);if(e.k==='rock'){const a=rockFrom(d,e.sz,e.cm,e.sp,e.ir);if(e.wv){a.wv=e.wv;wandAim(a)}}else if(e.k==='alien')spawnAlien(d);else if(e.k==='mother')spawnMother(d);
 else if(e.k==='plantboom'){const w=d.clone().applyQuaternion(planet.quaternion).multiplyScalar(R);explode(w,0xffe066,2.2);addShock(w,0xffe066,5);sfx('big');damage(d,.13,2,'impact');hurt(.3,'Fusion plant meltdown','impact',d)}}
function arrive(o){const D=DEEP[o.type],dir=o.dir?V(...o.dir):rndDir(),at=(d,k,sz,cm,sp,wv,ir)=>S.pend.push({at:S.t+d,k,d:dir.toArray(),sz,cm,sp,wv,ir});
 if(o.type==='wand'){sfx('alarm');wandArrive(o,at);return}
 if(o.type==='wake'){sfx('alarm');wakeArrive(o,at);return}
 flash(`⚠ ${D.n} has reached Earth orbit`,'var(--bad)');sfx('alarm');log(`${D.n} arrived: ${D.arr}.`);chron(`${D.n} reached Earth orbit.`,'bad');
 if(o.type==='pk'){at(0,'rock',3);at(2,'rock',2);at(3.5,'rock',2)}
 else if(o.type==='swarm'){for(let i=0;i<8;i++)at(i*1.2,'rock',i%3?2:1,i%3!==0,.35)}
 else if(o.type==='armada'){at(0,'alien');at(5,'alien');at(8,'mother')}
 else{at(0,'rock',2);at(1.5,'rock',1)}}
function strikeDeep(id){const o=S.deep.find(x=>x.id==id);if(!o)return;if(o.type==='wand')return strikeWand(o);if(o.type==='wake')return strikeWake(o);const D=DEEP[o.type],sc=strikeCost(o);if(S.cr<sc)return;S.cr-=sc;S.deep.splice(S.deep.indexOf(o),1);radarFx.push({o,t:1.2,ok:null});
 if(Math.random()<strikeP(o)){radarFx[radarFx.length-1].ok=true;flash(`✓ Deep strike destroyed the ${D.n.toLowerCase()}`,'var(--ok)');chron(`Deep strike destroyed a ${D.n.toLowerCase()} in the ${zone(o.eta)}.`,'ok');sfx('big')}
 else{S.hist.fail++;radarFx[radarFx.length-1].ok=false;const n=o.type==='shard'?1:2;for(let i=0;i<n;i++)spawnDeep('shard',o.eta*rnd(.45,.7),o.ang+rnd(-.4,.4));flash(`✕ Deep strike failed: the ${D.n.toLowerCase()} broke apart and the debris is coming in faster`,'var(--bad)');chron(`A deep strike failed in the ${zone(o.eta)}. The ${D.n.toLowerCase()} broke apart and the debris came in faster.`,'bad');sfx('hit')}}
function fragDeep(id){const o=S.deep.find(x=>x.id==id);if(!o)return;const D=DEEP[o.type],fc=fragCost(o);if(!D.frag||S.cr<fc)return;S.cr-=fc;S.hist.frag++;S.deep.splice(S.deep.indexOf(o),1);const ks=o.type==='pk'?[.8,1,1.25,1.5]:[.85,1.1,1.4];ks.forEach((k,i)=>spawnDeep('shard',o.eta*k,o.ang+(i-1.5)*.18));
 flash(`Fragmented the ${D.n.toLowerCase()} into ${ks.length} shards on staggered courses`,'#9fd8ff');chron(`Fragmented a ${D.n.toLowerCase()} into ${ks.length} smaller shards.`);sfx('zap')}
const radarFx=[];
/* ================= Crisis directives ================= */
const CARDS=[
 {id:'wfree',f:'OC',n:'Weapons Free',fl:'Safety interlocks disabled across the fleet.',g:['All weapons reload twice as fast'],b:['Modules can jam and go offline for 8s'],dur:4,mod:m=>{m.cd*=.5;m.jam=.04}},
 {id:'ksat',f:'OC',n:'Kinetic Saturation',fl:'Every rod in orbit, all at once.',g:['Rods fire almost nonstop at any threat in reach'],b:['Every strike scorches land, and idle rods hit the ground anyway'],dur:2,mod:m=>{m.frenzy=true}},
 {id:'hold',f:'OC',n:'Hold Fire',fl:'Conserve ammunition for what matters.',g:['All weapons reload 25% faster'],b:['Small rocks are ignored and slip through'],dur:5,mod:m=>{m.cd*=.75;m.ignoreSmall=true}},
 {id:'reserves',f:'OC',n:'Burn the Reserves',fl:'Emergency propellant reserves released.',g:['Fuel regenerates 3× faster'],b:['Survival drains slowly while active'],dur:4,mod:m=>{m.fuel*=3;m.drain+=.012}},
 {id:'fleet',f:'OC',n:'Emergency Fleet',fl:'Mothballed hulls pressed back into service.',g:['A free Sentinel launches now, past the fleet cap'],b:['−2% survival: the shipyards were stripped'],dur:0,ok:()=>freeLayer(0)>=0,apply:()=>{S.extraCap++;addPlat('sentinel',freeLayer(0));hurt(2,'','policy')}},
 {id:'martial',f:'EC',n:'Martial Law',fl:'Curfews buy the response teams time.',g:['Surface threats take 50% longer to strike'],b:['Income halved'],dur:5,mod:m=>{m.thr*=1.5;m.income*=.5}},
 {id:'lasthope',f:'EC',n:'Last Hope Launch',fl:'Every rocket we have, filled with people.',g:['800 M people launched to safety (+10%)'],b:['Survival projects cost double, forever'],dur:0,apply:()=>{S.off+=P0*.1;S.projMul*=2}},
 {id:'ration',f:'EC',n:'Rationing',fl:'Everything not nailed down goes to orbit.',g:['Income +60%'],b:['Survival drains slowly while active'],dur:4,mod:m=>{m.income*=1.6;m.drain+=.01}},
 {id:'adapt',f:'SD',n:'Adaptive Targeting',fl:'New firmware: biggest threat first.',g:['Sky weapons lock planet-killers first','Splitters reload 40% faster'],b:['Costs 80 credits now'],dur:5,cost:80,mod:m=>{m.pkFirst=true;m.splitCd*=.6}},
 {id:'radar',f:'SD',n:'Deep Radar Calibration',fl:'Every dish on Earth turned skyward.',g:['All surface threats revealed instantly','Deep strikes +20% success'],b:['Income −15%'],dur:6,mod:m=>{m.reveal=true;m.strike+=.2;m.income*=.85}},
 {id:'proto',f:'SD',n:'Prototype Grant',fl:'The lab has something nearly ready.',g:['Unlock a module for free'],b:['Costs 60 credits now'],dur:0,cost:60,ok:()=>MORDER.some(m=>!S.unl.has(m)),prep:c=>{c.m=pick(MORDER.filter(m=>!S.unl.has(m)));c.g=[`Unlock ${MODS[c.m].n} for free`]},apply:c=>{S.unl.add(c.m);S.rq=S.rq.filter(r=>r.m!==c.m);chron(`Science Directorate delivered the ${MODS[c.m].n}.`)}},
 {id:'leave',f:'CA',n:'Leave Them Behind',fl:'The colony ships will not wait.',g:['480 M colonists saved off-world (+6%)'],b:['24 patches of Earth are abandoned to ruin'],dur:0,apply:()=>{const l=cells.filter(c=>c.s===0&&c.land&&!c.city&&!c.bld);for(let i=0;i<24&&l.length;i++){const c=l.splice(Math.floor(Math.random()*l.length),1)[0];setPop(c,0);c.s=2;updCell(c)}S.off+=P0*.06}},
 {id:'mining',f:'CA',n:'Mining Concession',fl:'Let the belt companies drag rocks closer.',g:['Income +70%'],b:['Rocks arrive 40% more often'],dur:5,mod:m=>{m.income*=1.7;m.rocks*=1.4}},
 {id:'intercept',f:'CA',n:'Intercept Now',fl:'Spend whatever it takes, out there, today.',g:['The nearest deep-space object is destroyed, guaranteed'],b:['Costs 200 credits now'],dur:0,cost:200,ok:()=>S.deep.some(o=>o.type!=='wand'&&o.type!=='wake'),apply:()=>{const o=S.deep.filter(o=>o.type!=='wand'&&o.type!=='wake').reduce((a,b)=>a.eta<b.eta?a:b);S.deep.splice(S.deep.indexOf(o),1);radarFx.push({o,t:1.2,ok:true});chron(`Intercept Now destroyed a ${DEEP[o.type].n.toLowerCase()}.`,'ok')}},
 {id:'cfrag',f:'CA',n:'Controlled Fragmentation',fl:'One catastrophe becomes four problems.',g:['The largest deep object splits into 4 shards on staggered timelines'],b:['More impacts arrive, spread over a longer span'],dur:0,ok:()=>S.deep.some(o=>o.type==='pk'||o.type==='swarm'),apply:()=>{S.hist.frag++;const o=S.deep.find(o=>o.type==='pk')||S.deep.find(o=>o.type==='swarm');S.deep.splice(S.deep.indexOf(o),1);[.7,1,1.3,1.6].forEach((k,i)=>spawnDeep('shard',o.eta*k,o.ang+(i-1.5)*.2))}},
 {id:'bioforge',f:'PI',n:'Green Bioforge',fl:'Engineered seed stock, released everywhere.',g:['Terraformers heal 3× faster','Scorched land slowly regrows by itself'],b:['Fuel regenerates 30% slower'],dur:5,mod:m=>{m.heal*=3;m.selfHeal+=.25;m.fuel*=.7}},
 {id:'skies',f:'PI',n:'Scorched Skies Protocol',fl:'Burn the spores before they burn us.',g:['Outbreaks cannot spread','Existing spore colonies burn off now'],b:['Terraforming disabled while active'],dur:6,apply:()=>{for(const c of cells)if(c.s===3){c.s=2;updCell(c)}},mod:m=>{m.noSpread=true;m.heal=0}},
 {id:'seedvault',f:'PI',n:'Seed Vault',fl:'Whatever happens, something will grow again.',g:['240 M people sheltered off-world (+3%)','Rebuilding scarred land costs half'],b:['Costs 120 credits now'],dur:6,cost:120,apply:()=>{S.off+=P0*.03},mod:m=>{m.rebuild*=.5}}];
function calcMod(){const m={...MOD0};S.active=S.active.filter(a=>{if(S.t>=a.until){log(a.c.n+' has expired.');flash(a.c.n+' has expired','var(--dim)');return false}return true});for(const a of S.active)a.c.mod&&a.c.mod(m);charterMods(m);act2Mods(m);S.mod=m}
function offerDirective(){S.offer=false;const avail=CARDS.filter(c=>!c.first&&(!c.ok||c.ok())&&(!c.cost||S.cr>=c.cost)&&!S.active.some(a=>a.c.id===c.id));
 const facs=[...new Set(avail.map(c=>c.f))].sort(()=>Math.random()-.5).slice(0,3);if(!facs.length)return;
 S.hand=dealCharter(facs.map(f=>{const c={...pick(avail.filter(x=>x.f===f))};c.prep&&c.prep(c);return c}));dealHand()}
function dealHand(){S.paused=true;sfx('card');
 {const f=S.hand[0].first===1;$('dkk').textContent=f?'Your first council':'Crisis directive · Year ';$('dyr').textContent=f?'':Math.floor(S.t/YEAR)+1;$('dirm').classList.toggle('first',f)}
 $('cards').innerHTML=S.hand.map((c,i)=>{const F=FAC[c.f];return`<button class="card${c.ch?' chr':''}" data-card="${i}" style="--fc:${F[1]}"><div class="fh"><span>${F[0]}${c.ch?' · Charter':''}</span><span>${c.ch?'Forever':c.dur?c.dur+' years':'Instant'}</span></div><span class="em" aria-hidden="true">${F[2]}</span><h3>${esc(c.n)}</h3><p class="fl">${esc(c.fl)}</p><ul>${c.g.map(x=>`<li class="g">${esc(x)}</li>`).join('')}${c.b.map(x=>`<li class="b">${esc(x)}</li>`).join('')}</ul>${c.ch?'<span class="cc">Offered once, because you keep backing them</span>':S.fac[c.f]?`<span class="cc">You have sided with them ${S.fac[c.f]}×${S.fac[c.f]===1&&!S.chart.includes(c.f)?' · once more and they will offer a charter':''}</span>`:''}</button>`}).join('');
 $('defer').disabled=!!S.deferred;$('defer').style.display=S.hand[0].first?'none':'';$('defer').textContent=S.deferred?'You deferred last time: the council wants an answer now':'Defer: the council will ask again in one year';
 $('dirm').classList.add('open')}
function takeCard(i){const c=S.hand&&S.hand[i];if(!c)return;S.deferred=0;if(c.cost)S.cr-=c.cost;if(c.apply)c.apply(c);if(c.ch)signCharter(c);if(c.dur)S.active.push({c,until:S.t+c.dur*YEAR});S.fac[c.f]=(S.fac[c.f]||0)+1;S.hist.card[c.id]=Math.floor(S.t/YEAR)+1;
 if(!c.ch)chron(`Sided with ${FAC[c.f][0]}: ${c.n}.`,'dir');log(`Directive: ${c.n} (${FAC[c.f][0]}).`);flash(`${FAC[c.f][0]}: ${c.n}`,FAC[c.f][1]);closeCards()}
function closeCards(){const f=S.hand&&S.hand[0].first;$('dirm').classList.remove('open');S.hand=null;S.paused=false;if(f){if(S.train)S.train.card=2;else yearOne()}calcMod();refresh()}
/* ================= end of run ================= */
function best(y){let b=store.get('best',0);if(y>b){b=y;store.set('best',y)}return b}
function runSummary(){const fs=Object.entries(S.fac).sort((a,b)=>b[1]-a[1]);return`ORBITAL GUARDIAN · ${S.endName?S.endName+' · ':''}${S.won?'Held':'Fell in'} year ${S.won?S.endY||WIN_YEAR:Math.floor(S.t/YEAR)+1} · ${fmtPop(S.popT+S.off)} survive (${S.surv.toFixed(0)}%) · ${S.cities.length} cities${fs.length?' · Mostly sided with '+FAC[fs[0][0]][0]:''}\n`+S.chron.map(e=>`Year ${e.y}: ${e.t}`).join('\n')}
function showOver(t,d,cont,extra){$('over').style.display='flex';$('ot').textContent=t;
 const e=Object.entries(S.loss).filter(x=>x[1]>=.1).sort((a,b)=>b[1]-a[1]),mx=e.length?e[0][1]:1;
 $('od').innerHTML=`<p>${esc(d)}</p>`+(extra||'')+(e.length?'<p style="margin-bottom:4px"><b>Where survival went</b></p>'+e.map(([k,v])=>`<div class="lrow"><span>${LOSSN[k]}</span><i style="width:${v/mx*100}%"></i><span class="tm">−${v.toFixed(1)}%</span></div>`).join(''):'')
  +`<p style="margin:14px 0 0"><b>Chronicle</b></p><ul class="chron">${S.chron.map(x=>`<li class="${x.tone}"><b>Y${x.y}</b>${esc(x.t)}</li>`).join('')}</ul>`;
 const ob=$('ob');ob.innerHTML='';const B=(txt,cls,fn)=>{const b=document.createElement('button');b.textContent=txt;if(cls)b.className=cls;b.onclick=fn;ob.appendChild(b);return b};
 if(cont)B('Keep defending','pri',()=>{$('over').style.display='none';S.paused=false});
 const cp=B('Copy run story','',()=>{const txt=runSummary();(navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>cp.textContent='Copied ✓').catch(()=>{const ta=document.createElement('textarea');ta.value=txt;ta.style.cssText='width:100%;height:140px;margin-top:8px';$('od').appendChild(ta);ta.select();cp.textContent='Select and copy below'})});
 B('New game',cont?'':'pri',()=>location.reload())}
function end(){if(S.over)return;S.over=true;clearSave();const y=S.t/YEAR;best(Math.floor(y));chron(`Earth fell after ${y.toFixed(1)} years.`,'bad');sfx('big');fallEnding(y)}
