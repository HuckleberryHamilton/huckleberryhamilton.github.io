/* Orbital Guardian · train.js  (new in v4)
   Load order 11, after ui.js. The three training years before year 1 (one thing at a time, learned by doing it), the pointer
   that shows where to tap, the "Next" line that keeps suggesting one sensible thing to do, and the starting kit. */
/* ================= the pointer: a soft ring around whatever to tap next ================= */
let ptX=-1e4,ptFit=false,ptTarget=null,ptEl=null,ptUntil=0,tutCell=null;
const wide=()=>!$('menub').offsetParent;
/* where to tap to reach something inside the drawer, one step at a time */
function inDrawer(dr,sel){if(drOpen===dr)return sel;if(!wide()&&!drOpen)return'#menub';return`#etabs [data-dr=${dr}]`}
function point(sel,secs){ptTarget=sel;ptUntil=secs?performance.now()+secs*1000:0;ptEl=null}
/* called every frame: keeps the ring on its target even while panels redraw themselves */
function pointTick(){const hl=$('hl');if(ptUntil&&performance.now()>ptUntil){ptTarget=null;ptUntil=0;if(!S.train)tutCell=null}
 if(tutCell&&S.place&&!S.hand){const w=wdir(tutCell).multiplyScalar(R*1.03),v=w.clone().project(camera),on=w.clone().normalize().dot(camera.position.clone().sub(w).normalize())>.12;
  if(on&&v.z<1){const r=view.getBoundingClientRect(),x=(v.x+1)/2*r.width+r.left,y=(1-v.y)/2*r.height+r.top;hl.style.cssText=`display:block;left:${(x-22).toFixed(1)}px;top:${(y-22).toFixed(1)}px;width:44px;height:44px;border-radius:50%`}else{hl.style.display='none';if(!camGoal&&!drag)lookAt(wdir(tutCell))}return}
 if(!ptTarget||S.hand||S.ask){hl.style.display='none';return}
 const e=document.querySelector(ptTarget);if(!e||!e.getClientRects().length){hl.style.display='none';return}
 if(e!==ptEl){ptEl=e;const bx=e.closest('#drb,.ptabs,#thr');if(bx){const a=e.getBoundingClientRect(),b=bx.getBoundingClientRect();if(a.top<b.top||a.bottom>b.bottom-(S.train?120:0)||a.left<b.left||a.right>b.right)e.scrollIntoView({block:'center',inline:'center'})}}
 const r=e.getBoundingClientRect(),still=Math.abs(r.left-ptX)<2;ptX=r.left;if(!still||r.right>innerWidth+4||r.left<-4){hl.style.display='none';return} /* wait for a sliding panel to settle */
 hl.style.cssText=`display:block;left:${(r.left-5).toFixed(1)}px;top:${(r.top-5).toFixed(1)}px;width:${(r.width+10).toFixed(1)}px;height:${(r.height+10).toFixed(1)}px;border-radius:14px`}
/* ================= training =================
   S.train = {i: lesson index, ...}. Time runs from three years before year 1; nothing can end the run, and the ground is put
   back the way it was before the real first year starts. */
const bigCity=()=>S.cities.reduce((a,b)=>b.cell.pop>a.cell.pop?b:a,S.cities[0]);
const shieldSpot=dir=>{const l=cells.filter(c=>canPlace('shield',c));return l.length?l.reduce((a,b)=>b.dir.dot(dir)>a.dir.dot(dir)?b:a):null};
const grant=n=>{if(S.cr<n)S.cr=n};
/* a practice threat that only a burn can answer: nobody passes over it in time as things stand */
function drill(ki){const T=26,need=KINDS[ki][3];for(const p of S.pl)p.fuel=100;let b=null,bs=1e9;
 for(let k=0;k<160;k++){const c=pick(cells);if(!live(c)||!c.land||c.ice)continue;const h={id:-1,c,t:T,counter:need};if(S.pl.some(q=>armed(q,h)&&etaO(orbitOf(q),c.dir,T)!==null))continue;const r=planIntercept(h);if(!r||!r.cost||r.e>15||(need!=='rod'&&!r.fits))continue;const sc=r.cost+r.e*2;if(sc<bs){bs=sc;b=c}if(k>70&&b)break}
 if(!b){b=pick(cells.filter(c=>live(c)&&c.land))}
 spawnThr({ci:b.idx,ki,t:T,T,seen:true});const h=S.thr[S.thr.length-1];lookAt(wdir(h.c));threatStatus();refresh();return h.id}
