/* FARVOID VII, shuttle sortie: DEAD WEIGHT
   A dead ship full of things asleep. Creep past them in the dark and carry out what you can, or carry a spare
   core to the reactor and wake the ship: the locked rooms open, the lights come on, and so does everything else.
   One file, one place. It talks to the game only through the kit (K, t). Local x and z are metres in the plan below;
   t.at(x,z) turns them into the world, so the ship can be mirrored. Rules (begin, step, noise) run on the host.
   view() draws, on every screen. m = t.data is what this trip remembers; net() and apply() carry what a guest needs. */
{const T=window.THREE;
/* ---------- ALL THE NUMBERS. Arrays of three are for danger 1, 2 and 3 ---------- */
const N={
  // how far a player is heard, in metres. A sleeper needs a clear line for footsteps; walls stop them. Shots go through walls
  hear:{still:.7,creep:2,walk:4,drop:5,dash:7,shot:12},
  creepAt:.64,                 // up to this share of your full speed counts as creeping
  stir:[.95,.8,.65],           // seconds inside the ring before a sleeper wakes. It twitches and lifts its head all that time
  settle:1.6,                  // seconds for one that nearly woke to sink back
  bang:{sure:.5,edge:.35},     // a bang wakes everything inside this share of its reach; further out it only startles them, down to `edge` at the rim
  sleepers:[12,15,19],
  lost:3.5,                    // seconds without seeing anyone before one that woke in the dark gives up, goes back and sleeps
  open:[['salvage',14],['fuel',10],['salvage',10],['power',10],['air',10],['salvage',8]],          // the rooms anyone can walk into: about 60
  shut:[['salvage',22],['fuel',14],['power',14]], bridge:[['salvage',22]],                          // Hold A and the Bridge: about 70, and what wakes pays another 20
  fit:6,fitTwo:3,              // seconds to start the reactor; with two cores the first takes fitTwo
  spareCore:10,                // what a core is worth if you carry it home instead
  lights:[0,2.5,5,7.5,10],     // seconds after the start when each part of the ship lights up, from the reactor to the bridge
  wake:[5,[20,17,13]],         // the first and the last sleeper wake this many seconds after the start
  vents:{first:12,every:[45,36,28],warn:2.6,size:[2,4,5],most:[8,10,12]},      // more climb in this long after the last sleeper woke, then every so often
  warm:{ear:1.25,fit:.5},      // Still warm: sleepers in the light hear further, and the reactor starts in half the time
  nest:{every:13,most:4,burn:5,pays:20},
  raiders:4,seesAhead:8,seesBehind:2.5,haul:[35,55]};
/* ---------- where things can be ---------- */
const NAPS={Spine:[['skitter',-7.5,-1.35],['skitter',7.2,1.35],['skitter',16.5,-1.3],['skitter',-17.4,-1.3]],
  Reactor:[['skitter',-23.4,4.6],['lurcher',-23.6,-4.2],['skitter',-30,2.4],['lurcher',-29.6,-2.6]],
  'Hold B':[['skitter',-10.4,6.6],['skitter',-9.4,7.4],['skitter',-15.6,6.6],['lurcher',-8,5],['lurcher',-14.6,9]],
  Cabins:[['skitter',-17.2,-4.6],['skitter',-12.8,-5.6],['skitter',-10.6,-4.6],['lurcher',-14.2,-7.6]],
  Galley:[['lurcher',1.2,-7],['skitter',-4.8,-7],['skitter',3.6,-7]],
  'Sick bay':[['lurcher',14.6,5.4],['skitter',9.4,5],['skitter',17.6,5.2]],
  'Hold A':[['skitter',10,-8],['skitter',11.2,-8.7],['lurcher',17,-4.6],['skitter',14.4,-9.6]],
  Bridge:[['grey',25.6,-3],['grey',24.4,3.2]]};
// sleepers are handed out in this order until there are enough
const ORDER=['Hold B','Cabins','Hold A','Galley','Sick bay','Reactor','Spine','Bridge','Hold A','Sick bay','Hold B','Reactor','Cabins','Spine','Hold A','Hold B','Galley','Cabins','Bridge','Reactor','Sick bay','Spine','Hold B'];
const SPOTS={'Hold B':[[-9,10],[-15.4,9.2],[-18.6,8.2],[-7.2,7.4]],Cabins:[[-9.4,-8.4],[-14,-8.6],[-12.8,-3.5]],Galley:[[-6,-4.2],[4.2,-3.8],[4,-8.4]],'Sick bay':[[14.4,7.9],[18.5,3.8],[10,5.9]],Reactor:[[-29.6,6.2],[-31,-2.6],[-25.4,-6.8]]};
const ROOMS=['Hold B','Reactor','Sick bay','Cabins','Galley','Hold B'];          // one of N.open goes in each, in this order; a bigger crew finds more
const LOCKED={A:[[8,-10],[13.6,-10],[16.9,-4.2],[7,-3.8]],Bridge:[[28,4.6],[28.4,-4.8]]};
const CORES=[['Sick bay',17.2,7.6],['Galley',-6.2,-8],['Cabins',-18.9,-5.7]];
const VENTS=[[-18.6,1.2],[18.6,1.3],[-6,-8.8],[-6.4,3.4],[6.4,3.4],[24.4,5.2],[-22,-7]];
const NEST=[18.7,-11],PILE=[8,4.2],REACTOR=[-27,0];
const FINDS=[{id:'log',name:"Captain's log",line:'Contacts now show their twist before you go.',at:[27.2,1.5]},{id:'cat',name:"Ship's cat",line:'It walks the station and catches a pest every few minutes.',at:[27.6,-1.5]},{id:'coldbox',name:'Cold box',line:'The medbay heals the crew twice as fast.',at:[10.8,-9.8]}];
/* ---------- small helpers ---------- */
const hyp=Math.hypot,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),geo=(q,c,x=0,y=0,z=0)=>[q.translate(x,y,z),c],box=(w,h,d)=>new T.BoxGeometry(w,h,d),cyl=(a,b,h,n=14)=>new T.CylinderGeometry(a,b,h,n),orb=(r,a=12,b=8)=>new T.SphereGeometry(r,a,b);
const put=(b,L)=>{for(const[q,c]of L)b.geo(q,c)};
const lvl=(L,t)=>L[clamp(t.danger-1,0,2)];
const local=(t,x,z)=>t.loc(x,z);
const here=(t,p)=>{if(p.out>0||p.drift||p.fly)return false;const[x,z]=local(t,p.x,p.z);return Math.abs(x)<40&&Math.abs(z)<40};
const inShuttle=(t,p)=>{const[x,z]=local(t,p.x,p.z);return Math.abs(x)<2.6&&z>8.3};
const crew=(K,t)=>K.players.filter(p=>here(t,p));
const dark=t=>t.data.ph===0,shuffle=(L,r)=>{L=[...L];for(let i=L.length;i--;){const j=r()*(i+1)|0;[L[i],L[j]]=[L[j],L[i]]}return L};
// what the flat rings and signs are drawn with. Plain materials the game already uses, so nothing new has to be prepared mid-play
const flat=(c,o=.9)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false});

