/* Orbital Guardian · ground.js  (new in v2)
   Load order 5. The surface layer: population per cell, growing cities (Outpost → Megacity), casualties (hurt/damage),
   ground buildings and their 3D models, the power grid, shield domes, flak batteries, timed research sped up by labs,
   the year-end summary, and the placement overlay. Hooks into the sim through groundTick(), shieldAt() and medAt(). */
/* ================= ground: population, cities, buildings, power, research =================
   Survival is no longer an abstract bar. Every land cell holds people (millions), cities grow on healthy land,
   and what you build on the ground changes what a hit costs. S.surv = (people on Earth + off-world) / starting population. */
const P0=8000; /* starting population, millions */
Object.defineProperty(S,'surv',{get(){return(S.popT+S.off)/P0*100},enumerable:false});
const RURAL=[0,6,4,1.5,2.5,.8,.1],CITYCAP=[0,22,60,150,360],CLV=['','Outpost','Town','City','Megacity'],CTOWERS=[0,4,8,14,22];
let CAPK=1; /* scales capacities so the starting world holds exactly P0 */
const capOf=c=>(c.land&&live(c)?(RURAL[c.bio]+(c.city?CITYCAP[c.city.lvl]:0))*CAPK:0);
function setPop(c,v){v=Math.max(0,v);S.popT+=v-c.pop;c.pop=v}
const near=(ld,r)=>{const cs=Math.cos(r);return cells.filter(c=>c.dir.dot(ld)>=cs)};
/* ---- names: invented, never real places ---- */
const NA=['Nova','Port','New','San','Lake','Fort','Cape','North','Haven','Sol','Iron','Bright','Coral','Amber','Silver','Cedar','Vela','Orin','Kel','Tarn'],NB=['haven','reach','gate','ford','mere','vale','crest','harbor','fall','spire','point','field','wick','ridge','bay','hollow','stead','light','mark','watch'];
const cityName=()=>{for(let k=0;k<40;k++){const a=pick(NA),b=pick(NB),n=Math.random()<.4?a+' '+b[0].toUpperCase()+b.slice(1):a+b;if(!S.cities.some(c=>c.name===n))return n}return'Settlement '+S.cid};
/* ---- casualties ----
   hurt(n%, why, category, localDir): 60% of the toll falls on people near localDir (if given), the rest is spread
   world-wide (fallout, famine, panic). Bunkers cut the local share. Returns the % actually lost. */
function hurt(n,why,cat,ld){if(n<=0||S.popT<=0)return 0;if(S.train)n*=.1;let want=n/100*Math.max(P0,S.popT),lost=0;/* a fuller world has more to lose */
 if(ld){const loc=near(ld,.35).filter(c=>c.pop>0);let tot=0;for(const c of loc)tot+=c.pop;
  if(tot>0){const share=Math.min(want*.6,tot*.85);for(const c of loc){const k=share*c.pop/tot*(1-.6*bunkerAt(c.dir));setPop(c,c.pop-k);lost+=k}want-=share}}
 if(want>0&&S.popT>0){const f=Math.max(0,1-want/S.popT);for(const c of cells)if(c.pop>0){const nv=c.pop*f;lost+=c.pop-nv;S.popT+=nv-c.pop;c.pop=nv}}
 const pc=lost/P0*100;S.hurtP=Math.min(1,S.hurtP+pc*.22);if(cat)S.loss[cat]=(S.loss[cat]||0)+pc;if(pc>=1&&why)log(why+' (−'+fmtPop(lost)+')');lightsDirty=true;return pc}
/* cells that die lose their people: about half shelter or die, the rest flee to the nearest living city */
function cellDies(c,cat,frac){if(c.pop>0){const p=c.pop,die=p*(frac??.4)*(1-.6*bunkerAt(c.dir));setPop(c,0);const tgt=nearestCity(c.dir,.7);let flee=p-die,dead=die;
  if(tgt){const room=Math.max(0,capOf(tgt.cell)*1.3-tgt.cell.pop),mv=Math.min(flee,room);setPop(tgt.cell,tgt.cell.pop+mv);flee-=mv}dead+=flee;
  const pc=dead/P0*100;if(cat)S.loss[cat]=(S.loss[cat]||0)+pc;S.hurtP=Math.min(1,S.hurtP+pc*.22)}
 if(c.city)loseCity(c.city);if(c.bld)destroyBld(c.bld,true)}
