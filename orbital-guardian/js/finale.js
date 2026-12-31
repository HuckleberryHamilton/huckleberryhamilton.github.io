/* Orbital Guardian · finale.js  (new in v3)
   Load order 7, right after sim.js. Council charters, the Wanderer (the object that closes the thirtieth year),
   and the endings: which one you get depends on how long you stayed, how many people are left and which faction you backed most. */
/* ================= charters =================
   Side with the same faction twice and, at a later council, they put a charter on the table: one card, permanent effect. */
const CHARTERS={
 OC:{id:'ch_OC',f:'OC',ch:1,n:'The Bulwark Charter',fl:'Orbital Command gets the sky. For good.',g:['Fleet cap +1, forever','All weapons reload 15% faster, forever'],b:['Income −10%, forever'],dur:0,apply:()=>{S.extraCap++}},
 EC:{id:'ch_EC',f:'EC',ch:1,n:'The Ark Accord',fl:'If we can\'t save everyone here, we save them somewhere else.',g:['Earth projects cost 40% less, forever','320 M people sheltered off-world now (+4%)'],b:['Income −15%, forever'],dur:0,apply:()=>{S.projMul*=.6;S.off+=P0*.04}},
 SD:{id:'ch_SD',f:'SD',ch:1,n:'Project Lodestar',fl:'Every telescope on Earth, one targeting solution.',g:['Deep strikes always hit, forever','Deep strikes cost 25% less, forever'],b:['Costs 250 credits now'],dur:0,cost:250},
 CA:{id:'ch_CA',f:'CA',ch:1,n:'Belt Sovereignty',fl:'The colonies run the belt now. They\'ll run it well, for a price.',g:['Income +35%, forever','Fragmenting a deep-space object costs nothing'],b:['Rocks arrive 20% more often, forever'],dur:0},
 PI:{id:'ch_PI',f:'PI',ch:1,n:'The Long Garden',fl:'Plant now for a world you won\'t live to see.',g:['Scorched land slowly regrows by itself, forever','Outbreaks spread half as often, forever'],b:['Kinetic Rods reload 40% slower, forever'],dur:0}};
const CHMOD={OC:m=>{m.cd*=.85;m.income*=.9},EC:m=>{m.income*=.85},SD:m=>{m.strikeSure=true;m.deepCost*=.75},CA:m=>{m.income*=1.35;m.rocks*=1.2;m.fragFree=true},PI:m=>{m.selfHeal+=.2;m.spread*=.5;m.rodCd*=1.4}};
function charterMods(m){for(const f of S.chart)CHMOD[f]&&CHMOD[f](m)}
/* the faction you've backed most (twice or more) whose charter isn't signed yet, if you can afford it */
function charterDue(){const fs=Object.entries(S.fac).filter(([f,n])=>n>=2&&CHARTERS[f]&&!S.chart.includes(f)&&(!CHARTERS[f].cost||S.cr>=CHARTERS[f].cost)).sort((a,b)=>b[1]-a[1]);return fs.length?fs[0][0]:null}
function dealCharter(hand){const f=charterDue();if(!f)return hand;const c={...CHARTERS[f]},i=hand.findIndex(x=>x.f===f);if(i>=0)hand[i]=c;else hand[hand.length-1]=c;return hand}
function signCharter(c){if(S.chart.includes(c.f))return;S.chart.push(c.f);chron(`Signed ${c.n} with ${FAC[c.f][0]}.`,'dir');log(`Charter signed: ${c.n}.`);sfx('card')}

/* ================= the Wanderer =================
   One object per run, picked up in year 24 and due just before the thirtieth year ends. It's too dense to fragment;
   each deep strike knocks a piece off. Whatever is left arrives all at once, and the run isn't won until it has passed. */
