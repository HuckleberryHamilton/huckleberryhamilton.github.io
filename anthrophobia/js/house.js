'use strict';
/* HOUSE ONE: 14 Hollis Lane.
   Everything about the building lives here: the floor plan, openings, furniture, loose props,
   things the ghost can use, and the grid the hunter walks on.
   Units are metres. +x is east, +z is south (the street). Ground floor y=0, basement y=-3.
   A second house only needs its own ROOMS, OPENINGS, WINDOWS and furnish(). */

const WALL = .08;            // half a wall: each room builds its own inner half
const STAIR = {x0:11, x1:12.6, zTop:6, zBot:1.2, drop:3};
const NL = 8;                // light slots per room: 2 lamps, 1 appliance, 1 window, 4 doorways

const ROOMS = [
  {id:'kitchen', name:'Kitchen',        x0:0,   z0:0,   x1:6,   z1:6,   floor:['tile',0xb9b29c],   wall:['paper',0xc3bd8f], wains:0xcfc9b2, beams:1},
  {id:'dining',  name:'Dining room',    x0:6,   z0:0,   x1:11,  z1:6,   floor:['wood',0x8a5a34],   wall:['paper',0x9a4a3c], wains:0x6b4228, beams:1},
  {id:'stairs',  name:'Basement stairs',x0:11,  z0:0,   x1:12.6,z1:6,   floor:['wood',0x7a5636],wall:['board',0x94866a], y0:-3},
  {id:'ensuite', name:'Master bathroom',x0:12.6,z0:0,   x1:16,  z1:2.6, floor:['tile',0xa9b8b4],   wall:['tile',0xbccfc8]},
  {id:'bath',    name:'Hall bathroom',  x0:12.6,z0:2.6, x1:16,  z1:6,   floor:['tile',0x98938a],   wall:['tile',0xd6cfba]},
  {id:'master',  name:'Master bedroom', x0:16,  z0:0,   x1:23,  z1:6,   floor:['carpet',0x7d676c], wall:['paper',0x8f82a0], wains:0xcfc6bb},
  {id:'hall',    name:'Hallway',        x0:0,   z0:6,   x1:23,  z1:8,   floor:['wood',0x855735],   wall:['paper',0xc0a562], wains:0x74492c, beams:1, lamps:[[4,7],[11.5,7]]},
  {id:'living',  name:'Living room',    x0:0,   z0:8,   x1:8,   z1:14,  floor:['wood',0x8d5c37],   wall:['paper',0x7f8b62], wains:0x6f4629, beams:1},
  {id:'foyer',   name:'Foyer',          x0:8,   z0:8,   x1:11,  z1:14,  floor:['tile',0x9c9483],   wall:['paper',0xc0a562], wains:0x74492c},
  {id:'study',   name:'Study',          x0:11,  z0:8,   x1:15,  z1:11.6,floor:['wood',0x74482b],   wall:['board',0x6e4629], beams:1},
  {id:'powder',  name:'Powder room',    x0:11,  z0:11.6,x1:15,  z1:14,  floor:['tile',0xada392],   wall:['paper',0xb58f86], wains:0xd8d0bf},
  {id:'bed2',    name:'Guest bedroom',  x0:15,  z0:8,   x1:19,  z1:14,  floor:['carpet',0x6c7862], wall:['paper',0xa8a478], wains:0xcfc9b4},
  {id:'bed3',    name:"Child's bedroom",x0:19,  z0:8,   x1:23,  z1:14,  floor:['carpet',0x93795c], wall:['paper',0xb48e98], wains:0xd9d0c0},
  {id:'laundry', name:'Laundry',        x0:-5,  z0:3,   x1:0,   z1:8,   floor:['tile',0x9d9d92],   wall:['board',0xc2c0a6]},
  {id:'garage',  name:'Garage',         x0:-7,  z0:8,   x1:0,   z1:14,  floor:['concrete',0x8c8882],wall:['board',0xa08c6e]},
  {id:'basement',name:'Basement',       x0:3,   z0:0,   x1:11,  z1:8,   floor:['concrete',0x79736a],wall:['stone',0xa2967f], y0:-3, h:2.7},
  {id:'boiler',  name:'Boiler room',    x0:12.6,z0:0,   x1:19,  z1:6,   floor:['concrete',0x716b63],wall:['stone',0x988b76], y0:-3, h:2.7},
];
for (const r of ROOMS) { r.y0 = r.y0 || 0; r.y1 = r.id==='stairs' ? 2.8 : r.y0 + (r.h||2.8); r.cx=(r.x0+r.x1)/2; r.cz=(r.z0+r.z1)/2; }
const YARD = {id:'yard', name:'Outside', x0:-60,z0:-60,x1:80,z1:80,y0:-10,y1:60, cx:9.5, cz:20};
const ROOM = Object.fromEntries([...ROOMS,YARD].map(r=>[r.id,r]));

// wall: 'z' = the wall lies along x at z=at. 'x' = it lies along z at x=at.
const OPENINGS = [
  {a:'hall',b:'kitchen', wall:'z',at:6, from:2.5, to:3.5, door:1},
  {a:'hall',b:'dining',  wall:'z',at:6, from:7.7, to:9.3},
  {a:'kitchen',b:'dining',wall:'x',at:6,from:2.4, to:3.6},
  {a:'laundry',b:'kitchen',wall:'x',at:0,from:4,  to:5, door:1},
  {a:'hall',b:'laundry', wall:'x',at:0, from:6.5, to:7.5, door:1},
  {a:'laundry',b:'garage',wall:'z',at:8,from:-3,  to:-2, door:1},
  {a:'hall',b:'living',  wall:'z',at:8, from:3,   to:5},
  {a:'living',b:'foyer', wall:'x',at:8, from:9.8, to:11.8},
  {a:'hall',b:'foyer',   wall:'z',at:8, from:8.5, to:10.5},
  {a:'yard',b:'foyer',   wall:'z',at:14,from:9,   to:10, door:1, front:1},
  {a:'hall',b:'stairs',  wall:'z',at:6, from:11.3,to:12.3, door:1},
  {a:'stairs',b:'basement',wall:'x',at:11,from:.1,to:1.1, y:-3},
  {a:'stairs',b:'boiler',wall:'x',at:12.6,from:.1,to:1.1, y:-3, door:1},
  {a:'hall',b:'bath',    wall:'z',at:6, from:14,  to:15, door:1},
  {a:'master',b:'ensuite',wall:'x',at:16,from:.9, to:1.9, door:1},
  {a:'hall',b:'master',  wall:'z',at:6, from:18,  to:19, door:1},
  {a:'hall',b:'study',   wall:'z',at:8, from:12.5,to:13.5, door:1},
  {a:'foyer',b:'powder', wall:'x',at:11,from:12.3,to:13.3, door:1},
  {a:'hall',b:'bed2',    wall:'z',at:8, from:16.5,to:17.5, door:1},
  {a:'hall',b:'bed3',    wall:'z',at:8, from:20.5,to:21.5, door:1},
];
for (const o of OPENINGS) { o.y=o.y||0; o.h=o.door?2.08:2.25; o.c=(o.from+o.to)/2;
  o.pos=new THREE.Vector3(o.wall==='z'?o.c:o.at, o.y, o.wall==='z'?o.at:o.c); }

const WINDOWS = [ // out: which way the outside is
  {room:'kitchen',wall:'z',at:0,c:2.5,w:1.3,out:-1},{room:'dining',wall:'z',at:0,c:8.5,w:1.6,out:-1},
  {room:'master',wall:'x',at:23,c:1.4,w:1.4,out:1},{room:'living',wall:'z',at:14,c:1.3,w:1.4,out:1},{room:'living',wall:'z',at:14,c:5.7,w:1.4,out:1},
  {room:'bed2',wall:'z',at:14,c:18.1,w:1.1,out:1},{room:'bed3',wall:'z',at:14,c:21,w:1.5,out:1},{room:'powder',wall:'z',at:14,c:13,w:.7,out:1},
  {room:'laundry',wall:'x',at:-5,c:5.5,w:1,out:-1},{room:'hall',wall:'x',at:23,c:7,w:.9,out:1},{room:'ensuite',wall:'z',at:0,c:13.4,w:.7,out:-1},
];

/* ---------- textures, all painted at load ---------- */
function paint(size, fn, k=2){ const c=document.createElement('canvas'); c.width=c.height=size*k; const g=c.getContext('2d',{willReadFrequently:true}); g.scale(k,k); fn(g,size);
  g.setTransform(1,0,0,1,0,0); const S=size*k; for(let i=0;i<S*S/22;i++){ const v=Math.random()*255|0; g.fillStyle=`rgba(${v},${v},${v},.11)`; g.fillRect(Math.random()*S,Math.random()*S,1,1); }
  const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=16; return t; }
function normalFrom(t,str){ const c=t.image,S=c.width,M=S-1,d=c.getContext('2d').getImageData(0,0,S,S).data,o=new Uint8Array(S*S*4),k=str/255;
  for(let y=0;y<S;y++){ const r=y*S,up=((y-1)&M)*S,dn=((y+1)&M)*S; for(let x=0;x<S;x++){ const dx=(d[(r+((x-1)&M))*4]-d[(r+((x+1)&M))*4])*k,dy=(d[(up+x)*4]-d[(dn+x)*4])*k,l=127.5/Math.sqrt(dx*dx+dy*dy+1),i=(r+x)*4; o[i]=dx*l+127.5; o[i+1]=dy*l+127.5; o[i+2]=l+127.5; o[i+3]=255; } }
  const n=new THREE.DataTexture(o,S,S,THREE.RGBAFormat); n.wrapS=n.wrapT=THREE.RepeatWrapping; n.magFilter=THREE.LinearFilter; n.minFilter=THREE.LinearMipmapLinearFilter; n.generateMipmaps=true; n.anisotropy=4; n.needsUpdate=true; return n; }
/* one tiling noise picture drives all the dirt: r and g are clouds, b is long vertical runs */
let _nt; function noiseTex(){ if(_nt) return _nt; const S=256,o=new Uint8Array(S*S*4); const layer=(fx,fy,sd)=>{ const v=(x,y)=>{ const q=Math.sin(((x+fx)%fx)*127.1+((y+fy)%fy)*311.7+sd*74.7)*43758.5453; return q-Math.floor(q); }; return (x,y)=>{ const u=x/S*fx,w=y/S*fy,i=Math.floor(u),j=Math.floor(w); let f=u-i,g=w-j; f=f*f*(3-2*f); g=g*g*(3-2*g); return (v(i,j)*(1-f)+v(i+1,j)*f)*(1-g)+(v(i,j+1)*(1-f)+v(i+1,j+1)*f)*g; }; };
  [[[4,4],[9,9],[19,19],[41,41],[83,83]],[[5,5],[11,11],[23,23],[47,47],[97,97]],[[34,2],[71,3],[131,6]]].forEach((oc,ch)=>{ const L=oc.map(([a,b],i)=>layer(a,b,i+ch*9)),A=new Float32Array(S*S); let lo=9,hi=-9; for(let y=0;y<S;y++)for(let x=0;x<S;x++){ let s=0,w=1; for(const l of L){ s+=l(x,y)*w; w*=.55; } A[y*S+x]=s; lo=Math.min(lo,s); hi=Math.max(hi,s); } for(let i=0;i<S*S;i++) o[i*4+ch]=(A[i]-lo)/(hi-lo)*255; }); for(let i=0;i<S*S;i++) o[i*4+3]=255;
  _nt=new THREE.DataTexture(o,S,S,THREE.RGBAFormat); _nt.wrapS=_nt.wrapT=THREE.RepeatWrapping; _nt.magFilter=THREE.LinearFilter; _nt.minFilter=THREE.LinearMipmapLinearFilter; _nt.generateMipmaps=true; _nt.needsUpdate=true; return _nt; }
