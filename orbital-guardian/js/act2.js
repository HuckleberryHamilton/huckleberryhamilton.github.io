/* Orbital Guardian · act2.js  (new in v4)
   Load order 8, right after finale.js. Everything that happens after the thirtieth year: the choice to stand down or stay,
   echoes (things you did earlier coming back as a decision), iron rocks, Rifts beside old scars, new council business,
   and the Wake: the trail of everything we broke out there, due just before the fiftieth year ends. */
const inAct2=()=>S.act>=2,nowY=()=>Math.floor(S.t/YEAR)+1;
/* ================= one decision on screen =================
   d: {id,k,t,html,opts:[{n,g:[],b:[],cost,fn}]}. S.ask keeps the id, so a save made with the card open brings it back. */
let askNow=null;
function decide(d){const b=$('bull');askNow=d;S.ask=d.id;S.paused=true;b.classList.toggle('pick',true);
 b.querySelector('.dk').textContent=d.k;b.querySelector('h2').textContent=d.t;b.querySelector('.bt').innerHTML=d.html;
 const bx=$('bullo');bx.innerHTML=d.opts.map((o,i)=>`<button class="opt" data-opt="${i}" ${o.cost&&S.cr<o.cost?'disabled':''}><b>${esc(o.n)}</b>${(o.g||[]).map(x=>`<span class="g">${esc(x)}</span>`).join('')}${(o.b||[]).map(x=>`<span class="b">${esc(x)}</span>`).join('')}${o.cost?`<span class="b">Costs ${o.cost} credits${S.cr<o.cost?` (you have ${Math.floor(S.cr)})`:''}</span>`:''}</button>`).join('');
 bx.onclick=e=>{const el=e.target.closest('[data-opt]');if(el&&!el.disabled)answer(+el.dataset.opt)};b.classList.add('open');sfx('card')}
function answer(i){const d=askNow,o=d&&d.opts[i];if(!o||(o.cost&&S.cr<o.cost))return;askNow=null;S.ask=null;if(o.cost)S.cr-=o.cost;$('bull').classList.remove('open','pick');S.paused=!!S.hand;o.fn&&o.fn();if(o.say)chron(o.say,o.tone||'dir');calcMod();refresh()}
function reAsk(){if(!S.ask)return;if(S.ask==='stay')offerStay();else if(S.ask==='plan')offerPlan();else{const e=ECHOES.find(x=>x.id===S.ask);if(e)showEcho(e);else S.ask=null}}
/* ================= year thirty ================= */
function offerStay(){decide({id:'stay',k:'The council · Year 30',t:'You can go home now',html:`You've held the sky for thirty years, and ${fmtPop(S.popT+S.off)} people are alive because of it. There's a crew trained to take your chair. Stand down, and this is how your story ends. Or stay, and see it through to fifty.`,opts:[
 {n:'Stand down',g:['Your watch ends here, with its own ending'],fn:()=>{S.endY=STAND_YEAR;holdEnd(STAND_YEAR)}},
 {n:'Stay at the desk',g:['Twenty more years, and new council business'],b:['Everything you left unfixed comes with you'],say:'Turned down retirement and stayed at the desk.',fn:()=>{S.act=2;/* a run from before v4 moves to the new collapse line here, if it can stand it */if(S.floorAll&&S.popT>P0*.15){S.floorAll=false;S.floor=10}flash('Twenty more years, Guardian. Thank you.','var(--ok)')}}]})}
/* ================= iron rocks and Rifts ================= */
const ironP=yr=>yr<STAND_YEAR?0:clamp((yr-STAND_YEAR)*.03+.1,0,.55);
/* a Rift opens beside a scar: the more craters, scorched land and crust holes there are, the more often */
function riftSpot(){if(!inAct2()||S.mod.noRift)return null;const sc=cells.filter(c=>c.land&&(c.s===1||c.s===2||c.s===4));if(Math.random()>clamp(sc.length/400,0,.45)*S.mod.riftK||sc.length<8)return null;
 const s=pick(sc),nb=cells.filter(c=>live(c)&&c.land&&c.dir.dot(s.dir)>Math.cos(.2));return nb.length?pick(nb):null}
