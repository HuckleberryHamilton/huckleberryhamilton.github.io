/* FARVOID VII, shuttle sortie: THE HIVE
   Where the eggs come from. The loud one: fight in, then run out.
   Two hearts hold the way to the core shut. Both have to be down at the same time, or the first one grows back. Then the core: shut, it
   slams the floor and calls for help; open, it can be hurt. When it dies the hive dies with it, and it clamps shut behind you all the way
   to the shuttle, by another way than you came.
   One file, one place. It talks to the game only through the kit (K, t). x and z are metres in the plan below, t.at() turns them into the world.
   The rules (begin, step, struck by the kit) run on the host. view, map and list run on every screen, from what net() sends. */
{const T=window.THREE;
/* ---------- ALL THE NUMBERS. Arrays of three are for danger 1, 2 and 3. Seconds and metres ---------- */
const N={
  crew:[1,1.6,2.2,2.8],            // hearts and core have this much more health with 1 to 4 players
  heart:{hp:[17,23,29],regrow:[46,42,38],together:25,back:.5,spit:[.6,.3],first:[3,4,4]},      // back = how much of it grows back. spit = at these parts of its health it calls for help
  core:{hp:[45,51,60],open:[8,7,6.5],shut:[6,14],parts:3,wave:[4,5,5],more:1},                   // shut = at least and at most. It opens early when its wave is dead. parts = it shuts after losing this share
  slam:{every:[3,2.5,2.1],warn:1.15,r:1.75,dmg:2.6,open:1.7},                                      // open = times slower while it is open
  pod:{near:2.9,see:8.5,hp:1.6,near3:3,shot1:1,quick:.9},                                         // walk up to one: near3 come out. Shoot it first: shot1
  roam:[4,5,6],trickle:[20,17,14],roamCap:[3,4,5],cap:16,
  out:[38,34,30],gap:5,pry:3,chase:[4,6,8],
  pay:{hearts:40,core:60},loot:[['salvage',14,-17.2,22],['power',10,-18.4,19],['fuel',10,17.4,22],['salvage',12,18.4,19]]};
/* ---------- the plan ---------- */
const HEART=[[-22,1.4],[22,1.4]],HFRONT=[[-19,2.4],[19,2.4]],CORE=[0,-29.4],HOME=[0,28.6];
const HNAME=['Red heart','Blue heart'],HCOL=['#ff5a7a','#7a9cff'];
const PODS=[[-4,-9.4],[3.9,-9.8],[4.1,-4.4],[-4.2,-4.2],[-17.4,23],[17.6,16.8],[-23.6,6.2],[23.4,6.4]],MORE=[[0,-11.6],[-4.3,11.6],[4.4,11.8],[-13.2,18.6],[13.4,21.6],[-16,4.6],[16.4,-1],[0,-3.2]];
const HOLES={fork:[[-4.4,6.4],[4.4,6.4]],throat:[[-3.8,20.2],[3.9,24]],left:[[-24.6,-1.6],[-17,6.4]],right:[[24.6,-1.6],[17,6.4]],nursery:[[-5.2,-6.6],[5.2,-7]],core:[[-6.8,-21.6],[6.8,-21.6],[-7.6,-26.6],[7.6,-26.6],[-5,-31.4],[5,-31.4]]},ALLH=Object.values(HOLES).flat();
const BACK=[['lc','lb'],['rc','rb']];                 // the back veins, core end first
const FINDS=[{id:'quietgland',name:'Quiet gland',line:'Eggstroids come half as often.'},{id:'egglamp',name:'Egg lamp',line:'A night light. Being rested lasts half as long again.'},{id:'hiveheart',name:'Heart',line:'You can take one more hit. Don\u2019t ask where it goes.'}];
/* ---------- small helpers ---------- */
const hyp=Math.hypot,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lvl=(L,t)=>Array.isArray(L)?L[clamp(t.danger-1,0,2)]:L,orb=(r,a=14,b=10)=>new T.SphereGeometry(r,a,b),cyl=(a,b,h,n=14)=>new T.CylinderGeometry(a,b,h,n),box=(w,h,d)=>new T.BoxGeometry(w,h,d);
const once=(m,k)=>m.said[k]?false:m.said[k]=1,loc=(t,p)=>t.loc(p.x,p.z),upright=p=>!(p.out>0)&&!p.drift;
const inShuttle=(t,p)=>{const[x,z]=loc(t,p);return Math.abs(x)<2.6&&z>26.9};
const alive=(K,m)=>m.pack.filter(a=>!a.dead);
/* ---------- what lives here ---------- */
// by the game's own rules, but nothing follows anyone into the shuttle, and one far off looks for its way only once a second
function mind(K,t,a,dt){const m=t.data;if(a.dead)return false;let f=null,d=a.far||22;for(const p of m.crew){if(inShuttle(t,p))continue;const l=hyp(p.x-a.x,p.z-a.z);if(l<d){d=l;f=p}}
  a.look=1;if(f){a.foe=f;if(d>8&&a.path.length){a.re=(a.re||0)-dt;if(a.re>0)a.hunt=Math.max(a.hunt,.1);else if(a.re<-.12)a.re=1.2}return false}a.foe=null;a.aiming=false;a.charge=0;a.lunging=0;
  if(loc(t,a)[1]>18&&m.crew.length){a.speed=K.ALIEN[a.role].speed*.7;if(!a.path.length&&(a.hunt-=dt)<=0){a.hunt=1;K.route(a,...t.at(a.id%5*2-4,8+a.id%3))}return true}return false}
function spawn(K,t,role,x,z,far,wait=.6){const m=t.data;if(alive(K,m).length>=N.cap)return null;const a=K.foe(role,...(K.near(...t.at(x,z),2)||t.at(x,z)),{emerge:wait,sense:0,post:false,mind:(a,dt)=>mind(K,t,a,dt)});a.far=far||22;if(t.twist==='loud')a.hp*=.5;m.pack.push(a);return a}
const role=(t,i,r)=>t.danger>1&&i%6===5||t.danger>2&&i%6===3?'grey':i%4===2?'lurcher':'skitter';
// n of them out of the holes, not on top of anybody
function call(K,t,L,n,far){const m=t.data;n=Math.round(n*(1+(t.foes-1)*.8)*(t.twist==='loud'?1.6:1));const H=[...L].map(h=>{const[x,z]=t.at(...h);return[h,Math.min(40,...m.crew.map(p=>hyp(p.x-x,p.z-z)))]}).filter(q=>q[1]>2.6).sort((a,b)=>b[1]-a[1]);if(!H.length)return;for(let i=0;i<n;i++){const h=H[i%H.length][0];spawn(K,t,role(t,m.count=(m.count||0)+1),h[0]+t.rng()*.8-.4,h[1]+t.rng()*.8-.4,far,.5+(i/H.length|0)*.35+t.rng()*.3)}}
// something with health that does not walk: the game's guns and bolts see a creature, the body is drawn by view()
function target(K,t,x,z){const w=t.at(x,z),a=K.foe('lurcher',...w,{sense:0,post:false,mind:(a,dt)=>{a.path=[];a.x=w[0];a.z=w[1];a.foe=null;a.aiming=false;return true}});a.x=w[0];a.z=w[1];a.hp=1e4;a.hpMax=.001;a.barY=-9;a.nest=1;return a}
const taken=a=>{const d=1e4-a.hp;a.hp=1e4;return d>0?d:0};
/* ---------- the rules ---------- */
const THING={quietgland:{name:'Quiet gland',col:'#8d7bb8',load:1,draw(b){b.geo(orb(.24).scale(1.2,.9,1).translate(0,.24,0),'#8d7bb8');b.geo(orb(.15).translate(.2,.34,.08),'#a896d0');b.geo(cyl(.03,.05,.3,6).rotateZ(.5).translate(-.2,.44,0),'#5a2f42')}},
  egglamp:{name:'Egg lamp',col:'#8dff6a',load:1,draw(b){b.geo(cyl(.2,.26,.12),'#5c4a5e');b.geo(orb(.22).scale(1,1.35,1).translate(0,.38,0),'#8dff6a');b.geo(new T.TorusGeometry(.2,.03,6,16).rotateX(Math.PI/2).translate(0,.2,0),'#f0b84a')}},
  hiveheart:{name:'Heart',col:'#c2405a',load:1,draw(b){b.geo(orb(.2).translate(-.1,.36,0),'#c2405a');b.geo(orb(.2).translate(.1,.36,0),'#c2405a');b.geo(orb(.22).scale(.9,1.2,.9).translate(0,.24,0),'#a8324c');b.geo(cyl(.05,.06,.24,8).rotateZ(-.4).translate(.08,.6,0),'#e58a9c')}}};
function begin(K,t){const m=t.data={host:1,ph:0,H:[],C:[],pack:[],pods:[],crew:[],said:{},slam:[],slamT:2,trick:6,round:0,st:0,ct:0,outAt:0,side:t.rng()<.5?0:1,over:0};
  const half=t.twist==='loud'?.5:1,crew=N.crew[clamp(t.crew,1,4)-1];
  for(let i=0;i<2;i++){const hp=lvl(N.heart.hp,t)*crew*half;m.H.push({hp,max:hp,st:0,t:0,spit:0,a:target(K,t,...HEART[i]),met:0})}
  const two=t.twist==='two',hp=lvl(N.core.hp,t)*crew*(two?.7:1)*half;(two?[-3.7,3.7]:[0]).forEach(x=>{const a=target(K,t,x,CORE[1]+(two?.8:0));a.hidden=true;m.C.push({hp,max:hp,a,open:0,lost:0})});
  for(const[x,z]of t.twist==='loud'?[...PODS,...MORE]:PODS)m.pods.push(pod(K,t,x,z));
  for(const q of N.loot)K.crate(q[0],q[1],...(K.near(...t.at(q[2],q[3]),2)||t.at(q[2],q[3])));if(t.crates>1.2)K.crate('air',12,...t.at(-14.6,21.6));if(t.crates>1.7)K.crate('salvage',14,...t.at(15,18));
  for(const n of['lc','lb','rc','rb','ll','rl','gate']){const D=t.door[n];K.fix({x:D.x,z:D.z,r:2.2,secs:N.pry,verb:'Pry it open',icon:'M5 5l5 7-5 7M19 5l-5 7 5 7',again:true,can:()=>m.ph===2&&D.isShut,done(){D.open();m.pried=n}})}
  for(let i=0;i<lvl(N.roam,t);i++){const h=[HOLES.fork,HOLES.nursery,HOLES.left,HOLES.right][i%4][i>>2&1];spawn(K,t,i%4===3?'lurcher':'skitter',...h,14,0)}
  const F=FINDS.filter(f=>!t.owned(f.id));m.find=F.length?F[t.rng()*F.length|0].id:'';
  t.say('This is where the eggs come from. It is not pleased to see you')}
function pod(K,t,x,z){const a=target(K,t,x,z);a.nap=true;return{x,z,a,st:1,near:0}}
function burst(K,t,o,near){const m=t.data;o.st=0;m.popN=(m.popN||0)+1;K.gone(o.a);const[x,z]=t.at(o.x,o.z);K.burst(x,.7,z,16,4);const n=near?N.pod.near3:N.pod.shot1;for(let i=0;i<n;i++)spawn(K,t,'skitter',o.x+t.rng()*1.2-.6,o.z+t.rng()*1.2-.6,18,.35+i*.12);if(once(m,near?'podN':'podS'))t.say(near?'The pods burst when you get close. Shoot them from further off':'Pods burst quieter from a distance. Quieter for you')}
function step(K,t,dt){const m=t.data;if(!m.host)return;m.crew=K.players.filter(p=>upright(p)&&!p.fly&&Math.abs(loc(t,p)[0])<60);const out=m.crew.filter(p=>!inShuttle(t,p));
  for(let i=m.pack.length;i--;)if(m.pack[i].dead||!K.people.includes(m.pack[i]))m.pack.splice(i,1);
  // pods: nobody's business until somebody is near
  for(const o of m.pods){if(!o.st)continue;const hit=taken(o.a);o.hp=(o.hp??N.pod.hp)-hit;if(o.hp<=0){burst(K,t,o,false);continue}let d=99;for(const p of out){const l=hyp(p.x-o.a.x,p.z-o.a.z);if(l<N.pod.see&&l<d&&K.sight(p.x,p.z,o.a.x,o.a.z))d=l}o.a.nap=d>N.pod.see;o.near=d<N.pod.near?o.near+dt:Math.max(0,o.near-dt);if(o.near>N.pod.quick*.5)burst(K,t,o,true)}
  if(m.ph===0)hearts(K,t,dt,out);else if(m.ph===1)core(K,t,dt,out);else if(m.ph===2)escape(K,t,dt,out);
  // a few more now and then, from a hole out of sight
  if(m.ph<2&&out.length&&(m.trick-=dt)<=0){m.trick=lvl(N.trickle,t)*(m.ph?1.6:1);if(alive(K,m).length<lvl(N.roamCap,t)&&!(m.ph===1&&m.met)){const p=out[t.rng()*out.length|0],L=ALLH.filter(h=>{const[x,z]=t.at(...h),d=hyp(p.x-x,p.z-z);return d>6&&d<22}).sort(()=>t.rng()-.5).slice(0,1);call(K,t,L,1+(t.rng()<.4?1:0),40)}}
  // the floor slams, from the core
  for(let i=m.slam.length;i--;){const s=m.slam[i];if(t.clock<s[2])continue;m.slam.splice(i,1);K.shake(.22);for(const p of m.crew)if(!(p.dodgeT>0)&&hyp(p.x-s[0],p.z-s[1])<N.slam.r)K.hurt(p,N.slam.dmg,m.C[0].a);for(const a of m.pack)if(!a.dead&&hyp(a.x-s[0],a.z-s[1])<N.slam.r)K.hurt(a,2,null)}
  if(t.twist&&t.clock>7&&once(m,'twist'))t.say(DEF.twists[t.twist].line)}
function hearts(K,t,dt,out){const m=t.data;m.H.forEach((h,i)=>{if(m.ph)return;const o=m.H[1-i],hit=taken(h.a),w=t.at(...HEART[i]);
    let d=99;for(const p of out){const l=hyp(p.x-w[0],p.z-w[1]);if(l<d&&K.sight(p.x,p.z,...w))d=l}h.a.nap=d>11;
    if(d<9.5&&!h.met){h.met=1;call(K,t,i?HOLES.right:HOLES.left,lvl(N.heart.first,t),30)}
    if(h.st===0){h.hp-=hit;const k=h.hp/h.max;if(h.spit<N.heart.spit.length&&k<N.heart.spit[h.spit]){h.spit++;call(K,t,i?HOLES.right:HOLES.left,2,30)}
      if(h.hp<=0){h.st=1;h.hp=0;h.t=t.crew>1?N.heart.together:lvl(N.heart.regrow,t);h.of=h.t;h.a.hidden=true;K.shake(.35);K.burst(w[0],1.2,w[1],26,5);if(o.st===1)both(K,t);else t.say('The '+HNAME[i].toLowerCase()+' is down. It grows back in '+Math.round(h.t)+' seconds. Get the '+HNAME[1-i].toLowerCase(),1)}}
    else if(h.st===1&&(h.t-=dt)<=0){h.st=0;h.hp=h.max*N.heart.back;h.spit=1;h.a.hidden=false;taken(h.a);t.say('The '+HNAME[i].toLowerCase()+' has grown back. Rude',1)}})}
function both(K,t){const m=t.data;m.ph=1;m.H.forEach(h=>{h.st=2;K.gone(h.a);h.a=null});t.door.gate.open();t.pay(N.pay.hearts);t.count('hearts',1,'Both hearts stopped');t.say('Both hearts are down, and the way to the core is open: '+N.pay.hearts+' salvage',1)}
const openCore=(m,i)=>{m.C.forEach((c,j)=>{c.open=j===i?1:0;c.a.hidden=!c.open;taken(c.a)})};
function core(K,t,dt,out){const m=t.data,O=N.core;if(!m.met){if(!out.some(p=>{const[x,z]=loc(t,p);return hyp(x,z+25)<8}))return;m.met=1;m.st=0;m.ct=0;call(K,t,HOLES.core,lvl(O.wave,t),60);t.say('The core. It can only be hurt while it is open',1)}
  if(!out.some(p=>loc(t,p)[1]<-14)){m.gone=(m.gone||0)+dt;if(m.gone>4){if(m.st){m.st=0;openCore(m,-1)}m.ct=0;for(const c of m.C)taken(c.a);return}}else{if(m.gone>4&&alive(K,m).length<3)call(K,t,HOLES.core,2,60);m.gone=0}m.ct+=dt;
  for(const c of m.C){const hit=taken(c.a);if(c.open&&c.hp>0){c.hp-=hit;c.lost+=hit;if(c.hp<=0){c.hp=0;c.open=0;c.a.hidden=true;if(m.C.every(c=>c.hp<=0))return dies(K,t);t.say('One core down. The other one noticed',1);m.st=0;m.ct=0;K.shake(.4)}}}
  if(m.st===0){const n=alive(K,m).length;if(m.ct>O.shut[1]||m.ct>O.shut[0]&&n<=1){m.st=1;m.ct=0;const L=m.C.map((c,i)=>i).filter(i=>m.C[i].hp>0);openCore(m,L[m.round%L.length]);m.C.forEach(c=>c.lost=0)}}
  else{const c=m.C.find(c=>c.open);if(m.ct>lvl(O.open,t)||c&&c.lost>=c.max/O.parts){m.st=0;m.ct=0;m.round++;openCore(m,-1);call(K,t,HOLES.core,lvl(O.wave,t)+Math.min(2,m.round*O.more)-1,60)}}
  const near=out.filter(p=>loc(t,p)[1]<-15.5);if((m.slamT-=dt)<=0&&near.length){m.slamT=lvl(N.slam.every,t)*(m.st?N.slam.open:1)/(1+(near.length-1)*.4);const p=near[t.rng()*near.length|0],v=p.going?1.6:0;m.slam.push([p.x+Math.sin(p.face)*v*(p.armed?.4:1),p.z+Math.cos(p.face)*v*(p.armed?.4:1),t.clock+N.slam.warn].map(v=>Math.round(v*100)/100));if(t.danger>1&&t.rng()<.5)m.slam.push([p.x+t.rng()*5-2.5,p.z+t.rng()*5-2.5,t.clock+N.slam.warn+.35].map(v=>Math.round(v*100)/100))}}
function dies(K,t){const m=t.data;m.ph=2;m.outAt=t.clock+lvl(N.out,t);m.slam=[];for(const c of m.C){K.gone(c.a);c.a=null}t.pay(N.pay.core);t.count('core',1,'The core is dead');const[x,z]=t.at(...CORE);K.burst(x,1.6,z,50,9);K.shake(1);t.red(true);t.dark(0,.5);
  t.door.gate.lock();const B=BACK[m.side];for(const n of B)t.door[n].open();m.clamps=[B[0],B[1],m.side?'rl':'ll'];
  if(m.find)K.special(m.find,...t.at(0,-24.6),THING[m.find]);
  // the way out has a surprise or two of its own, and whatever is left comes after you
  const s=m.side?1:-1;for(const[a,b]of[[17.4*s,-1],[13.6*s,19.6]])m.pods.push(pod(K,t,a,b));m.chase=3;
  t.say('It is dead: '+N.pay.core+' salvage. The hive is closing. Run!',1)}
// distance to the shuttle along the way out: a vein clamps shut once everybody is past it
const along=(t,p)=>{const[x,z]=loc(t,p);return z<-15?0:Math.abs(x)>6&&z<-3?1:z<12?2:3};
function escape(K,t,dt,out){const m=t.data,left=m.outAt-t.clock;if((m.chase-=dt)<=0){m.chase=99;call(K,t,HOLES.core.slice(0,4),lvl(N.chase,t),80)}
  m.clamps.forEach((n,i)=>{const D=t.door[n];if(D.isShut||n===m.pried)return;if(out.every(p=>along(t,p)>i&&hyp(p.x-D.x,p.z-D.z)>N.gap)){D.shut();K.shake(.3)}});
  if(!out.length&&m.crew.length===K.players.length||left<=0){m.ph=3;if(!out.length)m.deed='hive';t.red(false);t.dark(0,.75);for(const p of out){const[x,z]=loc(t,p);K.blowOut(p,[x||1,z])}t.door.mouth.lock();K.sound('breach_door',t.door.mouth.x,t.door.mouth.z,{rate:.6});for(const a of[...m.pack])K.gone(a);m.pack=[];for(const o of m.pods)if(o.st){o.st=0;K.gone(o.a)}t.say(out.length?'The hive spat you out. It has some manners':'Out. It shut the door behind you. It won\u2019t open again',1);t.over('The hive is dead');t.count('out',out.length?0:1,out.length?'Spat out by the hive':'Out before it closed')}}
const loaded=(K,t,b)=>{const m=t.data;if(b.kind===m.find){const f=FINDS.find(f=>f.id===b.kind);if(t.find(b.kind))t.say(f.name+' is safe aboard. '+f.line,1)}else t.count('crates',m.loaded=(m.loaded||0)+1,'Crates')};

/* ---------- the next step, worked out on each screen for the player holding it ---------- */
function goal(K,t){const m=t.data,me=K.me;if(m.ph===undefined)return null;
  if(m.ph===3)return{text:'Fly home from the helm'};
  if(m.ph===2)return inShuttle(t,me)?{text:'Wait for the others',left:Math.max(0,m.outAt-t.clock),of:lvl(N.out,t),hot:1}:{text:'Get out',left:Math.max(0,m.outAt-t.clock),of:lvl(N.out,t),hot:1,at:HOME,sign:'Out'};
  if(m.ph===1){if(!m.met)return{text:'The way to the core is open',at:[0,-21],sign:'The core'};const c=m.C.findIndex(c=>c.open);return c>=0?{text:'Shoot the core',left:Math.max(0,lvl(N.core.open,t)-m.ct),of:lvl(N.core.open,t),at:[m.C.length>1?c?3.7:-3.7:0,CORE[1]+1.6],pin:[m.C.length>1?c?3.7:-3.7:0,CORE[1]],sign:'Shoot it now',reach:3.4,high:1}:{text:'It is shut. Dodge and shoot',hot:1,...(loc(t,me)[1]>-15.5?{at:[0,-21],sign:'The core'}:{})}}
  const up=[0,1].filter(i=>m.H[i].st===0),d=i=>{const[x,z]=loc(t,me);return hyp(HFRONT[i][0]-x,HFRONT[i][1]-z)},down=m.H.find(h=>h.st===1),say=i=>HNAME[i];
  if(down&&up.length)return{text:say(up[0])+', before it heals',left:Math.max(0,down.t),of:down.of||40,hot:1,at:HFRONT[up[0]],pin:HEART[up[0]],sign:'Shoot it',reach:2.4,high:1};
  if(!up.length)return null;const i=K.players.length>1?up[me.slot%up.length]:up.length>1&&d(up[1])<d(up[0])-6?up[1]:up[0];return{text:'Stop both hearts',at:HFRONT[i],pin:HEART[i],sign:say(i),reach:2.4,high:1}}
/* ---------- for friends' screens ---------- */
const r1=v=>Math.round(v*10)/10;
const net=(K,t)=>{const m=t.data;return[m.ph,m.H.map(h=>[h.st,Math.round(h.hp/h.max*50)/50,h.a?h.a.id:0,Math.round(h.t),h.of||0]),m.C.map(c=>[c.open,Math.round(c.hp/c.max*50)/50,c.a?c.a.id:0]),m.pods.map(o=>[o.st,o.x,o.z,o.a.id]),m.met?1:0,m.slam,r1(m.outAt),m.side,m.st?r1(t.clock-m.ct):0]};
function apply(K,t,s){if(!Array.isArray(s))return;const m=t.data,first=m.ph===undefined;m.ph=s[0];m.H=s[1].map((o,i)=>{const was=m.H?.[i],h={st:o[0],hp:o[1],max:1,id:o[2],t:o[3],of:o[4]};if(was&&was.st===1&&h.st===1&&Math.abs(was.t-h.t)<1.6)h.t=was.t;return h});m.C=s[2].map(o=>({open:o[0],hp:o[1],max:1,id:o[2]}));m.pods=s[3].map((o,i)=>({st:o[0],x:o[1],z:o[2],id:o[3],near:0}));m.met=s[4];m.slam=s[5];m.outAt=s[6];m.side=s[7];m.openAt=s[8];if(first)m.fresh=1}

/* ---------- drawing ---------- */
const flat=(c,o=.9,add)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false,...(add?{blending:T.AdditiveBlending}:{})});
// a word on a pin, in the world. Made once per word and kept
const PIN={};function pin(text,bg='#ffc15a',ink='#2a1220'){const k=text+bg;return PIN[k]||=(()=>{const c=document.createElement('canvas'),x=c.getContext('2d'),F='600 44px Saira,sans-serif';x.font=F;const w=Math.ceil(x.measureText(text).width)+52;c.width=w;c.height=96;x.font=F;x.fillStyle='#1d1528';x.beginPath();x.roundRect(0,0,w,76,24);x.fill();x.beginPath();x.moveTo(w/2-20,72);x.lineTo(w/2,95);x.lineTo(w/2+20,72);x.fill();x.fillStyle=bg;x.beginPath();x.roundRect(5,5,w-10,66,20);x.fill();x.beginPath();x.moveTo(w/2-13,70);x.lineTo(w/2,87);x.lineTo(w/2+13,70);x.fill();x.fillStyle=ink;x.textAlign='center';x.textBaseline='middle';x.fillText(text,w/2,40);const q=new T.CanvasTexture(c);q.colorSpace=T.SRGBColorSpace;return{m:new T.MeshBasicMaterial({map:q,transparent:true,depthTest:false}),r:w/96}})()}
/* The way to the next step: arrows on the floor from your feet, a word over the spot, one line at the top.
   A shut door on the way is walked up to first. at = layout metres */
