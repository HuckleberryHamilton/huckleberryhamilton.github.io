/* Farvoid VII: sound. Loaded after the game is up, silent until the player has touched the screen.
   It never changes the game. frame(dt) looks at what this screen shows and plays what changed, so a co-op guest hears the same station as the host.
   Three recordings of every sound: clean (the station), freighter (gritty: old places, a quarter without power, raider ships) and helmet (your suit is on).
   Each is one file in sfx/, all its mp3s laid end to end. The index below says where each one starts. Made with /mnt/project-files/farvoid-vii/sound/scripts. */
window.FV_SOUND=G=>{'use strict';
const V=1,NAMES='alarm blaster1 blaster2 blaster3 breach breach_door breach_wind button crate1 crate2 dash1 dash2 door_close1 door_close2 door_open1 door_open2 flyer_dock flyer_engine flyer_gun1 flyer_gun2 flyer_gun3 flyer_launch groan1 groan2 groan3 hit_metal1 hit_metal2 hit_metal3 hit_skitter1 hit_skitter2 hit_skitter3 hull hurt1 hurt2 phaser1 phaser2 phaser3 power_down power_up raider_gun1 raider_gun2 raider_gun3 rail1 rail2 repair1 repair2 repair3 repair_done salvage1 salvage2 salvage3 scatter1 scatter2 scatter3 skitter_bite1 skitter_bite2 skitter_die1 skitter_die2 skitter_run1 skitter_run2 skitter_run3 skitter_run4 skitter_scream1 skitter_scream2 skitter_scream3 step1 step2 step3 step4 step5 step_suit1 step_suit2 step_suit3 step_suit4 suit_breath suit_off suit_on weld'.split(' '),SIZES={freighter:'19053 4834 5093 5120 26599 12277 42766 3611 4496 4705 4702 4754 7980 7824 8476 8528 17140 46015 4183 4287 4183 21213 15751 13879 20405 4603 5280 4890 4731 4573 4573 79737 4260 4312 4651 4783 4835 12486 11697 5717 5327 5483 10554 10709 10856 11691 12028 8372 6503 6189 6058 5484 5614 5796 4963 4859 11577 11655 13463 13176 13618 13592 9209 7698 10225 3820 3924 3872 3768 3976 3688 4078 3922 4001 44323 9307 19660 44632',clean:'21210 3638 3664 3846 30172 13271 44195 2545 4681 4394 3872 3899 9447 7907 8479 8295 17955 51060 2805 3065 2805 25090 18749 15761 24124 3799 4738 4424 3666 3379 3640 87459 3534 3640 3457 3509 3457 13714 11307 5146 5145 5198 10373 10166 10783 11693 11435 9518 5567 5150 5228 5042 5095 5095 3690 3613 11687 11717 13209 13156 13234 13205 7964 6662 9610 2884 2624 2963 2624 2911 3248 3378 3351 3378 47755 9596 21609 50289',helmet:'17648 3377 3377 3611 25195 11854 41596 1894 4080 3923 3089 3220 6602 6784 7485 7382 15786 43208 2284 2311 2284 18534 15179 11695 17753 2753 3483 3223 2908 2831 2961 76513 2960 3116 3013 3092 3040 10998 10449 4859 4832 4832 9722 9514 8538 9270 9214 7719 4366 4131 3976 4574 4652 4626 3092 3039 9124 9357 9794 9949 9768 9741 6940 5484 8086 2181 2234 2260 2077 2494 2856 2960 3168 2934 39773 8501 17319 33938'};      // raise V when a file in sfx/ changes
const LOOPS={hull:16,breach_wind:8,alarm:3,weld:4,suit_breath:8,flyer_engine:8},PAD=.12;
const MIX={cap:18,capLow:12,near:6,far:34,wall:.6,alarmFull:9,alarmLow:.3,cross:.14,groan:[28,80],mine:1,friend:.7,crew:.3};      // taste calls
// how close together the same sound may start again, and how far it carries. The rest: .05 s and MIX.far
const GAP={hit_metal:.04,blaster:.03,skitter_run:.13,skitter_scream:1.6,repair_done:.8,salvage:.3,crate:.12,groan:4,button:.05,power_down:.8,power_up:.8,hurt:.2,breach:.5,suit_on:.5,suit_off:.5},REACH={breach:120,flyer_launch:60,flyer_dock:60,breach_door:55,groan:200,power_down:70,power_up:70,skitter_scream:45,rail:45,raider_gun:40};
const files={};NAMES.forEach((n,i)=>{const k=n.replace(/\d+$/,'');(files[k]??=[]).push(i)});
const at={};for(const s in SIZES){let o=0;at[s]=SIZES[s].split(' ').map(v=>{const q=[o,o+=+v];return q})}
const keep=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},read=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const c01=v=>Math.max(0,Math.min(1,v)),rnd=(a,b)=>a+Math.random()*(b-a),hyp=Math.hypot;
let on=read('farvoid-sound')!=='off',vol=read('farvoid-volume')===null?.8:c01(+read('farvoid-volume')||0);
/* ---- the files: fetched when first wanted, two of the three kept unpacked ---- */
const sets={};let A=null,out=null,squash=null,touched=false,now=0;
const decode=b=>new Promise((ok,no)=>{const p=A.decodeAudioData(b,ok,no);p?.then?.(ok,no)});
function want(s){const q=sets[s]??={s,raw:null,buf:null,busy:false,tries:0,wait:0,used:0};q.used=now;if(q.buf||q.busy||!A||now<q.wait)return q;q.busy=true;
  (async()=>{try{q.raw??=await fetch(G.base+'sfx/'+s+'.mp3?v='+V).then(r=>{if(!r.ok)throw new Error('sound '+r.status);return r.arrayBuffer()});if(q.raw.byteLength!==at[s].at(-1)[1])throw new Error('sound file is another size');
      const buf=[],order=[...NAMES.keys()].sort((a,b)=>(NAMES[b]==='hull')-(NAMES[a]==='hull')),work=async()=>{while(order.length){const i=order.shift();buf[i]=await decode(q.raw.slice(...at[s][i]))}};
      await Promise.all([work(),work(),work()]);q.buf=buf;const L=Object.values(sets).filter(o=>o.buf&&o!==q).sort((a,b)=>a.used-b.used);if(L.length>1&&L[0].s!==style)L[0].buf=null}
    catch(e){q.raw=null;q.wait=now+6*++q.tries;if(q.tries<2)console.warn(e)}q.busy=false})();return q}