function damage(ld,r,state,cat){let n=0,holes=0;const cs=Math.cos(r);for(const c of cells)if(c.s!==4&&c.dir.dot(ld)>=cs){const was=live(c);if(was||c.s===3)c.s=state;else{c.s=4;holes++}c.heat=state===1||c.s===4?1:state===2?.7:0;if(was)cellDies(c,cat||'impact');n++;updCell(c)}
 if(holes){hurt(.05*holes,'Crust blasted away ('+holes+' patches)','crust');S.shake=Math.max(S.shake,10);calcIM()}return n}
const fmtPop=m=>m>=1000?(m/1000).toFixed(2)+' B':m>=1?Math.round(m)+' M':(m*1000).toFixed(0)+' K';
/* ================= cities ================= */
function nearestCity(ld,maxA){let b=null,bd=Math.cos(maxA||4);for(const ct of S.cities){const d=ct.cell.dir.dot(ld);if(d>bd&&live(ct.cell)){bd=d;b=ct}}return b}
function addCity(c,lvl,name){const ct={id:S.cid++,name:name||cityName(),cell:c,lvl,born:S.t,up:S.t};c.city=ct;S.cities.push(ct);cityDirty=true;lightsDirty=true;return ct}
function loseCity(ct){const i=S.cities.indexOf(ct);if(i<0)return;S.cities.splice(i,1);ct.cell.city=null;cityDirty=true;
 if(ct.lvl>=2){flash(`✕ ${ct.name} (${CLV[ct.lvl]}) has been lost`,'var(--bad)');chron(`${ct.name}, a ${CLV[ct.lvl].toLowerCase()}, was lost.`,'bad')}log(`${CLV[ct.lvl]} ${ct.name} lost.`);S.yr0&&S.yr0.lost++}
function initWorld(){const L=cells.filter(c=>c.land&&!c.ice);
 for(const c of L)c.pop=RURAL[c.bio]*.85*(.7+.6*c.k);
 const coastal=c=>near(c.dir,.12).some(o=>!o.land),cand=L.filter(c=>c.bio>=1&&c.bio<=4).map(c=>({c,s:(coastal(c)?2.2:1)*RURAL[c.bio]*(1.3-Math.abs(c.lat)/1.6)*wr(.4,1)})).sort((a,b)=>b.s-a.s),pickd=[];
 for(const{c}of cand){if(pickd.length>=26)break;if(pickd.every(o=>o.dir.dot(c.dir)<Math.cos(.3)))pickd.push(c)}
 pickd.forEach((c,i)=>{const lvl=i<4?4:i<11?3:i<20?2:1;addCity(c,lvl);c.pop=(RURAL[c.bio]+CITYCAP[lvl])*.8});
 let tot=0;for(const c of cells)tot+=c.pop;CAPK=P0/tot/.92;for(const c of cells)c.pop*=P0/tot;S.popT=P0}
/* growth: logistic toward capacity, faster in cities; empty but healthy land is slowly resettled from its neighbours */
function growTick(dt){const y=dt/YEAR,grow=1-.5*late(S.t/YEAR);for(const c of cells){if(!c.land)continue;if(!live(c)){continue}const cap=capOf(c);if(cap<=0)continue;
 const g=(c.city?.05:.025)*grow;let p=c.pop;p+=p*g*(1-p/cap)*y+(p<cap*.3?.04*cap*y:0);if(p>cap*1.3)p-=(p-cap)*.3*y;setPop(c,p)}}
