/* FARVOID VII, shuttle sortie: FINDERS KEEPERS
   The raiders have your things in a vault under a rock. Go in by the back, stay out of the light they shine on the floor,
   cuff the ones who are not looking, and carry it all out again. If it goes loud it is a gunfight you can still win, for less.
   One file, one place. It talks to the game only through the kit (K, t). Local x and z are metres in the plan below.
   Rules (begin, step, can, act, noise) run on the host. view() draws, on every screen. net() and apply() carry what a guest needs.
   Calm raiders have a.nap set, which the game reads as "leave them out of auto-aim and warnings". Their own mind is `mind` below;
   once it is a fight they go back to the game's raider mind. */
{const T=window.THREE;
/* ---------- ALL THE NUMBERS. Arrays of three are for danger 1, 2 and 3 ---------- */
const N={
  raiders:[7,8,9],
  eye:{far:7.5,half:.56,time:[1.6,1.3,1.05],close:3,creep:1.4,settle:2.2,fair:.7},   // how far and how wide they look, seconds to be sure of you (half of it within `close`, longer when you creep), seconds to forget, and how long one must have been near before it can notice you at all
  hear:{creep:1.1,walk:3,dash:5.5,crate:4.5},
  walk:1.55, run:4.3, shout:7, search:9,           // metres a second on the round and to the bell; who hears a shout; seconds before they give up looking for you
  cuff:1.1, untie:3, ring:1.4,                     // seconds
  cut:2, code:2.5, open:1, weld:20, grate:9, cage:3, ship:6, din:[10,7],      // seconds of work: a bell, the code, the vault with it and without it, the back grate, a cage, the ship. din = how far cutting the vault and the grate is heard
  hoard:[['salvage',26],['power',18],['salvage',26],['fuel',18]], side:[['fuel',12,24.6,8.4],['salvage',14,20.6,-19],['salvage',10,-19.6,15]],
  yours:{most:3,n:12}, bounty:10, prisoner:15, hostage:40,
  alarm:{first:14,every:30,two:2,most:8,times:[3,4,5],clear:45},        // seconds to the first help, between helps, how many come, the most awake at once, how often help comes at all, and how often they carry a crate off
  calm:900,                                        // seconds without a raid at home once their ship is broken
  shift:{first:150,every:120}};
/* ---------- where things are ---------- */
const DESK=[4.1,-11.4],VAULT=[0,-17],GRATE=[9.6,-20.35],BELLS=[[3.9,2.3],[-4.7,-12.6],[24.4,-.4]],CAGES=[[-23,-6.4,55],[-22.2,-1.2,115]],SHIPAT=[19,5.2],HATCH=[14.6,8.6],BACK=[0,24.6],CHAIR=[-2.6,-12.8];
const HOARD=[[-2.6,-26.4],[2.4,-27.4],[3.8,-23.6],[-4,-23],[-.4,-28.6],[.6,-24.8],[-3.6,-28.2]],PRIZE=[0,-26.6];
// rounds: where each one walks, in order. `look` = stands there and turns its head between these angles (degrees, 0 = south, 90 = east)
const ROUNDS=[
  {at:[[2.8,4],[-2.6,7.6],[-9.4,9.4],[-2.6,7.6]]},                              // the crossing and the way west
  {at:[[.6,-5.6],[0,.8],[-2.4,3.6],[0,.8]]},                                    // the den and the way south
  {at:[[11,1.4],[11.4,10.2],[18.4,12.4],[11.4,10.2]]},                          // the hangar
  {at:[[-18.4,-1.6],[-17.6,-7.4],[-11,-7.2],[-17.6,-7.4]]},                     // the cells
  {at:[[17.4,-13.8],[20.8,-17.4],[18,-7],[20.8,-17.4]]},                        // the armoury
  {at:[[-13.4,9.4],[-17.6,15.4],[-17.8,6],[-13.4,9.4]]},                        // the bunks
  {at:[[-1.4,-9.6]],look:[205,250,140,215]},                                    // at the table, mostly looking at his cards
  {at:[[2.4,-14]],look:[-55,-115,15,-90]},                                           // by the vault
  {at:[[6,7],[0,6],[0,-3],[-4,-9],[0,-3],[0,6]]}];                              // all over
const BUNKS=[[-19.4,14.2],[-14.4,15.6],[-19.8,10],[-13.2,12]];
const COVER=[[2.9,8.8,1],[-3.6,3.2,.9],[-2.9,18.4,.9],[11.2,5.8,1.1],[13.4,-1.2,1],[-13.2,14.8,.9],[-15.8,8,1],[-16.9,-4.4,1],[3,-6,1],[1.5,-9,.95],[-4.4,-6.4,.9],[16,-17,1],[21.4,-13.8,.9],[24,10.4,1.2],[19,5.2,1.9],[19,8,1.6],[19,2.4,1.6]];
const FINDS=[{id:'flag',name:'Their flag'},{id:'transponder',name:'Transponder'},{id:'repeater',name:'Repeater'}];
const FOLK=[{name:'Sol',look:{suit:'#8a6a4a',trim:'#5fd0c0',hair:'#2b2230',skin:'#8a5a42'}},{name:'Wick',look:{suit:'#7a6b9a',trim:'#f0b84a',hair:'#c9803f',skin:'#efc3a0'}},{name:'Nell',look:{suit:'#5a7f4e',trim:'#ff9a6b',hair:'#e9dccb',skin:'#c98f6b'}},{name:'Bix',look:{suit:'#5f7f94',trim:'#d98aa0',hair:'#3a2a22',skin:'#a06a4c'}}];
const TRADER={name:'Marla',look:{suit:'#3fb3a6',trim:'#fff6ea',hair:'#c4552d',skin:'#c98f6b'}};
// what they say. Sent as numbers
const SAY={huh:['Huh?','Hm?','Who is that?'],rats:['Rats. Space rats.','Pipes. Always the pipes.','I need a holiday.'],noise:['What was that?','I heard that.'],hey:['Hey! HEY!','Intruder!','They are robbing us! Us!'],mmph:['Mmph!','Not again.','I was on my break.'],free:['Not a word of this to anyone.','You got jumped? Again?'],lost:['Lost them.','Must have been the wind. In space.'],zz:['Zzz','Zzz. Five more minutes'],thanks:['Thank you. Quietly.','Took you long enough.'],stay:['Got room for one more at yours?'],marla:['Lovely timing. I had a sale on.'],led:['Fine. I will walk.','Is there food in your brig?'],psst:['Psst. Over here.','The door sticks. Pull hard.','Psst. We are very quiet passengers.']},SAYS=Object.entries(SAY).flatMap(([k,L])=>L.map((s,i)=>[k+i,s])),SAYI=Object.fromEntries(SAYS.map((q,i)=>[q[0],i]));
/* ---------- small helpers ---------- */
const hyp=Math.hypot,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lvl=(L,t)=>L[clamp(t.danger-1,0,2)],wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),rad=d=>d*Math.PI/180;
const flat=(c,o=.9)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false,side:T.DoubleSide});
const inShip=(t,p)=>{const[x,z]=t.loc(p.x,p.z);return Math.abs(x)<2.5&&z>21.3},up=p=>!p.out&&!p.drift;
const once=(m,k)=>m.said[k]?false:m.said[k]=1;
const goods=K=>K.boxes.filter(b=>b.x>600);                                // the list also holds what lies about at home, one page over
const ST=['calm','look','go','bell','fight','held','tied','led','free','nap','aboard'];
const awake=a=>a.st==='fight'||a.st==='bell',seeing=a=>a.st==='calm'||a.st==='look'||a.st==='go'||a.st==='free';
// can an eye at (x0,z0) see the floor at (x1,z1)? Walls, shut doors and the big lumps in COVER stop it. How far along the line it gets, 0 to 1
function eye(K,t,x0,z0,x1,z1){const C=t.cover||=COVER.map(c=>[...t.at(c[0],c[1]),c[2]]),D=t.shutters||=['vault','grate'].map(n=>t.door[n]),d=hyp(x1-x0,z1-z0),n=Math.ceil(d/.3),g=K.grid;
  for(let i=1;i<=n;i++){const x=x0+(x1-x0)*i/n,z=z0+(z1-z0)*i/n,c=g.at(x,z);if(c<0||g.zone[c]<0)return(i-1)/n;for(const q of C)if(hyp(x-q[0],z-q[1])<q[2]&&hyp(x0-q[0],z0-q[1])>q[2])return(i-1)/n;for(const q of D)if(q.isShut&&q.band(x,z))return(i-1)/n}return 1}