const drillH=()=>S.thr.find(h=>h.id===S.train.h);
const near1=c=>{const ct=nearestCity(c.dir);return ct?ct.name:'the coast'};
/* lessons: y = training year, t = what Control says, go = set the scene, ok = finished?, at = what to tap */
const LESSONS=[
 {y:1,t:()=>'Morning, Guardian. That\'s Earth: eight billion people, and from today you look after them. Drag to look around.',go:t=>{t.yaw=yaw;t.pit=pitch;t.t0=performance.now()},ok:t=>Math.abs(yaw-t.yaw)+Math.abs(pitch-t.pit)>.5||performance.now()-t.t0>15000},
 {y:1,t:()=>'That\'s your platform, Sentinel #1. It fires by itself. I\'m dropping a practice rock on it. Just watch.',go:t=>practiceRock(t),ok:t=>{if(S.ast.includes(t.rock))return false;if(t.rock.hp>0){practiceRock(t);return false}return true},end:'Clean shot. You never have to aim.'},
 {y:1,t:()=>'Your job is where they fly. There\'s a riot down there, and #1 won\'t pass over it in time. Tap Plan.',go:t=>{t.h=drill(0);S.paused=true},ok:t=>!!(S.sel&&S.sel.draft),at:()=>'#thr [data-act=plan]'},
 {y:1,t:()=>'Orange is the new path. Nothing moves until you say so. Press Burn.',ok:t=>{const h=drillH();if(!h)return true;if(!S.sel||S.sel.draft)return false;if(h.st&&(h.st.cover||h.st.best&&h.st.best.e<h.t-1))return true;t.i--;return false},at:()=>sheetOpen?'[data-act=burn]':'[data-act=sheet]'},
 {y:1,t:()=>'Good burn. The ring on the riot is the time it has left. If the wait drags, 2× and 4× speed things up.',go:t=>{S.paused=false},ok:t=>!drillH(),fail:t=>t.missed===t.h?2:0,at:()=>'#s2',end:'Riot stopped. That\'s most of the job, right there.'},
 {y:2,t:()=>'One platform can\'t be everywhere. Open Build and launch a second Sentinel. This one\'s on us.',need:HULLS.sentinel.cost,go:t=>{S.speed=1},ok:()=>S.pl.length>=2,at:()=>inDrawer('build','#cmd [data-act=launch][data-a=sentinel]')},
 {y:2,t:()=>`Some of it will get through. Open Ground, take a Shield Generator, and set it down next to ${esc(t0City().name)}.`,need:BLD.shield.cost,go:t=>{if(wide()?drOpen&&drOpen!=='grnd':drOpen)openDr(drOpen);tutCell=shieldSpot(t0City().cell.dir)},ok:()=>S.blds.some(b=>b.k==='shield'),at:()=>S.place==='shield'?null:inDrawer('grnd','#grnd [data-act=place][data-a=shield]')},
 {y:2,t:()=>'Now watch what it does. Rock inbound.',go:t=>{tutCell=null;if(drOpen)openDr(drOpen);const b=S.blds.find(b=>b.k==='shield'),d=wdir(b.cell).applyAxisAngle(V(0,1,0),ROT*3.4);t.rock=addRock(d.clone().multiplyScalar(26),d.clone().multiplyScalar(-4.4),1);t.rock.drill=true;lookAt(d)},ok:t=>!S.ast.includes(t.rock),end:'That would have been a crater. A dome takes three hits, then recharges.'},
 {y:2,t:()=>'Next, a rogue AI. A rod stops it, but burns the land under it. Open Lab and research the EMP Projector, which doesn\'t.',need:MODS.emp.cost,ok:()=>S.unl.has('emp')||S.rq.some(r=>r.m==='emp'),at:()=>inDrawer('res','#res [data-act=res][data-a=emp]')},
 {y:2,t:()=>'Research takes time. I\'ve hurried this one along.',go:t=>{const r=S.rq.find(r=>r.m==='emp');if(r)r.T=r.t+2.5*resSpeed();if(drOpen)openDr(drOpen)},ok:()=>S.unl.has('emp')},
 {y:2,t:()=>S.sel===S.pl[1]?pickSlot<0?'Now fit it. Tap the Splitter on #2 to swap it out.':'And pick the EMP.':'Now fit it. Tap platform 2.',go:t=>{sheetOpen=true;if(S.sel===S.pl[1])S.sel=S.pl[0];pickSlot=-1},ok:()=>S.pl.some(p=>p.slots.includes('emp')),at:()=>!sheetOpen?'[data-act=sheet]':S.sel!==S.pl[1]?`#grip [data-act=sel][data-a="${S.pl[1].id}"]`:pickSlot<0?`[data-act=pick][data-a="${Math.max(0,S.sel.slots.indexOf('split'))}"]`:'[data-act=setmod][data-a=emp]',end:'That\'s how you change what a platform is for.'},
 {y:3,t:()=>{const h=drillH();return h&&S.paused?`A rogue AI just woke up near ${esc(near1(h.c))}. #2 can stop it clean. ${S.sel&&S.sel.draft?'Press Burn.':'Plan it.'}`:'On its way. A rod would stop this too, but it scorches the ground. The right tool leaves no scar.'},go:t=>{for(const p of S.pl)p.cd=p.cd.map(()=>0);t.h=drill(2);S.paused=true},ok:t=>{const h=drillH();if(!h)return true;const s=h.st,on=s&&(s.cover||s.best&&s.best.e<h.t-1)&&!(S.sel&&S.sel.draft);if(on&&S.paused&&!t.flew){t.flew=1;S.paused=false}return false},fail:t=>{t.flew=0;return t.missed===t.h?11:0},at:()=>!S.paused?null:S.sel&&S.sel.draft?(sheetOpen?'[data-act=burn]':'[data-act=sheet]'):'#thr [data-act=plan]',end:'Switched off, and not a mark on the ground.'},
 {y:3,t:()=>'Some trouble you see coming years ahead. Open Deep Watch and strike that shard while it\'s far out.',go:t=>{S.deep=[];spawnDeep('shard',9*YEAR,1)},need:DEEP.shard.strike,ok:()=>!S.deep.length,at:()=>drOpen==='deep'?'#deepl [data-act=strike]':'#deepb',end:'Far out, a strike rarely misses. Close in, it\'s a gamble.'},
 {y:3,t:()=>'Last thing: the council. Pick one.',go:t=>{if(drOpen)openDr(drOpen);t.card=1;firstHand()},ok:t=>t.card===2}];