/* once a year: cities that are full and well supported level up; crowded countryside founds new outposts */
function cityYear(){for(const ct of S.cities){const c=ct.cell;if(ct.lvl>=4||S.t-ct.up<2*YEAR||c.pop<capOf(c)*.85)continue;const sup=near(c.dir,.22).filter(o=>live(o)&&o.land).length;
  if(sup>=3+ct.lvl){ct.lvl++;ct.up=S.t;cityDirty=true;S.yr0&&S.yr0.up.push(ct);if(ct.lvl>=3){flash(`▲ ${ct.name} grew into a ${CLV[ct.lvl]}`,'#ffd27a');chron(`${ct.name} grew into a ${CLV[ct.lvl].toLowerCase()}.`,'ok')}}}
 if(Math.random()<.55){const cs=cells.filter(c=>live(c)&&c.land&&!c.city&&!c.bld&&c.bio>=1&&c.bio<=4&&c.pop>capOf(c)*.8&&!S.cities.some(o=>o.cell.dir.dot(c.dir)>Math.cos(.3)));
  if(cs.length){const c=cs.reduce((a,b)=>b.pop>a.pop?b:a);const ct=addCity(c,1);log(`New outpost: ${ct.name}.`);S.yr0&&S.yr0.born++}}}
function expandCost(ct){return Math.round(110*Math.pow(ct.lvl,1.4))}
/* city lights: rural land shows a few, cities light every point and burn brighter with size */
function cellLight(c,i){if(!live(c)||c.pop<=0)return 0;if(c.city)return i<4+c.city.lvl*2?1+.3*c.city.lvl:0;return i<Math.round(c.pop/CAPK/1.4)?.85:0}
const medAt=ld=>bldOn('med').some(b=>b.cell.dir.dot(ld)>Math.cos(BLD.med.rad));
/* city skylines: one instanced mesh of towers, windows glow on the night side only */
const WIN=canvasTex(32,64,(g,w,h)=>{g.fillStyle='#0a0d14';g.fillRect(0,0,w,h);for(let y=3;y<h-2;y+=5)for(let x=3;x<w-2;x+=6)if(Math.random()<.55){g.fillStyle=Math.random()<.8?'#ffcf7a':'#bfe4ff';g.fillRect(x,y,3,2)}});
const NIGHT_U={value:SUN.clone()}; /* sun direction in world space, shared by every night-lit material */
const nightMat=(o)=>{const m=new THREE.MeshPhongMaterial(o);m.onBeforeCompile=sh=>{sh.uniforms.sunW=NIGHT_U;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform vec3 sunW;varying float vNight;').replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nvec3 wp0=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;\n#else\nvec3 wp0=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;\n#endif\nvNight=smoothstep(.15,-.25,dot(normalize(wp0),sunW));');
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vNight;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=(.08+vNight*1.3);')};return m};
const towerMat=nightMat({color:0x8d99ad,emissive:0xffd08a,emissiveMap:WIN,shininess:40,specular:0x334455});
const towers=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1).translate(0,.5,0),towerMat,1400);towers.count=0;towers.frustumCulled=false;planet.add(towers);
const roadGeo=new THREE.BufferGeometry();roadGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(4000*3),3));
const roads=new THREE.LineSegments(roadGeo,new THREE.ShaderMaterial({uniforms:{sunW:NIGHT_U},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
 vertexShader:'uniform vec3 sunW;varying float a;void main(){vec3 w=(modelMatrix*vec4(position,1.)).xyz;a=smoothstep(.1,-.3,dot(normalize(w),sunW));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying float a;void main(){gl_FragColor=vec4(vec3(1.,.7,.35)*a*.55,1.);}'}));roads.frustumCulled=false;planet.add(roads);