const say=(K,t,a,k)=>{const m=t.data;if(!a||a.sayT>t.clock)return;a.sayT=t.clock+2.5;const L=SAY[k],i=SAYI[k+(m.talkN%L.length)];m.talk=[...m.talk.slice(-3),[++m.talkN,a.id,i]];K.speak(a,SAYS[i][1],3)};
const settle=(a,st)=>{a.st=st;a.path=[];a.pose=null;a.t0=0;a.hunt=0};
const go=(K,a,x,z,dt)=>{a.hunt-=dt;if(a.path.length||a.hunt>0)return;a.hunt=.7;a.lostWay=K.route(a,x,z)?0:(a.lostWay||0)+1};

/* ---------- one raider ---------- */
function mind(K,t,a,dt){const m=t.data;if(a.beaten||a.down>0){if(a.led)a.led=null;return false}
  if(a.st==='aboard'||a.st==='held'||a.st==='tied')return true;
  if(a.st==='fight')return fight(K,t,a,dt);
  a.aiming=false;a.foe=null;a.nap=a.st!=='bell';
  if((a.angry||0)>5.5){alarmed(K,t,a);return true}                         // shot at
  if(t.twist==='tunnels'&&seeing(a)&&(a.bugT=(a.bugT||0)-dt)<=0){a.bugT=.3;const q=K.people.find(q=>K.ALIEN[q.role]&&q.trip&&!q.dead&&!q.nap&&K.far(q,a)<6.5&&K.sight(a.x,a.z,q.x,q.z));if(q){a.nap=false;settle(a,'fight');a.quiet=1;a.alert=5;a.last=[q.x,q.z];a.look=0;return true}}
  if(a.st==='led')return walkAlong(K,t,a,dt);
  if(a.st==='bell')return toBell(K,t,a,dt);
  if(a.st==='nap'){a.pose='lie';a.y=.12;if((a.t0+=dt)>9+a.id%5){a.t0=0;say(K,t,a,'zz')}return true}
  watch(K,t,a,dt);if(a.st==='bell'||a.st==='fight')return true;
  a.speed=N.walk;
  if(a.st==='look'){a.path=[];a.t0+=dt;if(a.at){const u=Math.atan2(a.at[0]-a.x,a.at[1]-a.z);a.face=u+(a.t0>1.4?Math.sin((a.t0-1.4)*2.4)*.7:0)}if(a.t0>(a.wary?3.4:2.4)&&a.meter<=0){say(K,t,a,'rats');settle(a,'calm');a.wait=.4}return true}
  if(a.st==='go'){if(hyp(a.at[0]-a.x,a.at[1]-a.z)<1.3||a.lostWay>2||(a.t0+=dt)>14){a.lostWay=0;const at=a.at;settle(a,'look');a.at=[at[0]+Math.sin(a.face)*2,at[1]+Math.cos(a.face)*2];a.wary=1}else{a.speed=N.walk*1.35;go(K,a,...a.at,dt)}return true}
  if(a.st==='free'){const q=a.mate;if(!q||q.st!=='tied'){a.mate=null;settle(a,'calm');return true}if(hyp(q.x-a.x,q.z-a.z)>1.3){a.speed=N.walk*1.3;go(K,a,q.x,q.z,dt);if((a.t0+=dt)>16){a.mate=null;a.blind=t.clock+20;settle(a,'calm')}return true}
    a.path=[];a.pose='work';a.face=Math.atan2(q.x-a.x,q.z-a.z);if((a.work=(a.work||0)+dt)>N.untie){a.work=0;say(K,t,a,'free');loose(q);q.wary=a.wary=1;t.say('One of them found a friend tied up, and let him go',1);settle(a,'look');a.at=[a.x+Math.sin(a.face+2)*3,a.z+Math.cos(a.face+2)*3]}return true}
  // calm: the round, or a post with a wandering eye
  if(a.path.length){return true}const R=a.round;if(R.look){const[x,z]=R.at[0];if(hyp(x-a.x,z-a.z)>.8){go(K,a,x,z,dt);return true}if((a.wait-=dt)<=0){a.leg=(a.leg+1)%R.look.length;a.wait=K.rnd(2.6,4.2)}a.face+=wrap(R.look[a.leg]-a.face)*Math.min(1,dt*2.2);return true}
  if((a.wait-=dt)>0){a.face+=Math.sin(t.clock*1.7+a.id)*dt*.8;return true}a.hunt=0;a.leg=(a.leg+1)%R.at.length;a.wait=K.rnd(.7,1.7);if(!K.route(a,...R.at[a.leg]))a.wait=1;return true}
// what it sees and hears
function watch(K,t,a,dt){const m=t.data;let best=0,who=null;const near=m.crew.some(p=>K.far(p,a)<10.5);a.fair=near?(a.fair||0)+dt:0;
  for(const p of m.crew){if(inShip(t,p))continue;const d=K.far(p,a),turn=Math.abs(wrap(Math.atan2(p.x-a.x,p.z-a.z)-a.yaw)),soft=p.creep||(p.pace||0)<3.5;
    if(d<N.eye.far&&turn<N.eye.half+(d<2?.5:0)&&a.fair>N.eye.fair&&eye(K,t,a.x,a.z,p.x,p.z)>=1){const v=1/lvl(N.eye.time,t)*(d<N.eye.close?2:1)/(soft?N.eye.creep:1);if(v>best){best=v;who=p}}
    else if(a.st==='calm'){const r=p.dashT>0||p.remote&&p.dashT>-.3?N.hear.dash:(p.pace||0)<.3?.6:soft?N.hear.creep:N.hear.walk;if(d<r&&a.fair>N.eye.fair&&eye(K,t,a.x,a.z,p.x,p.z)>=1){a.ear=(a.ear||0)+dt;if(a.ear>.35){a.ear=0;settle(a,'look');a.at=[p.x,p.z];say(K,t,a,'noise')}}else a.ear=Math.max(0,(a.ear||0)-dt*.5)}}
  if(who){a.meter=Math.min(1,a.meter+best*dt);a.at=[who.x,who.z];if(a.meter>.4&&a.st!=='look'){settle(a,'look');say(K,t,a,'huh');K.sound('button',a.x,a.z,{rate:.7,gain:1.1})}else if(a.st==='look')a.t0=Math.min(a.t0,1);if(a.meter>=1)spotted(K,t,a,who)}
  else a.meter=Math.max(0,a.meter-dt/N.eye.settle);
  // a friend tied up on the floor is worth a look
  if(a.st==='calm'&&!(a.blind>t.clock)&&(a.mateT=(a.mateT||0)-dt)<=0){a.mateT=.5;const q=m.all.find(q=>q.st==='tied'&&K.far(q,a)<6&&Math.abs(wrap(Math.atan2(q.x-a.x,q.z-a.z)-a.yaw))<N.eye.half+.2&&!m.all.some(o=>o.mate===q)&&eye(K,t,a.x,a.z,q.x,q.z)>=1);if(q){settle(a,'free');a.mate=q;a.work=0;say(K,t,a,'huh')}}}
