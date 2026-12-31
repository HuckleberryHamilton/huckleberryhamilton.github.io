/* The rules of the game. Flat x,y world: y=0 is the street, y=HY is the front of the house. No drawing here. */
const ENT=[{x:70,w:62},{x:195,w:74},{x:320,w:62}];
let G,mode='title',demo=true,bot=false,tool='fence',T=0,shake=0;
let bossCut='',cutT=0,fx=[],dead=[],marks=[],nums=[],slowmo=0,SRC='',breachT=0;
let foes,shots,bits,pops,arcs,rings,loot,puds,booms,ups,cats,hero,joy=null;const keys={};
const lv=k=>G.b[k]||0,fz=k=>G.f[k],md=k=>G.m[k],plotXY=i=>({x:[70,195,320][i%3],y:HY-[84,166,248][i/3|0]});
const gl=k=>G.day?0:SV.up[k]||0,wp=()=>WEAPONS[G.wpn],hpMax=()=>60+lv('robe')*30;
function reset(day){
  const d=day&&dailyFor(day),m={};if(d)for(const x of d.mods)for(const k in x)if(k!=='n'&&k!=='d')m[k]=x[k];
  G={seed:day||String(Math.random()*1e9|0),dm:{},day:day||null,dd:d,m,wpn:d?d.wpn:SV.wpn,w:1,scrap:0,tier:0,bmax:100,rein:0,b:{},f:{},plots:Array(9).fill(null),kills:0,score:0,won:0,grease:0,rolls:1};
  G.bmax=Math.round((100+gl('wood')*10)*(m.boards||1));G.boards=[G.bmax,G.bmax,G.bmax];G.scrap=gl('piggy')*12;G.rolls+=gl('dice');if(d)G.b[d.boon]=1;
  hero={x:195,y:HY-70,hp:60,face:-1.57,cd:0,sw:0,swA:0,acc:0,down:0,hurt:0,ice:0,blow:0,ball:0,spin:0,streak:[],walk:0,flash:0,fast:0,storm:0,mv:0,dir:0};clearField();hero.hp=hpMax()}
function clearField(){cutT=0;slowmo=0;foes=[];shots=[];bits=[];pops=[];arcs=[];rings=[];loot=[];puds=[];booms=[];ups=[];cats=[];fx=[];dead=[];marks=[];nums=[];G.q=[];G.breach=0;G.total=0;G.dead=0;G.combo=0;G.ct=0;G.black=0;G.emp=0;G.touched=0;G.t=0}
const stage=()=>G.day?DAILY[(G.w-1)%10]+(G.w>10?10:0):G.w,lastWave=()=>G.day?10:LAST;
const price=c=>Math.max(1,Math.round(c*(1-lv('tag')*.15)*(md('cost')||1)));

const snap=()=>({v:2,seed:G.seed,dm:G.dm,day:G.day,wpn:G.wpn,w:G.w,scrap:G.scrap,tier:G.tier,bmax:G.bmax,rein:G.rein,b:G.b,f:G.f,boards:G.boards,plots:G.plots,kills:G.kills,score:G.score,won:G.won,grease:G.grease,rolls:G.rolls,rolled:G.rolled||0,paid:G.paid||0,stage:mode==='boon'?'boon':'prep'});
let saved=null;const RK='smartsweep_run2';
function store(clear){if(demo||bot)return;saved=clear?null:snap();try{clear?localStorage.removeItem(RK):localStorage.setItem(RK,JSON.stringify(saved))}catch(e){}}

/* ---------- Waves ---------- */
function compose(){
  const st=stage(),rnd=seeded(hash(G.seed+'w'+G.w));let d={...(WAVES[st-1]||{})};
  if(!WAVES[st-1]){const k=st-15;d={dust:60+k*6,toast:11+k,fryer:10+k,mower:7+k,drone:12+k,speaker:4+(k>>1),crawler:6+k,bell:3};const n=['lawn','fridge','mega','home'][k%4];if(k%2===0)d[n]=1}
  if(d.BOSS){delete d.BOSS;d[G.dd?G.dd.boss:['mega','lawn'][rnd()*2|0]]=1}
  for(const k in d)if(!FOES[k].boss)d[k]=Math.round(d[k]*CROWD(st));if(md('toast'))d.toast=((d.toast||2)*md('toast'));if(md('fryer'))d.fryer=(d.fryer||3)*md('fryer');if(md('count'))for(const k in d)if(!FOES[k].boss)d[k]=Math.round(d[k]*md('count'));
  return{d,rnd,st}}
function startWave(){const{d,rnd,st}=compose();
  G.q=[];const el=(st<4?0:.02+st*.003)*(md('elite')||1);let bn='';
  for(const k in d)for(let i=0;i<d[k];i++){const b=FOES[k].boss;if(b)bn=k;G.q.push({k,x:24+rnd()*(W-48),el:!b&&rnd()<el?1:0,t:b?3:rnd()**.85*(20+Math.min(st,15)*1.4)+(k==='mower'||k==='speaker'?4:0)})}
  G.q.sort((a,b)=>b.t-a.t);G.total=G.q.length;G.dead=G.breach=G.t=G.black=G.emp=G.touched=0;G.pod=R(9,16);hero.hp=hpMax();hero.down=0;
  cats=[];const nc=lv('cat')?fz('colony')?3:1:0;for(let i=0;i<nc;i++)cats.push({x:300-i*70,y:HY-14,cd:0,ph:R(6),i});
  G.party=0;mode='play';show();const t=bn?[FOES[bn].boss,BOSSLINE[bn]]:!G.day&&INTRO[G.w]||[(G.w>lastWave()?'Overtime '+(G.w-lastWave()):'Wave '+G.w),''];bossCut=bn;if(bn&&!bot){cutT=3.200;$('say').classList.remove('on');sayT=0}else say(t[0],t[1])}