let seed=7; const rnd=()=>{ seed=(seed*16807)%2147483647; return (seed-1)/2147483646; };
const grey=(v,a=1)=>`rgba(${v|0},${v|0},${v|0},${a})`;
function speckle(g,s,n,lo,hi,a,r=1){ for(let i=0;i<n;i++){ g.fillStyle=grey(lo+rnd()*(hi-lo),a); g.fillRect(rnd()*s,rnd()*s,r+rnd()*r,r+rnd()*r); } }
const KINDS = {
  plain:   {m:1, rough:.85, tex:g=>{ g.fillStyle=grey(235); g.fillRect(0,0,256,256); speckle(g,256,2500,205,255,.35); }},
  gloss:   {m:1, rough:.3, grime:.35, tex:g=>{ g.fillStyle=grey(240); g.fillRect(0,0,256,256); speckle(g,256,500,215,250,.3); }},
  metal:   {m:1, rough:.38, rust:.8, tex:g=>{ for(let y=0;y<256;y++){ g.fillStyle=grey(200+rnd()*50); g.fillRect(0,y,256,1);} }},
  plaster: {m:2, rough:.95, grime:1, n:.5, tex:g=>{ g.fillStyle=grey(225); g.fillRect(0,0,256,256); speckle(g,256,5000,180,250,.25,1.5); }},
  carpet:  {m:.8,rough:1, grime:.45, tex:g=>{ g.fillStyle=grey(190); g.fillRect(0,0,256,256); speckle(g,256,16000,120,255,.4,1); }},
  fabric:  {m:.4,rough:1, grime:.4, n:1.2, tex:g=>{ g.fillStyle=grey(205); g.fillRect(0,0,256,256); for(let i=0;i<256;i+=2){ g.fillStyle=grey(170,.24); g.fillRect(i,0,1,256); g.fillRect(0,i,256,1);} speckle(g,256,3000,150,255,.25); }},
  wood:    {m:1.6,rough:.5, grime:.85, n:1.3, bump:1, tex:(g,s)=>{ const n=8,h=s/n; for(let i=0;i<n;i++){ const off=rnd()*s; for(let k=0;k<2;k++){ const x=(off+k*s/2)%s, v=165+rnd()*75;
              for(const dx of [0,-s]){ g.fillStyle=grey(v); g.fillRect(x+dx,i*h,s/2,h); for(let q=0;q<14;q++){ g.fillStyle=grey(v-40,.25); g.fillRect(x+dx,i*h+rnd()*h,s/2,1);} g.fillStyle=grey(30); g.fillRect(x+dx,i*h,2,h);} }
              g.fillStyle=grey(30); g.fillRect(0,i*h,s,2);} }},
  grain:   {m:.9,rough:.55, grime:.4, n:.9, tex:(g,s)=>{ g.fillStyle=grey(210); g.fillRect(0,0,s,s); for(let i=0;i<150;i++){ const y=rnd()*s; g.strokeStyle=grey(110+rnd()*60,.35); g.lineWidth=1+rnd()*2; g.beginPath(); g.moveTo(0,y); g.bezierCurveTo(s*.3,y+rnd()*14-7,s*.7,y+rnd()*14-7,s,y); g.stroke(); } }},
  tile:    {m:1, rough:.26, grime:.85, n:1.4, bump:1, tex:(g,s)=>{ const n=4,h=s/n; g.fillStyle=grey(150); g.fillRect(0,0,s,s); for(let i=0;i<n;i++)for(let j=0;j<n;j++){ g.fillStyle=grey(228+rnd()*20); g.fillRect(i*h+2,j*h+2,h-4,h-4);} speckle(g,s,900,150,230,.2,2); }},
  concrete:{m:3, rough:.85, grime:1, n:1.2, tex:(g,s)=>{ g.fillStyle=grey(200); g.fillRect(0,0,s,s); speckle(g,s,9000,130,250,.2,2);  }},
  brick:   {m:1.2,rough:.95, grime:.7, bump:1.5, tex:(g,s)=>{ g.fillStyle=grey(95); g.fillRect(0,0,s,s); const h=s/8,w=s/4; for(let j=0;j<8;j++)for(let i=-1;i<4;i++){ g.fillStyle=grey(150+rnd()*90); g.fillRect(i*w+(j%2)*w/2+2,j*h+2,w-4,h-4);} speckle(g,s,4000,100,230,.2,2); }},
  paper:   {m:1, rough:.9, grime:.9, peel:.70, n:.4, tex:(g,s)=>{ g.fillStyle=grey(215); g.fillRect(0,0,s,s); for(let i=0;i<8;i++){ if(i%2){ g.fillStyle=grey(185); g.fillRect(i*s/8,0,s/8,s);} g.fillStyle=grey(150,.6); g.fillRect(i*s/8,0,1,s); }
              g.strokeStyle=g.fillStyle=grey(135,.8); g.lineWidth=2; for(let i=0;i<4;i++)for(let j=0;j<4;j++){ const x=(i*2+.5)*s/8,y=(j+.5+(i%2)*.5)%4*s/4; g.beginPath(); g.ellipse(x,y,5,11,0,0,7); g.stroke(); g.beginPath(); g.ellipse(x,y,2,5,0,0,7); g.fill(); g.beginPath(); g.moveTo(x-10,y+8); g.quadraticCurveTo(x,y+22,x+10,y+8); g.moveTo(x-10,y-8); g.quadraticCurveTo(x,y-22,x+10,y-8); g.stroke(); } }},
  siding:  {m:1.6,rough:.9, grime:1, peel:.60, bump:1.5, tex:(g,s)=>{ const h=s/8; for(let j=0;j<8;j++){ const q=g.createLinearGradient(0,j*h,0,j*h+h); q.addColorStop(0,grey(120)); q.addColorStop(.12,grey(225)); q.addColorStop(1,grey(185)); g.fillStyle=q; g.fillRect(0,j*h,s,h);} speckle(g,s,2500,90,210,.25,2); }},
  board:   {m:1.1,rough:.8, grime:.9, peel:.78, n:1.6, tex:(g,s)=>{ const n=8,w=s/n; for(let i=0;i<n;i++){ const v=180+rnd()*55; g.fillStyle=grey(v); g.fillRect(i*w,0,w,s); for(let q=0;q<26;q++){ g.fillStyle=grey(v-60*rnd(),.3); g.fillRect(i*w+rnd()*w,rnd()*s,1,30+rnd()*120);} if(rnd()<.6){ const y=rnd()*s,x=i*w+w*(.3+rnd()*.4); for(let r=5;r>0;r--){ g.strokeStyle=grey(v-70,.5); g.beginPath(); g.ellipse(x,y,r*.9,r*1.9,0,0,7); g.stroke(); } } g.fillStyle=grey(25); g.fillRect(i*w,0,1.6,s); g.fillStyle=grey(245,.35); g.fillRect(i*w+2,0,1,s); for(const y of [20,150]){ g.fillStyle=grey(60); g.fillRect(i*w+w/2,y+rnd()*4,1.6,1.6);} } }},
  stone:   {m:1.7,rough:.95, grime:1, n:2.4, tex:(g,s)=>{ g.fillStyle=grey(80); g.fillRect(0,0,s,s); const rows=7,h=s/rows; for(let j=0;j<rows;j++){ let x=-rnd()*30; const x0=x; while(x<s+x0){ const w=Math.min(26+rnd()*44,s+x0-x), v=135+rnd()*95; for(const dx of [0,s]){ g.fillStyle=grey(v); g.beginPath(); g.roundRect(x+dx+1.5,j*h+1.5+rnd()*2,w-3,h-4,8); g.fill(); g.fillStyle=grey(v+30,.35); g.beginPath(); g.roundRect(x+dx+4,j*h+4,w-11,h*.35,6); g.fill(); g.fillStyle=grey(v-50,.35); g.beginPath(); g.roundRect(x+dx+3,j*h+h*.7,w-6,h*.22,5); g.fill(); } x+=w; } } speckle(g,s,7000,70,240,.2,1.6); }},
  shingle: {m:1.4,rough:1, grime:.6, bump:1.5, tex:(g,s)=>{ g.fillStyle=grey(60); g.fillRect(0,0,s,s); for(let j=0;j<8;j++)for(let i=-1;i<8;i++){ g.fillStyle=grey(120+rnd()*110); g.fillRect(i*32+(j%2)*16+1,j*32+2,30,30);} }},
};

/* ---------- per-room lighting. Each room owns its light uniforms, so lamps never leak through walls. ---------- */
const SHARED = {uEye:{value:new THREE.Vector3()}, uEyeC:{value:new THREE.Color()}, uEyeR:{value:1}, uAmb:{value:new THREE.Color(.010,.011,.014)}, uTime:{value:0}, uNoise:{value:null}};
/* a home that has been looked after: no peeling, no rust, only a little wear */
for(const k in KINDS){ delete KINDS[k].peel; delete KINDS[k].rust; if(KINDS[k].grime) KINDS[k].grime=k==='concrete'||k==='stone'?.3:.13; }
Object.assign(KINDS.wood,{rough:.30,hi:4}); Object.assign(KINDS.tile,{rough:.16,hi:4}); Object.assign(KINDS.grain,{rough:.40,hi:4}); Object.assign(KINDS.paper,{hi:4}); Object.assign(KINDS.board,{hi:4,rough:.5}); Object.assign(KINDS.stone,{hi:4}); Object.assign(KINDS.metal,{rough:.30,metal:.62}); Object.assign(KINDS.carpet,{hi:4,n:1.0}); Object.assign(KINDS.fabric,{hi:4}); Object.assign(KINDS.brick,{hi:4}); Object.assign(KINDS.gloss,{rough:.20});
Object.assign(KINDS,{ gskin:{m:1,rough:.60,n:.55,ghost:1,hi:4,sss:1,tex:g=>{ g.fillStyle=grey(225); g.fillRect(0,0,256,256); speckle(g,256,9000,160,255,.16,1.2); g.lineWidth=.7; for(let i=0;i<420;i++){ g.strokeStyle=grey(150,.25); let x=rnd()*256,y=rnd()*256,a=rnd()*6; g.beginPath(); g.moveTo(x,y); for(let k=0;k<4;k++) g.lineTo(x+=Math.cos(a+=rnd()-.5)*7,y+=Math.sin(a)*7); g.stroke(); } }}, gcloth:{m:1,rough:.95,n:1.5,ghost:1,two:1,tex:g=>{ g.fillStyle=grey(215); g.fillRect(0,0,256,256); for(let i=0;i<256;i+=2){ g.fillStyle=grey(120+rnd()*70,.30); g.fillRect(i,0,1,256); g.fillStyle=grey(120+rnd()*70,.30); g.fillRect(0,i,256,1); } speckle(g,256,2500,130,255,.25,1.5); }}, ghair:{m:1,rough:.38,ghost:1,two:1,tex:g=>{ for(let x=0;x<256;x++){ g.fillStyle=grey(150+rnd()*105); g.fillRect(x,0,1,256);} }}, geye:{m:1,rough:.06,ghost:1,tex:g=>{ g.fillStyle=grey(255); g.fillRect(0,0,256,256); }}, gglow:{m:1,rough:1,ghost:1,glow:1,tex:g=>{ g.fillStyle=grey(255); g.fillRect(0,0,256,256); }} });
const matCache = {};
function roomUniforms(r){ if(!r.u){ r.u={ uLP:{value:Array.from({length:NL},()=>new THREE.Vector4(0,0,0,9))}, uLC:{value:Array.from({length:NL},()=>new THREE.Color(0,0,0))},
    uNL:{value:0}, uMin:{value:new THREE.Vector3(r.x0+WALL,r.y0,r.z0+WALL)}, uMax:{value:new THREE.Vector3(r.x1-WALL,r.y1,r.z1-WALL)} }; } return r.u; }
function roomMat(r, kind, ghost){
  const key=r.id+kind; if(!ghost&&matCache[key]) return matCache[key]; SHARED.uNoise.value=noiseTex();
  const K=KINDS[kind], pic=K.m===0; if(!K.map){ if(pic){ K.map=canvasTex(K.w||256,K.h||256,g=>K.tex(g,K.w||256,K.h||256)); K.map.anisotropy=16; } else { K.map=paint(256,K.tex,K.hi||2); K.nm=normalFrom(K.map,(K.n??.35)*2.4); } }
  const m=new THREE.MeshStandardMaterial({vertexColors:true,map:K.map,roughness:K.rough,metalness:K.metal||0,envMap:Probes.of(r)}); if(K.two) m.side=THREE.DoubleSide; if(K.glow){ m.emissive.set(0xffffff); m.emissiveIntensity=1.6; } if(K.glowmap){ m.emissive.set(0xffffff); m.emissiveMap=K.map; m.emissiveIntensity=K.glowmap; } if(K.nm){ m.normalMap=K.nm; m.normalScale.set(.9,.9); }
  if(pic){ m.transparent=!K.solid; m.depthWrite=!!K.solid; m.side=K.two?THREE.DoubleSide:THREE.FrontSide; m.polygonOffset=true; m.polygonOffsetFactor=-2; m.polygonOffsetUnits=-2; }
  m.defines={...m.defines,...(K.peel?{PEEL:''}:{}),...(K.grime?{GRIME:''}:{}),...(K.rust?{RUST:''}:{}),...(ghost?{GHOST:''}:{}),...(K.sss?{SSS:''}:{}),...(K.flat?{FLAT:''}:{})};
  const u=roomUniforms(r), own={uGrime:{value:K.grime||0},uPeel:{value:K.peel||9},uRust:{value:K.rust||0},uProbe:{value:r.probe||(r.probe=new THREE.Vector3(r.cx,r.y0+1.5,r.cz))},...(ghost||{})};
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u,SHARED,own);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP,vLP,vLN;\n#ifdef GHOST\nuniform vec3 uGh; uniform vec4 uHead; uniform float uTw,uTime;\n#endif').replace('#include <begin_vertex>',`#include <begin_vertex>
#ifdef GHOST
{ float k=uGh.y>0.?1.-smoothstep(uGh.x,uGh.z*.62,position.y):0.; transformed.x+=sin(uTime*1.15+position.y*4.5)*.035*k; transformed.z+=cos(uTime*.9+position.y*3.5+position.x*3.)*.035*k; transformed.y+=sin(uTime*1.3)*.004;
  vec3 hp=transformed-uHead.xyz; float hw=smoothstep(-.05,.07,hp.y)*(1.-smoothstep(uHead.w*.7,uHead.w,length(hp-vec3(0.,.12,0.)))); float c=cos(uTw*hw),s=sin(uTw*hw); transformed.xy=uHead.xy+mat2(c,s,-s,c)*hp.xy; }