// the wanted recording, or while it is still on its way another one that is here
const have=s=>{const q=want(s);if(q.buf)return q;return Object.values(sets).filter(o=>o.buf).sort((a,b)=>b.used-a.used)[0]||null};
const loud=()=>Math.pow(vol,1.5)*1.15;
function start(){touched=true;if(!on||vol<=0)return;try{if(!A){const X=window.AudioContext||window.webkitAudioContext;if(!X)return;try{if(navigator.audioSession)navigator.audioSession.type='ambient'}catch(e){}      // the player's own music keeps playing
      A=new X({latencyHint:'interactive'});squash=A.createDynamicsCompressor();squash.threshold.value=-14;squash.knee.value=8;squash.ratio.value=6;squash.attack.value=.004;squash.release.value=.18;out=A.createGain();out.gain.value=loud();squash.connect(out);out.connect(A.destination)}
    if(A.state!=='running'&&!document.hidden)A.resume?.()?.catch?.(()=>{})}catch(e){A=null}}
for(const e of['pointerup','touchend','click','keydown'])addEventListener(e,start,{capture:true,passive:true});
if(navigator.userActivation?.hasBeenActive)start();
document.addEventListener('visibilitychange',()=>{if(!A)return;if(document.hidden)A.suspend?.()?.catch?.(()=>{});else if(on&&touched)A.resume?.()?.catch?.(()=>{})});
/* ---- playing ---- */
const voices=[],last={},log=[];let style='clean',ear=[0,0],right=[1,0],mute=1;
const pan=(x,z)=>x===undefined?0:Math.max(-.75,Math.min(.75,((x-ear[0])*right[0]+(z-ear[1])*right[1])/11));
function level(x,z,reach){if(x===undefined)return 1;if(!G.same(x,G.me.x))return 0;const d=hyp(x-ear[0],z-ear[1]);if(d>reach)return 0;const n=MIX.near*Math.max(1,reach/MIX.far),f=1/(1+(d/n)**2)*Math.min(1,(reach-d)/(reach*.25));return d<2||G.sight(ear[0],ear[1],x,z)?f:f*MIX.wall}
// play one sound. x and z are world metres, left out = in your own ears. o: gain, rate, reach (metres), grit (always the gritty recording, unless your helmet is on), low (goes first when it gets crowded)
function play(n,x,z,o={}){const L=files[n];if(!L||LOOPS[n]||!A||!on||A.state!=='running')return false;const t=now,k=n+(o.key||'');if(t-(last[k]??-9)<(o.gap??GAP[n]??.05))return false;
  const g=(o.gain??1)*level(x,z,o.reach||REACH[n]||MIX.far)*mute;if(!(g>.02))return false;const S=have(o.grit&&style!=='helmet'?'freighter':o.style||style);if(!S)return false;
  const cap=G.low()?MIX.capLow:MIX.cap,w=g*(o.low?.4:1);if(voices.length>=cap){let q=voices[0];for(const v of voices)if(v.w<q.w)q=v;if(q.w>=w)return false;end(q)}
  last[k]=t;let i=L[Math.random()*L.length|0];if(L.length>1&&i===last['#'+n])i=L[(L.indexOf(i)+1)%L.length];last['#'+n]=i;const b=S.buf[i];if(!b)return false;
  const s=A.createBufferSource(),v=A.createGain(),p=pan(x,z);s.buffer=b;s.playbackRate.value=(o.rate||1)*(o.still?1:rnd(.965,1.035));v.gain.value=g;s.connect(v);let e=v;if(p&&A.createStereoPanner){e=A.createStereoPanner();e.pan.value=p;v.connect(e)}e.connect(squash);
  const q={s,v,e,w,n};voices.push(q);s.onended=()=>{const i=voices.indexOf(q);if(i>=0)voices.splice(i,1);try{e.disconnect()}catch(_){}};s.start();if(G.test){log.push([+t.toFixed(2),n,S.s,+g.toFixed(2)]);if(log.length>400)log.shift()}return true}