function spawn(o){const{k}=o,f=FOES[k],n=Math.max(0,stage()-1),s=(f.boss?BOSSHP(n):TOUGH(n))*(md('hp')||1)*(o.el?3.2:1);if(foes.length>135&&!f.boss){G.dead++;return}
  const x=f.boss?195:o.x??R(24,W-24);let en=0;ENT.forEach((e,i)=>{if(Math.abs(e.x-x)+R(50)<Math.abs(ENT[en].x-x)+R(20))en=i});if(f.boss)en=1;
  foes.push({k,f,el:o.el,x,y:o.y??R(-30,-10),hp:f.hp*s,max:f.hp*s,r:f.r*(o.el?1.25:1),en,vx:0,vy:0,bt:R(.6),tt:0,ph:R(TAU),cd:R(1,2.500),st:0,fl:0,wet:0,burn:0,off:R(-.8,.8),dir:0,h:0,n:0,shield:0})}
function endWave(){
  loot.forEach(l=>G.scrap+=l.v);loot=[];shots=[];G.scrap+=lv('ship')*20+8+G.w*2;const b=Math.round(100*G.w+G.boards.reduce((a,v)=>a+v/G.bmax,0)*60);G.score+=b;
  if(!G.touched)chore('clean');Z.win();if(!demo&&!bot&&!G.day&&G.w>SV.best){SV.best=G.w;save()}
  const win=G.w===lastWave()&&!G.won;if(win)G.won=1;G.w++;G.rolled=0;mode='boon';store();if(win)return finish(true);boonUI();show()}

/* ---------- Damage ---------- */
function award(e){G.combo++;G.ct=2.600;G.best=Math.max(G.best||0,G.combo);chore('combo',G.combo);G.score+=Math.round(e.f.scrap*10*(e.el?3:1)*mult());if(G.combo%25===0)pop(hero.x,hero.y,G.combo+' combo!',60)}
const mult=()=>Math.min(5,1+Math.floor(G.combo/10)*.5);
const tally=(d,e)=>{const v=Math.min(d,Math.max(0,e.hp));if(v>0)G.dm[SRC]=(G.dm[SRC]||0)+v};
const puff=(x,y,h,s,c='#ffffff',v=1,t=.5)=>{if(fx.length<150)fx.push({x,y,h,s,c,vx:R(-30,30)*v,vy:R(-22,22)*v,vh:R(14,40)*v,t,T:t})};
function hurt(e,d,kx=0,ky=0,quiet){if(e.dead||e.under)return;if(e.shield>0)d*=.55;tally(d,e);if(SV.num!==0&&!demo&&d>=1&&nums.length<34)nums.push({x:e.x+R(-7,7),y:e.y,h:e.r*1.5+10,n:Math.round(d),t:.55,b:d>=30});e.hp-=d;e.fl=.09;const m=e.f.boss?.05:e.k==='mower'?.35:e.el?.5:1;e.vx+=kx*m;e.vy+=ky*m;if(!quiet)Z.hit();if(e.hp<=0)kill(e)}
function bang(x,y,r,d,t=.12,hot){booms.push({x,y,r,d,t,hot})}
const pw=()=>(10+G.tier*4);
function kill(e){
  if(e.dead)return;e.dead=1;G.dead++;G.kills++;award(e);chore('kills');if(!demo&&!bot)SV.life['k_'+e.k]=(SV.life['k_'+e.k]||0)+1;Z.die();if(dead.length<26||e.f.boss)dead.push({k:e.k,x:e.x,y:e.y,h:e.f.fly?30:0,vx:clamp(e.vx*.9,-260,260)+R(-30,30),vy:clamp(e.vy*.9,-260,260)+R(-30,30),vh:e.f.boss?0:R(110,210),ry:e.dir,rx:0,w:R(-9,9),w2:R(-9,9),t:e.f.boss?1.300:R(.42,.62),T:1,s:e.el?1.250:1,el:e.el,r:e.r,boss:e.f.boss});const big=e.f.boss,c=e.el?['#ffd23f','#fff2b0','#c98a00']:['#dfe3ea','#6b7587','#3a4050','#ffb81f'];
  for(let i=0;i<(big?60:e.el?16:7);i++)bits.push({x:e.x,y:e.y,h:e.r*.5,vx:R(-130,130),vy:R(-110,110),vh:R(60,240),t:R(.4,.9),c:pick(c),s:R(2,6)});
  let sc=Math.round(e.f.scrap*(e.el?4:1)*(md('scrap')||1));for(;sc>0;){const v=sc>9?8:sc>3?3:1;sc-=v;loot.push({x:clamp(e.x+R(-14,14),8,W-8),y:clamp(e.y+R(-14,14),40,HY-14),v,t:0})}
  if(e.k==='fryer')bang(e.x,e.y,58,26,.12,1);else if(fz('recall')||R()<[0,.25,.4,.55][lv('void')])bang(e.x,e.y,48,14+G.tier*3);
  if(e.el){chore('elite');ups.push({k:pick(Object.keys(POWER)),x:e.x,y:clamp(e.y,60,HY-40),t:10})}
  if(big){chore('boss');shake=16;slowmo=1.200;G.black=0;rings.push({x:e.x,y:e.y,r:170,t:0,c:'#fff'});for(const o of foes)if(!o.dead&&!o.f.boss)bang(o.x,o.y,20,30,R(.2,1));say(big+' destroyed','')}
  G.grease=Math.min(1,G.grease+(e.f.boss?.5:.034)*(1+gl('grease')*.12)*(fz('spring')?2:1)*(md('grease')||1));
  if(lv('clean')&&!hero.spin){hero.streak.push(T);hero.streak=hero.streak.filter(t=>T-t<2.2);if(hero.streak.length>=6-lv('clean')){hero.spin=.6;hero.streak=[];pop(hero.x,hero.y,'Clean sweep!',44)}}}
