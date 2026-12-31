/* Orbital Guardian · content.js
   Load order 1 of 13. Plain classic scripts share one global scope, so later files can use anything declared here.
   Holds: tuning constants, the module/hull/threat/faction tables, localStorage helpers, the seeded RNG + noise used to
   build the world, and the WebAudio sound effects. No three.js scene objects are created here except vectors. */
/* ================= constants & content ================= */
const R=10,N=16,LR=[14,18,23,28,34],CAP=[3,3,5,5,8],TIERCAP=[3,4,6,9,12],TIERCOST=[0,250,600,1200,2500];
const SPAWN_D=60,ROT=.04,IM_SCALE=5,IM_PULL=16,STAND_YEAR=30,WIN_YEAR=50,TS=.5,YEAR=12,D2R=Math.PI/180,TILT_STEP=15*D2R,COST={alt:25,tilt:12,spd:8},DEFL_F=3,DRONE_RANGE=20;
const $=id=>document.getElementById(id),rnd=(a,b)=>a+Math.random()*(b-a),TAU=Math.PI*2,V=(x,y,z)=>new THREE.Vector3(x,y,z),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const sec=t=>t/TS,yrs=t=>t/YEAR,pick=a=>a[Math.floor(Math.random()*a.length)],hex=n=>'#'+n.toString(16).padStart(6,'0');
const rndDir=()=>{const u=rnd(-1,1),t=rnd(0,TAU),s=Math.sqrt(1-u*u);return V(s*Math.cos(t),u,s*Math.sin(t))};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{const v=localStorage.getItem('og5_'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('og5_'+k,JSON.stringify(v))}catch(e){}}};
/* save slot + seeded world generation: the same seed always rebuilds the same planet, which is what lets a save restore it */
const SAVE_V=2,SAVE=(()=>{const s=store.get('save',null);return s&&s.v===SAVE_V?s:null})();
const SEED=SAVE?SAVE.seed:(Math.random()*4294967296)>>>0;
const wrng=(a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296})(SEED);
const wr=(a,b)=>a+wrng()*(b-a),wDir=()=>{const u=wr(-1,1),t=wr(0,TAU),s=Math.sqrt(1-u*u);return V(s*Math.cos(t),u,s*Math.sin(t))};
/* seeded 3D value noise + fractal sum, used for terrain detail, moisture and texture jitter */
const PERM=new Uint8Array(512);{const p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=Math.floor(wrng()*(i+1));[p[i],p[j]]=[p[j],p[i]]}for(let i=0;i<512;i++)PERM[i]=p[i&255]}
function vnoise(x,y,z){const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),fx=x-X,fy=y-Y,fz=z-Z,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),w=fz*fz*(3-2*fz);
 const h=(i,j,k)=>PERM[(PERM[(PERM[(X+i)&255]+Y+j)&255]+Z+k)&255]/255,l=(a,b,t)=>a+(b-a)*t;
 return l(l(l(h(0,0,0),h(1,0,0),u),l(h(0,1,0),h(1,1,0),u),v),l(l(h(0,0,1),h(1,0,1),u),l(h(0,1,1),h(1,1,1),u),v),w)*2-1}
const fbm=(d,f,o)=>{let s=0,a=.5,t=0;for(let i=0;i<(o||4);i++){s+=a*vnoise(d.x*f+31.7*i,d.y*f+17.3*i,d.z*f+5.1*i);t+=a;a*=.5;f*=2}return s/t};
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
/* modules: tg g=ground s=sky x=support */
const MODS={
 rod:{n:'Kinetic Rod',sh:'Rod',ic:'⇣',col:0xff7850,tg:'g',cost:0,cd:2.2,eff:'Strikes the ground below. Stops any threat, but scorches land on the wrong ones'},
 emp:{n:'EMP Projector',sh:'EMP',ic:'ϟ',col:0x78ffc8,tg:'g',cost:160,cd:3,eff:'Cleanly stops Rogue AI'},
 storm:{n:'Disaster Array',sh:'Disaster',ic:'◎',col:0x96b4ff,tg:'g',cost:160,cd:3.5,eff:'Cleanly stops Megastorms'},
 purge:{n:'Purge Sweeper',sh:'Purge',ic:'☢',col:0xe0ff60,tg:'g',cost:240,cd:6,eff:'Burns out whole spore colonies; the land is left scorched'},
 heal:{n:'Terraformer',sh:'Terraform',ic:'✿',col:0x9dff7a,tg:'g',cost:260,cd:3.5,eff:'Slowly regrows craters and scorched land below'},
 split:{n:'Asteroid Splitter',sh:'Splitter',ic:'✦',col:0x78e6ff,tg:'s',cost:0,cd:1.3,range:16,eff:'Shoots rocks in range; big ones break in two'},
 pd:{n:'Point-Defense Gun',sh:'PD Gun',ic:'⁂',col:0xffd860,tg:'s',cost:140,cd:.22,range:9,eff:'Rapid tracer fire at anything close. Guards the platform itself'},
 missile:{n:'Missile Salvo',sh:'Missiles',ic:'➶',col:0xff9a50,tg:'s',cost:240,cd:7,range:28,eff:'Four homing missiles at separate targets. Shreds flocks'},
 lance:{n:'Laser Lance',sh:'Lance',ic:'⟋',col:0xff4ae0,tg:'s',cost:220,cd:4.5,range:24,eff:'One-shots any rock or alien at long range'},
 drone:{n:'Drone Bay',sh:'Drones',ic:'⟁',col:0x8affd0,tg:'s',cost:260,range:DRONE_RANGE,eff:'Keeps two hunter drones patrolling around the platform'},
 defl:{n:'Gravity Deflector',sh:'Deflector',ic:'◌',col:0x8dff9b,tg:'s',cost:300,range:22,eff:'Nudges rocks off a collision course'},
 link:{n:'Triangulation Uplink',sh:'Uplink',ic:'◬',col:0xffd24a,tg:'x',cost:280,eff:'Fit on 3+ platforms: whole fleet +15% cone, +25% range'}};