function guide(K,t,G,g,dt){G.t+=dt;const me=K.me,sc=Math.max(1,Math.min(K.cam.top||8,K.cam.right||8)/7.5);if(!g||me.out>0||me.drift){G.arrows.visible=G.pin.visible=false;t.timer(g?{text:g.text}:null);return}
  t.timer({text:g.text,...(g.left!==undefined?{left:g.left,of:g.of}:{}),hot:!!g.hot});
  const w=g.at&&t.at(...g.at),key=w?w[0].toFixed(1)+w[1].toFixed(1):'';
  if(!w){G.arrows.visible=G.pin.visible=false;G.path=null;G.key='';return}
  if(key!==G.key||(G.re-=dt)<=0){G.re=.45;G.key=key;G.path=way(K,t,me.x,me.z,w)}
  const P=G.pin,q=pin(g.sign||'Here'),d=hyp(w[0]-me.x,w[1]-me.z);P.visible=true;P.material=q.m;const pw=g.pin?t.at(...g.pin):w;P.position.set(pw[0],2.5+(K.calm?0:.1*Math.sin(G.t*3)),pw[1]);P.quaternion.copy(K.cam.quaternion);P.scale.set(q.r*.95*sc,.95*sc,1);
  // arrows every 1.5 m, moving away from you. Close to the spot the word does it
  const L=G.path;let n=0;if(L&&d>(g.reach||1.6)){let x=me.x,z=me.z,left=1.1+(K.calm?0:(G.t*1.6)%1.5),go=0;for(const[a,b]of L){let l=hyp(a-x,b-z);while(l>left&&n<16){const k=left/l;x+=(a-x)*k;z+=(b-z)*k;l-=left;go+=left;left=1.5;G.o.position.set(x,.07,z);G.o.rotation.set(0,Math.atan2(a-x,b-z),0);G.o.scale.setScalar(Math.min(1,.45+n*.3,(17-n)*.25));G.o.updateMatrix();G.arrows.setMatrixAt(n++,G.o.matrix)}left-=l;x=a;z=b;if(n>=16)break}}
  G.arrows.count=n;G.arrows.visible=n>0;G.arrows.instanceMatrix.needsUpdate=true}