const bells=m=>BELLS.map((b,i)=>i).filter(i=>!m.cut[i]);
function spotted(K,t,a,p){const m=t.data;m.seen++;say(K,t,a,'hey');a.meter=1;for(const q of m.all)if(q!==a&&seeing(q)&&K.far(q,a)<N.shout&&K.sight(q.x,q.z,a.x,a.z))alarmed(K,t,q,[p.x,p.z]);
  const L=m.alarm?[]:bells(m).map(i=>[i,hyp(t.at(...BELLS[i])[0]-a.x,t.at(...BELLS[i])[1]-a.z)]).sort((u,v)=>u[1]-v[1]);a.last=[p.x,p.z];
  if(L.length&&!m.all.some(q=>q.st==='bell'))runFor(t,a,L[0][0],[p.x,p.z]);else alarmed(K,t,a,[p.x,p.z])}
function runFor(t,a,i,at){settle(a,'bell');a.y=0;a.bell=i;a.nap=false;a.work=0;a.meter=1;a.last=[...at];t.say('One is running for the bell. Stop him!',1)}
function alarmed(K,t,a,at){if(a.st==='tied'||a.st==='held'||a.st==='aboard'||a.st==='led')return;settle(a,'fight');a.y=0;a.nap=false;a.quiet=0;a.meter=0;a.look=0;a.alert=8;a.sinceT=0;if(at)a.last=[...at]}
function toBell(K,t,a,dt){const m=t.data,b=t.at(...BELLS[a.bell]);if(m.cut[a.bell]||m.alarm){const L=bells(m);if(m.alarm||!L.length){t.say(m.alarm?'':'No bell left to ring');alarmed(K,t,a,a.last);return true}a.bell=L[0];a.path=[];return true}
  a.speed=N.run;if(hyp(b[0]-a.x,b[1]-a.z)>1.5){go(K,a,...b,dt);if(a.lostWay>3)alarmed(K,t,a,a.last);return true}a.path=[];a.pose='work';a.face=Math.atan2(b[0]-a.x,b[1]-a.z);if((a.work+=dt)>N.ring){ring(K,t);alarmed(K,t,a,a.last)}return true}
function ring(K,t){const m=t.data;if(m.alarm)return;m.alarm=t.clock;m.helpAt=t.clock+N.alarm.first;m.clearAt=t.clock+N.alarm.clear;t.red(true);for(const b of BELLS)K.sound('hit_metal',...t.at(...b),{rate:.5,gain:1.4});t.say('The bell! The whole rock knows you are here',1);const p=m.crew[0];for(const a of m.all)if(seeing(a)||a.st==='nap')alarmed(K,t,a,p?[p.x,p.z]:null)}
// a fight is the game's own raider mind, with two rules on top: the shuttle is out of bounds, and without an alarm they calm down again
function fight(K,t,a,dt){const m=t.data;a.nap=false;if(a.foe&&K.isPlayer(a.foe)&&inShip(t,a.foe))a.foe=null;const out=m.crew.filter(p=>!inShip(t,p));
  if(!a.foe&&a.last&&inShip(t,{x:a.last[0],z:a.last[1]}))a.last=t.at(K.rnd(-2,2),K.rnd(4,8));
  if(!out.length&&!t.twist){a.foe=null;a.aiming=false;if(a.home2===undefined||hyp(a.home2[0]-a.x,a.home2[1]-a.z)>1.5){a.home2||=t.at(K.rnd(-3,3),K.rnd(3,8));a.speed=3;go(K,a,...a.home2,dt)}else a.path=[];return true}a.home2=undefined;
  if(m.alarm&&!a.foe&&!(a.alert>0)&&out.length&&(a.tipT=(a.tipT||0)-dt)<=0){a.tipT=5;const p=out.sort((u,v)=>K.far(u,a)-K.far(v,a))[0];a.alert=6;a.last=[p.x,p.z]}      // the bell keeps them coming
  a.sinceT=a.foe?0:(a.sinceT||0)+dt;if(!m.alarm&&a.sinceT>(a.quiet?3:N.search)){a.alert=0;a.aiming=false;a.meter=0;say(K,t,a,'lost');settle(a,'calm');a.nap=true;a.wary=1;a.angry=0;return true}return false}
/* ---------- cuffs ---------- */
const cuffable=(K,t,p)=>t.data.all.filter(a=>(seeing(a)||a.st==='nap')&&a.meter<.9&&!(a.down>0)&&K.far(a,p)<1.5&&(a.st==='nap'||Math.abs(wrap(Math.atan2(p.x-a.x,p.z-a.z)-a.yaw))>1.45)).sort((u,v)=>K.far(u,p)-K.far(v,p))[0];
function cuff(K,t,p,a){const m=t.data;settle(a,'held');a.y=0;a.nap=true;a.hold=true;p.path=[];p.face=Math.atan2(a.x-p.x,a.z-p.z);const j={a,p,h:K.fix(p,{seconds:N.cuff,verb:'Cuffing',done:()=>{j.ok=1;tie(K,t,a);K.sound('door_close',a.x,a.z,{rate:1.6,gain:.6});if(once(m,'tied'))K.tell(p,'Cuffed. Leave him there, or bring him along for the bounty')}})};m.jobs.push(j)}
function tie(K,t,a){const m=t.data;settle(a,'tied');a.hold=true;a.nap=true;a.pose='sit';a.y=-.34;a.meter=0;a.hp=a.hpMax=1e6;a.aiming=false;m.tied++;say(K,t,a,'mmph');t.count('cuffed',m.tied,'Raiders cuffed')}
function loose(a){settle(a,'calm');a.hold=false;a.y=0;a.led=null;a.hp=a.hpMax=a.full;a.wait=1.5;a.meter=0}
function walkAlong(K,t,a,dt){const m=t.data,p=a.led;if(!p||!K.players.includes(p)||!up(p)){a.led=null;settle(a,'tied');a.hold=true;a.pose='sit';a.y=-.34;return true}
  if(t.aboard(a)){settle(a,'aboard');a.led=null;m.taken++;t.pay(N.bounty);t.count('taken',m.taken,'Raiders handed over');t.save(a);a.hold=true;a.st='aboard';a.y=0;t.say('One raider in the back, bounty '+N.bounty,1);return true}
  a.nap=true;a.hp=a.hpMax=1e6;const L=m.all.filter(q=>q.st==='led'&&q.led===p),k=1.2+.8*L.indexOf(a),d=K.far(a,p);a.speed=Math.max(2.4,(p.speed||3)*(d>3?1.15:1));if(d>k+.4){a.hunt-=dt;if(a.hunt<=0){a.hunt=.3;K.route(a,p.x-Math.sin(p.face)*k,p.z-Math.cos(p.face)*k)||K.route(a,p.x,p.z)}}else if(d<k)a.path=[];return true}