let cityDirty=true;const _q=new THREE.Quaternion(),_s=V(1,1,1),_mm=new THREE.Matrix4(),UPV=V(0,1,0);
function buildCities(){cityDirty=false;let n=0;
 for(const ct of S.cities){const c=ct.cell;let sd=ct.id*9301+49297;const r=()=>((sd=(sd*9301+49297)%233280)/233280);
  for(let i=0;i<CTOWERS[ct.lvl]&&n<towers.instanceMatrix.count;i++){const u=.18+.64*r(),v=.18+.64*r(),cen=i<3?.5:0;
   const p=c.cor[0].clone().lerp(c.cor[1],cen||u).lerp(c.cor[3].clone().lerp(c.cor[2],cen||u),cen||v).normalize();if(cen)p.add(V(r()-.5,r()-.5,r()-.5).multiplyScalar(.025)).normalize();
   const h=(.07+.07*ct.lvl)*(.45+r()*(i<3?1.4:.9)),w=.06+.05*r();_q.setFromUnitVectors(UPV,p);_mm.compose(p.clone().multiplyScalar(surfR(terrain(p))-.01),_q,_s.set(w,h,w));towers.setMatrixAt(n++,_mm)}}
 towers.count=n;towers.instanceMatrix.needsUpdate=true;
 const ra=roadGeo.attributes.position.array;let v=0;const done=new Set();
 for(const a of S.cities){const nb=S.cities.filter(b=>b!==a&&a.cell.dir.dot(b.cell.dir)>Math.cos(.6)).sort((x,y)=>y.cell.dir.dot(a.cell.dir)-x.cell.dir.dot(a.cell.dir)).slice(0,2);
  for(const b of nb){const key=Math.min(a.id,b.id)+'-'+Math.max(a.id,b.id);if(done.has(key))continue;done.add(key);
   for(let k=0;k<10&&v<3998;k++){for(const t of[k/10,(k+1)/10]){const p=a.cell.dir.clone().lerp(b.cell.dir,t).normalize().multiplyScalar(R*1.012);ra.set([p.x,p.y,p.z],v*3);v++}}}}
 roadGeo.setDrawRange(0,v);roadGeo.attributes.position.needsUpdate=true}
/* ================= buildings ================= */
const BLD={
 settle:{n:'Settlement',ic:'⌂',col:'#ffd27a',cost:120,pw:0,d:'Founds an Outpost here. Healthy, supported cities grow into Towns, Cities and Megacities'},
 plant:{n:'Fusion Plant',ic:'⚡',col:'#ffe066',cost:150,pw:-8,d:'+8 power for the grid. Explodes and scorches the area if destroyed'},
 battery:{n:'Defense Battery',ic:'⇡',col:'#ff9a50',cost:180,pw:2,range:10,cd:1.6,d:'Flak at rocks and aliens close overhead. Too weak to stop planet-killers'},
 shield:{n:'Shield Generator',ic:'⛨',col:'#5cd8ff',cost:320,pw:4,rad:.34,max:3,rech:7,d:'Dome over nearby land: absorbs impacts, crashes and harvest beams. A planet-killer breaks it but lands at half strength'},
 lab:{n:'Research Lab',ic:'⌬',col:'#b48cff',cost:200,pw:2,d:'Research runs 40% faster per lab and costs 5% less (up to 25%)'},
 port:{n:'Spaceport',ic:'⏶',col:'#8affd0',cost:240,pw:2,d:'Launches and repairs cost 15% less (up to 30%). Platforms passing overhead refuel 3× faster'},
 bunker:{n:'Bunker Network',ic:'▣',col:'#c9d3e8',cost:130,pw:0,rad:.24,d:'People nearby shelter: 60% fewer casualties from anything that lands in range'},
 med:{n:'Medical Center',ic:'✚',col:'#ff8aa0',cost:170,pw:1,rad:.4,cd:15,d:'Outbreaks cannot spread in range, infested land is cured, Outbreak threats take 60% longer'},
 weather:{n:'Weather Station',ic:'☂',col:'#96b4ff',cost:220,pw:3,rad:.45,cd:20,d:'Defuses a Megastorm in range every 20s'},
 uplink:{n:'Ground Uplink',ic:'◬',col:'#ffd24a',cost:230,pw:2,d:'Platforms flying over it reload 30% faster and reach 15% further'}};