function way(K,t,x,z,w){const p=K.grid.path(x,z,...w);if(p)return p;let b=null,bd=1e9;for(const n in t.door){const D=t.door[n];if(!D.isShut)continue;const d=hyp(D.x-x,D.z-z)+hyp(D.x-w[0],D.z-w[1])*1.2;if(d<bd){const l=hyp(x-D.x,z-D.z)||1;for(const s of[[(x-D.x)/l,(z-D.z)/l],[1,0],[-1,0],[0,1],[0,-1]]){const q=K.near(D.x+s[0]*1.5,D.z+s[1]*1.5,1),r=q&&K.grid.path(x,z,...q);if(r){bd=d;b=[...r,[D.x,D.z]];break}}}}return b}
function guideKit(K,t){const s=new T.Shape([[0,.42],[.36,.02],[.36,-.26],[0,.12],[-.36,-.26],[-.36,.02]].map(p=>new T.Vector2(...p))),g=new T.ShapeGeometry(s).rotateX(-Math.PI/2).rotateY(Math.PI),A=new T.InstancedMesh(g,flat('#ffd27a',.85),16);A.frustumCulled=false;A.renderOrder=4;t.root.add(A);const P=new T.Mesh(new T.PlaneGeometry(1,1),pin('Here').m);P.userData.keep=true;P.renderOrder=12;t.root.add(P);A.visible=P.visible=false;return{arrows:A,pin:P,o:new T.Object3D,t:0,re:0,key:'',path:null}}
function look(K,t){const add=m=>{t.root.add(m);return m},V={t:0,G:guideKit(K,t),H:[],C:[],bars:[],slams:[],clamps:[],was:[]},skin=K.mat.low,mesh=(f,mat=skin)=>{const b=new K.Build;f(b);const m=b.mesh(mat);m.castShadow=mat===skin;return m};
  const veins=(b,r,n,c)=>{for(let i=0;i<n;i++){const u=i/n*6.283,P=[];for(let k=0;k<=6;k++){const v=-.9+k*.32,w=u+v*.7;P.push(new T.Vector3(Math.cos(w)*Math.cos(v)*r*1.02,r*1.05+Math.sin(v)*r*1.08,Math.sin(w)*Math.cos(v)*r*1.02))}b.geo(new T.TubeGeometry(new T.CatmullRomCurve3(P),12,.045,5,false),c)}};
  const hgs=[['#a8324c','#c2405a','#8f2a46','#e58a9c'],['#4a5a9c','#5f78c2','#3a467f','#a3b4ea']].map(q=>mesh(b=>{b.geo(orb(1.05,20,14).scale(1,1.12,1).translate(-.38,1.25,0),q[0]);b.geo(orb(1.0,20,14).scale(1,1.1,1).translate(.5,1.2,.05),q[1]);b.geo(orb(.95,18,12).translate(.02,.72,.3),q[2]);for(const[x,z,h,a]of[[-.5,-.3,1.3,.4],[.4,-.35,1.5,-.3],[.05,.2,1.1,.1]])b.geo(cyl(.16,.24,h,10).rotateZ(a).translate(x-a*.6,2.3,z),q[3]);for(let i=0;i<7;i++){const u=i*.9;b.geo(cyl(.07,.16,1.5,7).rotateZ(1.25).translate(1.35,.16,0).rotateY(u),'#6a2a40')}}).geometry),hv=mesh(b=>veins(b,1.12,6,'#8dff6a'),K.mat.glow).geometry;
  for(let i=0;i<2;i++){const g=add(new T.Group),b=new T.Mesh(hgs[i],skin),v=new T.Mesh(hv,new T.MeshBasicMaterial({color:'#8dff6a'})),w=t.at(...HEART[i]);b.castShadow=true;g.add(b,v);g.position.set(w[0],0,w[1]);const ring=add(new T.Mesh(new T.RingGeometry(2.05,2.2,48).rotateX(-Math.PI/2),flat('#8dff6a',.7))),fill=add(new T.Mesh(new T.CircleGeometry(2.1,40).rotateX(-Math.PI/2),flat('#8dff6a',.32)));for(const q of[ring,fill]){q.position.set(w[0],.05,w[1]);q.visible=false}V.H.push({g,b,v,ring,fill,beat:i*.5,s:1,x:w[0],z:w[1]})}
  // the core: an eye of light in six petals
  const pg=mesh(b=>{b.geo(orb(1.0,14,10).scale(.92,1.6,.34).translate(0,1.45,.12),'#8f2a46');b.geo(orb(.8,12,8).scale(.5,1.5,.3).translate(0,1.5,.3),'#c2405a');b.geo(new T.ConeGeometry(.16,.7,6).translate(0,3,.05),'#e8dfc6')}).geometry,eg=orb(1.05,22,16),base=mesh(b=>{b.geo(cyl(1.9,2.5,.5,22).translate(0,.25,0),'#5a2f42');for(let i=0;i<9;i++)b.geo(cyl(.1,.24,2.4,7).rotateZ(1.32).translate(2.5,.2,0).rotateY(i*.698),'#6a2a40')}).geometry;
  (t.data.C.length>1?[-3.7,3.7]:[0]).forEach(x=>{const g=add(new T.Group),w=t.at(x,CORE[1]+(x?.8:0)),P=[],eye=new T.Mesh(eg,new T.MeshBasicMaterial({color:'#8dff6a'})),b=new T.Mesh(base,skin);b.castShadow=true;eye.position.y=1.65;g.add(eye,b);for(let i=0;i<6;i++){const h=new T.Group,q=new T.Mesh(pg,skin);h.rotation.y=i*1.047;q.position.set(0,.35,.62);q.castShadow=true;h.add(q);g.add(h);P.push(q)}g.position.set(w[0],0,w[1]);if(x)g.scale.setScalar(.78);const halo=add(new T.Mesh(new T.CircleGeometry(3.4,40).rotateX(-Math.PI/2),flat('#8dff6a',.3,1)));halo.position.set(w[0],.05,w[1]);V.C.push({g,eye,P,k:0,s:1,x:w[0],z:w[1],halo})});
  const I=(geo,mat,n)=>{const m=add(new T.InstancedMesh(geo,mat,n));m.frustumCulled=false;m.count=0;m.castShadow=mat===skin;return m};
  V.podB=I(mesh(b=>{b.geo(orb(.62,10,7).scale(1,1.25,1).translate(0,.66,0),'#5a4a4c');b.geo(orb(.5,8,5).scale(1.5,.4,1.5).translate(0,.12,0),'#5a2f42');for(let i=0;i<5;i++)b.geo(cyl(.05,.12,.8,6).rotateZ(1.2).translate(.75,.1,0).rotateY(i*1.257),'#6a2a40')}).geometry,skin,24);
  V.podG=I(mesh(b=>{for(let i=0;i<5;i++)b.geo(orb(.13,6,4).translate(Math.cos(i*1.257)*.52,.62+.3*Math.sin(i*2.1),Math.sin(i*1.257)*.52),'#7dff6a');b.geo(orb(.2,7,5).translate(0,1.36,0),'#c6ff7a')},K.mat.glow).geometry,new T.MeshBasicMaterial({color:'#8dff6a'}),24);
  V.o=new T.Object3D;
  // a vein that clamps: two lips of muscle from the sides, drawn over the game's own shutter
  const lip=mesh(b=>{for(let i=0;i<4;i++)b.geo(orb(.62,12,8).scale(.75,1.2,1.25).translate(0,.5+i*.62,0),i%2?'#a8324c':'#8f2a46');b.geo(cyl(.5,.7,2.4,10).translate(0,1.2,.5),'#6a2a40')}).geometry;for(const n of['gate','lc','lb','rc','rb','ll','rl','mouth']){const D=t.door[n];if(!D)continue;const g=add(new T.Group),L=[-1,1].map(s=>{const q=new T.Mesh(lip,skin);q.rotation.y=s<0?0:Math.PI;q.castShadow=true;g.add(q);return q});g.position.set(D.x,0,D.z);g.rotation.y=-D.a;V.clamps.push({D,g,L,n})}
  const bar=(c,w,h,o)=>{const m=add(new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:c,depthTest:false,transparent:true})));m.renderOrder=o;m.visible=false;return m};for(let i=0;i<4;i++)V.bars.push([bar('#fbf1e4',2.7,.36,9),bar('#2a1220',2.56,.22,10),bar('#8dff6a',2.56,.22,11)]);
  V.slam=i=>V.slams[i]||=(()=>{const a=add(new T.Mesh(new T.RingGeometry(.93,1,48).rotateX(-Math.PI/2),flat('#ff5a46',.95))),b=add(new T.Mesh(new T.CircleGeometry(1,40).rotateX(-Math.PI/2),flat('#ff5a46',.4))),c=add(new T.Mesh(mesh(b=>{for(let i=0;i<5;i++)b.geo(new T.ConeGeometry(.24,2-.3*(i%2),6).translate(i?Math.cos(i*1.57)*.8:0,.9,i?Math.sin(i*1.57)*.8:0),i%2?'#e8dfc6':'#cfc2a6')}).geometry,skin));for(const m of[a,b]){m.scale.setScalar(N.slam.r);m.renderOrder=3}return{a,b,c,t:9,x:0,z:0}})();
  V.holes=mesh(b=>{for(const h of ALLH){const[x,z]=t.at(...h);b.geo(new T.TorusGeometry(.5,.14,6,16).rotateX(Math.PI/2).scale(1,.6,1).translate(x-t.root.parent.position.x,.04,z),'#7a3a4c');b.geo(new T.CircleGeometry(.48,16).rotateX(-Math.PI/2).translate(x-t.root.parent.position.x,.03,z),'#160c12')}});V.holes.position.x=t.root.parent.position.x;V.holes.castShadow=false;add(V.holes);return V}