#endif`).replace('#include <project_vertex>','#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz; vLP=position; vLN=objectNormal;');
    s.fragmentShader=s.fragmentShader.replace('#include <envmap_physical_pars_fragment>',THREE.ShaderChunk.envmap_physical_pars_fragment.replace('reflectVec = inverseTransformDirection( reflectVec, viewMatrix );','reflectVec = inverseTransformDirection( reflectVec, viewMatrix ); { vec3 iv=1./(reflectVec+vec3(1e-4)), h0=(uMax-vWP)*iv, h1=(uMin-vWP)*iv, hm=max(h0,h1); float hd=min(min(hm.x,hm.y),hm.z); reflectVec=normalize(vWP+reflectVec*max(hd,.02)-uProbe); }')).replace('#include <common>',`#include <common>
varying vec3 vWP,vLP,vLN; uniform vec4 uLP[${NL}]; uniform vec3 uLC[${NL}]; uniform vec3 uMin,uMax,uEye,uEyeC,uAmb; uniform float uGrime,uPeel,uRust; uniform int uNL; uniform vec3 uProbe;
#ifdef GHOST
uniform vec3 uGh,uRim; uniform float uTime;
#endif
 uniform sampler2D uNoise; float gRough=0., gVar=.5;
float edge(float d,float n){ return n>.5?1.:mix(.32,1.,smoothstep(0.,.85,d)); }`)
    .replace('#include <map_fragment>',`#include <map_fragment>
#ifdef GHOST
  if(uGh.y>0.){ float fa=smoothstep(uGh.x,uGh.x+uGh.y,vLP.y); vec2 fq=vec2(atan(vLP.x,vLP.z)*.35,vLP.y*.45-uTime*.02); float fn=texture2D(uNoise,fq).r*.6+texture2D(uNoise,fq*3.3).g*.4; if(fa<fn*1.02-.02) discard; }
#endif
{ vec3 q3=abs(vLN); vec2 q=q3.y>.6?vLP.xz:(q3.x>q3.z?vLP.zy:vLP.xy); vec3 A=texture2D(uNoise,q*.21).rgb,B=texture2D(uNoise,q*.83+.37).rgb; float low=vWP.y-uMin.y, up=uMax.y-vWP.y;

#ifdef PEEL
  { float p=A.r*.70+B.g*.30-.10*smoothstep(1.1,0.,up)*-1.; float k=p-uPeel, t=smoothstep(0.,.012,k); vec3 under=vec3(.21,.175,.125)*(.55+.8*B.r); float lath=smoothstep(.06,.075,k)*step(q3.y,.5); float sl=fract(vLP.y*10.5); under=mix(under,vec3(.115,.072,.04)*(.6+.8*texture2D(uNoise,q*vec2(.3,2.6)).g)*smoothstep(.0,.16,sl)*smoothstep(1.,.86,sl),lath);
    diffuseColor.rgb=mix(diffuseColor.rgb,under,t); diffuseColor.rgb*=1.-.62*smoothstep(.028,0.,abs(k-.012)); diffuseColor.rgb*=1.+.5*smoothstep(.012,0.,abs(k+.008)); gRough=t; }
#endif
#ifdef GRIME
  { float g=A.g*.6+B.r*.4; vec3 d=vec3(mix(1.,smoothstep(.15,.72,g)*.72+.36,uGrime)); d=mix(d,d*vec3(1.02,.93,.78),uGrime);
    if(q3.y<.5){ float run=texture2D(uNoise,q*vec2(.11,.16)).b; d*=mix(vec3(1.),vec3(.50,.37,.23),uGrime*smoothstep(.42,.80,run)*smoothstep(2.1,.0,up)*.95); d*=mix(1.,.42,uGrime*smoothstep(.95,0.,low+(B.g-.5)*.7)*.75); }
    else { d*=mix(vec3(1.),vec3(.40,.31,.22),uGrime*smoothstep(.54,.80,A.r*.65+B.g*.35)*.85); }
    diffuseColor.rgb*=d; }
#endif
#ifdef RUST
  { float r=smoothstep(.40,.66,texture2D(uNoise,q*1.1+.13).r*.6+texture2D(uNoise,q*3.7).g*.4); gRough=r*uRust; diffuseColor.rgb=mix(diffuseColor.rgb*.82,vec3(.17,.066,.022)*(.45+1.1*B.g),r*uRust); }
#endif
  gVar=A.r; }`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
roughnessFactor=mix(roughnessFactor,.97,gRough); 
#ifndef FLAT
roughnessFactor=clamp(roughnessFactor+(gVar-.5)*.35,.12,1.);
#endif
`)
    .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
{ vec3 wn=inverseTransformDirection(normal,viewMatrix), V=normalize(cameraPosition-vWP), acc=vec3(0.), sp=vec3(0.); float gl=1.-roughnessFactor;
  // lights are packed: only the ones that are on are looped over. A negative range marks a lamp under a shade.
  for(int i=0;i<uNL;i++){ vec4 P=uLP[i]; vec3 L=P.xyz-vWP; float d2=dot(L,L), R=abs(P.w); if(d2>R*R) continue; float d=sqrt(d2); L/=max(d,.001); float w=d2/(R*R); w=1.-w*w;
    float at=w*w/(1.+.22*d2); if(P.w<0.) at*=mix(.24,1.,smoothstep(.12,.5,L.y)); vec3 C=uLC[i]*at; float nl=dot(wn,L); acc+=C*max(nl*.88+.12,0.);
#ifdef SSS
    acc+=C*vec3(.15,.045,.028)*max(0.,1.-abs(nl+.12)*2.4);
#endif
    if(gl>.3) sp+=C*pow(max(dot(wn,normalize(L+V)),0.),8.+gl*80.)*gl; }
  vec3 a=vWP-uMin,b=uMax-vWP; float ao=edge(a.x,wn.x)*edge(b.x,-wn.x)*edge(a.z,wn.z)*edge(b.z,-wn.z)*edge(a.y,wn.y)*edge(b.y,-wn.y);
  vec3 E=uEye-vWP; float e2=dot(E,E); float ew=max(dot(wn,E)*inversesqrt(e2+1e-5)*.75+.25,0.);
  acc+=uEyeC*ew/(1.+.16*e2)+uAmb;
  reflectedLight.directDiffuse+=material.diffuseColor*acc*ao; reflectedLight.directSpecular+=sp*mix(vec3(.55),diffuseColor.rgb*2.6,metalnessFactor)*ao; reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=ao;
#ifdef GHOST
  totalEmissiveRadiance+=uRim*pow(1.-max(dot(wn,V),0.),3.);
#endif
 }`); };
  m.customProgramCacheKey=()=>'house'+(pic?1:0); if(ghost){ m.envMapIntensity=r.envI??.5; return m; } (r.mats||(r.mats=[])).push(m); m.envMapIntensity=r.envI??0;
  return matCache[key]=m;
}

/* ---------- geometry: boxes and turned shapes are collected per room and surface, then merged ---------- */
const buckets={}; const _c=new THREE.Color();
function colourUV(g,color,scale){ g=g.index?g.toNonIndexed():g; g.computeVertexNormals&&!g.attributes.normal&&g.computeVertexNormals();
  if(!scale){ const p=g.attributes.position,col=new Float32Array(p.count*3); _c.set(color); for(let i=0;i<p.count;i++){ col[i*3]=_c.r;col[i*3+1]=_c.g;col[i*3+2]=_c.b; } g.setAttribute('color',new THREE.BufferAttribute(col,3)); return g; }
  const p=g.attributes.position,n=g.attributes.normal,uv=new Float32Array(p.count*2),col=new Float32Array(p.count*3); _c.set(color);
  for(let i=0;i<p.count;i+=3){ const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));
    for(let k=i;k<i+3;k++){ const x=p.getX(k),y=p.getY(k),z=p.getZ(k); let u,v; if(ny>nx&&ny>=nz){u=x;v=z;}else if(nx>nz){u=z;v=y;}else{u=x;v=y;} uv[k*2]=u/scale; uv[k*2+1]=v/scale; } }
  for(let i=0;i<p.count;i++){ col[i*3]=_c.r;col[i*3+1]=_c.g;col[i*3+2]=_c.b; }
  g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); g.setAttribute('color',new THREE.BufferAttribute(col,3)); return g; }
function mergeGeos(list){ let n=0; for(const g of list) n+=g.attributes.position.count; const out=new THREE.BufferGeometry();
  for(const [k,s] of [['position',3],['normal',3],['uv',2],['color',3]]){ const a=new Float32Array(n*s); let o=0; for(const g of list){ a.set(g.attributes[k].array,o); o+=g.attributes[k].array.length; } out.setAttribute(k,new THREE.BufferAttribute(a,s)); } return out; }
const _lum=c=>{ _c.set(c); return _c.r*.3+_c.g*.59+_c.b*.11; };
const _sz=new THREE.Vector3(); let flatTrim=false; /* mouldings that lie flat on a wall: drawn, but skipped when shadows are made */
function put(room,kind,color,geo,m){ if(kind==='grain'&&_lum(color)>.36) kind='paint'; /* pale joinery is painted, so its grain barely shows */ if(m) geo.applyMatrix4(m); const k=room.id+'|'+kind; const q=colourUV(geo,color,KINDS[kind].m); q.computeBoundingBox(); q.boundingBox.getSize(_sz); q.userData.flat=flatTrim||(Math.max(_sz.x,_sz.y,_sz.z)<.12?1e-4:false); (buckets[k]=buckets[k]||[]).push(q); }
function box(room,kind,color,x0,y0,z0,x1,y1,z1){ const g=new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0); g.translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2); put(room,kind,color,g); }

const SOLIDS=[];   // {x0,y0,z0,x1,y1,z1,wall}
const LAMPS=[], DOORS=[], PROPS=[], USABLES=[], HIDES=[], PANES=[];
const solid=(x0,y0,z0,x1,y1,z1,wall)=>{ const s={x0,y0,z0,x1,y1,z1,wall:!!wall}; SOLIDS.push(s); return s; };
let houseGroup;

/* One loose or moving mesh made from several coloured parts */
function partsMesh(kind,parts){ const geos=parts.map(([color,geo])=>colourUV(geo,color,KINDS[kind].m)); const me=new THREE.Mesh(mergeGeos(geos)); me.castShadow=true; me.userData.kind=kind; return me; }
/* a box with worn, rounded edges. soft = more steps, for cushions and blankets */
function rbox(w,h,d,r,soft){ const n=soft?5:3,g=new THREE.BoxGeometry(w,h,d,n,n,n),p=g.attributes.position,N=g.attributes.normal; const f=(v,H)=>{ const i=Math.round((v/H+1)/2*n); return soft?[-H,-H+r*.3,-H+r,H-r,H-r*.3,H][i]:[-H,-H+r,H-r,H][i]; }, c=(v,H)=>Math.max(-H+r,Math.min(H-r,v));
  for(let i=0;i<p.count;i++){ const x=f(p.getX(i),w/2),y=f(p.getY(i),h/2),z=f(p.getZ(i),d/2),ix=c(x,w/2),iy=c(y,h/2),iz=c(z,d/2); let dx=x-ix,dy=y-iy,dz=z-iz; const l=Math.hypot(dx,dy,dz)||1; dx/=l;dy/=l;dz/=l; p.setXYZ(i,ix+dx*r,iy+dy*r,iz+dz*r); N.setXYZ(i,dx,dy,dz); } return g; }
const G={ box:(w,h,d,x=0,y=0,z=0)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z), cyl:(a,b,h,x=0,y=0,z=0,s=22)=>new THREE.CylinderGeometry(a,b,h,s).translate(x,y,z),
  sph:(r,x=0,y=0,z=0,sx=1,sy=1,sz=1)=>new THREE.SphereGeometry(r,22,16).scale(sx,sy,sz).translate(x,y,z), cap:(r,l,x=0,y=0,z=0)=>new THREE.CapsuleGeometry(r,l,6,16).translate(x,y,z),
  lathe:(pts,x=0,y=0,z=0)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(...p)),28).translate(x,y,z) };
const inRoom=(mesh,room)=>{ mesh.traverse(o=>{ if(o.isMesh&&o.userData.kind) o.material=roomMat(room,o.userData.kind); }); };

/* ---------- loose props ---------- */
const PROP_TYPES={
  plate: {n:'plate',r:.13,mass:.5,brk:1,k:'gloss',g:()=>[[0xd8d4c6,G.cyl(.14,.09,.025)]]},
  mug:   {n:'mug',r:.07,mass:.5,brk:1,k:'gloss',g:()=>[[0x9c3b2e,G.cyl(.045,.04,.1)],[0x9c3b2e,new THREE.TorusGeometry(.03,.008,6,12).translate(.055,0,0)]]},
  bottle:{n:'bottle',r:.09,mass:.7,brk:1,k:'gloss',g:()=>[[0x2c4a33,G.lathe([[0,-.14],[.045,-.14],[.045,.04],[.015,.09],[.015,.15],[0,.15]])]]},
  vase:  {n:'vase',r:.13,mass:1,brk:1,k:'gloss',g:()=>[[0x46627a,G.lathe([[0,-.16],[.06,-.16],[.11,-.04],[.09,.06],[.045,.12],[.07,.17],[.06,.17]])]]},
  book:  {n:'book',r:.11,mass:.6,k:'fabric',g:i=>[[[0x6b2a22,0x2d4a3c,0x3a3f63,0x7a5a2a][i%4],G.box(.17,.045,.24)],[0xcfc4a4,G.box(.16,.035,.235,.007)]]},
  pan:   {n:'frying pan',r:.15,mass:1.6,k:'metal',g:()=>[[0x2b2b2d,G.cyl(.15,.12,.045)],[0x1b1613,G.box(.2,.02,.03,.24)]]},
  knife: {n:'kitchen knife',r:.08,mass:1.5,k:'metal',g:()=>[[0xb9bcc0,G.box(.2,.035,.006,.1)],[0x231812,G.box(.12,.03,.02,-.06)]]},
  can:   {n:'paint can',r:.12,mass:2,k:'metal',g:()=>[[0x8c8f92,G.cyl(.1,.1,.22)],[0x8b2c24,G.cyl(.102,.102,.1)]]},
  tool:  {n:'wrench',r:.1,mass:1.8,k:'metal',g:()=>[[0x8a8d92,G.box(.26,.03,.02)],[0x8a8d92,G.box(.07,.075,.022,.14)]]},
  hammer:{n:'hammer',r:.11,mass:2,k:'metal',g:()=>[[0x6e4a2a,G.box(.3,.03,.03)],[0x55585c,G.box(.05,.13,.045,.15)]]},
  ball:  {n:'rubber ball',r:.12,mass:.4,bounce:.75,k:'gloss',g:()=>[[0xa02c26,G.sph(.12)],[0xd9cfae,G.cyl(.1215,.1215,.04)]]},
  teddy: {n:'teddy bear',r:.16,mass:.4,k:'fabric',g:()=>{ const c=0x7b5632; return [[c,G.sph(.11,0,-.04)],[c,G.sph(.085,0,.11)],[c,G.sph(.03,.065,.185)],[c,G.sph(.03,-.065,.185)],[0xb08a5c,G.sph(.035,0,.095,.07)],[0x080808,G.sph(.012,.03,.13,.078)],[0x080808,G.sph(.012,-.03,.13,.078)],[c,G.sph(.045,.11,-.02,.02)],[c,G.sph(.045,-.11,-.02,.02)],[c,G.sph(.05,.06,-.14,.05)],[c,G.sph(.05,-.06,-.14,.05)]]; }},
  doll:  {n:'porcelain doll',r:.16,mass:.7,brk:1,k:'gloss',g:()=>[[0x6f2430,G.cyl(.05,.14,.24,0,-.05)],[0xe6dccb,G.sph(.07,0,.13)],[0x2a1a10,G.sph(.076,0,.15,-.015)],[0x0a0a0a,G.sph(.014,.025,.135,.062)],[0x0a0a0a,G.sph(.014,-.025,.135,.062)]]},
  lamp:  {n:'table lamp',r:.17,mass:1.4,brk:1,k:'fabric',g:()=>[[0x4b3423,G.cyl(.02,.07,.26,0,-.08)],[0xb9a57c,G.cyl(.08,.15,.18,0,.13)]]},
  candle:{n:'candlestick',r:.1,mass:1.2,k:'gloss',g:()=>[[0x8a6c34,G.cyl(.015,.055,.14,0,-.05)],[0xe0d6bd,G.cyl(.016,.016,.13,0,.08)]]},
  soap:  {n:'shampoo bottle',r:.07,mass:.5,k:'gloss',g:()=>[[0x7d9ba0,G.box(.07,.17,.045)],[0xe5e5e0,G.cyl(.015,.015,.03,0,.1)]]},
  box:   {n:'cardboard box',r:.2,mass:1.6,k:'plain',g:()=>[[0x7f6242,G.box(.38,.3,.34)],[0x9d8157,G.box(.06,.302,.342)]]},
  chair: {n:'chair',r:.3,mass:3,k:'grain',g:()=>{ const c=0x5a3920,p=[[c,G.box(.42,.04,.42,0,.0)],[c,G.box(.42,.08,.03,0,.48,-.19)],[c,G.box(.42,.06,.03,0,.3,-.19)]]; for(const x of[-.18,.18])for(const z of[-.18,.18]) p.push([c,G.box(.04,.45,.04,x,-.23,z)]); for(const x of[-.18,.18]) p.push([c,G.box(.04,.5,.04,x,.25,-.19)]); return p; }, stand:.45},
};
function prop(type,room,x,y,z,ry=rnd()*6.28){ const t=PROP_TYPES[type], me=partsMesh(t.k,t.g(PROPS.length)); me.geometry.computeBoundingBox(); const bottom=-me.geometry.boundingBox.min.y;
  me.position.set(x,y+bottom+.002,z); me.rotation.y=ry; inRoom(me,room); houseGroup.add(me);
  const p={id:'p'+PROPS.length,isProp:true,type,t,name:t.n,room,mesh:me,pos:me.position,bottom,vel:new THREE.Vector3(),spin:new THREE.Vector3(),awake:false,gone:false,home:[x,y,z]}; PROPS.push(p); return p; }