function zap(e,d,n,seen){const o=SRC;SRC='Static Cling';zap0(e,d,n,seen);SRC=o}
function zap0(e,d,n,seen){let c=e;for(let i=0;i<n;i++){let b=null,bd=105;for(const o of foes)if(!o.dead&&!o.under&&!seen.has(o)){const q=dist(o,c);if(q<bd){bd=q;b=o}}if(!b)return;seen.add(b);arcs.push({a:c.x,b:c.y,x:b.x,y:b.y,t:.14});Z.zap();hurt(b,d*(b.wet>0?2:1),0,0,1);c=b}}
function boom(b){const k=lv('chain'),r=b.r*(1+k*.3);rings.push({x:b.x,y:b.y,r,t:0,c:'#ff8a2f',f:1});shake=Math.max(shake,4);SRC=b.src||'Explosions';Z.boom();fx.length<150&&fx.push({x:b.x,y:b.y,h:10,s:r*.62,c:'fire',vx:0,vy:0,vh:10,t:.34,T:.34});for(let i=0;i<4;i++)puff(b.x+R(-r,r)*.4,b.y+R(-r,r)*.4,R(8,20),R(8,13)*r/50,pick(['#6d6560','#8a817a','#4d4743']),1.300,R(.5,.9));if(r>30)marks.push({x:b.x,y:b.y,r:r*.55,t:7});for(let i=0;i<6;i++)bits.push({x:b.x,y:b.y,h:8,vx:R(-90,90),vy:R(-90,90),vh:R(80,200),t:.5,c:pick(['#ff8a2f','#ffd23f','#5b5148']),s:R(4,8)});
  for(const e of foes)if(!e.dead&&dist(e,b)<r+e.r){const a=Math.atan2(e.y-b.y,e.x-b.x);hurt(e,b.d,Math.cos(a)*120,Math.sin(a)*120,1);if(e.dead&&k&&!fz('recall')&&e.k!=='fryer'&&R()<.25+k*.15)bang(e.x,e.y,46,14+G.tier*3)}
  if(b.hot){if(dist(hero,b)<r)smack(22);ENT.forEach((n,i)=>{if(Math.abs(n.x-b.x)<r+n.w/2-12&&HY-b.y<r)chew(i,22)});G.plots.forEach((p,i)=>{if(p?.k==='fence'&&dist(plotXY(i),b)<r+30)hitFence(i,22)})}}
function smack(d){const h=hero;if(h.down>0||h.spin>0||h.big>0)return;h.hp-=d;h.hurt=3;h.flash=.12;shake=Math.max(shake,3);if(h.hp<=0){h.down=2.4*(1-lv('robe')*.2);h.hp=0;G.combo=0;pop(h.x,h.y,'Knocked flat!',50);try{demo||bot||navigator.vibrate?.(60)}catch(e){}}}
function chew(i,d){const was=G.boards[i];G.boards[i]=Math.max(0,was-d);if(was>0){G.touched=1;Z.bite();for(let n=0;n<3;n++)bits.push({x:ENT[i].x+R(-20,20),y:HY,h:12,vx:R(-50,50),vy:R(-60,0),vh:R(60,130),t:.5,c:'#b98149',s:5});if(!G.boards[i]){shake=8;Z.boom();say('Boards down!','Stand there to hammer them back')}}}
function hitFence(i,d){const p=G.plots[i];if(!p)return;p.hp-=d;p.sh=.15;Z.bite();if(p.hp<=0){const q=plotXY(i);for(let n=0;n<14;n++)bits.push({x:q.x+R(-40,40),y:q.y,h:10,vx:R(-80,80),vy:R(-60,60),vh:R(80,180),t:.6,c:'#fff',s:6});G.plots[i]=null}}
const pop=(x,y,s,h=40)=>demo||pops.push({x,y,h,s,t:1});
const shot=(k,x,y,a,v,d,o={})=>shots.push({k,x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,d,t:3,...o});

/* Big Sweep: charged by kills, unleashed by a tap. */
function bigSweep(){const h=hero;if(mode!=='play'||G.grease<1||h.down>0)return;G.grease=0;SRC='Big Sweep';h.big=.45;slowmo=Math.max(slowmo,.14);for(let i=0;i<14;i++){const a=i*TAU/14;fx.push({x:h.x+Math.cos(a)*30,y:h.y+Math.sin(a)*30,h:5,s:R(8,12),c:'#fff2d0',vx:Math.cos(a)*230,vy:Math.sin(a)*230,vh:20,t:.5,T:.5})}const r=150*(fz('spring')?1.5:1);chore('big');Z.big();shake=12;rings.push({x:h.x,y:h.y,r,t:0,c:'#ffe27a',f:2},{x:h.x,y:h.y,r:r*.7,t:-.15,c:'#fff'});pop(h.x,h.y,'BIG SWEEP',54);
  for(const e of foes)if(!e.dead&&dist(e,h)<r+e.r){const a=Math.atan2(e.y-h.y,e.x-h.x);hurt(e,(30+G.tier*14+stage()*3),Math.cos(a)*420,Math.sin(a)*420,1)}for(const s of shots)if(s.foe&&dist(s,h)<r)swat(s)}
function powerUp(k){chore('power');Z.power();say(POWER[k]);if(k==='coffee')hero.fast=7;if(k==='emp'){SRC='EMP';G.emp=3.500;G.black=0;for(const e of foes)hurt(e,10+stage()*3,0,0,1)}if(k==='tape')G.boards=G.boards.map(b=>Math.min(G.bmax,b+45));if(k==='magnet'){G.scrap+=12;for(const l of loot)l.pull=1}}

/* ---------- Hero ---------- */
function steer(){ // plays the title screen, and is used for balance tests
  let t=null,b=-1e9;for(const e of foes){if(e.under)continue;const s=e.y-dist(e,hero)*.7+(e.k==='fryer'?60:0)+(e.k==='speaker'?40:0)+(e.f.boss?-60:0);if(s>b){b=s;t=e}}
  const u=ups.find(u=>dist(u,hero)<120),g=u||(t?{x:t.x,y:Math.min(t.y-10,HY-30)}:{x:195,y:HY-90}),d=dist(g,hero);if(!demo&&G.grease>=1&&foes.filter(e=>dist(e,hero)<140).length>7)bigSweep();return d>(u?4:Math.min(26,wp().rg*.5))?[(g.x-hero.x)/d,(g.y-hero.y)/d]:[0,0]}