const BORDER=['settle','plant','battery','shield','bunker','lab','port','med','weather','uplink'],BASE_PW=6;
const hexc=s=>parseInt(s.slice(1),16);
const bldOn=k=>S.blds.filter(b=>b.k===k&&b.on);
function bunkerAt(ld){return S.mod.dug||bldOn('bunker').some(b=>b.cell.dir.dot(ld)>Math.cos(BLD.bunker.rad))?1:0}
const domeMax=()=>BLD.shield.max+S.mod.dome;
function canPlace(k,c){if(!c||!c.land||c.ice||!live(c)||c.bld||c.city)return false;if(k==='settle')return!S.cities.some(o=>o.cell.dir.dot(c.dir)>Math.cos(.28));return true}
const bldCost=k=>BLD[k].cost;
function mkBld(k,c){const b={id:S.bid++,k,cell:c,on:true,ch:BLD[k].max||0,cd:0,rc:0,obj:null,hit:0};c.bld=b;S.blds.push(b);bldModel(b);calcPower();return b}
function placeBld(k,c,free){const B=BLD[k];if(!canPlace(k,c)||(!free&&S.cr<B.cost))return false;if(!free)S.cr-=B.cost;
 if(k==='settle'){const ct=addCity(c,1);setPop(c,Math.max(c.pop,4*CAPK));flash(`⌂ ${ct.name} founded`,'#ffd27a');log(`Founded ${ct.name}.`);if(!S.ms.settle){S.ms.settle=1;chron(`Founded ${ct.name}, the first new settlement.`,'ok')}return true}
 mkBld(k,c);
 burstAt(c,hexc(B.col),14);log(`${B.n} built.`);if(!S.ms['b'+k]){S.ms['b'+k]=1;chron(`Built the first ${B.n}.`,'ok')}return true}
function destroyBld(b,boom){const i=S.blds.indexOf(b);if(i<0)return;S.blds.splice(i,1);b.cell.bld=null;if(b.obj)planet.remove(b.obj);if(b.dome)planet.remove(b.dome);calcPower();
 if(boom){burstAt(b.cell,0xff8050,20);flash(`✕ ${BLD[b.k].n} destroyed`,'var(--bad)');log(`${BLD[b.k].n} destroyed.`);
  if(b.k==='plant'){const ld=b.cell.dir.clone();S.pend.push({at:S.t+.3,k:'plantboom',d:ld.toArray()})}}}
function burstAt(c,col,n){const w=wdir(c).multiplyScalar(R*1.02),cc=new THREE.Color(col);burst(w,[cc.r,cc.g,cc.b],n,2.5,.7,.6)}
/* power: production first, then buildings come online in the order they were built */
function calcPower(){let make=BASE_PW+S.cities.filter(c=>c.lvl>=4).length;for(const b of S.blds)if(BLD[b.k].pw<0)make-=BLD[b.k].pw;let use=0;
 for(const b of S.blds){const p=BLD[b.k].pw;if(p<=0){b.on=true;continue}if(use+p<=make){use+=p;b.on=true}else b.on=false}S.power={make,use,short:S.blds.some(b=>!b.on)}}