/* ---------- things the ghost can use. on(): sustained things stay running until the hunter shuts them off. ---------- */
function usable(o){ o.id='u'+USABLES.length; o.cost=o.cost??8; o.scare=o.scare??6; o.noise=o.noise??9; o.size=o.size||[.4,.4,.4]; o.active=false; o.cool=0; o.fx=o.fx||null; USABLES.push(o); return o; }
function fxMesh(geo,color,opacity,add){ const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending})); m.visible=false; houseGroup.add(m); return m; }

/* Furniture helper. rot 0 = back to the north wall, 1 = west wall, 2 = south wall, 3 = east wall. Local +z points into the room. */
function F(id,x,z,rot,fn){ const room=ROOM[id], m=new THREE.Matrix4().makeRotationY(rot*Math.PI/2).setPosition(x,room.id==='stairs'?0:room.y0,z), o={room,rot,
    b(kind,color,lx,ly,lz,w,h,d){ const mn=Math.min(w,h,d),mx=Math.max(w,h,d),soft=kind==='fabric'&&mn>=.05&&mx>.25; put(room,kind,color,(soft?rbox(w,h,d,Math.min(.085,mn*.42),1):mn>=.04&&mx>.25&&kind!=='plain'?rbox(w,h,d,Math.min(.012,mn*.2)):new THREE.BoxGeometry(w,h,d)).translate(lx,ly+h/2,lz),m); },
    c(kind,color,lx,ly,lz,a,b,h,s){ put(room,kind,color,G.cyl(a,b,h,lx,ly+h/2,lz,s),m); },
    g(kind,color,geo){ put(room,kind,color,geo,m); },
    pt:(lx,ly,lz)=>new THREE.Vector3(lx,ly,lz).applyMatrix4(m),
    solid(lx,lz,w,d,h,y=0){ const a=o.pt(lx-w/2,y,lz-d/2),b=o.pt(lx+w/2,y+h,lz+d/2); return solid(Math.min(a.x,b.x),a.y,Math.min(a.z,b.z),Math.max(a.x,b.x),b.y,Math.max(a.z,b.z)); },
    prop(t,lx,ly,lz){ const p=o.pt(lx,ly,lz); return prop(t,room,p.x,p.y,p.z); },
    use(lx,ly,lz,d){ return usable({room,pos:o.pt(lx,ly,lz),face:o.pt(lx,ly,lz+.7),...d}); },
    hide(lx,lz){ HIDES.push({room,pos:o.pt(lx,0,lz)}); },
    water(lx,ly,lz,h,r=.018){ const me=fxMesh(new THREE.CylinderGeometry(r,r*1.5,h,8),0x9db8c4,.55); me.position.copy(o.pt(lx,ly-h/2,lz)); return me; },
    glow(lx,ly,lz,w,h,color,op=.9){ const me=fxMesh(new THREE.PlaneGeometry(w,h),color,op); me.position.copy(o.pt(lx,ly,lz)); me.rotation.y=rot*Math.PI/2; return me; } }; fn(o); }

/* a sixties saloon: its side profile pushed out across the width, with the sides drawn in towards the roof */
function car(o){ const pr=(pts,w,tuck,y0,y1,kind,col)=>{ const s=new THREE.Shape(); pts.forEach((p,i)=>i?(p.length>2?s.quadraticCurveTo(...p):s.lineTo(...p)):s.moveTo(...p)); const g=new THREE.ExtrudeGeometry(s,{depth:w-.12,bevelEnabled:true,bevelThickness:.06,bevelSize:.045,bevelSegments:4,curveSegments:14,steps:1}).translate(0,0,-(w-.12)/2).rotateY(-Math.PI/2); const P=g.attributes.position; for(let i=0;i<P.count;i++){ const k=Math.max(0,Math.min(1,(P.getY(i)-y0)/(y1-y0))); P.setX(i,P.getX(i)*(1-tuck*k)); } g.deleteAttribute('uv'); g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(P.count*2),2)); g.computeVertexNormals(); o.g(kind,col,g); }, c=0x6e1f1c;
  pr([[-2.02,.34],[2.0,.34],[2.08,.42,2.08,.58],[2.08,.78,1.92,.80],[1.0,.88,.72,.90],[-1.0,.92],[-1.5,.90,-2.0,.84],[-2.1,.80,-2.08,.55],[-2.08,.38,-2.02,.34]],1.72,.06,.5,.92,'gloss',c); pr([[.80,.88],[.62,1.05,.34,1.30],[.24,1.37,.05,1.38],[-.72,1.37],[-.98,1.35,-1.10,1.20],[-1.32,.90]],1.50,.16,.9,1.4,'gloss',0x101418); pr([[.28,1.33],[.2,1.40,.04,1.405],[-.72,1.395],[-.92,1.38,-1.02,1.29]],1.44,.10,1.3,1.42,'gloss',c);
  for(const s of[-1,1]){ for(const z of[-1.28,1.3]){ o.g('plain',0x0e0e0f,new THREE.TorusGeometry(.245,.085,12,30).rotateY(Math.PI/2).translate(s*.79,.33,z)); o.g('metal',0xb9bcc0,G.sph(.2,s*.80,.33,z,.28,1,1)); o.g('plain',0x0a0a0a,G.cyl(.25,.25,.1,0,0,0,24).rotateZ(Math.PI/2).translate(s*.76,.33,z)); } o.b('metal',0xb9bcc0,s*.875,.60,0,.012,.025,3.5); for(const z of[-.28,.55]) o.b('metal',0xb9bcc0,s*.872,.76,z,.02,.02,.13); o.g('metal',0xb9bcc0,G.cyl(.115,.115,.05,0,0,0,24).rotateX(Math.PI/2).translate(s*.62,.66,2.08)); o.g('gloss',0xe8e2cc,G.sph(.095,s*.62,.66,2.09,1,1,.4)); o.b('gloss',0x7a1410,s*.66,.58,-2.10,.3,.13,.03); for(const z of[.72,-.18,-1.05]) o.g('gloss',c,rbox(.02,.46,.045,.008).rotateX(z===.72?-.62:z<-1?.5:0).translate(s*.70,1.13,z===.72?.54:z)); }
  o.b('metal',0xc4c7ca,0,.36,2.12,1.74,.11,.09); o.b('metal',0xc4c7ca,0,.36,-2.12,1.74,.11,.09); for(let i=0;i<7;i++) o.b('metal',0xb0b3b6,0,.52+i*.034,2.075,.84,.014,.02); }
let picN=0; const WOODC=0x5c3a22, DARKW=0x3c2516;
const M={ // furniture models
  counter(o,x,w){ o.b('grain',0xc9c3aa,x,0,.3,w,.86,.58); o.b('gloss',0x3a3936,x,.86,.31,w+.01,.05,.64); const n=Math.max(1,Math.round(w/.5)); for(let i=0;i<n;i++){ const cx=x-w/2+(i+.5)*w/n; o.b('grain',0xd9d3bb,cx,.12,.595,w/n-.05,.52,.02); o.b('grain',0xd9d3bb,cx,.68,.595,w/n-.05,.13,.02); o.b('metal',0x6f6a5c,cx,.73,.615,.12,.015,.02);} },
  upper(o,x,w){ o.b('grain',0xc9c3aa,x,1.5,.17,w,.7,.33); const n=Math.max(1,Math.round(w/.5)); for(let i=0;i<n;i++) o.b('grain',0xd9d3bb,x-w/2+(i+.5)*w/n,1.54,.345,w/n-.04,.62,.02); },
  table(o,w,d,h,c=WOODC){ o.b('grain',c,0,h-.05,0,w,.05,d); for(const x of[-1,1])for(const z of[-1,1]) o.b('grain',c,x*(w/2-.07),0,z*(d/2-.07),.07,h-.05,.07); },
  dresser(o,w,h,c=WOODC){ o.b('grain',c,0,.06,.25,w,h-.06,.48); o.b('grain',DARKW,0,h,.25,w+.05,.03,.53); const rows=Math.round(h/.27); for(let r=0;r<rows;r++)for(const s of[-1,1]){ o.b('grain',0x6f4a2c,s*w/4,.12+r*(h-.12)/rows,.495,w/2-.05,(h-.12)/rows-.03,.02); o.b('metal',0x8c7440,s*w/4,.12+(r+.42)*(h-.12)/rows,.51,.09,.02,.025);} o.solid(0,.25,w,.5,h); },
  wardrobe(o,w=1.2){ o.b('grain',DARKW,0,0,.3,w,2.1,.58); for(const s of[-1,1]){ o.b('grain',0x553420,s*w/4,.1,.595,w/2-.03,1.9,.02); o.b('metal',0x8c7440,s*.05,1,.62,.02,.14,.02);} o.b('grain',DARKW,0,2.1,.3,w+.08,.07,.64); o.solid(0,.3,w,.6,2.1);
    o.use(0,1.1,.6,{name:'wardrobe',verb:'Rattle',kind:'rattle',scare:7,sound:'rattle',size:[w,2,.2],cost:7}); },
  bed(o,w,c,c2){ o.b('grain',DARKW,0,0,.04,w+.1,1.15,.07); o.b('grain',WOODC,0,.12,1.05,w,.2,2); o.b('fabric',0xb8ae9a,0,.32,1.03,w-.04,.2,1.94); o.b('fabric',c,0,.35,1.3,w+.03,.2,1.45); o.b('fabric',c2,0,.5,.72,w+.04,.06,.3); for(const s of w>1.2?[-1,1]:[0]) o.b('fabric',0xc9c2b2,s*w/4,.52,.33,w>1.2?w/2-.1:w-.2,.13,.38); o.solid(0,1.05,w,2.05,.58); },
  shelf(o,w,h,c=WOODC,n=5,y=0){ for(const s of[-1,1]) o.b('grain',c,s*(w/2-.02),y,.17,.04,h,.32); for(let i=0;i<n;i++) o.b('grain',c,0,y+i*(h-.04)/(n-1),.17,w,.03,.32); o.b('grain',DARKW,0,y,.02,w,h,.02); },
  books(o,w,h,n=5){ const cs=[0x5e2620,0x2b4437,0x33375a,0x6e5328,0x40302a,0x59584a]; for(let i=0;i<n-1;i++){ let x=-w/2+.07; while(x<w/2-.12){ const bw=.025+rnd()*.035,bh=.2+rnd()*.08; if(rnd()<.88) o.b('fabric',cs[rnd()*6|0],x,i*(h-.04)/(n-1)+.03,.17,bw,bh,.2); x+=bw+.004; } } },
  toilet(o){ o.b('gloss',0xc8c4b8,0,.4,.11,.42,.36,.18); o.c('gloss',0xc8c4b8,0,0,.36,.13,.15,.36); o.c('gloss',0xd0ccc0,0,.36,.42,.2,.16,.06); o.c('gloss',0x2a2f30,0,.421,.42,.14,.14,.004); o.solid(0,.3,.42,.62,.45);
    o.use(0,.6,.3,{name:'toilet',verb:'Flush',kind:'flush',scare:5,sound:'flush',size:[.45,.75,.6],cost:6}); },
  vanity(o,w=.9){ o.b('grain',0x77705c,0,0,.25,w,.78,.48); o.b('gloss',0xc7c2b4,0,.78,.26,w+.03,.05,.53); o.c('gloss',0x8f8c84,0,.832,.28,.17,.12,.004); o.b('metal',0xa5a59f,0,.83,.08,.03,.17,.03); o.b('metal',0xa5a59f,0,.98,.14,.03,.025,.14); o.solid(0,.25,w,.5,.83);
    const fx=o.water(0,.98,.2,.15); o.use(0,.95,.2,{name:'sink',verb:'Run',kind:'tap',scare:6,sustain:1,loop:'water',size:[.45,.35,.4],fx,cost:7});
    o.b('grain',DARKW,0,1.15,.02,w*.8,.95,.03); o.b('metal',0x7d8b90,0,1.19,.04,w*.72,.87,.012);
    const mk=o.glow(0,1.6,.052,w*.62,.7,0xffffff,.95); mk.material.map=mirrorTex(); mk.material.needsUpdate=true;
    o.use(0,1.6,.05,{name:'mirror',verb:'Write on',kind:'mirror',scare:11,sound:'scratch',size:[w*.75,.9,.08],cost:12,fx:mk,once:1,noise:4}); },
  picture(o,x,y,w,h){ const land=w>h, k=land?['land0','land1']:['face0','face1','face2'], kind=k[picN++%k.length], tilt=(rnd()-.5)*.14, T=g=>g.translate(0,-h/2,0).rotateZ(tilt).translate(x,y+h/2,0); const fr=(X,Y,W,H)=>o.g('grain',0x3a2413,T(rbox(W,H,.05,.012).translate(X,Y+h/2,.03))); fr(0,h/2-.035,w,.07); fr(0,-h/2+.035,w,.07); fr(-w/2+.035,0,.07,h); fr(w/2-.035,0,.07,h); o.g(kind,0xffffff,T(new THREE.PlaneGeometry(w-.1,h-.1).translate(0,h/2,.022))); },
};
let _mt; function mirrorTex(){ if(_mt) return _mt; const c=document.createElement('canvas'); c.width=c.height=256; const g=c.getContext('2d'); g.fillStyle='#7d1512'; g.font='italic 78px "IM Fell English", Georgia, serif'; g.textAlign='center'; ['GET','OUT'].forEach((t,i)=>{ g.fillText(t,128,105+i*78); }); for(let i=0;i<16;i++){ const x=40+rnd()*176; g.fillRect(x,100+rnd()*70,2+rnd()*2,20+rnd()*60); } _mt=new THREE.CanvasTexture(c); _mt.colorSpace=THREE.SRGBColorSpace; return _mt; }

