/* FARVOID VII, shuttle sortie: COLD HARBOR
   An old ice mine in a crater. Feed the drill and it pushes up crates. The noise brings aliens out of five burrows,
   more every time, and every crate is worth more than the last. You choose when to stop.
   One file, one place. It talks to the game only through the kit (K, t). Local x and z are metres in the plan below.
   Rules (begin, step, can, act) run on the host. view() draws, on every screen. net() and apply() carry what a guest needs. */
{const T=window.THREE;
/* ---------- ALL THE NUMBERS. Arrays of three are for danger 1, 2 and 3 ---------- */
const N={
  crates:10, first:26, every:40,       // crates in the seam, seconds to the first one, seconds between them. A bigger crew gets more, faster
  pay:[12,1.6],                        // the first crate holds 12, each one after it a little more
  kinds:['salvage','salvage','fuel','salvage','air','salvage','power','salvage','salvage','salvage'],
  find:5,                              // the crate that comes with something odd in it
  fuel:{burn:100,most:220,dump:3},      // seconds one fuel crate lasts, the most the tank holds, crates at the dump
  drill:{hp:30,bite:[.55,.7,.85],claw:1.6,patch:4,mend:5},       // its health, what a skitter's bite and a lurcher's claw take off it, seconds to patch, and to get it going again from nothing
  wave:{first:16,every:[42,38,34],warn:5,size:[3,3.4,3.8],more:[1.3,1.5,1.7],late:[.17,.23,.29],lid:.1},     // seconds, and how many come: size at first, then `more` on top each time, and `late` on top of that so the last ones bite. A lurcher counts for 3, a grey for 5. Each welded burrow takes `lid` off a wave
  lurcher:3, grey:5,                   // the first wave that can have one
  most:14,                             // never more than this awake at once
  weld:8, quiet:12,                    // seconds to weld a burrow shut, and seconds without drilling before they go home
  big:{hp:[30,38,46],pays:15,after:7},
  turret:{range:9,wait:1.05,dmg:1,speed:22,col:'#9fd0ff',len:.55},
  dash:1.5,                            // low gravity: how much further a dash goes. Crates do not slow you either
  dust:9.5,                            // Dust storm: how far you see
  vein:{every:25,wave:1.4},
  rocks:{every:[4.5,8],lead:2.1,r:2.1,dmg:3,alien:6}};
/* ---------- where things are ---------- */
const DRILL=[0,-3],DR=2.3,HOLES=[[-24,9],[24,8],[0,-26],[-26,-20.5],[26,-1]],NEW=[[14,14],[-14,13],[11,-23]],SHIP=[0,24.6];
const TURRETS=[[-4.6,3.2],[4.6,3.2],[17.4,-14.4]],FUEL=[[5.2,-3.4],[6.6,-2.6],[7.9,-3.6]],OUT=[[-1.6,1.4],[0,1.9],[1.6,1.4],[-3,.2],[3,.2]];
const FINDS=[{id:'turret',name:'Spare turret'},{id:'icecore',name:'Ice core'},{id:'drillhead',name:'Drill head'}];
/* ---------- small helpers ---------- */
const hyp=Math.hypot,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lvl=(L,t)=>L[clamp(t.danger-1,0,2)];
const inShip=(t,p)=>{const[x,z]=t.loc(p.x,p.z);return Math.abs(x)<2.5&&z>20.2},up=p=>!p.out&&!p.drift&&!p.fly;
const once=(m,k)=>m.said[k]?false:m.said[k]=1;
const flat=(c,o=.9)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false});
const every=t=>(t.twist==='vein'?N.vein.every:N.every)/t.crates,seam=t=>Math.round(N.crates*t.crates);
const burn=(m,t)=>m.on?Math.max(0,m.end-t.clock):m.fuel;                 // seconds of fuel left
const goods=K=>K.boxes.filter(b=>b.x>600);                                // the list also holds what lies about at home, one page over
const fuelBox=(K,p)=>K.held(p).find(b=>b.kind==='fuel');
const drillAt=t=>t.at(...DRILL);

/* ---------- the drill ---------- */
function start(K,t){const m=t.data;if(m.on||m.fuel<=0||m.hp<=0||m.dug>=seam(t))return;m.on=1;m.end=t.clock+m.fuel;m.next=t.clock+m.left;m.quiet=0;m.leaving=false;K.sound('power_up',...drillAt(t));
  if(!m.began){m.began=1;m.waveAt=t.clock+N.wave.first;t.say('The drill is running. So is the noise',1)}else m.waveAt=Math.max(m.waveAt||0,t.clock+9)}
function stop(K,t,why){const m=t.data;if(!m.on)return;K.sound('power_down',...drillAt(t));m.fuel=Math.max(0,m.end-t.clock);m.left=Math.max(1,m.next-t.clock);m.on=0;m.quiet=0;if(why)t.say(why,1)}
function feed(K,t,p){const m=t.data,b=fuelBox(K,p);if(!b)return;K.take(b);const f=Math.min(N.fuel.most,burn(m,t)+N.fuel.burn);m.fuel=f;if(m.on)m.end=t.clock+f;else if(m.hp>0)start(K,t);else t.say('Fuelled. Now patch it');const[x,z]=drillAt(t);K.burst(x,1.4,z,12,3)}
function strike(K,t,n){const m=t.data;if(m.hp<=0)return;m.hp=Math.max(0,m.hp-n);m.hitT=t.clock;{const[x,z]=drillAt(t);if(!(m.clang>t.clock)){m.clang=t.clock+.35;K.sound('hit_metal',x,z,{rate:.7})}}if(m.hp<=0){stop(K,t);t.say('They broke the drill. Patch it to go on',1);const[x,z]=drillAt(t);K.burst(x,1.5,z,26,5);K.shake(.4)}else if(m.hp<N.drill.hp*.45&&once(m,'low'))t.say('The drill is taking a beating. Stand by it to patch it',1)}
// one crate comes up: it flies out on every screen, and is really there when it lands
function dig(K,t){const m=t.data;m.dug++;const i=m.dug-1,s=t.crates,k=i/s,o=OUT[i%OUT.length],[x,z]=t.at(DRILL[0]+o[0]*1.75,DRILL[1]+1.4+o[1]*1.5);
  m.pop=[m.dug,x,z,t.clock+.7];m.land.push({at:t.clock+.7,x,z,kind:N.kinds[Math.floor(k)%N.kinds.length],n:Math.round(N.pay[0]+N.pay[1]*k)});
  if(m.dug===Math.round(N.find*s)&&m.find)m.land.push({at:t.clock+.7,x:x+(o[0]>0?1:-1)*1.3,z:z+.7,find:m.find});
  t.count('dug',m.dug,'Crates dug');
  if(m.dug===Math.round(4*s))t.say('A decent haul already. The next ones are heavier, and so is the company');
  K.sound('salvage',x,z,{rate:.8});if(m.dug>=seam(t)){stop(K,t);if(!t.deeds?.includes('seam'))(t.deeds||=[]).push('seam');t.say('That was the last of the seam. Load up and go',1)}else m.next=t.clock+every(t)}
