/* FARVOID VII, shuttle sortie: TWO CORES
   Four dark wings and two power cores. A core in a wing's socket gives that wing light, air and working doors. Take it out and the wing goes
   dark again, and what lives here only moves in the dark. In your hands a core is a lamp that slowly fades.
   In order: run the Air works, open the Vault (a third core is inside), then light the Array and the Air works together and aim the dish.
   The dish drinks every socket dry, so the walk home is by lamp.
   One file, one place. It talks to the game only through the kit (K, t). x and z are metres in the plan below, t.at() turns them into the world.
   The rules (begin, step, can, act) run on the host. view, map and list run on every screen, from what net() sends. */
{const T=window.THREE;
/* ---------- ALL THE NUMBERS. Arrays of three are for danger 1, 2 and 3. Seconds and metres ---------- */
const N={
  lamp:[4.6,1.7],fade:[22,19,16],rest:12,dare:.14,  // how far a full core lights the floor, and a spent one, how long out of a socket it takes to get there, and how long on the floor to get it back, and the charge below which they stop caring
  power:.9,                        // a core in your hands opens a dead door after this long next to it
  crank:8,                         // to open one without. A welder halves it
  pump:[45,45,50],jams:[14,29],unjam:2.5,      // how long the pumps must run, when they jam, and how long it takes to free one
  dip:{first:7,every:[11,9.5,8],long:[4.2,5,6],warn:1.2},      // the pumps make the lights dip
  aim:10,aimDip:{first:2.6,every:4.5,long:[3.4,4.2,5],warn:.8},   // and so does the dish
  grace:9,                         // from the signal to the blackout
  pool:[8,10,12],breed:[16,12,9],spent:.75,  // how many live here, and how long until a dead one is replaced
  vents:[2.5,5.5],follow:5,        // how long they are inside the walls, and how long one waits in a wing with nobody in it
  see:15,
  surge:{every:40,long:4,warn:1.2},
  pay:{air:20,dish:35,core:8,fare:20},
  vault:[['salvage',22],['fuel',14],['power',14]],loose:[['salvage',10,-9.8,-7.2],['air',10,17,7.6],['fuel',10,6.4,-29]]};
/* ---------- the plan. Wings are numbered like the dark boxes: 0 Array, 1 Vault, 2 Air works, 3 Entry ---------- */
const ARR=0,VLT=1,AIR=2,ENT=3,NAME=['the Array','the Vault','the Air works','the Entry'];
const wingAt=(x,z)=>x<-7.3?1:x>7.3?2:z<-7.3?0:z>7.3&&z<20.4?3:-1;
const SOCK=[[2.02,-13.4,-90],[-13.4,2.02,180],[13.4,-2.02,0],[3.5,13,-90]];
const FRONT=[[1,-13.4],[-13.4,1],[13.4,-1],[2.5,13]];          // where you stand to use each one
const LINES=[['a1','a2'],['v1','vault','relay'],['w1','w2','pump'],['e1']];      // the doors each wing runs
const WINGOF=Object.fromEntries(LINES.flatMap((L,i)=>L.map(d=>[d,i])));
const VENTS=[[[-6.4,-29.4],[6.3,-21.6],[-1.7,-9.8]],[[-26,-7],[-26,7],[-9.8,-1.7]],[[26.4,-7],[21,7],[9.8,1.7]],[[-3.2,9],[-3.2,18.2]]];
const FLOOR=[[[0,-26],[-5,-25],[5,-25],[0,-13]],[[-25,-3],[-25,3],[-22,0],[-13,0]],[[25,-3],[24,3],[22,0],[13,0]],[[0,12],[-2,16],[1.6,17]]];      // where they wander
const PUMPS=[[28.6,-5],[28.6,0],[28.6,5]],DESK=[0,-25.4],DISH=[0,-29],STAND=[-24.6,0],HELM=[0,24.6];
const PILE=[[-28.4,-3.6],[-28.4,3.4],[-24.4,-5.6]],FINDAT=[-28.6,0];
const FINDS=[{id:'arraykey',name:'Array key',line:'You hear about eggstroids three minutes early.'},{id:'sparesocket',name:'Spare socket',line:'Only one filterbox can fail at a time.'},{id:'oldcore',name:'Old core',line:'Power cores on the station wear half as fast.'}];
/* ---------- small helpers ---------- */
const hyp=Math.hypot,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lvl=(L,t)=>Array.isArray(L)?L[clamp(t.danger-1,0,2)]:L,box=(w,h,d)=>new T.BoxGeometry(w,h,d),cyl=(a,b,h,n=14)=>new T.CylinderGeometry(a,b,h,n);
const put=(b,L)=>{for(const[q,c,x=0,y=0,z=0]of L)b.geo(q.translate(x,y,z),c)};
const once=(m,k)=>m.said[k]?false:m.said[k]=1;
const loc=(t,p)=>t.loc(p.x,p.z);
const inShuttle=(t,x,z)=>Math.abs(x)<2.6&&z>20.3;
const upright=p=>!(p.out>0)&&!p.drift;
const lampR=b=>N.lamp[1]+(N.lamp[0]-N.lamp[1])*clamp(b.juice??1,0,1);
const cores=K=>K.boxes.filter(b=>b.kind==='core');
const hands=(K,p)=>K.held(p).length<(p.kit?.back==='arms'?2:1);
const mine=(K,p)=>K.held(p).find(b=>b.kind==='core');
// power = the socket is full. lit = the lights are really on just now
const power=(m,i)=>!!m.sock[i],lit=(m,i)=>i<0||power(m,i)&&!(m.blink>>i&1);
const lamped=(K,x,z,pad=0)=>cores(K).find(b=>(b.juice??1)>N.dare&&hyp((b.by||b).x-x,(b.by||b).z-z)<lampR(b)+pad);
const inLight=(K,t,p,pad)=>{const[x,z]=loc(t,p);return lit(t.data,wingAt(x,z))||!!lamped(K,p.x,p.z,pad)};

/* ---------- what lives here ---------- */
// one of them, new or back again: in the vents for a while, then out of a grate in some dark wing, sooner in one where somebody is
function hide(a,secs){a.hidden=true;a.path=[];a.foe=null;a.aiming=false;a.charge=0;a.lunging=0;a.inn=secs;a.fl=a.shy=a.idle=0}
function born(K,t,role){const[x,z]=t.at(...VENTS[0][0]),a=K.foe(role,x,z,{sense:0,post:false,mind:(a,dt)=>mind(K,t,a,dt)});hide(a,K.rnd(...N.vents));t.data.pack.push(a);return a}
function climbOut(K,t,a){const m=t.data,W=[0,1,2,3].filter(i=>!lit(m,i));if(!W.length)return false;
  const busy=W.filter(i=>m.crew.some(p=>wingAt(...loc(t,p))===i)),w=busy.length&&t.rng()<.8?busy[t.rng()*busy.length|0]:W[t.rng()*W.length|0],L=[];
  for(const v of VENTS[w]){const[x,z]=t.at(...v);if(lamped(K,x,z,1.5)||m.crew.some(p=>hyp(p.x-x,p.z-z)<3.6))continue;L.push([x,z])}
  if(!L.length)return false;const[x,z]=K.near(...L[t.rng()*L.length|0],2)||L[0];
  Object.assign(a,{x,z,hidden:false,emerge:.55,w,face:t.rng()*6,hunt:0,look:0,cd:.5,wait:0});K.sound('skitter_run',x,z,{rate:.7});return true}
// one in a wing with nobody in it is nobody's business: no arrow points at it and no gun picks it
const quiet=(K,t,a,w)=>a.hidden||!K.players.some(p=>upright(p)&&wingAt(...loc(t,p))===w);
function mind(K,t,a,dt){const m=t.data;if(a.dead)return false;a.nap=quiet(K,t,a,a.w);const Z=K.ALIEN[a.role];
  if(a.hidden){a.path=[];a.going=0;if((a.inn-=dt)<=0&&!climbOut(K,t,a))a.inn=.8;return true}
  if(a.emerge>.3)return true;
  // the lights are on: back into the walls, by the nearest grate
  if(lit(m,a.w)){if(!a.fl){a.fl=.001;a.path=[];a.foe=null;a.aiming=false;a.charge=0;a.lunging=0;flinch(K,a);const L=VENTS[a.w].map(v=>t.at(...v)).sort((p,q)=>hyp(p[0]-a.x,p[1]-a.z)-hyp(q[0]-a.x,q[1]-a.z));a.to=L.find(v=>K.route(a,...v))||null}
    a.fl+=dt;a.speed=Math.max(4.6,Z.speed*1.5);if(!a.to||a.fl>2.6||hyp(a.to[0]-a.x,a.to[1]-a.z)<.8||!a.path.length&&a.fl>.4){puff(K,a);hide(a,K.rnd(...N.vents))}return true}
  a.fl=0;
  // a core close by: it backs out of the light, and goes into the wall if there is nowhere to back to
  const c=lamped(K,a.x,a.z,.15);if(c){const q=c.by||c,d=hyp(a.x-q.x,a.z-q.z)||.1,v=Math.max(4.4,Z.speed*1.3)*dt,x=(a.x-q.x)/d,z=(a.z-q.z)/d,was=[a.x,a.z];if(!a.shy)flinch(K,a);a.path=[];a.foe=null;a.aiming=false;a.charge=0;a.lunging=0;a.going=1;
    if(!K.slide(a,x*v,z*v)||hyp(a.x-was[0],a.z-was[1])<v*.4)a.shy=(a.shy||0)+dt*2.5;a.shy=(a.shy||0)+dt;a.face=Math.atan2(-x,-z);if(a.shy>1.8){puff(K,a);hide(a,K.rnd(1.5,3))}return true}
  a.shy=Math.max(0,(a.shy||0)-dt*.5);
  // somebody in this wing: in the dark it hunts them, by the game's own rules. In lamplight it waits just outside
  let f=null,fd=N.see,lf=null,ld=N.see;const them=m.guest?[...m.crew,m.guest]:m.crew;for(const p of them){if(p.down>0||!upright(p))continue;const[x,z]=loc(t,p);if(wingAt(x,z)!==a.w)continue;const d=hyp(p.x-a.x,p.z-a.z);if(lamped(K,p.x,p.z)){if(d<ld){ld=d;lf=p}}else if(d<fd){fd=d;f=p}}
  if(f){a.foe=f;a.look=1;a.idle=0;return false}
  if(lf){a.idle=0;const b=lamped(K,lf.x,lf.z),q=b.by||b,R=lampR(b)+.9,d=hyp(a.x-q.x,a.z-q.z);if(a.role==='grey'&&ld<Z.range*.9&&K.sight(a.x,a.z,lf.x,lf.z)){a.foe=lf;a.look=1;return false}
    a.foe=null;a.aiming=false;a.charge=0;if(d<R+2.6&&K.sight(a.x,a.z,q.x,q.z)){if((a.sideT=(a.sideT||0)-dt)<=0){a.sideT=K.rnd(.7,2.2);a.side=t.rng()<.5?-1:1}
      const u=Math.atan2(a.x-q.x,a.z-q.z)+a.side*.5,s=Z.speed*.62*dt,x=q.x+Math.sin(u)*R-a.x,z=q.z+Math.cos(u)*R-a.z,l=hyp(x,z)||1;a.path=[];if(!K.slide(a,x/l*s,z/l*s))a.side=-a.side;a.going=1;a.face=Math.atan2(q.x-a.x,q.z-a.z)}
    else{a.speed=Z.speed*.9;if(!a.path.length||(a.hunt-=dt)<=0){a.hunt=.6;K.route(a,q.x,q.z)}}return true}
  // nobody: it wanders, and after a while goes to look in the other dark places
  a.foe=null;a.aiming=false;a.speed=Z.speed*.5;a.idle=(a.idle||0)+dt;if(a.idle>N.follow+a.id%4&&m.crew.some(p=>{const w=wingAt(...loc(t,p));return w>=0&&w!==a.w&&!lit(m,w)})){a.w=a.w;puff(K,a);hide(a,K.rnd(1,2.5));return true}
  if(!a.path.length&&(a.wait=(a.wait||0)-dt)<=0){a.wait=K.rnd(1,3.5);const L=FLOOR[a.w],q=L[t.rng()*L.length|0],p=K.near(...t.at(q[0]+t.rng()*2-1,q[1]+t.rng()*2-1),2);if(p)K.route(a,...p)}return true}
const flinch=(K,a)=>{for(let i=0;i<5;i++)K.bit(a.x,.5,a.z,K.rnd(-2,2),K.rnd(1,3),K.rnd(-2,2),.4,'#fff3c4',.6)},puff=(K,a)=>{for(let i=0;i<7;i++)K.bit(a.x+K.rnd(-.3,.3),.2,a.z+K.rnd(-.3,.3),K.rnd(-1,1),K.rnd(.5,2),K.rnd(-1,1),.6,'#8a7f93',.9)};

/* ---------- the rules ---------- */
const THING={core:{name:'Power core',col:'#ffd27a',shape:'core',draw(b){put(b,[[cyl(.24,.28,.1),'#5d6578',0,.05],[cyl(.19,.19,.46),'#ffe7a3',0,.32],[cyl(.26,.24,.1),'#5d6578',0,.58]]);for(let i=0;i<3;i++)put(b,[[box(.05,.5,.05),'#5d6578',Math.cos(i*2.094)*.22,.31,Math.sin(i*2.094)*.22]]);b.geo(new T.TorusGeometry(.11,.028,6,14).translate(0,.68,0),'#ff7a5c')}},
  arraykey:{name:'Array key',col:'#8ff0dd',load:1,draw(b){put(b,[[cyl(.05,.05,.5,8).rotateZ(1.35),'#a7b3c6',.02,.2],[box(.05,.18,.08),'#a7b3c6',.22,.14],[box(.05,.12,.08),'#a7b3c6',.13,.14]]);b.geo(new T.TorusGeometry(.15,.05,8,18).translate(-.34,.26,0),'#8ff0dd')}},
  sparesocket:{name:'Spare socket',col:'#f0b84a',load:1,draw(b){put(b,[[box(.6,.16,.46),'#5c4a5e',0,.08],[cyl(.2,.24,.18,16),'#f0b84a',0,.25],[cyl(.14,.14,.02,14),'#2b2230',0,.35],[box(.1,.08,.02),'#ff7a5c',.2,.1,.235]])}},
  oldcore:{name:'Old core',col:'#b98d6d',load:1,draw(b){put(b,[[cyl(.28,.32,.12),'#6d5b6e',0,.06],[cyl(.22,.22,.5),'#b98d6d',0,.36],[cyl(.3,.26,.12),'#6d5b6e',0,.66],[box(.2,.12,.03),'#fff6ea',0,.38,.22]]);b.geo(new T.TorusGeometry(.12,.03,6,14).translate(0,.76,0),'#8a96ad')}}};
function setSock(K,t,i,v){const m=t.data;m.sock[i]=v;m.fxN=[(m.fxN?.[0]||0)+1,i,v];if(v)for(const d of LINES[i])m.crank[d]=0;lights(K,t)}
const lights=(K,t)=>{const m=t.data;for(let i=0;i<4;i++)t.dark(i,lit(m,i)?0:1)};
function fresh(b,x,z,juice){b.juice=juice;return b}
// somebody went down: they lose interest for a while, so the walk back in is not into the same crowd
const fell=(K,t,p)=>{for(const a of t.data.pack||[])if(!a.dead&&!a.hidden){puff(K,a);hide(a,K.rnd(12,19))}for(const b of cores(K))b.juice=Math.max(b.juice??1,.8)};
function begin(K,t){const m=t.data={host:1,sock:[0,1,0,1],blink:0,warn:0,air:0,airOn:0,jam:-1,jams:0,vault:0,seen:0,aim:0,dish:0,dishAt:0,black:0,pack:[],crew:[],said:{},crank:{},near:{},dips:{},surge:N.surge.every,breed:0,sold:0,code:0,guest:null};
  if(t.twist==='onecore')m.sock=[0,0,0,1];
  t.door.vault.lock();for(const n in WINGOF)if(!power(m,WINGOF[n]))t.door[n].shut();lights(K,t);
  const drop=(k,n,x,z)=>K.crate(k,n,...(K.near(...t.at(x,z),2)||t.at(x,z)));N.vault.forEach(([k,n],i)=>drop(k,n,...PILE[i]));for(const q of N.loose)drop(...q);if(t.crates>1.2)drop('salvage',14,-22,5.6);if(t.crates>1.7)drop('air',14,-22,-5.6);
  const c=K.special('core',...t.at(...STAND),THING.core);fresh(c,0,0,1);m.third=c;
  const F=FINDS.filter(f=>!t.owned(f.id));if(F.length){const f=F[t.rng()*F.length|0];m.find=f.id;K.special(f.id,...t.at(...FINDAT),THING[f.id])}
  const n=Math.round(lvl(N.pool,t)*(1+(t.foes-1)*.8));m.pool=n;for(let i=0;i<n;i++)born(K,t,roleOf(t,i));
  // work: each dead door can be cranked from either side, a jammed pump freed, the dish aimed
  for(const d in WINGOF){const D=t.door[d];K.fix({x:D.x,z:D.z,r:2,secs:N.crank,verb:'Crank door',icon:'M12 3a9 9 0 1 0 9 9M12 7v5l4 2M20 4v5h-5',again:true,can:p=>D.isShut&&!D.locked&&!mine(K,p),done(){m.crank[d]=1;D.open()}})}
  PUMPS.forEach((q,i)=>K.fix({x:t.at(...q)[0],z:q[1],r:2.4,secs:N.unjam,verb:'Free the pump',again:true,can:()=>m.jam===i,done(){m.jam=-1;t.say(['One kick, technically maintenance','It pumps. It complains, but it pumps'][m.jams%2])}}));
  m.aimF=K.fix({x:t.at(...DESK)[0],z:DESK[1]+1.1,r:1.9,secs:N.aim,verb:'Aim the dish',icon:'M4 5c0 8 6 14 14 14M4 5l14 14M11 12l6-6M17 3.500a4 4 0 0 1 4 4',can:()=>!m.dish&&power(m,ARR)&&power(m,AIR),done:()=>signal(K,t)});
  if(t.twist==='someone'){const side=t.rng()<.5?-1:1,at=side<0?[-16.4,-7.4]:[10.6,7.4],a=K.person({suit:'#443650',trim:'#e2483d',visor:'#ff5a46',raider:true},...(K.near(...t.at(...at),2)||t.at(...at)),{name:'Dregs',speed:4.3,face:0});a.pose='sit';m.guest=a;m.deal=0}
  t.say(t.twist==='onecore'?'Four wings and one power core':'Four wings and two power cores. Somebody planned this badly')}
const roleOf=(t,i)=>t.danger>1&&i%8===5||t.danger>2&&i%8===7?'grey':i%3===2?'lurcher':'skitter';
function signal(K,t){const m=t.data;m.dish=1;m.dishAt=t.clock;t.pay(N.pay.dish);t.red(true);t.say('Signal sent, and somebody paid for it: '+N.pay.dish+' salvage. The sockets are burning out!',1);goals(t)}
const goals=t=>{const m=t.data,n=m.airOn+m.seen+m.dish;t.count('goals',n,'Air, vault and dish: '+n+' of 3')};
function blackout(K,t){const m=t.data;m.black=1;t.red(false);for(const n in WINGOF)if(!t.door[n].isShut)m.crank[n]=1;      // whatever stands open stays open
  for(let i=0;i<4;i++)if(m.sock[i]){setSock(K,t,i,0);fresh(K.special('core',...t.at(...FRONT[i]),THING.core),0,0,N.spent)}
  for(const a of m.pack)if(a.hidden)a.inn=Math.min(a.inn,K.rnd(1.5,4));t.say('Blackout. Carry a core home, and don\u2019t dawdle',1)}
// the lights dip while something big is running: a flicker first, then dark for a moment
function dips(m,k,D,on,mask,dt,t){const q=m.dips[k]||={t:D.first,on:0};if(!on){q.t=Math.max(q.t,D.first*.6);q.on=0;return 0}
  if(q.on>0){q.on-=dt;if(q.on<=0)q.t=lvl(D.every,t);return q.on>0?mask:0}q.t-=dt;if(q.t<=0){q.on=lvl(D.long,t);return mask}if(q.t<D.warn)m.warn|=mask;return 0}
function step(K,t,dt){const m=t.data;if(!m.host)return;m.crew=K.players.filter(p=>upright(p)&&!p.fly&&Math.abs(loc(t,p)[0])<60);
  const C=cores(K);for(const b of C){b.juice=clamp((b.juice??1)+(b.by?-dt/lvl(N.fade,t):dt/N.rest),0,1)}
  // the lights: dips while the pumps or the dish run, surges in one twist
  const was=m.blink;m.warn=0;m.blink=0;const run=power(m,AIR)&&!m.airOn&&m.jam<0,aiming=!m.dish&&m.crew.some(p=>p.fixing&&p.fixing===m.aimF?.f);
  m.blink|=dips(m,'pump',N.dip,run,1<<AIR,dt,t);m.blink|=dips(m,'aim',N.aimDip,aiming,1<<ARR|1<<AIR,dt,t);
  if(t.twist==='surges'&&!m.black){const S=N.surge;m.surge-=dt;if(m.surge<=S.warn&&m.sw===undefined){const L=[0,1,2,3].filter(i=>power(m,i));m.sw=L.length?L[t.rng()*L.length|0]:0}if(m.surge<=S.warn&&m.surge>0)m.warn|=1<<m.sw;if(m.surge<=0)m.blink|=1<<m.sw;if(m.surge<=-S.long){m.surge=S.every;m.sw=undefined}}
  if(m.dish&&!m.black){m.warn|=15;if(t.clock-m.dishAt>N.grace)blackout(K,t)}
  if(m.blink&~was)for(const a of m.pack)if(a.hidden)a.inn=Math.min(a.inn,K.rnd(.05,1.4));      // they were waiting for that
  if(m.blink!==was)lights(K,t);
  // air: a lit wing has it, and the switch room
  for(const n in ROOMW)if(t.room[n])t.room[n].air=!!m.airOn&&!m.black||ROOMW[n]<0||power(m,ROOMW[n]);
  doors(K,t,dt,C);
  if(run){m.air+=dt;if(m.jams<N.jams.length&&m.air>N.jams[m.jams]){m.jam=(m.jams*2+(t.seed%3))%3;m.jams++;t.say('A pump has jammed. Go and kick it',1)}
    if(m.air>=lvl(N.pump,t)){m.airOn=1;K.sound('repair_done',...t.at(...PUMPS[1]));m.blink=0;lights(K,t);t.pay(N.pay.air);goals(t);t.say('Air in every wing. The Vault door will open now, if it has power',1)}}
  if(!m.seen&&!t.door.vault.isShut&&m.crew.some(p=>loc(t,p)[0]<-20.4)){m.seen=1;goals(t);t.say(m.sock[VLT]||m.code?'The Vault. A third core, and everything they hid from the taxman':'The Vault',1)}
  // cores carried home are sold, once the dish is done. Before that you will want the light
  for(const p of m.crew){const[x,z]=loc(t,p),b=mine(K,p);if(b&&inShuttle(t,x,z)){if(m.dish){K.take(b);K.sound('salvage',p.x,p.z);m.sold++;t.pay(N.pay.core);if(!cores(K).length&&!m.sock.some(Boolean))m.deed='cores';t.say('Core stowed: '+N.pay.core+' salvage')}else if(once(m,'keep'))K.tell(p,'Keep that core. The dark out there is occupied')}
    const w=wingAt(x,z);if(w>=0&&!lit(m,w)&&!inLight(K,t,p)&&once(m,'dark'))K.tell(p,'They hate light. A core in your hands keeps them off',1);
    if(!m.airOn&&!m.code&&hyp(x+18,z)<2.6&&once(m,'vault'))K.tell(p,'The Vault won\u2019t open without air. Run the Air works first')}
  if(m.dish&&m.black&&!t.done)t.over('The dish is done. Take what you can carry');
  // the dead are replaced, slowly
  for(let i=m.pack.length;i--;)if(m.pack[i].dead||!K.people.includes(m.pack[i]))m.pack.splice(i,1);if(m.pack.length<m.pool){if((m.breed+=dt)>lvl(N.breed,t)){m.breed=0;born(K,t,roleOf(t,t.rng()*8|0))}}else m.breed=0;
  if(m.guest)dregs(K,t,dt);
  if(t.twist&&t.clock>6&&once(m,'twist'))t.say(DEF.twists[t.twist].line)}
const ROOMW={'Switch room':-1,'Array hall':0,'Array control':0,'Vault hall':1,Vault:1,'Relay closet':1,'Air hall':2,'Air works':2,'Pump closet':2,Entry:3};
function doors(K,t,dt,C){const m=t.data;for(const n in WINGOF){const D=t.door[n],w=WINGOF[n],near=C.some(b=>{const q=b.by||b;return hyp(q.x-D.x,q.z-D.z)<2.7})||m.guest&&n==='vault'&&m.code;
    m.near[n]=clamp((m.near[n]||0)+(near?dt/N.power:-dt/1.5),0,1);let open=power(m,w)||m.crank[n]||(D.isShut?m.near[n]>=1:m.near[n]>0);
    if(n==='vault'){const ok=m.airOn||m.code;if(!ok){D.lock();continue}if(D.locked)D.shut();if(m.code)open=true}
    if(open)D.open();else if(!D.isShut&&!K.players.some(p=>upright(p)&&hyp(p.x-D.x,p.z-D.z)<1.6))D.shut()}}      // never on somebody in the doorway
/* ---------- Someone is in here: a raider who wants a lift ---------- */
function dregs(K,t,dt){const m=t.data,a=m.guest,p=m.crew.find(p=>hyp(p.x-a.x,p.z-a.z)<4.5&&K.sight(p.x,p.z,a.x,a.z));if(m.deal===3)return;
  if(p&&m.deal===0&&once(m,'dregs')){line(K,t,0)}
  if(m.deal===1){if(!m.code&&hyp(t.door.vault.x-a.x,t.door.vault.z-a.z)<4.2){m.code=1;line(K,t,2);t.say('Dregs typed the code. The Vault is open',1)}
    if(t.aboard(a)){m.deal=3;t.save(a);t.pay(N.pay.fare);line(K,t,3);t.say('Dregs paid the fare: '+N.pay.fare+' salvage. Don\u2019t ask where it came from')}}}
const SAY=['Don\u2019t shoot. I know the Vault code. I want a lift.','Deal. You go first. In front. Where they are.','One, two, three, four. We changed it from one, two, three.','Nice ship. I\u2019ll touch nothing.'];
const line=(K,t,i)=>{const m=t.data;m.talk=[(m.talk?.[0]||0)+1,i];K.speak(m.guest,SAY[i],4)};
/* ---------- the big button ---------- */
const ICON={take:'M12 15V3M7 8l5-5 5 5M5 14v6h14v-6',fit:'M12 3v11M7 9.500l5 5 5-5M5 15v5h14v-5',talk:'M4 5h16v11H10l-5 4v-4H4z'};
function sockBy(t,p){const[x,z]=loc(t,p);for(let i=0;i<4;i++)if(hyp(x-FRONT[i][0],z-FRONT[i][1])<1.6)return i;return -1}
function can(K,t,p){const m=t.data,i=sockBy(t,p);if(i>=0&&!m.black){if(m.sock[i]&&hands(K,p)&&!p.drag)return{id:'take:'+i,text:'Take core',icon:ICON.take};if(!m.sock[i]&&mine(K,p))return{id:'fit:'+i,text:'Fit core',icon:ICON.fit}}
  const a=m.guest;if(a&&m.deal===0&&hyp(a.x-p.x,a.z-p.z)<2)return{id:'deal',text:'Take Dregs',icon:ICON.talk};return null}
function act(K,t,p,id){const m=t.data,[w,i]=id.split(':');
  if(w==='deal'){m.deal=1;m.guest.pose=null;K.follow(m.guest,p);line(K,t,1);return}
  if(w==='take'&&m.sock[i]&&!m.black){setSock(K,t,+i,0);const b=fresh(K.special('core',p.x,p.z,THING.core),0,0,1);if(K.give)K.give(b,p);else if(!p.armed){b.by=p;p.carry=true}if(once(m,'took'))t.say('Dark again in '+NAME[i]+'. The core lights your way, for a while')}
  if(w==='fit'&&!m.sock[i]&&!m.black){const b=mine(K,p);if(!b)return;K.take(b);setSock(K,t,+i,1);K.shake(.18);if(+i===AIR&&!m.airOn&&once(m,'pump'))t.say('The pumps are running. Keep them running',1)}}
const loaded=(K,t,b)=>{const m=t.data;if(b.kind===m.find){const f=FINDS.find(f=>f.id===b.kind);if(t.find(b.kind))t.say(f.name+' is safe aboard. '+f.line,1)}else t.count('crates',m.loaded=(m.loaded||0)+1,'Crates')};

/* ---------- the next step, worked out on each screen for the player holding it ---------- */
function goal(K,t){const m=t.data,me=K.me,[x,z]=loc(t,me),b=mine(K,me),W=i=>({at:FRONT[i],sign:'Fit the core'});if(!m.sock)return null;
  const other=K.players.some(p=>p!==me&&mine(K,p));
  // the nearest core that can be spared, never one from a wing that is needed now
  const fetch=(need,text)=>{let r=null,rd=1e9;for(const c of cores(K)){if(c.by)continue;const q=t.loc(c.x,c.z);if(q[0]<-19.6&&t.door.vault.isShut)continue;const d=hyp(q[0]-x,q[1]-z)-6;if(d<rd){rd=d;r=q}}
    for(const i of[VLT,ENT,AIR,ARR])if(m.sock[i]&&!need.includes(i)){const d=hyp(FRONT[i][0]-x,FRONT[i][1]-z)+(i===ENT?30:0);if(d<rd){rd=d;r=FRONT[i]}}
    return r?{text,at:r,sign:'Take a core'}:{text,at:null}};
  const light=(need,text)=>{const L=need.filter(i=>!m.sock[i]);if(!L.length)return null;L.sort((p,q)=>hyp(FRONT[p][0]-x,FRONT[p][1]-z)-hyp(FRONT[q][0]-x,FRONT[q][1]-z));return b?{text,...W(L[0])}:other&&L.length<2?{text,at:FRONT[L[0]],sign:'Core goes here'}:fetch(need,text)};
  if(m.black)return inShuttle(t,x,z)?{text:'Fly home from the helm'}:b||!cores(K).some(c=>!c.by)?{text:b?'Carry it home':'Back to the shuttle',at:HELM,sign:'Home'}:fetch([],'Take a core and walk home');
  if(m.dish)return{text:'Blackout in',left:Math.max(0,N.grace-(t.clock-m.dishAt)),of:N.grace,hot:1,at:b?HELM:fetch([]).at,sign:b?'Home':'Take a core'};
  if(!m.airOn&&!m.code){const q=light([AIR],'Power the Air works');if(q)return q;const P=lvl(N.pump,t);return m.jam>=0?{text:'Free the jammed pump',hot:1,at:PUMPS[m.jam],sign:'Kick it',reach:2}:{text:'Air: keep the pumps safe',left:Math.max(0,P-m.air),of:P,at:x>19?null:[25,0],sign:'Guard the pumps'}}
  if(!m.seen){if(m.code)return{text:'The Vault is open',at:STAND,sign:'Vault'};const q=light([VLT],'Power the Vault');return q||{text:'The Vault is open',at:STAND,sign:'Vault'}}
  if(!m.airOn){const q=light([AIR],'Power the Air works');if(q)return q;const P=lvl(N.pump,t);return m.jam>=0?{text:'Free the jammed pump',hot:1,at:PUMPS[m.jam],sign:'Kick it',reach:2}:{text:'Air: keep the pumps safe',left:Math.max(0,P-m.air),of:P,at:x>19?null:[25,0],sign:'Guard the pumps'}}
  return light([ARR,AIR],'Light the Array and the Air works')||{text:'Aim the dish',at:[DESK[0],DESK[1]+1.1],sign:'Aim the dish'}}

/* ---------- for friends' screens ---------- */
const net=(K,t)=>{const m=t.data;return[m.sock.join(''),m.blink|m.warn<<4,Math.round(m.air),m.airOn|m.seen<<1|m.dish<<2|m.black<<3|m.code<<4,m.jam,Math.round(m.dishAt*10)/10,cores(K).map(b=>[b.id,Math.round((b.juice??1)*10)/10]),m.fxN||0,m.guest?m.guest.id:0,m.deal|0,m.talk||0,Math.round((m.aimF?.part||0)*20)/20]};
function apply(K,t,s){if(!Array.isArray(s))return;const m=t.data,F=s[3]|0,first=!m.sock;Object.assign(m,{sock:[...s[0]].map(Number),blink:s[1]&15,warn:s[1]>>4,airOn:F&1,seen:F>>1&1,dish:F>>2&1,black:F>>3&1,code:F>>4&1,jam:s[4],dishAt:s[5],juice:new Map(s[6]),deal:s[9],aimP:s[11]||0});
  if(first||Math.abs((m.air||0)-s[2])>1.5)m.air=s[2];if(first)m.fxSeen=s[7]?.[0]||0;m.fxN=s[7]||null;
  const talk=s[10];if(talk&&talk[0]!==m.talkSeen){if(!first){const a=K.people.find(a=>a.id===s[8]);if(a)K.speak(a,SAY[talk[1]],4)}m.talkSeen=talk[0]}}

/* ---------- drawing ---------- */
const flat=(c,o=.9,add)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false,...(add?{blending:T.AdditiveBlending}:{})});
let GLOW=null;const glowTex=()=>GLOW||=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.55,'rgba(255,255,255,.62)');g.addColorStop(.92,'rgba(255,255,255,.3)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);const q=new T.CanvasTexture(c);q.colorSpace=T.SRGBColorSpace;return q})();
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
function look(K,t){const add=m=>{t.root.add(m);return m},V={t:0,G:guideKit(K,t),lamps:[],sock:[],tags:[],fxSeen:t.data.fxSeen??(t.data.fxN?.[0]||0)};
  V.lamp=i=>V.lamps[i]||=(()=>{const g=add(new T.Mesh(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:glowTex(),color:'#ffcf86',transparent:true,opacity:.5,depthWrite:false,blending:T.AdditiveBlending}))),r=add(new T.Mesh(new T.RingGeometry(.975,1,64).rotateX(-Math.PI/2),flat('#ffe7a3',.55)));g.renderOrder=2;r.renderOrder=3;const c=add(new T.Mesh(cyl(.2,.2,.47),new T.MeshBasicMaterial({color:'#fff3c4'})));return{g,r,c}})();
  for(let i=0;i<4;i++){const[x,z]=t.at(SOCK[i][0],SOCK[i][1]),c=add(new T.Mesh(cyl(.2,.2,.62),new T.MeshBasicMaterial({color:'#fff3c4'})));c.position.set(x,1.02,z);const b=add(new T.Mesh(box(.5,.09,.5),new T.MeshBasicMaterial({color:'#5fd0c0'})));b.position.set(x,1.62,z);V.sock.push({c,b})}
  // over the switch room's doors: which wing is which, and a lamp that says whether it has power
  [[0,-7.3,'Array'],[-7.3,0,'Vault'],[7.3,0,'Air works'],[0,7.3,'Shuttle']].forEach(([x,z,n],i)=>{const on=pin(n,'#5fd0c0','#12302f'),off=pin(n,'#4a3d58','#d9cbe6'),m=add(new T.Mesh(new T.PlaneGeometry(1,1),off.m));m.userData.keep=true;m.renderOrder=7;const w=t.at(x,z);m.position.set(w[0],3.35,w[1]);V.tags.push({m,on,off})});
  const fan=new K.Build;for(let i=0;i<5;i++)fan.geo(box(.2,.05,.7).translate(0,0,.42).rotateY(i*1.257),'#e9dccb');fan.geo(cyl(.14,.14,.12),'#ff7a5c');const fg=fan.mesh(K.mat.low).geometry;V.fans=PUMPS.map(q=>{const m=add(new T.Mesh(fg,K.mat.low)),w=t.at(...q);m.position.set(w[0],1.42,w[1]);m.castShadow=true;return{m,v:0}});
  const dish=new K.Build;{const g=new T.SphereGeometry(1.7,22,8,0,6.2832,0,1.05);g.translate(0,-1.7,0);g.rotateX(Math.PI);dish.geo(g,'#e9dccb');const h=new T.SphereGeometry(1.66,22,8,0,6.2832,0,1.05);h.translate(0,-1.66,0);h.rotateX(Math.PI);const ix=h.index;for(let i=0;i<ix.count;i+=3){const a=ix.getX(i);ix.setX(i,ix.getX(i+1));ix.setX(i+1,a)}h.computeVertexNormals();dish.geo(h,'#a7b3c6');dish.geo(cyl(.04,.04,1.3,6).translate(0,.65,0),'#5d6578');dish.geo(new T.SphereGeometry(.12,10,8).translate(0,1.3,0),'#ff7a5c')}
  V.dish=add(new T.Group);const dm=dish.mesh(K.mat.low);dm.material=K.mat.low;dm.castShadow=true;V.dish.add(dm);const dw=t.at(...DISH);V.dish.position.set(dw[0],2.15,dw[1]);V.dish.rotation.order='YXZ';V.beam=add(new T.Mesh(cyl(.12,.5,30,10).translate(0,15,0),flat('#8ff0dd',.5,1)));V.beam.position.copy(V.dish.position);V.beam.visible=false;
  V.gauge=add(new T.Mesh(new T.PlaneGeometry(1,1),flat('#5fd0c0',1)));V.gaugeB=add(new T.Mesh(new T.PlaneGeometry(1.7,.26),flat('#1d1528',.9)));V.gauge.material.depthTest=V.gaugeB.material.depthTest=false;V.gaugeB.renderOrder=10;V.gauge.renderOrder=11;return V}
