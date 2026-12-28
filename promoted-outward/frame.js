/* Promoted outward: the gun bubble around the view. Lays Ham's art (art/*.webp, numbers in art/art.js)
   to fit any screen, and keeps the glass layer, where cracks live. game.js draws the instruments into the windows. */
window.POFrame=(()=>{
const A=window.PO_ART,img={},want=['frame','compass','gauge','podLeft','podRight'];let ready=0,W=1,H=1,R=1,L=null;
const fc=document.getElementById('frame'),fx=fc.getContext('2d'),gc=document.getElementById('glass'),gx=gc.getContext('2d');
for(const k of want){const i=new Image();i.onload=()=>{if(++ready===want.length&&L)paint()};i.src='art/'+A[k].src;img[k]=i}
const clamp=(v,a,b)=>v<a?a:v>b?b:v;

/* ---------- a strip of riveted metal laid along any curve, slice by slice, without stretching the rivets ---------- */
function lens(p){const l=[0];for(let i=1;i<p.length;i++)l.push(l[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));return l}
function at(p,l,t){/* point and unit tangent at length t */t=clamp(t,0,l[l.length-1]);let i=1;while(i<l.length-1&&l[i]<t)i++;const a=p[i-1],b=p[i],s=l[i]-l[i-1]||1,k=(t-l[i-1])/s,dx=(b[0]-a[0])/s,dy=(b[1]-a[1])/s;return[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,dx,dy]}
function strip(im,src,sw,dst,sc,grow){/* sc: art pixels to screen pixels; grow(t) widens the strip along its length */
  const ls=lens(src),ld=lens(dst),Ls=ls[ls.length-1],Ld=ld[ld.length-1],step=4;
  for(let t=0;t<Ld;t+=step){const tc=Math.min(t+step/2,Ld),D=at(dst,ld,tc);let u=(tc/sc)%(2*Ls),dir=1;if(u>Ls){u=2*Ls-u;dir=-1}/* run out of art: walk back along it */
    const S=at(src,ls,u),sv=sc*(grow?grow(tc):1),Tdx=D[2],Tdy=D[3],Ndx=-Tdy,Ndy=Tdx,Tsx=S[2],Tsy=S[3],Nsx=-Tsy,Nsy=Tsx;
    const m00=sc*dir*Tdx*Tsx+sv*Ndx*Nsx,m01=sc*dir*Tdx*Tsy+sv*Ndx*Nsy,m10=sc*dir*Tdy*Tsx+sv*Ndy*Nsx,m11=sc*dir*Tdy*Tsy+sv*Ndy*Nsy;
    const hw=sw*sv*.75,hl=step/2+.7;fx.save();fx.beginPath();fx.moveTo(D[0]-Tdx*hl-Ndx*hw,D[1]-Tdy*hl-Ndy*hw);fx.lineTo(D[0]+Tdx*hl-Ndx*hw,D[1]+Tdy*hl-Ndy*hw);fx.lineTo(D[0]+Tdx*hl+Ndx*hw,D[1]+Tdy*hl+Ndy*hw);fx.lineTo(D[0]-Tdx*hl+Ndx*hw,D[1]-Tdy*hl+Ndy*hw);fx.clip();
    fx.transform(m00,m10,m01,m11,D[0]-(m00*S[0]+m01*S[1]),D[1]-(m10*S[0]+m11*S[1]));const r=sw+step/sc+4,x0=clamp(S[0]-r,0,im.width-1),y0=clamp(S[1]-r,0,im.height-1);
    fx.drawImage(im,x0,y0,Math.min(2*r,im.width-x0),Math.min(2*r,im.height-y0),x0,y0,Math.min(2*r,im.width-x0),Math.min(2*r,im.height-y0));fx.restore()}}

/* ---------- where everything goes on this screen ---------- */
function layout(w,h){const F=A.frame,G=A.gauge,C=A.compass,m=Math.min(w,h),o={w,h};
  const sb=Math.min(w/1024,h*.14/(1024-F.railEnd)),sp=Math.min((w-8)/G.w,h*.23/G.h,.56),sc=clamp(m*(w<h?.125:.13)/C.window.r,.2,.36);let sd=clamp(m*.2/(A.podLeft.box[2]-A.podLeft.box[0]),.25,.62);
  o.sb=sb;o.plate={s:sp,x:(w-G.w*sp)/2,y:h-2-G.h*sp};o.plate.wins=G.windows.map(q=>({x:o.plate.x+q.x*sp,y:o.plate.y+q.y*sp,r:q.r*sp}));
  o.baseTop=o.plate.y-8-(935-F.railEnd)*sb;o.baseBot=o.baseTop+(1024-F.railEnd)*sb;
  const ex=Math.max(0,w-1024*sb),pw=(F.mid[1]-F.mid[0])*sb;o.mid={n:ex>0?Math.ceil(ex/pw):0};o.mid.k=o.mid.n?ex/(o.mid.n*pw):1;
  o.bx=x=>x<512?x*sb:w-(1024-x)*sb;
  /* rails: the art's own curve, reaching from the base to above the top of the screen */
  const top=-24,fy=(o.baseTop-top)/F.railEnd;o.rk=sb*(w<700?1.3:1.1);
  o.rails=F.rails.map(r=>{const s=r.pts.slice().reverse();return{src:s,w:r.w,dst:s.map(([x,y])=>[o.bx(x),o.baseTop+(y-F.railEnd)*fy])}});
  o.railX=(i,y)=>{const d=o.rails[i].dst;for(let j=1;j<d.length;j++)if(d[j][1]<=y){const a=d[j-1],b=d[j],k=(y-a[1])/(b[1]-a[1]||1);return a[0]+(b[0]-a[0])*k}return d[d.length-1][0]};
  /* compass clamp hangs at the top centre; its arch runs out to each rail */
  const cy0=-12;o.comp={s:sc,x0:w/2-512*sc,y0:cy0,x:w/2,y:cy0+C.window.y*sc,r:C.window.r*sc,bottom:cy0+C.bottom*sc};
  o.arches=[[C.archLeft,0,-1],[C.archRight,1,1]].map(([a,i,sg])=>{const s=a.pts.slice().reverse(),p0=[o.comp.x0+s[0][0]*sc,cy0+s[0][1]*sc],t=[s[0][0]-s[2][0],s[0][1]-s[2][1]],tl=Math.hypot(...t);
    let y1=p0[1]+40;for(let k=0;k<3;k++){const x1=o.railX(i,y1);y1=p0[1]+Math.abs(p0[0]-x1)*.2+8}const x1=o.railX(i,y1),L=Math.hypot(x1-p0[0],y1-p0[1]),c=[p0[0]-t[0]/tl*L*.5,p0[1]-t[1]/tl*L*.5],d=[];
    for(let k=0;k<=40;k++){const u=k/40,v=1-u;d.push([v*v*p0[0]+2*u*v*c[0]+u*u*x1,v*v*p0[1]+2*u*v*c[1]+u*u*y1])}return{src:s,w:a.w,dst:d}});
  /* pods clamp to each rail, low on the glass */
  sd=Math.min(sd,(o.baseTop-(o.arches[0].dst[40][1]+20)-30)/A.podLeft.h);o.pods=[A.podLeft,A.podRight].map((P,i)=>{const yr=o.baseTop-26-(P.h-P.rail[1])*sd,xr=o.railX(i,yr),x=xr-P.rail[0]*sd,y=yr-P.rail[1]*sd,f=b=>[x+b[0]*sd,y+b[1]*sd,x+b[2]*sd,y+b[3]*sd];
    return{s:sd,x,y,box:f(P.box),win:f(P.window.box)}});
  /* glass for cracks, and room for the radio */
  const inner=Math.max(...o.rails[0].dst.filter(p=>p[1]>0).map(p=>p[0]))+o.rails[0].w*o.rk*.5;o.glass={x0:inner,x1:w-inner,y0:Math.max(0,o.comp.bottom*.4),y1:o.baseTop+14*sb};
  const pb=o.pods[0].box,beside=pb[1]<o.arches[0].dst[40][1]+200,left=Math.max(inner+10,14,beside?pb[2]+12:0),room=w/2-o.comp.r*1.35-left;o.radio=room>230?{left,top:Math.max(64,o.arches[0].dst[40][1]+34),width:room}:{left,top:o.comp.bottom+8,width:w-2*left};
  return o}

/* ---------- paint the metal once per size ---------- */
function paint(){if(!L||ready<want.length)return;const F=A.frame,f=img.frame,sb=L.sb;fx.setTransform(R,0,0,R,0,0);fx.clearRect(0,0,W,H);
  /* turret wall below the base */
  const gr=fx.createLinearGradient(0,L.baseBot-10,0,H);gr.addColorStop(0,'#2b2e33');gr.addColorStop(1,'#121417');fx.fillStyle=gr;fx.fillRect(0,L.baseBot-12,W,H-L.baseBot+12);
  /* base: left half, repeated middle slice, right half */
  const y=L.baseTop,hh=1024-F.railEnd,m0=F.mid[0],m1=F.mid[1];fx.drawImage(f,0,F.railEnd,m0,hh,0,y,m0*sb,hh*sb);let x=m0*sb;
  for(let i=0;i<L.mid.n;i++){const ww=(m1-m0)*sb*L.mid.k;fx.drawImage(f,m0,F.railEnd,m1-m0,hh,x-.5,y,ww+1,hh*sb);x+=ww}
  fx.drawImage(f,m0,F.railEnd,1024-m0,hh,x,y,(1024-m0)*sb,hh*sb);
  /* arch to the compass, then the rails over its ends */
  for(const a of L.arches)strip(img.compass,a.src,a.w,a.dst,L.comp.s);
  for(const r of L.rails){const k=L.rk;strip(f,r.src,r.w,r.dst,k,t=>t<40?(sb+(k-sb)*t/40)/k:1)}
  const C=A.compass,c=L.comp;fx.drawImage(img.compass,C.clamp[0],0,C.clamp[1]-C.clamp[0],C.h,c.x0+C.clamp[0]*c.s,c.y0,(C.clamp[1]-C.clamp[0])*c.s,C.h*c.s);
  [img.podLeft,img.podRight].forEach((im,i)=>{const p=L.pods[i];fx.drawImage(im,p.x,p.y,im.width*p.s,im.height*p.s)});
  fx.drawImage(img.gauge,L.plate.x,L.plate.y,A.gauge.w*L.plate.s,A.gauge.h*L.plate.s);
  glass()}

/* ---------- the glass: a faint sheen, and cracks that spider out from each hit ---------- */
let cracks=[],gtime=0;const rnd=(a,b)=>a+Math.random()*(b-a);
function web(x,y,size){/* x,y as fractions of the glass; size as a fraction of the short side. Long straight radial cracks, a ring or two of short chords near the middle, a crushed core */
  const sp=[],n=Math.round(rnd(9,15)),a0=rnd(0,6.28);
  for(let i=0;i<n;i++){let a=a0+i/n*6.283+rnd(-.25,.25),px=0,py=0;const len=size*(Math.random()<.3?rnd(.22,.5):rnd(.6,1.25)),seg=Math.max(4,Math.round(len/.014)),q=[[0,0]];for(let j=0;j<seg;j++){a+=rnd(-.09,.09);px+=Math.cos(a)*len/seg;py+=Math.sin(a)*len/seg;q.push([px,py])}
    sp.push({q,len,a});if(Math.random()<.4){const k=Math.floor(q.length*rnd(.35,.8));let b=a+rnd(.3,.6)*(Math.random()<.5?-1:1),bx=q[k][0],by=q[k][1];const bq=[[bx,by]],bl=len*rnd(.2,.4);for(let j=0;j<5;j++){b+=rnd(-.12,.12);bx+=Math.cos(b)*bl/5;by+=Math.sin(b)*bl/5;bq.push([bx,by])}sp.push({q:bq,len:bl,from:k/q.length})}}
  const main=sp.filter(s=>s.from===undefined),rings=[],pt=(s,d)=>{const k=Math.round(d/s.len*(s.q.length-1));return k<s.q.length?s.q[k]:null};
  for(const r of size>.11?[rnd(.1,.18),rnd(.26,.38)]:[rnd(.12,.2)])for(let i=0;i<main.length;i++)if(Math.random()<.62){const a=pt(main[i],size*r*rnd(.9,1.1)),b=pt(main[(i+1)%main.length],size*r*rnd(.9,1.1));if(a&&b)rings.push([a,b])}
  const crush=[];for(let i=0;i<16;i++){const a=rnd(0,6.28),d=rnd(0,.05)*size,l=rnd(.012,.04)*size,b=a+rnd(-1.2,1.2);crush.push([[Math.cos(a)*d,Math.sin(a)*d],[Math.cos(a)*d+Math.cos(b)*l,Math.sin(a)*d+Math.sin(b)*l]])}
  return{x,y,size,sp,rings,crush,g:0,web:1}}
function fault(side){/* a long stress line creeping in from the rim */const L0=[[0,rnd(.15,.85)],[1,rnd(.15,.85)],[rnd(.15,.85),1]][side];let x=L0[0],y=L0[1],a=side===0?rnd(-.5,.5):side===1?Math.PI+rnd(-.5,.5):-Math.PI/2+rnd(-.5,.5);const q=[[0,0]],len=rnd(.25,.5),seg=22;let px=0,py=0;
  for(let j=0;j<seg;j++){a+=rnd(-.3,.3);px+=Math.cos(a)*len/seg;py+=Math.sin(a)*len/seg;q.push([px,py])}const sp=[{q,len}];for(let k=0;k<3;k++){const s=5+Math.floor(Math.random()*14);let b=a+rnd(-1,1),bx=q[s][0],by=q[s][1];const bq=[[bx,by]];for(let j=0;j<5;j++){b+=rnd(-.35,.35);bx+=Math.cos(b)*.02;by+=Math.sin(b)*.02;bq.push([bx,by])}sp.push({q:bq,len:.1,from:s/seg})}
  return{x,y,size:len,sp,rings:[],g:0}}
function line(q,f,ox,oy,m,w,al){/* thins and fades toward the tip */const n=(q.length-1)*f;for(let i=0;i<n;i++){const a=q[i],b=q[i+1],k=Math.min(1,n-i),t=i/(q.length-1);gx.globalAlpha=al*(1-t*.6);gx.lineWidth=w*(1-t*.65);gx.beginPath();gx.moveTo(ox+a[0]*m,oy+a[1]*m);gx.lineTo(ox+(a[0]+(b[0]-a[0])*k)*m,oy+(a[1]+(b[1]-a[1])*k)*m);gx.stroke()}gx.globalAlpha=1}
function glass(){gx.setTransform(R,0,0,R,0,0);gx.clearRect(0,0,W,H);if(!L)return;const G=L.glass,m=Math.min(W,H);
  /* sheen: brighter where the glass curves away at the sides */
  for(const[x0,x1]of[[0,W*.22],[W,W*.78]]){const s=gx.createLinearGradient(x0,0,x1,0);s.addColorStop(0,'rgba(215,232,255,.09)');s.addColorStop(1,'rgba(215,232,255,0)');gx.fillStyle=s;gx.fillRect(0,0,W,H)}
  gx.strokeStyle='rgba(225,240,255,.05)';gx.lineWidth=m*.05;gx.beginPath();gx.ellipse(W*.5,H*.62,W*.6,H*.62,0,3.55,4.1);gx.stroke();gx.lineWidth=m*.012;gx.beginPath();gx.ellipse(W*.5,H*.62,W*.55,H*.57,0,3.6,4.0);gx.stroke();
  for(const c of cracks){const ox=G.x0+c.x*(G.x1-G.x0),oy=G.y0+c.y*(G.y1-G.y0),g=Math.min(1,c.g);gx.lineCap='round';
    for(const[dx,dy,col,w,al]of[[.7,.9,'#05080d',2.2,.35],[0,0,'#e8f3ff',1.3,.8]]){gx.strokeStyle=col;
      for(const s of c.sp){const f=s.from===undefined?g:clamp((g-s.from)/(1-s.from),0,1);if(f>0)line(s.q,f,ox+dx,oy+dy,m,w,al)}
      if(g>.6){gx.globalAlpha=al*.75;gx.lineWidth=w*.7;gx.beginPath();for(const[a,b]of c.rings){gx.moveTo(ox+dx+a[0]*m,oy+dy+a[1]*m);gx.lineTo(ox+dx+b[0]*m,oy+dy+b[1]*m)}gx.stroke();gx.globalAlpha=1}
      if(c.crush){gx.globalAlpha=al*.7;gx.lineWidth=w*.6;gx.beginPath();for(const[a,b]of c.crush){gx.moveTo(ox+dx+a[0]*m,oy+dy+a[1]*m);gx.lineTo(ox+dx+b[0]*m,oy+dy+b[1]*m)}gx.stroke();gx.globalAlpha=1}}
    if(c.web){const r=c.size*m*.07;const k=gx.createRadialGradient(ox,oy,0,ox,oy,r);k.addColorStop(0,'rgba(240,248,255,.7)');k.addColorStop(.35,'rgba(220,235,255,.25)');k.addColorStop(1,'rgba(220,235,255,0)');gx.fillStyle=k;gx.beginPath();gx.arc(ox,oy,r,0,7);gx.fill()}}}
return{
  size(w,h,r){W=w;H=h;R=r;for(const c of[fc,gc]){c.width=w*r;c.height=h*r}L=layout(w,h);paint();glass();return L},
  get L(){return L},
  /* a hit on the dome: near an old crack it spreads that one, otherwise a new web */
  hit(d){if(!L)return;const near=cracks.find(c=>c.web&&c.g>=1&&Math.random()<.45);if(near&&near.size<.42){const n=web(near.x,near.y,Math.min(.45,near.size*1.3));Object.assign(near,n,{g:.5})}
    else{const a=Math.random()*6.283,r=rnd(.25,.48);cracks.push(web(.5+Math.cos(a)*r,.5+Math.sin(a)*r*.9,clamp(.1+d*.02,.13,.3)))}if(cracks.length>14)cracks.splice(cracks.findIndex(c=>c.web),1)},
  fault(){cracks.push(fault(Math.floor(Math.random()*3)))},
  /* a fresh watch: the glass keeps the damage the crews did not get to */
  reset(hull){cracks=[];for(let i=0;i<Math.round((1-hull)*6);i++){const c=i%2?web(rnd(.1,.9),rnd(.1,.8),rnd(.07,.14)):fault(i%3);c.g=1;cracks.push(c)}glass()},
  clear(){cracks=[];glass()},
  step(dt){let busy=0;for(const c of cracks)if(c.g<1){c.g=Math.min(1,c.g+dt*(c.web?7:2.2));busy=1}if(busy)glass()},
  get n(){return cracks.length}};
})();