const reach=()=>wp().rg*(1+lv('long')*.18);
function swing(tx,ty){
  const h=hero,w=wp(),rg=reach(),wt=w.cd/.5,dmg=w.dmg*(1+G.tier*.4)*(1+gl('grip')*.06);h.face=Math.atan2(ty-h.y,tx-h.x);h.sw=h.sw0=Math.min(.2,w.cd);h.swA=h.face;h.acc+=wt;h.side=-(h.side||1);Z.swing();
  const seen=new Set();let first=null;SRC=w.n;
  for(const e of foes){if(e.under)continue;const a=Math.atan2(e.y-h.y,e.x-h.x);let q=Math.abs(a-h.face);q=Math.min(q,TAU-q);if(dist(e,h)<rg+e.r&&(q<w.arc||dist(e,h)<e.r+12)){seen.add(e);first=first||e;hurt(e,dmg,Math.cos(a)*w.kb,Math.sin(a)*w.kb-w.kb*.2);if(lv('fire')){e.burn=2.500;e.bd=lv('fire')*5}}}
  for(const s of shots)if(s.foe&&dist(s,h)<rg+12)swat(s);
  if(first&&lv('static')&&R()<wt)zap(first,(8+G.tier*3),lv('static')+1,seen);
  if(lv('wet')&&R()<wt)puds.push({x:h.x+Math.cos(h.face)*42,y:Math.min(HY-20,h.y+Math.sin(h.face)*42),r:36,t:4});
  if(lv('sweep')&&h.acc>=6-lv('sweep')){h.acc=0;SRC='Sweepstakes';const r=105+lv('sweep')*10;rings.push({x:h.x,y:h.y,r,t:0,c:'#ffe27a'});for(const e of foes)if(dist(e,h)<r+e.r){const a=Math.atan2(e.y-h.y,e.x-h.x);hurt(e,8+G.tier*4,Math.cos(a)*170,Math.sin(a)*170)}}}
function swat(s){s.foe=0;chore('swat');const k=lv('ret');s.d=16*(1+k);s.ret=k;let t=null,b=1e9;for(const e of foes)if(!e.dead&&!e.under&&dist(e,s)<b){b=dist(e,s);t=e}const a=t?Math.atan2(t.y-s.y,t.x-s.x):-1.57;s.vx=Math.cos(a)*330;s.vy=Math.sin(a)*330;s.t=2;Z.hit();pop(s.x,s.y,'Return!',24)}
function updHero(dt){const h=hero;let[mx,my]=demo||bot?steer():[0,0];
  if(joy){const d=Math.hypot(joy.dx,joy.dy);if(d>5){const m=Math.min(1,d/36);mx=joy.dx/d*m;my=joy.dy/d*m}}
  const kx=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0),ky=(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0);if(kx||ky){const d=Math.hypot(kx,ky);mx=kx/d;my=ky/d}
  h.flash-=dt;h.ice-=dt;h.sw-=dt;h.cd-=dt;h.hurt-=dt;h.fast-=dt;h.big=(h.big||0)-dt;h.mv=Math.hypot(mx,my);
  if(h.down>0){h.down-=dt;h.mv=0;if(h.down<=0)h.hp=hpMax()}else{
    const sp=185*(1+lv('cup')*.08)*(1+gl('slip')*.04)*(h.ice>0?.55:1)*(h.fast>0?1.45:1)*(md('speed')||1);h.x+=mx*sp*dt;h.y+=my*sp*1.12*dt;h.walk+=h.mv*dt*12;if(h.mv>.5&&(h.pf=(h.pf||0)-dt)<=0){h.pf=.13;puff(h.x+R(-5,5),h.y+3,3,R(3,5),'#e9f3cf',.5,.4)}if(h.mv>.1)h.dir=Math.atan2(mx,my);
    if(h.hurt<=0)h.hp=Math.min(hpMax(),h.hp+9*dt);
    let n=null,nd=reach();for(const e of foes){if(e.under)continue;const q=dist(e,h)-e.r;if(q<nd){nd=q;n=e}}for(const s of shots)if(s.foe){const q=dist(s,h)-8;if(q<nd){nd=q;n=s}}
    if(n&&h.cd<=0){h.cd=wp().cd/(1+lv('cup')*.16)/(h.fast>0?1.7:1);swing(n.x,n.y)}
    if(h.spin>0){h.spin-=dt;h.swA+=dt*22;if((h.sp2=(h.sp2||0)-dt)<=0){h.sp2=.12;SRC='Clean Sweep';for(const e of foes)if(dist(e,h)<92+e.r){const a=Math.atan2(e.y-h.y,e.x-h.x);hurt(e,8+G.tier*3,Math.cos(a)*90,Math.sin(a)*90)}}}else h.spin=0;
    if(h.big>0)h.swA+=dt*28;
    if(lv('blow')&&(h.blow-=dt)<=0&&foes.length){const t=foes.reduce((a,b)=>dist(b,h)<dist(a,h)?b:a);if(dist(t,h)<190){h.blow=[3.2,2.6,2][lv('blow')-1];const a=Math.atan2(t.y-h.y,t.x-h.x),inC=o=>{let q=Math.abs(Math.atan2(o.y-h.y,o.x-h.x)-a);return Math.min(q,TAU-q)<.75&&dist(o,h)<180};SRC='Leaf Blower';for(const e of foes)if(inC(e))hurt(e,5+lv('blow')*3,Math.cos(a)*330,Math.sin(a)*330);for(const s of shots)if(s.foe&&inC(s))swat(s);
      for(let i=0;i<16;i++){const q=a+R(-.6,.6),v=R(200,420);bits.push({x:h.x,y:h.y,h:R(6,22),vx:Math.cos(q)*v,vy:Math.sin(q)*v,vh:20,t:.45,c:pick(['#e8a33a','#c9622b','#f5e6c0']),s:5,g:0})}}}
    if(lv('ball')&&(h.ball-=dt)<=0&&foes.length){h.ball=1.500;foes.filter(e=>!e.under).sort((a,b)=>dist(a,h)-dist(b,h)).slice(0,lv('ball')).forEach(t=>shot('tball',h.x,h.y-8,Math.atan2(t.y-h.y,t.x-h.x),340,9+G.tier*3,{b:3,boom:fz('slam'),src:'Tennis Balls'}))}
    if(fz('storm')&&(h.storm-=dt)<=0&&foes.length){h.storm=2;SRC='Thunderstorm';for(let i=0;i<5;i++){const e=pick(foes);if(e.dead||e.under)continue;arcs.push({sky:1,x:e.x,y:e.y,t:.2});puds.push({x:e.x,y:Math.min(HY-20,e.y),r:34,t:3});e.wet=.3;hurt(e,24+G.tier*7,0,0,1)}Z.zap()}}
  h.x=clamp(h.x,14,W-14);h.y=clamp(h.y,36,HY-20)}