/* ---------- setting it up ---------- */
function add(K,t,R,o={}){const m=t.data,at=o.at||R.at[0],a=K.foe('raider',...at,{post:false,mind:(b,dt)=>mind(K,t,b,dt),face:o.face??K.rnd(-3,3)});Object.assign(a,{st:o.st||'calm',round:R,leg:o.leg||0,meter:0,wait:K.rnd(.2,1.5),nap:o.st!=='fight',t0:0,full:a.hp,hunt:0});m.all.push(a);return a}
const worldRound=t=>r=>({at:r.at.map(q=>t.at(...q)),look:r.look?.map(d=>t.turn(rad(d)))});
function help(K,t){const m=t.data;if(m.ship||m.all.filter(awake).length>=N.alarm.most)return;m.helps++;const n=Math.round(N.alarm.two*t.foes),p=m.crew[0];for(let i=0;i<n;i++){const at=K.near(...t.at(HATCH[0]+i*.8,HATCH[1]),3),a=add(K,t,m.rounds[2],{at,st:'fight'});a.extra=1;alarmed(K,t,a,p?[p.x,p.z]:null)}t.say(n>1?'More of them are coming out of their ship':'Another one is coming out of their ship',1)}
const vaultOpen=t=>!t.door.vault.isShut||!t.door.grate.isShut;
const inHoard=(t,b)=>{const[x,z]=t.loc(b.x,b.z);return hyp(x,z+24.5)<6.6};