/* ---------- what comes out of the ground ---------- */
const open=m=>m.holes.map((s,i)=>s?-1:i).filter(i=>i>=0);
const holeAt=(t,i)=>t.at(...(i<HOLES.length?HOLES[i]:NEW[m_new(t)])),m_new=t=>t.data.hole6|0;
const mouth=(K,t,i)=>{const[x,z]=holeAt(t,i),[dx,dz]=drillAt(t),d=hyp(dx-x,dz-z)||1;return K.near(x+(dx-x)/d*2.1,z+(dz-z)/d*2.1,3)||[x,z]};
function plan(K,t){const m=t.data,n=m.wave+1,L=open(m);if(!L.length)return;let pts=(lvl(N.wave.size,t)+lvl(N.wave.more,t)*(n-1)+lvl(N.wave.late,t)*(n-1)**2)*(1-N.wave.lid*(m.holes.filter(Boolean).length))*t.foes*(t.twist==='vein'?N.vein.wave:1);
  const want=Math.min(L.length,n<3?1:n<6?2:3),pick=[];while(pick.length<want){const c=L.filter(i=>!pick.includes(i)&&(L.length<=want||i!==m.lastHole||pick.length));pick.push(c[t.rng()*c.length|0])}m.lastHole=pick[0];
  const out=[];let g=n>=N.grey?1+(n>8):0,l=n>=N.lurcher?1+((n-N.lurcher)/2|0):0;if(n===N.grey-1&&t.danger>2)g=1;
  while(g-->0&&pts>=6){out.push('grey');pts-=5}while(l-->0&&pts>=4){out.push('lurcher');pts-=3}for(let i=Math.round(pts);i>0;i--)out.push('skitter');
  for(const i of pick){const[x,z]=holeAt(t,i);K.sound('groan',x,z,{rate:.7,gain:.9})}m.wave=n;m.warn=pick;m.warnAt=t.clock+N.wave.warn;m.coming=out}
function pour(K,t){const m=t.data;m.coming.forEach((role,i)=>m.queue.push({role,i:m.warn[i%m.warn.length],at:t.clock+i*.28}));m.coming=[];m.warn=[];m.waveAt=t.clock+lvl(N.wave.every,t)-N.wave.warn}
const alive=(K,m)=>K.people.reduce((n,a)=>n+(a.trip&&K.ALIEN[a.role]&&!a.dead?1:0),0);
function climb(K,t,role,i){const p=mouth(K,t,i),a=K.foe(role,p[0]+K.rnd(-.4,.4),p[1]+K.rnd(-.4,.4),{emerge:.7,sense:0,post:false});if(!K.open(a.x,a.z))[a.x,a.z]=p;a.pace0=K.ALIEN[role].speed*K.rnd(.9,1.08);a.hole=i;a.mind=(b,dt)=>mind(K,t,b,dt);return a}
// straight over open ground when nothing is in the way, else the long way round
function go(K,a,x,z,dt){a.hunt-=dt;const e=a.path.at?.(-1);if(e&&a.hunt>0)return;if(e&&hyp(e[0]-x,e[1]-z)<.8&&a.hunt>-2)return;a.hunt=.5;if(K.grid.sight(a.x,a.z,x,z)){a.path=[[x,z]];a.ver=K.grid.ver;a.chk=1;a.cx=a.x;a.cz=a.z}else{a.hunt=.9;K.route(a,x,z)}}
// one alien, one step. True when the mission has moved it, false to let the game's own hunting take over
function mind(K,t,a,dt){const m=t.data;if(a.dead||a.emerge>.3)return false;a.speed=a.pace0;a.angry=(a.angry||0)-dt;const D=drillAt(t),dd=hyp(D[0]-a.x,D[1]-a.z);
  if(m.leaving&&!(a.angry>0)){const h=mouth(K,t,m.holes[a.hole]?open(m)[0]??a.hole:a.hole);a.foe=null;a.aiming=false;a.charge=0;if(hyp(h[0]-a.x,h[1]-a.z)<1){K.gone(a,true);return true}go(K,a,...h,dt);return true}
  if((a.pickT=(a.pickT||0)-dt)<=0){a.pickT=.35;let b=null,bd=1e9;for(const p of m.crew)if(!inShip(t,p)){const d=hyp(p.x-a.x,p.z-a.z);if(d<bd){bd=d;b=p}}
    a.prey=b&&(m.hp<=0||a.role!=='skitter'||a.angry>0||bd<4.5)?b:null}
  let p=a.prey;if(p&&(!m.crew.includes(p)||inShip(t,p)))p=a.prey=null;
  if(p){const d=hyp(p.x-a.x,p.z-a.z);if(d>(a.role==='grey'?8.4:4.2)){a.foe=null;a.aiming=false;a.charge=0;a.lunging=0;a.cd-=dt;go(K,a,p.x,p.z,dt);return true}return false}
  // nobody about: take it out on the drill
  a.foe=null;a.lunging=0;const reach=a.role==='grey'?7.5:DR+.75;if(dd>reach+.5||dd>reach&&a.path.length){a.aiming=false;const u=Math.atan2(a.x-D[0],a.z-D[1])+((a.id%5)-2)*.16;go(K,a,D[0]+Math.sin(u)*(reach-.15),D[1]+Math.cos(u)*(reach-.15),dt);return true}
  a.path=[];a.face=Math.atan2(D[0]-a.x,D[1]-a.z);a.cd-=dt;if(m.hp<=0){a.aiming=false;return true}
  if(a.role==='grey'){a.aiming=a.cd<.9;if(a.cd<=0){a.cd=2.8;strike(K,t,2);K.FX.muzzle(0,a.x+Math.sin(a.face)*.7,1.05,a.z+Math.cos(a.face)*.7,Math.sin(a.face),Math.cos(a.face),'#7dffb0',7)}return true}
  if(a.cd<=0){const claw=a.role==='lurcher';a.cd=claw?1.5:.8;a[claw?'swipe':'bite']=claw?.3:.25;strike(K,t,claw?N.drill.claw:lvl(N.drill.bite,t));K.FX.impact(1,a.x+Math.sin(a.face)*.7,.8,a.z+Math.cos(a.face)*.7,'#ffd27a',-Math.sin(a.face),-Math.cos(a.face))}return true}