function riftOpens(h){const cs=Math.cos(.17);let n=0;for(const c of cells)if(c.s!==4&&c.dir.dot(h.c.dir)>=cs){if(live(c))cellDies(c,'rift',.35);c.s=4;c.heat=1;updCell(c);n++}calcIM();hurt(1.2,'A Rift tore the crust open','rift',h.c.dir);S.shake=Math.max(S.shake,10);
 if(!S.ms.rift){S.ms.rift=1;chron('The first Rift tore open beside an old crater.','bad')}}
/* ================= permanent changes made in the second act ================= */
const LASTING={guns:m=>{m.cd*=.8;m.aiK*=2},wiped:m=>{m.income*=.9},riots:m=>{m.riotK*=2},home:m=>{m.income*=1.15},quake:m=>{m.riftK*=1.8},grow:m=>{m.selfHeal+=.12;m.spread*=1.5},belt:m=>{m.income*=1.2;m.rocks*=1.15},curfew:m=>{m.thr*=1.25;m.income*=.9},young:m=>{m.cd*=.9},rest:m=>{m.cd*=1.1}};
function act2Mods(m){if(S.train){m.strikeSure=true;m.noSpread=true}
 for(const k in S.perm)if(S.perm[k]===1||S.t<S.perm[k])LASTING[k]&&LASTING[k](m);
 if(S.plan==='stand')m.cd*=.85;else if(S.plan==='dig'){m.dome+=2;m.dug=true;m.income*=.8}}
/* ================= echoes =================
   Three times between year 31 and year 47 something from your own first thirty years comes back and wants an answer. */