/* shields: returns the powered dome covering a planet-local direction, if any still has charge */
function shieldAt(ld,need){for(const b of bldOn('shield'))if(b.ch>=(need||1)-1e-6&&b.cell.dir.dot(ld)>Math.cos(BLD.shield.rad))return b;return null}
function shieldHit(b,cost,pos){b.ch=Math.max(0,b.ch-cost);b.hit=1;if(pos)explode(pos,0x5cd8ff,1.1);sfx('zap');if(b.ch<=0){flash('⛨ A shield dome collapsed. Recharging','var(--warn)')}}
const labN=()=>bldOn('lab').length,resSpeed=()=>1+.4*Math.pow(labN(),.85),resCost=m=>Math.round(MODS[m].cost*(1-.05*Math.min(5,labN()))),resTime=m=>6+MODS[m].cost/14;
const portK=()=>1-.15*Math.min(2,bldOn('port').length);
/* per-step ground simulation */
let gAcc=0,pwAcc=0;
function groundTick(dt){const M=S.mod;gAcc+=dt;pwAcc+=dt;
 if(gAcc>=.5){const g=gAcc;gAcc=0;growTick(g);for(const c of cells)if(c.heat>0){c.heat=Math.max(0,c.heat-g/(2.2*YEAR));updCell(c,false)}lightsDirty=true}
 if(pwAcc>=1){pwAcc=0;calcPower()}
 /* research */
 if(S.rq.length){const r=S.rq[0];r.t+=dt*resSpeed();if(r.t>=r.T){S.rq.shift();S.unl.add(r.m);flash(`⌬ ${MODS[r.m].n} research complete. Tap a module chip to fit it`,'var(--ac)');log(MODS[r.m].n+' researched.');sfx('buy')}}
 for(const b of S.blds){const B=BLD[b.k];b.hit=Math.max(0,b.hit-dt*2);if(!b.on)continue;b.cd-=dt;
  if(b.k==='shield'&&b.ch<domeMax()){b.rc+=dt;if(b.rc>=B.rech){b.rc=0;b.ch=Math.min(domeMax(),b.ch+1)}}
  else if(b.k==='battery'&&b.cd<=0){const wp=wdir(b.cell).multiplyScalar(R*1.04);let tg=null,bs=-1e9;for(const a of S.ast){if(a.k==='mother'||(a.k==='rock'&&a.size>=3)||a.pos.distanceTo(wp)>B.range)continue;const s=tScore(a);if(s!==null&&s>bs){bs=s;tg=a}}
   if(tg){b.cd=B.cd*M.cd;b.aim=tg.pos.clone();tracer(wp.clone().addScaledVector(wp.clone().normalize(),.4),tg.pos,[1,.7,.35]);tracer(wp.clone().addScaledVector(wp.clone().normalize(),.4),tg.pos.clone().add(rndDir().multiplyScalar(.4)),[1,.7,.35]);sfx('pd',60);hitAst(tg,.6,'flak')}}
  else if(b.k==='med'&&b.cd<=0){b.cd=B.cd;const c=near(b.cell.dir,B.rad).find(o=>o.s===3);if(c){c.s=0;updCell(c);burstAt(c,0xff8aa0,10)}}
  else if(b.k==='weather'&&b.cd<=0){const h=S.thr.find(h=>h.counter==='storm'&&h.c.dir.dot(b.cell.dir)>Math.cos(B.rad));if(h){b.cd=B.cd;rmThr(h);S.cr+=20;burstAt(h.c,0x96b4ff,16);flash('☂ Weather Station defused a Megastorm','var(--ok)');log('Megastorm defused by a Weather Station.')}}}
 /* platforms flying over uplinks / spaceports */
 const ups=bldOn('uplink'),ports=bldOn('port');for(const p of S.pl){const pu=ldir(p.pos.clone().normalize()),cs=Math.cos(halfR(p.rf));p.upl=ups.some(b=>b.cell.dir.dot(pu)>cs);p.port=ports.some(b=>b.cell.dir.dot(pu)>cs);if(p.port)p.fuel=Math.min(100,p.fuel+HULLS[p.hull].regen*2*M.fuel*dt)}
 /* year boundary */
 const yi=Math.floor(S.t/YEAR);if(yi>S.yearN){S.yearN=yi;if(!S.train)yearEnd()}}
function yearEnd(){cityYear();const y=S.yr0||{pop:S.popT,born:0,lost:0,up:[]},d=S.popT-y.pop;S.popHist.push(Math.round(S.popT+S.off));if(S.popHist.length>80)S.popHist.shift();
 const bits=[`Year ${S.yearN} · ${d>=0?'+':'−'}${fmtPop(Math.abs(d))}`];if(y.born)bits.push(`${y.born} outpost${y.born>1?'s':''} founded`);if(y.lost)bits.push(`${y.lost} cit${y.lost>1?'ies':'y'} lost`);
 if(S.started&&!S.over)flash(bits.join(' · '),d>=0?'var(--ok)':'var(--warn)');S.yr0={pop:S.popT,born:0,lost:0,up:[]};
 if(typeof saveGame==='function'&&!S.over&&!S.hand)saveGame()}
