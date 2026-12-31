/* Orbital Guardian · world.js
   Load order 2. Builds the three.js renderer, camera, lights and nebula skybox, then the planet: the 6×16×16 gameplay
   cell grid, the finer cube-sphere surface you actually see (biomes, coastlines, glowing craters and magma), city light
   points, clouds and atmosphere. Ends by declaring the central state object S and small shared helpers (log, flash, chron). */
/* ================= three setup ================= */
const view=$('view'),PR=Math.min(innerWidth<760?1.5:2,devicePixelRatio||1);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(PR);renderer.setClearColor(0x02030a);view.prepend(renderer.domElement);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(50,1,.1,1600);
const SUN=V(60,22,40).normalize();
scene.add(new THREE.AmbientLight(0x6f82b8,.36));const sunL=new THREE.DirectionalLight(0xfff1dc,.95);sunL.position.copy(SUN).multiplyScalar(100);scene.add(sunL);
const rimL=new THREE.DirectionalLight(0x3a6cff,.22);rimL.position.copy(SUN).multiplyScalar(-100);scene.add(rimL);
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);return new THREE.CanvasTexture(c)}
const GLOW=canvasTex(64,64,g=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.18,'rgba(255,255,255,.65)');r.addColorStop(.5,'rgba(255,255,255,.15)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)});
const glow=(col,s,op)=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW,color:col,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:op??1}));sp.scale.setScalar(s);return sp};
/* nebula skybox */
{const NEB=canvasTex(2048,1024,(g,w,h)=>{g.fillStyle='#02030a';g.fillRect(0,0,w,h);
 const blob=(x,y,r,c,a)=>{for(const dx of[-w,0,w]){const gr=g.createRadialGradient(x+dx,y,0,x+dx,y,r);gr.addColorStop(0,`rgba(${c},${a})`);gr.addColorStop(1,`rgba(${c},0)`);g.fillStyle=gr;g.fillRect(x+dx-r,y-r,2*r,2*r)}};
 const band=x=>h*.5+Math.sin(x/w*TAU+.6)*h*.16,cols=['46,70,170','110,50,170','30,120,150','170,60,110','60,40,120'];
 for(let i=0;i<130;i++){const x=Math.random()*w;blob(x,band(x)+(Math.random()-.5)*h*.34,rnd(60,260),cols[i%5],rnd(.025,.075))}
 for(let i=0;i<60;i++){const x=Math.random()*w;blob(x,band(x)+(Math.random()-.5)*70,rnd(25,90),'210,215,255',rnd(.03,.07))}
 for(let i=0;i<45;i++){const x=Math.random()*w;blob(x,band(x)+(Math.random()-.5)*50,rnd(30,90),'2,3,10',.4)}
 for(let i=0;i<6000;i++){const x=Math.random()*w,y=Math.random()<.6?band(x)+(Math.random()-.5)*h*.26:Math.random()*h,a=Math.random()*Math.random();g.fillStyle=`rgba(${Math.random()<.2?'255,220,200':'230,240,255'},${a*.95})`;g.fillRect(x,y,Math.random()<.08?2:1,1)}});
 scene.add(new THREE.Mesh(new THREE.SphereGeometry(1000,48,24),new THREE.MeshBasicMaterial({map:NEB,side:THREE.BackSide,depthWrite:false})));
 const g=new THREE.BufferGeometry(),a=[],c=[];for(let i=0;i<1500;i++){const d=rndDir().multiplyScalar(rnd(420,800));a.push(d.x,d.y,d.z);const b=rnd(.4,1),w=Math.random();c.push(b*(.85+w*.15),b*.9,b*(1.1-w*.2))}
 g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));scene.add(new THREE.Points(g,new THREE.PointsMaterial({size:1.5,sizeAttenuation:false,vertexColors:true})));
 const s1=glow(0xffd9a8,190,.75),s2=glow(0xffffff,46,1);s1.position.copy(SUN).multiplyScalar(900);s2.position.copy(SUN).multiplyScalar(900);scene.add(s1,s2)}
/* ================= planet =================
   Gameplay runs on a fixed grid of 6×16×16 "cells" (one cube face per 16×16 block).
   What you see is a finer cube-sphere (SUB vertices per cell edge) coloured from continuous terrain noise,
   so coastlines, mountains and ice caps look natural while damage still snaps to cells. */