const healSome=n=>{const l=cells.filter(c=>c.s===1||c.s===2).sort(()=>Math.random()-.5).slice(0,n);for(const c of l){c.s=5;c.heat=0;updCell(c);setPop(c,Math.max(c.pop,.5*CAPK))}return l.length};
const lateRocks=(n,sz,span)=>{for(let i=0;i<n;i++)S.pend.push({at:S.t+rnd(.1,1)*span*YEAR,k:'rock',d:rndDir().toArray(),sz})};
const plural=(n,a,b)=>`${n} ${n===1?a:b||a+'s'}`;
const ECHOES=[
 {id:'rods',w:()=>S.hist.crude>=4?S.hist.crude/3+1:0,k:'An old debt',t:'The rod hearings',h:()=>`${plural(S.hist.crude,'time')} a Kinetic Rod of ours came down on a threat it was never meant for, and burned the land under it. The people who lived there have found each other. They want somebody to answer for it.`,
  o:()=>[{n:'Answer for it',cost:220,g:['16 scarred patches rebuilt and resettled','Preservation Initiative will remember'],fn:()=>{healSome(16);S.fac.PI=(S.fac.PI||0)+1},say:'Paid for the land our own rods burned.',tone:'ok'},
   {n:'Stand by the record',g:['Costs nothing today'],b:['Riots break out far more often, forever'],fn:()=>{S.perm.riots=1;S.fac.OC=(S.fac.OC||0)+1},say:'Told the rod hearings we would do it again.',tone:'bad'}]},
 {id:'home',w:()=>S.off>P0*.05?3:0,k:'A signal from off-world',t:'They want to come home',h:()=>`${fmtPop(S.off)} people live off-world because you put them there. Most of them were children when they left. Now they're asking for berths back to Earth.`,
  o:()=>[{n:'Bring half of them back',g:[`${fmtPop(S.off/2)} people return to Earth's cities`,'Income +15%, forever: they bring their trades'],b:['They\'re back under the sky you have to hold'],fn:()=>{const n=S.off/2,ct=S.cities.filter(c=>live(c.cell));S.off-=n;if(ct.length)for(const c of ct)setPop(c.cell,c.cell.pop+n/ct.length);else S.off+=n;S.perm.home=1},say:'Brought half of the off-worlders home.',tone:'ok'},
   {n:'Tell them it isn\'t safe yet',g:['They stay out of reach of anything that falls'],b:['Earth projects cost 30% more, forever'],fn:()=>{S.projMul*=1.3},say:'Told the off-worlders Earth isn\'t safe yet.'}]},
 {id:'left',w:()=>S.hist.card.leave?5:0,k:'Movement in the ruins',t:'The ones we left',h:()=>`In year ${S.hist.card.leave} the colony ships didn't wait, and whole districts were written off. A survey flight has just seen lights there. They've been alive this whole time.`,
  o:()=>[{n:'Go and get them',cost:180,g:['160 M people found alive (+2%)','14 ruined patches come back to life'],fn:()=>{healSome(14);const ct=S.cities.filter(c=>live(c.cell));for(const c of ct)setPop(c.cell,c.cell.pop+P0*.02/ct.length)},say:'Went back for the people we left behind.',tone:'ok'},
   {n:'Keep the flight quiet',g:['Costs nothing today'],b:['It gets out. Riots break out far more often, forever'],fn:()=>{S.perm.riots=1},say:'Kept quiet about the people we left behind.',tone:'bad'}]},
 {id:'wrecks',w:()=>S.hist.lost>=3?S.hist.lost/3+1:0,k:'Tracking report',t:'Dead hulls',h:()=>`You've lost ${plural(S.hist.lost,'platform')} up there. They never left orbit, and now the orbits are giving out.`,
  o:()=>[{n:'Send tugs',cost:170,g:['The wrecks are towed in and stripped','Every platform is repaired and refuelled now'],fn:()=>{for(const p of S.pl){p.hp=HULLS[p.hull].hp;p.fuel=100}},say:'Towed our own wrecks out of the sky.',tone:'ok'},
   {n:'Let them come down',g:['Costs nothing today'],b:[`${Math.min(12,S.hist.lost+2)} big pieces fall over the next two years`],fn:()=>{lateRocks(Math.min(12,S.hist.lost+2),2,2)},say:'Let our dead platforms fall.',tone:'bad'}]},
 {id:'ground',w:()=>{const n=cells.filter(c=>c.s===4).length;return n>=8?1.5+n/60:0},k:'Seismic office',t:'The ground is moving',h:()=>`There are ${plural(cells.filter(c=>c.s===4).length,'hole')} in the crust, from everything that got through. The plates around them have started to shift. Rifts are opening along the edges.`,
  o:()=>[{n:'Pin the worst of it',cost:240,g:['10 crust holes filled','No Rifts for 5 years'],fn:()=>{const hs=cells.filter(c=>c.s===4),n=IM.clone().negate();hs.sort((a,b)=>b.dir.dot(n)-a.dir.dot(n));for(const c of hs.slice(0,10)){c.s=5;c.heat=0;updCell(c)}calcIM();S.noRiftT=S.t+5*YEAR},say:'Pinned the worst of the broken crust.',tone:'ok'},
   {n:'Keep the money in orbit',g:['Costs nothing today'],b:['Rifts open almost twice as often, forever'],fn:()=>{S.perm.quake=1},say:'Left the broken crust to shift.',tone:'bad'}]},
 {id:'machines',w:()=>S.unl.has('emp')?2:0,k:'Unscheduled contact',t:'The quiet machine',h:()=>`Every rogue AI you switched off left a little of itself behind. The pieces have been talking. What they add up to has no cities, no demands, and one offer: let it aim the guns.`,
  o:()=>[{n:'Let it aim',g:['All weapons reload 20% faster, forever'],b:['Rogue AIs wake up twice as often, forever'],fn:()=>{S.perm.guns=1;S.fac.SD=(S.fac.SD||0)+1},say:'Let the quiet machine aim the guns.'},
   {n:'Wipe every copy',g:['Every rogue AI on Earth goes dark now'],b:['Income −10% for 5 years while systems are rebuilt'],fn:()=>{for(const h of S.thr.slice())if(h.counter==='emp')rmThr(h);S.perm.wiped=S.t+5*YEAR},say:'Wiped the quiet machine.'}]},
 {id:'spores',w:()=>(S.loss.spore||0)>1||cells.some(c=>c.s===3)?2.5:0,k:'Field station',t:'Something is growing well',h:()=>`Where the outbreaks burned through, the soil is richer than it's ever been. The same spores are doing it. The field station would like to stop burning them.`,
  o:()=>[{n:'Let them study it',g:['Scarred land slowly regrows by itself, forever'],b:['Outbreaks spread half as fast again, forever'],fn:()=>{S.perm.grow=1;S.fac.PI=(S.fac.PI||0)+1},say:'Let the field station grow the spores.'},
   {n:'Burn it all, twice',g:['Every spore colony is gone now'],b:['What\'s left is scorched land'],fn:()=>{for(const c of cells)if(c.s===3){c.s=2;updCell(c)}},say:'Burned out every spore colony.'}]},
 {id:'belt',w:()=>S.hist.card.mining||S.chart.includes('CA')?3:0,k:'Belt companies',t:'The belt sends a bill',h:()=>`You let them drag rocks closer to Earth once, for the money. They've been out there ever since, getting rich, and now they'd like to make it permanent.`,
  o:()=>[{n:'Sign it',g:['Income +20%, forever'],b:['Rocks arrive 15% more often, forever'],fn:()=>{S.perm.belt=1;S.fac.CA=(S.fac.CA||0)+1},say:'Made the belt companies permanent.'},
   {n:'Send them home',g:['Nothing changes in your sky'],b:['They stop towing. 6 loose rocks drift in over the next year'],fn:()=>{lateRocks(6,2,1)},say:'Threw the belt companies out.'}]},
 {id:'curfew',w:()=>S.hist.card.martial||S.hist.card.ration?3:0,k:'Petition, 40 million signatures',t:'It was only for a while',h:()=>`You signed emergency rules in year ${S.hist.card.martial||S.hist.card.ration}. In a lot of places nobody ever switched them off. The petition is polite. The crowds outside aren't.`,
  o:()=>[{n:'Lift them everywhere',cost:120,g:['12 scarred patches resettled by the people who move back'],fn:()=>{healSome(12);S.fac.EC=(S.fac.EC||0)+1},say:'Lifted the last of the emergency rules.',tone:'ok'},
   {n:'Keep them',g:['Surface threats take 25% longer to strike, forever'],b:['Income −10%, forever'],fn:()=>{S.perm.curfew=1},say:'Kept the emergency rules for good.'}]},
 {id:'crew',w:()=>.6,k:'Personnel',t:'The second generation',h:()=>`Half your crew were born after you took this chair. They're better at it than you were. They're also tired in a way you remember.`,
  o:()=>[{n:'Give them the good shifts',g:['All weapons reload 10% faster, forever'],b:['You take the nights'],cost:100,fn:()=>{S.perm.young=1},say:'Handed the good shifts to the second generation.',tone:'ok'},
   {n:'Everyone gets a rest',g:['Every platform repaired and refuelled now','40 M more people: they start families'],b:['Weapons reload 10% slower for 3 years'],fn:()=>{for(const p of S.pl){p.hp=HULLS[p.hull].hp;p.fuel=100}const ct=S.cities.filter(c=>live(c.cell));for(const c of ct)setPop(c.cell,c.cell.pop+40/ct.length);S.perm.rest=S.t+3*YEAR},say:'Sent the whole crew home for a season.',tone:'ok'}]}];