/* ---------- Everything else ---------- */
function updBuilds(dt){
  hero.fix=0;ENT.forEach((n,i)=>{if(Math.abs(hero.x-n.x)<40&&HY-hero.y<46&&hero.down<=0&&G.boards[i]<G.bmax&&G.scrap>=1&&mode==='play'){hero.fix=1;const a=Math.min(14*dt,G.bmax-G.boards[i]);G.boards[i]+=a;G.scrap=Math.max(0,G.scrap-a/7)}
    if(lv('ext')&&G.boards[i]>0)G.boards[i]=Math.min(G.bmax,G.boards[i]+lv('ext')*1.5*dt)});
  const on=G.black<=0;G.plots.forEach((p,i)=>{if(!p)return;const q=plotXY(i);p.z=(p.z||0)-dt;p.sh=(p.sh||0)-dt;p.cd=(p.cd||0)-dt;
    if(p.k==='fence'&&lv('ext'))p.hp=Math.min(fenceHp(p.l),p.hp+lv('ext')*1.5*dt);
    if(p.k==='mat'&&on&&p.cd<=0){let hit=0;for(const e of foes)if(!e.f.fly&&!e.under&&Math.abs(e.x-q.x)<38+e.r*.5&&Math.abs(e.y-q.y)<26+e.r*.5){hit=1;SRC='Shock mats';const z=(9+stage()*.9)*(.6+p.l*.4);hurt(e,z*(e.wet>0?2:1),0,-60,1);if(lv('static'))zap(e,z*.6,lv('static'),new Set([e]))}if(hit){p.cd=1.100;p.z=.2;Z.zap()}}
    if(p.k==='gun'&&on&&p.cd<=0){let t=null,b=170+p.l*30;for(const e of foes)if(!e.under&&dist(e,q)<b){b=dist(e,q);t=e}if(t){p.a=Math.atan2(t.y-q.y,t.x-q.x);p.cd=1.200-p.l*.2;p.z=.12;shot('tball',q.x,q.y,p.a,320,(8+stage()*.7)*(.7+p.l*.3),{b:p.l-1,boom:fz('slam'),src:'Launchers'})}}
    if(p.k==='gnome'&&foes.some(e=>!e.f.fly&&!e.under&&dist(e,q)<34+e.r)){G.plots[i]=null;pop(q.x,q.y,'Boom!');bang(q.x,q.y,70+p.l*14,(35+stage()*5)*(.5+p.l*.5),.05);booms[booms.length-1].src='Gnomes'}})}
