/* Every model, built from simple shapes. */
/* Builder: glue primitive shapes into one coloured mesh, so each kind of thing costs one draw call. */
/* A box with soft edges: three slices a side, with the outer ones pulled onto a curve. */
function rbox(w,h,d){const g=new THREE.BoxGeometry(w,h,d,3,3,3),p=g.attributes.position,n=g.attributes.normal,H=[w/2,h/2,d/2],r=Math.min(4.500,Math.min(w,h,d)*.26);
  for(let i=0;i<p.count;i++){const v=[p.getX(i),p.getY(i),p.getZ(i)],q=v.map((c,k)=>Math.abs(c)<H[k]*.7?Math.sign(c)*(H[k]-r):c),n0=q.map((c,k)=>clamp(c,r-H[k],H[k]-r)),e=q.map((c,k)=>c-n0[k]),l=Math.hypot(...e)||1;p.setXYZ(i,n0[0]+e[0]/l*r,n0[1]+e[1]/l*r,n0[2]+e[2]/l*r);n.setXYZ(i,e[0]/l,e[1]/l,e[2]/l)}return g}
class B{constructor(){this.p=[]}
  add(g,c,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){const m=tmpM().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(sx,sy,sz));g=g.index?g.toNonIndexed():g;g.applyMatrix4(m);this.p.push([g,new THREE.Color(c)]);return this}
  box(c,w,h,d,x,y,z,rx,ry,rz){return this.add(Math.min(w,h,d)>=4?rbox(w,h,d):new THREE.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz)}
  cyl(c,a,b,h,x,y,z,rx,ry,rz,n=18){return this.add(new THREE.CylinderGeometry(a,b,h,n),c,x,y,z,rx,ry,rz)}
  sph(c,r,x,y,z,sx=1,sy=1,sz=1,n=14){return this.add(new THREE.SphereGeometry(r,n,n*.7|0),c,x,y,z,0,0,0,sx,sy,sz)}
  cone(c,r,h,x,y,z,rx,ry,rz,n=14){return this.add(new THREE.ConeGeometry(r,h,n),c,x,y,z,rx,ry,rz)}
  tor(c,r,t,x,y,z,rx,ry,rz){return this.add(new THREE.TorusGeometry(r,t,8,24),c,x,y,z,rx,ry,rz)}
  geo(ol){const n=this.p.reduce((a,[g])=>a+g.attributes.position.count,0),pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Float32Array(n*3),sn=ol&&new Float32Array(n*3);let o=0;
    for(const[g,c]of this.p){const gp=g.attributes.position,gn=g.attributes.normal,l=c.clone().convertSRGBToLinear();pos.set(gp.array,o*3);nor.set(gn.array,o*3);
      for(let i=0;i<gp.count;i++){const y=gp.getY(i),ny=gn.getY(i),side=1-Math.abs(ny),k=(ny<-.4?.55:1-side*.34*clamp(1-y/17,0,1))*(.97+ny*.05);col.set([l.r*k,l.g*k,l.b*k],(o+i)*3)}
      if(ol){const m=new Map,key=i=>Math.round(gp.getX(i)*8)+','+Math.round(gp.getY(i)*8)+','+Math.round(gp.getZ(i)*8);for(let i=0;i<gp.count;i++){const k=key(i),a=m.get(k)||[0,0,0];a[0]+=gn.getX(i);a[1]+=gn.getY(i);a[2]+=gn.getZ(i);m.set(k,a)}for(let i=0;i<gp.count;i++){const a=m.get(key(i)),q=Math.hypot(...a)||1;sn.set([a[0]/q,a[1]/q,a[2]/q],(o+i)*3)}}
      o+=gp.count}
    const r=new THREE.BufferGeometry();for(const[k,a]of[['position',pos],['normal',nor],['color',col],...(ol?[['sn',sn]]:[])])r.setAttribute(k,new THREE.BufferAttribute(a,3));return r}}