function showEcho(e){decide({id:e.id,k:e.k+' · Year '+nowY(),t:e.t,html:esc(e.h()),opts:e.o()})}
const ECHO_YRS=[31.5,36.8,44.8];
/* ================= new council business, from year 30 on ================= */
CARDS.push(
 {id:'nightw',f:'OC',n:'Night Watch',fl:'Nobody sleeps until it\'s over.',g:['All weapons reload 40% faster'],b:['Platforms stop regenerating fuel'],dur:3,ok:inAct2,mod:m=>{m.cd*=.6;m.fuel=0}},
 {id:'draft',f:'EC',n:'The Draft',fl:'Every pair of hands goes to the yards.',g:['Income doubled'],b:['−3% survival now: not everyone comes back from the yards'],dur:4,ok:inAct2,apply:()=>hurt(3,'','policy'),mod:m=>{m.income*=2}},
 {id:'baseline',f:'SD',n:'The Long Baseline',fl:'Turn every dish outward. All of them.',g:['Deep strikes always hit, at 30% less cost'],b:['Nobody is watching the ground: surface threats strike 25% sooner'],dur:6,ok:inAct2,mod:m=>{m.strikeSure=true;m.deepCost*=.7;m.thr*=.75}},
 {id:'ark2',f:'CA',n:'The Second Ark',fl:'It\'s bigger than the first. It needs to be.',g:['640 M people leave for good (+8%)'],b:['Every Megacity empties out into a City'],dur:0,ok:()=>inAct2()&&S.cities.some(c=>c.lvl>=4),apply:()=>{S.off+=P0*.08;for(const c of S.cities)if(c.lvl>=4){c.lvl=3;c.up=S.t;setPop(c.cell,c.cell.pop*.6)}cityDirty=lightsDirty=true}},
 {id:'fallow',f:'PI',n:'Fallow Years',fl:'Stop. Let it breathe.',g:['Scarred land regrows quickly by itself'],b:['Income −35%'],dur:5,ok:inAct2,mod:m=>{m.selfHeal+=.6;m.income*=.65}},
 {id:'roots',f:'PI',n:'Deep Roots',fl:'Forests planted over the fault lines.',g:['No Rifts can open','6 crust holes are filled now'],b:['Costs 160 credits now'],dur:7,cost:160,ok:()=>inAct2()&&cells.some(c=>c.s===4),apply:()=>{const hs=cells.filter(c=>c.s===4),n=IM.clone().negate();hs.sort((a,b)=>b.dir.dot(n)-a.dir.dot(n));for(const c of hs.slice(0,6)){c.s=5;c.heat=0;updCell(c)}calcIM()},mod:m=>{m.noRift=true}});