(window.FV_SITES??={}).finderskeepers={id:'finderskeepers',title:'Finders Keepers',line:'The raiders have your things. Go and take them back.',pal:'rock',st:'rock',col:'#e2483d',air:false,tank:330,creep:true,pays:'what they stole from you, and a bit extra',start:[0,25],N,eye,ROUNDS,COVER,BELLS,DESK,VAULT,GRATE,CAGES,HOARD,lit:true,
 twists:{shift:{n:'Shift change',line:'They swap rounds every couple of minutes. You will hear it called.'},party:{n:'Party night',line:'Half of them are asleep in the bunks. Try to keep it that way.'},hostage:{n:'Hostage',line:'They have Marla, who sells you things. She is tied to a chair in the Den.'},tunnels:{n:'Things in the tunnels',line:'Something else has moved in. The raiders do not like it either.'}},
 finds:FINDS,dark:[[-36,36,-36,36]],
 rooms:[{n:'Back crack',k:'disc',x:0,z:17.4,r:4.4},{n:'Crossing',k:'disc',x:0,z:6,r:5.6},{n:'Bunk cave',k:'disc',x:-16.4,z:11.6,r:6,air:1},{n:'Cells',k:'disc',x:-19.6,z:-4.4,r:5.2,air:1},{n:'Hangar',k:'disc',x:17,z:5.4,r:9.4,pal:'metal'},{n:'Den',k:'disc',x:0,z:-9.4,r:6.4,air:1},{n:'Hoard',k:'disc',x:0,z:-24.5,r:6,c:'must'},{n:'Armoury',k:'disc',x:18.6,z:-16.4,r:5.2},
  {n:'Low tunnel',k:'tun',p:[0,17.4,0,6],w:3.2},{n:'West tunnel',k:'tun',p:[-16.4,11.6,0,6],w:3.2},{n:'Cell tunnel',k:'tun',p:[-19.6,-4.4,-16.4,11.6],w:3.2},{n:'Hangar mouth',k:'tun',p:[0,6,17,5.4],w:4},{n:'Den tunnel',k:'tun',p:[0,6,0,-9.4],w:3.4},{n:'Vault tunnel',k:'tun',p:[0,-9.4,0,-24.5],w:3.4},{n:'Cell to den',k:'tun',p:[-19.6,-4.4,0,-9.4],w:3},{n:'Gun tunnel',k:'tun',p:[17,5.4,18.6,-16.4],w:3.2},{n:'Drop shaft',k:'tun',p:[18.6,-16.4,0,-24.5],w:3},
  {n:'Shuttle',b:[-2.2,2.2,21.9,29.9],hold:1,air:1,open:1,st:'metal',c:'bone',floor:['#d8cbb9','#e2d6c5','#cfc2b0']}],
 doors:[[0,21.8,'z',3,3],[...VAULT,'z',3.4,2.6,{n:'vault',locked:true}],[...GRATE,'23.5',3,2.6,{n:'grate',locked:true}]],
 props:[['boulder',2.9,8.8,0,{r:1.05,c:'#6b5a57'}],['boulder',-3.6,3.2,40,{r:.95,c:'#6b5a57'}],['boulder',-2.9,18.4,0,{r:.95,c:'#6b5a57'}],['crates',11.2,5.8,90,{k:3}],['crates',13.4,-1.2,20,{k:1}],['boulder',-13.2,14.8,0,{r:.95,c:'#6b5a57'}],['crates',-15.8,8,-20,{k:4}],['boulder',-16.9,-4.4,0,{r:1.05,c:'#6b5a57'}],['crates',3,-6,-30,{k:2}],['boulder',1.5,-9,0,{r:1,c:'#6b5a57'}],['boulder',-4.4,-6.4,0,{r:.95,c:'#6b5a57'}],['crates',16,-17,65,{k:0}],['boulder',21.4,-13.8,0,{r:.95,c:'#6b5a57'}],['fuel',24,10.4,-130],
  ['rship',...SHIPAT],['bed',-20.6,13.6,115,{c:'#7a2f35'}],['bed',-16,16.4,180,{c:'#54465c'}],['bed',-21,9.8,80,{c:'#7a2f35'}],['cage',...CAGES[0]],['cage',...CAGES[1]],['table',-2,-11,20,{c:'#e2483d'}],['sofa',-5.2,-9.4,90,{c:'#54465c'}],['pad',...DESK,-50],['rack',-3.6,-28.6,35],['rack',3.9,-28,-42,{k:2}],['banner',0,-30.1],['lockers',21.6,-19.8,-40,{n:3,c:'#54465c'}],['banner',18.6,-21.2],...BELLS.map(b=>['bell',...b]),['helm',0,28.6,180],['seat',-1.4,26.8,180],['seat',1.4,26.8,180]],
 extra:{
  // a brass bell on a post. The bell itself hangs in view(), because it swings and can be cut down
  bell(b,g,o,R,K){const{bx,cy}=K;cy(b,'#4a3f52',.34,.42,.16,0,.08,0,8);bx(b,'#7a5a3c',.13,2.1,.13,0,1.1,0);bx(b,'#7a5a3c',.8,.12,.12,.32,2.1,0);bx(b,'#7a5a3c',.08,.5,.08,.2,1.86,0,0);return{round:.36,tall:1}},
  cage(b,g,o,R,K){const{bx}=K,c='#4a5263';bx(b,'#3a2f42',2.3,.06,2,0,.03,0);bx(b,c,2.4,.12,2.1,0,2.15,0);for(let i=0;i<9;i++){bx(b,c,.06,2.1,.06,-1.12+i*.28,1.08,-.98)}for(const s of[-1,1])for(let i=0;i<7;i++)bx(b,c,.06,2.1,.06,s*1.13,1.08,-.84+i*.3);bx(b,'#7a5a3c',1.7,.1,.45,0,.42,-.68);return{foot:[2.4,2.1],tall:1}},
  // the desk with the code on it
  pad(b,g,o,R,K){const{bx,cy}=K;bx(b,'#7a5a3c',1.5,.09,.75,0,.78,0);for(const x of[-.65,.65])bx(b,'#4a3f52',.1,.76,.65,x,.38,0);bx(b,'#fff6ea',.34,.02,.44,.1,.84,.05,.2);bx(b,'#fff6ea',.3,.02,.4,-.38,.84,0,-.3);cy(b,'#e2483d',.07,.06,.14,.58,.9,-.12,10);bx(b,'#2b2230',.42,.3,.3,-.42,.99,-.2);return{foot:[1.5,.8]}},
  banner(b,g,o,R,K){const{bx}=K;bx(b,'#4a3f52',1.9,.09,.09,0,2.5,0);bx(b,'#a02c34',1.6,1.5,.05,0,1.7,0);b.geo(new T.CircleGeometry(.42,18).translate(0,1.75,.04),'#efe3d3');bx(b,'#a02c34',.12,.12,.02,-.15,1.8,.05);bx(b,'#a02c34',.12,.12,.02,.15,1.8,.05);bx(b,'#a02c34',.4,.06,.02,0,1.58,.05);return{}},
  // their ship: squat, patched and rude
  rship(b,g,o,R,K){const{bx,cy}=K,h='#4f4358',r='#c23a34',m='#7d7080';b.geo(new T.CylinderGeometry(1.35,1.6,5.4,10).rotateX(Math.PI/2).scale(1,.82,1).translate(0,1.55,0),h);b.geo(new T.ConeGeometry(1.35,1.7,10).rotateX(Math.PI/2).scale(1,.82,1).translate(0,1.55,3.5),r);b.geo(new T.SphereGeometry(.72,14,9).scale(1,.7,1.4).translate(0,2.55,1.7),'#1d2a36');
    for(const s of[-1,1]){bx(b,r,1.5,.14,2.2,s*1.9,1.3,-1.2);b.geo(new T.CylinderGeometry(.44,.52,2.4,12).rotateX(Math.PI/2).translate(s*2.35,1.3,-1.4),m);b.geo(new T.CylinderGeometry(.36,.3,.2,12).rotateX(Math.PI/2).translate(s*2.35,1.3,-2.65),'#241a2c');bx(b,m,.18,1.1,.18,s*1.1,.5,1.6);bx(b,m,.18,1.1,.18,s*1.1,.5,-1.8);bx(b,m,.6,.08,.6,s*1.1,.05,1.6);bx(b,m,.6,.08,.6,s*1.1,.05,-1.8)}
    bx(b,r,.14,1.3,1.5,0,3,-1.8);bx(b,'#8a7a86',.9,.7,.06,.9,1.9,.6,1.2);return{foot:[3.4,6.4,.4],tall:1}}},
 things:{
  flag:{name:'Their flag',col:'#c23a34',load:1,draw(b,K){const{bx,cy}=K;b.geo(new T.CylinderGeometry(.03,.03,1,8).rotateZ(Math.PI/2).translate(0,.18,0),'#7a5a3c');b.geo(new T.CylinderGeometry(.13,.13,.74,12).rotateZ(Math.PI/2).translate(0,.18,0),'#c23a34');bx(b,'#efe3d3',.12,.28,.28,0,.18,0)}},
  transponder:{name:'Transponder',col:'#5fd0c0',load:1,draw(b,K){const{bx,cy}=K;bx(b,'#4a5263',.52,.3,.36,0,.16,0);bx(b,'#5fd0c0',.3,.12,.02,-.06,.2,.19);cy(b,'#8a96ad',.015,.015,.5,.2,.55,0,6);b.geo(new T.SphereGeometry(.045,8,6).translate(.2,.82,0),'#ff5a46')}},
  repeater:{name:'Repeater',col:'#8a96ad',load:1,draw(b,K){const{bx}=K;bx(b,'#2b2230',.16,.2,.8,0,.22,0);bx(b,'#c23a34',.18,.08,.3,0,.27,-.1);for(const x of[-.04,.04])b.geo(new T.CylinderGeometry(.03,.03,.5,8).rotateX(Math.PI/2).translate(x,.24,.6),'#8a96ad');bx(b,'#443650',.1,.2,.12,0,.08,-.2)}}},

 begin(K,t){const m=t.data={host:1,all:[],alarm:0,helpAt:0,clearAt:0,code:0,ship:0,cut:[0,0,0],cages:[0,0],seen:0,tied:0,taken:0,folk:[],jobs:[],crew:[],talk:[],talkN:0,said:{},dinT:0,bugs:[],helps:0,shiftAt:t.twist==='shift'?N.shift.first:9e9,marla:0,mine:[]};
  m.rounds=ROUNDS.map(worldRound(t));const n=lvl(N.raiders,t)+(t.crew>2?1:0),order=[0,2,3,7,4,1,5,6,8];for(let i=0;i<n&&i<order.length;i++){const k=order[i],R=m.rounds[k],/* the two nearest the way in start at the far end of their round */doze=t.twist==='party'&&[1,4,5,8].includes(k);if(doze){const q=BUNKS[m.bed=(m.bed??-1)+1],a=add(K,t,R,{at:K.near(...t.at(...q),3),st:'nap'});a.pose='lie'}else{const S=t.at(...BACK),L=R.at.map((q,i)=>i).sort((i,j)=>hyp(R.at[j][0]-S[0],R.at[j][1]-S[1])-hyp(R.at[i][0]-S[0],R.at[i][1]-S[1])),leg=R.look?0:L[k<2?0:t.rng()*L.length|0];add(K,t,R,{leg,at:R.look?null:K.near(...R.at[leg],2)})}}
  // the hoard
  const L=[...HOARD],put=(k,v,x,z)=>{const p=K.near(...t.at(x,z),2)||t.at(x,z);return K.crate(k,v,...p)};let i=0;for(let c=0,q=Math.round(N.hoard.length*t.crates);c<q&&i<L.length;c++)m.mine.push(put(...N.hoard[c%N.hoard.length],...L[i++]));
  const own=Math.min(N.yours.most,K.stolen|0);for(let c=0;c<own&&i<L.length;c++){const b=put(['fuel','power','air'][c%3],N.yours.n,...L[i++]);b.yours=1;m.mine.push(b)}m.own=own;
  for(const s of N.side)put(...s);const F=FINDS.filter(f=>!t.owned(f.id));if(F.length){m.find=F[t.rng()*F.length|0];K.special(m.find.id,...(K.near(...t.at(...PRIZE),2)||t.at(...PRIZE)),this.things[m.find.id])}
  // the people they are holding
  const names=K.people.filter(a=>a.moved).map(a=>a.name),free=FOLK.filter(f=>!names.includes(f.name));CAGES.forEach((c,j)=>{const f=free[j]||FOLK[j],u=rad(c[2]),seat=t.at(c[0]-Math.sin(u)*.5,c[1]-Math.cos(u)*.5),a=K.person(f.look,...seat,{name:f.name});a.hold=true;a.pose='sit';a.y=-.02;a.face=a.yaw=t.turn(u);m.folk.push({a,j,st:'in',look:f.look});
    const x=t.at(c[0]+Math.sin(u)*1.7,c[1]+Math.cos(u)*1.7);K.fix({x:x[0],z:x[1],r:1.5,secs:N.cage,verb:'Open cage',can:()=>!m.cages[j],done:p=>{m.cages[j]=1;K.sound('door_open',...x,{rate:1.4,gain:.8});const q=K.near(...x,2)||x;a.hold=false;a.pose=null;a.y=0;a.x=q[0];a.z=q[1];K.follow(a,p);say(K,t,a,'thanks');t.say(f.name+' is following '+(t.crew>1?p.name:'you')+'. Walk them to the shuttle')}})});
  if(t.twist==='hostage'){const q=K.near(...t.at(...CHAIR),2),a=K.person(TRADER.look,...q,{name:TRADER.name});a.hold=true;a.pose='sit';a.y=-.3;const f={a,j:9,st:'in',look:TRADER.look};m.folk.push(f);K.fix({x:q[0],z:q[1],r:1.6,secs:N.cage,verb:'Untie Marla',can:()=>!m.marla,done:p=>{m.marla=1;a.hold=false;a.pose=null;a.y=0;K.follow(a,p);say(K,t,a,'marla')}})}
  if(t.twist==='tunnels'){t.feud(true);for(const[x,z]of[[-18.2,3.4],[-17.4,5.2],[17.8,-6.4],[17.2,-4.6],[-9.4,-6.6],[-8.2,-7.4]].slice(0,4+t.danger-1))m.bugs.push(K.foe('skitter',...(K.near(...t.at(x,z),2)||t.at(x,z)),{nap:true}))}
  // things to work at
  const spot=(q,o)=>{const[x,z]=t.at(...q);return K.fix({x,z,...o})};
  BELLS.forEach((b,j)=>spot(b,{r:1.7,secs:N.cut,verb:'Cut the bell',can:()=>!m.cut[j]&&!m.alarm,done:()=>{m.cut[j]=1;K.sound('hit_metal',...t.at(...b),{rate:.8,gain:.5});const n=bells(m).length;t.say(n?'One bell fewer. '+n+' left':'No bells left. Nobody can call for help',1)}}));
  spot(DESK,{r:1.9,secs:N.code,verb:'Read the code',can:()=>!m.code&&!vaultOpen(t),done:()=>{m.code=1;K.sound('button',...t.at(...DESK));t.say('The code is 1 2 3 4 5. The vault is just past the Den',1)}});
  const openV=()=>{t.door.vault.open();t.say(m.own?'The vault is open. Some of this is yours. All of it is now':'The vault is open. Help yourself',1)};
  spot(VAULT,{r:2.1,secs:N.open,verb:'Open vault',can:p=>t.door.vault.isShut&&(m.code||inHoard(t,p)||t.loc(p.x,p.z)[1]<VAULT[1]),done:openV});spot(VAULT,{r:2.1,secs:N.weld,verb:'Cut the vault',can:p=>t.door.vault.isShut&&!m.code&&t.loc(p.x,p.z)[1]>VAULT[1],done:openV});
  spot(GRATE,{r:2.1,secs:N.grate,verb:'Cut the grate',can:()=>t.door.grate.isShut,done:()=>{t.door.grate.open();t.say('The back way into the hoard is open',1)}});
  spot([SHIPAT[0]-2.9,SHIPAT[1]+.2],{r:1.7,secs:N.ship,verb:'Break their ship',can:()=>!m.ship,done:()=>{m.ship=1;K.sound('power_down',...t.at(...SHIPAT.slice(0,2)));m.helpAt=0;t.calm=N.calm;t.say('Their ship is going nowhere. No raids at home for a good while',1);t.count('ship',1,'Raider ship broken')}});
  t.say('Keep out of the light they shine on the floor. The vault code is in the Den')},

 step(K,t,dt){const m=t.data;m.crew=K.players.filter(up);
  if(m.start===undefined){m.start=1;for(const p of K.players){p.armed=false;p.foe=null;p.aiming=false;for(const g of p.guns||[]){g.h.visible=false;g.q.visible=true}}}      // guns away: this starts quietly
  if(t.twist&&t.clock>8&&once(m,'twist'))t.say(this.twists[t.twist].line);
  for(let i=m.jobs.length;i--;){const j=m.jobs[i];if(j.ok){m.jobs.splice(i,1);continue}if(j.p.fixing!==j.h.f){m.jobs.splice(i,1);j.h.off();if(j.a.st==='held'){j.a.hold=false;settle(j.a,'look');j.a.nap=true;spotted(K,t,j.a,j.p)}}}
  for(let i=m.all.length;i--;)if(!K.people.includes(m.all[i]))m.all.splice(i,1);
  // noisy work
  if((m.dinT-=dt)<=0){m.dinT=1;for(const p of m.crew){const v=p.fixing?.verb;if(v==='Cut the vault')K.noise(p.x,p.z,N.din[0],p);else if(v==='Cut the grate')K.noise(p.x,p.z,N.din[1],p)}}
  if(m.alarm&&!m.ship&&t.clock>=m.helpAt){m.helpAt=t.clock+N.alarm.every;help(K,t);if(m.helps>=lvl(N.alarm.times,t)){m.helpAt=9e8;t.say('Their ship is empty. That is the last of them',1)}}
  for(const a of m.all)if(a.extra&&a.beaten){a.extra=0;t.pay(-3)}                 // the ones called in are worth nothing, so a long gunfight is not a living
  if(m.alarm&&!m.ship&&t.clock>=m.clearAt){m.clearAt=t.clock+N.alarm.clear;const b=goods(K).find(b=>!b.by&&m.mine.includes(b)&&inHoard(t,b)&&!m.crew.some(p=>K.far(p,b)<7));if(b){K.take(b);t.say('They have moved a crate out of the Hoard',1)}}
  if(t.clock>=m.shiftAt-10&&!m.called&&!m.alarm){m.called=1;t.say('Shift change in 10 seconds',1)}if(t.clock>=m.shiftAt){m.shiftAt=t.clock+N.shift.every;m.called=0;if(!m.alarm){const W=m.all.filter(a=>seeing(a)),R=W.map(a=>a.round);W.forEach((a,i)=>{a.round=R[(i+1)%R.length];a.leg=0;if(a.st==='calm'){a.path=[];a.wait=K.rnd(0,1)}});t.say('Shift change. Everyone is on the move')}}
  // somebody in a cage has seen you
  if((m.psst=(m.psst??3)-dt)<=0){m.psst=1;const f=m.folk.find(f=>f.st==='in'&&f.a.hold&&m.crew.some(p=>K.far(p,f.a)<6.5&&K.sight(p.x,p.z,f.a.x,f.a.z)));if(f){m.psst=9;say(K,t,f.a,'psst')}}
  // people on their way out
  for(const f of m.folk){if(f.st!=='in')continue;const a=f.a;if(a.hold)continue;if(!a.lead&&!(a.down>0)){const p=m.crew.find(p=>K.far(p,a)<1.7);if(p)K.follow(a,p)}if(t.aboard(a)||a.dragged&&t.aboard(a.dragged)){f.st='safe';const n=f.j===9?N.hostage:N.prisoner;t.pay(n);t.save(a);m.saved=(m.saved||0)+1;t.count('saved',m.saved,'Prisoners freed');const stay=f.j!==9&&once(m,'stay');if(stay)t.join({name:a.name,look:f.look});t.say(a.name+' is aboard'+(f.j===9?'. She says the next one is on the house. She means '+n+' salvage':', and grateful: '+n+' salvage'),1);if(stay)say(K,t,a,'stay')}}
  // first time close behind one of them
  if(!m.said.back)for(const p of m.crew)if(m.all.some(a=>seeing(a)&&K.far(a,p)<4.5&&Math.abs(wrap(Math.atan2(p.x-a.x,p.z-a.z)-a.yaw))>1.9)){m.said.back=1;K.tell(p,'Behind him. Creep up close and press Cuff')}
  if(vaultOpen(t)&&!goods(K).some(b=>inHoard(t,b)||b.by&&m.mine.includes(b)||m.mine.includes(b))&&once(m,'over')){if(!m.alarm&&m.got>=m.mine.length)(t.deeds||=[]).push('weepers');if(!m.alarm)t.say('Not a sound. They will think it was each other',1);t.over('The hoard is empty. Fly home')}},

 can(K,t,p){const m=t.data;if(!m.all||!up(p))return null;const a=K.held(p).length?null:cuffable(K,t,p);if(a)return{id:'cuff:'+a.id,text:'Cuff',icon:'M7 9a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM17 9a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM10.500 12h3M7 9V6M17 9V6'};
  const q=m.all.find(q=>q.st==='tied'&&K.far(q,p)<1.4);if(q&&m.all.filter(a=>a.led===p).length<3&&!goods(K).some(b=>!b.by&&K.far(b,p)<1.1))return{id:'lead:'+q.id,text:'Bring along',icon:'M5 12h13M12 6l6 6-6 6'};return null},
 act(K,t,p,id){const m=t.data,[w,n]=id.split(':'),a=m.all.find(a=>a.id===+n);if(!a)return;if(w==='cuff')cuff(K,t,p,a);else if(a.st==='tied'){settle(a,'led');a.hold=false;a.y=0;a.led=p;say(K,t,a,'led')}},
 noise(K,t,x,z,r,who){const m=t.data,shots=[];if(!m.all||r<12&&inShip(t,{x,z}))return;if(r===5)r=N.hear.crate;for(const a of m.all){const d=hyp(a.x-x,a.z-z);if(d>r||a===who)continue;if(a.st==='nap'){if(r>=12)alarmed(K,t,a,[x,z]);else if(d<r*.6){settle(a,'look');a.y=0;a.at=[x,z];say(K,t,a,'noise')}continue}if(!seeing(a))continue;if(r>=12)shots.push(a);else if(a.st!=='go'){say(K,t,a,'noise');settle(a,'go');a.at=[x,z];a.lostWay=0}else a.at=[x,z]}
  if(shots.length&&!m.alarm&&!m.all.some(q=>q.st==='bell')){const L=bells(m).flatMap(i=>shots.map(a=>[i,a,K.far(a,{x:t.at(...BELLS[i])[0],z:BELLS[i][1]})])).sort((u,v)=>u[2]-v[2])[0];if(L){shots.splice(shots.indexOf(L[1]),1);runFor(t,L[1],L[0],[x,z])}}for(const a of shots)alarmed(K,t,a,[x,z]);
  for(const b of m.bugs)if(b.nap&&!b.dead&&hyp(b.x-x,b.z-z)<r)K.wake(b)},
 loaded(K,t,b){const m=t.data;if(m.find&&b.kind===m.find.id){if(t.find(m.find.id))t.say(m.find.name+' is aboard. Ours now',1);return}m.got=(m.got||0)+1;t.count('crates',m.got,'Crates taken back');if(b.yours){t.back=(t.back||0)+1}},

 net(K,t){const m=t.data;return[Math.round(m.alarm*10)/10,Math.round((m.helpAt||0)*10)/10,m.code,m.ship,m.cut.join(''),m.cages.join(''),m.talk,m.all.map(a=>[a.id,ST.indexOf(a.st),Math.round(a.meter*6)])]},
 apply(K,t,s){if(!Array.isArray(s))return;const m=t.data;Object.assign(m,{alarm:s[0],helpAt:s[1],code:s[2],ship:s[3],cut:[...String(s[4])].map(Number),cages:[...String(s[5])].map(Number),rows:s[7]||[]});for(const q of s[6]||[])if(q[0]>(m.heard||0)){if(m.heard!==undefined||(s[6]||[]).length<2){const a=K.people.find(a=>a.id===q[1]);if(a&&SAYS[q[2]])K.speak(a,SAYS[q[2]][1],3)}m.heard=q[0]}m.heard??=0},

 map(K,t,q){const m=t.data;if(!m.cut)return;for(const s of crowd(K,m))if(s.st!=='aboard')q.dot(s.a.x,s.a.z,q.big?6:3.6,s.st==='tied'||s.st==='led'?'#5fd0c0':awakeS(s.st)?'#ff5a46':'#ffb13d','#1d1528');BELLS.forEach((b,i)=>{if(!m.cut[i]&&!m.alarm)q.dot(...t.at(...b),q.big?5:2.6,'#ffd27a','#1d1528')});
  const n=goal(K,t,m,K.me);if(n&&q.blink)q.dot(...n.at,q.big?9:5,'#ffd27a','#1d1528')},
 list(K,t){const m=t.data;if(!m.cut)return[];const L=[],n=goal(K,t,m,K.me),c=crowd(K,m);if(n)L.push({s:'Next step',c:'#ffd27a',t:n.text,x:n.at[0],z:n.at[1]});const b=bells(m).length;L.push({s:'Raiders',c:m.alarm?'#ff5a46':'#ffb13d',t:m.alarm?'The alarm is up':c.filter(s=>['calm','look','go','free','nap'].includes(s.st)).length+' of them, and none the wiser'});if(b&&!m.alarm)L.push({s:'Raiders',c:'#ffd27a',t:b+(b>1?' bells':' bell')+' they could ring'});return L},
 view(K,t,dt){const m=t.data;if(!m.cut)return;const V=m.V||=look(K,t);V.t+=dt;draw(K,t,m,V,dt,K.me)}};