function view(K,t,dt){const m=t.data;if(!m.sock){t.timer(null);return}const V=m.V||=look(K,t),run=power(m,AIR)&&!m.airOn&&m.jam<0;V.t+=dt;const gl=.92+.08*Math.sin(V.t*9);
  if(K.guest){for(const a of K.people)if(K.ALIEN[a.role])a.nap=quiet(K,t,a,wingAt(...loc(t,a)));if(run)m.air=Math.min(lvl(N.pump,t),m.air+dt)}
  // every core that is not in a socket: a pool of light on the floor, as wide as it is safe
  let n=0;for(const b of cores(K)){if(K.guest){const j=m.juice?.get(b.id);b.juice=j===undefined?b.juice??1:b.juice===undefined?j:b.juice+(j-b.juice)*Math.min(1,dt*3)}const q=b.by||b,L=V.lamp(n++),R=lampR(b),low=(b.juice??1)<.25,f=K.calm?1:low?.8+.2*Math.sin(V.t*22):gl;
    L.g.visible=L.r.visible=true;L.g.position.set(q.x,.045,q.z);L.r.position.set(q.x,.055,q.z);L.g.scale.setScalar(R*1.02);L.r.scale.setScalar(R);const W=wingAt(...t.loc(q.x,q.z)),D=lit(m,W);L.g.material.opacity=(D?.12:.62)*f;L.r.material.opacity=(D?.2:.7)*f;L.r.material.color.set(low?'#ff7a5c':'#ffe7a3');L.c.visible=!b.by;L.c.position.set(b.x,.33,b.z)}
  for(;n<V.lamps.length;n++){const L=V.lamps[n];L.g.visible=L.r.visible=L.c.visible=false}
  // sockets: full, about to give out, or an empty hole. An empty one lights up only for somebody who can fill it
  const mineC=!!mine(K,K.me);for(let i=0;i<4;i++){const S=V.sock[i],on=!!m.sock[i],wob=m.warn>>i&1,bl=m.blink>>i&1;S.c.visible=on;if(on)S.c.material.color.set(bl?'#6b5a3a':wob&&Math.sin(V.t*38)>0?'#8a7440':'#fff3c4');const ask=!on&&mineC&&!m.black;S.b.visible=on||ask;S.b.material.color.set(on?bl?'#ff5a46':'#5fd0c0':Math.sin(V.t*6)>0?'#ffc15a':'#7a5a24');
    const G=V.tags[i],me=t.loc(K.me.x,K.me.z);G.m.visible=wingAt(...me)<0&&Math.abs(me[1])<7.4;const q=on?G.on:G.off;G.m.material=q.m;G.m.quaternion.copy(K.cam.quaternion);G.m.scale.set(q.r*.8,.8,1)}
  if(m.fxN&&m.fxN[0]!==V.fxSeen){V.fxSeen=m.fxN[0];const[x,z]=t.at(...SOCK[m.fxN[1]]);K.sound.here(m.fxN[2]?'hit_metal':'salvage',x,z,{rate:.7,key:'sock'});for(let i=0;i<22;i++)K.bit(x,1.3,z,K.rnd(-3,3),K.rnd(0,4),K.rnd(-3,3),K.rnd(.3,.7),m.fxN[2]?i%2?'#fff3c4':'#5fd0c0':'#8a7f93',.8)}
  V.fans.forEach((f,i)=>{const on=(run||m.airOn&&power(m,AIR))&&!(m.blink>>AIR&1);f.v+=((on?14:m.jam===i?0:0)-f.v)*Math.min(1,dt*2);f.m.rotation.y+=f.v*dt;if(m.jam===i&&Math.random()<dt*16)K.bit(f.m.position.x+K.rnd(-.4,.4),1.4,f.m.position.z+K.rnd(-.4,.4),K.rnd(-1.5,1.5),K.rnd(0,2),K.rnd(-1.5,1.5),.4,'#ffd27a',.7)});
  // the dish turns its face up while it is being aimed. A bar over it shows how far it has got
  const part=m.dish?1:K.guest?m.aimP||0:m.aimF?.part||0,on=power(m,ARR);V.dish.rotation.x=.95-.75*part;V.dish.rotation.y+=(on&&!m.dish?.15:0)*dt+(m.dish?0:(part>0&&part<1&&K.players.some(p=>p.fixing)?.5:0)*dt);const beam=m.dish&&t.clock-m.dishAt<3.2;V.beam.visible=!!beam;if(beam){V.beam.scale.set(1+.2*Math.sin(V.t*30),1,1);V.beam.material.opacity=.6*(1-(t.clock-m.dishAt)/3.4)}
  hear(K,t,V,part,on);
  V.gauge.visible=V.gaugeB.visible=false;guide(K,t,V.G,goal(K,t),dt)}