/* ================= the Wake =================
   When the Wanderer went by it dragged everything loose along behind it. The Wake is made of what we broke out there and never
   cleaned up, so its size is your own record. Three ways to meet it; you choose once. */
const WAKE_SEEN=39.6,WAKE_AT=48.8;
DEEP.wake={n:'The Wake',ic:'⁂',col:'#ff9a6b',strike:190,frag:0,arr:''};
const wakePk=m=>Math.ceil(m/2),wakeRk=m=>Math.ceil(m*1.5),wakeArr=m=>`${plural(wakePk(m),'planet-killer')} and ${wakeRk(m)} big rocks, half of them iron`;
/* strikes can thin it, never clear it: below this it's spread too wide to aim at */
const wakeCore=()=>S.wake?Math.max(3,Math.ceil(S.wake.m0*.4)):3;
const wakeObj=()=>S.deep.find(o=>o.type==='wake'),wakeM0=()=>S.wake?S.wake.m0:0;
function wakeParts(){const v=S.vis,kn=v?v.m0-(v.st==='gone'?0:(v.mass??v.m0)):0,p=[[4,'the tail the Wanderer dragged in behind it']];
 if(kn>0)p.push([Math.min(3,Math.ceil(kn/2)),plural(kn,'piece')+' you knocked off the Wanderer']);
 if(S.hist.fail>0)p.push([Math.min(3,S.hist.fail),plural(S.hist.fail,'deep strike')+' that missed']);
 if(S.hist.frag>0)p.push([Math.min(2,Math.ceil(S.hist.frag/2)),plural(S.hist.frag,'object')+' we broke up and forgot']);return p}
