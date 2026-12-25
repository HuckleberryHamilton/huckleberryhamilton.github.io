/* Progress. Kept in this browser, and in the artifact's private per-person store when it's available. */
let SV={v:2,rev:0,pts:0,up:{},own:{broom:1},wpn:'broom',best:0,runs:0,hi:0,days:{},ch:{day:'',p:{},done:{}},name:'',mute:0,nomus:0,num:1,noshake:0,gfx:'auto',season:'auto',life:{},stk:{}},DB=null,UID=null,dbTimer=0,dbReady=false,scoresCb=null,scores=[];
const SK='smartsweep_save2';
try{const o=JSON.parse(localStorage.getItem(SK));if(o?.v===2)SV={...SV,...o}}catch(e){}
function save(){SV.rev++;const k=Object.keys(SV.days).sort();while(k.length>40)delete SV.days[k.shift()];try{localStorage.setItem(SK,JSON.stringify(SV))}catch(e){}
  if(DB&&dbReady){clearTimeout(dbTimer);dbTimer=setTimeout(()=>DB.doc('data/users/'+UID+'/save').set({json:JSON.stringify(SV),rev:SV.rev}).catch(()=>{}),900)}}
async function connect(onLoad){try{
  if(!window.claude?.use)return;const[db,user]=await Promise.all([claude.use('db'),claude.use('user')]);if(!db||!user)return;
  UID=await user.id();if(!UID)return;DB=db;
  const s=await db.doc('data/users/'+UID+'/save').get();if(s.metadata?.fromCache&&!s.exists)return;
  if(s.exists){const o=JSON.parse(s.data().json);if(o?.v===2&&o.rev>SV.rev){SV={...SV,...o};try{localStorage.setItem(SK,JSON.stringify(SV))}catch(e){}}}
  dbReady=true;onLoad();
  let day=dayKey();db.collection('scores').where('day','==',day).onSnapshot(q=>{scores=q.docs.map(d=>({me:d.id===UID,...d.data()})).filter(o=>typeof o.score==='number').sort((a,b)=>b.score-a.score);scoresCb&&scoresCb()},()=>{});
}catch(e){}}
function postScore(day,score,wave){if(DB&&dbReady)DB.doc('scores/'+UID).set({day,score,wave,name:(SV.name||'Anonymous homeowner').slice(0,18)}).catch(()=>{})}
const today=()=>{const d=dayKey();if(SV.ch.day!==d)SV.ch={day:d,p:{},done:{}};return d};
function chore(k,n=1){if(demo||bot)return;for(const s of STICKERS)if(s.k===k&&!SV.stk[s.n]&&(s.max?n:(SV.life[k]||0)+n)>=s.t){SV.stk[s.n]=1;SV.pts+=STICKERPAY;toast('Sticker earned: '+s.n+'. +'+STICKERPAY+' coupons')}
  const mx=STICKERS.some(s=>s.k===k&&s.max);SV.life[k]=mx?Math.max(SV.life[k]||0,n):(SV.life[k]||0)+n;const d=today();for(const c of choresFor(d)){if(c.k!==k||SV.ch.done[k])continue;const v=c.max?Math.max(SV.ch.p[k]||0,n):(SV.ch.p[k]||0)+n;SV.ch.p[k]=Math.min(v,c.t);if(v>=c.t){SV.ch.done[k]=1;SV.pts+=CHOREPAY;toast('Chore done: '+c.n+'. +'+CHOREPAY+' coupons');save()}}}
function streak(){let n=0,d=new Date();if(SV.days[dayKey(d)]===undefined)d.setDate(d.getDate()-1);while(SV.days[dayKey(d)]!==undefined){n++;d.setDate(d.getDate()-1)}return n}