// shut all five and something digs a door of its own
function bigOne(K,t){const m=t.data;let b=0,bd=-1;NEW.forEach((q,i)=>{const[x,z]=t.at(...q),d=Math.min(40,...m.crew.map(p=>hyp(p.x-x,p.z-z)));if(d>bd){bd=d;b=i}});m.hole6=b;m.holes.push(0);const a=climb(K,t,'lurcher',5);a.hp=a.hpMax=lvl(N.big.hp,t)*Math.sqrt(t.foes);a.pace0*=.8;m.big=a.id;m.bigA=a;K.shake(.6);K.sound('breach',a.x,a.z,{rate:.7});K.sound('skitter_scream',a.x,a.z,{rate:.45,gain:1.4});K.burst(a.x,.6,a.z,40,7);t.say('It dug its own way in, and it is not small',1)}
/* ---------- turrets: they work wherever they stand ---------- */
function turrets(K,t,dt){const m=t.data,G=N.turret;for(const q of m.tur){const b=q.b;if(b.by||b.age<.5){q.foe=null;continue}q.cd-=dt;if((q.look-=dt)<=0){q.look=.2;q.foe=null;let d=G.range;for(const a of K.people)if(a.trip&&K.ALIEN[a.role]&&!a.dead&&!(a.emerge>.2)){const l=hyp(a.x-b.x,a.z-b.z);if(l<d&&K.clearShot(b.x,b.z,a.x,a.z)){d=l;q.foe=a}}}
    if(q.foe&&q.cd<=0&&!q.foe.dead){q.cd=G.wait;K.fire({x:b.x,z:b.z,role:'turret',trip:true},q.foe,G)}}}
/* ---------- Meteor shower ---------- */
function rocks(K,t,dt){const m=t.data;if((m.rockT-=dt)<=0&&m.crew.length){m.rockT=K.rnd(...N.rocks.every)/Math.sqrt(t.crew);const p=m.crew[t.rng()*m.crew.length|0],near=t.rng()<.6;let x,z,g=0;do{if(near&&g<4){x=p.x+K.rnd(-4.5,4.5);z=p.z+K.rnd(-4.5,4.5)}else[x,z]=t.at(K.rnd(-20,20),K.rnd(-20,14))}while((!K.open(x,z)||inShip(t,{x,z})||K.room(x,z)!=='Crater floor')&&++g<12);if(g<12)m.rocks.push([++m.rockN,Math.round(x*10)/10,Math.round(z*10)/10,Math.round((t.clock+N.rocks.lead)*100)/100])}
  for(let i=m.rocks.length;i--;){const r=m.rocks[i];if(t.clock<r[3])continue;m.rocks.splice(i,1);K.sound('hit_metal',r[1],r[2],{rate:.45,gain:1.3});for(const a of[...K.people]){if(!a.trip&&!K.isPlayer(a)||a.dead||hyp(a.x-r[1],a.z-r[2])>N.rocks.r)continue;if(K.isPlayer(a)){if(!up(a)||a.dodgeT>0)continue;K.hurt(a,N.rocks.dmg,null);if(a.out)a.why='A falling rock knocked you out. A drone brought you back to the shuttle'}else K.hurt(a,N.rocks.alien,null)}
    const D=drillAt(t);if(hyp(D[0]-r[1],D[1]-r[2])<DR+1)strike(K,t,3)}}