function furnish(){
  // Kitchen
  F('kitchen',0,.08,0,o=>{ o.g('gloss',0xcfcab6,rbox(.8,1.85,.70,.045,1).translate(.55,.925,.37)); o.g('gloss',0xd8d3bf,rbox(.78,1.12,.055,.024,1).translate(.55,1.27,.745)); o.g('gloss',0xd8d3bf,rbox(.78,.62,.055,.024,1).translate(.55,.36,.745)); o.b('metal',0x55554f,.24,.95,.79,.025,.5,.03); o.solid(.55,.38,.8,.76,1.85);
    const fr=o.glow(.55,1.26,.775,.74,1.08,0xd8e6d8,.75); o.use(.55,1.1,.75,{name:'fridge',verb:'Throw open',kind:'fridge',scare:7,sound:'rattle',size:[.8,1.8,.2],fx:fr,sustain:1,loop:'hum',light:[.5,.6,.5],cost:8});
    M.counter(o,2.27,2.6); M.counter(o,5.13,1.5); M.upper(o,1.35,.75); M.upper(o,4.95,1.7); o.solid(3.4,.31,4.9,.62,.9);
    o.b('metal',0x8d8f8e,2.5,.912,.32,.7,.004,.42); o.b('gloss',0x20211f,2.5,.915,.32,.6,.003,.34); o.b('metal',0xb0b0a8,2.5,.91,.07,.035,.25,.035); o.b('metal',0xb0b0a8,2.5,1.14,.17,.035,.03,.2);
    o.use(2.5,1.05,.25,{name:'kitchen sink',verb:'Run',kind:'tap',scare:6,sustain:1,loop:'water',size:[.6,.35,.5],fx:o.water(2.5,1.14,.25,.22),cost:7});
    o.b('metal',0x2c2c2e,3.97,0,.31,.78,.9,.62); o.b('gloss',0x0e0e10,3.97,.3,.63,.6,.36,.01); o.b('metal',0x8b8b88,3.97,.72,.64,.6,.03,.03); for(const x of[-.18,.18])for(const z of[.17,.45]) o.c('metal',0x111113,3.97+x,.9,z,.1,.1,.012); o.b('metal',0x3c3c3e,3.97,1.6,.22,.78,.18,.4);
    const fl=o.glow(3.97,1.05,.32,.7,.34,0xff7a24,.8); fl.material.blending=THREE.AdditiveBlending; fl.material.map=flameTex();
    o.use(3.97,1,.32,{name:'stove',verb:'Ignite',kind:'stove',scare:8,sustain:1,loop:'fire',size:[.78,.3,.6],fx:fl,light:[2.2,.8,.2],hurt:{r:1.1,dmg:7},cost:10});
    o.g('gloss',0xc9c3ae,rbox(.5,.28,.36,.025,1).translate(5.3,1.05,.27)); o.b('gloss',0x15171a,5.26,.955,.449,.34,.19,.004); o.b('gloss',0xb9b39e,5.485,.955,.449,.07,.19,.004); const mw=o.glow(5.26,1.05,.456,.32,.18,0xffd27a,.8); o.use(5.3,1.05,.4,{name:'microwave',verb:'Start',kind:'microwave',scare:5,sustain:1,dur:9,loop:'hum',endSound:'ding',size:[.5,.3,.3],fx:mw,light:[.7,.5,.2],cost:6});
    o.prop('knife',3.25,.91,.35); o.prop('mug',4.65,.91,.3); o.prop('bottle',1.55,.91,.25); o.prop('pan',3.8,.92,.45); });
  F('kitchen',3,3.05,0,o=>{ o.b('grain',0x6d654f,0,0,0,1.5,.86,.7); o.b('grain',0x7a5533,0,.86,0,1.65,.06,.85); o.solid(0,0,1.6,.8,.92); o.prop('plate',-.5,.92,.1); o.prop('plate',-.1,.92,-.15); o.prop('bottle',.4,.92,.1); o.prop('pan',.55,.92,-.2); });
  // Dining
  F('dining',8.5,2.9,0,o=>{ M.table(o,2.3,1.05,.76); o.solid(0,0,2.2,1,.76); o.prop('candle',-.35,.76,0); o.prop('vase',.1,.76,0); o.prop('plate',-.8,.76,.3); o.prop('plate',.8,.76,-.3); o.prop('plate',.8,.76,.3); });
  for(const [x,z,r] of [[7.7,2.05,0],[9.1,2.05,.1],[7.7,3.8,3.2],[9.2,3.78,3],[10.05,2.9,-1.5],[6.95,3.0,1.6]]) prop('chair',ROOM.dining,x,0,z,r);
  F('dining',11-.08,4.4,3,o=>{ M.dresser(o,1.7,.9); o.prop('vase',-.6,.93,.25); o.prop('plate',.1,.93,.25); o.prop('candle',.55,.93,.25); M.picture(o,0,1.35,.8,1,0x4a3d33); });
  // Hall
  F('hall',5.6,6.08,0,o=>{ o.b('grain',DARKW,0,.74,.17,1.1,.04,.32); for(const s of[-1,1]) o.b('grain',DARKW,s*.48,0,.17,.05,.74,.26); o.solid(0,.17,1.1,.34,.78); o.prop('lamp',-.35,.78,.17); o.prop('book',.2,.78,.17); M.picture(o,0,1.25,.6,.8,0x3a3b2f); });
  F('hall',10.6,6.08,0,o=>M.picture(o,-.35,1.3,.5,.7,0x4b2f2a)); F('hall',15.9,6.08,0,o=>M.picture(o,.5,1.25,.7,.9,0x2f3a3b)); F('hall',7,7.92,2,o=>M.picture(o,0,1.3,.9,.7,0x3d3a2a));
  F('hall',22.92,7,3,o=>{ M.shelf(o,1,.8,DARKW,3); o.solid(0,.17,1,.34,.8); o.prop('vase',0,.8,.17); });
  // Living
  F('living',.08,11,1,o=>{ o.b('brick',0x7d5141,0,0,.22,1.9,1.2,.42); o.b('brick',0x6f483a,0,1.2,.16,1.2,1.6,.3); o.b('grain',DARKW,0,1.2,.27,2.1,.07,.54); o.b('plain',0x050404,0,.02,.44,.95,.75,.02); o.b('metal',0x1b1a19,0,.05,.5,.8,.06,.16); o.b('concrete',0x5c5650,0,0,.7,1.9,.03,.55); o.solid(0,.25,1.9,.5,1.25);
    const f=o.glow(0,.36,.47,.85,.62,0xff7a24,.95); f.material.map=flameTex(); f.material.blending=THREE.AdditiveBlending;
    o.use(0,.5,.45,{name:'fireplace',verb:'Ignite',kind:'fire',scare:9,sustain:1,loop:'fire',size:[1,.8,.2],fx:f,light:[2.8,1,.25],hurt:{r:1.2,dmg:6},cost:12});
    o.prop('candle',-.75,1.27,.27); o.prop('vase',.7,1.27,.27); o.prop('candle',.35,1.27,.27); M.picture(o,0,1.55,.9,.95,0x4e4133); });
  F('living',3.5,13.92,2,o=>{ o.b('grain',DARKW,0,.05,.25,1.6,.45,.42); o.solid(0,.25,1.6,.46,.5); o.b('plain',0x121214,0,.5,.25,.95,.72,.42); o.b('gloss',0x1c2322,0,.58,.465,.72,.54,.01); const s=o.glow(0,.85,.475,.72,.54,0xffffff,.95); s.material.map=staticTex();
    o.use(0,.85,.45,{name:'television',verb:'Switch on',kind:'tv',scare:9,sustain:1,loop:'static',size:[1,.75,.3],fx:s,light:[1.1,1.35,1.7],flick:1,cost:9,noise:12}); });
  F('living',3.5,9.9,0,o=>{ const c=0x4f3a2f; o.b('fabric',c,0,.1,.45,2.1,.32,.85); o.b('fabric',c,0,.4,.12,2.1,.5,.22); for(const s of[-1,1]){ o.b('fabric',c,s*1.0,.1,.45,.2,.55,.88); o.b('fabric',0x5d463a,s*.45,.42,.52,.86,.12,.66);} o.solid(0,.45,2.2,.9,.85); });
  F('living',3.5,11.75,0,o=>{ M.table(o,1.1,.6,.42); o.solid(0,0,1.1,.6,.42); o.prop('mug',.3,.42,.1); o.prop('book',-.25,.42,0); o.prop('bottle',.05,.42,-.15); });
  F('living',1.3,8.08,0,o=>{ M.shelf(o,1.3,2); M.books(o,1.3,2); o.solid(0,.17,1.3,.34,2); });
  F('living',7.92,13.0,3,o=>{ o.b('grain',0x26150d,0,0,.28,1.45,1.2,.5); o.b('grain',0x26150d,0,.68,.62,1.45,.08,.3); o.b('gloss',0xcfc9b8,0,.76,.65,1.3,.02,.2); for(let i=0;i<18;i++) if(i%7!==2&&i%7!==6) o.b('gloss',0x0c0c0c,-.6+i*.07,.78,.61,.03,.015,.12); o.solid(0,.38,1.45,.78,1.2);
    o.use(0,.9,.65,{name:'piano',verb:'Play',kind:'piano',scare:11,sound:'piano',size:[1.45,.6,.5],cost:10,noise:14}); o.prop('candle',-.5,1.2,.25); o.prop('doll',.4,1.2,.25); });
  F('living',6.4,8.5,0,o=>{ o.b('fabric',0x57533c,0,.1,.3,.8,.32,.7); o.b('fabric',0x57533c,0,.4,0,.8,.55,.18); o.solid(0,.25,.85,.8,.8); });
  // Foyer
  F('foyer',10.92,10,3,o=>{ o.b('grain',0x35190e,0,0,.2,.5,2.2,.38); o.b('grain',0x35190e,0,2.2,.2,.6,.08,.44); o.g('gloss',0xc9bc98,G.cyl(.17,.17,.02,0,0,0,24).rotateX(Math.PI/2).translate(0,1.85,.4)); o.b('plain',0x111111,.03,1.85,.415,.01,.12,.005); o.b('plain',0x111111,.03,1.84,.415,.08,.01,.005); o.b('gloss',0x14100c,0,.5,.395,.3,1,.01); o.b('metal',0x9a7c3c,0,.8,.402,.015,.6,.005); o.g('metal',0x9a7c3c,G.sph(.07,0,.8,.405,1,1,.2)); o.solid(0,.2,.5,.4,2.2);
    o.use(0,1.5,.35,{name:'grandfather clock',verb:'Strike',kind:'clock',scare:9,sound:'chime',size:[.5,2.1,.3],cost:9,noise:16}); });
  F('foyer',8.08,13,1,o=>{ M.dresser(o,.9,.8); o.prop('lamp',-.25,.83,.25); o.prop('vase',.25,.83,.25); M.picture(o,0,1.25,.6,.8,0x55443a); });
  // Study
  F('study',14.92,9.9,3,o=>{ o.b('grain',DARKW,0,.72,.36,1.7,.05,.72); for(const s of[-1,1]) o.b('grain',DARKW,s*.62,0,.36,.4,.72,.62); o.solid(0,.36,1.7,.72,.77); o.b('plain',0x9a9684,-.2,.77,.22,.46,.38,.36); o.b('gloss',0x101512,-.2,.82,.405,.36,.28,.01); const s=o.glow(-.2,.96,.413,.36,.28,0x9ad8b0,.9); s.material.map=staticTex();
    o.use(-.2,.95,.35,{name:'computer',verb:'Wake',kind:'pc',scare:7,sustain:1,loop:'static',size:[.5,.42,.3],fx:s,light:[.5,1,.7],flick:1,cost:7});
    o.b('gloss',0x111113,.5,.77,.3,.2,.08,.2); o.b('gloss',0x111113,.5,.85,.3,.24,.04,.06); o.use(.5,.85,.3,{name:'telephone',verb:'Ring',kind:'phone',scare:8,sustain:1,dur:12,loop:'ring',size:[.3,.2,.28],cost:7,noise:18}); o.prop('lamp',.75,.77,.2); o.prop('book',.2,.77,.45); });
  prop('chair',ROOM.study,13.6,0,9.9,-1.4);
  F('study',12.2,11.52,2,o=>{ M.shelf(o,1.2,2); M.books(o,1.2,2); o.solid(0,.17,1.2,.34,2); });
  bookcaseTrap();
  // Powder room
  F('powder',14.92,12.8,3,M.toilet); F('powder',13,11.68,0,o=>{ M.vanity(o,.8); o.prop('soap',.3,.83,.15); });
  // Bathrooms
  const tub=o=>{ o.b('gloss',0xc9c5b8,0,0,.38,1.7,.55,.74); o.b('gloss',0x3b3d3a,0,.552,.38,1.5,.003,.56); o.b('metal',0xaaaaaa,-.75,1.0,.38,.03,1.1,.03); o.b('metal',0xaaaaaa,-.65,2.07,.38,.2,.03,.14); o.solid(0,.38,1.7,.76,.55); for(let i=0;i<9;i++) o.b('fabric',0xc9d2c6,.42+i*.052,.3,.78+(i%2)*.035,.06,1.78,.05); o.b('metal',0xb9bcc0,0,2.08,.79,1.72,.02,.02);
    const w=o.water(-.62,2.07,.38,1.5,.07); o.use(-.55,1.2,.38,{name:'shower',verb:'Turn on',kind:'shower',scare:8,sustain:1,loop:'water',size:[.5,1.8,.6],fx:w,cost:8}); };
  F('bath',13.6,2.68,0,o=>{ tub(o); o.prop('soap',.4,.55,.05); }); F('bath',12.68,4.7,1,M.toilet); F('bath',15.92,4.2,3,o=>{ M.vanity(o); o.prop('soap',.35,.83,.15); });
  F('ensuite',13.0+.55,2.52,2,tub); F('ensuite',12.68,.75,1,M.toilet); F('ensuite',14.75,.08,0,o=>{ M.vanity(o,1.1); o.prop('soap',.4,.83,.15); o.prop('mug',-.4,.83,.15); });
  // Master bedroom
  F('master',20.4,.08,0,o=>{ M.bed(o,1.75,0x4b3040,0x6d5a62); M.picture(o,0,1.45,1.1,.8,0x39424a); });
  for(const x of[19.1,21.7]) F('master',x,.08,0,o=>{ o.b('grain',WOODC,0,0,.22,.5,.55,.42); o.solid(0,.22,.5,.44,.55); o.prop('lamp',0,.55,.2); if(x<20) o.prop('book',.12,.55,.35); });
  F('master',22.92,4,3,o=>{ M.dresser(o,1.4,.95); o.prop('vase',.4,.98,.25); o.prop('doll',-.4,.98,.25);
    o.b('grain',0x4a2a18,.0,.98,.2,.2,.1,.15); o.use(0,1.05,.25,{name:'music box',verb:'Wind',kind:'musicbox',scare:10,sustain:1,dur:14,loop:'musicbox',size:[.28,.2,.25],cost:9,noise:10}); });
  F('master',21,5.92,2,M.wardrobe); HIDES.push({room:ROOM.master,pos:new THREE.Vector3(22.3,0,1.6)});
  rockingChair(17,0,3.9);
  // Guest bedroom
  F('bed2',16.4,13.92,2,o=>M.bed(o,1.35,0x38483d,0x67705a)); F('bed2',15.08,9.9,1,M.wardrobe);
  F('bed2',18.63,10.4,3,o=>{ M.table(o,1.2,.55,.75); o.solid(0,0,1.2,.55,.75); }); 
  F('bed2',18.63,10.4,3,o=>{ o.b('grain',0x4c2f1c,.1,.75,.02,.5,.28,.2); o.b('fabric',0x8d7a55,-.02,.79,.125,.2,.2,.01); o.use(.1,.9,.1,{name:'radio',verb:'Tune',kind:'radio',scare:8,sustain:1,loop:'radio',size:[.55,.32,.28],cost:7,noise:12}); o.prop('book',-.4,.75,0); });
  F('bed2',17.5,13.92,2,o=>{ o.b('grain',WOODC,0,0,.22,.45,.5,.42); o.solid(0,.22,.45,.44,.5); o.prop('lamp',0,.5,.22); });
  HIDES.push({room:ROOM.bed2,pos:new THREE.Vector3(15.6,0,11.1)});
  // Child's bedroom
  F('bed3',22.92,11.2,3,o=>M.bed(o,.95,0x7a4c50,0xa0846a)); F('bed3',19.08,12.6,1,M.wardrobe);
  F('bed3',22.92,9.3,3,o=>{ o.b('grain',0x8d7b66,0,0,.22,.9,.5,.42); o.solid(0,.22,.9,.44,.5); o.prop('teddy',.25,.5,.22); o.b('grain',0xa58a72,-.2,.5,.2,.34,.34,.3); o.g('grain',0x6b2f2a,new THREE.ConeGeometry(.3,.2,4).rotateY(.785).translate(-.2,.94,.2)); });
  F('bed3',19.08,9.6,1,o=>{ o.b('grain',0x8d5a44,0,0,.25,.8,.42,.45); o.solid(0,.25,.8,.48,.42); o.use(0,.4,.3,{name:'toy chest',verb:'Open',kind:'toys',scare:9,sound:'giggle',size:[.8,.5,.5],cost:9}); o.prop('ball',.15,.42,.25); });
  prop('ball',ROOM.bed3,20.6,0,12.4); prop('teddy',ROOM.bed3,22.4,.6,10.7); prop('doll',ROOM.bed3,20.1,0,10.4); HIDES.push({room:ROOM.bed3,pos:new THREE.Vector3(22.3,0,13.3)});
  // Laundry
  F('laundry',-4,3.08,0,o=>{ [['washing machine',0,'Shake'],['dryer',.75,'Start']].forEach(([n,x,v],i)=>{ o.b('gloss',0xb9b8b0,x,0,.32,.68,.92,.62); o.b('metal',0x84847e,x,.92,.08,.68,.16,.12); o.g('metal',0x6a6c6c,G.cyl(.23,.23,.03,0,0,0,24).rotateX(Math.PI/2).translate(x,.48,.64)); o.g('gloss',0x101314,G.cyl(.18,.18,.03,0,0,0,24).rotateX(Math.PI/2).translate(x,.48,.65)); o.use(x,.6,.4,{name:n,verb:v,kind:'washer'+i,scare:7,sustain:1,loop:'rumble',size:[.68,1,.6],cost:8,noise:13}); }); o.solid(.37,.33,1.45,.66,.95);
    o.b('gloss',0xbab8ae,2.1,.5,.3,.7,.38,.55); o.b('metal',0x555555,2.1,0,.3,.1,.5,.1); o.b('metal',0xaaaaa4,2.1,.88,.07,.03,.25,.03); o.b('metal',0xaaaaa4,2.1,1.1,.16,.03,.03,.18); o.solid(2.1,.3,.7,.6,.9); o.use(2.1,1,.25,{name:'utility sink',verb:'Run',kind:'tap',scare:6,sustain:1,loop:'water',size:[.65,.35,.5],fx:o.water(2.1,1.1,.24,.25),cost:7});
    M.shelf(o,2.2,.5,0x7a7568,2,1.5); o.prop('soap',.2,1.52,.17); o.prop('soap',-.6,1.52,.17); });
  F('laundry',-4.92,7.1,1,o=>{ o.b('fabric',0x82795f,0,0,.35,.6,.55,.45); o.solid(0,.35,.6,.45,.55); });
  // Garage
  F('garage',-4.6,11.5,0,o=>{ car(o); o.solid(0,0,1.75,4.1,1.3); const h=o.glow(0,.66,2.09,1.5,.17,0xfff0c4,.95); o.use(0,.9,0,{name:'car alarm',verb:'Set off',kind:'car',scare:10,sustain:1,dur:12,loop:'alarm',size:[1.8,1.3,4.2],fx:h,light:[2.4,2,1.3],flick:2,cost:14,noise:26}); });
  F('garage',-.4,11.6,3,o=>{ M.table(o,2,.6,.88,0x6b5236); o.b('grain',0x59472f,0,1.2,-.3,2,.8,.03); o.solid(0,0,2,.6,.9); }); F('garage',-.4,11.6,3,o=>{ o.prop('hammer',-.6,.88,.1); o.prop('tool',.1,.88,.12); o.prop('can',.6,.88,.05); o.prop('tool',-.2,.88,.05); });
  F('garage',-6.92,12.6,1,o=>{ M.shelf(o,1.5,1.9,0x5b5044,4); o.solid(0,.17,1.5,.34,1.9); o.prop('can',-.4,.66,.17); o.prop('can',.1,.66,.17); o.prop('box',.4,1.27,.17); });
  F('garage',-3.6,13.92,2,o=>{ for(let i=0;i<5;i++) o.b('plain',0x77736a,-.0,.02+i*.46,.05,4.4,.44,.06); o.use(1.8,1,.1,{name:'garage door',verb:'Shake',kind:'gdoor',scare:8,sound:'bang',size:[1.2,1.6,.2],cost:9,noise:16}); });
  HIDES.push({room:ROOM.garage,pos:new THREE.Vector3(-6.3,0,9)}); HIDES.push({room:ROOM.living,pos:new THREE.Vector3(1.9,0,13.3)}); HIDES.push({room:ROOM.study,pos:new THREE.Vector3(14.4,0,11.1)}); HIDES.push({room:ROOM.laundry,pos:new THREE.Vector3(-.5,0,3.5)}); HIDES.push({room:ROOM.bath,pos:new THREE.Vector3(15.4,0,3.1)}); HIDES.push({room:ROOM.powder,pos:new THREE.Vector3(14.2,0,13.5)});
  // Basement
  F('basement',3.08,2,1,o=>{ M.shelf(o,2,1.9,0x5b5044,4); o.solid(0,.17,2,.34,1.9); o.prop('can',-.6,.66,.17); o.prop('box',.2,.66,.17); o.prop('bottle',-.2,1.27,.17); o.prop('box',.6,1.27,.17); });
  F('basement',6,7.92,2,o=>{ o.b('gloss',0xa9a79c,0,0,.38,1.5,.85,.72); o.b('gloss',0xb5b3a8,0,.85,.38,1.54,.08,.76); o.solid(0,.38,1.5,.76,.93); const l=o.glow(0,.95,.75,1.4,.05,0xbfe0e8,.8); o.use(0,.9,.45,{name:'chest freezer',verb:'Slam',kind:'freezer',scare:9,sound:'bang',size:[1.5,.4,.7],cost:9,fx:l}); });
  F('basement',8.4,3.6,0,o=>{ M.table(o,1.2,.8,.74,0x54432f); o.solid(0,0,1.2,.8,.74); o.prop('doll',-.3,.74,0); o.prop('candle',.2,.74,.1); o.prop('hammer',.35,.74,-.2); });
  prop('chair',ROOM.basement,8.4,-3,4.6,3.3); prop('box',ROOM.basement,3.7,-3,6.4); prop('box',ROOM.basement,4.2,-3,7.3); prop('box',ROOM.basement,3.75,-2.7,6.4);
  F('basement',10.92,5.5,3,o=>{ o.b('fabric',0x4a4535,0,.1,.4,1.6,.32,.8); o.b('fabric',0x4a4535,0,.4,.1,1.6,.45,.2); o.solid(0,.4,1.6,.8,.8); }); HIDES.push({room:ROOM.basement,pos:new THREE.Vector3(3.6,-3,4)});
  // Boiler room
  F('boiler',15.6,.08,0,o=>{ o.c('metal',0x5b3a2c,0,.15,.75,.55,.55,1.7,20); o.c('metal',0x43291f,0,1.85,.75,.2,.5,.2,20); o.c('metal',0x6a6660,0,2,.75,.09,.09,.7); o.b('metal',0x241a16,0,.5,1.28,.4,.34,.06); for(const x of[-1.5,1.4]) o.b('metal',0x6a6660,x*.8,2.35,.75,2.3,.07,.07); o.solid(0,.75,1.1,1.1,1.9);
    const f=o.glow(0,.67,1.318,.34,.26,0xff6a1c,.95); const st=o.glow(0,1.4,1.45,1.8,1.6,0xc8cdd0,.28); st.material.map=puffTex();
    o.use(0,1.1,1.2,{name:'boiler',verb:'Overload',kind:'boiler',scare:14,sound:'steam',size:[1.1,1.7,.5],fx:st,light:[2.2,.7,.2],cost:18,noise:16,hurt:{r:2.2,dmg:22},burst:1}); f.visible=true; });
  F('boiler',18.92,3,3,o=>{ o.b('metal',0x5d615f,0,1.05,.07,.6,.9,.13); o.b('metal',0x6c706d,.0,1.1,.145,.52,.8,.02); o.b('plain',0x9a2a20,0,1.45,.165,.06,.14,.03); for(const s of[-1,1])for(let i=0;i<4;i++) o.b('plain',0x141414,s*.14,1.18+i*.11,.158,.12,.05,.01); o.b('metal',0x5d615f,0,1.95,.05,.05,.75,.05);
    o.use(0,1.45,.12,{name:'breaker',verb:'Cut the power at the',kind:'breaker',scare:12,sound:'thunk',size:[.62,.92,.2],cost:22,noise:60,breaker:1}); });
  F('boiler',13.4,5.92,2,o=>{ M.shelf(o,1.2,1.7,0x5b5044,4); o.solid(0,.17,1.2,.34,1.7); o.prop('tool',0,.58,.17); o.prop('can',.3,1.13,.17); o.prop('can',-.3,1.13,.17); });
  prop('box',ROOM.boiler,18.2,-3,5.2); HIDES.push({room:ROOM.boiler,pos:new THREE.Vector3(17.6,-3,.9)});
  // Stairs
  for(let i=0;i<14;i++){ const z1=STAIR.zTop-i*4.8/14, y=-(i+1)*3/14; box(ROOM.stairs,'grain',0x5a4530,STAIR.x0+.08,y-.22,z1-4.8/14,STAIR.x1-.08,y,z1); box(ROOM.stairs,'grain',0x3c2c1e,STAIR.x0+.08,-3,z1-4.8/14,STAIR.x1-.08,y-.2,z1-4.8/14+.02); }
  chandelier();
}
/* set pieces that move */
const RIGS={};
function rockingChair(x,y,z){ const c=0x3d2414, me=partsMesh('grain',[[c,G.box(.5,.05,.48,0,.42)],[c,G.box(.5,.08,.04,0,1.12,-.27)],...[-.18,-.06,.06,.18].map(q=>[c,G.box(.04,.66,.03,q,.76,-.25)]),...[-.24,.24].flatMap(q=>[[c,G.box(.045,.38,.045,q,.22,.18)],[c,G.box(.045,.38,.045,q,.22,-.2)],[c,G.box(.05,.04,.9,q,.03,0)],[c,G.box(.05,.04,.46,q,.66,-.02)]])]);
  me.position.set(x,y,z); me.rotation.y=.9; inRoom(me,ROOM.master); houseGroup.add(me); RIGS.rocker=me; solid(x-.3,y,z-.3,x+.3,y+1,z+.3);
  usable({room:ROOM.master,pos:new THREE.Vector3(x,.7,z),face:new THREE.Vector3(x+.8,0,z),name:'rocking chair',verb:'Rock',kind:'rocker',scare:8,sustain:1,dur:12,loop:'creak',size:[.6,1.1,.7],cost:7}); }