let lit,toy,glow,inkM,outlines=[];
const mesh=(b,m=lit,sh=1)=>{const o=new THREE.Mesh(b.geo(),m);o.castShadow=!!sh;o.receiveShadow=!!sh;return o};
/* A mesh with an ink outline, for anything that moves. */
const toyMesh=b=>{const g=b.geo(1),o=new THREE.Mesh(g,toy),l=new THREE.Mesh(g,inkM);o.castShadow=true;o.receiveShadow=true;l.userData.ink=1;o.add(l);l.visible=gfx.ink;outlines.push(l);return o};
class Inst{constructor(b,max,m=toy,sh=1,ol=m===toy){const g=b.geo(ol);this.m=new THREE.InstancedMesh(g,m,max);this.m.castShadow=!!sh;this.m.frustumCulled=false;this.max=max;this.n=0;this.m.setColorAt(0,new THREE.Color(1,1,1));scene.add(this.m);
    if(ol){this.o=new THREE.InstancedMesh(g,inkM,max);this.o.instanceMatrix=this.m.instanceMatrix;this.o.frustumCulled=false;scene.add(this.o)}}
  put(x,y,h,ry=0,s=1,rx=0,rz=0,r=1,g=1,b=1,sy=s){if(this.n>=this.max)return;_e.set(rx,ry,rz,'YXZ');_q.setFromEuler(_e);_p.set(x-195,h,y-HY);_s.set(s,sy,s);_m.compose(_p,_q,_s);this.m.setMatrixAt(this.n,_m);_c.setRGB(r,g,b);this.m.setColorAt(this.n++,_c)}
  face(x,y,h,s,r,g,b){if(this.n>=this.max)return;_p.set(x-195,h,y-HY);_s.set(s,s,s);_m.compose(_p,cam.quaternion,_s);this.m.setMatrixAt(this.n,_m);_c.setRGB(r,g,b);this.m.setColorAt(this.n++,_c)}
  end(){this.m.count=this.n;this.m.visible=this.n>0;if(this.o){this.o.count=this.n;this.o.visible=this.n>0&&gfx.ink}if(this.n){this.m.instanceMatrix.needsUpdate=true;this.m.instanceColor.needsUpdate=true}this.n=0}}
let _e,_q,_p,_s,_m,_c;