/* ---------- laying out a ship: sleepers, crates and cores, then proof that a patient player can reach everything ---------- */
function plan(K,t){
  const r=t.rng,want=lvl(N.sleepers,t)+Math.round((t.foes-1)*5),many=t.crates;
  const roll=()=>{const naps=[],left={};for(const k in NAPS)left[k]=shuffle(NAPS[k],r);
    for(let i=0;naps.length<want&&i<ORDER.length;i++){const k=ORDER[i];if(!left[k].length)continue;const[role,x,z]=left[k].pop();const X=x+(r()-.5)*.9;naps.push({role,room:k,x:X,z:z+(r()-.5)*(k==='Spine'?.2:.9),ear:t.data.side*(X+7.3)>0?N.warm.ear:1})}
    const crates=[],free={};for(const k in SPOTS)free[k]=shuffle(SPOTS[k],r);const n=Math.round(N.open.length*many);
    for(let i=0;i<n;i++){let k=ROOMS[i%ROOMS.length];if(!free[k].length)k=Object.keys(free).find(q=>free[q].length);if(!k)break;const[x,z]=free[k].pop(),[kind,v]=N.open[i%N.open.length];crates.push({kind,n:v,x,z,room:k})}
    const cores=shuffle(CORES,r).slice(0,t.twist==='coldstart'?2:1).map(q=>({x:q[1],z:q[2]}));
    return{naps,crates,cores}};
  let best=null;for(let i=0;i<30;i++){const L=roll(),bad=unreached(K,t,L);if(!bad.length){best=L;break}if(!best||bad.length<best.bad.length)best=Object.assign(L,{bad})}
  // still something out of reach: take away whichever sleeper guards it too well
  while(best.bad?.length&&best.naps.length){const q=best.bad[0];best.naps.sort((a,b)=>hyp(b.x-q.x,b.z-q.z)-hyp(a.x-q.x,a.z-q.z)).pop();best.bad=unreached(K,t,best)}
  const A=shuffle(LOCKED.A,r),B=shuffle(LOCKED.Bridge,r),k=Math.round(N.shut.length*many)-N.shut.length;best.shut=[...N.shut.map((q,i)=>[...q,...A[i]]),...N.bridge.map((q,i)=>[...q,...B[i]])];if(k>0){best.shut.push(['salvage',12,...A[3]]);if(k>1)best.shut.push(['power',12,...B[1]])}
  return best}
// everything worth walking to that cannot be reached at a creep without once stepping inside a sleeper's ring
const SAFE=.35,STEP=.5,GX=134,GZ=62,X0=-33.5,Z0=-13.5;
function floorOf(K,t){return t.data.floor||=(()=>{const f=new Uint8Array(GX*GZ);for(let j=0;j<GZ;j++)for(let i=0;i<GX;i++)f[j*GX+i]=K.open(...t.at(X0+(i+.5)*STEP,Z0+(j+.5)*STEP))?1:0;return f})()}
function quiet(K,t,L){const f=floorOf(K,t).slice();for(const a of L.naps){const R=N.hear.creep*(a.ear||1)+SAFE,[ax,az]=t.at(a.x,a.z);
    for(let j=Math.max(0,(a.z-R-Z0)/STEP|0);j<=Math.min(GZ-1,(a.z+R-Z0)/STEP|0);j++)for(let i=Math.max(0,(a.x-R-X0)/STEP|0);i<=Math.min(GX-1,(a.x+R-X0)/STEP|0);i++){const x=X0+(i+.5)*STEP,z=Z0+(j+.5)*STEP;if(f[j*GX+i]&&hyp(x-a.x,z-a.z)<R&&K.sight(...t.at(x,z),ax,az))f[j*GX+i]=0}}
  const s=((12-Z0)/STEP|0)*GX+((0-X0)/STEP|0),seen=new Uint8Array(GX*GZ),todo=[s];if(!f[s])return seen;seen[s]=1;
  while(todo.length){const c=todo.pop();for(const q of[c-1,c+1,c-GX,c+GX])if(f[q]&&!seen[q]){seen[q]=1;todo.push(q)}}return seen}