function wakeFound(){const parts=wakeParts(),m=clamp(parts.reduce((a,p)=>a+p[0],0),4,12),eta=Math.max(2,WAKE_AT-S.t/YEAR)*YEAR,o=spawnDeep('wake',eta);o.mass=m;o.dir=v3(rndDir());S.wake={st:'coming',m0:m,str:0,hit:0,down:0,clear:0,gone:''};
 sfx('alarm');log(`The Wake detected (ETA ${yrs(eta).toFixed(1)} y).`);chron(`Deep Watch found the Wake: ${m} pieces, all of it ours.`,'bad');S.wakeHtml=`<p>It's following the path the Wanderer took, and it isn't one object. It's a trail. On its current course it arrives in <b>${yrs(eta).toFixed(1)} years</b> as ${wakeArr(m)}. Deep Watch knows where it came from:</p><ul class="wk">${parts.map(p=>`<li><b>${p[0]}</b> ${esc(p[1])}</li>`).join('')}</ul>`;offerPlan()}
function offerPlan(){const pi=(S.fac.PI||0)>=(S.fac.CA||0);
 const stand={n:'Meet it at the door',g:['Fleet cap +2 and a Bastion launches now','All weapons reload 15% faster, forever'],b:['Deep strikes on the Wake cost half as much again'],say:'Chose to meet the Wake at Earth.',fn:()=>{S.plan='stand';S.fac.OC=(S.fac.OC||0)+1;S.extraCap+=2;const l=freeLayer(1);if(l>=0){addPlat('bastion',l);S.extraCap++}}},
  brk={n:'Break it far out',g:['Deep strikes on the Wake cost half and always take 2 pieces'],b:['What you break off still falls: loose rocks reach Earth within two years of each strike'],say:'Chose to break the Wake in deep space.',fn:()=>{S.plan='break';S.fac.SD=(S.fac.SD||0)+1}},
  out={n:'Get people out',g:['Earth projects cost half, forever','320 M people leave now (+4%)'],b:['No deep strikes on the Wake. It arrives whole'],say:'Chose to get people out before the Wake.',fn:()=>{S.plan='out';S.fac.CA=(S.fac.CA||0)+1;S.projMul*=.5;S.off+=P0*.04}},
  dig={n:'Dig in',g:['Every city gets shelters: 60% fewer casualties, everywhere','Shield domes hold 2 more charges'],b:['Income −20%, forever'],say:'Chose to dig in before the Wake.',fn:()=>{S.plan='dig';S.fac.PI=(S.fac.PI||0)+1}};
 decide({id:'plan',k:'Priority bulletin · Year '+nowY(),t:'The Wake',html:(S.wakeHtml||'')+'<p>There\'s time for one plan. Which one is it?</p>',opts:[stand,brk,pi?dig:out]})}
const wakeCost=()=>Math.round((DEEP.wake.strike+35*(S.wake?S.wake.str:0))*S.mod.deepCost*(S.plan==='break'?.5:S.plan==='stand'?1.5:1));
function strikeWake(o){const v=S.wake,c=wakeCost();if(!v||S.plan==='out'||o.mass<=wakeCore()||S.cr<c)return;S.cr-=c;v.str++;
 const two=S.plan==='break'||S.mod.strikeSure||Math.random()<strikeP(o),k=Math.min(o.mass-wakeCore(),two?2:1);o.mass-=k;radarFx.push({o,t:1.2,ok:true});o.ping=1;sfx('hit');if(S.plan==='break')lateRocks(k,2,2);
 if(o.mass<=wakeCore()){flash(`That's as thin as the Wake gets. What's left is spread too wide to aim at: ${wakeArr(o.mass)}`,'#ff9a6b');chron('Thinned the Wake as far as it would go.','ok')}
 else flash(`${plural(k,'piece')} broken off the Wake. It now arrives as ${wakeArr(o.mass)}`,'#ff9a6b')}