const WAND_SEEN=23,WAND_AT=28.9,WAND_MASS=6,WAND_PULL=.04; // its pieces are too heavy for the heavy side to steer far
DEEP.wand={n:'The Wanderer',ic:'⬣',col:'#ffd24a',strike:240,frag:0,arr:''};
const wandPk=m=>Math.floor((m+1)/2),wandArr=m=>m<=0?'nothing':`${wandPk(m)} planet-killer${wandPk(m)>1?'s':''} and ${m} big rock${m>1?'s':''}`;
const wandObj=()=>S.deep.find(o=>o.type==='wand');
const strikeCost=o=>o.type==='wake'?wakeCost():Math.round((o.type==='wand'?DEEP.wand.strike+60*(S.vis?S.vis.str:0):DEEP[o.type].strike)*S.mod.deepCost);
const fragCost=o=>S.mod.fragFree?0:DEEP[o.type].frag;
function wandTick(dt){wandVisual(dt);if(S.train)return;const yr=S.t/YEAR;if(S.vis||S.won||S.over||yr<WAND_SEEN)return;
 const eta=Math.max(1.5,WAND_AT-yr)*YEAR,o=spawnDeep('wand',eta);o.mass=WAND_MASS;o.dir=v3(rndDir());
 S.vis={st:'coming',m0:WAND_MASS,str:0,hit:0,down:0,clear:0,gone:''};
 flash('⬣ Deep Watch: something very large is inbound','#ffd24a');sfx('alarm');log(`The Wanderer detected (ETA ${yrs(eta).toFixed(1)} y).`);
 chron(`Deep Watch found the Wanderer, ${yrs(eta).toFixed(0)} years out.`,'bad');
 bulletin('Priority bulletin · Deep Watch','The Wanderer',`An interstellar body has turned up in the ${zone(eta)}, on a course for Earth. It's too dense to fragment and too big for one strike, but every deep strike will knock pieces off it. On its current course it arrives in <b>${yrs(eta).toFixed(1)} years</b> as ${wandArr(WAND_MASS)}. The thirtieth year isn't over until it has passed.`,'Track it')}
function strikeWand(o){const v=S.vis,c=strikeCost(o);if(!v||S.cr<c)return;S.cr-=c;v.str++;
 const two=S.mod.strikeSure||Math.random()<strikeP(o),k=Math.min(o.mass,two?2:1);o.mass-=k;v.mass=o.mass;radarFx.push({o,t:1.2,ok:true});o.ping=1;sfx(o.mass?'hit':'big');
 if(o.mass<=0){S.deep.splice(S.deep.indexOf(o),1);v.st='gone';v.gone=zone(o.eta);v.goneY=yrs(o.eta);S.cr+=150;
  flash('✓ The Wanderer broke apart in deep space','var(--ok)');chron(`The Wanderer broke apart in the ${v.gone}, ${yrs(o.eta).toFixed(1)} years from Earth.`,'ok');log('The Wanderer destroyed. +150 credits from the salvage survey.')}
 else{flash(`${two?'Clean hit: two pieces':'One piece'} knocked off the Wanderer. It now arrives as ${wandArr(o.mass)}`,'#ffd24a');log(`Struck the Wanderer (${k} piece${k>1?'s':''}). ${o.mass} left.`)}}
/* in its last year and a half the Wanderer is visible in the sky, growing as it closes and shrinking as you chip it */
let wandM=null;
function wandVisual(dt){const o=wandObj(),y=o?yrs(o.eta):99;
 if(!o||y>1.6||!o.dir){if(wandM){scene.remove(wandM);wandM=null}return}
 if(!wandM){const g=new THREE.IcosahedronGeometry(1.6,2),p=g.attributes.position,v=V(0,0,0);for(let i=0;i<p.count;i++){v.set(p.getX(i),p.getY(i),p.getZ(i));v.multiplyScalar(1+vnoise(v.x*1.4+7,v.y*1.4,v.z*1.4)*.24);p.setXYZ(i,v.x,v.y,v.z)}g.computeVertexNormals();
  wandM=new THREE.Mesh(g,MM(0x8a6a3a,0x2a1600));wandM.add(glow(0xffd24a,7,.45));scene.add(wandM)}
 wandM.position.set(...o.dir).multiplyScalar(62+clamp(y/1.6,0,1)*88);wandM.scale.setScalar(1.1+o.mass*.32);wandM.rotation.y+=dt*.15;wandM.rotation.x+=dt*.05}