function unreached(K,t,L){const S=quiet(K,t,L),near=(x,z,R)=>{for(let j=Math.max(0,(z-R-Z0)/STEP|0);j<=Math.min(GZ-1,(z+R-Z0)/STEP|0);j++)for(let i=Math.max(0,(x-R-X0)/STEP|0);i<=Math.min(GX-1,(x+R-X0)/STEP|0);i++)if(S[j*GX+i]&&hyp(X0+(i+.5)*STEP-x,Z0+(j+.5)*STEP-z)<R)return true;return false};
  return[...L.crates,...L.cores].filter(q=>!near(q.x,q.z,.95)).concat(near(...REACTOR,3.4)?[]:[{x:REACTOR[0],z:REACTOR[1]}])}

/* ---------- noise and sleep ---------- */
// how far this player is heard right now, from how fast they really move. A friend's walking arrives in small jumps, so it is smoothed longer
function heard(K,t,p,dt){const h=p.dwE||={x:p.x,z:p.z,v:0,r:0};if(dt>0){const d=hyp(p.x-h.x,p.z-h.z),v=d>3?0:d/dt;h.v+=(v-h.v)*Math.min(1,dt/(p.remote?.35:.12))}h.x=p.x;h.z=p.z;
  const s=h.v/Math.max(1,(p.speed||4)/(p.creep?.5:1)),H=N.hear;return h.r=s<.12?H.still:s<N.creepAt?H.creep:H.walk}
const wakeUp=(K,t,a)=>{const m=t.data;if(!a.nap)return;a.nap=false;a.pose=null;a.stir=a.sure=0;a.seen=t.clock;a.look=0;a.cd=.6;a.hunt=0;m.woke++;m.lastWoke=t.clock;
  if(dark(t)){for(const b of m.naps)if(b.nap&&b!==a&&hyp(b.x-a.x,b.z-a.z)<1.8)b.stir=Math.min(.95,(b.stir||0)+.45);if(t.clock-(m.told??-9)>6){m.told=t.clock;t.say(m.woke<3?'Something woke up':'More of them are awake',1)}}};
const sleep=(t,a)=>{a.nap=true;a.pose='nap';a.stir=0;a.sure=0;a.path=[];a.foe=null;a.aiming=false;a.charge=0;a.hp0=a.hp};
const lieDown=(K,t,a)=>{sleep(t,a);a.x=a.home[0];a.z=a.home[1];a.face=a.home[2]};
// one sleeper, one step. Returns true while the mission moves it, false to let the game's own hunting take over
function mind(K,t,a,dt){const m=t.data;if(a.dead)return false;
  if(a.nap){a.path=[];a.going=0;const since=t.clock-m.at;
    if(a.hp<(a.hp0??a.hp)||m.ph>0&&since>=a.wakeAt){wakeUp(K,t,a);return false}
    if(a.sure>0){a.pose='stir';if((a.sure-=dt)<=0)wakeUp(K,t,a);return true}
    let loud=false;if(dark(t))for(const p of m.crew){const d=hyp(p.x-a.x,p.z-a.z);if(d<(p.dwE?.r||0)*(a.ear||1)&&K.sight(p.x,p.z,a.x,a.z)){loud=true;a.at=p;break}}
    a.stir=clamp((a.stir||0)+(loud?dt/lvl(N.stir,t):-dt/N.settle),0,1);if(a.stir>=1){wakeUp(K,t,a);return false}
    a.pose=a.stir>.02?'stir':'nap';return true}
  // they keep out of the shuttle and its light: with nobody else about they hang back in the spine, so there is always a place to catch your breath
  let near=null,nd=1e9;if(m.raiders.some(q=>!(q.down>0)&&K.far(q,a)<9))nd=0;else for(const p of m.crew){const d=hyp(p.x-a.x,p.z-a.z);if(d<nd){nd=d;near=p}}
  if(near&&inShuttle(t,near)&&!dark(t)){if(!a.lurk){a.lurk=t.at((a.id%2?1:-1)*(6.5+a.id%5*2),(a.id%3-1)*.9);a.path=[];a.foe=null;a.aiming=false;a.charge=0;a.lunging=0;a.hunt=0;if(once(m,'refuge'))t.say('They keep out of the shuttle. Catch your breath')}
    if(hyp(a.x-a.lurk[0],a.z-a.lurk[1])<1.2)a.path=[];else if(!a.path.length&&(a.hunt-=dt)<=0){a.hunt=1;K.route(a,...a.lurk)}return true}a.lurk=null;
  if(!dark(t))return false;
  // in the dark it hunts what it can see, and gives up when it has lost you: back to its corner and to sleep
  if((a.peek=(a.peek||0)-dt)<=0){a.peek=.25;const far=a.going2?7:13;for(const p of m.crew)if(!inShuttle(t,p)&&hyp(p.x-a.x,p.z-a.z)<far&&K.sight(a.x,a.z,p.x,p.z)){a.seen=t.clock;break}
    for(const q of m.raiders)if(!(q.down>0)&&K.far(q,a)<9&&K.sight(a.x,a.z,q.x,q.z)){a.seen=t.clock;break}}
  if(t.clock-a.seen<N.lost){a.going2=false;return false}
  if(!a.going2){a.going2=true;a.path=[];a.hunt=0;a.foe=null;a.aiming=false;a.charge=0;a.lunging=0;a.back=t.clock}
  a.speed=(a.walk||=a.speed)*.6;if(hyp(a.x-a.home[0],a.z-a.home[1])<.6||t.clock-a.back>25){a.going2=false;a.speed=a.walk;if(t.clock-a.back>25)a.home=[a.x,a.z,a.face];lieDown(K,t,a);return true}
  if(!a.path.length&&(a.hunt-=dt)<=0){a.hunt=1;K.route(a,a.home[0],a.home[1])}return true}