const awakeS=s=>s==='fight'||s==='bell';
// the raiders as this screen knows them: the host has the real thing, a guest has rows of numbers
const crowd=(K,m)=>m.host?m.all.map(a=>({a,st:a.st,k:a.meter})):(m.rows||[]).map(r=>({a:K.people.find(a=>a.id===r[0]),st:ST[r[1]],k:r[2]/6})).filter(s=>s.a);
// what this player should do next, in words and as a place
function goal(K,t,m,me){const G=goods(K),open=vaultOpen(t),held=K.held(me)[0];if(held||K.people.some(a=>a.lead===me))return{text:'Back to the shuttle',at:t.at(...BACK)};
  if(open){const L=G.filter(b=>!b.by&&inHoard(t,b)).sort((a,b)=>K.far(a,me)-K.far(b,me));if(L.length)return{text:'Carry the hoard to the shuttle',at:[L[0].x,L[0].z]};const R=G.filter(b=>!b.by&&!inShip(t,b)).sort((a,b)=>K.far(a,me)-K.far(b,me))[0];if(R)return{text:'Some of it is still lying about',at:[R.x,R.z]};return{text:'Nothing left to take. Fly home',at:t.at(...BACK)}}
  return m.code?{text:'Open the vault',at:t.at(...VAULT)}:{text:'Get the vault code from the Den',at:t.at(...DESK)}}