/* Wanderer pieces lead their aim against the heavy-side pull, so a cratered planet can't simply let them curve past */
function wandAim(a){const s=a.vel.length(),off=V(rnd(-2,2),rnd(-2,2),rnd(-2,2));let T=a.pos.length()/s;
 for(let k=0;k<3;k++){const tg=off.clone().addScaledVector(IMW,-.5*IM_PULL*WAND_PULL*T*T),dv=tg.sub(a.pos);T=dv.length()/s;a.vel.copy(dv.normalize().multiplyScalar(s))}}
function wandArrive(o,at){const m=o.mass,v=S.vis;v.st='arrived';const pk=wandPk(m);let t=0;
 for(let i=0;i<pk;i++){at(t,'rock',3,false,.3,1);t+=3}
 for(let i=0;i<m;i++)at(1.2+i*1.6,'rock',2,i%3===2,.4,1);
 v.clear=S.t+Math.max(t,1.2+m*1.6)+4;S.slow=RM?0:1.6;
 flash(`⚠ THE WANDERER HAS ARRIVED: ${wandArr(m).toUpperCase()}`,'var(--bad)');chron(`The Wanderer reached Earth orbit as ${wandArr(m)}.`,'bad')}
/* the thirtieth year only ends once the Wanderer is dealt with, and the fiftieth once the Wake is */
function winReady(){if(S.act>=2){if(S.t/YEAR<WIN_YEAR)return false;const v=S.wake;if(!v)return true;if(v.st==='coming')return false;
  if(v.st==='arrived'){if(S.t<v.clear||(S.t<v.clear+YEAR&&S.ast.some(a=>a.wv>=3&&a.pos.dot(a.vel)<0))||S.pend.some(e=>e.wv>=3))return false;v.st='passed';chron(v.hit?`The Wake is over. ${v.hit} piece${v.hit>1?'s':''} reached the ground.`:'The Wake is over. None of it reached the ground.',v.hit?'bad':'ok')}return true}
 if(S.t/YEAR<STAND_YEAR)return false;const v=S.vis;if(!v)return true;
 if(v.st==='coming'){if(!S.ms.wait){S.ms.wait=1;flash('The thirtieth year is up, but the Wanderer is still coming. Hold on.','#ffd24a')}return false}
 if(v.st==='arrived'){if(S.t<v.clear||S.ast.some(a=>a.wv&&a.pos.dot(a.vel)<0)||S.pend.some(e=>e.wv))return false;v.st='passed';
  chron(v.hit?`The Wanderer passed. ${v.hit} piece${v.hit>1?'s':''} reached the ground.`:'The Wanderer passed. None of it reached the ground.',v.hit?'bad':'ok')}
 return true}
function bulletin(k,t,html,btn){const b=$('bull');if(!b)return;S.paused=true;b.classList.remove('pick');$('bullo').innerHTML='';
 b.querySelector('.dk').textContent=k;b.querySelector('h2').textContent=t;b.querySelector('.bt').innerHTML=html;const bb=$('bullb');bb.textContent=btn||'Understood';
 bb.onclick=()=>{b.classList.remove('open');S.paused=!!S.hand;if(t==='The Wanderer'&&drOpen!=='deep')openDr('deep')};b.classList.add('open')}

/* ================= endings =================
   18 ways to stand down after thirty years (6 outlooks × 3 survival bands), 12 ways to hold for fifty (6 × 2) and 11 ways to lose. Found endings are kept across runs. */
