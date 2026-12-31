/* Screens, input and the main loop. */
let sayT=0,noteT=0,offer=[],hudK='',last=0,slow=0,fr=0;
const MENU=['title','daily','garage','guide','settings'],SHEETS=['title','daily','garage','guide','settings','boon','prep','paused','over'],fmt=n=>Math.round(n).toLocaleString('en-US');
function say(a,b=''){if(demo||bot)return;const s=$('say');s.textContent=a;if(b){const m=document.createElement('small');m.textContent=b;s.append(m)}s.classList.add('on');sayT=2.300}
function toast(t){$('note').textContent=t;$('note').classList.add('on');noteT=3.200}
function show(){for(const k of SHEETS)$(k).hidden=mode!==k;const menu=MENU.includes(mode);$('hud').hidden=menu||mode==='breach';$('pause').hidden=mode!=='play';$('grease').hidden=mode!=='play';if(mode!=='play'){joy=null;if(mode!=='prep'){$('say').classList.remove('on');sayT=0}}const e=$(mode);if(e)e.scrollTop=0}

/* Home */
function home(){demo=true;mode='title';reset();demoWave();const d=today(),ch=choresFor(d),dd=dailyFor(d);
  $('news').hidden=SV.runs>0;$('chw').hidden=!SV.runs;$('cp').textContent='+'+CHOREPAY+' each';
  $('chl').innerHTML=ch.map(c=>{const p=SV.ch.p[c.k]||0,ok=SV.ch.done[c.k];return`<li class="${ok?'ok':''}"><span>${c.n}</span><span>${ok?'Done':fmt(p)+'/'+c.t}</span><div><i style="width:${p/c.t*100}%"></i></div></li>`}).join('');
  $('play').textContent=SV.runs?'Defend the house':'Decline update';$('dt').textContent=SV.days[d]!==undefined?'Best '+fmt(SV.days[d])+'. Beat it':dd.mods.map(m=>m.n).join(' + ');$('gt').textContent=fmt(SV.pts)+' coupons';
  const s=saved?.v===2&&(!saved.day||saved.day===d);$('cont').hidden=!s;if(s)$('cont').textContent=`Continue ${saved.day?'daily':'run'} from wave ${saved.w}`;show()}
document.querySelectorAll('[data-home]').forEach(b=>b.onclick=home);

/* Daily */
function dailyUI(){mode='daily';const d=today(),dd=dailyFor(d),s=streak();
  $('dm').innerHTML=dd.mods.map(m=>`<div><b>${m.n}</b>${m.d}</div>`).join('')+`<div><b>${WEAPONS[dd.wpn].n} + ${BOONS[dd.boon].n}</b>Everyone starts with these. Ten waves, garage upgrades off.</div>`;
  const t=new Date();$('dw').innerHTML=Array.from({length:7},(_,i)=>{const q=new Date(t);q.setDate(t.getDate()-6+i);return`<span class="${SV.days[dayKey(q)]!==undefined?'f':''}">${'SMTWTFS'[q.getDay()]}</span>`}).join('');
  const m=1440-t.getHours()*60-t.getMinutes(),b=SV.days[d];$('dgo').textContent=b===undefined?"Start today's sweep":'Try to beat '+fmt(b);$('nm').value=SV.name;board();
  $('dw').insertAdjacentHTML('beforeend',`<div style="grid-column:1/-1;font-weight:500;font-size:14px">${s?s+' day streak. ':''}Next sweep in ${m>59?Math.floor(m/60)+' h':m+' min'}</div>`);show()}