(window.FV_SITES??={}).coldharbor={id:'coldharbor',title:'Cold Harbor',line:'Keep the drill running. Every minute pays more, and every minute more of them come.',pal:'moon',col:'teal',air:false,tank:360,lit:true,pays:'crates, more for each one you wait for',start:[0,24.2],mapReach:36,N,HOLES,DRILL,
 twists:{dust:{n:'Dust storm',line:'You can see about ten metres. They can see about ten metres too, but they do not mind.'},night:{n:'Long night',line:'The sun is not up again until March. Bring your lamp.'},vein:{n:'Rich vein',line:'Crates come up much faster. So does everything else.'},meteors:{n:'Meteor shower',line:'Rocks are falling. Stay off the red circles.'}},
 finds:FINDS,dark:[[-36,36,-36,36]],solid:[[-17,-10,6.4],[17,-12,5.4]],
 rooms:[{n:'Crater floor',k:'disc',x:0,z:0,r:31,open:1,noroof:1,c:'#8f8a90'},{n:'Habitat',k:'disc',x:-17,z:-10,r:6,st:'glass',pal:'warm',air:1,c:'teal'},{n:'Lab',k:'disc',x:17,z:-12,r:5,st:'glass',pal:'warm',air:1,c:'rose'},{n:'Shuttle',b:[-2.2,2.2,20.6,28.6],hold:1,air:1,open:1,c:'bone',floor:['#d8cbb9','#e2d6c5','#cfc2b0']}],
 doors:[[-12.6,-5.8,'43.6',3.2,3],[12.6,-9.4,'149',3.2,3]],
 props:[['mat',0,1.1],['drill',...DRILL],...HOLES.map(h=>['burrow',...h]),['boulder',-10,7,0,{r:1.5}],['boulder',11,6,0,{r:1.7}],['boulder',-7,-15,0,{r:1.3}],['boulder',7.5,-19,0,{r:1.6}],['boulder',19,18,0,{r:2}],['boulder',-18,18,0,{r:2.2}],['boulder',-23.5,1.5,0,{r:1.2}],['boulder',21.5,-20.6,0,{r:1.8}],['dish',9.5,-26.5],['fuel',7.2,-6.4,-30],
  ['medbed',-19.6,-11.6,20],['bench',-14.6,-13.4,-20],['plant',-20.6,-7.4],['sofa',-17,-14.4,0,{c:'#3fb3a6'}],['lockers',19.6,-9.6,-130,{n:2,c:'#d98aa0'}],['crates',19.6,-14,-45,{k:2}],['crates',5.6,17,20,{k:2}],['crates',-6.5,17.5,-15,{k:3}],['helm',0,27.2,180],['seat',-1.4,25.4,180],['seat',1.4,25.4,180]],
 extra:{
  // the derrick. Its bit, wheel and lamp are drawn by view(), because they move
  drill(b,g,o,R,K){const{bx,cy,C}=K,st='#5d6578',y='#f0b84a';cy(b,'#4a3f52',2.1,2.35,.34,0,.17,0,8);cy(b,y,1.75,1.75,.06,0,.36,0,8);cy(b,'#2b2230',.75,.75,.05,0,.4,0,18);
    for(const[sx,sz]of[[1,1],[1,-1],[-1,1],[-1,-1]]){const q=new T.BoxGeometry(.17,4.1,.17);q.rotateZ(sx*.27).rotateX(-sz*.27);b.geo(q.translate(sx*.92,2.2,sz*.92),y)}
    for(const h of[1.5,2.7]){const w=1.24-h*.27+.42;for(const s of[-1,1]){bx(b,st,w*2,.09,.09,0,h,s*w);bx(b,st,.09,.09,w*2,s*w,h,0)}}
    bx(b,'#e2694a',1.2,.62,1.2,0,4.3,0);bx(b,'#4a3f52',1.32,.1,1.32,0,4.62,0);
    cy(b,'#efe3d3',.3,.3,1.35,-1.5,.98,1.1,14);cy(b,st,.34,.34,.1,-1.5,1.68,1.1,14);cy(b,st,.34,.34,.12,-1.5,.38,1.1,14);bx(b,'#4a3f52',.9,.7,.5,1.35,.7,1.45,.5);bx(b,y,.94,.08,.54,1.35,1.06,1.45,.5);return{round:DR-.1,tall:1}},
  // where the crates come down
  mat(b,g,o,R,K){const{bx}=K;bx(b,'#54495c',5.6,.03,2.9,0,.03,0);for(const z of[-1.4,1.4])for(let i=0;i<10;i++)bx(b,i%2?'#54495c':'#f0b84a',.56,.012,.2,-2.52+i*.56,.052,z);return{}},
  burrow(b){for(let i=0;i<13;i++){const u=i/13*6.283,r=1.28+.16*Math.sin(i*5),q=new T.IcosahedronGeometry(.44+.14*Math.sin(i*3.3),0);b.geo(q.scale(1,.72,1).translate(Math.cos(u)*r,.13,Math.sin(u)*r),i%2?'#6f6872':'#7f7882')}b.geo(new T.CircleGeometry(1.16,22).rotateX(-Math.PI/2).translate(0,.05,0),'#120c18');return{round:1.35}},
  dish(b,g,o,R,K){const{cy,bx}=K;cy(b,'#5d6578',.5,.7,.3,0,.15,0,10);cy(b,'#5d6578',.09,.12,2.2,0,1.3,0,8);b.geo(new T.SphereGeometry(1.5,20,8,0,6.2832,0,.95).rotateX(2.2).translate(0,2.9,-.3),'#cfc6d0');cy(b,'#e2694a',.05,.05,1.1,0,3.1,.4,6);return{round:.7,tall:1}}},
 things:{
  turret:{name:'Turret',col:'#9fb4cc',draw(b,K){const{bx,cy}=K;for(let i=0;i<3;i++){const u=i*2.094+.5;b.geo(new T.BoxGeometry(.09,.09,.62).rotateX(.42).translate(0,.16,.3).rotateY(u),'#5d6578')}cy(b,'#5d6578',.09,.12,.34,0,.36,0,10);cy(b,'#f0b84a',.17,.17,.07,0,.55,0,14)}},
  icecore:{name:'Ice core',col:'#a8e4f4',load:1,draw(b,K){const{cy,bx}=K;b.geo(new T.CylinderGeometry(.17,.17,.72,14).rotateZ(Math.PI/2).translate(0,.24,0),'#bdeefa');for(const x of[-.36,.36])b.geo(new T.CylinderGeometry(.21,.21,.1,14).rotateZ(Math.PI/2).translate(x,.24,0),'#5d6578');bx(b,'#e2694a',.12,.05,.3,0,.43,0)}},
  drillhead:{name:'Drill head',col:'#f0b84a',load:1,draw(b,K){const{cy}=K;b.geo(new T.ConeGeometry(.27,.62,9).rotateX(Math.PI/2).translate(0,.28,.14),'#8a96ad');for(let i=0;i<3;i++)b.geo(new T.TorusGeometry(.25-i*.07,.035,5,14).translate(0,.28,-.02+i*.16),'#f0b84a');b.geo(new T.CylinderGeometry(.24,.24,.16,12).rotateX(Math.PI/2).translate(0,.28,-.22),'#4a3f52')}},
  spareturret:{name:'Spare turret',col:'#ffd27a',load:1,draw(b,K){const{bx,cy}=K;bx(b,'#ffd27a',.62,.3,.42,0,.17,0);bx(b,'#4a3f52',.64,.06,.44,0,.2,0);cy(b,'#5d6578',.13,.16,.14,0,.38,0,12);bx(b,'#9fb4cc',.26,.18,.3,0,.52,0);bx(b,'#2b2230',.07,.07,.3,0,.53,.26)}}},

 begin(K,t){const m=t.data={host:1,on:0,began:0,fuel:0,end:0,left:N.first,next:0,hp:N.drill.hp,dug:0,wave:0,waveAt:9e9,warn:[],warnAt:0,coming:[],queue:[],holes:[0,0,0,0,0],hole6:0,big:0,bigT:0,land:[],pop:0,quiet:0,leaving:false,tur:[],rocks:[],rockT:14,rockN:0,said:{},crew:[],hitT:-9};
  for(const q of TURRETS)m.tur.push({b:K.special('turret',...t.at(...q),this.things.turret),cd:.5,look:0,foe:null});
  const n=Math.round(N.fuel.dump*Math.sqrt(t.crates));for(let i=0;i<n;i++){const q=FUEL[i%FUEL.length];K.crate('fuel',8,...t.at(q[0]+(i>2?.4:0),q[1]-(i>2?1.4:0)))}
  const F=FINDS.filter(f=>!t.owned(f.id));m.find=F.length?F[t.rng()*F.length|0].id:'';
  HOLES.forEach((h,i)=>{const[x,z]=t.at(...h);K.fix({x,z,r:2.7,secs:N.weld,verb:'Weld shut',can:()=>!m.holes[i]&&!m.warn.includes(i)&&!m.queue.some(q=>q.i===i)&&open(m).length>0,done:()=>{m.holes[i]=1;K.burst(x,.5,z,16,3);K.sound('door_close',x,z,{rate:.8});const L=open(m);t.say(L.length?'Welded. '+L.length+(L.length>1?' burrows':' burrow')+' left':'All five are shut. That should be the end of it',1);if(!L.length)m.bigT=t.clock+N.big.after}})});
  t.use('medbed');if(t.twist==='night')t.dark(0,.93);
  t.say('Cold Harbor. Carry fuel to the drill to start it')},

 step(K,t,dt){const m=t.data;m.crew=K.players.filter(up);
  for(const p of K.players){if(p.dashT>0){if(!p.lowG){p.lowG=1;p.dashT*=N.dash}}else p.lowG=0}
  if(t.twist&&t.clock>7&&once(m,'twist'))t.say(this.twists[t.twist].line);
  if(m.on){if(t.clock>=m.end){m.fuel=0;m.end=t.clock;stop(K,t,goods(K).some(b=>b.kind==='fuel')?'The drill is out of fuel. Bring it another crate':'The drill has burned the last of the fuel')}
    else{if(m.end-t.clock<20&&m.told!==m.end){m.told=m.end;if(m.dug<seam(t)-1)t.say('The drill has 20 seconds of fuel left',1)}
      if(t.clock>=m.next)dig(K,t);if(m.on&&!m.warn.length&&t.clock>=m.waveAt)plan(K,t)}}
  else if(m.began){m.quiet+=dt;if(m.quiet>N.quiet&&!m.leaving){m.leaving=true;if(alive(K,m)&&once(m,'home'))t.say('No noise, no interest. They are going home')}}
  if(m.warn.length&&t.clock>=m.warnAt)pour(K,t);
  while(m.queue.length&&t.clock>=m.queue[0].at&&alive(K,m)<Math.round(N.most*Math.min(1.3,t.foes))){const q=m.queue.shift();if(m.holes[q.i])q.i=open(m)[0]??q.i;climb(K,t,q.role,q.i)}
  if(m.bigT&&t.clock>=m.bigT){m.bigT=0;bigOne(K,t)}if(m.bigA?.dead){m.bigA=null;m.big=0;t.pay(N.big.pays);t.say('The big one is down. '+N.big.pays+' salvage, mostly teeth',1)}
  for(let i=m.land.length;i--;){const q=m.land[i];if(t.clock<q.at)continue;m.land.splice(i,1);const p=K.near(q.x,q.z,3)||[q.x,q.z];if(q.find){const k=q.find==='turret'?'spareturret':q.find;K.special(k,...p,this.things[k]);t.say('The drill hit something: '+FINDS.find(f=>f.id===q.find).name.toLowerCase()+'. Take that one home',1)}else K.crate(q.kind,q.n,...p)}
  turrets(K,t,dt);if(t.twist==='meteors'&&m.began)rocks(K,t,dt);
  if(m.dug>=seam(t)&&!m.land.length&&!goods(K).some(b=>b.kind!=='turret'&&b.kind!=='fuel')&&once(m,'over'))t.over('The seam is empty. Fly home')},

 can(K,t,p){const m=t.data;if(!up(p))return null;const D=drillAt(t),d=hyp(p.x-D[0],p.z-D[1]);if(d>DR+1.9)return null;
  if(fuelBox(K,p)){const f=burn(m,t);return f<N.fuel.most-N.fuel.burn*.5&&m.dug<seam(t)?{id:'feed',text:m.on||m.hp<=0?'Feed drill':'Start drill',icon:'M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z'}:null}
  if(K.held(p).length||m.dug>=seam(t))return null;if(m.hp<N.drill.hp*(m.hp>0?.72:1)&&(m.hp<=0||!goods(K).some(b=>!b.by&&hyp(b.x-p.x,b.z-p.z)<1.1)))return{id:'patch',text:'Patch drill',icon:'M14.500 6.500a4 4 0 0 1 5-5l-2.500 2.500 3 3 2.500-2.500a4 4 0 0 1-5 5L8 19a2.500 2.500 0 0 1-3.500-3.500z'};return null},
 act(K,t,p,id){const m=t.data;if(id==='feed')return feed(K,t,p);if(id==='patch'){const D=drillAt(t);p.face=Math.atan2(D[0]-p.x,D[1]-p.z);K.fix(p,{seconds:m.hp>0?N.drill.patch:N.drill.mend,verb:'Patch drill',done:()=>{const was=m.hp;m.hp=N.drill.hp;m.said.low=0;if(!m.on&&m.fuel>0)start(K,t);t.say(was>0?'Good as new. Newish':m.on?'It runs again':'Patched. It still needs fuel')}})}},
 noise(){},
 loaded(K,t,b){const m=t.data;if(b.kind==='spareturret'||b.kind==='icecore'||b.kind==='drillhead'){if(t.find(b.kind==='spareturret'?'turret':b.kind))t.say(this.things[b.kind].name+' is safe aboard',1)}},

 net(K,t){const m=t.data;return[m.on,Math.round((m.on?m.end:m.fuel)*10)/10,Math.round((m.on?m.next:m.left)*10)/10,Math.ceil(m.hp),m.dug,m.warn,Math.round(m.warnAt*10)/10,m.holes.join(''),m.hole6,m.big,m.pop,m.rocks,m.began,m.bigT?1:0]},
 apply(K,t,s){if(!Array.isArray(s))return;const m=t.data;Object.assign(m,{on:s[0],hp:s[3],dug:s[4],warn:s[5]||[],warnAt:s[6],holes:[...String(s[7])].map(Number),hole6:s[8],big:s[9],pop:s[10],rocks:s[11]||[],began:s[12],bigT:s[13]});if(m.on){m.end=s[1];m.next=s[2]}else{m.fuel=s[1];m.left=s[2]}},

 map(K,t,q){const m=t.data;if(!m.holes)return;m.holes.forEach((s,i)=>{const[x,z]=holeAt(t,i),hot=m.warn.includes(i);if(hot&&!q.blink)return;q.dot(x,z,q.big?(hot?9:6):(hot?5:3.4),s?'#5fd0c0':hot?'#ff5a46':'#2b1f33',s?'#1d1528':'#ff9a6b')});
  const D=drillAt(t);q.dot(...D,q.big?9:5,m.hp<=0?'#ff5a46':m.on?'#5fd0c0':'#ffd27a','#1d1528');if(q.big)q.text('Drill',D[0],D[1]-3.4)},
 list(K,t){const m=t.data,D=drillAt(t);if(!m.holes)return[];const f=Math.round(burn(m,t));return[{s:'Drill',c:m.hp<=0?'#ff5a46':m.on?'#5fd0c0':'#ffd27a',t:m.dug>=seam(t)?'The seam is empty':m.hp<=0?'Broken. It needs patching':m.on?m.dug+' of '+seam(t)+' crates up, fuel for '+f+' s':m.began?'Stopped. '+(f>0?'':'It needs fuel'):'Waiting for fuel',x:D[0],z:D[1]}]},
 done(K,t){if(t.data.box0)K.PLAN.carry.box=t.data.box0},
 view(K,t,dt){const m=t.data;if(!m.holes)return;const V=m.V||=look(K,t),me=K.me;V.t+=dt;
  if(!m.box0){m.box0=K.PLAN.carry.box;K.PLAN.carry.box=[1,1]}                       // low gravity: a crate weighs next to nothing. done() puts it back
  if(!m.host){if(me.dashT>0){if(!me.lowG){me.lowG=1;me.dashT*=N.dash}}else me.lowG=0}
  if(m.on&&K.sound){const[x,z]=drillAt(t);K.sound.loop('flyer_engine',x,z,.55,{key:'drill',rate:.62})}      // you hear how far off the money is
  draw(K,t,m,V,dt,me)}};