const BANDS=['high','mid','low'],bandOf=s=>s>=70?0:s>=35?1:2;
const ENDS={
 EC:[['The Commonwealth',c=>`The council you kept answering became the first government the whole planet actually votes for. ${c.cw} send delegates now, and the orbital desk where you sat has a seat of its own.`],
     ['The Long Ration',c=>`Earth made it on queues, coupons and patience. The council never quite lifted the emergency rules, and most people have stopped asking it to. The lights stay on in ${c.cw}.`],
     ['The Last Parliament',c=>`The council still meets every week in a bunker under what used to be a capital. There are more empty chairs than full ones. It still takes a vote before anyone eats, and the people left still think that's right.`]],
 OC:[['The Shield Years',c=>`The platforms never came down. Children grow up under a sky crossed with tracer fire and think it's pretty. Orbital Command keeps the calendar now, ${c.pkDown?`with a holiday for every planet-killer you shot down: ${c.pkDown} of them`:'with a holiday for every year the sky held'}.`],
     ['Garrison Earth',c=>`Earth is safe the way a fortress is safe. Half of every city works for the fleet and the other half complains about it. Nobody ever asks to switch the guns off.`],
     ['The Sentries',c=>`There isn't much left to guard, and the fleet guards it anyway. Platforms still sweep the sky over ${c.sw}, keeping watch for a war that already happened.`]],
 SD:[['The Bright Sky',c=>`The Directorate turned its emergency research into the best-mapped sky in the galaxy. Nothing gets within ten years of Earth without a name and a plan. People say astronomy is boring again. They mean it kindly.`],
     ['The Measured World',c=>`Every crater has a catalogue number and every loss went into a report. It was a cold way to run a planet. It worked often enough that the reports are still being written.`],
     ['The Archive',c=>`Most of the people are gone, but almost nothing that was known has been lost. The Directorate's vaults hold every model, map and genome. Whoever comes next will start over, but not from nothing.`]],
 CA:[['Two Worlds',c=>`${c.off} live off-world now, and they don't call Earth home. They call it the old place. Ships run both ways every week. Humanity bet on being in more than one place, and the bet paid off.`],
     ['The Departure Board',c=>`Every city on Earth has a launch pad and a waiting list. Some families stay, some go, most split the difference. Earth is becoming a place people come from.`],
     ['The Ones Who Left',c=>`The colonies made it. Earth mostly didn't. ${c.off} out there send messages every year to the few who stayed behind and kept the platforms flying.`]],
 PI:[['The Green Return',c=>`Forests are growing back over the craters. Somewhere in those years, saving the world started to mean the actual world, not only the people on it. The Initiative counts trees now as well as survivors.`],
     ['The Patient Seed',c=>`Nothing came back fast, but most of it came back. Scorched land turned to grass, and the grass is turning to scrub. The Initiative says the forests are about a century away, and plans to be there.`],
     ['Seed and Ash',c=>`Very few people are left, but the seed vaults are full. The survivors plant a little more each spring and lose a little less each winter. It's the slowest recovery anyone ever planned. It's still a recovery.`]],
 NO:[['Nobody\'s Sky',c=>`You never let one faction run the world, and none of them quite forgave you. The council argues, the fleet grumbles, the colonies bargain. All of them are still here to do it.`],
     ['Muddling Through',c=>`No grand plan saved Earth. A thousand small decisions did, made one crisis at a time. History will call it a messy compromise, which is how most things that last turn out.`],
     ['The Holdouts',c=>`Nobody won the argument about how to save the world, and most of the world was lost while it went on. The people left have stopped arguing. They're too busy rebuilding.`]]};
const FALLS={
 impact:['The Long Bombardment','The rocks kept coming and too many got through. Each crater was survivable. All of them together were not.'],
 threat:['Fires Below','Riots, rogue machines and storms tore the cities apart from the ground up while the platforms watched the sky.'],
 alien:['Harvested','The aliens never had to beat the fleet. They only had to outlast it, one crash and one harvest at a time.'],
 spore:['The Green Silence','The spores spread faster than anyone could burn them out. In the end the planet was full of life, just not ours.'],
 crude:['Our Own Rods','Most of the damage came from our own guns. Every rod that stopped a threat scorched the land under it, until there wasn\'t enough land left.'],
 crust:['Broken Crust','Too much of the crust was blasted away. The ground under the cities stopped being safe to stand on.'],
 policy:['The Cost of Deciding','Each emergency measure the council asked for made sense at the time. Taken together, they wore the world down.'],
 wand:['The Wanderer','Earth held almost to the end. The Wanderer finished what the years had started.'],
 rift:['The Open Ground','Every crater you left was a crack, and the cracks found each other. In the end the ground simply let go.'],
 wake:['Our Own Wake','It wasn\'t an enemy. It was everything you broke out there and never cleaned up, and it all came home at once.'],
 exodus:['The Last Ship Out','Earth is gone. The people you sent away aren\'t. They\'ll tell their children it was blue, and that somebody stayed behind to hold the sky while they left.']};