function board(){const on=dbReady;$('nml').hidden=!on;const d=dayKey(),l=scores.filter(o=>o.day===d).slice(0,8);$('lbh').hidden=!l.length;$('lb').textContent='';l.forEach((o,i)=>{const li=document.createElement('li'),a=document.createElement('span'),b=document.createElement('b');a.textContent=(i+1)+'. '+String(o.name||'').slice(0,18);b.textContent=fmt(o.score);if(o.me)li.className='me';li.append(a,b);$('lb').append(li)})}
scoresCb=board;$('nm').onchange=()=>{SV.name=$('nm').value.trim().slice(0,18);save();const d=dayKey();if(SV.days[d]!==undefined)postScore(d,SV.days[d],0)};

/* Garage */
function garageUI(){mode='garage';$('gp').textContent=fmt(SV.pts)+' coupons';
  $('gw').innerHTML=Object.entries(WEAPONS).map(([k,w])=>`<div class="item"><span><b>${w.n}</b><small>${w.d}</small></span><button data-w="${k}" ${SV.wpn===k||!SV.own[k]&&SV.pts<w.c?'disabled':''}>${SV.wpn===k?'In hand':SV.own[k]?'Use':w.c}</button></div>`).join('');
  $('gu').innerHTML=Object.entries(GARAGE).map(([k,g])=>{const l=SV.up[k]||0,c=g.c*(l+1);return`<div class="item"><span><b>${g.n}</b><small>${g.d}</small>${Array.from({length:g.m},(_,i)=>`<u class="${i<l?'f':''}"></u>`).join('')}</span><button data-g="${k}" ${l>=g.m||SV.pts<c?'disabled':''}>${l>=g.m?'Maxed':c}</button></div>`}).join('')}
$('garage').onclick=e=>{const w=e.target.closest('[data-w]')?.dataset.w,g=e.target.closest('[data-g]')?.dataset.g,y=$('garage').scrollTop;if(w){if(!SV.own[w]){if(SV.pts<WEAPONS[w].c)return;SV.pts-=WEAPONS[w].c;SV.own[w]=1}SV.wpn=w}else if(g){const l=SV.up[g]||0,c=GARAGE[g].c*(l+1);if(SV.pts<c||l>=GARAGE[g].m)return;SV.pts-=c;SV.up[g]=l+1}else return;Z.buy();save();G.wpn=SV.wpn;garageUI();$('garage').scrollTop=y};

/* Field guide, stickers, settings */
function guideUI(){mode='guide';const p=portraits(),L=SV.life;$('gd').innerHTML=Object.keys(FOES).map(k=>{const n=L['k_'+k]||0,f=FOES[k];return`<div class="foe ${n?'':'no'}"><i><img alt="" src="${p[k]}"></i><span><b>${n?f.n||f.boss:'Not met yet'}</b><span>${n?GUIDE[k]:f.boss?'Something large.':'Hold more waves to find out.'}</span>${n?`<small>${fmt(n)} destroyed</small>`:''}</span></div>`}).join('');
  const got=STICKERS.filter(s=>SV.stk[s.n]).length;$('sth').textContent=`Stickers, ${got} of ${STICKERS.length} (+${STICKERPAY} coupons each)`;$('st').innerHTML=STICKERS.map(s=>`<div class="stk ${SV.stk[s.n]?'f':''}"><b>${s.n}</b><i>${SV.stk[s.n]?'Earned':fmt(Math.min(s.t,L[s.k]||0))+'/'+fmt(s.t)}</i><span>${s.d}</span></div>`).join('');show()}