// Slick: your feet keep some of the speed they had. Done on each screen for its own player, like all walking
function slip(K,t,V,dt){const p=K.me,S=V.slip||={x:0,z:0,px:p.x,pz:p.z};if(dt<=0||!upright(p)||p.fixing||p.seated||inShuttle(t,p)||hyp(p.x-S.px,p.z-S.pz)>1.5){S.px=p.x;S.pz=p.z;S.x=S.z=0;return}
  const vx=(p.x-S.px)/dt,vz=(p.z-S.pz)/dt,k=Math.min(1,dt*2.4);S.x+=(vx-S.x)*k;S.z+=(vz-S.z)*k;const dx=(S.x-vx)*.55*dt,dz=(S.z-vz)*.55*dt;if(hyp(dx,dz)>.0008)K.slide(p,clamp(dx,-.25,.25),clamp(dz,-.25,.25));S.px=p.x;S.pz=p.z}
function view(K,t,dt){const m=t.data;if(m.ph===undefined){t.timer(null);return}const V=m.V||=look(K,t);V.t+=dt;if(t.twist==='slick')slip(K,t,V,dt);
  // the bodies the guns see are never drawn. A guest finds them by number
  const hide=id=>{const a=K.people.find(a=>a.id===id);if(a){a.fig.root.visible=false;a.hpMax=.001;a.barY=-9}return a};
  if(K.guest){for(const h of m.H){hide(h.id);if(h.st===1)h.t=Math.max(0,h.t-dt)}m.C.forEach(c=>hide(c.id));for(const o of m.pods)if(o.st){const a=hide(o.id);if(a)a.nap=!K.players.some(p=>upright(p)&&hyp(p.x-a.x,p.z-a.z)<N.pod.see&&K.sight(p.x,p.z,a.x,a.z))}m.st=m.C.some(c=>c.open)?1:0;m.ct=m.st?t.clock-m.openAt:0}
  else for(const o of[...m.H,...m.C,...m.pods])if(o.a)o.a.fig.root.visible=false;
  let nb=0;const bars=(x,y,z,k,c)=>{const B=V.bars[nb++];if(!B)return;B.forEach((q,i)=>{q.visible=true;q.quaternion.copy(K.cam.quaternion);q.position.set(x,y,z)});B[2].scale.x=Math.max(.01,k);const r=V.right||=new T.Vector3;r.set(1,0,0).applyQuaternion(K.cam.quaternion);B[2].position.addScaledVector(r,-1.28*(1-k));B[2].material.color.set(c)};
  m.H.forEach((h,i)=>{const q=V.H[i],k=h.hp/h.max,up=h.st===0;const bt=q.beat;q.beat+=dt*(up?1.1+(1-k)*1.4:0);if(Math.floor(bt)!==Math.floor(q.beat))K.sound.here('hit_skitter',q.x,q.z,{rate:.42,gain:.7,reach:17,low:1,key:'beat'+i});const b=q.beat%1,p=up?.09*Math.max(0,Math.sin(b*12.57))*(b<.5?1:0):0,to=up?1:h.st===1?.5+.42*(1-h.t/(h.of||40)):.42;q.s+=(to-q.s)*Math.min(1,dt*5);q.g.scale.set(1+p+(1-q.s)*.35,q.s*(1+p),1+p+(1-q.s)*.35);q.v.visible=up||h.st===1&&Math.sin(V.t*8)>0;q.v.material.color.set(up?'#8dff6a':'#4f7a3e');
    if(V.was[i]!==undefined&&V.was[i]!==h.st&&h.st)for(let j=0;j<26;j++)K.bit(q.x,1,q.z,K.rnd(-5,5),K.rnd(0,5),K.rnd(-5,5),K.rnd(.5,1.1),j%2?'#7dff6a':'#a8324c',1);if(V.was[i]!==undefined&&V.was[i]!==h.st)K.sound.here(h.st?'skitter_die':'skitter_scream',q.x,q.z,{rate:h.st?.42:.6,reach:60,gap:0,key:'heart'});V.was[i]=h.st;q.ring.visible=q.fill.visible=h.st===1;if(h.st===1)q.fill.scale.setScalar(Math.max(.02,1-h.t/(h.of||40)));if(up&&k<.999)bars(q.x,3.5,q.z,k,'#8dff6a')});
  m.C.forEach((c,i)=>{const q=V.C[i],on=!!c.open,dead=c.hp<=0,st=dead?2:on?1:0;if(q.st!==undefined&&q.st!==st)K.sound.here(['skitter_bite','skitter_scream','skitter_die'][st],q.x,q.z,{rate:[.5,.5,.32][st],gain:st?1:.8,reach:70,gap:0,key:'core'});q.st=st;q.k+=((dead?1.25:on?1:0)-q.k)*Math.min(1,dt*(on?7:5));q.P.forEach((p,j)=>p.rotation.x=.98*q.k+(on&&!K.calm?.05*Math.sin(V.t*7+j):0)-.12);q.eye.visible=!dead;const e=on?1+.08*Math.sin(V.t*9):.7;q.eye.scale.setScalar(e);q.eye.material.color.set(on?Math.sin(V.t*14)>0?'#d8ff9a':'#8dff6a':'#4f7a3e');q.s+=((dead?.5:1)-q.s)*Math.min(1,dt*3);q.g.scale.y=q.s*(m.C.length>1?.78:1)*(on||K.calm?1:1+.03*Math.sin(V.t*3));q.halo.visible=on;if(m.met&&!dead)bars(q.x,m.C.length>1?3.6:4.3,q.z,c.hp/c.max,on?'#d8ff9a':'#5f8a4e')});
  for(;nb<V.bars.length;nb++)V.bars[nb].forEach(q=>q.visible=false);
  let n=0;for(const o of m.pods){if(!o.st){if(o.was)K.sound.here('skitter_die',...t.at(o.x,o.z),{rate:1.5,gain:.6,key:'pod'});if(o.was)for(let j=0;j<14;j++){const w=t.at(o.x,o.z);K.bit(w[0],.7,w[1],K.rnd(-4,4),K.rnd(1,5),K.rnd(-4,4),K.rnd(.4,.9),j%2?'#7dff6a':'#5a4a4c',.9)}o.was=0;continue}o.was=1;const w=t.at(o.x,o.z),d=hyp(K.me.x-w[0],K.me.z-w[1]),near=d<N.pod.see?1-d/N.pod.see:0,s=1+(K.calm?0:.05+.12*near)*Math.sin(V.t*(3+near*14)+n);V.o.position.set(w[0],0,w[1]);V.o.rotation.set(0,n*1.7,0);V.o.scale.set(s,1/Math.sqrt(s)*(1+.1*near),s);V.o.updateMatrix();V.podB.setMatrixAt(n,V.o.matrix);V.podG.setMatrixAt(n++,V.o.matrix)}
  for(const q of[V.podB,V.podG]){q.count=n;q.visible=n>0;q.instanceMatrix.needsUpdate=true}
  // where the floor is about to slam: a ring that fills, then spikes
  const S=m.slam||[];for(const s of S){const k=s.join();if(V.slams.some(q=>q.key===k))continue;let i=0;while(V.slams[i]&&V.slams[i].t<9)i++;const q=V.slam(i);Object.assign(q,{key:k,t:s[2]-t.clock-N.slam.warn<-N.slam.warn?1:t.clock-s[2],x:s[0],z:s[1],at:s[2]});q.t=0}
  for(const q of V.slams){if(q.t>=9)continue;const u=t.clock-q.at;if(u>.8||u<-3){q.t=9;q.key='';q.a.visible=q.b.visible=q.c.visible=false;continue}const f=clamp(1+u/N.slam.warn,0,1);q.a.visible=q.b.visible=u<.1;for(const o of[q.a,q.b,q.c])o.position.set(q.x,o===q.c?0:.06,q.z);q.b.scale.setScalar(N.slam.r*Math.max(.02,f));q.c.visible=u>=0;if(u>=0){q.c.position.y=-2+2*Math.min(1,u*12)-Math.max(0,u-.35)*4.4;if(!q.hit){q.hit=1;K.sound.here('breach',q.x,q.z,{rate:1.35,gain:.5,reach:30,gap:.15,key:'slam'});for(let j=0;j<8;j++)K.bit(q.x+K.rnd(-1,1),.2,q.z+K.rnd(-1,1),K.rnd(-3,3),K.rnd(1,4),K.rnd(-3,3),.5,'#7a3a4c',.9)}}else q.hit=0}
  for(const c of V.clamps){const D=c.D,u=D.u||0;if(D.mesh)D.mesh.position.y=-4000;D.hush=true;const sh=D.st>0;if(c.sh!==undefined&&c.sh!==sh)K.sound.here('skitter_bite',D.x,D.z,{rate:sh?.42:.55,gain:.9,key:'lip'});c.sh=sh;c.g.visible=u>.03;if(!c.g.visible)continue;const h=D.w/2,sq=1+(K.calm?0:.03*Math.sin(V.t*5+D.x));c.L.forEach((q,i)=>{const s=i?1:-1;q.position.set(0,0,s*(h+.5-(h+.02)*u*.98));q.scale.set(1.1,sq*1.02,Math.max(.6,h*.72))})}
  t.see=m.ph===1&&m.met&&loc(t,K.me)[1]<-13.5?t.at(0,CORE[1]):null;      // the camera leans toward the core, so it is never behind the panel
  const g=goal(K,t);guide(K,t,V.G,g,dt);if(g?.high&&V.G.pin.visible)V.G.pin.position.y+=2;if(m.ph===2&&(V.quake=(V.quake||0)-dt)<=0){V.quake=K.rnd(.7,1.6);K.shake(.16);K.sound.here('groan',undefined,undefined,{rate:.6,gain:.7,gap:2.5,key:'quake'});if(!inShuttle(t,K.me))for(let j=0;j<10;j++)K.bit(K.me.x+K.rnd(-5,5),2.6,K.me.z+K.rnd(-5,5),0,-1,0,.9,'#7a3a4c',1)}}