// what you hear, worked out on each screen: the pumps, the dish turning, and the buzz before your own lights go
function hear(K,t,V,part,on){const m=t.data,S=K.sound,me=K.me,[px,pz]=t.at(...PUMPS[1]),[dx,dz]=t.at(...DISH),v=Math.max(...V.fans.map(f=>f.v))/14,w=wingAt(...t.loc(me.x,me.z)),b=mine(K,me),low=b&&(b.juice??1)<N.dare;
  if(v>.05)S.loop('flyer_engine',px,pz,.5*v,{rate:.4+.25*v,key:'pump',reach:26});
  if(on&&part>0&&part<1&&K.players.some(p=>p.fixing&&hyp(p.x-t.at(...DESK)[0],p.z-DESK[1])<3))S.loop('flyer_engine',dx,dz,.55,{rate:.7+.5*part,key:'dish',reach:26});
  if(w>=0&&m.warn>>w&1&&power(m,w))S.loop('weld',undefined,undefined,.3,{rate:1.5,key:'buzz'});
  if(V.jam!==undefined&&V.jam!==m.jam){if(m.jam>=0)S.here('groan',...t.at(...PUMPS[m.jam]),{rate:1.3,gap:0,reach:40});else S.here('hit_metal',px,pz,{rate:.6,key:'kick'})}V.jam=m.jam;
  if(V.sent===0&&m.dish)S.here('flyer_launch',dx,dz,{rate:1.35,reach:60});V.sent=m.dish?1:0;if(V.black===0&&m.black)S.here('groan',undefined,undefined,{rate:.7,gap:0});V.black=m.black?1:0;
  if(low&&!V.low)S.here('power_down',undefined,undefined,{rate:1.6,gain:.5});V.low=low}
