/* Orbital Guardian · save.js  (new in v2)
   Load order 12. Autosave and resume. */
/* ================= save / load =================
   One autosave slot in localStorage ('og5_save'). Written at the end of every year and whenever the tab is hidden,
   cleared when a run ends. The planet itself is rebuilt from the saved seed, so only what changed is stored. */
function clearSave(){try{localStorage.removeItem('og5_save')}catch(e){}}
const v3=v=>[+v.x.toFixed(3),+v.y.toFixed(3),+v.z.toFixed(3)];
function saveGame(){if(!S.started||S.over||S.train||(S.won&&$('over').style.display!=='none'))return;const r2=x=>Math.round(x*100)/100;
 const keep=['t','cr','tier','extraCap','buys','nid','tid','did','cid','bid','ast_t','thr_t','alien_t','deep_t','dir_t','chron','loss','fac','projMul','ms','sp','healAcc','off','rq','popHist','yearN','deferred','speed','autoP','deep','pend','chart','vis','won','endY','act','plan','wake','wakeHtml','ask','echo','floor','floorAll','hist','perm','noRiftT'],s={};
 for(const k of keep)s[k]=S[k];s.unl=[...S.unl];s.offer=S.offer||!!S.hand;s.yr0=S.yr0?{pop:S.yr0.pop,born:S.yr0.born,lost:S.yr0.lost,up:[]}:null;
 store.set('save',{v:SAVE_V,seed:SEED,at:Date.now(),rot:planet.rotation.y,capk:CAPK,s,
  cs:cells.map(c=>c.s).join(''),pop:cells.map(c=>r2(c.pop)),heat:cells.filter(c=>c.heat>0).map(c=>[c.idx,r2(c.heat)]),
  cities:S.cities.map(c=>[c.id,c.name,c.cell.idx,c.lvl,c.born,c.up]),blds:S.blds.map(b=>[b.id,b.k,b.cell.idx,b.ch,b.cd]),act:S.active.map(a=>[a.c.id,a.until]),
  pl:S.pl.map(p=>({id:p.id,hull:p.hull,layer:p.layer,inc:p.inc,incT:p.incT,node:p.node,th:p.th,trim:p.trim,hp:p.hp,fuel:p.fuel,slots:p.slots,rf:p.rf})),sel:S.sel?S.sel.id:null,
  thr:S.thr.map(h=>({ci:h.c.idx,ki:h.ki,t:h.t,T:h.T,seen:h.seen})),
  ast:S.ast.map(a=>a.k==='rock'?{k:'rock',p:v3(a.pos),v:v3(a.vel),sz:a.size,cm:a.comet,ir:a.iron?a.hp:0,shd:!!a.shd,wv:a.wv||0}:a.k==='alien'?{k:'alien',p:v3(a.pos),v:v3(a.vel),dv:!!a.dive,hp:a.hp}:{k:'mother',p:v3(a.pos),hp:a.hp,st:a.spawnT,bt:a.beamT})})}
/* a save from before v4 keeps its old collapse line (5%, counting people off-world), and what it remembers is rebuilt from what it did record */
function oldSave(s){if(s.hist)return{};const L=s.loss||{};return{act:1,floor:5,floorAll:true,won:false,echo:[],perm:{},plan:null,wake:null,ask:null,hist:{crude:Math.round((L.crude||0)/.6),lost:(s.chron||[]).filter(c=>/^Lost /.test(c.t)).length,fail:(s.chron||[]).filter(c=>/^A deep strike failed/.test(c.t)).length,frag:(s.chron||[]).filter(c=>/^Fragmented/.test(c.t)).length,card:Object.fromEntries((s.chron||[]).map(c=>{const k=CARDS.find(x=>c.t.endsWith(': '+x.n+'.'));return k?[k.id,c.y]:null}).filter(Boolean))}}}
function loadGame(d){CAPK=d.capk;planet.rotation.y=d.rot;planet.updateMatrixWorld();
 const s=d.s;Object.assign(S,s,{unl:new Set(s.unl),chart:s.chart||[],vis:s.vis||null,...oldSave(s)});
 cells.forEach((c,i)=>{c.s=+d.cs[i];c.pop=d.pop[i];c.heat=0;updCell(c)});for(const[i,h]of d.heat)cells[i].heat=h;S.popT=cells.reduce((a,c)=>a+c.pop,0);
 for(const[id,name,ci,lvl,born,up]of d.cities){const ct=addCity(cells[ci],lvl,name);Object.assign(ct,{id,born,up})}
 for(const[id,k,ci,ch,cd]of d.blds){const b=mkBld(k,cells[ci]);Object.assign(b,{id,ch,cd})}
 S.active=d.act.map(([id,until])=>({c:CARDS.find(c=>c.id===id),until})).filter(a=>a.c);
 for(const o of d.pl){const p=addPlat(o.hull,o.layer,o.inc);Object.assign(p,o,{cd:o.slots.map(()=>0)});buildMods(p);p.pos=orbitPos(p,p.th);p.obj.position.copy(p.pos);orientPlat(p)}
 S.sel=S.pl.find(p=>p.id===d.sel)||S.pl[0]||null;
 for(const o of d.thr)spawnThr(o);
 for(const a of d.ast){if(a.k==='rock'){const r=addRock(V(...a.p),V(...a.v),a.sz,a.cm,!!a.ir);if(a.ir)r.hp=a.ir;r.shd=a.shd;if(a.wv)r.wv=a.wv}else if(a.k==='alien'){const r=addAlien(V(...a.p),a.dv);r.vel.set(...a.v);r.hp=a.hp}else{spawnMother(V(...a.p));const m=S.ast[S.ast.length-1];m.pos.set(...a.p);m.obj.position.copy(m.pos);Object.assign(m,{hp:a.hp,spawnT:a.st,beamT:a.bt})}}
 Object.assign(S,{nid:s.nid,tid:s.tid,cid:s.cid,bid:s.bid,chron:s.chron});calcIM();calcPower();cityDirty=true;
 log(`Resumed from the autosave (year ${Math.floor(S.t/YEAR)+1}).`)}
addEventListener('visibilitychange',()=>{if(document.hidden)saveGame()});addEventListener('pagehide',()=>saveGame());