function end(q){const i=voices.indexOf(q);if(i>=0)voices.splice(i,1);try{q.v.gain.setTargetAtTime(0,A.currentTime,.012);q.s.stop(A.currentTime+.06)}catch(e){}}
// a loop sounds while something asks for it every frame. When the recording changes the new one fades in while the old one fades out, from the same place in the loop
const loops=new Map;
function loop(key,n,gain,x,z,o={}){if(!LOOPS[n])return;const g=gain*level(x,z,o.reach||REACH[n]||MIX.far);let q=loops.get(key);if(!q){if(!(g>.01))return;loops.set(key,q={n,on:[]})}if(g>(q.ask?q.g:0)||!q.ask){q.g=g;q.p=pan(x,z);q.r=o.rate||1;q.grit=o.grit}q.ask=true}
function runLoops(){const t=A.currentTime;for(const[key,q]of loops){const S=q.ask&&q.g>.01?have(q.grit&&style!=='helmet'?'freighter':style):null,b=S?.buf[files[q.n][0]];
    if(b&&!q.on.some(v=>v.set===S.s&&!v.off)){const s=A.createBufferSource(),v=A.createGain(),p=A.createStereoPanner?A.createStereoPanner():null,len=LOOPS[q.n];s.buffer=b;s.loop=true;s.loopStart=PAD;s.loopEnd=PAD+len;v.gain.value=0;s.connect(v);if(p){v.connect(p);p.connect(squash)}else v.connect(squash);s.start(t,PAD+(t%len));q.on.push({set:S.s,s,v,p,g:0,r:1,off:0})}
    for(let i=q.on.length;i--;){const v=q.on[i],w=b&&v.set===S.s&&!v.off?q.g*mute:0;if(Math.abs(w-v.g)>.008||(w===0&&v.g>0)){v.g=w;v.v.gain.setTargetAtTime(w,t,MIX.cross)}
      if(w>0){if(Math.abs(q.r-v.r)>.004){v.r=q.r;v.s.playbackRate.setTargetAtTime(q.r,t,.12)}if(v.p&&Math.abs((v.pan||0)-q.p)>.02){v.pan=q.p;v.p.pan.setTargetAtTime(q.p,t,.1)}}
      else if(!v.off){v.off=1;try{v.s.stop(t+MIX.cross*6)}catch(e){}const n=v.p||v.v;v.s.onended=()=>{try{n.disconnect()}catch(_){}};q.on.splice(i,1)}}
    if(!q.ask&&!q.on.length)loops.delete(key);q.ask=false}}