$('toGuide').onclick=guideUI;
let setFrom='title';const OPTS=[['mute','Sound',[['On',0],['Off',1]]],['nomus','Music',[['On',0],['Off',1]]],['num','Damage numbers',[['On',1],['Off',0]]],['noshake','Screen shake',[['On',0],['Off',1]]],['gfx','Graphics',[['Auto','auto'],['Low','low'],['High','high']]],['season','Season',[['Auto','auto'],['Sun','summer'],['Leaf','autumn'],['Snow','winter']]]];
function setUI(){$('sets').innerHTML=OPTS.map(([k,n,o])=>`<div class="opt"><span>${n}</span><div>${o.map(([t,v],i)=>`<button data-o="${k}" data-i="${i}" aria-pressed="${SV[k]===v}">${t}</button>`).join('')}</div></div>`).join('')}
$('sets').onclick=e=>{const b=e.target.closest('[data-o]');if(!b)return;const k=b.dataset.o,v=OPTS.find(o=>o[0]===k)[2][b.dataset.i][1];if(SV[k]===v)return;SV[k]=v;save();if(k==='gfx')applyGfx();if(k==='season'){scenery();applyGfx()}setUI();Z.buy()};
$('toSet').onclick=$('toSet2').onclick=()=>{setFrom=mode;mode='settings';setUI();show()};$('setBack').onclick=()=>{if(setFrom==='paused'){mode='paused';show()}else home()};

/* Boons */
function boonUI(re){if(!re)G.rolled=G.rolled||0;offer=offers();$('bh').textContent=offer.length?`Wave ${G.w-1} held. Pick one.`:'Fully upgraded';
  const card=k=>{if(k[0]==='*'){const f=FUSE[k.slice(1)];return`<button class="card fuse" data-k="${k}" style="--c:#6b3a00"><svg viewBox="0 0 32 32"><path d="${I[f.i]}"/></svg><span><b>${f.n}</b><span>${f.d}</span><em>Fusion: ${f.of.map(o=>BOONS[o].n).join(' + ')}</em></span></button>`}
    const b=BOONS[k],l=lv(k)+1;let em='';const f=Object.values(FUSE).find(f=>f.of.includes(k)&&f.of.some(o=>o!==k&&lv(o)));if(f)em='Fuses with '+BOONS[f.of.find(o=>o!==k)].n+' at level 2';else{const m=Object.keys(BOONS).find(o=>lv(o)&&((b.w||[]).includes(o)||(BOONS[o].w||[]).includes(k)));if(m)em='Works with '+BOONS[m].n}
    return`<button class="card" data-k="${k}" style="--c:${b.c}"><svg viewBox="0 0 32 32"><path d="${I[b.i]}"/></svg><span><b>${b.n}${l>1?' '+l:''}</b><span>${b.d(l)}</span>${em?`<em>${em}</em>`:''}</span></button>`};
  $('cards').innerHTML=offer.map(card).join('')||'<button class="go" data-k="">Take 40 scrap</button>';$('roll').hidden=!offer.length||G.rolls<1;$('roll').textContent=`Reroll (${G.rolls} left)`}
$('cards').onclick=e=>{const b=e.target.closest('[data-k]');if(b)take(b.dataset.k)};$('roll').onclick=()=>{if(G.rolls<1)return;G.rolls--;G.rolled=(G.rolled||0)+1;store();boonUI(1)};

/* Fortify */
function prepUI(){const s=Math.floor(G.scrap),f=fixCost(),wn=wp().n.toLowerCase();
  $('tools').innerHTML=Object.entries(TOOLS).map(([k,t])=>`<button data-t="${k}" class="${s<price(t.c)?'no':''}" aria-pressed="${tool===k}">${t.n}<small>${price(t.c)}</small></button>`).join('');
  $('ups').innerHTML=`<button data-u="fix" class="${!f||s<1?'no':''}">Repair all<small>${f?f+' scrap':'all good'}</small></button><button data-u="tier" class="${G.tier>4||s<tierCost()?'no':''}">${G.tier>4?'Best '+wn:TIERS[G.tier+1]+' '+(wn.length>8?'weapon':wn)}<small>${G.tier>4?'maxed':tierCost()+' scrap'}</small></button><button data-u="rein" class="${s<reinCost()?'no':''}">Thicker boards<small>${reinCost()} scrap</small></button>`;
  const{d}=compose(),nx=Object.entries(d).sort((a,b)=>!!FOES[b[0]].boss-!!FOES[a[0]].boss||b[1]-a[1]);$('start').innerHTML='Start '+(G.w>lastWave()?'overtime '+(G.w-lastWave()):'wave '+G.w)+`<span id="next">${nx.slice(0,3).map(([k,n])=>FOES[k].boss||n+' '+FOES[k].n.toLowerCase()+(n>1?'s':'')).join(', ')}${nx.length>3?' and more':''}</span>`}