const t0City=()=>S.train.city!=null&&S.cities.find(c=>c.id===S.train.city)||bigCity();
function practiceRock(t){const p=S.pl[0],T=3.6,o=orbitOf(p),a=orbitXYZ(1,o.inc,o.node,o.th+o.w*T),d=V(a[0],a[1],a[2]),sp=4;t.rock=addRock(d.clone().multiplyScalar(p.rf+7+sp*T),d.clone().multiplyScalar(-sp),1);lookAt(d)}
const inTrain=()=>!!S.train;
function startTraining(){S.train={i:-1,cs:cells.map(c=>c.s),pop:cells.map(c=>c.pop),city:bigCity().id,said:'',saidT:0};S.t=-3*YEAR;S.yearN=-3;for(const k of['ast_t','thr_t','alien_t','deep_t','dir_t'])S[k]=1e9;S.started=true;S.paused=false;nextLesson(0)}
function nextLesson(i){const t=S.train;t.i=i;t.rock=null;t.flew=0;const L=LESSONS[i];if(!L){endTraining(false);return}L.need&&grant(L.need);L.go&&L.go(t);tutUi()}
function trainTick(dt){if(S.t>-.5)S.t=-.5;const t=S.train;for(const h of S.thr)if(h.t<=dt*2)t.missed=h.id}
/* checked four times a second, also while paused */
function trainCheck(){const t=S.train;if(!t)return;const L=LESSONS[t.i];if(!L)return;if(L.need)grant(L.need);/* spending it on something else is fine: it's training */
 if(S.place&&S.place!=='shield')S.place=null;const i0=t.i,done=L.ok(t);
 if(t.i!==i0){const N=LESSONS[t.i];if(N.go&&!drillH())N.go(t)}
 else if(done){const back=L.fail?L.fail(t):0;if(back){t.missed=null;t.said='Missed it. That\'s what this is for. Again.';t.saidT=performance.now()+6000;nextLesson(back);return}
  if(L.end){t.said=L.end;t.saidT=performance.now()+6000}else t.said='';nextLesson(t.i+1);return}
 tutUi()}