/* ---- the game's own flashes: every shot and every hit, on the host and on a guest ---- */
const GUN={'#8ff0dd':'blaster','#ffd27a':'scatter','#ffb0e0':'rail','#ffe08a':'phaser'};
function gun(k,x,z,col){col=String(col).toLowerCase();if(k===1)return play('rail',x,z);if(k===2)return play('flyer_gun',x,z,{gain:.8});if(k===3)return play('rail',x,z,{gain:.9,rate:.72,reach:90,key:'c'});if(k===4)return play('raider_gun',x,z,{rate:.62,reach:90,grit:1,key:'s'});
  if(col==='#ff5a46')return play('raider_gun',x,z,{grit:1,gain:.85});if(col==='#9fd0ff')return play('blaster',x,z,{gain:.7,rate:.9,key:'g'});if(GUN[col])return play(GUN[col],x,z);return play('phaser',x,z,{gain:.8,rate:.7,key:'a'})}
function hit(k,x,z,col,size=1){col=String(col).toLowerCase();if(k===0)return play('hit_metal',x,z,{gain:.6,low:1});if(k===2)return play('hit_metal',x,z,{rate:.7,reach:80});if(k===4)return play('hit_metal',x,z,{gain:.5,rate:.6,low:1});if(k===5)return play('breach',x,z,{gain:.3*Math.min(1.6,size),rate:1.35,key:'r',gap:.12});
  if(k===3)return col==='#7dff6a'?play('skitter_die',x,z,{rate:.55,reach:60}):play('breach',x,z,{gain:.7,rate:1.1,key:'w'});
  if(col==='#b6ff5a')return play('skitter_bite',x,z);if(col==='#d8ff5a')return play('skitter_bite',x,z,{rate:.62});if(col==='#9dff6a')return play('hit_skitter',x,z,{rate:.7});
  for(const a of G.people){const d=hyp(a.x-x,a.z-z);if(d<1.1&&!a.hidden){if(G.player(a))return;if(G.alien(a.role))return play('hit_skitter',x,z,{rate:a.role==='lurcher'?.72:1})}}
  return play('hurt',x,z,{gain:.6,rate:.92,key:'n'})}
/* ---- everything else is noticed: w(key,value,f) calls f(before) when a value differs from the last look. The first look is silent ---- */
let seen=new Map,body=new WeakMap,quiet=.6,slow=0,red=0,groan=rnd(12,30),was='',shook=0;
const w=(k,v,f)=>{const o=seen.get(k);if(o===v)return;const first=!seen.has(k);seen.set(k,v);if(!first&&quiet<=0)f(o)};
const forget=()=>{seen=new Map;body=new WeakMap;quiet=.6};
const mineOf=a=>a===G.me?MIX.mine:G.player(a)?MIX.friend:a.role==='raider'?.6:MIX.crew;
// feet, claws and suits: every frame, so a step falls when the foot does
function walker(a,dt){const P=G.player(a),bug=G.alien(a.role);let b=body.get(a);if(!b){b={ph:-1,run:rnd(0,.12),dash:0,sw:a.swap||0,hits:a.hits||0,dead:!!bug&&a.down>0,nap:!!a.nap,part:0};body.set(a,b);if(bug&&quiet<=0&&!a.nap&&!a.hidden&&!b.dead)play('skitter_scream',a.x,a.z,{gain:.8,rate:bug.rate});return}
  if(P){const s=a.swap||0;if(s>0&&!(b.sw>0))play(a.suited?'suit_off':'suit_on',a.x,a.z,{gain:mineOf(a)});b.sw=s;if((a.hits||0)>b.hits&&quiet<=0)play('hurt',a.x,a.z,{gain:mineOf(a),key:a===G.me?'me':'p'});b.hits=a.hits||0;const d=a.dashT>0;if(d&&!b.dash)play('dash',a.x,a.z,{gain:mineOf(a)*1.2});b.dash=d;
    const p=G.part(a);if(p>0){if((b.fx=(b.fx||0)-dt)<=0){b.fx=1.05;play('repair',a.x,a.z,{gain:mineOf(a)})}}else{if(b.part>.88&&quiet<=0)play('repair_done',a.x,a.z,{gain:mineOf(a)});b.fx=0}b.part=p}
  if(bug){const dead=a.down>0&&a.pose==='lie';if(dead&&!b.dead)play('skitter_die',a.x,a.z,{rate:bug.rate});b.dead=dead;if(b.nap&&!a.nap&&!dead)play('skitter_scream',a.x,a.z,{rate:bug.rate});b.nap=!!a.nap;
    if(a.going&&!dead&&!a.nap&&!a.hidden&&(b.run-=dt)<=0){b.run=rnd(.5,.8)/bug.rate;play('skitter_run',a.x,a.z,{gain:bug.gain,rate:bug.rate,low:1})}return}
  const ph=Math.floor(a.step/Math.PI+.5);if(ph!==b.ph){const go=b.ph>=0&&a.amt>.45&&a.going&&!a.hidden&&!a.fly&&!a.drift&&!(a.y>.4)&&!a.seated;b.ph=ph;if(go){const suit=P?a.suited:a.role==='raider';play(suit?'step_suit':'step',a.x,a.z,{gain:mineOf(a)*(a.creep?.3:1)*(suit&&a!==G.me?.8:1),key:a===G.me?'me':'',low:a!==G.me,reach:a===G.me?0:16,gap:a===G.me?.08:.05})}}}