/* ---------- drawing ---------- */
const RAYS=18;
function look(K,t){const add=(q,to=t.root)=>{to.add(q);return q},{Build,bx,cy,mat}=K,V={t:0,cones:[],marks:[],bells:[],doors:[],path:null,pathT:0,slot:0};
  const shape=(f,m)=>{const b=new Build;f(b);const q=b.mesh(m);q.castShadow=true;return q};
  V.cone=i=>V.cones[i]||=(()=>{const g=new T.BufferGeometry,p=new Float32Array((RAYS+2)*3),I=[];for(let k=0;k<RAYS;k++)I.push(0,k+1,k+2);g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex(I);const a=add(new T.Mesh(g,flat('#ffe3a0',.3))),b=add(new T.Mesh(g,flat('#ff8a3a',.5)));a.frustumCulled=b.frustumCulled=false;a.renderOrder=3;b.renderOrder=4;return{a,b,p,g}})();
  const tri=()=>{const s=new T.Shape;s.moveTo(0,.5);s.lineTo(.3,-.12);s.lineTo(-.3,-.12);return new T.ShapeGeometry(s).rotateX(-Math.PI/2).rotateY(Math.PI)};
  V.mark=i=>V.marks[i]||=(()=>{const q=add(new T.Mesh(tri(),flat('#ffb13d',.95)));q.material.depthTest=false;q.renderOrder=7;return q})();
  for(const b of BELLS){const G=add(new T.Group),[x,z]=t.at(b[0]+(t.mirror?0:0)+.6*1,b[1]);G.position.set(x,2.02,z);G.add(shape(q=>{q.geo(new T.CylinderGeometry(.1,.27,.36,14,1).translate(0,-.24,0),'#e0a93a');q.geo(new T.TorusGeometry(.27,.035,6,18).rotateX(Math.PI/2).translate(0,-.42,0),'#c98f2a');cy(q,'#5d6578',.05,.05,.12,0,-.46,0,8)},mat.low));V.bells.push(G)}
  for(const c of CAGES){const u=rad(c[2]),[x,z]=t.at(c[0]+Math.sin(u)*1.02,c[1]+Math.cos(u)*1.02),G=add(new T.Group);G.position.set(x,0,z);G.rotation.y=t.turn(u);G.add(shape(b=>{for(let i=0;i<9;i++)bx(b,'#5d6578',.06,2.05,.06,-1.1+i*.275,1.05,0);bx(b,'#5d6578',2.3,.08,.08,0,1.1,0);bx(b,'#f0b84a',.26,.3,.1,.7,1.1,.06)},mat.low));V.doors.push(G)}
  V.rope=add(shape(b=>{},mat.low));
  V.next=add(new T.Mesh(new T.ConeGeometry(.26,.46,4).rotateX(Math.PI),new T.MeshBasicMaterial({color:'#ffd27a'})));V.under=add(new T.Mesh(new T.RingGeometry(.62,.74,40).rotateX(-Math.PI/2),flat('#ffd27a',.8)));
  V.way=add(new T.Mesh(tri(),flat('#ffd27a',.85)));V.way.renderOrder=5;
  V.hear=add(new T.Mesh(new T.RingGeometry(.955,1,56).rotateX(-Math.PI/2),flat('#5fd0c0',.5)));V.r=1;V.on=0;return V}