function tutUi(){const t=S.train,L=t&&LESSONS[t.i];$('tut').classList.toggle('open',!!L);document.body.classList.toggle('training',!!t);if(!L){if(!ptUntil)point(null);return}
 const n=LESSONS.filter(x=>x.y===L.y),k=n.indexOf(L)+1;$('tk').innerHTML=`Training year ${L.y} of 3<i>${n.map((_,j)=>`<b class="${j<k?'on':''}"></b>`).join('')}</i>`;
 const pre=t.said&&performance.now()<t.saidT?t.said+' ':'';setHTML('tt',(pre?`<em>${esc(pre)}</em>`:'')+L.t());point(L.at?L.at():null)}
/* the council's first hand: three mild deals, dealt once at the end of training (or at the start if you skip it) */
CARDS.push(
 {id:'shift',f:'OC',first:1,n:'Night Shift',fl:'Double crews on every gun until things settle.',g:['All weapons reload 20% faster'],b:['Fuel refills 20% slower'],dur:4,mod:m=>{m.cd*=.8;m.fuel*=.8}},
 {id:'survey',f:'SD',first:1,n:'Sky Survey',fl:'Every observatory, one list.',g:['Deep strikes +20% success','All surface threats revealed instantly'],b:['Income −10%'],dur:4,mod:m=>{m.strike+=.2;m.reveal=true;m.income*=.9}},
 {id:'bonds',f:'EC',first:1,n:'War Bonds',fl:'They\'re buying the sky one coupon at a time.',g:['Income +25%'],b:['Surface threats strike 10% sooner'],dur:4,mod:m=>{m.income*=1.25;m.thr*=.9}});
function firstHand(){S.hand=['OC','SD','EC'].map(f=>({...CARDS.find(c=>c.first&&c.f===f)}));dealHand()}
/* year 1 starts the same way whether you trained or not: two platforms, a dome over the biggest city, and the EMP */
function kit(){while(S.pl.length<2)addPlat('sentinel',freeLayer(1),60*D2R);if(!S.blds.some(b=>b.k==='shield')){const c=shieldSpot(bigCity().cell.dir);if(c)placeBld('shield',c,true)}
 S.unl.add('emp');if(!S.pl.some(p=>p.slots.includes('emp'))){const p=S.pl[S.pl.length-1],i=p.slots.indexOf('split');if(i>=0){p.slots[i]='emp';buildMods(p)}}S.sel=S.pl[0]}
function endTraining(skipped){const t=S.train;S.hand=null;$('dirm').classList.remove('open');
 for(const h of S.thr.slice())rmThr(h);for(const a of S.ast.slice())rmAst(a);for(const m of S.mis.slice())rmMis(m);S.pend=[];S.deep=[];S.rq=[];
 cells.forEach((c,i)=>{if(c.s!==t.cs[i]){c.s=t.cs[i];updCell(c)}c.heat=0;setPop(c,t.pop[i])});calcIM();
 const cards=S.active,t0=S.t;S.train=null;tutCell=null;S.t=0;S.yearN=0;S.cr=140;S.speed=1;S.place=null;S.loss={};S.chron=[];S.ms={};S.popHist=[];S.hist={crude:0,lost:0,fail:0,frag:0,card:{}};
 for(const a of cards)a.until-=t0;for(const c of S.cities){c.born=c.up=0}if(drOpen)openDr(drOpen);
 Object.assign(S,{ast_t:6,thr_t:22,alien_t:100,deep_t:2.5*YEAR,dir_t:3*YEAR,yr0:{pop:S.popT,born:0,lost:0,up:[]}});chron('Took the chair. Two Sentinels on station, one dome on the ground.');S.ms.bshield=1;kit();for(const p of S.pl){p.hp=HULLS[p.hull].hp;p.fuel=100;p.draft=null;p.cd=p.cd.map(()=>0)}
 store.set('trained',true);point(null);tutUi();
 if(skipped&&!t.card){firstHand()}else yearOne()}