const RED='#ff2f22';
function eyes(b,x,y,z,s,rx=-.5){for(const m of[-1,1])b.box(RED,s*2,s*.8,s*.6,m*x,y,z,rx,0,m*.45);return b}
function teeth(b,n,w,y,z,h,rx=0){for(let i=0;i<n;i++)b.cone('#ffffff',w/n*.55,h,(i-(n-1)/2)*w/n,y,z,Math.PI+rx,0,0,5);return b}
function discBody(r){const k=r/13,b=new B;b.cyl('#23262f',r,r,4*k,0,3*k,0).cyl('#eef0f4',r*.97,r,4*k,0,7*k,0).cyl('#c3c9d4',r*.72,r*.72,1.2*k,0,9.4*k,0).cyl('#4d5566',r*.26,r*.3,3*k,0,11*k,-r*.3).box('#23262f',r*1.5,3*k,r*.3,0,6*k,r*.82);for(const m of[-1,1])b.cyl('#14161c',2.4*k,2.4*k,2*k,m*r*.75,2.4*k,0,0,0,Math.PI/2,10);return teeth(b,7,r*1.45,5*k,r*1.02,5*k)}
const MODEL={
  dust:()=>[discBody(13),eyes(new B,5,11,5.5,2.6)],
  mega:()=>{const b=discBody(44);b.cyl('#8d2a1f',10,12,8,0,40,-13);for(const m of[-1,1])b.cyl('#ffb81f',3,3,20,m*30,38,-14,.3,0,m*-.4);return[b,eyes(new B,17,37,19,9)]},
  toast:()=>{const b=new B;b.box('#d13f2b',30,18,19,0,12,0).box('#a92c1a',32,5,21,0,4.5,0).box('#dfe3ea',26,2,14,0,21.5,0).box('#23262f',22,1,3,0,22.4,-3).box('#23262f',22,1,3,0,22.4,3).box('#e0a35a',17,9,2.5,0,26,3).box('#c9853c',17,7,2.5,0,25,-3).box('#23262f',4,5,7,17,14,0).box('#23262f',14,2,1,0,8,10);return[b,eyes(new B,6.5,15,10.3,3,0)]},
  mower:()=>{const b=new B;b.box('#ffb81f',30,13,34,0,13,-2).box('#e59a0a',34,5,38,0,7,-2).box('#3a4050',20,5,14,0,21,-8).cyl('#23262f',3,3,8,8,25,-10);for(const x of[-1,1])for(const[z,r]of[[-15,8],[11,6]])b.cyl('#1b1e26',r,r,6,x*18,r,z,0,0,Math.PI/2);for(let i=0;i<7;i++)b.cone('#e8ecf2',3.4,12,(i-3)*5.6,6,20,Math.PI/2,0,0,4);return[b,eyes(new B,7,16.5,15.5,4,-.2)]},
  fryer:()=>{const b=new B;b.cyl('#2b2f3a',13,15,24,0,14,0).sph('#444b5c',13,0,26,0,1,.45,1).cyl('#171a21',9,9,2,0,2,0).box('#14161c',18,11,4,0,10,13).box('#99a1b0',6,4,8,0,10,18);return[b,eyes(new B,5.5,21,12.5,2.8,-.1).cyl('#ff7a2f',5,5,1,0,32,0)]},
  drone:()=>{const b=new B;b.sph('#a357c9',10,0,0,0,1,.65,1).cyl('#6e2f8f',7,4,5,0,-6,0);for(const[x,z]of[[-1,-1],[1,-1],[-1,1],[1,1]])b.box('#3a4050',14,2,3,x*9,1,z*9,0,x*z*-Math.PI/4,0).cyl('#23262f',2,2,4,x*14,3,z*14).cyl('#a9b9dd',7.500,7.500,.6,x*14,5.5,z*14);return[b,eyes(new B,4,1.5,8.8,2.2,-.2)]},
  speaker:()=>{const b=new B;b.cyl('#5c6b8c',11,12.5,26,0,14,0).cyl('#8fa0c4',11,11,1.5,0,27.5,0);for(let i=0;i<4;i++)b.tor('#46536f',12.2,.7,0,6+i*4,0,Math.PI/2);return[b,eyes(new B,4.8,22,11,2.5,0).tor('#53d8ff',8,1.1,0,28.6,0,Math.PI/2)]},
  bell:()=>{const b=new B;b.box('#1f2530',15,28,9,0,18,0).box('#dfe6ee',12,10,2,0,10,4.5).cyl('#23262f',3,3,3,-4,2,0).cyl('#23262f',3,3,3,4,2,0).cyl('#0b1420',4.6,4.6,2,0,25,4.6,Math.PI/2);return[b,new B().tor('#53d8ff',4.4,1,0,10,5.6).cyl(RED,2.6,2.6,1.4,0,25,5.8,Math.PI/2)]},
  crawler:()=>{const b=new B;b.sph('#1597b8',13,0,9,0,1,.7,1.25).box('#eaf6fa',8,3,26,0,17,-1).cyl('#23262f',6,8,5,0,5,14,Math.PI/2);for(const x of[-1,1])for(const z of[-8,8])b.cyl('#ffc93c',5.5,5.5,4,x*13,5.5,z,0,0,Math.PI/2);for(let i=0;i<4;i++)b.cyl('#9fdcea',2.4,2.4,6,0,12+Math.sin(i)*2,-16-i*5,Math.PI/2);return[b,eyes(new B,5,13.5,12.5,2.8,-.5)]},
  fridge:()=>{const b=new B;for(const x of[-1,1])b.box('#23262f',8,12,14,x*16,6,0).box('#3a4050',12,4,20,x*16,2,4);b.box('#dfe6ee',52,56,36,0,38,0).box('#eef3f8',52,30,36,0,81,0).box('#8593a8',52,2,37,0,66,0).box('#6b7587',4,20,4,21,82,20).box('#6b7587',4,30,4,21,46,20).box('#2b3140',36,9,2,-2,73,18.5).box('#ffe27a',11,13,1,-14,50,18.6,0,0,.1).box('#ff9db1',10,9,1,3,42,18.6,0,0,-.15).box('#7ecbff',9,9,1,-10,30,18.6);teeth(b,6,34,76,20,8);for(const x of[-1,1])b.box('#b7c3d2',9,28,10,x*32,48,8,-.7,0,x*.25);return[b,eyes(new B,12,86,19,6,0)]},
  lawn:()=>{const b=new B;b.box('#2e8b3d',58,24,66,0,28,-4).box('#1f6b2d',66,9,74,0,14,-4).box('#23262f',30,14,24,0,47,-14).box('#14161c',34,4,28,0,56,-14).box('#ffc93c',58,4,5,0,42,28);for(const x of[-1,1]){b.cyl('#1b1e26',17,17,13,x*36,17,-24,0,0,Math.PI/2).cyl('#ffc93c',8,8,14,x*36,17,-24,0,0,Math.PI/2).cyl('#1b1e26',11,11,10,x*34,11,24,0,0,Math.PI/2).cyl('#5b6270',4,4,30,x*22,58,-30)}for(let i=0;i<9;i++)b.cone('#e8ecf2',5.500,24,(i-4)*8.4,10,40,Math.PI/2,0,0,4);return[b,eyes(new B,15,32,30,8,-.1)]},
  home:()=>{const b=new B;b.cyl('#3a4460',34,38,12,0,6,0).cyl('#e9edf4',24,32,74,0,48,0).sph('#e9edf4',24,0,86,0,1,.7,1);for(let i=0;i<6;i++)b.tor('#aeb8cb',30.5-i*1.300,1,0,16+i*8,0,Math.PI/2);for(let i=0;i<5;i++){const a=i*TAU/5+.6;b.cyl('#1b1e26',3,3,44,Math.cos(a)*42,6,Math.sin(a)*42,0,-a,Math.PI/2-.25).box('#ffc93c',9,7,9,Math.cos(a)*64,4,Math.sin(a)*64)}return[b,eyes(new B,10,74,24,6,0).tor(RED,27,2.4,0,62,0,Math.PI/2).cyl(RED,7,7,2,0,102,0)]}
};
const ITEM={
  slice:()=>new B().box('#d9964a',15,3,14).box('#f5c983',11,3.4,10).box('#8a5222',16,2,3,0,0,7.500),
  ice:()=>new B().cone('#bff0ff',4.500,16,0,0,6,Math.PI/2,0,0,5).cone('#8fd8f0',4.500,8,0,0,-6,-Math.PI/2,0,0,5),
  blade:()=>new B().box('#e8ecf2',34,2,6).box('#c9cfd9',6,2.2,34).cyl('#d13f2b',5,5,4),
  tball:()=>new B().sph('#cfe83a',6,0,0,0),
  nut:()=>new B().add(new THREE.CylinderGeometry(6,6,3.500,6),'#ffc93c').add(new THREE.CylinderGeometry(2.6,2.6,3.700,6),'#8a5a00'),
  fence1:()=>fenceB('#fff','#ddd6c6'),fence2:()=>fenceB('#c98d52','#8a5a2b'),fence3:()=>fenceB('#aab4c4','#5d687c'),
  mat:()=>new B().box('#1d2433',76,3,48,0,1.500,0).box('#3567d6',70,2,42,0,3,0),
  matz:()=>new B().box('#ffd23f',7,1,22,4,4.600,-7,0,.5,0).box('#ffd23f',7,1,22,-4,4.600,8,0,.5,0).box('#ffd23f',16,1,6,0,4.600,0,0,.2,0),
  spr:()=>new B().cyl('#1d2433',9,11,3,0,1.500,0).cyl('#d13f2b',3.500,4,16,0,10,0).box('#ffc93c',22,4,5,0,19,0),
  gunb:()=>new B().cyl('#3a4050',5,14,16,0,8,0).cyl('#23262f',10,10,3,0,16,0),
  gunt:()=>new B().box('#5e8f12',16,14,20,0,24,-2).cyl('#23262f',6,6,20,0,25,14,Math.PI/2).cyl('#cfe83a',8,6,10,0,35,-6),
  gnome:()=>new B().cone('#3f74e0',9,18,0,9,0).sph('#f3bd90',6.500,0,19,0).cone('#d13f2b',7,16,0,30,-1).cone('#fff',6,12,0,14,4,Math.PI).sph('#1d2433',1,-2.500,20,6).sph('#1d2433',1,2.500,20,6).sph('#e0906a',1.600,0,18,7),
  mound:()=>new B().sph('#7a5231',13,0,0,0,1,.5,1.200,9).sph('#5e3d22',7,6,1,-9,1,.6,1,7).sph('#8d6440',6,-7,1,8,1,.6,1,7),
  crown:()=>{const b=new B().cyl('#ffd23f',7,6,4,0,0,0);for(let i=0;i<5;i++)b.cone('#ffd23f',2.4,7,Math.cos(i*TAU/5)*5.500,4,Math.sin(i*TAU/5)*5.500,0,0,0,5);return b},
  coffee:()=>new B().cyl('#ffffff',8,6,14,0,8,0).cyl('#6b3a1c',7,7,1,0,15,0).tor('#ffffff',4.500,1.400,10,8,0),
  emp:()=>new B().cyl('#1d2433',6.500,6.500,16,0,9,0).cyl('#ffc93c',6.600,6.600,6,0,14,0).cyl('#c9cfd9',2.500,2.500,3,0,19,0),
  tape:()=>new B().tor('#b7c0cf',7,3.600,0,10,0).tor('#8a93a5',5,1.200,0,10,0),
  magnet:()=>new B().tor('#d8402b',7,2.8,0,13,0).box('#ffffff',5,6,5,-7,5,0).box('#ffffff',5,6,5,7,5,0).box('#d8402b',5,6,5,-7,10,0).box('#d8402b',5,6,5,7,10,0),
  cat:()=>{const b=new B().sph('#e8892f',7,0,8,0,.9,.9,1.500).sph('#f29a44',6,0,14,10).cone('#e8892f',2.6,5,-3.500,20,10,0,0,0,4).cone('#e8892f',2.600,5,3.500,20,10,0,0,0,4).sph('#fff',2.600,0,12.500,15).sph('#1d2433',1,-2.300,15.500,15.200).sph('#1d2433',1,2.300,15.500,15.200).cyl('#c96d1d',1.500,1.500,14,0,14,-12,-.7);for(const x of[-1,1])for(const z of[-6,6])b.cyl('#fff',1.700,1.700,5,x*4,2.500,z);return b},
  cube:()=>new B().box('#ffffff',1,1,1)
};
function fenceB(a,c){const b=new B().box(c,86,3,2.500,0,8,-1.500).box(c,86,3,2.500,0,17,-1.500);for(let i=0;i<8;i++){const x=-38.500+i*11;b.box(a,8,20,2.500,x,11,1).add(new THREE.ConeGeometry(5.700,6,4),a,x,23.500,1,0,Math.PI/4,0,1,1,.32)}return b}