function map(K,t,q){const m=t.data;if(m.ph===undefined)return;const g=goal(K,t);m.H.forEach((h,i)=>{if(h.st<2)q.dot(...t.at(...HEART[i]),q.big?9:6,h.st?'#4f7a3e':HCOL[i],'#1d1528')});if(m.ph<2)q.dot(...t.at(...CORE),q.big?11:7,m.met?'#8dff6a':'#5f8a4e','#1d1528');if(q.big)for(const o of m.pods)if(o.st)q.dot(...t.at(o.x,o.z),3.5,'#8dff6a','#1d1528');
  if(g?.at&&q.blink)q.dot(...t.at(...g.at),q.big?9:6.5,'#ffc15a','#1d1528');if(q.big)for(const[n,x,z]of[[HNAME[0],-20,6],[HNAME[1],20,6],['Core',0,-24],['Nursery',0,-7],['Shuttle',0,31]])q.text(n,...t.at(x,z))}
function list(K,t){const m=t.data,L=[],g=goal(K,t);if(m.ph===undefined)return L;if(g)L.push({s:'Next step',c:g.hot?'#ff5a46':'#ffc15a',t:g.text+(g.left!==undefined?' '+Math.ceil(g.left)+' s':''),...(g.at?{x:t.at(...g.at)[0],z:g.at[1]}:{})});
  if(m.ph===0)m.H.forEach((h,i)=>L.push({s:'The hive',c:h.st?'#8d7f9c':HCOL[i],t:HNAME[i]+' '+(h.st?'is down for '+Math.ceil(h.t)+' s':Math.round(h.hp/h.max*100)+'%'),x:t.at(...HEART[i])[0],z:HEART[i][1]}));
  else if(m.ph===1)m.C.forEach(c=>L.push({s:'The hive',c:'#8dff6a',t:'The core '+Math.round(c.hp/c.max*100)+'%',x:t.at(...CORE)[0],z:CORE[1]}));return L}