function yearOne(){bulletin('Control · Year 1','You have the sky',`That's the training. The practice craters are filled in. From here on, what lands stays, and mistakes have a way of coming back.<br><br>Hold for <b>fifty years</b>. I'll keep one suggestion on screen, in case you want it.`,'Start year one');refresh()}
/* ================= the "Next" line =================
   One sensible thing to do, in order of urgency. It's also what the test bot plays by, so it has to be good advice. */
const covBy=(k,dir)=>S.blds.some(b=>b.k===k&&b.cell.dir.dot(dir)>Math.cos(BLD[k].rad*.8));
let planMemo={};
function wants(){const yr=S.t/YEAR,o=[],guns=S.pl.filter(p=>p.kind!=='arr');
 /* things that can't wait */
 for(const h of S.thr.filter(h=>h.seen).sort((a,b)=>a.t-b.t)){const s=h.st||{};if(!s.scorch&&(s.cover||(s.best&&s.best.e<h.t-1)))continue;
  if(S.sel&&S.sel.draft&&S.sel.draft.tgt===h.id){if(draftCost(S.sel,S.sel.draft)<=S.sel.fuel){o.push({id:'burn',t:`Press Burn: #${S.sel.id} reaches the ${h.k} in time`,act:'burn',sel:'[data-act=burn]',now:1});break}continue}
  const m=planMemo[h.id];let r=m&&m.at>S.t-1?m.r:null;if(!m||m.at<=S.t-1){r=!!planIntercept(h,s.scorch);planMemo[h.id]={at:S.t,r}}if(r){o.push({id:'plan',t:s.scorch?`${h.k}: only a rod gets there, and it will scorch the land. Plan a clean burn`:`${h.k}: nobody gets there in time. Plan a burn`,act:'plan',a:h.id,sel:`#thr [data-act=plan][data-a="${h.id}"]`,now:1});break}}
 for(const p of S.pl)if(p.hp<=HULLS[p.hull].hp/2){o.push({id:'repair',t:`Repair #${p.id}`,c:repC(),act:'repair',p,sel:'[data-act=repair]'});break}
 const free=freeLayer(0)>=0;
 /* fit new tools: one platform in three for each clean counter, a lance or missiles in the sky slots */
 const fit=fitWant(guns,yr);if(fit)o.push(fit);
 if(S.power.short)o.push({id:'b:plant',t:'Some buildings have no power. Build a Fusion Plant',c:BLD.plant.cost,place:'plant',cell:()=>quietSpot()});
 const hk=S.tier>=3?'bastion':'sentinel';
 if(S.pl.length<fleetCap()&&free)o.push({id:'launch',t:`Launch ${hk==='bastion'?'a Bastion':S.pl.length?'another Sentinel':'a Sentinel'}`,c:lc(hk),act:'launch',a:hk,dr:'build',sel:`#cmd [data-act=launch][data-a=${hk}]`});
 const res=(m,why)=>{if(!S.unl.has(m)&&!S.rq.some(r=>r.m===m)&&S.rq.length<3)o.push({id:'res:'+m,t:`Research the ${MODS[m].n}${why?': '+why:''}`,c:resCost(m),act:'res',a:m,dr:'res',sel:`#res [data-act=res][data-a=${m}]`})};
 const tier=()=>o.push({id:'tier',t:`Command tier ${S.tier+1}: room for ${TIERCAP[S.tier]-TIERCAP[S.tier-1]} more platforms`,c:TIERCOST[S.tier],act:'tier',dr:'build',sel:'#cmd [data-act=tier]'});
 const big=S.deep.find(d=>d.type==='wand'||(d.type==='wake'&&S.plan!=='out'&&d.mass>wakeCore())),nr=S.deep.filter(d=>d.type!=='wand'&&d.type!=='wake').sort((a,b)=>a.eta-b.eta)[0];
 const strike=d=>o.push({id:'strike',t:`Strike the ${DEEP[d.type].n.replace('The ','')} while it's ${yrs(d.eta).toFixed(0)} years out`,c:strikeCost(d),act:'strike',a:d.id,dr:'deep',sel:`#deepl [data-act=strike][data-a="${d.id}"]`});
 if(S.tier<2)tier();
 if(yr>5)res('lance','it one-shots rocks and aliens');
 if(nr&&nr.type!=='shard'&&yrs(nr.eta)>1&&strikeP(nr)>=.55)strike(nr);
 if(yr>8.5)res('storm','Megastorms are coming');
 if(big&&(big.mass>2||yrs(big.eta)<3||big.type==='wake'))strike(big);
 if(S.tier<3&&yr>9)tier();
 if(yr>26&&S.act>=2)res('heal','it seals Rifts and regrows land');
 const T=S.cities.slice().sort((a,b)=>b.cell.pop-a.cell.pop).filter(c=>c.lvl>=3).slice(0,3+Math.floor(yr/8)),un=T.find(c=>!covBy('shield',c.cell.dir));
 if(yr>3&&un){if(S.power.make-S.power.use<BLD.shield.pw)o.push({id:'b:plant',t:'Build a Fusion Plant to power more shields',c:BLD.plant.cost,place:'plant',cell:()=>quietSpot()});else o.push({id:'b:shield',t:`${un.name} has no dome. Build a Shield Generator there`,c:BLD.shield.cost,place:'shield',cell:()=>shieldSpot(un.cell.dir)})}
 const sc=cells.filter(c=>c.s===1||c.s===2).length;if(sc>=rbN())o.push({id:'rebuild',t:'Rebuild scarred land',c:Math.round(90*S.mod.rebuild),act:'rebuild',dr:'proj',sel:'#proj [data-act=rebuild]'});
 if(yr>12)res('missile','they shred alien flocks');
 if(S.tier<5&&yr>14)tier();
 if(cells.some(c=>c.s===4)&&IM.length()>.06)o.push({id:'hole',t:'Fill a crust hole: your orbits are drifting',c:300,act:'hole',dr:'proj',sel:'#proj [data-act=hole]'});
 if(yr>8&&!S.blds.some(b=>b.k==='lab'))o.push({id:'b:lab',t:'Build a Research Lab: everything after it is faster and cheaper',c:BLD.lab.cost,place:'lab',cell:()=>quietSpot()});
 const pr=PROJ[2],pc=Math.round(pr[2]*(1+S.buys.col*.6)*S.projMul);if(yr>18)o.push({id:'proj',t:'Found a Mars colony: people there are safe for good',c:pc,act:'proj',a:'col',dr:'proj',sel:'#proj [data-act=proj][data-a=col]'});
 return o}