/* ---- building models (local frame: +y up out of the ground) ---- */
const BM={base:new THREE.MeshPhongMaterial({color:0xc9d3e8,shininess:50,specular:0x445566}),dark:new THREE.MeshPhongMaterial({color:0x3a465e,shininess:30})};
function bldModel(b){const g=new THREE.Group(),B=BLD[b.k],col=hexc(B.col),acc=new THREE.MeshPhongMaterial({color:col,emissive:col&0x3f3f3f,shininess:60}),bm=BM.base,dk=BM.dark;
 const cy=(rt,rb,h,m,s)=>new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,s||10),m),bx=(w,h,d,m)=>new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m),sp=(r,m)=>new THREE.Mesh(new THREE.SphereGeometry(r,12,8),m);
 const put=(o,x,y,z)=>{o.position.set(x,y,z);g.add(o);return o};
 put(cy(.3,.34,.05,dk,16),0,.025,0);
 switch(b.k){
  case'plant':put(cy(.08,.12,.32,bm),-.12,.18,0);put(cy(.08,.12,.32,bm),.12,.18,.04);put(bx(.16,.1,.12,dk),0,.08,-.15);put(sp(.035,new THREE.MeshBasicMaterial({color:0xffe066})),0,.16,-.15);break;
  case'battery':{put(cy(.12,.14,.1,dk),0,.1,0);const t=new THREE.Group();t.add(at(bx(.16,.1,.16,bm),0,0,0));for(const s of[-1,1]){const br=cy(.018,.018,.3,acc,6);br.rotation.x=-1;br.position.set(s*.05,.09,-.1);t.add(br)}t.position.y=.2;g.add(t);b.turret=t;break}
  case'shield':put(cy(.03,.11,.34,bm,8),0,.19,0);b.orb=put(sp(.06,new THREE.MeshBasicMaterial({color:0x9fe8ff})),0,.4,0);break;
  case'lab':{const d=new THREE.Mesh(new THREE.SphereGeometry(.16,16,8,0,TAU,0,Math.PI/2),bm);put(d,-.05,.05,0);put(cy(.04,.05,.3,dk),.15,.18,.05);put(new THREE.Mesh(new THREE.TorusGeometry(.07,.015,6,16),acc),.15,.3,.05).rotation.x=Math.PI/2;break}
  case'port':{put(cy(.26,.26,.03,dk,20),0,.06,0);put(cy(.035,.035,.24,bm),.05,.19,0);put(new THREE.Mesh(new THREE.ConeGeometry(.035,.08,8),acc),.05,.35,0);put(bx(.04,.34,.04,dk),-.08,.2,0);break}
  case'bunker':{const m=new THREE.Mesh(new THREE.SphereGeometry(.2,14,6,0,TAU,0,Math.PI/2),dk);m.scale.y=.5;put(m,0,.04,0);put(bx(.08,.06,.04,acc),0,.06,.18);break}
  case'med':put(bx(.26,.14,.2,new THREE.MeshPhongMaterial({color:0xf2f4f8})),0,.12,0);put(bx(.12,.012,.035,acc),0,.195,0);put(bx(.035,.012,.12,acc),0,.195,0);break;
  case'weather':{put(cy(.015,.02,.5,dk,6),0,.28,0);const r1=put(new THREE.Mesh(new THREE.TorusGeometry(.09,.012,6,18),acc),0,.42,0),r2=put(new THREE.Mesh(new THREE.TorusGeometry(.13,.01,6,18),acc),0,.32,0);b.spin=[r1,r2];break}
  case'uplink':{put(cy(.025,.03,.18,dk,6),0,.12,0);const d=new THREE.Mesh(new THREE.ConeGeometry(.15,.07,16,1,true),new THREE.MeshPhongMaterial({color:0xe8eef8,side:THREE.DoubleSide}));d.rotation.x=Math.PI;put(d,0,.25,0);put(sp(.025,acc),0,.3,0);break}}
 b.gl=glow(col,.9,.55);b.gl.position.y=.25;g.add(b.gl);
 const p=b.cell.dir.clone();g.position.copy(p.clone().multiplyScalar(surfR(terrain(p))-.005));g.quaternion.setFromUnitVectors(UPV,p);g.scale.setScalar(1.15);planet.add(g);b.obj=g;
 if(b.k==='shield'){const dm=new THREE.Mesh(new THREE.SphereGeometry(R*1.09,48,10,0,TAU,0,BLD.shield.rad),new THREE.ShaderMaterial({uniforms:{c:{value:new THREE.Color(0x5cd8ff)},k:{value:1},h:{value:0},t:{value:0}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
  vertexShader:'varying vec3 n;varying vec3 v;varying vec3 p;void main(){p=position;n=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);v=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
  fragmentShader:'uniform vec3 c;uniform float k;uniform float h;uniform float t;varying vec3 n;varying vec3 v;varying vec3 p;void main(){float f=pow(1.-abs(dot(n,v)),2.5);float hx=step(.92,fract(p.x*1.3+p.z*.75))+step(.92,fract(p.z*1.5-p.x*.75))+step(.92,fract(p.y*1.4+t*.15));float a=(.05+f*.9+hx*.1)*(.2+.8*k)+h*(.4+f);gl_FragColor=vec4(c*a,1.);}'}));
  dm.quaternion.setFromUnitVectors(UPV,p);planet.add(dm);b.dome=dm}}