function weaponModel(k,t){const b=new B,h=['#c18a4e','#9aa4b5','#8a5a2b','#4d5566','#ffb81f','#ff5c8a'][t];
  if(k==='broom'){b.cyl('#a9713b',1.600,1.600,40,0,0,20,Math.PI/2).box(h,26,6,5,0,0,42);for(let i=0;i<7;i++)b.box(i%2?'#e8b64c':'#d79f33',4,5,16,(i-3)*3.900,0,51,0,(i-3)*.09,0)}
  if(k==='skillet')b.cyl('#23262f',1.800,1.800,18,0,0,12,Math.PI/2).cyl(t?h:'#2b2f3a',14,12,5,0,0,34).cyl('#14161c',12,12,1,0,2.600,34);
  if(k==='rake'){b.cyl('#a9713b',1.500,1.500,66,0,0,34,Math.PI/2).box(t?h:'#3f8a4a',30,3,3,0,0,68);for(let i=0;i<7;i++)b.box('#c9cfd9',1.600,8,1.600,(i-3)*4.500,-4,69)}
  if(k==='whacker')b.cyl('#d1481f',2,2,34,0,0,18,Math.PI/2).box('#23262f',10,9,13,0,2,0).cyl(t?h:'#ffb81f',7,8,5,0,0,36).box('#dff06a',44,1,1.400,0,-2,37).box('#dff06a',1.400,1,44,0,-2,37);
  b.sph('#f3bd90',3.700,0,0,5).sph('#f3bd90',3.700,0,0,k==='skillet'?12:18);return b}