function draw(K,t,m,V,dt,me){const L=crowd(K,m),clock=t.clock,calm=K.calm;let n=0,k=0,runner=null;
  for(const s of L){const a=s.a;if(s.st==='bell')runner=a;const d=hyp(a.x-me.x,a.z-me.z);
    // the light each one shines on the floor
    if(['calm','look','go','free'].includes(s.st)&&d<22&&!(a.down>0)){const C=V.cone(n++),p=C.p,far=N.eye.far;C.a.visible=true;C.b.visible=s.k>.02;C.a.position.set(a.x,.055,a.z);C.b.position.set(a.x,.06,a.z);
      if(!C.t||C.id!==a.id||(C.t-=1)<=0){C.t=d<12?1:3;C.id=a.id;p[0]=p[1]=p[2]=0;for(let i=0;i<=RAYS;i++){const u=a.yaw-N.eye.half+2*N.eye.half*i/RAYS,x=Math.sin(u)*far,z=Math.cos(u)*far,f=eye(K,t,a.x,a.z,a.x+x,a.z+z);p[3+i*3]=x*f;p[4+i*3]=0;p[5+i*3]=z*f}C.g.attributes.position.needsUpdate=true}
      C.a.material.color.set(s.k>.4?'#ffb13d':'#ffe3a0');C.a.material.opacity=s.k>.4?.42:.32;C.b.scale.setScalar(Math.max(.05,s.k));C.b.material.color.set(s.k>.75?'#ff4a36':'#ff8a3a')}
    // a pointer at your feet to whoever is starting to notice, because they may be off the screen
    if((s.k>.05&&d<12&&!awakeS(s.st)||s.st==='bell')&&!me.out){const M=V.mark(k++),u=Math.atan2(a.x-me.x,a.z-me.z),r=1.25;M.visible=true;M.position.set(me.x+Math.sin(u)*r,.09,me.z+Math.cos(u)*r);M.rotation.y=u;M.scale.setScalar(.7+s.k*.9);M.material.color.set(s.st==='bell'||s.k>.75?'#ff4a36':'#ffb13d')}}
  for(;n<V.cones.length;n++)V.cones[n].a.visible=V.cones[n].b.visible=false;for(;k<V.marks.length;k++)V.marks[k].visible=false;
  // the chip, and where to go next
  const g=goal(K,t,m,me);t.timer(runner?{text:'One is running for the bell. Stop him',hot:true}:m.alarm?m.ship||m.helpAt>8e8?{text:g.text}:{text:'Alarm! More of them in',left:Math.max(0,m.helpAt-clock),of:m.helpAt-clock>N.alarm.first?N.alarm.every:N.alarm.every,hot:true}:{text:g.text});
  const far=hyp(g.at[0]-me.x,g.at[1]-me.z),home=g.at[1]>t.at(...BACK)[1]-.1&&hyp(g.at[0]-t.at(...BACK)[0],g.at[1]-BACK[1])<.2;V.next.visible=V.under.visible=!me.out&&far>.5&&!home;V.next.position.set(g.at[0],1.75+.16*Math.sin(V.t*4.4),g.at[1]);V.next.rotation.y=V.t*1.6;V.under.position.set(g.at[0],.07,g.at[1]);
  if((V.pathT-=dt)<=0){V.pathT=.7;V.path=!me.out&&far>8&&!home?K.grid.path(me.x,me.z,...g.at):null}let w=null;if(V.path){for(const q of V.path){w=q;if(hyp(q[0]-me.x,q[1]-me.z)>2.6)break}}V.way.visible=!!w&&!me.out;if(w){const u=Math.atan2(w[0]-me.x,w[1]-me.z);V.wu=V.wu===undefined?u:V.wu+wrap(u-V.wu)*Math.min(1,dt*8);const r=1.7+.12*Math.sin(V.t*5);V.way.position.set(me.x+Math.sin(V.wu)*r,.075,me.z+Math.cos(V.wu)*r);V.way.rotation.y=V.wu}
  // how far your steps carry
  const v=dt>0?hyp(me.x-(V.px??me.x),me.z-(V.pz??me.z))/dt:0;V.px=me.x;V.pz=me.z;V.v=(V.v||0)+(Math.min(12,v)-(V.v||0))*Math.min(1,dt*9);const loud=V.v>3.5&&!me.creep,on=!m.alarm&&!me.out&&V.v>.4&&!inShip(t,me);V.r+=((loud?N.hear.walk:N.hear.creep)-V.r)*Math.min(1,dt*9);V.on+=((on?1:0)-V.on)*Math.min(1,dt*8);V.hear.visible=V.on>.02;V.hear.position.set(me.x,.065,me.z);V.hear.scale.setScalar(V.r);V.hear.material.opacity=V.on*.6;V.hear.material.color.set(loud?'#ffb13d':'#5fd0c0');
  // bells swing when rung and lie on the floor once cut
  V.bells.forEach((G,i)=>{if(m.cut[i]){G.position.y+=(.5-G.position.y)*Math.min(1,dt*7);G.rotation.z+=(1.5-G.rotation.z)*Math.min(1,dt*7)}else G.rotation.z=m.alarm&&clock-m.alarm<20&&!calm?Math.sin(V.t*13)*.5:0});
  V.doors.forEach((G,i)=>{const o=m.cages[i];G.position.y+=((o?2.05:0)-G.position.y)*Math.min(1,dt*5)});
  if(m.ship&&Math.random()<dt*12){const[x,z]=t.at(SHIPAT[0]-2.2,SHIPAT[1]-1.4);K.bit(x+K.rnd(-.4,.4),1.4,z+K.rnd(-.4,.4),K.rnd(-.4,.4),K.rnd(1,2.2),K.rnd(-.4,.4),1.1,Math.random()<.3?'#ffb13d':'#4a3f52',K.rnd(.8,1.4))}
  for(const s of L)if(s.st==='bell'&&Math.random()<dt*8)K.bit(s.a.x,1.9,s.a.z,K.rnd(-1,1),2,K.rnd(-1,1),.4,'#ff5a46',.7)}
}