function map(K,t,q){const m=t.data;if(!m.sock)return;for(const n in ROOMW){const s=t.room[n]?.shape,w=ROOMW[n];if(s)q.poly(s,lit(m,w)?'#ffd27a3a':'#0c0818cc',null,1)}
  for(let i=0;i<4;i++)q.dot(...t.at(SOCK[i][0],SOCK[i][1]),q.big?6:4,m.sock[i]?'#5fd0c0':'#4a3d58','#1d1528');for(const b of cores(K))if(!(wingAt(...t.loc(b.x,b.z))===VLT&&!m.seen&&!b.by))q.dot((b.by||b).x,(b.by||b).z,q.big?6:4.5,'#ffe7a3','#1d1528');
  const g=goal(K,t);if(g?.at&&q.blink)q.dot(...t.at(...g.at),q.big?9:6.5,'#ffc15a','#1d1528');
  if(q.big)for(const[n,x,z]of[['Array',0,-25],['Vault',-25,0],['Air works',25,0],['Entry',-1,14],['Shuttle',0,25]])q.text(n,...t.at(x,z))}
function list(K,t){const m=t.data,L=[],g=goal(K,t);if(!m.sock)return L;if(g)L.push({s:'Next step',c:'#ffc15a',t:g.text+(g.left!==undefined?' '+Math.ceil(g.left)+' s':''),...(g.at?{x:t.at(...g.at)[0],z:g.at[1]}:{})});
  if(!m.black)for(let i=0;i<4;i++)L.push({s:'Power',c:m.sock[i]?'#5fd0c0':'#8d7f9c',t:NAME[i][0].toUpperCase()+NAME[i].slice(1)+(m.sock[i]?' has a core':' is dark'),x:t.at(...FRONT[i])[0],z:FRONT[i][1]});
  L.push({s:'So far',c:'#5fd0c0',t:(m.airOn?'Air is on':'No air yet')+', '+(m.seen?'the Vault is open':'the Vault is shut')+', '+(m.dish?'the dish is aimed':'the dish is not aimed')});return L}