function chandelier(){ const parts=[[0x6d5526,G.cyl(.05,.09,.25)],[0x6d5526,new THREE.TorusGeometry(.5,.02,6,24).rotateX(Math.PI/2)],[0x6d5526,G.cyl(.012,.012,.55,0,.38)]]; for(let i=0;i<8;i++){ const a=i*Math.PI/4,x=Math.cos(a)*.5,z=Math.sin(a)*.5; parts.push([0xe8dcc0,G.cyl(.018,.018,.13,x,.08,z)],[0xb8c0c4,new THREE.OctahedronGeometry(.035).translate(x,-.08,z)],[0x6d5526,G.box(.5,.012,.012).translate(.25,0,0).rotateY(-a)]); }
  const me=partsMesh('gloss',parts); me.position.set(8.5,2.12,2.9); inRoom(me,ROOM.dining); houseGroup.add(me); RIGS.chandelier=me;
  usable({room:ROOM.dining,pos:new THREE.Vector3(8.5,2.12,2.9),face:new THREE.Vector3(8.5,0,3.9),name:'chandelier',verb:'Drop',kind:'chandelier',scare:20,size:[1.1,.4,1.1],cost:20,noise:20,once:1,drop:1}); }
function bookcaseTrap(){ const g=new THREE.Group(), c=0x432a19, parts=[]; for(const s of[-1,1]) parts.push([c,G.box(.32,2.1,.04,.17,1.05,s*.65)]); for(let i=0;i<6;i++) parts.push([c,G.box(.32,.03,1.3,.17,.02+i*.41,0)]); parts.push([0x2c1a0f,G.box(.02,2.1,1.3,.01,1.05,0)]); const cs=[0x5e2620,0x2b4437,0x33375a,0x6e5328,0x40302a]; for(let i=0;i<5;i++){ let z=-.6; while(z<.58){ const w=.03+rnd()*.03,h=.2+rnd()*.12; if(rnd()<.9) parts.push([cs[rnd()*5|0],G.box(.2,h,w,.18,.04+i*.41+h/2,z)]); z+=w+.004; } }
  const me=partsMesh('grain',parts); g.add(me); g.position.set(11.09,0,9.7); inRoom(g,ROOM.study); houseGroup.add(g); RIGS.bookcase=g; RIGS.bookcaseSolid=solid(11.08,0,9.05,11.42,2.1,10.35);
  usable({room:ROOM.study,pos:new THREE.Vector3(11.3,1.2,9.7),face:new THREE.Vector3(12.1,0,9.7),name:'bookcase',verb:'Topple',kind:'bookcase',scare:18,size:[.35,2.1,1.3],cost:18,noise:20,once:1,topple:1}); }