/* ---------- drawing ---------- */
function look(K,t){const add=(q,to=t.root)=>{to.add(q);return q},ring=(a,b,n=48)=>new T.RingGeometry(a,b,n).rotateX(-Math.PI/2),V={t:0,pop:t.data.pop?.[0]||0,heads:[],plates:[],alarm:[],spots:[],rockM:[],bang:[]},D=drillAt(t),{Build,bx,cy,mat}=K;
  const shape=(f,m)=>{const b=new Build;f(b);const q=b.mesh(m);q.castShadow=m!==mat.glow;q.receiveShadow=m!==mat.glow;return q};
  // the moving parts of the drill
  V.bit=add(shape(b=>{cy(b,'#8a96ad',.16,.16,3,0,0,0,10);for(let i=0;i<9;i++)b.geo(new T.BoxGeometry(.78,.07,.2).rotateX(.35).rotateY(i*.7).translate(0,-1.45+i*.24,0),i%2?'#8a96ad':'#aeb8c8')},mat.low));V.bit.position.set(D[0],1.9,D[1]);
  V.wheel=add(shape(b=>{b.geo(new T.TorusGeometry(.52,.07,6,20),'#5d6578');for(let i=0;i<3;i++)b.geo(new T.BoxGeometry(1,.07,.07).rotateZ(i*1.047),'#5d6578')},mat.low));V.wheel.position.set(D[0],4.95,D[1]);
  V.lamp=add(new T.Mesh(new T.SphereGeometry(.17,12,8),new T.MeshBasicMaterial({color:'#ffd27a'})));V.lamp.position.set(D[0]+.45,4.8,D[1]+.45);
  V.tank=add(new T.Mesh(new T.CylinderGeometry(.32,.32,1,14,1,true).translate(0,.5,0),new T.MeshBasicMaterial({color:'#5fd0c0'})));{const[x,z]=t.at(DRILL[0]-1.5,DRILL[1]+1.1);V.tank.position.set(x,.44,z)}
  V.bar=add(new T.Group);V.bar.renderOrder=9;const quad=(w,h,c,o)=>{const q=new T.Mesh(new T.PlaneGeometry(w,h).translate(o,0,0),new T.MeshBasicMaterial({color:c,depthTest:false,transparent:true}));q.renderOrder=9+V.bar.children.length;V.bar.add(q);return q};quad(2.5,.34,'#fbf1e4',0);quad(2.4,.24,'#2a1220',0);V.hp=quad(2.3,.15,'#5fd0c0',1.15);V.hp.geometry.translate(0,0,0);V.hp.position.x=-1.15;V.bar.position.set(D[0],5.9,D[1]);
  V.smoke=0;
  // lids for welded burrows, and rings for the ones about to open
  for(let i=0;i<6;i++){const p=add(shape(b=>{cy(b,'#5d6578',1.3,1.36,.14,0,.12,0,10);for(let k=0;k<3;k++)b.geo(new T.BoxGeometry(2.3,.1,.26).rotateY(k*1.047).translate(0,.22,0),'#f0b84a')},mat.low)),a=add(new T.Mesh(ring(1.75,1.98),flat('#ff5a46')));p.visible=a.visible=false;V.plates.push(p);V.alarm.push(a)}
  V.dug=add(shape(b=>{b.geo(new T.CircleGeometry(1.3,20).rotateX(-Math.PI/2).translate(0,.05,0),'#120c18');for(let i=0;i<14;i++){const u=i/14*6.283;b.geo(new T.IcosahedronGeometry(.5,0).scale(1,.8,1).translate(Math.cos(u)*1.55,.15,Math.sin(u)*1.55),i%2?'#6f6872':'#8a838d')}},mat.low));V.dug.visible=false;
  V.arrow=add(new T.Mesh((()=>{const s=new T.Shape;s.moveTo(0,.62);s.lineTo(.42,-.2);s.lineTo(0,.02);s.lineTo(-.42,-.2);return new T.ShapeGeometry(s).rotateX(-Math.PI/2).rotateY(Math.PI)})(),flat('#ff5a46')));V.arrow.renderOrder=6;V.arrow.material.depthTest=false;
  V.next=add(new T.Mesh(new T.ConeGeometry(.26,.46,4).rotateX(Math.PI),new T.MeshBasicMaterial({color:'#ffd27a'})));V.under=add(new T.Mesh(ring(.62,.74),flat('#ffd27a',.8)));
  V.reach=add(new T.Mesh(ring(N.turret.range-.09,N.turret.range,72),flat('#9fd0ff',.5)));V.reach.visible=false;
  V.crate=add(shape(b=>{bx(b,'#ffb36b',.7,.6,.7,0,0,0);bx(b,'#4a3f52',.73,.1,.73,0,0,0)},mat.low));V.crate.visible=false;
  V.head=()=>add(shape(b=>{bx(b,'#dfe6ee',.42,.32,.5,0,.76,-.04);bx(b,'#9fd0ff',.44,.07,.3,0,.8,-.04);cy(b,'#5d6578',.1,.1,.12,0,.6,0,10);for(const x of[-.11,.11])b.geo(new T.CylinderGeometry(.045,.055,.5,8).rotateX(Math.PI/2).translate(x,.76,.42),'#2b2230')},mat.low));
  // the dust: a sheet with a soft hole in it, held square to the camera's line so the hole stays round you
  if(t.twist==='dust'){const g=new T.BufferGeometry,p=[],c=[],I=[],R=[0,N.dust-3.4,N.dust-1,N.dust+2.4,70],A=[0,0,.55,.95,.97],n=40,col=new T.Color('#a08f8a');R.forEach((r,j)=>{for(let i=0;i<=n;i++){const u=i/n*6.2832;p.push(Math.cos(u)*r,0,Math.sin(u)*r);c.push(col.r,col.g,col.b,A[j])}});for(let j=0;j<R.length-1;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+n+1;I.push(a,a+1,b,b,a+1,b+1)}
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,4));g.setIndex(I);V.dust=add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide})));V.dust.frustumCulled=false;V.dust.renderOrder=7}
  return V}