const DEF=(window.FV_SITES??={}).twocores={id:'twocores',title:'Two Cores',line:'Four dark wings, two power cores. Light one and another goes dark.',pal:'metal',col:'must',air:false,tank:180,start:[0,24.4],N,
 twists:{onecore:{n:'One core',line:'Somebody already took the other one.'},surges:{n:'Surges',line:'The lights go out by themselves now and then. So do the people.'},someone:{n:'Someone is in here',line:'A raider is hiding in a closet, and wants a lift.'}},
 finds:FINDS,things:THING,ownNames:true,mapReach:35,
 dark:[[-8.3,8.3,-34,-7.3],[-34,-7.3,-9.4,9.4],[7.3,34,-9.4,9.4],[-8.3,8.3,7.3,20.4]],
 rooms:[{n:'Switch room',b:[-7,7,-7,7],c:'must',air:1},{n:'Array hall',b:[-2.5,2.5,-19,-7.6],c:'rose'},{n:'Array control',b:[-8,8,-31,-19.6],c:'rose'},{n:'Vault hall',b:[-19,-7.6,-2.5,2.5],c:'coral'},{n:'Vault',b:[-31,-19.6,-8,8],c:'coral'},{n:'Air hall',b:[7.6,19,-2.5,2.5],c:'teal'},{n:'Air works',b:[19.6,31,-8,8],c:'teal'},{n:'Entry',b:[-4,4,7.6,20],c:'bone'},{n:'Relay closet',b:[-18,-8.6,-9,-3.2],c:'must'},{n:'Pump closet',b:[8.6,18,3.2,9],c:'must'},{n:'Shuttle',b:[-2.2,2.2,20.6,28.6],hold:1,air:1,noroof:1,c:'bone',floor:['#d8cbb9','#e2d6c5','#cfc2b0']}],
 doors:[[0,-7.3,'z',3.6,2.6,'a1'],[0,-19.3,'z',3.6,2.6,'a2'],[-7.3,0,'x',3.6,2.6,'v1'],[-19.3,0,'x',3.6,2.6,'vault'],[7.3,0,'x',3.6,2.6,'w1'],[19.3,0,'x',3.6,2.6,'w2'],[0,7.3,'z',3.6,2.6,'e1'],[0,20.3,'z',3],[-13,-2.85,'z',3,2.6,'relay'],[13,2.85,'z',3,2.6,'pump']],
 props:[...SOCK.map(([x,z,a])=>['socket',x,z,a]),...VENTS.flat().map(v=>['grate',...v]),...PUMPS.map(q=>['bigpump',...q,-90]),['dishbase',...DISH],['console',...DESK,0],['stand',...STAND],['stand',...FINDAT],
  ['plant',-5.9,-5.9],['crates',5.8,-5.8,0,{k:2}],['bench',-5.9,5.2,90],['lockers',5.2,6.3,180,{n:3,c:'#7a6478'}],
  ['lockers',-7.3,-26.6,90,{n:3,c:'#7a6478'}],['rack',-30,-6,90],['rack',-30,6,90,{k:2}],['crates',-22.6,-7.1,0,{k:3}],['crates',-22.6,7.1,180,{k:1}],['planter',22.6,-6.6,90],['lockers',22.4,7.3,180,{n:2,c:'#5fa3a3'}],['lockers',-10.4,-8.4,0,{n:2,c:'#7a6478'}],['rack',14.6,8.2,180,{k:1}],['bench',-3.3,13.6,90],['helm',0,27.2,180]],
 extra:{
  // a cradle against the wall with a hole for a core. The core and its lamp are drawn by view()
  socket(b){put(b,[[box(.78,.7,.62),'#5c4a5e',0,.35],[box(.86,.08,.7),'#f0b84a',0,.72],[cyl(.3,.33,.1,16),'#2b2230',0,.79],[box(.1,1.0,.1),'#6d5b6e',-.36,1.2],[box(.1,1.0,.1),'#6d5b6e',.36,1.2],[box(.86,.12,.6),'#6d5b6e',0,1.72]]);return{foot:[.86,.66]}},
  grate(b){put(b,[[box(1.1,.03,1.1),'#2b2230',0,.015]]);for(let i=0;i<5;i++)put(b,[[box(.94,.03,.08),'#7d7080',0,.04,-.36+i*.18]]);return{}},
  bigpump(b){put(b,[[box(1.9,.9,1.5),'#3f8f86',0,.45],[box(2,.1,1.6),'#5c4a5e',0,.95],[cyl(.92,.92,.24,20),'#5c4a5e',0,1.12],[cyl(.8,.8,.02,20),'#2b2230',0,1.25],[cyl(.2,.2,1.3,10),'#a7b3c6',-.75,1.5,-.55],[cyl(.2,.2,1.3,10),'#a7b3c6',.75,1.5,-.55]]);return{foot:[2,1.7],tall:0}},
  dishbase(b){put(b,[[cyl(1.2,1.45,.3,24),'#5c4a5e',0,.15],[cyl(.34,.5,1.7,14),'#6d5b6e',0,1.1],[box(.9,.3,.5),'#f0b84a',0,1.9]]);return{round:1.4}},
  console(b,g){put(b,[[box(2.4,.86,.7),'#5c4a5e',0,.43],[box(2.5,.07,.8),'#ddcdba',0,.88],[box(1.5,.7,.08),'#5c4a5e',0,1.3,-.2]]);put(g,[[box(1.36,.56,.03),'#8ff0dd',0,1.3,-.15]]);return{foot:[2.5,.8]}},
  stand(b){put(b,[[cyl(.42,.5,.12,14),'#5c4a5e',0,.06],[cyl(.34,.36,.06,14),'#a7b3c6',0,.14]]);return{}}},
 begin,step,can,act,loaded,fell,net,apply,view,map,list,goal,SOCK,FRONT,wingAt}}