const quietSpot=()=>{const l=cells.filter(c=>canPlace('plant',c));if(!l.length)return null;const T=S.cities.filter(c=>c.lvl>=3);return l.map(c=>[c,T.reduce((m,t)=>Math.max(m,t.cell.dir.dot(c.dir)),-1)]).sort((a,b)=>a[1]-b[1])[0][0]};
function fitWant(guns,yr){const G=[],K=[];for(const p of guns)p.slots.forEach((s,i)=>{if(GROUND.has(s))G.push([p,i,s]);else if(s!=='link')K.push([p,i,s])});
 const mk=(p,i,m)=>({id:'fit',t:`Fit the ${MODS[m].n} on #${p.id}`,p,i,m,sel:S.sel!==p?`#grip [data-act=sel][data-a="${p.id}"]`:pickSlot!==i?`[data-act=pick][data-a="${i}"]`:`[data-act=setmod][data-a=${m}]`});
 const n=(L,m)=>L.filter(x=>x[2]===m).length,want=['rod'];if(S.unl.has('emp')&&yr>5.5)want.push('emp');if(S.unl.has('storm'))want.push('storm');if(S.unl.has('heal')&&S.act>=2)want.push('heal');
 for(const m of want)if(!n(G,m)){const d=G.find(x=>n(G,x[2])>1);if(d)return mk(d[0],d[1],m)}
 for(const m of want)if(n(G,m)<Math.floor(G.length/want.length)){const d=G.find(x=>n(G,x[2])>Math.ceil(G.length/want.length));if(d)return mk(d[0],d[1],m)}
 const sk=['lance','missile'].filter(m=>S.unl.has(m));if(sk.length){const s=K.find(x=>x[2]==='split');if(s)return mk(s[0],s[1],n(K,'lance')>2*n(K,'missile')&&S.unl.has('missile')?'missile':'lance')}
 return null}