$('tools').onclick=e=>{const b=e.target.closest('[data-t]');if(b){tool=b.dataset.t;say(TOOLS[tool].n,TOOLTIP[tool]);prepUI()}};$('ups').onclick=e=>{const b=e.target.closest('[data-u]');if(b)buy(b.dataset.u)};

/* End of a run */
function finish(win){
  if(demo){reset();demoWave();return}if(bot){mode='over';return}if(!win&&mode==='play'){store(true);mode='breach';cutT=slowmo=0;breachT=calm?.6:3;shake=22;Z.bad();G.boards=[0,0,0];hero.down=1;say('Homebreach!');shots=[];cats=[];ups=[];const s=$('say').classList.contains('on');show();if(s){$('say').classList.add('on');sayT=2.200}return}
  mode='over';G.party=win;if(!win)store(true);
  const held=G.w-1,paid=G.paid||0;let c=Math.round(G.score/700)+held*2,extra='';SV.runs+=win||!G.won?1:0;SV.hi=G.day?SV.hi:Math.max(SV.hi,G.score);const rec=!G.day&&G.score>=SV.hi&&SV.runs>1;
  if(G.day){const d=G.day,first=SV.days[d]===undefined;if(first){SV.days[d]=0;const s=streak(),b=20+Math.min(7,s)*10;SV.pts+=b;extra=` and +${b} for a ${s} day streak`}if(G.score>SV.days[d]||first){SV.days[d]=Math.round(G.score);postScore(d,SV.days[d],held)}chore('daily');chore('streak',streak())}else if(win)chore('won');
  const dm=Object.entries(G.dm).sort((a,b)=>b[1]-a[1]).slice(0,5),mx=dm[0]?.[1]||1,tot=Object.values(G.dm).reduce((a,b)=>a+b,0)||1;$('dmg').innerHTML=dm.map(([k,v])=>`<div><span>${k}</span><u style="width:${Math.max(4,v/mx*100)}%"></u><b>${Math.round(v/tot*100)}%</b></div>`).join('');
  SV.pts+=Math.max(0,c-paid);G.paid=c;save();if(win&&saved){saved.paid=c;try{localStorage.setItem(RK,JSON.stringify(saved))}catch(e){}}
  $('oh').textContent=win?'Update uninstalled':'Homebreach';$('op').textContent=win?(G.day?'Today\'s sweep is done. The house stands.':'The house is still yours. The neighborhood is not so lucky.'):'They got in. Your thermostat is now in charge.';
  $('os').innerHTML=[[fmt(G.score),'score'],[held,'waves held'],[fmt(G.kills),'appliances']].map(([a,b])=>`<div><span class="big">${a}</span>${b}</div>`).join('');$('oc').textContent=(rec?'New best score! ':'')+`+${fmt(Math.max(0,c-paid))} coupons${extra}`;$('more').hidden=!win;$('again').textContent=G.day?'Try the daily again':'Sweep again';show()}