const DV=(x,z,tx,tz,d)=>{const l=hyp(tx-x,tz-z),u=(tx-x)/l,v=(tz-z)/l;return[x+u*d,z+v*d,Math.atan2(v,u)*57.29578]},vein=(x,z,tx,tz,d,w,n)=>{const[a,b,c]=DV(x,z,tx,tz,d);return[+a.toFixed(2),+b.toFixed(2),+c.toFixed(1),w,1.8,{n,shut:n!=='ll'&&n!=='rl',c:'rose'}]};
const DEF=(window.FV_SITES??={}).hive={id:'hive',title:'The Hive',line:'Find where the eggs come from. Go inside.',pal:'flesh',st:'flesh',col:'rose',air:false,tank:300,start:[0,30.4],N,lit:true,
 twists:{two:{n:'Two of everything',line:'There are two cores. They take turns.'},slick:{n:'Slick',line:'The floor is wet. With what, nobody asked.'},loud:{n:'Loud',line:'Twice the pods, and everything in here dies in half the shots.'}},
 finds:FINDS,things:THING,ownNames:true,mapReach:37,dark:[[-36,36,-38,26.6]],
 rooms:[{n:'Throat',k:'disc',x:0,z:22,r:5},{n:'Fork',k:'disc',x:0,z:9,r:6},{n:HNAME[0],k:'disc',x:-20,z:2,r:7},{n:HNAME[1],k:'disc',x:20,z:2,r:7},{n:'Nursery',k:'disc',x:0,z:-7,r:6.4},{n:'Low pocket',k:'disc',x:-16,z:20,r:4.4},{n:'High pocket',k:'disc',x:16,z:20,r:4.4},{n:'The core',k:'disc',x:0,z:-25,r:9},
  {n:'Gullet',k:'tun',p:[0,22,0,9],w:3.6},{n:'Left vein',k:'tun',p:[-20,2,0,9],w:3.4},{n:'Right vein',k:'tun',p:[0,9,20,2],w:3.4},{n:'Mid vein',k:'tun',p:[0,9,0,-7],w:3.4},{n:'Core gate',k:'tun',p:[0,-7,0,-25],w:4},{n:'Left back vein',k:'tun',p:[-20,2,0,-25],w:3.2},{n:'Right back vein',k:'tun',p:[20,2,0,-25],w:3.2},{n:'Low loop',k:'tun',p:[-16,20,-20,2],w:3},{n:'High loop',k:'tun',p:[16,20,20,2],w:3},{n:'Low gut',k:'tun',p:[-16,20,0,22],w:3},{n:'High gut',k:'tun',p:[0,22,16,20],w:3}].map(q=>({...q,air:1})).concat([
  {n:'Shuttle',b:[-2.2,2.2,27.2,35.2],hold:1,air:1,open:1,st:'metal',c:'bone',floor:['#d8cbb9','#e2d6c5','#cfc2b0']}]),
 doors:[[0,26.9,'z',3.4,2.2,{n:'mouth',c:'rose'}],[0,-14.7,'z',4,1.8,{n:'gate',locked:true,c:'rose'}],vein(0,-25,-20,2,10.4,3.2,'lc'),vein(-20,2,0,-25,8.4,3.2,'lb'),vein(0,-25,20,2,10.4,3.2,'rc'),vein(20,2,0,-25,8.4,3.2,'rb'),vein(-20,2,-16,20,9.4,3,'ll'),vein(20,2,16,20,9.4,3,'rl')],
 props:[['hbase',...HEART[0]],['hbase',...HEART[1]],['cbase',...CORE],['helm',0,33.8,180]],
 extra:{hbase(){return{round:1.5}},cbase(){return{round:2.4}}},
 begin,step,loaded,net,apply,view,map,list,goal}}