function updFoes(dt){let crawl=0;const h=hero,slowW=[.4,.35,.45,.55][lv('wet')],frozen=G.emp>0;G.emp-=dt;G.black-=dt;const spk=foes.filter(e=>e.k==='speaker');
  for(const e of foes){if(e.dead)continue;const f=e.f;e.fl-=dt;e.tt-=dt;e.wet-=dt;e.shield=0;
    if(!e.under)for(const s of spk)if(s!==e&&!s.dead&&!f.boss&&dist(s,e)<95){e.shield=1;break}
    if(md('rain'))e.wet=.3;for(const p of puds)if((p.x-e.x)**2+(p.y-e.y)**2<(p.r+e.r*.5)**2)e.wet=.3;
    if(G.black<=0)G.plots.forEach((p,i)=>{if(p?.k==='spr'&&dist(plotXY(i),e)<58+p.l*14)e.wet=.3});
    let dot=lv('obs')&&e.y>20?lv('obs')*1.500:0;if(e.burn>0){e.burn-=dt;dot+=e.bd;if(R()<dt*9)bits.push({x:e.x+R(-8,8),y:e.y,h:12,vx:0,vy:0,vh:50,t:.35,c:pick(['#ff8a2f','#ffd23f']),s:5,g:0})}
    if(dot&&!e.under){SRC=e.burn>0?'Flaming Bristles':'Planned Obsolescence';tally(dot*dt,e);e.hp-=dot*dt;if(e.hp<=0){kill(e);continue}}
    if(frozen&&!f.boss){e.fz=1;continue}e.fz=0;e.bt-=dt;
    const n=ENT[e.en],tx=n.x+e.off*(n.w/2-6),ty=HY-e.r-5;let dx=tx-e.x,dy=ty-e.y,d=Math.hypot(dx,dy)||1,v=f.sp*(1+Math.min(stage(),20)*.011)*(md('speed')||1)*(e.shield?1.2:1)*(G.late?1.700:1);
    if(e.wet>0&&!f.fly)v*=1-slowW*(f.boss?.5:1);
    if(!f.boss&&e.y>HY-150&&G.boards[e.en]>0){const o=G.boards.findIndex((b,i)=>b<=0&&Math.abs(ENT[i].x-e.x)<150);if(o>=0)e.en=o}
    e.ph+=dt*6;e.vx*=1-Math.min(1,6*dt);e.vy*=1-Math.min(1,6*dt);let ux=dx/d,uy=dy/d;
    if(e.k==='dust')ux+=Math.sin(e.ph*.7)*.35;if(e.k==='drone')ux+=Math.sin(e.ph)*.9;
    if(e.k==='speaker'&&e.y>HY-190&&foes.length>4)v=0;
    if(e.k==='crawler'){if(!e.dug&&e.y>70){e.dug=1;e.under=1}if(e.under){v*=1.35;if(e.y>HY-105){e.under=0;for(let i=0;i<8;i++)bits.push({x:e.x,y:e.y,h:2,vx:R(-70,70),vy:R(-50,50),vh:R(80,170),t:.5,c:'#7a5231',s:5})}}}
    if(e.k==='bell'){e.cd-=dt;if(e.y>60&&e.n<2&&dist(e,h)<260&&e.cd<=0){e.st=1;e.n++;e.cd=4;Z.ding();rings.push({x:e.x,y:e.y,r:70,t:0,c:'#7fd6ff'});pop(e.x,e.y,'Ding dong!',36);for(let i=0;i<4;i++)spawn({k:'dust',x:clamp(e.x+R(-60,60),20,W-20)});G.total+=4}}
    if(e.k==='toast'){e.cd-=dt;if(e.y>HY-150)v=0;e.st=e.cd<.7?1:0;if(e.cd<=0&&e.y>10){e.cd=R(2.600,3.600);const t=dist(e,h)<240&&h.down<=0?h:{x:n.x,y:HY},a=Math.atan2(t.y-e.y,t.x-e.x);for(const o of stage()>5&&R()<.3?[-.14,.14]:[0])shot('slice',e.x,e.y+4,a+o,150,9,{foe:1,t:4})}}
    if(e.k==='mower'||e.k==='mega'||e.k==='lawn'){e.cd-=dt;const big=f.boss;if(e.ch>0){e.ch-=dt;ux=e.cx;uy=e.cy;if(R()<dt*26)puff(e.x-ux*e.r,e.y-uy*e.r,4,R(5,9),pick(['#7fce58','#5bad40','#d8cda6']),1.500,.5);v=e.k==='mega'?120:e.k==='lawn'?190:230;for(const o of foes)if(o!==e&&!o.f.boss&&!o.dead&&dist(o,e)<e.r+o.r&&(SRC='Friendly mowers'))hurt(o,40*dt+3,ux*60,uy*60,1)}
      else if(e.st){v=0;if(e.cd<=0){e.st=0;e.ch=big?.75:.95;e.cd=R(3.500,5)}}
      else if(e.cd<=0&&e.y>30&&d>40){e.st=1;e.cd=big?.9:.75;const t=(e.k==='lawn'||(e.k==='mower'&&dist(h,e)<170&&R()<.5))?h:{x:tx,y:ty},q=dist(t,e)||1;e.cx=(t.x-e.x)/q;e.cy=(t.y-e.y)/q}}
    if(f.boss&&e.y>20){e.sm=(e.sm??3)-dt;if(e.sm<=0){e.sm={fridge:4.2,mega:3.2,lawn:3.600,home:4}[e.k];const a0=Math.atan2(h.y-e.y,h.x-e.x);
        if(e.k!=='home')for(let i=0;i<2;i++){spawn({k:e.k==='lawn'?'dust':'dust',x:clamp(e.x+R(-40,40),20,W-20),y:e.y+20});G.total++}
        if(e.k==='fridge')for(const o of[-.3,0,.3])shot('ice',e.x,e.y,a0+o,165,8,{foe:1,ice:1,t:4});
        if(e.k==='lawn')for(const o of[-.5,0,.5])shot('blade',e.x,e.y,a0+o,190,12,{foe:1,t:4});
        if(e.k==='home'){e.act=((e.act??-1)+1)%4;if(e.act===0){G.black=6;say('Blackout','Mats, sprinklers and launchers are down')}else if(e.act===1){const i=G.boards.indexOf(Math.max(...G.boards));chew(i,40);pop(ENT[i].x,HY-20,'Unlocked!',40)}else if(e.act===2){for(const k of['drone','drone','speaker','dust','dust','dust'])spawn({k,x:R(30,W-30)});G.total+=6;Z.ding()}else for(let i=0;i<9;i++)shot('ice',e.x,e.y,a0+(i-4)*.32,150,9,{foe:1,ice:1,t:4})}}
      if(e.k==='mega'&&h.down<=0&&dist(h,e)<210){const q=dist(h,e)||1;h.x+=(e.x-h.x)/q*55*dt;h.y+=(e.y-h.y)/q*55*dt}}
    let nx=e.x+(ux*v+e.vx)*dt,ny=e.y+(uy*v+e.vy)*dt;if(v>1)e.dir+=(Math.atan2(ux,uy)-e.dir)*Math.min(1,dt*8);
    if(!f.fly&&!e.under)G.plots.forEach((p,i)=>{if(p?.k!=='fence')return;const q=plotXY(i);if(Math.abs(nx-q.x)<43+e.r*.4&&Math.abs(ny-q.y)<10+e.r*.7){if(e.y<q.y&&ny>e.y)ny=e.y;if(e.k==='mower'||f.boss){if(e.bt<=0){e.bt=.4;hitFence(i,e.ch>0?60:22)}}else if(e.bt<=0){e.bt=.8;e.k==='fryer'?kill(e):hitFence(i,f.bite)}}});
    if(e.dead)continue;e.x=clamp(nx,e.r*.6,W-e.r*.6);e.y=ny;e.in=0;
    if(e.y>=ty-3){e.y=ty;e.ch=0;if(Math.abs(e.x-n.x)<n.w/2+8){if(G.boards[e.en]>0){if(e.k==='fryer')kill(e);else if(e.bt<=0){e.bt=.8;chew(e.en,f.bite*(e.el?1.5:1));e.vy=-30}}else if(e.k!=='toast'){crawl+=f.boss?2:1;e.y=HY-e.r*.4;e.in=1}}}
    if(h.down<=0&&!e.under&&f.touch&&e.tt<=0&&dist(e,h)<e.r+11){e.tt=.8;smack(f.touch)}
    if(e.k==='fryer'&&dist(e,h)<e.r+12&&h.down<=0&&!h.spin)kill(e)}
  for(let i=0;i<foes.length;i++)for(let j=i+1;j<foes.length;j++){const a=foes[i],b=foes[j];if(!a.f.fly!==!b.f.fly||a.under||b.under)continue;const x=b.x-a.x,y=b.y-a.y,m=(a.r+b.r)*.9,q=x*x+y*y;if(q<m*m&&q>.01){const d=Math.sqrt(q),p=(m-d)/d*.25;if(!a.f.boss){a.x-=x*p;a.y-=y*p}if(!b.f.boss){b.x+=x*p;b.y+=y*p}}}
  return crawl}