const planet=new THREE.Group();scene.add(planet);
const FACES=[[V(1,0,0),V(0,0,-1),V(0,1,0)],[V(-1,0,0),V(0,0,1),V(0,1,0)],[V(0,1,0),V(1,0,0),V(0,0,-1)],[V(0,-1,0),V(1,0,0),V(0,0,1)],[V(0,0,1),V(1,0,0),V(0,1,0)],[V(0,0,-1),V(-1,0,0),V(0,1,0)]];
const NZ=[0,1,2,3,4,5].map(()=>wDir().multiplyScalar(wr(2,4.5))),PH=NZ.map(()=>wr(0,TAU)),noiseF=d=>NZ.reduce((s,k,i)=>s+Math.sin(d.dot(k)+PH[i]),0)/NZ.length;
/* biomes: 0 ocean · 1 plains · 2 forest · 3 desert · 4 highland · 5 mountain · 6 ice */
const BIOME=['Ocean','Grassland','Forest','Desert','Highlands','Mountains','Ice sheet'];
function terrain(d){const e=noiseF(d)+.13*fbm(d,3.2,4),lat=Math.asin(clamp(d.y,-1,1)),m=fbm(d,2.1,3)-.42*Math.exp(-Math.pow((Math.abs(lat)-.42)/.2,2))+.12;
 let b=e<=.04?0:e>.52?5:e>.32?4:m<-.12?3:m>.12?2:1;if(Math.abs(d.y)>.9+.035*fbm(d,6,2))b=6;return{e,m,b}}
const surfR=t=>t.b===0?R*.996:R*(1.003+Math.min(.032,Math.max(0,t.e-.04)*.045));
const cells=[];
for(const[n,u,v]of FACES)for(let i=0;i<N;i++)for(let j=0;j<N;j++){
 const am=-1+2*(i+.5)/N,bm=-1+2*(j+.5)/N,ctr=n.clone().addScaledVector(u,am).addScaledVector(v,bm),cor=[];
 for(const[da,db]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const p=n.clone().addScaledVector(u,am+da/N).addScaledVector(v,bm+db/N);cor.push(ctr.clone().lerp(p,.997).normalize())}
 const dir=ctr.clone().normalize(),t=terrain(dir);
 cells.push({dir,cor,s:0,k:wrng(),h:t.e,bio:t.b,idx:cells.length,land:t.e>.04,ice:t.b===6,lat:Math.asin(dir.y),lon:Math.atan2(dir.z,dir.x),heat:0,pop:0,cap:0,city:null,bld:null})}
const live=c=>c.s===0||c.s===5;
/* find the cell under a planet-local direction (inverse of the grid layout above) */
function cellAt(d){let f=0,bd=-2;for(let k=0;k<6;k++){const x=d.dot(FACES[k][0]);if(x>bd){bd=x;f=k}}const[n,u,v]=FACES[f],p=d.clone().divideScalar(bd);
 const i=clamp(Math.floor((p.dot(u)+1)/2*N),0,N-1),j=clamp(Math.floor((p.dot(v)+1)/2*N),0,N-1);return cells[f*N*N+i*N+j]}
/* palette */
const BCOL=[null,[.34,.5,.2],[.13,.33,.14],[.8,.64,.4],[.46,.38,.28],[.62,.6,.58],[.86,.92,.98]];
function terrCol(t,j){const m=.86+.28*j;if(t.b===0){const s=Math.pow(clamp((t.e+.35)/.39,0,1),2);return[(.025+.03*s)*m,(.09+.21*s)*m,(.26+.22*s)*m]}
 if(t.b===5&&t.e>.62)return[.93,.95,.99];let c=BCOL[t.b];if(t.b<4&&t.e<.075)c=[.74,.68,.5];return[c[0]*m,c[1]*m,c[2]*m]}