// a bang somewhere: close by it wakes them for sure (after the twitch), further off it only startles them
function bang(K,t,x,z,r,walls){const m=t.data;m.bang=[(m.bang?.[0]||0)+1,x,z,r];for(const a of m.naps){if(!a.nap){if(a.going2&&hyp(a.x-x,a.z-z)<r)a.seen=t.clock;continue}
    const d=hyp(a.x-x,a.z-z)/(a.ear||1);if(d>r||walls&&!K.sight(x,z,a.x,a.z))continue;const k=d/r<N.bang.sure?1:1-(1-N.bang.edge)*(d/r-N.bang.sure)/(1-N.bang.sure);
    if(k>=1){if(!(a.sure>0))a.sure=lvl(N.stir,t)}else{a.stir=Math.min(1,(a.stir||0)+k*.7);if(a.stir>=1&&!(a.sure>0))a.sure=.3}}}

/* ---------- Not alone: four raiders who got here first. They walk and shoot by the kit's rules; the mission sends them to fetch crates, which they stack in the sick bay ---------- */
const BEAT=[[[15,0],[9,5.6],[17,6],[1,0]],[[-3,-5.4],[-12,-4.2],[-16,0],[-1,0]]];
function addRaiders(K,t){const m=t.data;t.feud(true);for(let i=0;i<N.raiders;i++){const L=BEAT[i%2],o=i<2?0:.9,B=L.map(q=>t.at(q[0]+o,q[1]+(i<2?0:.7))),a=K.foe('raider',...B[0],{patrol:B});a.leg=0;a.mind=(q,dt)=>hauls(K,t,q,dt);m.raiders.push(a)}m.haulT=N.haul[1]}
const drop=(a,x,z)=>{const b=a.loot;a.loot=null;if(b&&b.by===a){b.by=null;b.x=x??a.x;b.z=z??a.z;b.age=0}a.carry=false};
function hauls(K,t,a,dt){const m=t.data;if(a.down>0||a.beaten||a.foe||a.alert>0){a.want=null;if(a.pose==='work')a.pose=null;if(a.loot)drop(a);return false}
  if(a.loot){a.look-=dt;if(a.look<=0)return false;const[x,z]=a.pile;a.speed=2.4;if(hyp(a.x-x,a.z-z)<1.4)drop(a,x,z);else if(!a.path.length&&(a.hunt-=dt)<=0){a.hunt=.6;K.route(a,x,z)}return true}
  const b=a.want;if(!b)return false;if(b.by||!K.boxes.includes(b)){a.want=null;a.pose=null;return false}a.look-=dt;if(a.look<=0)return false;a.speed=2.2;
  if(hyp(b.x-a.x,b.z-a.z)>1.2){if(!a.path.length&&(a.hunt-=dt)<=0){a.hunt=.6;if(!K.route(a,b.x,b.z))a.want=null}return true}
  a.path=[];a.pose='work';a.face=Math.atan2(b.x-a.x,b.z-a.z);if((a.stay-=dt)<=0){a.pose=null;a.want=null;a.loot=b;b.by=a;a.carry=true;const n=m.piled=(m.piled||0)+1;a.pile=t.at(PILE[0]+n%3*.8,PILE[1]+(n/3|0)*.7);b.piled=true;a.hunt=0}return true}
function haulers(K,t,dt){const m=t.data;m.raiders=m.raiders.filter(a=>K.people.includes(a));if(!m.raiders.length||(m.haulT-=dt)>0)return;m.haulT=N.haul[0]+t.rng()*(N.haul[1]-N.haul[0]);
  const a=m.raiders.find(a=>!a.foe&&!a.loot&&!a.want&&!(a.down>0));if(!a)return;const b=m.crates.filter(b=>!b.by&&K.boxes.includes(b)&&!b.piled&&!b.shut&&!m.crew.some(p=>K.far(p,b)<6)).sort((p,q)=>K.far(p,a)-K.far(q,a))[0];if(b){a.want=b;a.stay=4;a.hunt=0;a.path=[]}}

/* ---------- the reactor ---------- */
function ignite(K,t){const m=t.data;m.ph=1;m.at=t.clock;m.last=lvl(N.wake[1],t);m.vt=m.last+N.vents.first;const L=m.naps.filter(a=>a.nap).sort((a,b)=>local(t,a.x,a.z)[0]-local(t,b.x,b.z)[0]);L.forEach((a,i)=>a.wakeAt=N.wake[0]+(m.last-N.wake[0])*(i+t.rng()*.6)/L.length);
  for(const a of m.naps)if(!a.nap){a.seen=t.clock;a.going2=false}m.fits.forEach(f=>f.off());m.fits=[];t.say('Reactor online. Every door is opening, and everything is waking up',1);t.red(true)}
function fitCore(K,t,p){const m=t.data,b=m.sp.find(b=>b.kind==='core'&&b.by===p);if(b){K.take(b);m.sp.splice(m.sp.indexOf(b),1)}m.fitted++;if(m.fitted>=m.need)ignite(K,t);else{t.say('One core is in. It needs one more',1);m.fits.forEach(f=>f.off());m.fits=[addFit(K,t)]}}
const addFit=(K,t)=>{const m=t.data,[x,z]=t.at(...REACTOR),last=m.fitted===m.need-1;return K.fix({x,z,r:3.6,secs:(last?N.fit:N.fitTwo)*(t.twist==='warm'?N.warm.fit:1),verb:last?'Wake the ship':'Fit the core',can:p=>m.sp.some(b=>b.kind==='core'&&b.by===p),done:p=>fitCore(K,t,p)})};
// one more climbs in, already awake
function come(K,t,role,x,z,emerge=.6){const a=K.foe(role,...t.at(x,z),{emerge,sense:0,post:false});a.home=[a.x,a.z,0];a.seen=t.clock;a.mind=(b,dt)=>mind(K,t,b,dt);t.data.extra.push(a);return a}
const once=(m,k)=>m.said[k]?false:m.said[k]=1;
// things said when somebody walks up to something, once each
function tips(K,t,p){const m=t.data,[x,z]=local(t,p.x,p.z),core=m.sp.some(b=>b.kind==='core'&&b.by===p);
  if(dark(t)){if(hyp(x-REACTOR[0],z-REACTOR[1])<4.6)if(core){if(once(m,'warn'))t.say('Start it and Hold A and the Bridge open. It also wakes everything aboard',1)}else if(once(m,'cold'))K.tell(p,t.twist==='warm'?'The reactor is still warm. One spare core would start it':'The reactor is dead. A spare power core would start it');
    if(core&&once(m,'core'))t.say('A power core! The reactor at the far end takes '+(m.need>1?'two':'one')+'. Or carry it home for '+N.spareCore+' salvage');
    if((hyp(x-12,z)<2.6||hyp(x-4.4,z+7.4)<2)&&once(m,'holdA'))K.tell(p,'Hold A is packed with crates. Its doors need power');if(hyp(x-19.4,z)<2.6&&once(m,'bridge'))K.tell(p,'The Bridge is locked until the power is back')}
  for(const b of m.sp)if(b.kind!=='core'&&b.by===p&&once(m,'find'))t.say(m.find.name+'! Get it to the shuttle',1)}