function updCats(dt){for(const c of cats){c.cd-=dt;let t=null,b=330;for(const e of foes)if(!e.under&&!e.f.fly&&e.y>HY-330){const q=dist(e,c)+(e.tgt===c||!e.tgt?0:60);if(q<b){b=q;t=e}}const g=t||{x:300-c.i*70,y:HY-24},d=dist(g,c)||1;c.run=d>(t?t.r+8:6);if(c.run){c.x+=(g.x-c.x)/d*230*dt;c.y+=(g.y-c.y)/d*230*dt;c.dir=Math.atan2(g.x-c.x,g.y-c.y)}else if(t&&c.cd<=0){c.cd=.65;c.hop=.25;SRC='Guard Cat';hurt(t,(9+stage()*.8)*lv('cat'),(t.x-c.x)*5,-110)}c.hop=(c.hop||0)-dt}}
function updFx(dt){for(const f of fx){f.t-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.h+=f.vh*dt;f.vx*=1-Math.min(1,3*dt);f.vy*=1-Math.min(1,3*dt)}for(const m of marks)m.t-=dt;for(const n of nums){n.t-=dt;n.h+=42*dt}
  for(const d of dead){d.t-=dt;if(d.boss){d.rx=Math.min(.5,d.rx+dt*.4);if(R()<dt*14){const q={x:d.x+R(-d.r,d.r),y:d.y+R(-d.r*.6,d.r*.6)};fx.push({...q,h:R(10,70),s:R(14,26),c:'fire',vx:0,vy:0,vh:20,t:.3,T:.3});puff(q.x,q.y,R(20,70),R(9,15),'#6d6560',1,.8);Z.boom()}}else{d.x+=d.vx*dt;d.y+=d.vy*dt;d.h+=d.vh*dt;d.vh-=620*dt;d.rx+=d.w*dt;d.ry+=d.w2*dt;if(d.h<0){d.h=0;d.vh*=-.4}}
    if(d.t<=0){for(let i=0;i<(d.boss?26:3);i++)puff(d.x+R(-d.r,d.r)*.7,d.y+R(-d.r,d.r)*.5,d.h+R(4,d.r*1.5),d.boss?R(12,26):R(5,9),d.boss?pick(['#ffffff','#d8d2cb','#8a817a']):'#f4f1ea',d.boss?3:1,d.boss?.9:.38);if(d.boss){shake=20;for(let i=0;i<70;i++)bits.push({x:d.x,y:d.y,h:30,vx:R(-260,260),vy:R(-220,220),vh:R(120,420),t:R(.7,1.400),c:pick(['#dfe3ea','#ffb81f','#ff6a55','#3a4050']),s:R(4,10)});fx.push({x:d.x,y:d.y,h:30,s:95,c:'fire',vx:0,vy:0,vh:0,t:.5,T:.5});marks.push({x:d.x,y:d.y,r:70,t:14})}}}
  const L=a=>a.filter(o=>o.t>0);fx=L(fx);dead=L(dead);marks=L(marks).slice(-24);nums=L(nums)}
/* The end: they pour in and make themselves at home. */
function updBreach(dt){T+=dt;breachT-=dt;const h=hero;h.down=1;h.mv=0;for(const e of foes){e.ph+=dt*8;e.fl=0;e.st=0;e.ch=0;e.under=0;const n=ENT[e.en];if(!e.goal)e.goal={x:pick([70,195,320])+R(-42,42),y:HY+R(40,190)};const t=e.y<HY-8&&Math.abs(e.x-n.x)>14?{x:n.x,y:HY-14}:e.y<HY+22?{x:n.x,y:HY+30}:e.goal,d=dist(t,e)||1,v=e.f.boss?110:230;if(d>5){e.x+=(t.x-e.x)/d*v*dt;e.y+=(t.y-e.y)/d*v*dt;e.dir=Math.atan2(t.x-e.x,t.y-e.y)}else{e.dir+=dt*3;if(R()<dt)e.goal=null}}
  for(const b of bits){b.t-=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.h=Math.max(1,b.h+b.vh*dt);b.vh-=520*dt}bits=bits.filter(b=>b.t>0);updFx(dt);if(R()<dt*7)fx.push({x:R(30,360),y:HY+R(30,170),h:20,s:R(10,20),c:R()<.5?'fire':'#8a817a',vx:0,vy:0,vh:30,t:.5,T:.5});rings=[];nums=[];pops=[]}