// where you are decides the recording
function place(){const me=G.me;if(me.suited||me.fly)return'helmet';const p=G.page(me.x);if(p===2)return G.tripSound()==='clean'?'clean':'freighter';if(p===1)return'freighter';return G.dark(me.x,me.z)?'freighter':'clean'}
function look(){const me=G.me;w('guest',G.guest(),forget);
  G.filters.forEach((f,i)=>w('f'+i,f.bad||'',o=>{const[x,z]=[f.x,f.z];if(f.bad==='power')play('power_down',x,z);else if(f.bad)play('power_down',x,z,{gain:.6,rate:1.2});else{play('repair_done',x,z);if(o==='power')play('power_up',x,z)}}));
  G.berths.forEach((b,i)=>{w('b'+i,b.want?1:0,()=>play(b.want?'door_open':'door_close',b.x,b.z,{rate:.9,reach:40}));w('br'+i,!!b.broken,()=>b.broken?play('breach',b.x,b.z,{gain:.35,rate:1.2,key:'b'}):play('repair_done',b.x,b.z))});
  for(const s of G.ships)w('s'+s.id,s.state,o=>{const g={rate:.8,reach:70,grit:s.foe};if(s.state==='open'||s.state==='docked'&&o==='in')play('flyer_dock',s.b.x,s.b.z,g);else if(s.state==='out')play('flyer_launch',s.b.x,s.b.z,g)});
  G.flyers.forEach((f,i)=>{w('y'+i,f.state,o=>{if(f.state==='launch')play('flyer_launch',f.x,f.z);else if(o==='fly'&&f.state!=='launch')play('flyer_dock',f.x,f.z)});w('yb'+i,!!f.broken,()=>{if(!f.broken)play('repair_done',f.x,f.z)})});
  const B=G.breach();w('B',B?B.state:'',o=>{if(!B)return play('repair_done',me.x,me.z);const h=B.bay.hole;if(B.state==='open')play('breach',h.x,h.z);else if(B.state==='sealed')for(const d of B.bay.doors)play('breach_door',d.out[0],d.out[1],{gap:0,gain:.8})});
  const E=G.egg();w('E',E?E.st:'',()=>{if(!E)return;const[x,z]=E.at;if(E.st==='latch'){play('breach',x,z,{gain:.5,rate:.7,key:'e'});play('groan',x,z,{gap:0})}else if(E.st==='open'){play('breach',x,z,{gain:.6,rate:1.1,key:'e'});play('skitter_scream',x,z,{rate:.7})}else if(E.st==='plate')play('repair_done',x,z)});
  w('lv',G.salvage()|0,o=>{if(G.salvage()>o&&!G.trip())play('salvage')});
  {const m=new Map;for(const b of G.boxes)m.set(b.id,b.by||null);const o=seen.get('boxes');if(o&&quiet<=0){for(const b of G.boxes){if(!o.has(b.id))continue;const a=o.get(b.id);if(a!==(b.by||null))play('crate',b.x,b.z,{rate:b.by?1.08:.94,gain:(b.by||a)&&mineOf(b.by||a)})}for(const[id,a]of o)if(a&&!m.has(id))play('crate',a.x,a.z,{rate:.94,gain:mineOf(a)})}seen.set('boxes',m)}
  const S=G.spot();if(S!==was){was=S;for(const k of[...seen.keys()])if(k[0]==='d'||k[0]==='L')seen.delete(k)}
  if(S){S.doors.forEach((D,i)=>w('d'+i,D.st>0,()=>D.hush||play(D.st>0?'door_close':'door_open',D.x,D.z)));S.lv.forEach((v,i)=>w('L'+i,v>.5,()=>play(v>.5?'power_down':'power_up',undefined,undefined,{gain:.7})));w('Lg',S.gone.length,o=>{if(S.gone.length>o)play('breach',undefined,undefined,{gain:.8,rate:.75})})}
  w('deck',G.deck(),()=>play('power_up'))}