(window.FV_SITES??={}).deadweight={id:'deadweight',title:'Dead Weight',line:'A dead ship full of things asleep. Take what you can carry, quietly.',pal:'metal',col:'coral',air:false,tank:300,creep:true,pays:'Crates, and a find on the bridge',start:[0,12],N,
 twists:{warm:{n:'Still warm',line:'Half the ship still has its lights. What sleeps there sleeps lightly.'},nesting:{n:'Nesting',line:'Something in Hold A keeps hatching.'},notalone:{n:'Not alone',line:'Four raiders got here first. Noise will set them and the sleepers on each other.'},coldstart:{n:'Cold start',line:'The reactor needs two cores.'}},
 finds:FINDS.map(({id,name,line})=>({id,name,line})),
 // the dark, in four strips from the reactor to the bridge: the lights come back one strip at a time
 dark:[[-33,-20.3,-12.6,12.6],[-20.3,-5.2,-12.6,12.6],[-7.3,5.3,-12.6,8.3],[5.3,33,-12.6,9.9]],
 rooms:[{n:'Spine',b:[-20,20,-2,2],c:'must'},{n:'Reactor',b:[-32,-20.6,-8,8],c:'teal'},{n:'Bridge',b:[20.6,31,-6,6],c:'rose'},{n:'Cabins',b:[-20,-7.6,-9.5,-2.6],c:'rose'},{n:'Galley',b:[-7,5,-9.5,-2.6],c:'must'},{n:'Hold A',b:[5.6,20,-12,-2.6],c:'coral'},{n:'Hold B',b:[-20,-5.6,2.6,12],c:'coral'},{n:'Airlock',b:[-3,3,2.6,8],c:'bone'},{n:'Sick bay',b:[5.6,20,2.6,9.5],c:'teal'},{n:'Shuttle',b:[-2.2,2.2,8.6,16.6],hold:1,air:1,noroof:1,c:'bone',floor:['#d8cbb9','#e2d6c5','#cfc2b0']}],
 doors:[[-20.3,0,'x',3.4],[20.3,0,'x',3.4,2.6,{n:'bridge',locked:true}],[-14,-2.3,'z'],[-1,-2.3,'z'],[12,-2.3,'z',4,2.6,{n:'holdA',locked:true}],[-12,2.3,'z',4],[0,2.3,'z',4],[12,2.3,'z'],[0,8.3,'z',3],[-20.3,6,'x',3],[-7.3,-6.5,'x',2.8],[20.3,-4.4,'x',2.6],[5.3,-7.4,'x',2.8,2.6,{n:'galley',locked:true}]],
 props:[['deadcore',-27,0],['cells',-31.2,-5.5,90],['cells',-31.2,5.2,90],['desk',-23.5,-6.7,0],['desk',29.6,-3,-90],['desk',29.6,0,-90],['desk',29.6,3,-90],['bed',-18.8,-8,0,{c:'#a8506a'}],['bed',-16.2,-8,0,{c:'#5f7f94'}],['bed',-11.6,-8,0,{c:'#5a7f4e'}],['lockers',-8.4,-4.2,-90,{n:2,c:'#a08d92'}],['counter',-1,-8.8,0],['table',-3.7,-5.2,0,{c:'#f0b84a'}],['table',2.4,-5.2,0,{c:'#ff7a5c'}],
  ['rack',8.4,-11.3,0],['rack',12.4,-11.3,0,{k:2}],['crates',18.4,-6.2,-90,{k:2}],['loader',14.6,-7,90],['rack',-17.6,11.2,180,{k:2}],['rack',-13.4,11.2,180],['crates',-17.8,5,90,{k:1}],['medbed',8.2,7.9,180],['medbed',11.8,7.9,180,{scan:1}],['lockers',18.6,7,-90,{n:3,c:'#f1ecef'}],['bench',-17,1.6,180],['bench',6,1.6,180],['plant',-9.5,1.5],['helm',0,15.2,180],['seat',-1.4,13.4,180],['seat',1.4,13.4,180],...VENTS.map(v=>['grate',...v])],
 extra:{
  // the reactor, cold: the glowing column is drawn by view() once it runs
  deadcore(b){put(b,[geo(cyl(2.1,2.3,.3,24),'#5c4a5e',0,.15,0),geo(cyl(1.1,1.3,.8,20),'#6d5b6e',0,.6,0),geo(cyl(.6,.6,1.5,16),'#2c3440',0,1.7,0),geo(cyl(1.2,1,.6,20),'#6d5b6e',0,2.6,0)]);for(let i=0;i<6;i++){const u=i*1.047;b.geo(box(.16,2.3,.16).translate(Math.cos(u)*1.25,1.3,Math.sin(u)*1.25),'#f0b84a')}return{round:2.2,tall:1}},
  grate(b){b.geo(box(1.1,.03,1.1).translate(0,.015,0),'#3a2f42');for(let i=0;i<5;i++)b.geo(box(.94,.03,.08).translate(0,.04,-.36+i*.18),'#7d7080');return{}}},
 things:{
  core:{name:'Power core',col:'#ffd27a',draw(b){put(b,[geo(cyl(.2,.2,.5,14),'#ffd27a',0,.3,0),geo(cyl(.26,.26,.1,14),'#5d6578',0,.06,0),geo(cyl(.26,.26,.1,14),'#5d6578',0,.56,0),geo(box(.06,.5,.06),'#5d6578',.22,.3,0),geo(box(.06,.5,.06),'#5d6578',-.22,.3,0)])}},
  log:{name:'Captain\'s log',col:'#a8506a',load:1,draw(b){put(b,[geo(box(.42,.1,.32),'#a8506a',0,.12,0),geo(box(.38,.07,.29),'#fff6ea',.02,.12,.01),geo(box(.42,.02,.32),'#8b3f58',0,.18,0),geo(box(.12,.02,.12),'#ffd27a',0,.195,0)])}},
  coldbox:{name:'Cold box',col:'#5fd0c0',load:1,draw(b){put(b,[geo(box(.56,.4,.4),'#f1ecef',0,.2,0),geo(box(.6,.08,.44),'#5fd0c0',0,.42,0),geo(box(.3,.04,.06),'#5d6578',0,.5,0),geo(box(.16,.05,.02),'#e2483d',0,.24,.21),geo(box(.05,.16,.02),'#e2483d',0,.24,.21)])}},
  cat:{name:'Ship\'s cat',col:'#e08a3c',load:1,draw(b){const c='#e08a3c',w='#fff1df';put(b,[geo(orb(.2,14,10).scale(1,.8,1.5),c,0,.24,0),geo(orb(.15,12,9),c,0,.4,.3),geo(orb(.08,8,6).scale(1,.7,.8),w,0,.36,.42),geo(new T.ConeGeometry(.06,.12,4),c,-.08,.55,.29),geo(new T.ConeGeometry(.06,.12,4),c,.08,.55,.29),geo(box(.03,.03,.02),'#2b2230',-.05,.42,.445),geo(box(.03,.03,.02),'#2b2230',.05,.42,.445),geo(new T.TorusGeometry(.17,.035,6,14,3.4).rotateX(Math.PI/2),c,.1,.12,-.26)]);for(const x of[-.1,.1])for(const z of[-.16,.18])b.geo(cyl(.04,.045,.16,7).translate(x,.08,z),w)}}},

 begin(K,t){const m=t.data={host:true,ph:0,at:0,woke:0,naps:[],extra:[],sp:[],crates:[],raiders:[],fits:[],said:{},fitted:0,need:t.twist==='coldstart'?2:1,vt:9e9,vent:null,nest:t.twist==='nesting'?1:0,nestT:8,side:t.twist==='warm'?t.rng()<.5?-1:1:0,crew:[]};
  if(m.side)for(const i of m.side<0?[0,1]:[3])t.dark(i,0);      // Still warm: that side has its lights, and whatever sleeps there hears further
  const L=plan(K,t);m.plan=L;
  for(const q of L.naps){const[x,z]=t.at(q.x,q.z),a=K.foe(q.role,x,z,{nap:true,sense:0,post:false,mind:(b,dt)=>mind(K,t,b,dt)});a.home=[x,z,a.face];a.ear=q.ear;sleep(t,a);m.naps.push(a)}
  for(const q of L.crates)m.crates.push(K.crate(q.kind,q.n,...t.at(q.x,q.z)));for(const[k,n,x,z]of L.shut){const b=K.crate(k,n,...t.at(x,z));b.shut=true;m.crates.push(b)}
  for(const q of L.cores)m.sp.push(K.special('core',...t.at(q.x,q.z),this.things.core));
  // one find a trip: one they do not have yet, if there is one
  const F=FINDS.filter(f=>!t.owned(f.id));if(F.length){m.find=F[t.rng()*F.length|0];m.sp.push(K.special(m.find.id,...t.at(...m.find.at),this.things[m.find.id]))}
  if(t.twist==='notalone')addRaiders(K,t);m.fits=[addFit(K,t)];
  t.say('Everything in here is asleep. Your ring shows how far they hear you')},

 step(K,t,dt){const m=t.data,since=t.clock-m.at;m.crew=crew(K,t);
  for(const p of m.crew){heard(K,t,p,dt);const d=p.dashT>0;if(d&&!p.dwD&&dark(t))bang(K,t,p.x,p.z,N.hear.dash,true);p.dwD=d;tips(K,t,p)}
  if(t.twist&&t.clock>5&&once(m,'twist'))t.say(this.twists[t.twist].line);
  // a spare core carried into the shuttle is sold. The find is handled in loaded()
  for(const b of[...m.sp])if(b.kind==='core'&&b.by&&m.crew.includes(b.by)&&inShuttle(t,b.by)){K.take(b);m.sp.splice(m.sp.indexOf(b),1);t.pay(N.spareCore);t.say('Spare core stowed: '+N.spareCore+' salvage')}
  haulers(K,t,dt);
  if(m.ph===0)return;
  // the ship comes back a strip at a time, then its doors, then its beds
  for(let i=0;i<4;i++)if(since>N.lights[i])t.dark(i,0);if(since>N.lights[3]){t.door.holdA.open();t.door.galley.open()}if(since>N.lights[4]){t.door.bridge.open();if(!m.beds){m.beds=1;t.use('medbed')}}
  if(m.ph===1&&since>m.last+.5){m.ph=2;t.red(false)}
  if(m.nest&&since>N.lights[3]){if(!m.burn){const[X,Z]=t.at(...NEST);m.burn=K.fix({x:X,z:Z,r:2.3,secs:N.nest.burn,verb:'Burn the nest',can:()=>!!m.nest,done:()=>{m.nest=0;m.burn.off();t.pay(N.nest.pays);t.say('Nest burned out. The goo is worth '+N.nest.pays+' salvage',1);K.burst(X,.8,Z,26,5)}})}
    if((m.nestT-=dt)<=0){m.nestT=N.nest.every;if(m.extra.filter(a=>a.fromNest&&!a.dead).length<N.nest.most)come(K,t,'skitter',NEST[0]-1.3,NEST[1]+1.2).fromNest=1}}
  // more of them find a way in through the vents until you leave
  if(m.vent){if(t.clock>=m.vent[1]){const v=VENTS[m.vent[0]],n=Math.round(lvl(N.vents.size,t)*t.foes);m.wave=(m.wave||0)+1;for(let i=0;i<n;i++)come(K,t,i===0&&m.wave%2===0?'lurcher':i===1&&m.wave%3===0&&(t.lvl||1)>1?'grey':i===2&&(t.lvl||1)>2?'lurcher':'skitter',v[0]+(t.rng()-.5)*.7,v[1]+(t.rng()-.5)*.7,.6+i*.15);m.vent=null}}
  else if(t.clock-m.at>m.vt){m.vt=t.clock-m.at+lvl(N.vents.every,t);if([...m.naps,...m.extra].filter(a=>!a.dead&&!a.nap).length<lvl(N.vents.most,t)){let b=-1,bs=-1;VENTS.forEach((v,i)=>{const[x,z]=t.at(...v),d=Math.min(...m.crew.map(p=>hyp(p.x-x,p.z-z)),40);if(d<6||!K.open(x,z))return;const s=-Math.abs(d-11)+t.rng()*8+50;if(s>bs){bs=s;b=i}});if(b>=0){m.vent=[b,t.clock+N.vents.warn];if(once(m,'vents'))t.say('Something is moving in the vents',1)}}}
  for(let i=m.extra.length;i--;)if(m.extra[i].dead&&!K.people.includes(m.extra[i]))m.extra.splice(i,1)},

 // shots go through walls, a crate set down does not. Nothing in the shuttle is heard
 noise(K,t,x,z,r,who){if(!t.data.host||r<N.hear.shot&&inShuttle(t,{x,z}))return;bang(K,t,x,z,r>=12?N.hear.shot:N.hear.drop,r<12)},
 loaded(K,t,b){const m=t.data;if(m.find&&b.kind===m.find.id){m.sp=m.sp.filter(q=>q!==b);m.got=true;if(t.find(m.find.id))t.say(m.find.name+' is safe aboard. '+m.find.line,1)}
  t.count('crates',(m.loaded=(m.loaded||0)+(b.kind===m.find?.id?0:1)),'Crates');if(m.crates.every(b=>!K.boxes.includes(b))&&(!m.find||m.got))t.over('Nothing left out there')},
 map(K,t,q){const m=t.data;if(m.ph===0&&K.held(K.me).some(b=>b.kind==='core')&&q.blink)q.dot(...t.at(...REACTOR),q.big?9:6,'#ffd27a','#1d1528')},

 // what a guest needs to draw it: phase, seconds since the start, which vent rattles, the nest, the lit side, cores in, the last bang
 net(K,t){const m=t.data;return[m.ph,Math.round(m.at*10)/10,m.last||0,m.vent?m.vent[0]:-1,m.nest,m.bang?m.bang.map(v=>Math.round(v*10)/10):0]},
 apply(K,t,s){if(Array.isArray(s))Object.assign(t.data,{ph:s[0],at:s[1],last:s[2],vent:s[3]>=0?[s[3]]:null,nest:s[4],bang:s[5]||t.data.bang})},

 view(K,t,dt){const m=t.data;if(m.ph===undefined)return;const V=m.V||=look(K,t),me=K.me,since=t.clock-m.at;V.t+=dt;
  const left=m.last-since;t.timer(m.ph===1&&left>0?{text:'Everything awake in',left,of:m.last,hot:true}:null);
  // the ring on the floor: how far you are heard
  const on=m.ph===0&&here(t,me)&&!inShuttle(t,me)&&!me.out,r=m.host?me.dwE?.r||N.hear.still:heard(K,t,me,dt);V.r+=(r-V.r)*Math.min(1,dt*10);V.on+=((on&&r>N.hear.still?1:0)-V.on)*Math.min(1,dt*8);const R=V.ring;R.visible=V.on>.02;if(R.visible){const loud=clamp((V.r-N.hear.creep)/(N.hear.walk-N.hear.creep),0,1);R.position.set(me.x,.05,me.z);R.scale.setScalar(V.r);R.material.color.setRGB(.3+.7*loud,.9-.35*loud,.8-.7*loud);R.material.opacity=V.on*(.5+.35*loud)}
  // a bang runs out over the floor to where it can be heard
  if(m.bang&&m.bang[0]!==V.bangN){V.bangN=m.bang[0];if(m.ph===0){V.bangT=0;V.wave.position.set(m.bang[1],.05,m.bang[2]);V.bangR=m.bang[3]}}
  V.bangT+=dt;V.wave.visible=V.bangT<.6;if(V.wave.visible){V.wave.scale.setScalar(Math.max(.1,V.bangR*Math.min(1,V.bangT/.35)));V.wave.material.opacity=.8*(1-V.bangT/.6)}
  sleepers(K,t,m,V,dt);
  V.column.visible=m.ph>0&&(K.calm||since>.6||Math.sin(since*40)>0);if(V.column.visible)V.column.scale.set(1+.03*Math.sin(V.t*5),1,1+.03*Math.sin(V.t*5));
  V.nest.visible=!!m.nest;if(m.nest)V.nest.scale.setScalar(1+.04*Math.sin(V.t*2.4));
  if(m.vent){const[x,z]=t.at(...VENTS[m.vent[0]]);if(Math.random()<dt*26)K.bit(x+(Math.random()-.5)*.8,.1,z+(Math.random()-.5)*.8,(Math.random()-.5)*1.5,1+Math.random()*2,(Math.random()-.5)*1.5,.5,Math.random()<.5?'#7dff6a':'#a89aa8',.7);V.alarm.visible=Math.sin(V.t*16)>-.3;V.alarm.position.set(x,.06,z)}else V.alarm.visible=false}};

