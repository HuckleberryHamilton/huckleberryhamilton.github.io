/* LAST CALL: a station is coming apart with five people still inside. No shooting, only choices.
   Every piece has a time. It flashes for a while, then tears off, and the hall it hung on blows out into space until its door slams.
   Everyone the crew does not reach gets to an escape pod at the last second, so nobody dies.
   The host runs begin / step / can / act / loaded. Every screen runs view / map, from what net() sends. */
{
const N={                          // every number worth tuning, in seconds and metres
  pace:1,                          // stretch the whole clock: 1.2 gives a fifth more time
  first:57, gap:[37,35,35,35,26],  // when the first piece goes, then the time between pieces: far, far, near, near, Control, the dock ring
  crew:[1,.88,.8,.75],             // the clock runs faster for two, three and four players
  warn:20, tear:2.6,               // flashing before a piece goes, and how long it pulls at whoever is inside before it drops
  drag:2.1,                        // how hard it pulls while it tears. Walking in a suit is 4.3, so you can still make the door from close by
  wind:12, reach:9, pull:9.5,      // then the hall it hung on: how long, how far and how hard
  least:24,                        // never less than this between two pieces, whatever Jun did
  shut:2.2, open:.8, force:4,      // seconds to shut a door by hand before a piece goes, to open it again, and to force a jammed one
  jams:[2,1,1,1,0],                // doors jammed at the start, then after each piece that goes
  follow:3.8, lost:17,             // slowest follower, and how far behind is lost
  orla:{speed:5.7,ahead:6.5,wait:3.2}, vesh:{near:27,run:6.2,close:2.6,cry:7,talk:3.5}, doc:{free:4}, pim:{speed:3.6}, jun:{work:8,hold:40}, told:{speed:5.4},
  stow:14,                         // how far off a stowaway smells you
  liar:{time:13,steal:25,bounty:20}, head:15,
  loot:[['salvage',12,-15.9,9.6],['power',10,24.4,2.9],['air',10,20.2,-21.4],['salvage',10,3.4,3.9],['fuel',10,13.4,12.2],['salvage',12,-24.2,-3]]};

// what can fall. rooms go together, door = the one that slams, far = the hole it tears from, near = the halls the wind reaches
const F={
  clinic:{n:'Clinic',rooms:['Clinic','Clinic hall','Ring north-west'],door:'Clinic door',far:[-20.4,-27],in:[-17.4,-6.9],near:['Ring west'],c:[-17.55,-22.46]},
  seeds:{n:'Seed store',rooms:['Seed store','Store hall','Ring north-east'],door:'Store door',far:[20.4,-27],in:[17.4,-6.9],near:['Ring east'],c:[17.55,-22.46]},
  bunks:{n:'Bunks',rooms:['Bunks'],door:'Bunks door',far:[-30.6,0],in:[-22.4,0],near:['Ring west','West spoke'],c:[-25.8,0]},
  shop:{n:'Workshop',rooms:['Workshop'],door:'Workshop door',far:[30.6,0],in:[22.4,0],near:['Ring east','East spoke'],c:[25.8,0]},
  control:{n:'Control',rooms:['Control','South spoke','West spoke','East spoke'],door:'South door',also:['West door','East door'],far:[0,-7.6],in:[0,15.2],near:['Ring dock'],c:[0,0]},
  ring:{n:'Dock ring',rooms:['Ring west','Ring dock','Ring east'],door:'Dock door',far:[0,13],in:[0,20.2],near:[],c:[0,18.5],lab:[11.5,14.2],more:['West ring door','East ring door']}};
const KEYS=Object.keys(F),DOORS=[...KEYS.flatMap(k=>[F[k].door,...F[k].also||[],...F[k].more||[]])],doorKey=Object.fromEntries(KEYS.flatMap(k=>[F[k].door,...F[k].also||[],...F[k].more||[]].map(d=>[d,k])));

// the people. at = where they wait, home = where Vesh runs back to
const WHO=[
  {id:'doc',name:'Doc Amari',at:[-18.4,-20.6],look:{suit:'#e9e4ea',trim:'#3fb3a6',hair:'#b9b4bd',skin:'#8a5a42'}},
  {id:'orla',name:'Orla',at:[16.2,-20.4],look:{suit:'#5a7f4e',trim:'#f0b84a',hair:'#c4552d',skin:'#efc3a0'}},
  {id:'vesh',name:'Vesh',at:[-25.6,.9],look:{suit:'#8d7bb8',trim:'#d9c6f2',hair:'#1f1a26',skin:'#c98f6b'}},
  {id:'pim',name:'Pim',at:[25.4,-.4],look:{suit:'#4f6a86',trim:'#ff9a4a',hat:'#f0b84a',skin:'#efc3a0'}},
  {id:'jun',name:'Jun',at:[2.2,-2.9],look:{suit:'#34405e',trim:'#d98aa0',hair:'#2b2230',skin:'#e0ab84'}},
  {id:'tam',name:'Tam',at:[-14.2,12.6],extra:1,look:{suit:'#a8506a',trim:'#fff6ea',hair:'#e9dccb',skin:'#efc3a0'}},
  {id:'rue',name:'Rue',at:[18.4,3.8],extra:1,look:{suit:'#a8506a',trim:'#5fd0c0',hair:'#e9dccb',skin:'#efc3a0'}}];
const TOOLS=[['Control',-3.3,2.8],['Ring west',-15.6,7.6],['Ring dock',-6.6,17.4]],CASE=[18.6,-21.2];
// what two of them will not leave without
const GOODS={seeds:{name:'Orla\u2019s seed case',col:'#7fb069',load:1,draw(b,{bx,C}){bx(b,'#4f8a3c',.62,.36,.4,0,.2,0);bx(b,'#fff6ea',.64,.06,.42,0,.22,0);bx(b,C.kick,.22,.05,.06,0,.42,0);bx(b,'#c9e8a8',.2,.16,.02,0,.2,.21)}},tools:{name:'Pim\u2019s toolbox',col:'#f0b84a',load:1,draw(b,{bx,C}){bx(b,'#d8573c',.66,.28,.32,0,.15,0);bx(b,'#8a96ad',.68,.05,.34,0,.29,0);bx(b,C.kick,.4,.05,.06,0,.46,0);for(const s of[-1,1])bx(b,C.kick,.05,.16,.05,s*.18,.38,0);bx(b,'#f0b84a',.1,.1,.02,0,.2,.17)}}};
// short lines over their heads. They are sent as numbers
const SAY={doc0:'Get this thing off my leg!',doc3:'It\u2019s broken. You\u2019ll have to drag me.',doc1:'Ow. Don\u2019t stop.',doc2:'I\u2019ll be right here. Obviously.',
  orla0:'Take my seed case! I\u2019ll run ahead.',orla1:'Come on, come on!',orla2:'My case! Pick it up!',orla3:'Leave it, then. Let\u2019s go.',orla4:'Forget the case. Go!',
  vesh0:'When it blows, stand still with me. Please.',vesh1:'It\u2019s going to blow. Stay close!',vesh2:'No no no no!',vesh3:'Okay. Okay. I\u2019m okay.',vesh4:'Sorry. I\u2019m ready now.',
  pim0:'Not without my toolbox. It\u2019s in Control.',pim1:'Not without my toolbox. It\u2019s in the west ring.',pim2:'Not without my toolbox. It\u2019s in the dock ring.',pim3:'That\u2019s the one. After you.',pim4:'It fell? Then let\u2019s not.',
  jun0:'Get the others first. I can hold a piece for you.',jun4:'Not until the others are out.',jun5:'My turn? Let\u2019s go.',jun1:'Eight seconds. Go, I\u2019ve got this.',jun2:'Done. That buys you 40 seconds.',jun3:'Too late for that one. I\u2019ll hold the next.',
  told:'On my way!',here:'I\u2019ll wait here!',wait:'Wait for me!',safe:'Thank you.',safe2:'I owe you one.',shut:'Hey! Open the door!',liar:'Nice ship. Mine now.'},KEYSAY=Object.keys(SAY);
const TOOLSAY={Control:'pim0','Ring west':'pim1','Ring dock':'pim2'};

const hyp=(a,b)=>Math.sqrt(a*a+b*b),PH=['calm','warn','tear','wind','over'],OUT=['safe','pod','bolt','got'];
let K0=null;                     // the kit, kept for the small helpers here. World metres in, room names out
const room=(x,z)=>K0.room(x,z),floor=(x,z)=>{const c=K0.grid.at(x,z);return c>=0&&K0.grid.zone[c]>=0},inRooms=(t,f,x,z)=>f.rooms.includes(room(x,z));
const canReach=(x0,z0,x,z)=>K0.route({x:x0,z:z0,path:[]},x,z);
const upright=p=>!p.out&&!p.drift;
const dirOf=f=>{const a=f.in,b=f.far,d=hyp(b[0]-a[0],b[1]-a[1])||1;return[(b[0]-a[0])/d,(b[1]-a[1])/d]};      // layout metres, as the kit wants them
const mmss=s=>(s/60|0)+':'+String(s%60).padStart(2,'0');
const next=M=>F[M.order[M.i]];
const left=(t,M)=>Math.max(0,M.at[M.i]-t.clock);

// ---------- wind, falling pieces. Used by the host's rules and by a guest's picture of them
// while a piece tears it drags at everyone inside, but not so hard that you cannot run for the door
const drag=(K,t,f,dt)=>{const d=dirOf(f),x=d[0]*(t.mirror?-1:1);for(const p of K.players)if(upright(p)&&inRooms(t,f,p.x,p.z))K.slide(p,x*N.drag*dt,d[1]*N.drag*dt)};
const windOn=(t,f)=>t.breach({name:f.n,hole:f.in,dir:dirOf(f),has:(x,z)=>{const w=t.at(x,z),d=t.door[f.door];return f.near.includes(room(...w))||hyp(w[0]-d.x,w[1]-d.z)<2&&floor(...w)},reach:N.reach,pull:N.pull,open:N.wind+1});
const slam=(t,f)=>{for(const d of[f.door,...f.also||[]])t.door[d].shut()};

// ---------- the rules
const say=(K,t,f,k,s)=>{const M=t.M;if(f.said===k&&t.clock-f.saidAt<6)return;f.said=k;f.saidAt=M.lastSay=t.clock;speak(t,f.a,SAY[k],s);M.talk=[...M.talk.slice(-3),[++M.talkN,f.a.id,KEYSAY.indexOf(k)]]};
const gone=(M,k)=>M.order.indexOf(k)<M.down;
const boxOf=(K,t,kind)=>K.boxes.find(b=>b.kind===kind)||null;
const aboard=(t,x,z)=>room(x,z)==='Shuttle';
const goal=(K,t,f,x,z,every=.35)=>{f.re-=f.dt;if(f.re>0&&f.a.path.length)return true;if(f.re>0&&f.stuck)return false;f.re=every;const ok=K.route(f.a,x,z);f.stuck=!ok;return ok};
// the stowaway goes for players and whoever is with them, and leaves people who wait alone: one loose thing should not empty the station by itself
function prowl(K,t,a,dt){let q=null,b=N.stow;const see=(o,k=0)=>{const d=hyp(o.x-a.x,o.z-a.z)-k;if(d<b&&!(o.down>0)){b=d;q=o}};for(const p of K.players)if(upright(p))see(p,2.5);for(const v of t.M.folk)if(v.st==='lead'&&v.w!=='doc')see(v.a);
  if(q){a.foe=q;a.look=1;return false}
  a.foe=null;a.aiming=false;a.wild=(a.wild||0)-dt;if(!a.path.length&&a.wild<=0){a.wild=1+K.rnd(0,2);const r=K.rnd(2.2,3.2),p=K.near(...t.at(18.5*Math.cos(r),18.5*Math.sin(r)));if(p)K.route(a,...p)}return true}
const saved=M=>M.folk.filter(f=>f.st==='safe').length;

function begin(K,t){K0=K;const M=t.M=fresh(),R=t.rng,flip=()=>R()<.5;
  const far=flip()?['clinic','seeds']:['seeds','clinic'],mid=flip()?['bunks','shop']:['shop','bunks'];M.order=[...far,...mid,'control','ring'];
  const k=N.pace*N.crew[Math.min(4,Math.max(1,t.crew))-1];let s=N.first*k;M.at=M.order.map((_,i)=>i?s+=N.gap[i-1]*k:s);
  M.twist=t.twist||'';const full=M.twist==='full',walkers=['orla','vesh','pim','jun'];M.liar=M.twist==='liar'?walkers[R()*4|0]:'';
  for(const w of WHO){if(w.extra&&!full)continue;const look={...w.look};if(M.liar===w.id)look.trim='#e2483d';   // the one in red is not who they say
    const at=K.near(...t.at(...w.at))||t.at(...w.at),a=K.person(look,...at,{name:w.name,speed:4.4,face:R()*6});
    M.folk.push({w:w.id,name:w.name,a,st:'wait',lead:null,home:at,re:0,dt:0,touch:0,stuck:false,seen:false,calm:false,look});if(w.id==='doc'){a.pose='lie';a.y=.27;M.folk.at(-1).st='pinned'}}
  M.of=M.folk.length;const T=TOOLS[R()*TOOLS.length|0];M.tools=T[0];
  const put=(kind,n,x,z)=>{const p=t.at(x,z),q=K.near(...p)||p;return GOODS[kind]?K.special(kind,...q,GOODS[kind]):K.crate(kind,n,...q)};
  put('tools',1,T[1],T[2]);put('seeds',1,...CASE);for(const[kind,n,x,z]of N.loot)put(kind,n,x,z);
  if(M.twist==='stow')for(let i=0;i<1+t.crew;i++){const p=K.near(...t.at(-15.5+i*.9,10.6-i*1.7));if(p)K.foe('skitter',...p,{sense:14,mind:(a,dt)=>prowl(K,t,a,dt)})}
  jam(K,t,M,N.jams[0]);
  for(let i=0;i<4;i++)t.dark(i,M.twist==='dark'?1:0);
  t.say('Last Call: five people aboard, and it won\u2019t hold'.replace('five',full?'seven':'five'),1)}
const fresh=()=>({order:[],at:[],i:0,down:0,ph:'calm',phT:0,folk:[],talk:[],talkN:0,held:0,sealed:false,jam:[],kept:'',tools:'',pods:[],liar:'',twist:'',of:5,tick:0,lastSay:-9});

function step(K,t,dt){const M=t.M;if(!M)return;M.phT+=dt;if(M.job&&!M.job.ok()){M.job.h.off();M.job=null}pieces(K,t,M,dt);for(const f of M.folk){f.dt=dt;if(!OUT.includes(f.st))person(K,t,M,f,dt)}
  shutIn(K,t,M,dt);liar(K,t,M,dt);
  t.red((M.ph==='warn'||M.ph==='tear')&&K.players.some(p=>upright(p)&&inRooms(t,next(M),p.x,p.z)));      // the light turns red for as long as someone stands in what is about to go
  t.count('saved',saved(M),'Saved '+saved(M)+' of '+M.of);
  if(!M.told&&(M.ph==='over'||M.folk.every(f=>OUT.includes(f.st)))){M.told=1;
    if(M.kept)t.find(M.kept);const T=M.folk.find(f=>f.st==='safe'&&f.w===M.liar);if(T){T.st='got';M.of--;t.pay(N.liar.bounty);t.say(T.name+' was a raider. Tied up in the back, bounty '+N.liar.bounty,1)}
    const n=saved(M);t.count('saved',n,'Saved '+n+' of '+M.of);t.over(n===M.of?'Everyone is out. Take them home':n+' of '+M.of+' aboard, the rest took pods. Take them home')}}

function pieces(K,t,M,dt){if(M.ph==='over')return;const f=next(M),T=left(t,M),d=t.door[f.door];
  if(M.ph==='calm'||M.ph==='warn'){const w=T<=N.warn;if(w&&M.ph==='calm'){M.ph='warn';M.phT=0;t.say(f.n+' is going in '+N.warn+' seconds',1)}else if(!w&&M.ph==='warn')M.ph='calm';
    if(w&&(M.groan=(M.groan||0)-dt)<=0){M.groan=2.4;for(const v of M.folk)if(v.w==='vesh'&&v.st==='lead'&&!v.calm&&T<N.vesh.cry&&T>1&&near(t,v,f))say(K,t,v,'vesh1')}
    if(T<=0){M.ph='tear';M.phT=0;M.sealed=d.isShut;t.say(f.n+' is tearing off!',1);scare(K,t,M,f)}return}
  if(M.ph==='tear'){drag(K,t,f,dt);if(M.phT<N.tear)return;
    let inside=0;const D=dirOf(f);for(const p of K.players)if(upright(p)&&inRooms(t,f,p.x,p.z)){inside++;K.blowOut(p,D)}
    if(inside)return;                                             // never drop a floor with a player on it: they are off it first, then it goes
    for(const v of M.folk)if(!OUT.includes(v.st)&&(inRooms(t,f,v.a.x,v.a.z)))pod(K,t,M,v,f);
    if(f===F.ring)for(const a of[...K.people])if(a.trip&&(a.role==='skitter'||a.role==='lurcher'))K.gone(a,true);      // nothing left out there to walk on
    t.drop(f.rooms);M.down++;for(const e of f.also||[])t.door[e].shut();
    for(const v of M.folk)if(!OUT.includes(v.st)&&!floor(v.a.x,v.a.z))pod(K,t,M,v,f);
    M.ph='wind';M.phT=0;if(M.sealed||!f.near.length)settle(K,t,M,f);else windOn(t,f);return}
  if(M.ph==='wind'&&M.phT>=N.wind)settle(K,t,M,f)}
function settle(K,t,M,f){t.windOff();slam(t,f);if(M.sealed)t.say(f.n+' is gone. The door held');M.sealed=false;M.i++;if(M.i>=M.order.length){M.ph='over';M.i=M.order.length-1;return}M.ph='calm';M.phT=0;jam(K,t,M,N.jams[M.i]||0);if(next(M)===F.control&&M.folk.some(v=>v.w==='jun'&&!OUT.includes(v.st)))t.say('Control goes next, and Jun is still at the desk',1)}
const near=(t,v,f)=>{const h=t.at(...f.in);return hyp(v.a.x-h[0],v.a.z-h[1])<N.vesh.near};
// the frame twists and a door sticks. There is nearly always another way round, or force it
function jam(K,t,M,n){for(;n>0;n--){const L=DOORS.filter(d=>d!=='Dock door'&&!t.door[d].isShut&&!gone(M,doorKey[d])&&doorKey[d]!==M.order[M.i]);if(!L.length)return;const d=L[t.rng()*L.length|0];M.jam.push(d);t.door[d].shut();if(t.clock>1)t.say('The '+d+' has jammed shut')}}
// Vesh bolts the first time something blows near by, unless someone is standing still beside them
function scare(K,t,M,f){for(const v of M.folk)if(v.w==='vesh'&&v.st==='lead'&&!v.calm&&near(t,v,f)){v.calm=true;const p=v.lead,with_=p&&upright(p)&&hyp(p.x-v.a.x,p.z-v.a.z)<N.vesh.close&&(p.grab||!p.going);
    if(with_){say(K,t,v,'vesh3');continue}const safe=!gone(M,'bunks')&&f!==F.bunks&&!t.door['Bunks door'].isShut&&canReach(v.a.x,v.a.z,...v.home);v.lead=null;say(K,t,v,'vesh2');t.say('Vesh panicked'+(safe?' and ran back to the Bunks':' and froze'),1);v.st=safe?'panic':'lost';v.a.path=[];v.re=0}}
function pod(K,t,M,v,f){const c=[v.a.x,v.a.z];M.podN=(M.podN||0)+1;M.pods=[...M.pods.slice(-3),[M.podN,Math.round(c[0]*10)/10,Math.round(c[1]*10)/10,M.order.indexOf(KEYS.find(k=>F[k]===f))]];v.st='pod';v.lead=null;K.gone(v.a);const b=v.w==='pim'&&boxOf(K,t,'tools');if(b&&!b.by&&!floor(b.x,b.z))K.take(b);t.say(v.name+' got to an escape pod')}
function save(K,t,M,v){const p=v.lead||null;v.st='safe';v.lead=v.a.lead=null;v.stuck=false;const a=v.a,n=M.folk.filter(q=>q.st==='safe').length,s=[[-1.5,25.4],[1.5,25.4],[-1.5,24.1],[1.5,24.1],[-1.5,22.9],[1.5,22.9],[1.5,28]][(n-1)%7];
  if(a.down>0)K.up(a);for(const b of K.boxes)if(b.by===a){b.by=null;b.age=0;a.carry=false}a.saved=true;
  a.speed=3;const q=K.near(...t.at(...s));if(q)K.route(a,...q);t.pay(N.head);t.say(v.name+' is aboard. '+n+' of '+M.of,n===M.of);say(K,t,v,n%2?'safe':'safe2');
  if(!M.kept&&v.w==='doc')M.kept='clinickit'}
const lose=(K,t,v,k)=>{v.st='lost';v.lead=v.a.lead=null;v.a.path=[];if(k)say(K,t,v,k)};

function person(K,t,M,v,dt){const a=v.a;a.lead=v.st==='lead'&&v.w!=='doc'?v.lead:null;a.wait=9;a.quick=v.w==='pim'?N.pim.speed:6;      // the kit shows who they are with, where they walk is decided here
  if(aboard(t,a.x,a.z)||a.dragged&&aboard(t,a.dragged.x,a.dragged.z))return save(K,t,M,v);
  if(a.down>0&&v.w!=='doc'){if(v.lead||v.st==='run'||v.st==='ahead'||v.st==='panic')v.st='lost',v.lead=null;return}      // knocked over by a stowaway: drag them, or wait for them to get up
  // someone close enough to talk to
  let who=null,d0=1.75;for(const p of K.players)if(upright(p)){const d=hyp(p.x-a.x,p.z-a.z);if(d<5&&!v.seen&&t.clock-M.lastSay>2.2&&v.st!=='lead'&&K.sight(p.x,p.z,a.x,a.z)){v.seen=true;hello(K,t,M,v)}if(d<d0&&K.sight(p.x,p.z,a.x,a.z)){d0=d;who=p}}
  // the wind: everyone on foot grabs something and waits it out
  if(M.ph==='wind'&&v.w!=='doc'&&t.wind?.has(a.x,a.z)&&hyp(t.wind.hole.x-a.x,t.wind.hole.z-a.z)<N.reach*.85&&v.st!=='panic'){a.path=[];a.pose='cling';a.face=Math.atan2(a.x-t.wind.hole.x,a.z-t.wind.hole.z);v.cling=true;return}
  if(v.cling){v.cling=false;a.pose=null;v.re=0}
  if(v.st==='pinned')return;
  if(v.w==='doc'){if(a.dragged){v.st='lead';if((v.moan=(v.moan??5)-dt)<=0){v.moan=11;say(K,t,v,'doc1')}}else if(v.st==='lead'){v.st='lost';say(K,t,v,'doc2')}return}
  const p=v.lead;if(p&&(!K.players.includes(p)||!upright(p)))return lose(K,t,v,'here');
  if(v.st==='busy')return junWork(K,t,M,v,dt);
  if(v.st==='panic'){a.speed=N.vesh.run;const h=v.home;if(gone(M,'bunks')||t.door['Bunks door'].isShut){lose(K,t,v);return}if(hyp(h[0]-a.x,h[1]-a.z)<1.2){v.st='lost';a.path=[];return}goal(K,t,v,...h,.8);return}
  if(v.st==='run'){a.speed=N.told.speed;goal(K,t,v,...t.at(0,24),1);return}
  const C=v.w==='orla'&&boxOf(K,t,'seeds'),B=v.w==='pim'&&boxOf(K,t,'tools');
  if(v.w==='orla'){
    if(v.st==='ahead'){if(!C)return lose(K,t,v);if(!C.by||!K.players.includes(C.by)){a.path=[];v.st='wait';say(K,t,v,'orla2');return}v.lead=C.by;const l=C.by,d=hyp(l.x-a.x,l.z-a.z);
      const lz=t.loc(l.x,l.z),az=t.loc(a.x,a.z);a.speed=N.orla.speed;
      if(d>N.orla.ahead){if(!v.hold){v.hold=1;say(K,t,v,'orla1',2)}a.path=[];a.face=Math.atan2(l.x-a.x,l.z-a.z);if(d>N.lost)return lose(K,t,v,'wait');return}if(v.hold&&d>N.orla.ahead-2.5)return;v.hold=0;goal(K,t,v,...t.at(0,24),.8);return}
    if((v.st==='wait'||v.st==='lost'||v.st==='lead')&&C?.by&&K.players.includes(C.by)&&hyp(C.by.x-a.x,C.by.z-a.z)<7){v.st='ahead';v.re=0;v.hold=0;return}
    if(v.st==='wait'&&C&&!v.free){if(next(M)===F.seeds&&M.ph==='warn'||!C)v.free=true,say(K,t,v,'orla4');else if(who){v.touch+=dt;if(v.touch>N.orla.wait){v.free=true;say(K,t,v,'orla3')}else return}else{v.touch=Math.max(0,v.touch-dt*.5);return}}}
  if(v.w==='pim'&&!v.ok){if(B&&B.by&&K.players.includes(B.by)&&hyp(B.by.x-a.x,B.by.z-a.z)<2.3){v.lead=B.by;{const f=B.by;B.by=a;a.carry=true;f.carry=K.boxes.some(b=>b.by===f)}v.ok=true;v.st='lead';say(K,t,v,'pim3')}
    else if(!B){if(who){v.ok=true;say(K,t,v,M.loaded?.tools?'pim3':'pim4')}else return}else return}
  if(v.w==='tam'||v.w==='rue'){if(who){v.st='run';v.re=0;say(K,t,v,'told')}return}
  if(v.w==='jun'&&!v.go){if(next(M)===F.control||M.folk.every(q=>q===v||OUT.includes(q.st)))v.go=true;else{if(who&&!v.told){v.touch+=dt;if(v.touch>1.2&&v.said!=='jun0'){v.touch=-8;say(K,t,v,'jun4')}}return}}
  if(v.w==='vesh'&&v.st==='wait'){if(!who){v.touch=Math.max(0,v.touch-dt);return}v.touch+=dt;a.face=Math.atan2(who.x-a.x,who.z-a.z);if(v.touch<N.vesh.talk)return}
  if(v.st==='wait'||v.st==='lost'){if(who){if(v.w==='jun')say(K,t,v,'jun5');v.st='lead';v.lead=who;v.re=0;v.far=0;if(v.w==='vesh'&&v.calm&&!v.sorry){v.sorry=1;say(K,t,v,'vesh4')}}return}
  if(v.st==='lead'){const l=v.lead;if(!l)return lose(K,t,v);const line=M.folk.filter(q=>q.lead===l&&q.st==='lead'&&q.w!=='doc'),k=line.indexOf(v),d=hyp(l.x-a.x,l.z-a.z),gap=1.25+.8*k;
    a.speed=Math.max(v.w==='pim'?N.pim.speed:N.follow,Math.min(6.5,(l.speed||4)*1.05))*(d>gap+3?1.25:1);
    if(d>N.lost){v.far+=dt;if(v.far>1.5)return lose(K,t,v,'wait')}else v.far=0;
    if(d>gap+.5)goal(K,t,v,l.x-Math.sin(l.face)*gap*.8,l.z-Math.cos(l.face)*gap*.8,.3);else{a.path=[];v.re=0;v.stuck=false}}}

function hello(K,t,M,v){const k={doc:'doc0',orla:boxOf(K,t,'seeds')?'orla0':0,vesh:'vesh0',pim:boxOf(K,t,'tools')&&!M.loaded?.tools?TOOLSAY[M.tools]:0,jun:M.held?0:'jun0'}[v.w];if(k)say(K,t,v,k,4.2)}
function junWork(K,t,M,v,dt){const a=v.a,h=v.home;if(hyp(h[0]-a.x,h[1]-a.z)>.7){a.pose=null;a.speed=5;goal(K,t,v,...h,.6);return}a.path=[];a.pose='work';const q=t.at(3.6,-4.6);a.face=Math.atan2(q[0]-a.x,q[1]-a.z);v.work+=dt;if(v.work<N.jun.work)return;
  a.pose=null;M.held=1;v.st='lost';let i=M.i;if(M.ph==='tear'||M.ph==='wind'){i++;say(K,t,v,'jun3')}else say(K,t,v,'jun2');if(!M.order[i])return;
  M.at[i]+=N.jun.hold;for(let j=i+1;j<M.at.length;j++)M.at[j]=Math.max(M.at[j],M.at[j-1]+N.least);t.say('Jun is holding the '+F[M.order[i]].n+' on for '+N.jun.hold+' more seconds',1)}

// nobody waits behind a shut door without a word about it
function shutIn(K,t,M,dt){if(t.clock<5||(M.tick-=dt)>0)return;M.tick=.25;const L=M.folk.filter(f=>!OUT.includes(f.st));if(!L.length)return;const v=L[M.look=((M.look||0)+1)%L.length],s=t.at(0,24),ok=canReach(v.a.x,v.a.z,...s);
  if(ok){v.shut=false;return}const dd=n=>hyp(t.door[n].x-v.a.x,t.door[n].z-v.a.z),n=DOORS.filter(d=>t.door[d].isShut&&!gone(M,doorKey[d])).sort((p,q)=>dd(p)-dd(q))[0];
  if(!v.shut||t.clock-v.shutAt>12&&['lead','lost','ahead','run'].includes(v.st)&&(v.w!=='jun'||v.go)){v.shut=true;v.shutAt=t.clock;t.say(v.name+' is shut in'+(n?' behind the '+n:''),1);say(K,t,v,'shut')}}

// someone lied: once nobody is watching the shuttle, they go for the helm
function liar(K,t,M,dt){const v=M.folk.find(f=>f.w===M.liar);if(!v)return;const a=v.a,home=K.players.some(p=>upright(p)&&aboard(t,p.x,p.z));
  if(v.st==='safe'&&!home&&M.ph!=='over'&&(M.alone=(M.alone||0)+dt)>2.5){v.st='bolt';v.work=0;M.of--;      // a raider was never one of the people to save
    const q=K.near(...t.at(0,27.4));if(q)K.route(a,...q);say(K,t,v,'liar');t.say(v.name+' is a raider and is at your helm! Get back',1);return}
  if(home)M.alone=0;if(v.st!=='bolt')return;
  const p=K.players.find(p=>upright(p)&&hyp(p.x-a.x,p.z-a.z)<1.5);if(p){v.st='got';a.path=[];a.pose='surrender';t.pay(N.liar.bounty);t.say('Got them. The bounty is '+N.liar.bounty+' salvage',1);return}
  if(!a.path.length)a.pose='work';v.work+=dt;if(v.work>=N.liar.time){v.st='pod';M.podN=(M.podN||0)+1;M.pods=[...M.pods.slice(-3),[M.podN,a.x,a.z,5]];K.gone(a);const n=Math.min(N.liar.steal,t.hold?.salvage||0);t.pay(-n);t.say(v.name+' took '+n+' salvage and an escape pod',1)}}

// the big button: ask Jun to hold a piece, or shut a door before it goes
function can(K,t,p){const M=t.M;if(!M||!upright(p)||M.ph==='over')return null;const quiet=M.ph==='calm'||M.ph==='warn',f=next(M);
  const J=M.folk.find(f=>f.w==='jun');if(J&&!M.held&&(J.st==='wait'||J.st==='lost'||J.st==='lead')&&J.a&&room(J.a.x,J.a.z)==='Control'&&hyp(J.a.x-p.x,J.a.z-p.z)<2.4&&quiet)return{id:'jun',text:'Hold '+f.n,icon:'M12 3a9 9 0 1 0 9 9M12 7v5l3.500 2M17 3v5M21 3v5'};
  const D=M.folk.find(f=>f.w==='doc');if(D?.st==='pinned'&&D.a&&hyp(D.a.x-p.x,D.a.z-p.z)<2&&M.ph!=='tear')return{id:'free',text:'Free Doc',icon:'M4 20h16M7 16h10l-1.500-5h-7zM12 11V3M8.500 6.500 12 3l3.500 3.500'};
  for(const n of DOORS){const k=doorKey[n],e=F[k],d=t.door[n];if(gone(M,k)||hyp(d.x-p.x,d.z-p.z)>2.1)continue;
    if(d.isShut)return{id:'open:'+n,text:M.jam.includes(n)?'Force door':'Open door',icon:'M5 21V3h9v18M14 6h5v15M3 21h18M11 12h.1'};
    if(e===f&&n===e.door&&quiet&&k!=='ring'&&(M.ph==='warn'||empty(M,t,e)))return{id:'shut:'+n,text:'Shut door',icon:'M6 21V3h12v18M3 21h18M15 12h.1'}}
  return null}
const empty=(M,t,e)=>!M.folk.some(f=>!OUT.includes(f.st)&&f.a&&e.rooms.includes(room(f.a.x,f.a.z)));
function act(K,t,p,id){const M=t.M,[w,k]=id.split(':'),work=(seconds,verb,ok,done)=>{M.job={h:K.fix(p,{seconds,verb,done(){M.job=null;done()}}),ok}};
  if(w==='jun'){const J=M.folk.find(f=>f.w==='jun');J.st='busy';J.lead=null;J.work=0;J.re=0;J.a.path=[];say(K,t,J,'jun1');return}
  if(w==='free'){const D=M.folk.find(f=>f.w==='doc');work(N.doc.free,'Lifting',()=>D.st==='pinned',()=>{D.st='wait';K.hurtPerson(D.a);say(K,t,D,'doc3')});return}
  const d=t.door[k],e=doorKey[k];work(w==='shut'?N.shut:M.jam.includes(k)?N.force:N.open,'Door',()=>!gone(M,e)&&(M.ph==='calm'||M.ph==='warn'||next(M)!==F[e]),()=>{d.set(w==='shut');M.jam=M.jam.filter(n=>n!==k)})}
// a crate reached the hold. The seed case and the toolbox are finds, not stores
function loaded(K,t,b){const M=t.M,kind=b.kind;if(!M)return;(M.loaded??={})[kind]=1;if(kind==='seeds'){M.kept='seedcase';t.say('Orla\u2019s seed case is aboard')}if(kind==='tools'){if(M.kept!=='seedcase')M.kept='trimwheel';t.say('Pim\u2019s toolbox is aboard')}}

// ---------- what a guest needs to draw the same thing
const net=(K,t)=>{const M=t.M;if(!M)return 0;return[M.i,M.down,PH.indexOf(M.ph),M.order.map(k=>KEYS.indexOf(k)).join(''),M.at.map(v=>Math.round(v*10)/10),M.held,M.folk.map(f=>[OUT.includes(f.st)&&f.st==='pod'?0:f.a.id,f.w,f.st,f.lead?.id||0,f.shut?1:0,Math.round((f.st==='busy'?f.work:f.w==='vesh'&&f.st==='wait'?f.touch:0)*2)/2]),M.talk,M.pods,M.of,M.tools,M.sealed?1:0,DOORS.reduce((n,d,i)=>n|(M.jam.includes(d)?1<<i:0),0)]};
function apply(K,t,s){if(!Array.isArray(s))return;K0=K;const late=!t.M,M=t.M??=fresh();
  const[i,down,ph,order,at,held,folk,talk,pods,of,tools,sealed,jam]=s;if(late){M.talkN=talk.at(-1)?.[0]||0;M.podN=pods.at(-1)?.[0]||0}
  if(PH[ph]!==M.ph||late){M.ph=PH[ph];M.phT=0}Object.assign(M,{i,down,at,held,of,tools,pods,sealed:!!sealed,order:[...order].map(i=>KEYS[i]),jam:DOORS.filter((d,i)=>jam>>i&1)});
  M.folk=folk.map(o=>({w:o[1],name:WHO.find(w=>w.id===o[1])?.name||'',st:o[2],id:o[0],leadId:o[3],shut:!!o[4],work:o[5],touch:o[5]}));
  for(const[n,id,k]of talk)if(n>M.talkN){M.talkN=n;speak(t,{id},SAY[KEYSAY[k]]||'')}}

// ---------- the picture: lamps over the door that go out one by one, a floor that glows, signs over heads, pods
function view(K,t,dt){const M=t.M;if(!M||!M.order.length){t.timer(null);return}K0=K;const V=t.V2??=look(K,t),T=K.T;if(K.guest){M.phT+=dt;for(const v of M.folk){v.a=K.people.find(a=>a.id===v.id)||null;if(v.a)v.a.lead=K.players.find(p=>p.id===v.leadId)||null}}
  const clock=K.clock,over=M.ph==='over',f=next(M),L=left(t,M),hot=M.ph!=='calm'&&!over,inIt=!over&&M.ph!=='wind'&&inRooms(t,f,K.me.x,K.me.z)&&upright(K.me),blink=K.calm||clock%.8<.45;
  // the line at the top: what goes next, and when
  t.timer(over?null:M.ph==='wind'?{text:M.sealed?'Door held':'Hold on!',left:Math.max(0,N.wind-M.phT),of:N.wind,hot:true}:{text:f.n,left:L,of:M.ph==='calm'?Math.max(40,(M.at[M.i]-(M.at[M.i-1]||0))):N.warn,hot});
  if(inIt&&hot&&(V.shakeT=(V.shakeT||0)-dt)<=0){V.shakeT=M.ph==='tear'?.12:1.5+Math.random();K.shake(M.ph==='tear'?.35:.1+.14*(1-L/N.warn))}
  for(const k of KEYS){const v=V.p[k],idx=M.order.indexOf(k),lost=idx<M.down,mine=idx===M.i&&!lost&&!over;
    for(const m of v.floor){m.visible=mine;if(mine){const c=M.ph==='calm'?.1:M.ph==='warn'?(K.calm?.3:.12+.26*(.5+.5*Math.sin(clock*(5+6*(1-L/N.warn))))):.5;m.material.opacity=c;m.material.color.set(hot?'#ff3b2a':'#ffa53d')}}
    // five lamps on the door frame: all lit when it becomes the next to go, one out for every fifth of the time gone
    const of=M.ph==='calm'?Math.max(1,M.at[M.i]-(M.at[M.i-1]||0)-N.warn-(M.i?N.wind+N.tear:0)):N.warn,lit=M.ph==='calm'?Math.ceil(5*Math.min(1,(L-N.warn)/of)):Math.ceil(5*L/N.warn);
    v.lamps.forEach((m,i)=>{m.visible=!lost||idx===M.down-1&&M.ph==='wind';const on=mine&&i%5<lit;m.material=!mine?V.m.off:M.ph==='calm'?(on?V.m.amber:V.m.off):on||M.ph==='tear'?(blink?V.m.red:V.m.dim):V.m.dim});
    if(mine&&hot&&Math.random()<dt*(M.ph==='tear'?40:7)){const D=t.door[F[k].door],d=[D.x,D.z],u=(Math.random()-.5)*3.6,q=v.across;K.bit(d[0]+q[0]*u,2.3,d[1]+q[1]*u,(Math.random()-.5)*2,Math.random(),(Math.random()-.5)*2,.5,Math.random()<.5?'#ffd27a':'#cbb6a6',.6)}}
  if(M.ph==='tear'){const h=t.at(...f.far),c=t.at(...f.c);for(let i=0;i<3;i++){const x=c[0]+(Math.random()-.5)*14,z=c[1]+(Math.random()-.5)*14;if(inRooms(t,f,x,z))K.bit(x,.3+Math.random()*2,z,0,0,0,.9,i?'#fff6ea':'#ddcdba',.3+Math.random()*.4,{x:h[0],y:1.2,z:h[1]})}}
  // signs over heads
  const S=Math.max(1,Math.min(K.cam.top,K.cam.right)/11);let n=0;for(const v of M.folk){const a=v.a;if(!a||['pod','got'].includes(v.st)||v.st==='safe')continue;let m=V.signs[n];if(!m){m=V.signs[n]=new T.Mesh(PLANE,V.icon.wait);m.renderOrder=8;m.userData.keep=true;t.root.add(m)}n++;
    const k=v.shut?'door':v.st==='bolt'?'fear':v.st==='busy'?'p'+Math.min(7,Math.floor((v.work||0)/N.jun.work*8)):v.st==='panic'?'fear':v.w==='vesh'&&v.st==='wait'&&v.touch>.2?'p'+Math.min(7,Math.floor(v.touch/N.vesh.talk*8)):v.st==='pinned'?'hurt':v.st==='lost'?'lost':v.st==='wait'?({doc:'hurt',orla:'case',pim:'tool'}[v.w]||'wait'):v.w==='doc'?'hurt':'walk';
    m.material=V.icon[k];const calm=k==='walk'||k==='hurt'&&v.st==='lead';m.visible=!a.hidden;m.position.set(a.x,(a.down>0?1.15:2.45)+(K.calm?0:Math.sin(clock*2.6+a.id)*.06),a.z);m.quaternion.copy(K.cam.quaternion);m.scale.setScalar(S*(calm?.5:.8)*(calm||K.calm?1:1+.07*Math.sin(clock*5)))}
  // and over a door that is stuck or was shut by hand
  for(const d of DOORS){let m=V.doors[d];const D=t.door[d],on=D.isShut&&!gone(M,doorKey[d]);if(!m){if(!on)continue;m=V.doors[d]=new T.Mesh(PLANE,V.icon.door);m.renderOrder=8;m.userData.keep=true;m.position.set(D.x,3.5,D.z);t.root.add(m)}m.visible=on;if(on){m.quaternion.copy(K.cam.quaternion);m.scale.setScalar(S*.8)}}
  for(let i=n;i<V.signs.length;i++)V.signs[i].visible=false;
  {const D=M.folk.find(f=>f.w==='doc'),on=D?.st==='pinned'&&D.a;V.beam.visible=!!on;if(on){const u=D.a.yaw;V.beam.position.set(D.a.x-Math.sin(u)*.2,0,D.a.z-Math.cos(u)*.2);V.beam.rotation.y=u+.35}}
  // escape pods
  for(const[id,x,z]of M.pods)if(id>(V.podN??(K.guest?M.podN||0:0))){V.podN=id;const g=new T.Mesh(V.pod,K.mat.low),q=t.at(0,0),h=hyp(x-q[0],z-q[1])||1;g.position.set(x,1,z);t.root.add(g);V.flying.push({g,t:0,v:[(x-q[0])/h,(z-q[1])/h]})}
  for(let i=V.flying.length;i--;){const q=V.flying[i],o=q.g.position;q.t+=dt;const s=2+q.t*7;o.x+=q.v[0]*s*dt;o.z+=q.v[1]*s*dt;o.y+=(1.6+q.t*1.2)*dt;q.g.rotation.set(.5,Math.atan2(q.v[0],q.v[1]),q.t*.8);if(Math.random()<dt*30)K.bit(o.x,o.y,o.z,-q.v[0]*2,0,-q.v[1]*2,.5,'#8ff0dd',.8);if(q.t>6){q.g.visible=false;V.flying.splice(i,1)}}
  bubbles(K,t,dt)}
// what they say, in the same bubble a player's chat line gets
function speak(t,a,text,left=3.4){if(text)(t.talk??=[]).push({id:a.id,text,left});if(t.talk?.length>4)t.talk.shift()}
function bubbles(K,t,dt){const box=document.getElementById('bubbles');if(!box)return;const L=t.talk||[],shut=['map','sheet'].some(i=>document.getElementById(i)?.hidden===false),W=innerWidth,H=innerHeight,v=t.V2.v3??=new K.T.Vector3;t.said??=new Map;
  for(let i=L.length;i--;){const q=L[i];q.left-=dt;if(q.left<=0||L.some((o,j)=>j>i&&o.id===q.id))L.splice(i,1)}
  for(const[q,e]of t.said)if(!L.includes(q)){e.remove();t.said.delete(q)}
  let low=1e9;for(const q of L){const a=K.people.find(a=>a.id===q.id);let e=t.said.get(q);if(!a){if(e)e.hidden=true;continue}if(!e){e=document.createElement('div');e.textContent=q.text;box.append(e);t.said.set(q,e)}
    v.set(a.x,a.down>0||a.pose==='lie'?1.7:2.95,a.z).project(K.cam);const w=e.offsetWidth/2+6,x=Math.max(w,Math.min(W-w-(W<600?58:0),(v.x+1)/2*W));let y=(1-v.y)/2*H;if(Math.abs(y-low)<44)y=low-44;low=y;e.hidden=shut||v.x<-1.15||v.x>1.15||y<20||y>H;e.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-100%)`;e.style.opacity=Math.min(1,q.left/.4)}}
function done(K,t){for(const e of t.said?.values()||[])e.remove()}
let PLANE=null,ICON=null;
function look(K,t){const T=K.T,V={p:{},signs:[],doors:{},flying:[]},mb=(c,o={})=>new T.MeshBasicMaterial({color:c,...o});
  V.m={off:mb('#4a3d42'),amber:mb('#ffb13d'),red:mb('#ff3b2a'),dim:mb('#5a1c22')};const ball=new T.BoxGeometry(.34,.2,.34);
  for(const k of KEYS){const f=F[k],v=V.p[k]={floor:[],lamps:[]};
    for(const n of f.rooms){const z=t.room[n];if(!z?.shape)continue;const s=new T.Shape(z.shape.map(p=>new T.Vector2(p[0],-p[1]))),g=new T.ShapeGeometry(s).rotateX(-Math.PI/2),m=new T.Mesh(g,mb('#ff3b2a',{transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));m.position.y=.03;m.renderOrder=1;m.visible=false;t.root.add(m);v.floor.push(m)}
    const a=[t.door[f.door].x,t.door[f.door].z],i=t.at(...f.in),l=hyp(i[0]-a[0],i[1]-a[1])||1,q=v.across=[-(i[1]-a[1])/l,(i[0]-a[0])/l];
    for(const d of[f.door,...f.also||[]]){const c=[t.door[d].x,t.door[d].z],x=d===f.door?q:[0,1];for(let j=0;j<5;j++){const m=new T.Mesh(ball,V.m.off);m.position.set(c[0]+x[0]*(j-2)*.62,2.74,c[1]+x[1]*(j-2)*.62);m.rotation.y=Math.atan2(x[1],x[0]);t.root.add(m);v.lamps.push(m)}}}
  // the signs, drawn like the ones over a failed filterbox
  const sign=(col,draw)=>{const c=document.createElement('canvas');c.width=c.height=96;const x=c.getContext('2d');x.fillStyle='#2a1220';x.beginPath();x.arc(48,48,46,0,7);x.fill();x.fillStyle=col;x.beginPath();x.arc(48,48,40,0,7);x.fill();x.translate(16,16);x.scale(2.667,2.667);x.lineWidth=2.4;x.lineCap=x.lineJoin='round';x.strokeStyle=x.fillStyle='#fff6ea';draw(x);const q=new T.CanvasTexture(c);q.colorSpace=T.SRGBColorSpace;return new T.MeshBasicMaterial({map:q,transparent:true,depthTest:false})},path=d=>x=>x.stroke(new Path2D(d));
  PLANE??=new T.PlaneGeometry(1,1);if(!ICON){ICON={wait:sign('#c9781f',path('M12 4v10M12 19.500h.1')),hurt:sign('#c9781f',path('M12 5v14M5 12h14')),case:sign('#4f8a3c',path('M12 20v-8M12 12c0-4 3-6 7-6 0 4-3 6-7 6zM12 15c0-3-2.500-5-6-5 0 3 2.500 5 6 5z')),tool:sign('#c9781f',path('M4 10h16v9H4zM9 10V6h6v4M4 14h16')),
    walk:sign('#2f8f84',path('M5 12h13M13 7l5 5-5 5')),lost:sign('#b05a1c',path('M8.500 9a3.500 3.500 0 1 1 5 3.200c-1 .6-1.500 1.100-1.500 2.300M12 19h.1')),fear:sign('#d8323c',path('M13 3 6 13h5l-1 8 8-11h-5z')),door:sign('#d8323c',path('M6 20V4h12v16M4 20h16M15 12h.1'))};
  for(let i=0;i<8;i++)ICON['p'+i]=sign('#33253f',x=>{x.strokeStyle='#5b4a69';x.lineWidth=4;x.beginPath();x.arc(12,12,9,0,7);x.stroke();x.strokeStyle='#ffd27a';x.beginPath();x.arc(12,12,9,-1.571,-1.571+6.283*(i+1)/8);x.stroke()})}V.icon=ICON;
  const b=new K.Build;b.geo(new T.CapsuleGeometry(.62,1.1,6,14),'#fff6ea');b.geo(new T.CylinderGeometry(.65,.65,.22,16),'#ff7a5c');b.geo(new T.SphereGeometry(.4,12,8).translate(0,.62,.34),'#4d8f96');{const q=new K.Build;q.geo(new T.BoxGeometry(2,.46,.62).translate(0,.62,0),'#a08d92');for(const x of[-.5,.5]){q.geo(new T.BoxGeometry(.92,.04,.54).translate(x,.86,0),'#e9e4ea');q.geo(new T.BoxGeometry(.2,.03,.06).translate(x,.89,.16),'#3fb3a6')}q.geo(new T.BoxGeometry(.3,.4,.5).translate(1.05,.2,0),'#6d5b6e');V.beam=q.mesh(K.mat.low);V.beam.castShadow=true;V.beam.visible=false;t.root.add(V.beam)}
  V.pod=b.mesh(K.mat.low).geometry;return V}

// the map, big and small: the next piece fills with colour and its time runs down on it
function map(K,t,m){const M=t.M;if(!M||!M.order.length||M.ph==='over')return;const g=m.g,U=m.big?1:.62;
  M.order.forEach((k,i)=>{if(i<M.down)return;const f=F[k],now=i===M.i,hot=now&&M.ph!=='calm';for(const n of f.rooms){const s=t.room[n]?.shape;if(s&&(now||m.big))m.poly(s,now?(hot?(m.blink?'#ff3b2a':'#7a2430'):'#ffa53dcc'):null,now?'#ffe3d2':null,1.5*U)}});
  M.order.forEach((k,i)=>{if(i<M.down)return;const f=F[k],now=i===M.i,T=M.at[i]-t.clock,c=t.at(...f.lab||f.c),u=m.at(...c),hot=now&&M.ph!=='calm';if(T<0)return;
    if(now){const r=(m.big?15:9.5),of=hot?N.warn:Math.max(40,M.at[i]-(M.at[i-1]||0));g.beginPath();g.arc(u[0],u[1],r+1.5,0,7);g.fillStyle='#1d1528';g.fill();g.beginPath();g.moveTo(u[0],u[1]);g.arc(u[0],u[1],r,-1.571,-1.571+6.283*Math.min(1,T/of));g.closePath();g.fillStyle=hot?'#ff5a46':'#ffb13d';g.fill()}
    if(m.big){const s=Math.ceil(T),y=u[1]+(now?31:21);g.font='600 '+(now?17:13)+'px Saira,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=4;g.strokeStyle='#1d1528';const q=mmss(s);g.strokeText(q,u[0],y);g.fillStyle=now?(hot?'#ff9a86':'#ffd27a'):'#c9b8cf';g.fillText(q,u[0],y)}});
  for(const d of DOORS)if(t.door[d].isShut&&!gone(M,doorKey[d])){const u=m.at(t.door[d].x,t.door[d].z),w=(m.big?6:4.5);g.lineCap='round';for(const[c,l]of[['#1d1528',w*.9],['#ff5a46',w*.45]]){g.strokeStyle=c;g.lineWidth=l;g.beginPath();g.moveTo(u[0]-w,u[1]-w);g.lineTo(u[0]+w,u[1]+w);g.moveTo(u[0]+w,u[1]-w);g.lineTo(u[0]-w,u[1]+w);g.stroke()}}
  for(const v of M.folk){const a=v.a;if(!a||OUT.includes(v.st))continue;const bad=v.shut||v.st==='lost'||v.st==='panic';m.dot(a.x,a.z,m.big?6:5,v.st==='lead'||v.st==='ahead'||v.st==='run'?'#5fd0c0':bad&&!m.blink?'#7a4a16':'#ffd27a','#1d1528');
    if(m.big){const u=m.at(a.x,a.z);g.font='600 13px Saira,sans-serif';g.textAlign='center';g.lineWidth=3.5;g.strokeStyle='#1d1528';g.strokeText(v.name,u[0],u[1]-14);g.fillStyle='#fff6ea';g.fillText(v.name,u[0],u[1]-14)}}}

// the list under the big map: what goes when, and who is where
const STATE={doc:{pinned:'pinned under a cabinet',wait:'has to be dragged',lost:'has to be dragged',lead:'being dragged'},orla:{wait:'wants the seed case',ahead:'running ahead'},vesh:{wait:'needs a moment with you',panic:'running back'},pim:{wait:'won\u2019t leave without the toolbox'},jun:{wait:'last to leave',busy:'holding a piece on',lost:'last to leave'}};
function list(K,t){const M=t.M,L=[];if(!M||!M.order.length)return L;
  for(const v of M.folk){const a=v.a;if(!a||OUT.includes(v.st))continue;const r=room(a.x,a.z),w=v.shut?'shut in':STATE[v.w]?.[v.st]||{wait:'waiting',lead:'with you',lost:'waiting for someone',run:'on the way'}[v.st]||'';L.push({s:'Still inside',c:v.shut?'#ff5a46':v.st==='lead'||v.st==='ahead'||v.st==='run'?'#5fd0c0':'#ffd27a',bad:+!!v.shut,t:v.name+', '+r+(w?': '+w:''),x:a.x,z:a.z})}
  if(M.ph!=='over')M.order.forEach((k,i)=>{if(i<M.down)return;const f=F[k],T=Math.max(0,Math.ceil(M.at[i]-t.clock)),q=t.at(...f.c);L.push({s:'What goes next',c:i===M.i?(M.ph==='calm'?'#ffb13d':'#ff5a46'):'#a3897f',bad:+(i===M.i&&M.ph!=='calm'),t:f.n+' in '+mmss(T),x:q[0],z:q[1]})});
  for(const d of DOORS)if(M.jam.includes(d)&&t.door[d].isShut&&!gone(M,doorKey[d]))L.push({s:'Doors',c:'#ff5a46',t:'The '+d+' is jammed. Force it, or go round',x:t.door[d].x,z:t.door[d].z});
  L.push({s:'So far',c:'#5fd0c0',t:M.folk.filter(v=>v.st==='safe').length+' of '+M.of+' aboard'});return L}

(window.FV_SITES??={}).lastcall={id:'lastcall',title:'Last Call',line:'A station is coming apart. Five people are still inside.',pal:'warm',col:'teal',air:false,tank:300,start:[0,27],N,
 twists:[{id:'stow',name:'Stowaway',line:'Something is loose in the west ring.'},{id:'liar',name:'Someone lied',line:'One of the five is not who they say.'},{id:'dark',name:'Lights out',line:'The power went first.'},{id:'full',name:'Full house',line:'Seven people, not five.'}],
 finds:[{id:'seedcase',name:'Seed case',line:'The garden feeds more air.'},{id:'clinickit',name:'Clinic kit',line:'The crew get back up faster.'},{id:'trimwheel',name:'Trim wheel',line:'Breach doors shut in half the time.'}],
 things:GOODS,
 lit:true,
 dark:[[-34,34,-34,-6],[-34,-6,-6,21.4],[-6,6,-6,21.4],[6,34,-6,21.4]],
 rooms:[{n:'Control',k:'disc',x:0,z:0,r:7,c:'rose'},{n:'Ring east',k:'arc',r0:16,r1:21,a0:-12,a1:62,c:'must'},{n:'Ring dock',k:'arc',r0:16,r1:21,a0:62,a1:118,c:'coral'},{n:'Ring west',k:'arc',r0:16,r1:21,a0:118,a1:192,c:'teal'},{n:'Ring north-west',k:'arc',r0:16,r1:21,a0:192,a1:245,c:'rose',end1:1},{n:'Ring north-east',k:'arc',r0:16,r1:21,a0:296,a1:348,c:'coral',end0:1},
  {n:'South spoke',b:[-2,2,6.4,16.6],c:'coral'},{n:'West spoke',b:[-16.6,-6.4,-2,2],c:'teal'},{n:'East spoke',b:[6.4,16.6,-2,2],c:'must'},
  {n:'Bunks',b:[-30,-21.6,-4.4,4.4],c:'rose'},{n:'Workshop',b:[21.6,30,-4.4,4.4],c:'must'},{n:'Clinic',k:'disc',x:-17.55,z:-22.46,r:5.2,c:'teal'},{n:'Seed store',k:'disc',x:17.55,z:-22.46,r:5.2,c:'teal'},{n:'Clinic hall',k:'tun',p:[-11.39,-14.58,-17.55,-22.46],w:3.4},{n:'Store hall',k:'tun',p:[11.39,-14.58,17.55,-22.46],w:3.4},{n:'Shuttle',b:[-2.2,2.2,21.6,30],hold:1,air:1,noroof:1,c:'bone',floor:['#d8cbb9','#e2d6c5','#cfc2b0']}],
 doors:[[0,21.3,'z',3,2.6,{n:'Dock door',of:'-'}],[-21.3,0,'x',3.2,2.6,{n:'Bunks door',of:'-'}],[21.3,0,'x',3.2,2.6,{n:'Workshop door',of:'-'}],[0,6.7,'z',4,2.4],[0,16.3,'z',4,2.4,{n:'South door',of:'-'}],[-6.7,0,'x',4,2.4],[-16.3,0,'x',4,2.4,{n:'West door',of:'-'}],[6.7,0,'x',4,2.4],[16.3,0,'x',4,2.4,{n:'East door',of:'-'}],[-18.1,-3.85,282,5,2.4,{n:'Clinic door',of:'-'}],[18.1,-3.85,78,5,2.4,{n:'Store door',of:'-'}],[-8.69,16.34,208,5,2.4,{n:'West ring door',of:'Ring dock'}],[8.69,16.34,152,5,2.4,{n:'East ring door',of:'Ring dock'}]],
 props:[['holo',0,0],['desk',-3.6,-4.6,30],['desk',3.6,-4.6,-30],['sofa',4.8,3.6,-125,{c:'#3fb3a6'}],['bed',-28.8,-2.6,0,{c:'#a8506a'}],['bed',-26,-2.6,0,{c:'#f0b84a'}],['bed',-28.8,3,180,{c:'#5f7f94'}],['workbench',26,-3.7,0],['engine',27.5,1.6,-90],['medbed',-19.2,-25.1,0],['medbed',-16.0,-25.1,0,{scan:1}],['planter',15.6,-24.1,0],['planter',19.6,-24.1,0,{k:2}],['crates',-15.6,12.4,40,{k:2}],['bench',15.4,9.2,-120],['plant',-19.4,6],['helm',0,28.6,180],['seat',-1.4,26.6,180],['seat',1.4,26.6,180]],
 falls:KEYS.flatMap(k=>F[k].rooms),quietMap:['Control','Ring east','Ring dock','Ring west','Ring north-west','Ring north-east','South spoke','West spoke','East spoke','Bunks','Workshop','Clinic','Seed store','Clinic hall','Store hall'],
 begin,step,can,act,loaded,net,apply,view,map,list,done,F,WHO,DOORS,doorKey}}