function update(dt){T+=dt;const h=hero;updHero(dt);updBuilds(dt);
  if(mode==='play'){G.t+=dt;while(G.q.length&&G.q[G.q.length-1].t<=G.t)spawn(G.q.pop());G.late=!G.q.length&&foes.length<4&&!foes.some(e=>e.f.boss);if((G.ct-=dt)<=0)G.combo=0;
    if(!demo&&(G.pod-=dt)<=0&&stage()>2){G.pod=R(22,34);const u={k:pick(Object.keys(POWER)),x:R(50,W-50),y:R(HY-260,HY-70),t:12,fall:1};ups.push(u)}}
  const crawl=updFoes(dt);updCats(dt);
  for(const s of shots){s.t-=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;if(s.foe){if(h.down<=0&&dist(s,h)<17){s.t=0;smack(s.d);if(s.ice)h.ice=1.800}else if(s.y>HY-6){const i=ENT.findIndex(n=>Math.abs(n.x-s.x)<n.w/2);if(i>=0)chew(i,s.d);s.t=0}}
    else for(const e of foes)if(!e.dead&&!e.under&&e!==s.last&&dist(s,e)<e.r+9){SRC=s.src||(s.ret||s.k==='slice'?'Returned toast':'Rebounds');hurt(e,s.d,s.vx*.3,s.vy*.3);if(s.ret)bang(s.x,s.y,44,12*s.ret,.02);if(s.boom)bang(s.x,s.y,38,10+G.tier*3,.02);s.last=e;if(s.b>0){s.b--;const t=foes.find(o=>!o.dead&&o!==e&&dist(o,e)<160),a=t?Math.atan2(t.y-e.y,t.x-e.x):R(TAU);s.vx=Math.cos(a)*340;s.vy=Math.sin(a)*340}else s.t=0;break}
    if(s.x<-20||s.x>W+20||s.y<-40||s.y>HY+4)s.t=0}
  for(const b of booms)b.t-=dt;const go=booms.filter(b=>b.t<=0);booms=booms.filter(b=>b.t>0);go.forEach(boom);
  for(const l of loot){l.t+=dt;const q=dist(l,h)||1;if(l.pull||l.t>.25&&q<85){const v=l.pull?620:320;l.x+=(h.x-l.x)/q*v*dt;l.y+=(h.y-l.y)/q*v*dt;if(q<18){G.scrap+=l.v;l.v=0;Z.get()}}}
  for(const u of ups){u.t-=dt;if(u.fall>0)u.fall-=dt*.8;else if(dist(u,h)<26&&h.down<=0){u.t=0;powerUp(u.k)}}
  for(const b of bits){b.t-=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.h+=b.vh*dt;if(b.g!==0){b.vh-=520*dt;if(b.h<1){b.h=1;b.vh*=-.4;b.vx*=.6;b.vy*=.6}}}
  for(const p of pops){p.t-=dt;p.h+=26*dt}for(const p of puds)p.t-=dt;for(const a of arcs)a.t-=dt;for(const r of rings)r.t+=dt*3;updFx(dt);
  const live=a=>a.filter(o=>o.t>0);foes=foes.filter(e=>!e.dead);shots=live(shots);bits=live(bits).slice(-240);pops=live(pops).slice(-12);puds=live(puds).slice(-16);arcs=live(arcs);ups=live(ups);rings=rings.filter(r=>r.t<1);loot=loot.filter(l=>l.v);
  if(crawl){G.breach+=dt*Math.min(2,.75+crawl*.25)/4.500;Z.alarm()}else G.breach=Math.max(0,G.breach-dt*.5);
  if(mode==='play'){if(G.breach>=1)return finish(false);if(!G.q.length&&!foes.length&&!booms.length&&!dead.some(d=>d.boss))endWave()}}

/* ---------- Choices between waves ---------- */
function offers(){const rnd=G.day?seeded(hash(G.day+'b'+G.w+'r'+G.rolled)):Math.random,out=[];
  const fu=Object.keys(FUSE).filter(k=>!G.f[k]&&FUSE[k].of.every(b=>lv(b)>1));if(fu.length)out.push('*'+fu[0]);
  const partner=k=>Object.keys(BOONS).some(o=>lv(o)&&((BOONS[o].w||[]).includes(k)||(BOONS[k].w||[]).includes(o)))||Object.values(FUSE).some(f=>f.of.includes(k)&&f.of.some(o=>o!==k&&lv(o)));
  const pool=Object.keys(BOONS).filter(k=>lv(k)<3);while(out.length<3&&pool.length){const w=pool.map(k=>lv(k)?2.500:partner(k)?2.2:1);let r=rnd()*w.reduce((a,b)=>a+b);const i=w.findIndex(v=>(r-=v)<=0);out.push(pool.splice(Math.max(0,i),1)[0])}
  return out}
function take(k){if(!k)G.scrap+=40;else if(k[0]==='*'){G.f[k.slice(1)]=1;chore('fuse')}else G.b[k]=lv(k)+1;Z.buy();mode='prep';hero.x=195;hero.y=HY-44;hero.down=0;hero.hp=hpMax();puds=[];ups=[];cats=[];store();prepUI();show()}
const fixCost=()=>Math.ceil(G.boards.reduce((a,b)=>a+G.bmax-b,0)/9+G.plots.reduce((a,p)=>a+(p?.k==='fence'?fenceHp(p.l)-p.hp:0),0)/9),tierCost=()=>25+G.tier*24,reinCost=()=>30+G.rein*20;
function buy(u){const s=G.scrap;
  if(u==='fix'){const c=fixCost();if(!c||s<1)return;const k=Math.min(1,s/c);G.boards=G.boards.map(b=>b+(G.bmax-b)*k);G.plots.forEach(p=>{if(p?.k==='fence')p.hp+=(fenceHp(p.l)-p.hp)*k});G.scrap=Math.max(0,s-c)}
  else if(u==='tier'){if(G.tier>4)return;if(s<tierCost())return say('Not enough scrap');G.scrap-=tierCost();G.tier++;say(TIERS[G.tier]+' '+wp().n.toLowerCase(),'Hits harder')}
  else{if(s<reinCost())return say('Not enough scrap');G.scrap-=reinCost();G.rein++;G.bmax+=40;G.boards=G.boards.map(b=>b+40)}
  Z.buy();store();prepUI()}
const buildCost=(i,k=tool)=>{const p=G.plots[i];return price(TOOLS[k].c)*(p?.k===k?p.l+1:1)};
function build(i){const p=G.plots[i],c=buildCost(i);
  if(p?.k===tool&&p.l>2)return say('Already maxed');
  const back=p&&p.k!==tool?Math.floor(price(TOOLS[p.k].c)*p.l*(p.w===G.w?1:.5)):0;if(G.scrap+back<c)return say('Not enough scrap');G.scrap+=back-c;
  if(p?.k===tool){p.l++;p.w=0;if(p.k==='fence')p.hp=fenceHp(p.l);say(TOOLS[tool].n+' level '+p.l)}else G.plots[i]={k:tool,l:1,hp:60,w:G.w};G.plots[i].pop=1;const q0=plotXY(i);for(let n=0;n<7;n++)puff(q0.x+R(-30,30),q0.y+R(-10,14),3,R(5,9),'#efe3c4',1,.5);
  chore('build');Z.buy();store();prepUI()}