/* fifty years: [the world kept most of its people, the world lost too many] */
const ENDS50={
 EC:[['The Long Table',c=>`Nobody under fifty remembers a world without the council, and most of them have sat on it. ${c.cw} send someone every spring. They still argue about the emergency rules. They argue about them out loud, which was always the point.`],
     ['Roll Call',c=>`The council reads the names of the lost cities before every session. It takes most of the morning now. Then the people who are left vote on water, seed and power, and everybody abides by it.`]],
 OC:[['The Quiet Guns',c=>`One morning the board stayed green all day, and then all week. The platforms are still up there. The crews paint them now. ${c.pkDown?`There are ${c.pkDown} small silhouettes on the wall, one for every planet-killer that never landed.`:'Nobody can remember who had the last shift with live ammunition.'}`],
     ['Last Light On Station',c=>`There's almost nobody left to relieve you, so the watch got shorter and the gaps got longer. The guns still track. Somebody always stays up to see that they do.`]],
 SD:[['Known Sky',c=>`Fifty years of tables, and at the end of them a sky with nothing in it that hasn't been named, weighed and moved. The Directorate gave the last telescope to a school.`],
     ['The Careful Dark',c=>`They know exactly how it happened, to the hour and the kilogram. Every instrument still runs. It's a small, cold comfort, and the people who are left have built a whole way of living around it.`]],
 CA:[['The Old Place',c=>`${c.off} live off-world. Their children come to Earth on school trips. They stand in the grass, and they look up, and somebody tells them that a person used to sit in a chair and watch that.`],
     ['Forwarding Address',c=>`Most of what we were is somewhere else now. Earth keeps the port open and the beacon lit for ${c.off} who might come back. Every few years, somebody does.`]],
 PI:[['Fifty Springs',c=>`The craters are lakes. The burned country is birch and fox. You can stand where the first one hit and hear nothing at all but birds. The Initiative put a bench there. It has your name on it.`],
     ['What the Ground Remembers',c=>`The land healed faster than the people did. Deer walk through the towns now. The few who are left walk with them, plant what they can, and leave the lights off at night to see the sky.`]],
 NO:[['Everybody\'s Sky',c=>`You backed nobody for fifty years, and in the end they each had to back each other. There's no statue. There was a vote on it, and nobody could agree what you'd be holding.`],
     ['Still Here',c=>`No plan, no party, no promise. The world got smaller and harder and it's still here. When people ask how, the answer's usually a shrug, and then somebody points up.`]]};