function advice(){const l=wants();if(!l.length)return null;const w=l[0];return{...w,ready:!w.c||S.cr>=w.c}}
/* "Show me": takes you to it and points; the press that spends anything is still yours */
let adv=null;
function showMe(){const w=adv;if(!w)return;if(w.p)S.sel=w.p;if(w.id==='plan'){ACT.plan(w.a);refresh();point('[data-act=burn]',8);return}
 if(w.place){const c=w.cell();if(!c)return;S.place=w.place;S.gsel=null;if(drOpen)openDr(drOpen);tutCell=c;lookAt(wdir(c));refresh();ptUntil=performance.now()+20000;return}
 if(w.dr){if(drOpen!==w.dr)openDr(w.dr)}else if(!sheetOpen)sheetOpen=true;refresh();point(w.id==='fit'?null:w.sel,10);if(w.id==='fit'){ptFit=true;ptUntil=performance.now()+20000;ptTarget=w.sel}}
/* tips explain something the first time it happens; the Next line fills the rest of the time */
let tipUntil=0,advSig='';const tipDone=new Set();
function coach(){if(S.train){$('coach').style.display='none';trainCheck();return}
 const c=$('coach');if(!tipsOn||!S.started||S.over||S.won){c.style.display='none';return}
 const now=performance.now();let tip=null;
 if(now>tipUntil){tipUntil=0;for(let i=0;i<TIPS.length;i++)if(!tipDone.has(i)&&TIPS[i][0]()){tipDone.add(i);tip=TIPS[i][1];break}}
 if(tip){setHTML('ct',esc(tip));$('cgo').style.display='none';c.className='pane';c.style.display='block';tipUntil=now+(innerWidth<700?9000:12000);return}
 if(tipUntil)return;
 adv=advice();if(!adv||S.place){c.style.display='none';return}
 if(ptFit){if(adv.id==='fit'&&performance.now()<ptUntil)ptTarget=adv.sel;else{ptFit=false;ptTarget=null}}
 const pc=adv.c?Math.floor(clamp(S.cr/adv.c,0,1)*100):100;setHTML('ct',adv.ready?`<b>Next</b> ${esc(adv.t)}${adv.c?` <i>${adv.c}</i>`:''}`:`<b>Saving for</b> ${esc(adv.t)} <i>${Math.floor(S.cr)} / ${adv.c}</i>`);
 $('cgo').style.display=adv.ready?'':'none';c.className='pane next'+(adv.now?' now':'');c.style.setProperty('--p',pc+'%');c.style.display='flex'}
$('cx').onclick=()=>{tipsOn=false;store.set('tips',false);$('coach').style.display='none';uiTips();flash('Suggestions are off. Turn them back on in Help','var(--dim)')};
$('cgo').onclick=()=>{sfx('click');showMe()};
function uiTips(){$('tipb').textContent=tipsOn?'Suggestions: on':'Suggestions: off'}
$('tipb').onclick=()=>{tipsOn=!tipsOn;store.set('tips',tipsOn);uiTips()};uiTips();
$('tskip').onclick=()=>{sfx('click');endTraining(true)};
$('againb').onclick=()=>{if(S.train)return;if($('againb').dataset.sure){S.started=false;clearSave();store.set('trainNext',true);location.reload()}else{$('againb').dataset.sure=1;$('againb').textContent='This ends your current run. Tap again to do it'}};