/* ---------- drawing ---------- */
function look(K,t){const add=m=>{t.root.add(m);return m},ringG=(a,b)=>new T.RingGeometry(a,b,56).rotateX(-Math.PI/2);
  const V={t:0,r:N.hear.still,on:0,bangN:t.data.bang?.[0]||0,bangT:9,bangR:1,stars:[]};
  V.ring=add(new T.Mesh(ringG(.955,1),flat('#5fd0c0',.6)));V.wave=add(new T.Mesh(ringG(.94,1),flat('#ffd27a')));V.wave.visible=false;V.alarm=add(new T.Mesh(ringG(.62,.74),flat('#ff5a46')));V.alarm.visible=false;
  const[rx,rz]=t.at(...REACTOR);V.column=add(new T.Mesh(cyl(.64,.64,1.5,16),new T.MeshBasicMaterial({color:'#8ff0dd'})));V.column.position.set(rx,1.7,rz);V.column.visible=false;
  const G=V.nest=add(new T.Group),[nx,nz]=t.at(...NEST);G.position.set(nx,0,nz);const sk=new T.MeshStandardMaterial({color:'#5a2f42',roughness:.6}),gl=new T.MeshBasicMaterial({color:'#7dff6a'});for(const[x,z,r]of[[0,0,.62],[-.75,.2,.42],[-.2,.8,.46],[.5,.55,.3]]){const a=new T.Mesh(orb(r,14,10).scale(1,1.25,1),sk),b=new T.Mesh(orb(r*.45,10,8),gl);a.position.set(x,r*.9,z);b.position.set(x-.12,r*1.5,z+r*.62);a.castShadow=true;G.add(a,b)}G.visible=false;
  V.sign=i=>V.stars[i]||=(()=>{const q=signs(),s=add(new T.Mesh(new T.PlaneGeometry(1,1),q.huh)),o=add(new T.Mesh(ringG(.86,1),flat('#ffc15a')));s.userData.keep=1;s.renderOrder=9;o.renderOrder=3;return{s,o}})();return V}