function frame(dt){now+=dt;if(!A||!on||A.state!=='running'){seen.clear();quiet=.4;return}
  const me=G.me;quiet-=dt;ear=[me.x,me.z];right=[Math.sin(G.az()),-Math.cos(G.az())];
  const s=place();if(s!==style){style=s}want(style);if(now>8&&!G.saver&&sets[style]?.buf&&!sets.helmet)want('helmet');      // the suit is one tap away, so its recording is fetched early
  const m=me.out>0?.12:G.scene()?.3:1;mute+=(m-mute)*Math.min(1,dt*6);
  for(const a of G.people)if(G.same(a.x,me.x)&&(a===me||Math.abs(a.x-me.x)+Math.abs(a.z-me.z)<46))walker(a,dt);
  if((slow-=dt)<=0){slow=.07;look()}
  // the beds
  const pg=G.page(me.x),dark=!pg&&G.dark(me.x,me.z);loop('hull','hull',me.fly?.25:dark?.4:1);
  if(me.suited||me.fly)loop('breath','suit_breath',me.air<.35?1.5:.85,undefined,undefined,{rate:me.air<.35?1.28:1});
  const W=pg===2?G.wind():null,B=pg?null:G.breach();if(B?.state==='open')loop('wind','breach_wind',1.1,B.bay.hole.x,B.bay.hole.z,{reach:60});if(W?.state==='open')loop('wind','breach_wind',1.1,W.hole.x,W.hole.z,{reach:60});
  if(G.red()){red+=dt;loop('alarm','alarm',red<MIX.alarmFull?1:MIX.alarmLow)}else red=0;
  for(const p of G.players)if(p.patching||p.pose==='work'&&G.eggHole(p))loop('weld'+p.slot,'weld',mineOf(p),p.x,p.z);
  const E=G.egg();if(E?.st==='bore')loop('bore','weld',1.2,...E.at,{rate:.6,reach:40});
  for(const f of G.flyers)if(f.pilot)loop('fly'+f.id,'flyer_engine',f.pilot===me?.45+.55*c01(f.push||0):.6,f.pilot===me?undefined:f.x,f.pilot===me?undefined:f.z,{rate:.86+.3*c01(f.push||0)});
  // a rock landing on the hull shakes the screen. Now and then the old hull shifts by itself
  const k=G.shake();if(k-shook>.1&&!pg&&G.storm()==='on')play('hit_metal',undefined,undefined,{rate:.42,gain:Math.min(1,.5+k),reach:0,gap:.25,key:'k'})&&Math.random()<.5&&play('groan',undefined,undefined,{gain:.8});shook=k;
  if((groan-=dt)<=0){groan=rnd(...MIX.groan)*(pg===2?.6:1);play('groan',me.x+rnd(-9,9),me.z+rnd(-9,9),{rate:rnd(.88,1.1)})}
  runLoops()}
// the buttons
addEventListener('click',e=>{const b=e.target?.closest?.('button,a,[role=button]');if(b&&!b.closest('#kb')&&b.id!=='snd')play('button',undefined,undefined,{gain:.7})},{capture:true,passive:true});
function setOn(v){on=!!v;keep("farvoid-sound",on?"on":"off");if(on){if(touched)start()}else if(A){for(const q of[...voices])end(q);for(const[,q]of loops)for(const v of q.on)try{v.v.gain.setTargetAtTime(0,A.currentTime,.02);v.s.stop(A.currentTime+.15)}catch(e){}loops.clear();setTimeout(()=>{if(!on)A.suspend?.()?.catch?.(()=>{})},220)}return on}
function setVol(v){vol=c01(v);keep('farvoid-volume',vol.toFixed(2));if(out)out.gain.setTargetAtTime(loud(),A.currentTime,.03);if(vol>0&&on&&touched)start();return vol}
return{play,loop,gun,hit,frame,setOn,setVol,get on(){return on},get vol(){return vol},get style(){return style},names:Object.keys(files),
  look:()=>({state:A?A.state:'none',style,voices:voices.map(v=>v.n),loops:[...loops].map(([k,q])=>[k,q.g,q.on.map(v=>[v.set,v.g])]),sets:Object.values(sets).map(q=>[q.s,!!q.buf,q.busy]),mute,log})}};