const canvasTex=(w,h,fn)=>{ const c=document.createElement('canvas'); c.width=w;c.height=h; fn(c.getContext('2d'),c); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t; };
let _ft,_st,_pt; const flameTex=()=>_ft||(_ft=canvasTex(128,128,g=>{ for(let i=0;i<60;i++){ const x=14+rnd()*100,h=30+rnd()*80*(1-Math.abs(x-64)/80),q=g.createRadialGradient(x,128-h/3,1,x,128-h/3,h/2); q.addColorStop(0,'rgba(255,235,170,.32)'); q.addColorStop(1,'rgba(255,60,0,0)'); g.fillStyle=q; g.save(); g.translate(x,0); g.scale(.4,1); g.translate(-x,0); g.fillRect(x-80,128-h,160,h); g.restore(); } }));
const puffTex=()=>_pt||(_pt=canvasTex(128,128,g=>{ for(let i=0;i<30;i++){ const x=30+rnd()*68,y=30+rnd()*68,q=g.createRadialGradient(x,y,1,x,y,30); q.addColorStop(0,'rgba(255,255,255,.25)'); q.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=q; g.fillRect(0,0,128,128);} }));
function staticTex(){ if(_st) return _st; _st=canvasTex(96,72,g=>drawStatic(g)); return _st; }
function drawStatic(g){ const d=g.createImageData(96,72); for(let i=0;i<d.data.length;i+=4){ const v=Math.random()*200+((i/4/96|0)%9<2?40:0); d.data[i]=d.data[i+1]=d.data[i+2]=v; d.data[i+3]=255; } g.putImageData(d,0,0); }

/* ---------- shell ---------- */
function buildRoom(r){
  const [wk,wc]=r.wall, T=WALL, trim=r.wains&&r.wains>0xb00000?0xd8d1bf:['ensuite','bath','laundry'].includes(r.id)?0xd8d1bf:0x5e3d25, low=r.y0<0;
  box(r,r.floor[0],r.floor[1],r.x0,r.y0-.1,r.z0,r.x1,r.y0,r.z1);
  if(r.id!=='stairs') box(r,'plaster',low?0x9a8566:0xd2cab6,r.x0,r.y1,r.z0,r.x1,r.y1+.1,r.z1); else box(r,'plaster',0xd2cab6,r.x0,r.y1,r.z0,r.x1,r.y1+.1,r.z1);
  if(low&&r.id==='basement') for(let x=r.x0+1;x<r.x1;x+=1.3) box(r,'grain',0x4c3a28,x,r.y1-.18,r.z0,x+.1,r.y1,r.z1);
  for(const [w,at,from,to,s] of [['z',r.z0,r.x0,r.x1,1],['z',r.z1,r.x0,r.x1,-1],['x',r.x0,r.z0,r.z1,1],['x',r.x1,r.z0,r.z1,-1]]){
    const slab=(kind,color,u0,u1,y0,y1,th,isWall)=>{ if(u1-u0<.005||y1-y0<.005) return; if(flatTrim) flatTrim=th; const a=s>0?at:at-th,b=s>0?at+th:at; const v=w==='z'?[u0,y0,a,u1,y1,b]:[a,y0,u0,b,y1,u1]; box(r,kind,color,...v); if(isWall) solid(...v,true); };
    const ops=OPENINGS.filter(o=>(o.a===r.id||o.b===r.id)&&o.wall===w&&Math.abs(o.at-at)<.01).sort((a,b)=>a.from-b.from); let u=from;
    for(const o of ops){ slab(wk,wc,u,o.from,r.y0,r.y1,T,true); slab(wk,wc,o.from,o.to,o.y+o.h,r.y1,T,true); if(o.y>r.y0) slab(wk,wc,o.from,o.to,r.y0,o.y-.02,T,true); u=o.to; } slab(wk,wc,u,to,r.y0,r.y1,T,true);
    flatTrim=true; trimWall(r,slab,ops,from,to,trim,T,low); flatTrim=false;
  }
  if(r.beams){ const alongX=(r.x1-r.x0)<(r.z1-r.z0)||r.id==='hall'; const a=r.id==='hall'?[r.x0,r.x1]:alongX?[r.z0,r.z1]:[r.x0,r.x1], n=Math.round((a[1]-a[0])/1.55); for(let i=1;i<n;i++){ const u=a[0]+(a[1]-a[0])*i/n; const v=(r.id==='hall'||!alongX)?[u-.07,r.z0+WALL,u+.07,r.z1-WALL]:[r.x0+WALL,u-.07,r.x1-WALL,u+.07]; box(r,'grain',0x3d2a1b,v[0],r.y1-.17,v[1],v[2],r.y1,v[3]); } }
  const lamps=r.lamps||[[r.cx,r.cz]];
  if(r.id==='dining') lamps[0]=[8.5,4.6]; if(r.id==='stairs') lamps[0]=[11.8,4.6];
  r.lampObjs=lamps.map(([x,z])=>{ const y=r.y1, bare=low, g=new THREE.Group(), sh=[[.03,0],[.05,-.03],[.075,-.05],[.25,-.17],[.255,-.18]], base=partsMesh('metal',bare?[[0x222222,G.cyl(.008,.008,.35,0,-.17)],[0x333333,G.cyl(.03,.03,.08,0,-.37)]]:[[0x1c1814,G.cyl(.05,.06,.03,0,-.015)],[0x1c1814,G.cyl(.007,.007,.34,0,-.17,0,6)],[0x2f5a4a,G.lathe([...sh].reverse(),0,-.32)],[0xe9e2cc,G.lathe(sh.map(([a,b])=>[a-.004,b-.004]),0,-.32)]]); base.castShadow=false;
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(.05,14,10).scale(1,1.2,1),new THREE.MeshBasicMaterial({color:0x222222})); bulb.position.y=bare?-.44:-.46; inRoom(base,r); g.add(base,bulb); g.position.set(x,y,z); houseGroup.add(g);
    const L={room:r,bulb,group:g,broken:false,pos:new THREE.Vector3(x,y-.46,z)}; LAMPS.push(L);
    L.use=usable({room:r,pos:L.pos.clone(),face:new THREE.Vector3(x,r.y0,z+.4),name:'light',verb:'Shatter',kind:'shatter',scare:12,size:[.5,.42,.5],cost:14,noise:12,lamp:L}); return L; });
  r.on=true; r.level=1; r.extra=null; r.seen=-99; r.flick=0;
}
function buildDoors(){
  for(const o of OPENINGS){ if(!o.door) continue; const w=o.to-o.from-.03,h=o.h-.03,c=o.front?0x6a2018:0x7a5232, piv=new THREE.Group();
    const parts=doorParts(w,h,c);
    const me=partsMesh('grain',parts); me.onBeforeShadow=()=>me.geometry.setDrawRange(0,36); me.onAfterShadow=()=>me.geometry.setDrawRange(0,Infinity); piv.add(me); piv.position.set(o.wall==='z'?o.from+.015:o.at,o.y,o.wall==='z'?o.at:o.from+.015); houseGroup.add(piv);
    const d={o,piv,me,open:0,target:0,held:0,base:o.wall==='z'?0:-Math.PI/2,dir:1,pos:o.pos.clone().setY(o.y+1.05)};
    // swing into the smaller room (b)
    const b=ROOM[o.b]; const into=o.wall==='z'?Math.sign(b.cz-o.at):Math.sign(b.cx-o.at); d.dir=o.wall==='z'?-into:into; if(o.b==='stairs') d.dir*=-1;
    d.target=d.open=o.front||o.b==='boiler'?0:(rnd()<.6?1:0);
    d.solid=o.wall==='z'?{x0:o.from,x1:o.to,z0:o.at-.04,z1:o.at+.04,y0:o.y,y1:o.y+h}:{x0:o.at-.04,x1:o.at+.04,z0:o.from,z1:o.to,y0:o.y,y1:o.y+h}; d.solid.door=d; o.doorObj=d; DOORS.push(d);
    d.use=usable({room:ROOM[o.a==='yard'?o.b:o.a],room2:ROOM[o.b],pos:d.pos,face:d.pos.clone(),name:'door',verb:'Slam',kind:'door',scare:9,size:o.wall==='z'?[w,h,.15]:[.15,h,w],cost:7,noise:14,door:d}); }
}
function switches(){ for(const r of ROOMS){ const o=OPENINGS.find(q=>(q.a===r.id||q.b===r.id)&&q.y>=(r.id==='stairs'?0:r.y0)); const lo=o.wall==='z'?r.x0:r.z0, hi=o.wall==='z'?r.x1:r.z1; let u=o.to+.28; if(u>hi-.15) u=o.from-.28; if(u<lo+.12) continue;
    const inn=o.wall==='z'?Math.sign(r.cz-o.at):Math.sign(r.cx-o.at), n=o.at+inn*(WALL+.035), y=(r.id==='stairs'?0:r.y0)+1.25, p=o.wall==='z'?new THREE.Vector3(u,y,n):new THREE.Vector3(n,y,u), s=o.wall==='z'?[.09,.14,.02]:[.02,.14,.09];
    box(r,'gloss',0xded6c0,p.x-s[0]/2,y-.07,p.z-s[2]/2,p.x+s[0]/2,y+.07,p.z+s[2]/2); { const k=[s[0]>.05?.014:.034,.034,s[2]>.05?.014:.034]; box(r,'gloss',0xc9bfa4,p.x-k[0]/2,y-.017,p.z-k[2]/2,p.x+k[0]/2,y+.017,p.z+k[2]/2); } r.switchPos=p; r.sw=usable({room:r,pos:p.clone(),face:p.clone(),name:'light switch',verb:'Flip',kind:'switch',scare:6,size:[.16,.2,.16],cost:5,noise:6,sw:1,sound:'click'}); } }