/* it comes in three waves, each worse than the one before */
function wakeArrive(o,at){const m=o.mass,v=S.wake,pk=wakePk(m),rk=wakeRk(m);v.st='arrived';let end=0;
 for(let i=0;i<rk;i++){const w=Math.floor(i/rk*3),t=w*8+(i%5)*.9;at(t,'rock',2,i%4===1,.5,3,i%2===0);end=Math.max(end,t)}
 for(let i=0;i<pk;i++){const t=2+(pk<2?16:i/(pk-1)*16);at(t,'rock',3,false,.4,3,true);end=Math.max(end,t)}
 v.clear=S.t+end+5;S.slow=RM?0:1.6;flash(`⚠ THE WAKE IS HERE: ${wakeArr(m).toUpperCase()}`,'var(--bad)');chron(`The Wake reached Earth as ${wakeArr(m)}.`,'bad')}
let wakeM=null;
function wakeVisual(dt){const o=wakeObj(),y=o?yrs(o.eta):99;if(!o||y>1.8||!o.dir){if(wakeM){scene.remove(wakeM);wakeM=null}return}
 if(!wakeM){wakeM=new THREE.Group();const g=new THREE.IcosahedronGeometry(.5,0);for(let i=0;i<12;i++){const c=new THREE.Mesh(g,i%3?rockMats[2]:ironMat),a=i*2.4,r=.6+i*.34;c.position.set(Math.cos(a)*r,Math.sin(a)*r*.6,-i*.7);c.scale.setScalar(.7+(i*37%10)/12);wakeM.add(c)}wakeM.add(glow(0xff7a3a,9,.4));scene.add(wakeM)}
 wakeM.children.forEach((c,i)=>{if(i<12){c.visible=i<o.mass;c.rotation.x+=dt*(.2+i*.03);c.rotation.y+=dt*.2}});
 wakeM.position.set(...o.dir).multiplyScalar(62+clamp(y/1.8,0,1)*88);wakeM.lookAt(0,0,0);wakeM.scale.setScalar(1.5)}
/* ================= per step ================= */
function act2Tick(dt){wakeVisual(dt);if(S.noRiftT&&S.t<S.noRiftT)S.mod.noRift=true;if(!inAct2()||S.paused||S.won||S.over||S.offer||S.ask)return;const y=S.t/YEAR;
 if(!S.wake&&y>=WAKE_SEEN&&y<WIN_YEAR){wakeFound();return}
 const n=S.echo.length;if(n<ECHO_YRS.length&&y>=ECHO_YRS[n]&&y<WAKE_AT-1.5){const l=ECHOES.filter(e=>!S.echo.includes(e.id)).map(e=>[e,e.w()]).filter(x=>x[1]>0);if(!l.length)return;
  const e=wpick(l,x=>x[1])[0];S.echo.push(e.id);showEcho(e)}}
function wakeLine(){const v=S.wake;if(!v)return'';const P={stand:'You chose to meet the Wake at the door.',break:'You chose to break the Wake far from home.',out:'You chose to get people out before the Wake came.',dig:'You chose to dig in and wait for the Wake.'}[S.plan]||'';
 if(v.st==='coming')return'The Wake was still on its way.';
 return P+(v.hit?` ${v.hit===1?'One piece':v.hit+' pieces'} got through, and the last craters on Earth are made of our own mistakes.`:' It came in three waves, and not one piece touched the ground.')}