const MORDER=['rod','split','pd','emp','storm','missile','lance','purge','drone','heal','defl','link'],GROUND=new Set(['rod','emp','storm','purge','heal']);
const HULLS={
 picket:{n:'Picket',cost:70,slots:1,hp:2,spd:1.3,regen:2,def:['split'],d:'Fast, cheap scout'},
 sentinel:{n:'Sentinel',cost:100,slots:2,hp:3,spd:1,regen:1.5,def:['rod','split'],d:'The all-rounder'},
 carrier:{n:'Carrier',cost:220,slots:1,hp:4,spd:.85,regen:1.5,def:['rod'],hangar:3,d:'Launches three hunter drones'},
 bastion:{n:'Bastion',cost:300,slots:3,hp:6,spd:.7,regen:1,def:['rod','split','split'],d:'Heavy fortress, slow to reposition'},
 array:{n:'Detection Array',cost:180,slots:0,hp:3,spd:.8,regen:1,def:[],d:'Unarmed. Reveals every surface threat instantly'}};
const HORDER=['picket','sentinel','carrier','bastion','array'];
const KINDS=[['Riot',0xff7850,1,'rod'],['Outbreak',0xc878ff,2,'rod'],['Rogue AI',0x78ffc8,1,'emp'],['Megastorm',0x96b4ff,1,'storm'],['Rift',0xff5a2a,3,'heal']]; /* Rifts (years 31 on) only open beside old scars; see act2.js */
const LOSSN={impact:'Asteroid impacts',threat:'Surface threats',alien:'Alien attacks',spore:'Outbreak spread',crude:'Scorched by our own rods',crust:'Crust blasted away',policy:'Directive side effects',rift:'Rifts in the crust'};
const FAC={EC:['Earth Council','#5cb8ff','◍'],OC:['Orbital Command','#ff6b5c','✸'],SD:['Science Directorate','#b48cff','⌬'],CA:['Colonial Authority','#ffb347','♄'],PI:['Preservation Initiative','#6be08f','❦']};
const MOD0={cd:1,jam:0,frenzy:false,ignoreSmall:false,thr:1,income:1,drain:0,reveal:false,strike:0,heal:1,selfHeal:0,noSpread:false,fuel:1,rocks:1,pkFirst:false,splitCd:1,rebuild:1,rodCd:1,spread:1,strikeSure:false,deepCost:1,fragFree:false,noRift:false,riftK:1,aiK:1,riotK:1,dome:0,dug:false};
/* ================= sound ================= */
let AC=null,muted=store.get('muted',false);const lastSnd={};
function ac(){if(!AC)try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}return AC}
function tone(f,d,type,vol,slide){const a=ac();if(!a||muted||a.state!=='running')return;try{const o=a.createOscillator(),g=a.createGain(),t=a.currentTime;o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,f*slide),t+d);g.gain.setValueAtTime(vol||.04,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(a.destination);o.start();o.stop(t+d)}catch(e){}}
function noise(d,vol,f){const a=ac();if(!a||muted||a.state!=='running')return;try{const n=Math.floor(a.sampleRate*d),b=a.createBuffer(1,n,a.sampleRate),c=b.getChannelData(0);for(let i=0;i<n;i++)c[i]=(Math.random()*2-1)*Math.pow(1-i/n,2);const s=a.createBufferSource(),fl=a.createBiquadFilter(),g=a.createGain();fl.type='lowpass';fl.frequency.value=f||800;g.gain.value=vol||.08;s.buffer=b;s.connect(fl);fl.connect(g);g.connect(a.destination);s.start()}catch(e){}}
const SFX={rod:()=>tone(520,.18,'square',.03,.4),laser:()=>tone(900,.14,'sawtooth',.02,.3),zap:()=>tone(1400,.08,'triangle',.02,.5),boom:()=>{noise(.6,.1,500);tone(90,.5,'sine',.07,.4)},big:()=>{noise(1.5,.16,320);tone(55,1.3,'sine',.11,.3)},
 warn:()=>{tone(660,.12,'square',.03);setTimeout(()=>tone(500,.16,'square',.03),130)},buy:()=>{tone(440,.08,'sine',.04);setTimeout(()=>tone(660,.12,'sine',.04),80)},burn:()=>{noise(.6,.05,1400);tone(160,.5,'sawtooth',.025,2.2)},click:()=>tone(1200,.03,'sine',.02),
 hit:()=>{noise(.25,.08,900);tone(180,.3,'square',.035,.4)},missile:()=>{noise(.35,.035,2600);tone(280,.35,'sawtooth',.014,2.6)},pd:()=>tone(1900,.025,'square',.008),drone:()=>tone(1500,.05,'triangle',.01,.6),
 card:()=>{tone(330,.15,'sine',.04);setTimeout(()=>tone(495,.15,'sine',.04),120);setTimeout(()=>tone(660,.3,'sine',.04),240)},alarm:()=>{for(let i=0;i<3;i++)setTimeout(()=>tone(880,.18,'square',.03,.6),i*260)}};
function sfx(n,gap){const now=performance.now();if(lastSnd[n]&&now-lastSnd[n]<(gap||90))return;lastSnd[n]=now;SFX[n]?.()}