function windowsAndShell(){
  const Y=ROOM.yard, sid=0xb4b3a6;
  const ext=[['z',0,0,23,-1],['x',0,-.14,3,-1],['z',3,-5.14,0,-1],['x',-5,2.86,8,-1],['z',8,-7.14,-5,-1],['x',-7,7.86,14.14,-1],['z',14,-7.14,9,1],['z',14,10,23.14,1],['x',23,-.14,14.14,1]];
  for(const [w,at,a,b,s] of ext){ const p=s>0?at:at-.14,q=s>0?at+.14:at; w==='z'?box(Y,'siding',sid,a,-.3,p,b,3.05,q):box(Y,'siding',sid,p,-.3,a,q,3.05,b); }
  box(Y,'siding',sid,9,2.08,14,10,3.05,14.14);
  const roof=(x0,x1,z0,z1,y,h,ov)=>{ const g=new THREE.BufferGeometry(), zc=(z0+z1)/2; x0-=ov;x1+=ov;z0-=ov;z1+=ov; const A=[x0,y,z0],B=[x1,y,z0],C=[x1,y+h,zc],D=[x0,y+h,zc],E=[x0,y,z1],K=[x1,y,z1]; const t=(...q)=>q.flat(); g.setAttribute('position',new THREE.Float32BufferAttribute(t(A,D,C,A,C,B, E,K,C,E,C,D, A,E,D, B,C,K, A,B,K,A,K,E),3)); g.computeVertexNormals(); put(Y,'shingle',0x4a4340,g); };
  roof(0,23,0,14,3,3.6,.5); roof(-7,0,8,14,3,1.9,.45); roof(-5,0,3,8,3,.8,.3);
  // dormer, chimney, porch
  box(Y,'siding',sid,8.6,3.2,10.6,10.4,5.2,12.4); { const g=new THREE.ConeGeometry(1.5,.9,4).rotateY(Math.PI/4).translate(9.5,5.6,11.4); put(Y,'shingle',0x332e2b,g); }
  box(Y,'brick',0x6b4a3e,.4,3,10.3,1.3,7.6,11.6);
  box(Y,'grain',0x4c4338,7.6,-.25,14.1,11.4,-.02,16.2); box(Y,'grain',0x4c4338,8.4,-.45,16.2,10.6,-.25,16.6); for(const x of[7.75,11.15]) box(Y,'grain',0xd0ccbd,x,-.02,15.95,x+.13,2.7,16.08); box(Y,'shingle',0x4a4340,7.4,2.7,14.1,11.6,2.85,16.35);
  for(let x=7.9;x<11.2;x+=.18) if(x<8.7||x>10.2) box(Y,'grain',0xd0ccbd,x,-.02,16,x+.04,.8,16.04);
  const paneTex=canvasTex(64,96,g=>{ g.fillStyle='#fff'; g.fillRect(0,0,64,96); g.fillStyle='rgba(60,40,25,.75)'; g.beginPath(); g.moveTo(0,0); g.quadraticCurveTo(26,50,4,96); g.lineTo(0,96); g.moveTo(64,0); g.quadraticCurveTo(38,50,60,96); g.lineTo(64,96); g.fill(); g.fillStyle='#241c15'; g.fillRect(30,0,4,96); g.fillRect(0,46,64,4); });
  for(const w of [...WINDOWS,{room:'attic',wall:'z',at:12.26,c:9.5,w:.8,out:1,y:3.7,h:1}]){ const r=ROOM[w.room], y=w.y||1, h=w.h||1.25, inn=-w.out;
    const plane=(off,mat)=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(w.w,h),mat), side=Math.sign(off); m.userData.room=side===w.out||!r?ROOM.yard:r; w.wall==='z'?(m.position.set(w.c,y+h/2,w.at+off),m.rotation.y=side>0?0:Math.PI):(m.position.set(w.at+off,y+h/2,w.c),m.rotation.y=side*Math.PI/2); houseGroup.add(m); return m; };
    const out=plane(w.out*.155,new THREE.MeshBasicMaterial({map:paneTex,color:0x0a0c12})); PANES.push({room:r,mesh:out});
    const frame=(room,off,c)=>{ const d=.05,f=.07; for(const [a,b,p,q] of [[-w.w/2-f,w.w/2+f,y-f,y],[-w.w/2-f,w.w/2+f,y+h,y+h+f],[-w.w/2-f,-w.w/2,y,y+h],[w.w/2,w.w/2+f,y,y+h]]) w.wall==='z'?box(room,'grain',c,w.c+a,p,w.at+off-d/2,w.c+b,q,w.at+off+d/2):box(room,'grain',c,w.at+off-d/2,p,w.c+a,w.at+off+d/2,q,w.c+b); };
    frame(ROOM.yard,w.out*.16,0xe0dccd);
    if(r){ sash(w,r); r.win=w; } }
  // ground, path, van, trees, fence
  box(Y,'carpet',0x2f3a1e,-50,-.62,-40,70,-.5,70); box(Y,'concrete',0x4c4a47,-6.6,-.52,14,-.6,-.47,45); box(Y,'concrete',0x55514b,9,-.52,16.6,10,-.47,40); box(Y,'concrete',0x2c2c2e,-50,-.52,34,70,-.46,42);
  { const v=new THREE.Matrix4().setPosition(-3.6,-.47,21); const b=(k,c,x,y,z,w,h,d)=>put(Y,k,c,G.box(w,h,d,x,y+h/2,z),v); b('gloss',0x4a4d50,0,.35,.5,2,1.75,3.8); b('gloss',0x4a4d50,0,.35,-1.95,1.95,.85,1.2); b('gloss',0x0c0f12,0,1.2,-1.42,1.8,.75,.12); b('gloss',0x0c0f12,0,1.25,-.9,2.03,.55,.8); for(const x of[-.9,.9])for(const z of[-1.5,1.6]) put(Y,'plain',0x0d0d0d,G.cyl(.38,.38,.24,0,0,0,16).rotateZ(Math.PI/2).translate(x,.38,z),v); }
  const tree=(x,z,s)=>{ const br=(m,l,r,n)=>{ const g=new THREE.CylinderGeometry(r*.6,r,l,6).translate(0,l/2,0); put(Y,'grain',0x1d1916,g,m); if(n<=0) return; for(let i=0;i<3;i++){ const q=m.clone().multiply(new THREE.Matrix4().makeTranslation(0,l*(.6+rnd()*.38),0)).multiply(new THREE.Matrix4().makeRotationY(i*2.1+rnd())).multiply(new THREE.Matrix4().makeRotationZ(.45+rnd()*.5)); br(q,l*.66,r*.55,n-1); } }; br(new THREE.Matrix4().makeTranslation(x,-.6,z),2.6*s,.2*s,4); };
  tree(15.5,20,1.25); tree(-11,17,1.5); tree(26.5,13,1.4); tree(3,-6,1.5);
  for(let x=-16;x<32;x+=.42) if(!(x>-7&&x<-.4)&&!(x>8.9&&x<10.1)) box(Y,'grain',0xb9b5a6,x,-.5,31,x+.09,.55+Math.sin(x*3)*.05,31.04);
  box(Y,'grain',0xb9b5a6,-16,.1,31.04,-7,.18,31.08); box(Y,'grain',0xb9b5a6,10,.1,31.04,32,.18,31.08);
}
function buildHouse(scene){
  houseGroup=new THREE.Group(); scene.add(houseGroup);
  for(const r of ROOMS) buildRoom(r); buildDoors(); switches(); furnish(); windowsAndShell(); clutter(); moreStuff(); fineDetail(); outdoors();
  for(const k in buckets){ const L=buckets[k], solid=L.filter(g=>!g.userData.flat), cast=solid.reduce((n,g)=>n+g.attributes.position.count,0); buckets[k]=solid.concat(L.filter(g=>g.userData.flat).sort((a,b)=>b.userData.flat-a.userData.flat)); /* outermost first, so hidden layers are never lit */ const [id,kind]=k.split('|'), me=new THREE.Mesh(mergeGeos(buckets[k]),roomMat(ROOM[id],kind)); me.receiveShadow=true; me.castShadow=KINDS[kind].m!==0&&cast>0; if(solid.length<L.length&&cast){ me.onBeforeShadow=()=>me.geometry.setDrawRange(0,cast); me.onAfterShadow=()=>me.geometry.setDrawRange(0,Infinity); } me.userData.room=ROOM[id]; me.userData.shell=['paper','plaster','tile','stone','brick','siding','board','carpet','concrete','wood'].includes(kind)?(['paper','plaster','tile'].includes(kind)?.6:.3):0; houseGroup.add(me); delete buckets[k]; }
  // doorway spill slots
  for(const r of ROOMS){ r.spill=OPENINGS.filter(o=>o.a===r.id||o.b===r.id).sort((a,b)=>(a.door?1:0)-(b.door?1:0)).slice(0,4).map(o=>{ const other=ROOM[o.a===r.id?o.b:o.a], p=o.pos.clone(); p.y+=1.5; const inn=o.wall==='z'?Math.sign(r.cz-o.at):Math.sign(r.cx-o.at); p[o.wall==='z'?'z':'x']+=inn*.12; return {o,other,p}; }); }
}

/* ---------- queries ---------- */
const inStair=(x,z)=>x>STAIR.x0&&x<STAIR.x1&&z>0&&z<STAIR.zTop;
const groundY=(x,z,layer)=>inStair(x,z)?(z>STAIR.zBot?-STAIR.drop*(STAIR.zTop-z)/(STAIR.zTop-STAIR.zBot):-3):(layer?-3:0);
function roomAt(x,z,layer){ if(inStair(x,z)) return ROOM.stairs; for(const r of ROOMS) if((r.y0<0?1:0)===layer&&r.id!=='stairs'&&x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1) return r; return null; }
function nextLayer(x,z,y,layer){ return inStair(x,z)?(z>STAIR.zBot?0:1):y<-1.5?1:0; }
function rayBox(a,b,s){ let t0=0,t1=1,d=b.x-a.x,p,q; if(d>-1e-9&&d<1e-9){ if(a.x<s.x0||a.x>s.x1) return false; } else { p=(s.x0-a.x)/d; q=(s.x1-a.x)/d; if(p>q){ const t=p;p=q;q=t; } if(p>t0)t0=p; if(q<t1)t1=q; if(t0>t1) return false; }
  d=b.z-a.z; if(d>-1e-9&&d<1e-9){ if(a.z<s.z0||a.z>s.z1) return false; } else { p=(s.z0-a.z)/d; q=(s.z1-a.z)/d; if(p>q){ const t=p;p=q;q=t; } if(p>t0)t0=p; if(q<t1)t1=q; if(t0>t1) return false; }
  d=b.y-a.y; if(d>-1e-9&&d<1e-9){ if(a.y<s.y0||a.y>s.y1) return false; } else { p=(s.y0-a.y)/d; q=(s.y1-a.y)/d; if(p>q){ const t=p;p=q;q=t; } if(p>t0)t0=p; if(q<t1)t1=q; if(t0>t1) return false; } return true; }
let WALLS=null;
function los(a,b){ if(!WALLS) WALLS=SOLIDS.filter(s=>s.wall); const x0=Math.min(a.x,b.x),x1=Math.max(a.x,b.x),z0=Math.min(a.z,b.z),z1=Math.max(a.z,b.z); for(let i=0;i<WALLS.length;i++){ const s=WALLS[i]; if(s.x1<x0||s.x0>x1||s.z1<z0||s.z0>z1) continue; if(rayBox(a,b,s)) return false; } for(const d of DOORS) if(d.open<.35&&rayBox(a,b,d.solid)) return false;
  if((a.y>-.05)!==(b.y>-.05)&&!(inStair(a.x,a.z)||inStair(b.x,b.z))) return false; return true; }
function pushOut(p,r,y,list){ for(const s of list){ if(s.y1<y+.3||s.y0>y+1.5) continue; const cx=Math.max(s.x0,Math.min(p.x,s.x1)),cz=Math.max(s.z0,Math.min(p.z,s.z1)); let dx=p.x-cx,dz=p.z-cz,d=Math.hypot(dx,dz); if(d>=r) continue; if(d>1e-5){ p.x=cx+dx/d*r; p.z=cz+dz/d*r; } else { const o=[[s.x0-r-p.x,0],[s.x1+r-p.x,0],[0,s.z0-r-p.z],[0,s.z1+r-p.z]].sort((a,b)=>Math.abs(a[0]+a[1])-Math.abs(b[0]+b[1]))[0]; p.x+=o[0]; p.z+=o[1]; } } }

/* ---------- the grid the hunter walks on ---------- */
const NAV={x0:-7,z0:0,s:.25,w:120,d:88,cells:null};   // z runs past the front door to the porch
function buildNav(){ const {w,d,s}=NAV, c=NAV.cells=new Uint8Array(w*d*2); const R=.2;
  for(let l=0;l<2;l++)for(let j=0;j<d;j++)for(let i=0;i<w;i++){ const x=NAV.x0+(i+.5)*s,z=NAV.z0+(j+.5)*s; const porch=l===0&&z>=14&&x>8.6&&x<10.4; const r=roomAt(x,z,l); let ok=porch||!!r;
      if(r&&r.id==='stairs') ok=(z>STAIR.zBot?0:1)===l;
      if(ok){ const y=porch?0:groundY(x,z,l); for(const q of SOLIDS){ if(q.y1<y+.2||q.y0>y+1.6) continue; if(x>q.x0-R&&x<q.x1+R&&z>q.z0-R&&z<q.z1+R){ ok=false; break; } } }
      c[l*w*d+j*w+i]=ok?1:0; } }
const navIdx=(x,z,l)=>{ const i=Math.floor((x-NAV.x0)/NAV.s),j=Math.floor((z-NAV.z0)/NAV.s); return i<0||j<0||i>=NAV.w||j>=NAV.d?-1:l*NAV.w*NAV.d+j*NAV.w+i; };
function navPos(k){ const n=NAV.w*NAV.d,l=k>=n?1:0,m=k-l*n,x=NAV.x0+(m%NAV.w+.5)*NAV.s,z=NAV.z0+(Math.floor(m/NAV.w)+.5)*NAV.s; return {x,z,layer:l,y:z>14?0:groundY(x,z,l)}; }
function navNear(x,z,l,room){ let best=-1,bd=1e9; const k0=navIdx(x,z,l); if(k0>=0&&NAV.cells[k0]&&(!room||roomAt(x,z,l)===room)) return k0; for(let j=-10;j<=10;j++)for(let i=-10;i<=10;i++){ const px=x+i*NAV.s,pz=z+j*NAV.s,k=navIdx(px,pz,l); if(k<0||!NAV.cells[k]) continue; if(room&&roomAt(px,pz,l)!==room) continue; const d=i*i+j*j; if(d<bd){bd=d;best=k;} } return best<0&&room?navNear(x,z,l,null):best; }
const _g=new Float32Array(120*88*2),_from=new Int32Array(120*88*2),_done=new Uint8Array(120*88*2);
function navPath(a,b,avoid){ // A*; avoid = {x,z,layer} adds cost near a hunting ghost
  if(a<0||b<0) return null; const {w,d,cells}=NAV,n=w*d; _g.fill(1e9); _from.fill(-1); const heap=[]; const tp=navPos(b);
  const hf=k=>{ const p=navPos(k); return p.layer===tp.layer?Math.hypot(p.x-tp.x,p.z-tp.z)/NAV.s:(Math.hypot(p.x-11.8,p.z-1.2)+Math.hypot(tp.x-11.8,tp.z-1.2))/NAV.s; };
  const push=(k,f)=>{ heap.push([f,k]); let i=heap.length-1; while(i){ const q=(i-1)>>1; if(heap[q][0]<=heap[i][0]) break; [heap[q],heap[i]]=[heap[i],heap[q]]; i=q; } };
  const pop=()=>{ const t=heap[0],e=heap.pop(); if(heap.length){ heap[0]=e; let i=0; for(;;){ let c=2*i+1; if(c>=heap.length) break; if(c+1<heap.length&&heap[c+1][0]<heap[c][0]) c++; if(heap[i][0]<=heap[c][0]) break; [heap[c],heap[i]]=[heap[i],heap[c]]; i=c; } } return t[1]; };
  _g[a]=0; push(a,hf(a)); const done=_done; done.fill(0);
  while(heap.length){ const k=pop(); if(k===b) break; if(done[k]) continue; done[k]=1; const l=k>=n?1:0,m=k-l*n,i=m%w,j=(m/w)|0;
    for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){ if(!di&&!dj) continue; const ni=i+di,nj=j+dj; if(ni<0||nj<0||ni>=w||nj>=d) continue; let q=l*n+nj*w+ni;
      if(!cells[q]){ const x=NAV.x0+(ni+.5)*NAV.s,z=NAV.z0+(nj+.5)*NAV.s; q=(1-l)*n+nj*w+ni; if(!inStair(x,z)||Math.abs(z-STAIR.zBot)>.4||!cells[q]||di) continue; }
      else if(di&&dj&&(!cells[l*n+j*w+ni]||!cells[l*n+nj*w+i])) continue;
      let c=di&&dj?1.414:1; if(avoid&&avoid.layer===l){ const x=NAV.x0+(ni+.5)*NAV.s-avoid.x,z=NAV.z0+(nj+.5)*NAV.s-avoid.z,dd=x*x+z*z; if(dd<16) c+=12*(1-dd/16); }
      const g=_g[k]+c; if(g<_g[q]){ _g[q]=g; _from[q]=k; push(q,g+hf(q)); } } }
  if(_from[b]<0&&a!==b) return null; const out=[]; for(let k=b;k!==a&&k>=0;k=_from[k]) out.push(navPos(k)); out.reverse(); return out; }
function navClear(a,b){ if(a.layer!==b.layer) return false; const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.12); for(let i=1;i<n;i++){ const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n; if(inStair(x,z)) return false; const k=navIdx(x,z,a.layer); if(k<0||!NAV.cells[k]) return false; } return true; }