// what this player should do next, as a place. The chip at the top says it in words
function nextStep(K,t,m,me){const D=drillAt(t),B=goods(K),held=K.held(me)[0],ship=t.at(...SHIP);if(inShip(t,me)&&m.began&&!(m.dug>=seam(t)))return null;
  if(held?.kind==='turret')return null;if(held)return held.kind==='fuel'&&m.dug<seam(t)&&burn(m,t)<N.fuel.most-N.fuel.burn*.5?D:null;      // a crate for home: the game's own arrow points there
  const near=L=>L.sort((a,b)=>K.far(a,me)-K.far(b,me))[0],loot=near(B.filter(b=>!b.by&&b.kind!=='turret'&&b.kind!=='fuel')),fuel=near(B.filter(b=>!b.by&&b.kind==='fuel'));
  if(m.hp<=0&&m.dug<seam(t))return D;if(!m.on&&burn(m,t)<=0&&m.dug<seam(t)&&fuel)return[fuel.x,fuel.z];if(loot)return[loot.x,loot.z];if(m.on&&burn(m,t)<25&&fuel)return[fuel.x,fuel.z];
  return m.began&&!m.on?ship:null}
function draw(K,t,m,V,dt,me){const D=drillAt(t),clock=t.clock,S=seam(t),done=m.dug>=S,f=burn(m,t),calm=K.calm;
  // the chip
  const any=goods(K).some(b=>b.kind==='fuel');
  t.timer(done?{text:'The seam is empty. Load up and fly home'}:m.hp<=0?{text:'The drill is broken. Patch it',hot:true}:m.on?{text:'Crate '+(m.dug+1)+' of '+S+' in',left:Math.max(0,m.next-clock),of:m.dug?every(t):N.first}:fuelBox(K,me)?{text:(m.began?'Feed':'Start')+' the drill'}:any?{text:m.began?'Out of fuel. Carry a crate to the drill':'Carry fuel to the drill',hot:!!m.began}:{text:'No fuel left. Load up and fly home',hot:true});
  // the drill at work
  const run=m.on?1:0;V.sp=(V.sp||0)+(run-(V.sp||0))*Math.min(1,dt*2);V.bit.rotation.y+=dt*9*V.sp;V.bit.position.y=1.9+Math.sin(V.t*2.2)*.22*V.sp;V.wheel.rotation.z+=dt*4*V.sp;V.lamp.material.color.set(m.hp<=0?(V.t%.6<.3?'#ff3b30':'#5a1c22'):m.on?(f<20?(V.t%.8<.4?'#ffb13d':'#7a4a16'):'#7dffb0'):V.t%1.2<.6?'#ffd27a':'#6b4f1a');
  const fu=clamp(f/N.fuel.most,0,1);V.tank.visible=fu>.01;V.tank.scale.y=Math.max(.01,fu*1.12);V.tank.material.color.set(f<20?'#ff5a46':'#5fd0c0');
  V.bar.visible=m.hp<N.drill.hp;if(V.bar.visible){V.bar.quaternion.copy(K.cam.quaternion);const h=clamp(m.hp/N.drill.hp,0,1);V.hp.scale.x=Math.max(.001,h);V.hp.material.color.set(h<.4?'#ff5a46':'#5fd0c0')}
  if(m.on&&!calm&&Math.random()<dt*14)K.bit(D[0]+K.rnd(-.8,.8),.3,D[1]+K.rnd(-.8,.8),K.rnd(-1.4,1.4),K.rnd(1.5,3.4),K.rnd(-1.4,1.4),K.rnd(.5,.9),Math.random()<.4?'#bdeefa':'#b9b2bc',K.rnd(.4,.9));
  if(m.hp<=0&&Math.random()<dt*9)K.bit(D[0]+K.rnd(-.5,.5),K.rnd(1,3),D[1]+K.rnd(-.5,.5),K.rnd(-.4,.4),K.rnd(1,2),K.rnd(-.4,.4),1,'#4a3f52',1.3);
  // a crate on its way up
  if(m.pop&&m.pop[0]!==V.pop){V.pop=m.pop[0];V.popQ=m.pop;K.shake(.12)}
  if(V.popQ){const u=1-(V.popQ[3]-clock)/.7;if(u>=1||u<-.2){V.crate.visible=false;if(u>=1&&u<2)K.burst(V.popQ[1],.3,V.popQ[2],10,2.5);V.popQ=null}else{V.crate.visible=true;V.crate.position.set(D[0]+(V.popQ[1]-D[0])*u,.6+4.6*Math.sin(Math.max(0,u)*Math.PI)*.9,D[1]+(V.popQ[2]-D[1])*u);V.crate.rotation.set(u*5,u*3,0)}}
  // burrows: lids, warnings, and an arrow at your feet towards the next one
  let hot=null,hd=1e9;m.holes.forEach((s,i)=>{const[x,z]=holeAt(t,i),w=m.warn.includes(i),A=V.alarm[i],P=V.plates[i];P.visible=!!s;P.position.set(x,0,z);A.visible=w&&V.t%.5<.34;A.position.set(x,.07,z);if(w){const d=hyp(x-me.x,z-me.z);if(d<hd){hd=d;hot=[x,z]}if(Math.random()<dt*20)K.bit(x+K.rnd(-.9,.9),.2,z+K.rnd(-.9,.9),K.rnd(-1,1),K.rnd(1.5,3.5),K.rnd(-1,1),.7,'#a79fa9',K.rnd(.6,1.2))}});
  if(m.holes.length>5){const[x,z]=holeAt(t,5);V.dug.visible=true;V.dug.position.set(x,0,z)}
  if(m.bigT&&Math.random()<dt*30){K.shake(.1)}
  V.arrow.visible=!!hot&&hd>6&&!me.out&&!inShip(t,me);if(V.arrow.visible){const u=Math.atan2(hot[0]-me.x,hot[1]-me.z),r=1.5+.18*Math.sin(V.t*9);V.arrow.position.set(me.x+Math.sin(u)*r,.08,me.z+Math.cos(u)*r);V.arrow.rotation.y=u;V.arrow.material.opacity=.95}
  // the next thing to do
  const q=me.out?null:nextStep(K,t,m,me),far=q&&hyp(q[0]-me.x,q[1]-me.z);V.next.visible=V.under.visible=!!q&&far>.4;if(q){const dr=q[0]===D[0]&&q[1]===D[1];V.next.position.set(q[0],(dr?6.6:1.5)+.16*Math.sin(V.t*4.4),q[1]);V.next.scale.setScalar(dr?1.8:1);V.next.rotation.y=V.t*1.6;V.under.position.set(q[0],.06,q[1]);V.under.scale.setScalar(dr?4.6:1+.08*Math.sin(V.t*4.4))}
  // turrets turn to what they shoot at. While you carry one, a ring shows its reach
  let n=0,mine=false;for(const b of goods(K))if(b.kind==='turret'){const h=V.heads[n]||=V.head();n++;if(b.by===me)mine=true;h.visible=!b.by;if(b.by)continue;h.position.set(b.x,0,b.z);let a=null,d=N.turret.range;for(const e of K.people)if(K.ALIEN[e.role]&&!e.dead&&!(e.down>0)&&e.x>600){const l=hyp(e.x-b.x,e.z-b.z);if(l<d){d=l;a=e}}const to=a?Math.atan2(a.x-b.x,a.z-b.z):Math.sin(V.t*.5+n*2)*.9+n;let w=to-h.rotation.y;w=Math.atan2(Math.sin(w),Math.cos(w));h.rotation.y+=w*Math.min(1,dt*(a?10:1.5))}
  for(;n<V.heads.length;n++)V.heads[n].visible=false;V.reach.visible=mine;if(mine)V.reach.position.set(me.x,.06,me.z);
  // the big one is drawn bigger
  if(m.big){const a=K.people.find(a=>a.id===m.big);if(a?.fig){a.barY=3.7;a.fig.root.scale.multiplyScalar(1.75)}}
  // falling rocks: a circle that fills, then the rock
  let k=0;for(const r of m.rocks||[]){const Q=V.spots[k]||=(()=>{const R=(a,b)=>{const q=new T.Mesh(new T.RingGeometry(a,b,40).rotateX(-Math.PI/2),flat('#ff5a46',.85));t.root.add(q);return q},s=new T.Mesh(new T.IcosahedronGeometry(.75,1).scale(1,.85,1.15),K.mat.low);{const g=s.geometry,c=new Float32Array(g.attributes.position.count*3).fill(.42);g.setAttribute('color',new T.BufferAttribute(c,3))}t.root.add(s);return{a:R(.93,1),b:R(.01,1),s}})();k++;const u=1-(r[3]-clock)/N.rocks.lead;Q.a.visible=Q.b.visible=Q.s.visible=true;Q.a.position.set(r[1],.07,r[2]);Q.a.scale.setScalar(N.rocks.r);Q.b.position.set(r[1],.06,r[2]);Q.b.scale.setScalar(Math.max(.01,N.rocks.r*clamp(u,0,1)));Q.b.material.opacity=.38;const h=Math.max(0,1-u)*34;Q.s.position.set(r[1]+h*.35,h,r[2]-h*.2);Q.s.rotation.set(V.t*4,V.t*3,0);if(!V.bang.includes(r[0])&&u>.97){V.bang=[...V.bang.slice(-9),r[0]];K.burst(r[1],.4,r[2],26,6);if(hyp(r[1]-me.x,r[2]-me.z)<14)K.shake(.35)}}
  for(;k<V.spots.length;k++)for(const q of Object.values(V.spots[k]))q.visible=false;
  if(V.dust){const v=V.dir||=new T.Vector3;K.cam.getWorldDirection(v);const c=inShip(t,me)?1.25:1;V.dust.scale.setScalar(c);V.dust.position.set(me.x,0,me.z).addScaledVector(v,-7/Math.max(.2,-v.y));if(!calm&&Math.random()<dt*22){const u=Math.random()*6.28,r=K.rnd(2,9);K.bit(me.x+Math.cos(u)*r,K.rnd(.3,2.2),me.z+Math.sin(u)*r,-6,K.rnd(-.2,.3),2.4,K.rnd(.5,.9),'#c9bab2',K.rnd(.3,.7))}}}
}