/* map + legacy callers: one flat colour per cell */
function cellCol(c){const t={e:c.h,b:c.bio},j=c.k;switch(c.s){case 0:case 5:return terrCol(t,j);case 1:return c.heat>.2?[.75,.33,.12]:[.36,.28,.21];case 2:return[.12,.1,.09];case 3:return[.62,.25,.9];case 4:return[1,.36,.07];default:return terrCol(t,j)}}
/* fine mesh */
const SUB=4,MV=N*SUB,VPF=(MV+1)*(MV+1),NV=6*VPF;
const sPos=new Float32Array(NV*3),sCol=new Float32Array(NV*3),sGlow=new Float32Array(NV*3),sWet=new Float32Array(NV),sNor=new Float32Array(NV*3);
const vDir=[],vTer=[],vJit=new Float32Array(NV),vCells=[],cellVerts=cells.map(()=>[]),seams=new Map();
for(let f=0;f<6;f++){const[n,u,v]=FACES[f];for(let a=0;a<=MV;a++)for(let b=0;b<=MV;b++){
 const k=f*VPF+a*(MV+1)+b,d=n.clone().addScaledVector(u,-1+2*a/MV).addScaledVector(v,-1+2*b/MV).normalize();vDir[k]=d;vTer[k]=terrain(d);vJit[k]=(fbm(d,14,2)+1)/2;
 const is=a%SUB?[Math.floor(a/SUB)]:[a/SUB-1,a/SUB],js=b%SUB?[Math.floor(b/SUB)]:[b/SUB-1,b/SUB],own=[];
 for(const i of is)for(const j of js)if(i>=0&&i<N&&j>=0&&j<N)own.push(f*N*N+i*N+j);
 const key=Math.round(d.x*2e4)+','+Math.round(d.y*2e4)+','+Math.round(d.z*2e4);if(!seams.has(key))seams.set(key,[]);seams.get(key).push(k);vCells[k]=own}}
/* vertices on a cube edge or corner are duplicated per face: give them the union of every face's cells so seams never crack */
const seamGroups=[];for(const g of seams.values())if(g.length>1){const u=[...new Set(g.flatMap(k=>vCells[k]))];for(const k of g)vCells[k]=u;seamGroups.push(g)}
for(let k=0;k<NV;k++)for(const ci of vCells[k])cellVerts[ci].push(k);
const sIdx=[];for(let f=0;f<6;f++)for(let a=0;a<MV;a++)for(let b=0;b<MV;b++){const o=f*VPF,p=o+a*(MV+1)+b,q=p+MV+1;sIdx.push(p,q,p+1,p+1,q,q+1)}
const geo=new THREE.BufferGeometry();geo.setIndex(sIdx);
geo.setAttribute('position',new THREE.BufferAttribute(sPos,3));geo.setAttribute('color',new THREE.BufferAttribute(sCol,3));geo.setAttribute('normal',new THREE.BufferAttribute(sNor,3));
geo.setAttribute('glow',new THREE.BufferAttribute(sGlow,3));geo.setAttribute('wet',new THREE.BufferAttribute(sWet,1));
/* Phong with two extras: oceans/ice are glossy (wet), and craters/magma/spores emit light on the night side (glow) */
const surfMat=new THREE.MeshPhongMaterial({vertexColors:true,shininess:70,specular:0x0a1018});
surfMat.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 glow;attribute float wet;varying vec3 vGlow;varying float vWet;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGlow=glow;vWet=wet;');
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vGlow;varying float vWet;').replace('#include <specularmap_fragment>','float specularStrength=vWet;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vGlow;')};
const mesh=new THREE.Mesh(geo,surfMat);planet.add(mesh);
/* molten core: shows through crust holes */
const core=new THREE.Mesh(new THREE.SphereGeometry(R*.8,40,24),new THREE.MeshBasicMaterial({color:0xd8480e}));planet.add(core);
/* per-vertex look = average of the cells that touch it */
function vertexLook(k){const t=vTer[k],j=vJit[k],own=vCells[k];let r=0,cr=0,cg=0,cb=0,gr=0,gg=0,gb=0,wet=0;
 for(const ci of own){const c=cells[ci],h=c.heat;let col,gl=[0,0,0],rad=surfR(t),w=t.b===0?1:t.b===6?.4:.04;
  switch(c.s){
   case 1:col=[.3*(.8+.4*j),.23*(.8+.4*j),.17*(.8+.4*j)];rad=Math.min(rad,R*(.975+.012*j));w=0;{const q=h*h*(.15+1.1*j*j*j);gl=[1.1*q,.36*q,.07*q]}break;
   case 2:col=[.09+.04*j,.075+.03*j,.065+.02*j];w=0;if(j>.62)gl=[.6*h,.14*h,.02*h];break;
   case 3:{const s=clamp(j*1.6-.3,0,1);col=[.34+.4*s,.1+.2*s,.48+.45*s];rad=Math.max(rad,R*1.004);w=.2;gl=[.1+.12*s,.02,.18+.15*s];break}
   case 4:col=[.25,.09,.04];rad=R*.78;w=0;gl=[.7+.5*j,.2+.15*j,.04];break;
   case 5:{const b=terrCol(t,j);col=[b[0]*.7+.15,b[1]*.7+.24,b[2]*.7+.1];break}
   default:col=terrCol(t,j)}
  r+=rad;cr+=col[0];cg+=col[1];cb+=col[2];gr+=gl[0];gg+=gl[1];gb+=gl[2];wet+=w}
 const n=own.length||1,d=vDir[k],o=k*3;r/=n;sPos[o]=d.x*r;sPos[o+1]=d.y*r;sPos[o+2]=d.z*r;sCol[o]=cr/n;sCol[o+1]=cg/n;sCol[o+2]=cb/n;sGlow[o]=gr/n;sGlow[o+1]=gg/n;sGlow[o+2]=gb/n;sWet[k]=wet/n}