// the two signs over a sleeper that is waking. Made once and kept
let SG=null;const signs=()=>SG||=(()=>{const mk=(bg,ch)=>{const c=document.createElement('canvas');c.width=c.height=96;const x=c.getContext('2d');x.fillStyle='#1d1528';x.beginPath();x.arc(48,48,46,0,7);x.fill();x.fillStyle=bg;x.beginPath();x.arc(48,48,39,0,7);x.fill();x.fillStyle=x.strokeStyle='#1d1528';x.lineCap='round';if(ch){x.lineWidth=11;x.beginPath();x.arc(48,37,14,-2.9,1.1);x.lineTo(48,58);x.stroke()}else{x.beginPath();x.moveTo(40,20);x.lineTo(56,20);x.lineTo(52,58);x.lineTo(44,58);x.fill()}x.beginPath();x.arc(48,74,7,0,7);x.fill();const q=new T.CanvasTexture(c);q.colorSpace=T.SRGBColorSpace;return new T.MeshBasicMaterial({map:q,transparent:true,depthTest:false})};return{huh:mk('#ffc15a',1),hey:mk('#ff5a46',0)}})();
// the kit folds sleepers up. Here: eyes shut while asleep, flickering as they stir, a head that lifts, and a sign that grows over it
function sleepers(K,t,m,V,dt){let n=0;
  for(const a of K.people){if(!K.ALIEN[a.role]||a.hidden||a.dead)continue;const nap=!!a.nap,st=a.pose==='stir',f=a.fig,big=a.role!=='skitter',eyes=f.root.userData.rigs?.[1];
    if(!nap&&a.wasNap)a.flash=.9;a.wasNap=nap;a.sv=nap?m.host?Math.max(a.stir||0,a.sure>0?.85:0):clamp((a.sv||0)+(st?dt/.8:-dt/1.6),0,1):0;a.flash=Math.max(0,(a.flash||0)-dt);
    if(eyes)eyes.visible=!nap||a.sv>.12&&Math.sin(V.t*(8+20*a.sv)+a.id)>.6-1.4*a.sv;if(nap&&st&&a.zz>.5)f.body.position.y+=a.sv*(big?.34:.07);
    const v=nap?a.sv:a.flash>0?1:0;if(v<.03)continue;const S=V.sign(n++),k=nap?.55+.6*v:1.25;S.s.visible=S.o.visible=true;S.s.material=v>.72?signs().hey:signs().huh;S.s.position.set(a.x,(big?1.5:1.1)+.5*v,a.z);S.s.quaternion.copy(K.cam.quaternion);S.s.scale.setScalar(k*.8);
    S.o.position.set(a.x,.06,a.z);S.o.scale.setScalar(nap?.75+(1-v)*.9:1+(.9-a.flash)*2.2);S.o.material.color.set(v>.72?'#ff5a46':'#ffc15a');S.o.material.opacity=nap?.35+.6*v:a.flash}
  for(;n<V.stars.length;n++)V.stars[n].s.visible=V.stars[n].o.visible=false}
}