$('more').onclick=()=>{G.party=0;mode='boon';store();boonUI();show()};
function begin(run,day){demo=false;wake();if(run){reset(run.day);const s=run.stage,o={...run};delete o.stage;delete o.v;Object.assign(G,JSON.parse(JSON.stringify(o)));clearField();if(s==='boon'){mode='boon';boonUI()}else{mode='prep';prepUI()}show()}else{reset(day);G.hint=SV.runs===0;if(G.scrap>=12){mode='prep';prepUI();show()}else startWave()}}
$('play').onclick=()=>begin();$('again').onclick=()=>begin(null,G.day&&today());$('cont').onclick=()=>begin(saved);$('dgo').onclick=()=>begin(null,today());$('toDaily').onclick=dailyUI;$('toGarage').onclick=()=>{garageUI();show()};
$('start').onclick=()=>{wake();store();startWave()};
function pauseIt(){if(mode!=='play')return;mode='paused';$('have').textContent=[...Object.keys(G.f).map(k=>FUSE[k].n),...Object.keys(G.b).map(k=>BOONS[k].n+(lv(k)>1?' '+lv(k):''))].join(', ')||'No boons yet.';show()}
$('pause').onclick=pauseIt;$('res').onclick=()=>{wake();mode='play';show()};$('quit').onclick=()=>{finish(false);$('oh').textContent='Run ended';$('op').textContent='You left the house to it.'};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseIt()});

/* Input: drag to move, quick tap for Big Sweep */
const cv=$('gl'),at=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H]};let tap=null;
cv.addEventListener('pointerdown',e=>{e.preventDefault();document.activeElement?.blur?.();wake();const[x,y]=at(e);
  if(mode==='prep'){let b=-1,bd=46;for(let i=0;i<9;i++){const q=plotXY(i),p=pj(q.x,q.y),d=Math.hypot(p[0]-x,(p[1]-y)*1.500);if(d<bd){bd=d;b=i}}if(b>=0)build(b);return}
  if(mode!=='play')return;if(joy){bigSweep();return}tap={t:performance.now(),x,y};joy={id:e.pointerId,x,y,dx:0,dy:0};try{cv.setPointerCapture(e.pointerId)}catch(_){}});
cv.addEventListener('pointermove',e=>{if(!joy||joy.id!==e.pointerId)return;const[x,y]=at(e);joy.dx=x-joy.x;joy.dy=y-joy.y;const d=Math.hypot(joy.dx,joy.dy);if(d>20)G.hint=0;if(d>54){joy.x+=joy.dx*(1-54/d);joy.y+=joy.dy*(1-54/d);joy.dx=x-joy.x;joy.dy=y-joy.y}});
cv.addEventListener('pointerup',e=>{if(joy?.id!==e.pointerId)return;const[x,y]=at(e);if(tap&&performance.now()-tap.t<240&&Math.hypot(x-tap.x,y-tap.y)<12)bigSweep();joy=null});
for(const t of['pointercancel','lostpointercapture'])cv.addEventListener(t,e=>{if(joy?.id===e.pointerId)joy=null});
const kn=e=>e.key.length===1?e.key.toLowerCase():e.key;
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;keys[kn(e)]=1;if(e.key===' '&&mode==='play'){e.preventDefault();bigSweep()}if(e.key==='Escape'||kn(e)==='p'){if(mode==='play')pauseIt();else if(mode==='paused')$('res').click()}});addEventListener('keyup',e=>{keys[kn(e)]=0});addEventListener('blur',()=>{for(const k in keys)keys[k]=0;joy=null});

/* Loop */
function demoWave(){G.b={void:1,static:1,cat:1};G.w=3;G.q=[];G.t=0;for(let i=0;i<14;i++)spawn({k:pick(['dust','dust','toast','fryer','mower','drone','bell']),x:R(30,W-30),y:R(60,HY-260),el:i===5});cats=[{x:260,y:HY-60,cd:0,ph:0,i:0}]}
function hud(){const k=[G.w,Math.floor(G.scrap),mode,Math.round(G.score),Math.floor(mult()*2)].join();if(k!==hudK){hudK=k;$('wv').textContent=G.w>lastWave()?'OT '+(G.w-lastWave()):'Wave '+G.w;$('sc').textContent=Math.floor(G.scrap);$('pts').textContent=fmt(G.score)+(mult()>1?'  x'+mult():'')}
  $('pb').style.width=(mode==='play'||mode==='paused'?clamp(G.dead/(G.total||1),0,1)*100:0)+'%';const b=mode==='play'&&G.breach>.02;$('warn').hidden=!b;if(b)$('br').style.width=G.breach*100+'%';
  if(mode==='play'){const g=$('grease'),f=G.grease>=1;g.classList.toggle('full',f);g.firstElementChild.style.width=G.grease*100+'%';const t=f?'Tap for Big Sweep':'Elbow grease';if(g.lastElementChild.textContent!==t)g.lastElementChild.textContent=t}}