function fixNormals(){geo.computeVertexNormals();for(const g of seamGroups){let x=0,y=0,z=0;for(const k of g){x+=sNor[k*3];y+=sNor[k*3+1];z+=sNor[k*3+2]}const l=Math.hypot(x,y,z)||1;for(const k of g){sNor[k*3]=x/l;sNor[k*3+1]=y/l;sNor[k*3+2]=z/l}}geo.attributes.normal.needsUpdate=true}
let lightsDirty=true;const dirtyCells=new Set();let shapeDirty=false;
/* cheap: just queue the cell; flushSurface() rebuilds the touched vertices once per frame */
function updCell(c,shape){dirtyCells.add(c.idx);if(shape!==false)shapeDirty=true;lightsDirty=true}
function flushSurface(){if(!dirtyCells.size)return;const vs=new Set();for(const ci of dirtyCells)for(const k of cellVerts[ci])vs.add(k);dirtyCells.clear();for(const k of vs)vertexLook(k);
 const A=geo.attributes;A.color.needsUpdate=A.glow.needsUpdate=A.wet.needsUpdate=true;if(shapeDirty){A.position.needsUpdate=true;fixNormals();shapeDirty=false}}
for(let k=0;k<NV;k++)vertexLook(k);fixNormals();geo.computeBoundingSphere();
/* city lights: a fixed pool of points on land; ground.js decides how many glow in each cell from its population */
const LP=[],LC=[],LI=[];const LPC=10;
for(const c of cells)if(c.land&&!c.ice)for(let i=0;i<LPC;i++){const u=wrng(),v=wrng(),p=c.cor[0].clone().lerp(c.cor[1],u).lerp(c.cor[3].clone().lerp(c.cor[2],u),v).normalize();p.multiplyScalar(surfR(terrain(p))+R*.006);LP.push(p.x,p.y,p.z);LC.push(c.idx);LI.push(i)}
const lGeo=new THREE.BufferGeometry();lGeo.setAttribute('position',new THREE.Float32BufferAttribute(LP,3));const lOn=new Float32Array(LC.length);lGeo.setAttribute('on',new THREE.BufferAttribute(lOn,1));
const lMat=new THREE.ShaderMaterial({uniforms:{sun:{value:V(1,0,0)},pr:{value:PR}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
 vertexShader:'attribute float on;uniform vec3 sun;uniform float pr;varying float a;void main(){vec3 n=normalize(position);float night=smoothstep(.1,-.28,dot(n,sun));a=on*night;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=(1.1+on*.8)*pr*clamp(70./-mv.z,.7,2.6);gl_Position=projectionMatrix*mv;}',
 fragmentShader:'varying float a;void main(){float f=smoothstep(.5,.0,length(gl_PointCoord-.5));gl_FragColor=vec4(vec3(1.,.74,.38)*f*a*1.2,1.);}'});
const lPts=new THREE.Points(lGeo,lMat);lPts.frustumCulled=false;planet.add(lPts);
function updLights(){for(let i=0;i<LC.length;i++)lOn[i]=cellLight(cells[LC[i]],LI[i]);lGeo.attributes.on.needsUpdate=true;lightsDirty=false}
/* clouds + atmosphere */
const clouds=new THREE.Mesh(new THREE.SphereGeometry(R*1.03,48,32),new THREE.MeshLambertMaterial({transparent:true,opacity:.36,depthWrite:false,map:canvasTex(1024,512,g=>{for(let i=0;i<420;i++){const x=Math.random()*1024,y=50+Math.random()*412,r=8+Math.random()*30;g.save();g.translate(x,y);g.scale(2.3,.7);g.rotate(rnd(-.2,.2));const gr=g.createRadialGradient(0,0,0,0,0,r);gr.addColorStop(0,'rgba(255,255,255,.5)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(-r,-r,2*r,2*r);g.restore()}})}));planet.add(clouds);
const atmo=new THREE.Mesh(new THREE.SphereGeometry(R*1.17,64,40),new THREE.ShaderMaterial({uniforms:{c:{value:new THREE.Color(0x4ab0ff)},sv:{value:V(0,0,1)}},transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
 vertexShader:'varying vec3 n;varying vec3 v;void main(){n=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);v=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
 fragmentShader:'uniform vec3 c;uniform vec3 sv;varying vec3 n;varying vec3 v;void main(){float f=pow(1.-max(dot(n,v),0.),2.4);float l=.18+.82*clamp(dot(n,sv)*.6+.5,0.,1.);gl_FragColor=vec4(c*f*l*.95,f);}'}));scene.add(atmo);
/* ================= state =================
   Everything a save needs lives in S (see save.js). S.surv is a computed property defined in ground.js:
   (people on Earth + people off-world) as a percentage of the starting population. */
const S={t:0,cr:140,tier:1,extraCap:0,pl:[],ast:[],thr:[],mis:[],beams:[],fx:[],deep:[],pend:[],active:[],chron:[],loss:{},fac:{},sel:null,speed:1,paused:true,started:false,shake:0,over:false,won:false,sp:0,healAcc:0,
 buys:{hab:0,arc:0,col:0},nid:1,tid:1,did:1,ast_t:6,thr_t:22,alien_t:100,deep_t:2.5*YEAR,dir_t:3*YEAR,unl:new Set(['rod','split']),preds:[],linkN:0,linkOn:false,hurtP:0,projMul:1,mod:{...MOD0},ms:{},hand:null,offer:false,autoP:false,
 popT:0,off:0,cities:[],blds:[],cid:1,bid:1,rq:[],popHist:[],yearN:0,yr0:null,deferred:0,place:null,gsel:null,slow:0,power:{make:0,use:0},chart:[],vis:null,endName:'',
 /* v4: training, the second act and what it remembers */
 train:null,act:1,plan:null,wake:null,ask:null,echo:[],floor:10,floorAll:false,hist:{crude:0,lost:0,fail:0,frag:0,card:{}},perm:{}};
const log=m=>{const d=document.createElement('div');d.textContent=(S.train?'Training: ':'Y'+(Math.floor(S.t/YEAR)+1)+': ')+m;const L=$('log');L.prepend(d);while(L.children.length>120)L.lastChild.remove()};
const chron=(t,tone)=>S.train?0:S.chron.push({y:Math.floor(S.t/YEAR)+1,t,tone:tone||''});
let flashT=0;function flash(m,col){const f=$('flash');f.textContent=m;f.style.color=col||'var(--warn)';f.style.opacity=1;clearTimeout(flashT);flashT=setTimeout(()=>f.style.opacity=0,3400)}
let IM=V(0,0,0),IMW=V(0,0,0);
function calcIM(){const s=V(0,0,0);for(const c of cells)if(c.s===4)s.add(c.dir);IM=s.multiplyScalar(-IM_SCALE/cells.length)}
const wdir=c=>c.dir.clone().applyQuaternion(planet.quaternion),ldir=w=>w.clone().applyQuaternion(planet.quaternion.clone().invert());