function bldVisuals(rdt,now){for(const b of S.blds){const B=BLD[b.k];if(b.gl)b.gl.material.opacity=b.on?.45+.15*Math.sin(now*2+b.id):(Math.sin(now*6)>0?.9:.1),b.gl.material.color.setHex(b.on?hexc(B.col):0xff3030);
  if(b.spin&&b.on){b.spin[0].rotation.x+=rdt*2;b.spin[1].rotation.y+=rdt*1.5}if(b.orb)b.orb.scale.setScalar(b.on?1+.15*Math.sin(now*4):.6);
  if(b.turret&&b.aim){const loc=b.obj.worldToLocal(b.aim.clone());b.turret.rotation.y+=((Math.atan2(-loc.x,-loc.z))-b.turret.rotation.y)*Math.min(1,rdt*8)}
  if(b.dome){const u=b.dome.material.uniforms;u.k.value=b.on?Math.min(1,b.ch/B.max):0;u.h.value=b.hit;u.t.value=now;b.dome.visible=b.on}
  if(b.k==='plant'&&b.on&&Math.random()<rdt*3){const w=b.obj.localToWorld(V(Math.random()<.5?-.12:.12,.36,0));puff(w,[.55,.6,.68],.9,1.6,w.clone().normalize().multiplyScalar(.5),.15)}}}
/* ---- placement overlay: one quad per cell, lit when the cell is a valid spot ---- */
const ovGeo=new THREE.BufferGeometry(),ovP=new Float32Array(cells.length*18),ovC=new Float32Array(cells.length*18);
cells.forEach(c=>{const o=c.idx*18;[0,1,2,0,2,3].forEach((ci,t)=>{const p=c.cor[ci].clone().lerp(c.dir,.08),r=Math.max(surfR(terrain(c.dir)),surfR(terrain(p)))+R*.006;ovP.set([p.x*r,p.y*r,p.z*r],o+t*3)})});
ovGeo.setAttribute('position',new THREE.BufferAttribute(ovP,3));ovGeo.setAttribute('color',new THREE.BufferAttribute(ovC,3));
const overlay=new THREE.Mesh(ovGeo,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));overlay.visible=false;planet.add(overlay);
const radRing=new THREE.Line(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(65*3),3)),new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.7,depthWrite:false}));radRing.frustumCulled=false;radRing.visible=false;planet.add(radRing);
let hoverCell=null;
function paintOverlay(){const k=S.place,sel=S.gsel!=null?cells[S.gsel]:null;overlay.visible=!!k||!!sel;if(!overlay.visible){radRing.visible=false;return}
 for(const c of cells){let col=[0,0,0];if(k&&canPlace(k,c))col=c===hoverCell?[.25,.6,.3]:[.05,.16,.08];if(c===sel)col=[.15,.4,.6];const o=c.idx*18;for(let t=0;t<6;t++)ovC.set(col,o+t*3)}
 ovGeo.attributes.color.needsUpdate=true;
 const rc0=k?hoverCell:sel,rad=k?BLD[k].rad:sel&&sel.bld?BLD[sel.bld.k].rad:0;radRing.visible=!!(rc0&&rad);
 if(radRing.visible){const a=rc0.dir,e1=a.clone().cross(Math.abs(a.y)<.9?UPV:V(1,0,0)).normalize(),e2=a.clone().cross(e1),ra=radRing.geometry.attributes.position.array;
  for(let i=0;i<=64;i++){const f=i/64*TAU,v=a.clone().multiplyScalar(Math.cos(rad)).addScaledVector(e1,Math.sin(rad)*Math.cos(f)).addScaledVector(e2,Math.sin(rad)*Math.sin(f)).multiplyScalar(R*1.03);ra.set([v.x,v.y,v.z],i*3)}
  radRing.geometry.attributes.position.needsUpdate=true;radRing.material.color.set(k?BLD[k].col:BLD[sel.bld.k].col)}}