function frame(t){requestAnimationFrame(frame);const raw=t-last,dt=Math.min(.05,raw/1000||0);last=t;const menu=MENU.includes(mode)&&demo;
  if(mode==='play'){let k=1;if(cutT>0){cutT-=dt;const b=foes.find(f=>f.f.boss);k=b?b.y>40?0:.8:1.300;if(cutT<=0||calm)cutT=0}else if(slowmo>0){slowmo-=dt;k=calm?1:.3}update(dt*k)}
  else if(mode==='breach'){updBreach(dt);if(breachT<=0){mode='lost';finish(false)}}
  else if(mode==='over'&&G.party){T+=dt;updFx(dt);for(const b of bits){b.t-=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.h=Math.max(1,b.h+b.vh*dt);b.vh-=160*dt}bits=bits.filter(b=>b.t>0)}
  else if(menu&&!calm){const m=mode;mode='title';update(dt);mode=m;if(foes.length<9)spawn({k:pick(['dust','dust','dust','toast','fryer','drone','mower','crawler','bell']),x:R(30,W-30)});if(G.boards.some(b=>b<40))G.boards=G.boards.map(()=>G.bmax)}else T+=dt;
  shake=Math.max(0,shake-dt*32);if(sayT>0&&(sayT-=dt)<=0)$('say').classList.remove('on');if(noteT>0&&(noteT-=dt)<=0)$('note').classList.remove('on');render(dt);hud();music();const cu=$('cut'),c1=cutT>0&&cutT<2.900&&mode==='play';if(c1!==cu.classList.contains('on')){cu.classList.toggle('on',c1);$('grease').hidden=c1||mode!=='play';if(c1){cu.children[0].textContent=FOES[bossCut].boss;cu.children[1].textContent=BOSSLINE[bossCut]}}
  const bs=mode==='play'&&cutT<=0&&foes.find(f=>f.f.boss);$('boss').hidden=!bs;if(bs){$('boss').firstElementChild.textContent!==bs.f.boss&&($('boss').firstElementChild.textContent=bs.f.boss);$('boss').querySelector('i').style.width=bs.hp/bs.max*100+'%'}
  if(raw<200){slow+=raw;if(++fr>=90){const a=slow/fr;slow=fr=0;if(a>23&&SV.gfx==='auto'){if(quality>1.600)quality=Math.max(1.500,quality-.5),size();else if(gfx.ink){gfx.ink=false;outlines.forEach(o=>o.visible=false)}else if(sun.castShadow)sun.castShadow=false;else if(gfx.grass){gfx.grass=false;sceneG.userData.grass.visible=false}else if(quality>1)quality=1,size()}}}}
try{saved=JSON.parse(localStorage.getItem(RK));if(!(saved?.w>0))saved=null}catch(e){}
view3=init3();reset();
if(!view3){size();$('toGuide').disabled=true;$('play').textContent='This browser can\'t show 3D';$('toDaily').disabled=$('toGarage').disabled=true}
else{size();applyGfx();addEventListener('resize',size);const boot=d=>{if(d?.v===2)saved=d;$('play').disabled=false;home();requestAnimationFrame(frame);connect(()=>{if(mode==='title')home()})};const hot=window.claude?.hot;try{hot?.snapshot?.(()=>saved||{})}catch(e){}hot?.ready?hot.ready(boot):boot(hot?.data)}