const ENDN=6*3+6*2+Object.keys(FALLS).length;
const endsSeen=()=>store.get('ends',[]);
function noteEnd(id){const e=endsSeen();const nw=!e.includes(id);if(nw){e.push(id);store.set('ends',e)}return nw}
function leadFac(){const e=Object.entries(S.fac).sort((a,b)=>b[1]-a[1]);if(!e.length||e[0][1]<2)return'NO';if(e[1]&&e[1][1]===e[0][1]){const c=S.chart.filter(f=>f===e[0][0]||f===e[1][0]);return c.length===1?c[0]:'NO'}return e[0][0]}
function endCtx(){const n=S.cities.length;return{cw:n>1?n+' cities':n?'one city':'the last few settlements',sw:n>1?n+' small cities':n?'one small city':'the last few settlements',cities:n,mega:S.cities.filter(c=>c.lvl>=4).length,off:S.off>=1?fmtPop(S.off)+' people':'Only a few thousand people',pkDown:S.ms.pkDown||0,pkHit:S.ms.pkHit||0}}
function wandLine(){const v=S.vis;if(!v)return'';
 if(v.st==='gone')return`The Wanderer never reached Earth. It came apart in the ${v.gone} after ${v.str} deep strike${v.str>1?'s':''}.`;
 if(v.st==='coming')return'The Wanderer was still on its way.';
 const pre=v.str?'':'Nobody struck the Wanderer in deep space, so it came in whole. ';
 return pre+(v.hit?`${v.hit} piece${v.hit>1?'s':''} of the Wanderer reached the ground. The craters carry its name.`:'The Wanderer arrived in pieces, and not one piece reached the ground.')}
const endLines=()=>(S.vis&&!S.wake?`<p>${esc(wandLine())}</p>`:'')+(S.wake?`<p>${esc(wakeLine())}</p>`:'');
function ledger(c){const rows=[['Planet-killers shot down',c.pkDown],['Planet-killers that hit Earth',c.pkHit],['Cities',`${c.cities}${c.mega?` (${c.mega} megacit${c.mega>1?'ies':'y'})`:''}`],['People off-world',S.off>=1?fmtPop(S.off):'None'],['Charters signed',S.chart.length?S.chart.map(f=>CHARTERS[f].n).join(', '):'None']];
 return`<div class="ledger">${rows.map(([k,v])=>`<div><span>${k}</span><b>${esc(String(v))}</b></div>`).join('')}</div>`}
function endTag(id,nw){const n=endsSeen().length;return`<p class="endn">${nw?'<b>New ending.</b> ':''}Endings found: ${n} of ${ENDN}</p>`}
function winEnding(y){const c=endCtx(),fifty=y>=WIN_YEAR,b=bandOf(S.surv),f=leadFac(),hb=S.surv>=45?0:1,[name,txt]=fifty?ENDS50[f][hb]:ENDS[f][b],id=fifty?`F-${f}-${hb?'lo':'hi'}`:f+'-'+BANDS[b],nw=noteEnd(id);S.endName=name;S.endY=y;
 const who=f==='NO'?'No single faction':FAC[f][0];
 const top=`You held the sky for ${y} years. ${fmtPop(S.popT+S.off)} people survive, ${S.surv.toFixed(0)}% of the world you started with.`;
 showOver(name,top,fifty,`<p class="endk">${who} · ${['a world that kept most of its people','a world that lost a great many people','a world with very few people left'][b]}</p><p>${esc(txt(c))}</p>${endLines()}${ledger(c)}${endTag(id,nw)}`)}
function fallEnding(y){const c=endCtx();let k=Object.entries(S.loss).sort((a,b)=>b[1]-a[1])[0];k=k?k[0]:'impact';if(S.vis&&S.vis.st==='arrived')k='wand';if(S.wake&&S.wake.st==='arrived')k='wake';if(S.off>=P0*.12)k='exodus';if(!FALLS[k])k='impact';
 const[name,txt]=FALLS[k],id='fall-'+k,nw=noteEnd(id),bst=store.get('best',0);S.endName=name;
 showOver(name,`You held out for ${y.toFixed(1)} years. ${k==='exodus'?`${fmtPop(S.popT)} people are left on Earth, and ${fmtPop(S.off)} are safe off-world.`:`Only ${fmtPop(S.popT+S.off)} people remain, too few to hold the world together.`}${bst?' Best: '+bst+' years.':''}`,false,
  `<p class="endk">Civilisation has collapsed</p><p>${esc(txt)}</p>${k!=='wand'&&k!=='wake'?endLines():''}${ledger(c)}${endTag(id,nw)}`)}
function showEndsFound(){const el=$('endsN');if(!el)return;const n=endsSeen().length;el.textContent=n?`Endings found: ${n} of ${ENDN}`:'';el.style.display=n?'':'none'}
