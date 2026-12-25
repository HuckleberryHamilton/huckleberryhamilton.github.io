/* Draws the game. three.js for the world, a flat canvas on top for bars, words and lightning. */
let H=720,S=1,scene,sceneG,cam,ren,sun,hemi,porch,lampL,flashL,X,view3=false,inst={},heroM={},plank=[],plotG,winM,skyC,fogC,quality=2.500,lampPts=[];
const gfx={ink:true,grass:true,shadow:true,halo:true},U={uT:{value:0},uH:{value:null},uB:{value:null},uSun:{value:1}};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,V=()=>new THREE.Vector3(),tmpM=()=>new THREE.Matrix4();
const season=()=>{if(SV.season!=='auto')return SV.season;const m=new Date().getMonth();return m===11||m<2?'winter':m>7?'autumn':'summer'};
const LOOK={
  summer:{a:'#69c04a',b:'#5aae3f',l:'#76b558',r:'#7fbb5c',g:['#5fb542','#74c953','#4f9f38'],t:['#3c8f42','#5bb14f'],t2:['#2f8f5c','#4bb079'],f:['#ff8fae','#ffffff','#ffd23f','#ff6a55'],bulb:['#ffe0a0']},
  autumn:{a:'#8db24a',b:'#7ea340',l:'#a3ac52',r:'#aab058',g:['#86a83f','#a5b84e','#c29a3c'],t:['#d9722b','#f09a3e'],t2:['#c4472e','#e36a3c'],f:['#ffb03a','#ff7a3a','#fff0c8','#b34a6a'],bulb:['#ffb052','#ff8a3a']},
  winter:{a:'#7fbf86',b:'#70b17a',l:'#dcebf1',r:'#e4f0f5',g:['#79b981','#9bd0a0','#cfe9e4'],t:['#2f7a55','#3f9469'],t2:['#2a6f5e','#3a8a74'],f:['#ff5a4d','#ffffff','#ffd23f','#bfe3ff'],bulb:['#ff4b3e','#ffd23f','#4fd06a','#4aa8ff','#ff7ad0'],snow:1}
};

/* ---------- Ground ---------- */
function groundTexture(L){const Z=2048,c=document.createElement('canvas');c.width=c.height=Z;const x=c.getContext('2d'),px=v=>(v+400)/800*Z,pz=v=>(v+570)/590*Z,rnd=seeded(7);
  x.fillStyle=L.l;x.fillRect(0,0,Z,Z);x.fillStyle=L.r;x.fillRect(px(203),0,Z,Z);
  for(let i=0;i<9;i++){x.fillStyle=i%2?L.a:L.b;x.fillRect(px(-203+i*45.100),0,px(45.100)-px(0)+1,Z)}
  for(let i=0;i<9000;i++){const a=rnd()*Z,b=rnd()*Z;x.fillStyle=rnd()<.5?'rgba(255,255,220,.07)':'rgba(10,50,20,.07)';x.beginPath();x.ellipse(a,b,2+rnd()*9,1+rnd()*4,rnd()*3,0,TAU);x.fill()}
  // path: soft edge, then flagstones
  const mid=t=>{const q=1-t;return 3*q*q*t*-30+3*q*t*t*77},trace=w=>{x.beginPath();for(let i=0;i<=40;i++){const t=i/40;x[i?'lineTo':'moveTo'](px(mid(t)-w),pz(-560+t*572))}for(let i=40;i>=0;i--){const t=i/40;x.lineTo(px(mid(t)+w),pz(-560+t*572))}x.fill()};
  x.fillStyle='rgba(30,70,25,.25)';trace(29);x.fillStyle='#b9a783';trace(25);
  for(let r=0;r<34;r++){const t=r/34,z=-556+t*566,m=mid(t),o=r%2;for(let k=0;k<(o?2:3);k++){const w=o?23:15,cx=m+(k-(o?.5:1))*(w+1.500);x.fillStyle=['#e9ddc2','#dfd0b0','#f0e6cf','#d8c8a6'][rnd()*4|0];x.beginPath();x.roundRect(px(cx-w/2),pz(z),px(w)-px(0),pz(14.500)-pz(0),10);x.fill();x.fillStyle='rgba(120,95,60,.13)';x.beginPath();x.roundRect(px(cx-w/2),pz(z)+34,px(w)-px(0),14,8);x.fill()}}
  // flower beds along the fences and a worn strip by the house
  x.fillStyle='#7a5736';for(const s of[-1,1])for(let i=0;i<70;i++){const z=-545+i*7.700;x.beginPath();x.ellipse(px(s*(197-rnd()*4)),pz(z),24+rnd()*12,16+rnd()*10,0,0,TAU);x.fill()}
  const g=x.createLinearGradient(0,pz(-46),0,pz(2));g.addColorStop(0,'rgba(40,40,20,0)');g.addColorStop(1,'rgba(40,36,20,.38)');x.fillStyle=g;x.fillRect(0,pz(-46),Z,pz(2)-pz(-46));
  if(L.snow)for(let i=0;i<112;i++){const s=rnd()<.5?-1:1,e=rnd(),a=i<84?s*(205-rnd()*50*e):(rnd()-.5)*390,b=-560+rnd()*560,w=i<84?20+rnd()*46:8+rnd()*24;x.fillStyle=`rgba(255,255,255,${.35+rnd()*.5})`;x.beginPath();x.ellipse(px(a),pz(b),w*1.700,w*.8,rnd(),0,TAU);x.fill()}
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t}

/* ---------- Scenery ---------- */
let L;
function tree(b,x,z,s,c=L.t){b.cyl('#7a5231',4*s,7*s,34*s,x,17*s,z,0,0,0,9);const q=(k,r,dx,y,dz)=>b.sph(k,r*s,x+dx*s,y*s,z+dz*s,1,.92,1,11);q(c[0],23,0,50,0);q(c[0],17,-14,42,8);q(c[0],17,14,44,5);q(c[1],16,-7,62,4);q(c[1],10,9,56,14);if(L.snow){q('#ffffff',13,-3,71,-1);q('#f1f8fc',9,11,62,4);q('#f1f8fc',8,-17,53,7)}}
function house2(b,w,x,z,c,r){b.box(c,130,72,80,x,36,z).box('#ffffff',134,4,84,x,72,z).add(new THREE.CylinderGeometry(1,74,46,4,1),r,x,96,z,0,Math.PI/4,0,1.300,1,.900).box('#a5604a',15,40,15,x+38,104,z-6).box('#7d4433',18,5,18,x+38,125,z-6);if(L.snow)b.add(new THREE.CylinderGeometry(.5,42,28,4,1),'#ffffff',x,107,z,0,Math.PI/4,0,1.300,1,.900);
  b.box('#ffffff',28,46,4,x,23,z+41).box(r,19,39,3,x,20,z+43).box('#d6d8d3',34,5,18,x,2,z+50).sph('#ffc93c',1.500,x+6,20,z+45.500);for(const m of[-1,1]){b.box('#ffffff',32,30,4,x+m*42,40,z+41).box(r,5,28,3,x+m*59,40,z+42).box(r,5,28,3,x+m*25,40,z+42).box('#7a5231',30,6,8,x+m*42,23,z+45);for(let i=0;i<4;i++)b.sph(L.f[i%4],3.200,x+m*42-10+i*6.700,28,z+47,1,1,1,6);w.box('#ffd98a',26,24,2,x+m*42,40,z+43.500);b.box('#ffffff',2,24,2,x+m*42,40,z+45).box('#ffffff',26,2,2,x+m*42,40,z+45);b.sph(L.t[0],11,x+m*62,7,z+48,1,.8,1,9)}}
function bush(b,x,z,r){b.sph(L.t[0],r,x,r*.6,z,1,.85,1,10).sph(L.t[1],r*.72,x-r*.25,r*1.050,z+r*.2,1,.8,1,9).sph(L.t[0],r*.6,x+r*.7,r*.45,z+r*.3,1,.85,1,8);for(let i=0;i<5;i++)b.sph(L.f[i%2],1.700,x+Math.cos(i*2.400)*r*.7,r*(.9+.15*Math.sin(i*5)),z+Math.sin(i*2.400)*r*.6+3,1,1,1,5);if(L.snow)b.sph('#ffffff',r*.55,x-r*.15,r*1.350,z,1,.5,1,8)}
function scenery(){
  if(sceneG){scene.remove(sceneG);sceneG.traverse(o=>{o.geometry&&o.geometry.dispose()})}sceneG=new THREE.Group;scene.add(sceneG);L=LOOK[season()];lampPts=[];
  const gm=new THREE.MeshLambertMaterial({map:groundTexture(L)});gm.onBeforeCompile=s=>{s.uniforms.uT=U.uT;s.uniforms.uSun=U.uSun;s.fragmentShader='uniform float uT,uSun;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec2 q=vUv*vec2(5.,4.);float cl=sin(q.x*1.7+uT*.10+sin(q.y*1.3+uT*.05)*1.4)*sin(q.y*2.1-uT*.07+sin(q.x*1.1)*1.2);diffuseColor.rgb*=1.-.2*uSun*smoothstep(.15,.6,cl);`)};
  const g=new THREE.Mesh(new THREE.PlaneGeometry(800,590),gm);g.rotation.x=-Math.PI/2;g.position.set(0,0,-275);g.receiveShadow=true;sceneG.add(g);
  const b=new B,w=new B,bulbs=new B,rnd=seeded(11);
  b.box(L.snow?'#e6f1f5':'#8cc56a',1400,2,420,0,-1.500,-880).box('#d6d8d3',1200,4,24,0,0,-582).box('#525a69',1400,2,84,0,-.500,-636).box('#d6d8d3',1200,4,18,0,0,-688);for(let i=-9;i<10;i++){b.box('#f3e7b0',34,1,4,i*62,.800,-636);b.box('#aeb2ae',1.500,4.300,24,i*62,0,-582)}
  b.cyl('#3a4150',11,11,1,40,.900,-618).cyl('#6b7384',8,8,1.200,40,1,-618);
  house2(b,w,-190,-792,'#ffd9a0','#5c7fae');house2(b,w,8,-800,'#bfe3e0','#c2563e');house2(b,w,206,-792,'#f7c4c0','#6f5a94');b.box('#c9ccc8',34,1,60,8,0,-728).box('#c9ccc8',34,1,60,-190,0,-722).box('#c9ccc8',34,1,60,206,0,-722);
  tree(b,-90,-746,1);tree(b,108,-748,1.100,L.t2);tree(b,-300,-730,1.200);tree(b,310,-735,1,L.t2);tree(b,-268,-470,1.100,L.t2);tree(b,272,-335,1.200);tree(b,-280,-180,1.200);tree(b,266,-90,.900,L.t2);
  // picket fences
  for(const s of[-1,1]){b.box('#efe6d2',3,3,540,s*206,8,-280).box('#efe6d2',3,3,540,s*206,18,-280);for(let i=0;i<45;i++)b.box('#fffaf0',3,22,8,s*204,11,-548+i*12.200).add(new THREE.ConeGeometry(5.700,6,4),'#fffaf0',s*204,25,-548+i*12.200,0,Math.PI/4,0,.38,1,1);if(L.snow)for(let i=0;i<30;i++)b.sph('#ffffff',9+rnd()*8,s*(212+rnd()*14),0,-545+i*18,1.300,.5,1.300,7)}
  // street furniture
  b.cyl('#7a5231',2.500,2.500,26,120,13,-556).box('#2f62c9',14,12,24,120,31,-556).cyl('#2f62c9',7,7,24,120,36,-556,Math.PI/2).box('#d8402b',2,10,3,128,40,-560);
  for(const x of[-150,176]){const s=x<0?1:-1;b.cyl('#2b3140',2.500,3.500,96,x,48,-566).cyl('#2b3140',6,7,5,x,3,-566).box('#2b3140',28,4,5,x+s*11,96,-566).cone('#2b3140',9,8,x+s*22,93,-566);w.sph('#ffe9a8',5,x+s*22,88,-566);lampPts.push([x+s*22,86,-566,70,1,.8,.45])}
  b.cyl('#d8402b',5,6,18,70,9,-575).sph('#d8402b',5.500,70,19,-575).cyl('#ffc93c',2.500,2.500,14,70,13,-575,0,0,Math.PI/2);
  for(const[x,c]of[[150,'#3f7d5a'],[166,'#3a5fa8']])b.box(c,13,20,13,x,11,-572).box('#23262f',14,4,14,x,22,-572);
  // the delivery van that brought them
  b.box('#f4f6fa',92,46,40,-60,34,-645).box('#d8402b',93,7,41,-60,24,-645).box('#d8402b',93,3,41,-60,15,-645).box('#2653b8',28,32,38,-120,25,-645).box('#bfe0ff',4,15,32,-133,32,-645).box('#bfe0ff',14,12,39,-120,32,-645).box('#23262f',122,6,38,-75,9,-645);for(const x of[-122,-34])for(const z of[-664,-626])b.cyl('#1b1e26',10,10,7,x,9,z,Math.PI/2).cyl('#c9cfd9',4.500,4.500,8,x,9,z,Math.PI/2);w.box('#ffe9a8',3,5,6,-134,17,-658).box('#ffe9a8',3,5,6,-134,17,-632);w.box(RED,15,6,1.500,-76,40,-624.300,0,0,-.4).box(RED,15,6,1.500,-48,40,-624.300,0,0,.4);if(L.snow)b.box('#ffffff',90,6,39,-60,59,-645);
  // beds, bushes, garden things
  for(const s of[-1,1])for(let i=0;i<44;i++){const z=-535+i*12,x=s*(195+Math.sin(i*7)*3);b.cyl('#3f8630',.8,.8,8,x,4,z,0,0,0,4).sph(L.f[(i+(s>0?1:0))%4],3.300,x,8.500,z,1,.75,1,7).sph('#ffd23f',1.300,x,10.500,z+.5,1,1,1,5);if(i%3===0)b.sph('#4b9a35',4,x+s*2,2,z+5,1.200,.7,1,6)}
  for(const[x,z,r]of[[-187,-430,17],[187,-300,19],[-189,-205,16],[187,-478,16],[188,-118,14]])bush(b,x,z,r);
  if(L.snow){b.sph('#ffffff',17,-168,12,-500,1,.9,1).sph('#ffffff',12,-168,33,-500).sph('#ffffff',9,-168,49,-500).cone('#ff8a2f',2,10,-168,49,-489,Math.PI/2).sph('#1d2433',1.500,-171,52,-492).sph('#1d2433',1.500,-165,52,-492).tor('#d8402b',9,2.500,-168,41,-500,Math.PI/2).cyl('#1d2433',8,8,11,-168,61,-500).cyl('#1d2433',12,12,2,-168,56,-500)}
  else b.sph('#ff7fa6',8,-172,24,-500,.8,.8,1.400).cyl('#ff7fa6',1.500,2,18,-172,36,-489,.25).sph('#ff7fa6',3.500,-172,46,-486).cone('#23262f',1.500,6,-172,45,-481,Math.PI/2).cyl('#b9c0cc',.8,.8,20,-174,10,-500).cyl('#b9c0cc',.8,.8,20,-170,10,-500);
  if(season()==='autumn')for(const[x,z,r]of[[-160,-28,9],[165,-22,7],[-150,-505,8]])b.sph('#f0802b',r,x,r*.75,z,1.150,.85,1,10).cyl('#4b7a35',1.300,1.800,5,x,r*1.600,z);
  interior(b,w);
  // a string of bulbs along the porch
  const wire=(x0,x1,z0,z1,n,h)=>{for(let i=0;i<=n;i++){const t=i/n,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t,y=h-Math.abs(Math.sin(t*n/5*Math.PI))*6,c=L.bulb[i%L.bulb.length];bulbs.sph(c,2.300,x,y,z,1,1.250,1,7);const q=new THREE.Color(c).convertSRGBToLinear();lampPts.push([x,y,z,z0===z1?17:9,q.r,q.g,q.b,i])}};
  wire(-200,200,8,8,24,24);wire(-206,-206,-20,-530,18,31);wire(206,206,-20,-530,18,31);for(const s of[-1,1])for(let i=0;i<4;i++)b.cyl('#8a5a2b',1.500,2,34,s*207,17,-20-i*170,0,0,0,6);for(let i=0;i<6;i++)b.cyl('#fff6e0',1.800,2.200,26,-200+i*80,13,9,0,0,0,7);
  sceneG.add(mesh(b));winM=winM||new THREE.MeshBasicMaterial({vertexColors:true});sceneG.add(mesh(w,winM,0),mesh(bulbs,glow,0));grass()}
function interior(b,w){
  b.box('#e9dfc6',416,4,260,0,-1,132).box('#fff6e0',416,20,8,0,8,262).box('#d8402b',420,4,12,0,19,262).box(L.snow?'#dfeff2':L.b,1400,2,500,0,-3,480);
  b.box('#f3efe4',132,1.500,250,-138,1.800,133);for(let i=0;i<5;i++)for(let j=0;j<9;j++)if((i+j)%2)b.box('#a9cdd6',26,1.700,26,-190+i*26,2,20+j*26);
  b.box('#c98f55',132,1.500,250,0,1.800,133);for(let j=0;j<16;j++)b.box(j%3?'#c1854b':'#d29a5f',132,1.700,14,0,1.900,14+j*15.500);
  b.box('#6f5da6',132,1.500,250,138,1.800,133).cyl('#8f7cc4',52,52,1.900,138,2,84).cyl('#f0e4ff',42,42,2.100,138,2,84).cyl('#8f7cc4',37,37,2.300,138,2,84);
  const wall=(x,z,ww,d,h=15,c='#fff6e0')=>{b.box(c,ww,h,d,x,h/2,z).box('#d8402b',ww+4,4,d+4,x,h+1.500,z)};
  wall(-180.500,3,29,10);wall(-63,3,62,10);wall(63,3,62,10);wall(180.500,3,29,10);wall(-203,128,8,256,15);wall(203,128,8,256,15);wall(-70,52,7,86,26,'#ffe3b0');wall(70,52,7,86,26,'#d9cdf2');
  for(const x of[-125,0,125])b.box('#f5ead0',x?66:78,1.500,16,x,1.500,-6);
  // kitchen
  b.box('#ffffff',26,26,112,-185,13,92).box('#5d687c',29,4,114,-185,28,92).box('#23262f',21,1.500,24,-185,30.500,60).box('#c9cfd9',19,2,28,-185,30.500,112).cyl('#dfe3ea',1.200,1.200,12,-194,36,112).tor('#dfe3ea',4,1.200,-190,42,112);for(const[x,z]of[[-190,54],[-180,54],[-190,66],[-180,66]])b.tor('#d8402b',3,.8,x,31.500,z,Math.PI/2);b.cyl('#d8402b',7,6,10,-190,37,55).cyl('#23262f',1.300,1.300,12,-181,38,55,0,0,Math.PI/2);
  b.box('#c18a4e',50,4,38,-116,21,92);for(const x of[-1,1])for(const z of[-1,1])b.box('#8a5a2b',4,19,4,-116+x*20,10,92+z*15);b.cyl('#3f74e0',9,6,5,-116,25,92).sph('#5fae3e',4,-118,29,92).sph('#ff8a2f',4,-112,28.500,94).sph('#d8402b',4,-115,29,88).cyl('#ffffff',5,5,1,-133,24,80).cyl('#ffffff',5,5,1,-99,24,104);
  for(const[x,z]of[[-116,62],[-116,122]])b.cyl('#d8402b',9,9,4,x,14,z).cyl('#8a5a2b',2,5,13,x,7,z);b.box('#dfe6ee',34,3,30,-118,2.500,176).cyl('#d8402b',7,5,5,-126,5,176).cyl('#3f74e0',7,5,5,-110,5,176);
  // hall
  b.box('#c23a2a',54,2.600,104,0,2.500,74).box('#ffc93c',46,2.800,3,0,2.600,28).box('#ffc93c',46,2.800,3,0,2.600,120).box('#e05a45',34,2.800,72,0,2.600,74);b.box('#8a5a2b',14,22,34,-56,11,122).box('#a9713b',16,4,37,-56,23,122).cyl('#ffffff',3,4,10,-56,30,116).sph('#5fae3e',6,-56,38,116).sph(L.f[0],2.500,-53,42,118).cyl('#7a5231',2,2,46,58,23,112).cyl('#7a5231',9,9,3,58,2,112).sph('#2f62c9',9,55,36,115,1,1.500,.7).sph('#d8402b',8,63,33,112,.7,1.700,1);for(const[x,c]of[[-6,'#2b3140'],[4,'#2b3140'],[18,'#d8402b'],[27,'#d8402b']])b.box(c,6,5,13,x+20,5,20);
  // living room
  b.box('#2f9d8f',78,15,32,140,10,104).box('#268074',80,28,12,140,15,124).box('#268074',12,22,36,99,12,106).box('#268074',12,22,36,181,12,106).box('#3bb3a4',30,7,26,121,19,102).box('#3bb3a4',30,7,26,158,19,102).box('#ffc93c',17,14,6,112,26,112,.3,.3,0).box('#ff8fae',17,14,6,168,26,112,.3,-.3,0);
  b.box('#8a5a2b',40,4,20,138,13,66).box('#6e451f',4,12,4,122,7,66).box('#6e451f',4,12,4,154,7,66).box('#ffffff',9,1.500,12,130,16,66,0,.3,0).cyl('#d8402b',3,3,6,147,18,64);
  b.box('#6e451f',58,12,16,138,7,28).box('#14161c',48,28,4,138,28,26);w.box('#7fd6ff',43,23,1,138,28,28.500);b.cyl('#8a5a2b',2,6,42,188,21,34);w.cone('#ffe9a8',14,17,188,48,34);lampPts.push([188,48,34,75,1,.75,.35],[138,28,30,55,.3,.7,1]);
  b.box('#8a5a2b',20,38,58,190,19,172);for(let i=0;i<9;i++)b.box(['#d8402b','#3f74e0','#ffc93c','#5fae3e','#ff8fae'][i%5],13,16,5,186,40,149+i*5.600);b.cyl('#ffffff',8,6,12,86,8,150).sph(L.t2[0],11,86,22,150,1,1.100,1,9).sph(L.t2[1],8,81,30,152,1,1,1,8)}

/* Grass that sways, parts around you and flattens under a blast. */
function grass(){const v=[],n=[],c=[];for(const[x,h,z,l]of[[-1.800,6,0,-1.600],[0,8.500,.8,.4],[1.900,5.500,-.4,1.800]])for(const[a,y]of[[x-1,0],[x+1,0],[x+l,h]]){v.push(a,y,z);n.push(0,1,0);const k=.72+y/8.500*.5;c.push(k,k,k)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
  const m=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uT:U.uT,uH:U.uH,uB:U.uB});s.vertexShader='uniform float uT;uniform vec3 uH,uB;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vec3 ip=instanceMatrix[3].xyz;float w=position.y/8.;transformed.x+=w*w*(sin(uT*2.1+ip.x*.035+ip.z*.05)*1.5+sin(uT*4.3+ip.x*.2)*.4);
    vec2 d=ip.xz-uH.xy;float q=length(d);float p=max(0.,1.-q/22.);vec2 e=ip.xz-uB.xy;float r=length(e);float k=uB.z*smoothstep(150.,40.,r);
    transformed.xz+=w*(d/(q+.01)*p*7.+e/(r+.01)*k*9.);transformed.y*=1.-.75*max(p,k*.8);`).replace('#include <defaultnormal_vertex>','vec3 transformedNormal=normalMatrix*vec3(0.,1.,0.);')};
  const lam=m.onBeforeCompile;m.onBeforeCompile=s=>{lam(s);s.fragmentShader=s.fragmentShader.replace(/gl_FrontFacing/g,'true')};
  const N=L.snow?1700:2600,o=new THREE.InstancedMesh(g,m,N),rnd=seeded(5);let i=0;while(i<N){const x=(rnd()-.5)*392,z=-548+rnd()*540,t=(z+560)/572,q=1-t,mid=3*q*q*t*-30+3*q*t*t*77;if(Math.abs(x-mid)<29)continue;const s=.65+rnd()*.7;_m.makeScale(rnd()<.5?-s:s,s*(.8+rnd()*.5),s);_m.setPosition(x,0,z);o.setMatrixAt(i,_m);_c.set(L.g[rnd()*3|0]).convertSRGBToLinear();o.setColorAt(i,_c);i++}
  o.frustumCulled=false;o.receiveShadow=true;o.visible=gfx.grass;sceneG.add(o);sceneG.userData.grass=o}

/* ---------- Setup ---------- */
function applyGfx(){const m=SV.gfx,low=m==='low';gfx.ink=!low;gfx.grass=!low;gfx.shadow=!low;gfx.halo=true;quality=low?1.250:2.500;if(!view3)return;sun.castShadow=gfx.shadow;sceneG.userData.grass.visible=gfx.grass;outlines.forEach(o=>o.visible=gfx.ink);size()}
function init3(){
  if(!window.THREE)return false;try{ren=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true,powerPreference:'high-performance'})}catch(e){return false}
  [_e,_q,_p,_s,_m,_c]=[new THREE.Euler,new THREE.Quaternion,V(),V(),tmpM(),new THREE.Color];U.uH.value=V();U.uB.value=V();
  ren.outputEncoding=THREE.sRGBEncoding;ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;
  scene=new THREE.Scene;skyC=new THREE.Color;fogC=new THREE.Fog(0,1100,2100);scene.fog=fogC;scene.background=skyC;cam=new THREE.PerspectiveCamera(30,.55,50,4000);
  lit=new THREE.MeshLambertMaterial({vertexColors:true});glow=new THREE.MeshBasicMaterial({vertexColors:true,fog:false});
  toy=new THREE.MeshPhongMaterial({vertexColors:true,shininess:46,specular:0x3a3a3a});toy.onBeforeCompile=s=>{s.uniforms.uSun=U.uSun;s.fragmentShader='uniform float uSun;\n'+s.fragmentShader.replace('#include <envmap_fragment>',`float rim=pow(1.-saturate(dot(normalize(vViewPosition),normal)),2.6);outgoingLight+=rim*(diffuseColor.rgb*.5+.10)*mix(vec3(.45,.6,1.3),vec3(1.,.95,.8),uSun);
    #include <envmap_fragment>`)};
  inkM=new THREE.ShaderMaterial({side:THREE.BackSide,vertexShader:`attribute vec3 sn;void main(){vec4 p=vec4(position,1.);vec3 n=sn;
    #ifdef USE_INSTANCING
    p=instanceMatrix*p;n=normalize(mat3(instanceMatrix)*n);
    #endif
    #ifdef USE_INSTANCING
    p.xyz+=n*1.15;
    vec4 m=modelViewMatrix*p;
    #else
    vec4 m=modelViewMatrix*(p+vec4(n*1.15,0.));
    #endif
    gl_Position=projectionMatrix*m;}`,fragmentShader:'void main(){gl_FragColor=vec4(.075,.085,.13,1.);}'});
  hemi=new THREE.HemisphereLight(0xffffff,0x88a060,.7);scene.add(hemi);sun=new THREE.DirectionalLight(0xffffff,1);sun.position.set(-300,470,-40);sun.target.position.set(0,0,-230);scene.add(sun,sun.target);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);const c=sun.shadow.camera;c.left=-330;c.right=330;c.top=420;c.bottom=-420;c.near=50;c.far=1200;sun.shadow.bias=-.0012;sun.shadow.normalBias=1.200;sun.shadow.radius=2.500;
  porch=new THREE.PointLight(0xffb45a,0,360,1.500);porch.position.set(0,70,40);lampL=new THREE.PointLight(0xffd9a0,0,200,1.500);flashL=new THREE.PointLight(0xffa040,0,260,1.400);scene.add(porch,lampL,flashL);
  scenery();
  for(const k in MODEL){const[a,b]=MODEL[k](),n=FOES[k].boss?3:k==='dust'?130:60;inst[k]=new Inst(a,n);inst[k+'_']=new Inst(b,n,glow,0)}
  for(const k in ITEM)inst[k]=new Inst(ITEM[k](),{nut:160,cube:260,mound:30}[k]||40,k==='cube'||k==='nut'?lit:toy);
  const geo=g=>({geo:()=>g}),flat=(n=28)=>{const g=new THREE.CircleGeometry(1,n);g.rotateX(-Math.PI/2);return geo(g)},ball=new THREE.IcosahedronGeometry(1,2);
  inst.pud=new Inst(flat(),40,new THREE.MeshBasicMaterial({color:0x9fe0f5,transparent:true,opacity:.42,depthWrite:false}),0,0);inst.shine=new Inst(flat(),40,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.5,depthWrite:false}),0,0);
  inst.mark=new Inst({geo(){const g=new THREE.PlaneGeometry(2,2);g.rotateX(-Math.PI/2);return g}},30,new THREE.MeshBasicMaterial({map:radial('30,20,14',.75),transparent:true,depthWrite:false}),0,0);
  inst.pud.m.renderOrder=1;inst.shine.m.renderOrder=2;inst.mark.m.renderOrder=1;
  inst.drop=new Inst(geo(new THREE.SphereGeometry(2,6,4)),150,new THREE.MeshBasicMaterial({color:0xe8faff}),0,0);
  inst.puff=new Inst(geo(ball),170,new THREE.MeshLambertMaterial(),0,0);inst.fire=new Inst(geo(ball),60,new THREE.MeshBasicMaterial({fog:false}),0,0);
  inst.flake=new Inst(geo(new THREE.PlaneGeometry(1,1)),130,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),0,0);
  inst.halo=new Inst(geo(new THREE.PlaneGeometry(1,1)),360,new THREE.MeshBasicMaterial({map:radial('255,255,255',1),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}),0,0);inst.halo.m.renderOrder=5;
  heroInit();
  ENT.forEach((n,i)=>{const a=[];for(let j=0;j<4;j++){const p=toyMesh(new B().box(j%2?'#b57a3e':'#d09a5a',n.w+10,5.500,4,0,0,0).cyl('#5a4028',1.200,1.200,1.500,-n.w/2,0,2.300,Math.PI/2).cyl('#5a4028',1.200,1.200,1.500,n.w/2,0,2.300,Math.PI/2));p.position.set(n.x-195,4+j*6.200,-3-(j%2));p.rotation.z=[.05,-.06,.03,-.04][j];p.userData={y:4+j*6.200,r:p.rotation.z,on:1,t:1};scene.add(p);a.push(p)}plank.push(a)});
  plotG=new THREE.Group;const mk=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.26,depthWrite:false});for(let i=0;i<9;i++){const q=plotXY(i),p=new THREE.Mesh(new THREE.PlaneGeometry(92,54),mk);p.rotation.x=-Math.PI/2;p.position.set(q.x-195,1,q.y-HY);plotG.add(p)}scene.add(plotG);return true}
function radial(rgb,a){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,`rgba(${rgb},${a})`);g.addColorStop(.35,`rgba(${rgb},${a*.42})`);g.addColorStop(1,`rgba(${rgb},0)`);x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)}
function heroInit(){const h=new THREE.Group,bd=new B;
  bd.cyl('#3f74e0',8,13.500,24,0,17,0).cyl('#2f5cc0',13.700,14,3,0,6.500,0).cyl('#ffc93c',10.400,11.200,3.800,0,17,0).box('#ffc93c',4,9,4,4,12,10.500,.1).box('#ffffff',6,17,3,0,21,9.300,-.22).tor('#ffffff',7.500,2.200,0,29,0,Math.PI/2).sph('#3f74e0',4.500,-10,25,1).sph('#3f74e0',4.500,10,25,1);for(let i=0;i<7;i++)bd.sph('#8fb2ff',1.200,Math.cos(i*.9+.5)*12,9+i%3*5,Math.sin(i*.9+.5)*12,1,1,1,5);
  bd.sph('#f3bd90',10,0,38,0,1,.96,.96,18).sph('#f3bd90',2.600,-9.800,37.500,0).sph('#f3bd90',2.600,9.800,37.500,0).sph('#f0a97c',2,0,36.500,9.800).box('#5a3420',5.500,1.800,1.800,-4,42.300,8.800,0,0,-.28).box('#5a3420',5.500,1.800,1.800,4,42.300,8.800,0,0,.28).sph('#ffffff',2.600,-3.900,38.800,8).sph('#ffffff',2.600,3.900,38.800,8).sph('#1d2433',1.500,-3.500,38.600,10.100).sph('#1d2433',1.500,3.500,38.600,10.100).box('#8c4a2f',6,1.500,1.500,0,32.800,9);
  const hair=new B().sph('#5a3420',10.800,0,41,-2,1,.9,1,16).cone('#5a3420',3.500,10,-3,51,-2,0,0,.4).cone('#5a3420',3.200,10,2,52,-3,-.2,0,-.2).cone('#5a3420',3,8,5,49,0,.3,0,-.6),hat=new B().sph('#d8402b',11.200,0,42.500,-1.500,1,.95,1,16).tor('#ffffff',10.200,3,0,41.500,-1,Math.PI/2-.12).sph('#ffffff',4.500,0,54.500,-2);
  const all=new THREE.Group;heroM.body=toyMesh(bd);heroM.hair=toyMesh(hair);heroM.hat=toyMesh(hat);all.add(heroM.body,heroM.hair,heroM.hat);heroM.all=all;heroM.f=[-1,1].map(()=>{const f=toyMesh(new B().sph('#ff8fae',5.200,0,3.500,2,1,.75,1.500).sph('#ffffff',2.400,0,7,6).sph('#ffffff',1.800,-1.600,9.500,5).sph('#ffffff',1.800,1.600,9.500,5));h.add(f);return f});h.add(all);heroM.g=h;heroM.w=new THREE.Group;scene.add(h,heroM.w);heroM.k=''}

/* Point the camera so the house front sits above the thumb area and the street sits under the counters. */
function fit(){const a=390/H,t=Math.tan(15*Math.PI/180);cam.aspect=a;let best=null;for(let th=.6;th<1.2;th+=.01){const u=new THREE.Vector3(0,Math.sin(th),Math.cos(th));let lo=300,hi=3000,tz=0;for(let k=0;k<2;k++){lo=300;hi=3200;for(let i=0;i<26;i++){const d=(lo+hi)/2,z0=-d*Math.cos(th)+0;// depth of the house front
        const f=new THREE.Vector3(0,-u.y,-u.z),p=new THREE.Vector3(0,0,-tz).addScaledVector(u,-d),dep=p.dot(f);if(205/(dep*t*a)>1)lo=d;else hi=d}
      // slide the target until the house front is at the wanted height
      let l=-900,r=300;for(let i=0;i<26;i++){const m=(l+r)/2,y=ndc(0,m,lo,th,t);if(y<-.42)l=m;else r=m}tz=(l+r)/2}
      const top=ndc(-548,tz,lo,th,t),e=Math.abs(top-.56);if(!best||e<best.e)best={e,th,d:lo,tz}}
  cam.base=best;fogC.near=best.d+450;fogC.far=best.d+1700;cam.far=5000;cam.updateProjectionMatrix();aim(0)}
function ndc(z,tz,d,th,t){const dz=z-tz,y=-dz*Math.sin(th),dep=d-dz*Math.cos(th);return y/(dep*t)}
/* cf eases toward wherever the action is: the yard, a boss walking on, or the house being overrun. */
const cf={x:0,z:0,k:1};
function aim(sway,dt=0){const b=cam.base,e=Math.min(1,dt*3.500);let x=0,z=0,k=1;const boss=cutT>0&&foes.find(f=>f.f.boss);if(cutT>0){x=boss?boss.x-195:0;z=(boss?Math.max(boss.y,10):0)-HY-b.tz+30;k=.5}else if(mode==='breach'){z=62-b.tz;k=.8}else if(hero.big>0)k=.96;if(calm&&mode!=='breach'){x=z=0;k=1}
  cf.x+=(x-cf.x)*e;cf.z+=(z-cf.z)*e;cf.k+=(k-cf.k)*e;const d=b.d*cf.k,tz=b.tz+cf.z;cam.position.set(cf.x+sway*60*cf.k,Math.sin(b.th)*d,tz+Math.cos(b.th)*d);cam.lookAt(cf.x+sway*14,0,tz);cam.updateMatrixWorld()}
const _v=[0,0];let pv;function pj(x,y,h=0){pv=pv||V();pv.set(x-195,h,y-HY).project(cam);return[(pv.x+1)*195,(1-pv.y)*H/2]}

function size(){const vw=innerWidth,vh=innerHeight,w=Math.min(vw,vh*.62),st=$('stage'),r=Math.min(devicePixelRatio||1,quality);st.style.width=w+'px';st.style.height=vh+'px';st.style.setProperty('--u',w/W+'px');const o=$('ov');o.width=Math.round(w*r);o.height=Math.round(vh*r);S=o.width/W;H=o.height/S;X=o.getContext('2d');if(view3){ren.setPixelRatio(r);ren.setSize(w,vh,false);fit()}}
const mix=(a,b,t)=>_c.set(a).lerp(new THREE.Color(b),t);
let nk=0,fl=0,bl=0;
function light(dt){const s=['title','guide','garage','daily','settings'].includes(mode)?6:stage(),want=md('night')?.85:s<=5?(s-1)*.05:clamp(.2+(s-5)*.085,0,1);nk+=(want-nk)*Math.min(1,dt*1.500);const d=nk,sky=d<.5?mix('#8fd6f7','#ff9d78',d*2):mix('#ff9d78','#1c2354',d*2-1);skyC.copy(sky).convertSRGBToLinear();fogC.color.copy(skyC);const out=G.black>0&&mode==='play';
  const dim=md('rain')?.75:1;sun.intensity=(.9-d*.5)*dim*(out?.5:1);sun.color.copy(d<.5?mix('#fff3d6','#ffa066',d*2):mix('#ffa066','#8fa2ff',d*2-1));hemi.intensity=.5-d*.1;hemi.color.copy(mix('#ffffff','#8d9cf0',d));hemi.groundColor.copy(mix('#a9b87c','#474a96',d));
  const fk=1+Math.sin(T*9)*.03;porch.intensity=out?0:d*1.700*fk;lampL.intensity=d*1.200;const g=out?.12:.55+d*.65;winM.color.setRGB(g,g,g);U.uSun.value=clamp(1-d*1.200,0,1)*dim;U.uT.value=calm?0:T;U.uH.value.set(hero.x-195,hero.y-HY,0);
  const f=fx.find(f=>f.c==='fire'&&f.t>f.T-.05);if(f){flashL.position.set(f.x-195,40,f.y-HY);fl=Math.min(2.600,fl+f.s/28);U.uB.value.x=f.x-195;U.uB.value.y=f.y-HY;bl=1}if(hero.big>.4){U.uB.value.x=hero.x-195;U.uB.value.y=hero.y-HY;bl=1.300}fl*=Math.max(0,1-dt*8);bl*=Math.max(0,1-dt*3.500);flashL.intensity=fl;U.uB.value.z=calm?0:bl}
function render(dt){
  light(dt);const sh=calm||SV.noshake?0:shake;aim(mode==='title'&&!calm?Math.sin(T*.25):(hero.x-195)/195*.35,dt);if(sh>0){cam.position.x+=R(-sh,sh)*.7;cam.position.y+=R(-sh,sh)*.7;cam.updateMatrixWorld()}
  drawFoes();drawThings();drawFx();drawHero();inst.halo.end();inst.cube.end();ren.render(scene,cam);overlay()}
const halo=(x,y,h,s,r,g,b)=>inst.halo.face(x,y,h,s,r,g,b);
const TALL={dust:15,toast:32,mower:29,fryer:36,drone:12,speaker:33,bell:36,crawler:22};
function drawFoes(){for(const e of foes){const b=e.f.boss;
    if(e.under){inst.mound.put(e.x,e.y,0,e.dir,1+Math.sin(e.ph*3)*.06);if(R()<.25)puff(e.x+R(-8,8),e.y-8,3,R(3,6),'#8d6440',.6,.4);continue}
    let r=1,g=1,c=1;if(e.el)[r,g,c]=[1.700,1.150,.3];if(e.shield>0){r*=.75;c=c*1.500+.2}if(e.burn>0){r*=1.400;c*=.5}if(e.fz)[r,g,c]=[.55,.9,1.700];const hit=e.fl>0;if(hit)[r,g,c]=[4,4,4];
    let s=e.el?1.250:1,sy=1,h=e.f.fly?30+Math.sin(e.ph)*4:0,rx=0,rz=0,ry=e.dir;if(e.k==='dust'){rz=Math.sin(e.ph)*.07;ry+=Math.sin(e.ph*.5)*.25}if(e.k==='toast'){const j=Math.abs(Math.sin(e.ph));h=j*2.500;sy=.95+j*.07;if(e.st){rx=-.2;rz=calm?0:Math.sin(T*50)*.04}}if(e.k==='fryer'){const j=Math.abs(Math.sin(e.ph*1.300));h=j*7;sy=.88+j*.18}if(e.k==='bell'||e.k==='speaker')rz=Math.sin(e.ph)*.1;if(e.k==='speaker')sy=1+Math.sin(T*12)*.04;if(e.k==='drone'){rx=.18;rz=Math.sin(e.ph)*.22}if(e.k==='crawler')ry+=Math.sin(e.ph*1.500)*.2;if(e.k==='fridge'){rz=Math.sin(e.ph*.6)*.07;h=Math.abs(Math.sin(e.ph*.6))*4}if(e.k==='home'){ry=T*.25;h=4+Math.sin(T*2)*2}
    if(e.st&&(e.k==='mower'||b)){rz+=calm?0:Math.sin(T*60)*.05;rx=-.12}if(e.ch>0)rx=.1;if(e.in)h+=Math.abs(Math.sin(T*9))*8;if(hit){s*=1.080;sy*=.86}
    inst[e.k].put(e.x,e.y,h,ry,s,rx,rz,r,g,c,s*sy);const er=e.k==='toast'&&e.st?1.500:1;inst[e.k+'_'].put(e.x,e.y,h,e.k==='home'?0:ry,s,rx,rz,er,er,er,s*sy);if(e.el){inst.crown.put(e.x,e.y,h+TALL[e.k]*s,T*2,1.100,0,0,1.300,1.200,1);halo(e.x,e.y,h+16,70,.55,.36,.05)}
    const k=(b?2.600:1)*(.06+nk*.5);if(!e.fz)halo(e.x+Math.sin(ry)*e.r*.6,e.y+Math.cos(ry)*e.r*.6,h+(b?{fridge:88,mega:36,lawn:34,home:74}[e.k]:TALL[e.k]*.6),e.r*3.400,k,k*.12,k*.08);if(e.k==='toast'&&e.st)halo(e.x,e.y,h+24,50,1,.4,.05);if(e.k==='speaker')halo(e.x,e.y,h+28,44,.05,.4,.6)}
  for(const d of dead){const g=d.el?[1.700,1.150,.3]:[1,1,1],q=d.boss?1+Math.sin(T*50)*.03:1;inst[d.k].put(d.x+(d.boss?R(-3,3):0),d.y,d.h,d.ry,d.s*q,d.rx,0,...g)}
  if(mode==='breach'){const e=foes.find(e=>e.k==='dust'&&e.y>HY);if(e)inst.cat.put(e.x,e.y,13,e.dir+.6,.95)}
  for(const k in MODEL){inst[k].end();inst[k+'_'].end()}inst.mound.end();inst.crown.end()}
const SHOTG={slice:[1,.45,.1,34],ice:[.25,.7,1,34],blade:[.7,.75,.9,30],tball:[.5,.7,.05,24]},POWG={coffee:[.9,.5,.2],emp:[1,.8,.15],tape:[.5,.65,1],magnet:[1,.25,.2]};
function drawThings(){
  for(const s of shots){inst[s.k].put(s.x,s.y,14+(s.k==='slice'?Math.sin(s.t*3)*3:0),s.k==='ice'?Math.atan2(s.vx,s.vy):T*12,1,s.k==='slice'?.4:0);const g=SHOTG[s.k];halo(s.x,s.y,14,g[3],g[0]*.7,g[1]*.7,g[2]*.7);if(s.k==='slice'&&R()<.3)puff(s.x,s.y,14,R(2,4),s.foe?'#ff9a4a':'#fff0c0',.4,.3)}
  for(const l of loot){inst.nut.put(l.x,l.y,5+Math.abs(Math.sin(l.t*3+l.x))*4,T*3+l.x,l.v>5?1.500:l.v>1?1.150:.85,.9);if((T*1.300+l.x*.37)%2<.16)halo(l.x,l.y,9,26,1,.9,.5)}
  for(const b of bits)inst.cube.put(b.x,b.y,b.h,b.x*.1,b.s,b.h*.1,0,...hex(b.c),b.s);
  for(const u of ups){const h=4+(u.fall>0?u.fall**2*260:Math.sin(T*4)*3),v=u.t<2&&T%.3<.12?0:1,g=POWG[u.k];inst[u.k].put(u.x,u.y,h,T*2,1.350*v);if(v){halo(u.x,u.y,h+12,80,g[0]*.6,g[1]*.6,g[2]*.6);inst.shine.put(u.x,u.y,1.100,0,16+Math.sin(T*5)*3,0,0,...g)}}
  for(const c of cats)inst.cat.put(c.x,c.y,(c.hop>0?Math.sin(c.hop/.25*Math.PI)*16:c.run?Math.abs(Math.sin(T*16))*4:0),c.dir||0,1,c.hop>0?-.3:0);if(!cats.length&&mode!=='breach')inst.cat.put(195+160,HY+101,22,.4,.9,0,0,1,1,1,.85+Math.sin(T*2)*.03);
  for(const m of marks)inst.mark.put(m.x,m.y,.5,m.x,m.r*Math.min(1,m.t));for(const p of puds){const s=p.r*Math.min(1,p.t*2);inst.pud.put(p.x,p.y,.8,0,s);inst.shine.put(p.x-s*.3,p.y-s*.3,1,0,s*.22)}
  const on=G.black<=0||mode==='prep';G.plots.forEach((p,i)=>{if(!p)return;const q=plotXY(i),z=p.z>0;if(p.pop>0)p.pop-=.05;const e=p.pop>0?1+Math.sin(p.pop*Math.PI*2.500)*p.pop*.35:1,ey=p.pop>0?1-Math.sin(p.pop*Math.PI*2.500)*p.pop*.4:1;
    if(p.k==='fence')inst['fence'+p.l].put(q.x+(p.sh>0?R(-2,2):0),q.y,0,0,e,p.sh>0?.08:0,0,1,1,1,ey);
    if(p.k==='mat'){inst.mat.put(q.x,q.y,0,0,e,0,0,...(z?[3,3,3]:on?[1,1,1]:[.4,.4,.4]));for(let j=0;j<p.l;j++)inst.matz.put(q.x+(j-(p.l-1)/2)*22,q.y,0,0,p.l>1?.8:1,0,0,...(on?[1,1,1]:[.3,.3,.3]));if(on)halo(q.x,q.y,12,z?170:95,z?.7:.12,z?.8:.2,z?1:.5)}
    if(p.k==='spr'){inst.spr.put(q.x,q.y,0,on?T*3:0,(.85+p.l*.15)*e,0,0,1,1,1,(.85+p.l*.15)*ey);inst.pud.put(q.x,q.y,.6,0,58+p.l*14);if(on&&mode!=='prep')for(let j=0;j<3;j++){const a=-T*3+j*TAU/3;for(let k=1;k<7;k++)inst.drop.put(q.x+Math.cos(a+k*.1)*k*(8+p.l*2.200),q.y+Math.sin(a+k*.1)*k*(8+p.l*2.200),19+Math.sin(k/7*Math.PI)*14-k*3,0,1)}}
    if(p.k==='gun'){const s=(.85+p.l*.15)*e;inst.gunb.put(q.x,q.y,0,0,s);inst.gunt.put(q.x,q.y,z?1.500:0,p.a===undefined?Math.PI:Math.PI/2-p.a,s,on?z?-.12:0:.35);if(z)halo(q.x+Math.cos(p.a||0)*26,q.y+Math.sin(p.a||0)*26,26,60,1,.8,.4)}
    if(p.k==='gnome')inst.gnome.put(q.x,q.y,0,Math.PI+Math.sin(T+i)*.3,(.95+p.l*.2)*e,0,0,1,1,1,(.95+p.l*.2)*ey)});
  for(const k in ITEM)if(!['mound','crown','cube'].includes(k))inst[k].end();for(const k of['pud','shine','drop','mark'])inst[k].end();plotG.visible=mode==='prep';if(plotG.visible)plotG.children[0].material.opacity=.22+Math.sin(T*4)*.07;
  ENT.forEach((n,i)=>{const k=Math.ceil(G.boards[i]/G.bmax*4-.01);plank[i].forEach((p,j)=>{const u=p.userData,on=j<k;if(on&&!u.on)u.t=0;u.on=on;p.visible=on;u.t=Math.min(1,u.t+.09);const q=1-u.t;p.position.y=u.y+q*26;p.rotation.z=u.r+q*.7+(foes.some(e=>e.en===i&&e.y>HY-60&&e.bt>.68)?R(-.03,.03):0)})})}
function drawFx(){
  for(const f of fx){const t=1-f.t/f.T;if(f.c==='fire'){const s=f.s*(.35+.65*(1-(1-t)**3))*(t>.6?1-(t-.6)*1.800:1),c=t<.25?[1,.95,.75]:t<.55?[1,.55,.08]:[.55,.13,.03];inst.fire.put(f.x,f.y,f.h+s*.3,0,Math.max(.1,s*.72),0,0,...c);halo(f.x,f.y,f.h+10,f.s*4.200*(1-t*.6),1-t,.5*(1-t),.12*(1-t))}else inst.puff.put(f.x,f.y,f.h,0,Math.max(.1,f.s*Math.sin(Math.min(1,t*1.250+.18)*Math.PI*.98)),0,0,...hex(f.c))}
  const amb=season();if(!calm){if(L.snow||amb==='autumn')for(let i=0;i<(L.snow?120:46);i++){const v=L.snow?46+i%5*9:34+i%5*8,y=260-(i*37.700+T*v)%260,x=((i*91.300+Math.sin(T*.8+i)*22+T*9)%470)-40,z=-600+(i*151.700)%800,c=L.snow?[1,1,1]:hex(L.t[i%2]);_e.set(L.snow?-.9:T*2+i,T+i,0);_q.setFromEuler(_e);_p.set(x-195,y,z);_s.setScalar(L.snow?2.200+i%3:6);_m.compose(_p,_q,_s);inst.flake.m.setMatrixAt(inst.flake.n,_m);_c.setRGB(...c);inst.flake.m.setColorAt(inst.flake.n++,_c)}
    else if(nk>.35)for(let i=0;i<16;i++){const k=Math.max(0,Math.sin(T*1.300+i*2.100))*nk;halo(195+Math.sin(T*.23+i*3.700)*190,HY-40-(i*57+Math.sin(T*.3+i)*30)%480,16+Math.sin(T+i)*10,22,.6*k,.9*k,.2*k)}}
  const p=G.black>0&&mode==='play'?0:.05+nk*.75;if(p)for(const l of lampPts){const tw=l[7]===undefined?1:.75+.25*Math.sin(T*3+l[7]*1.700);halo(l[0]+195,l[2]+HY,l[1],l[3]*(1+nk*.3),l[4]*p*tw,l[5]*p*tw,l[6]*p*tw)}
  if(mode==='over'&&G.party&&!calm&&T%.55<.02){const x=R(40,350),y=R(120,430),c=pick(['#ffd23f','#ff6a55','#7fe06a','#7fd6ff','#ff8fd0']);fx.push({x,y,h:R(60,120),s:26,c:'fire',vx:0,vy:0,vh:0,t:.35,T:.35});for(let i=0;i<22;i++)bits.push({x,y,h:90,vx:R(-150,150),vy:R(-120,120),vh:R(-20,230),t:R(.7,1.300),c,s:R(3,6)});Z.boom()}
  inst.puff.end();inst.fire.end();inst.flake.end()}
const HX={};function hex(c){if(!HX[c]){const q=new THREE.Color(c).convertSRGBToLinear();HX[c]=[q.r,q.g,q.b]}return HX[c]}
function drawHero(){const h=hero,g=heroM.g,wk=G.wpn+G.tier,w=heroM.w;if(heroM.k!==wk){heroM.k=wk;w.children.slice().forEach(c=>{c.geometry.dispose();w.remove(c);outlines=outlines.filter(o=>o.parent!==c)});w.add(toyMesh(weaponModel(G.wpn,G.tier)))}
  const x=h.x-195,z=h.y-HY,on=h.sw>0||h.spin>0||h.big>0;lampL.position.set(x,70,z+10);heroM.hat.visible=!!L.snow;heroM.hair.visible=!L.snow;
  const dir=on?Math.PI/2-h.face:h.dir;g.rotation.y+=Math.atan2(Math.sin(dir-g.rotation.y),Math.cos(dir-g.rotation.y))*.35;if(h.big>0)g.rotation.y=Math.PI/2-h.swA;const bob=Math.abs(Math.sin(h.walk))*3.500*h.mv,jump=h.big>0?Math.sin(h.big/.45*Math.PI)*24:0,a0=heroM.all;
  g.visible=mode!=='breach'&&!(h.flash>0&&T%.08<.04);g.position.set(x,0,z);g.rotation.x=0;w.visible=h.down<=0&&mode!=='breach';if(h.down>0){g.rotation.x=-Math.PI/2*Math.min(1,(2.400-h.down)*6,h.down*5);g.position.y=7*Math.min(1,h.down*5)}
  a0.position.y=bob+jump;a0.rotation.z=Math.sin(h.walk)*.08*h.mv;a0.rotation.x=h.mv*.1;const br=1+Math.sin(T*3)*.012-(on&&h.sw0&&h.sw>h.sw0*.6?.05:0);a0.scale.set(2-br,br,2-br);heroM.f.forEach((f,i)=>{const s=Math.sin(h.walk+i*Math.PI);f.position.set(i?5.500:-5.500,Math.max(0,s)*5*h.mv+jump*.8,Math.cos(h.walk+i*Math.PI)*7*h.mv);f.rotation.x=-s*.4*h.mv});
  const k=on&&h.sw0?1-Math.max(0,h.sw)/h.sw0:0,ek=1-(1-k)**2,whk=G.wpn==='whacker',spin=h.spin>0||h.big>0,arc=Math.min(wp().arc,1.300),a=spin?h.swA:whk&&on?h.face:on?h.swA+(h.side>0?-arc+ek*2*arc:arc-ek*2*arc):Math.PI/2-g.rotation.y+.55,sc=1+lv('long')*.15;
  w.position.set(x+Math.cos(a)*7,20+a0.position.y,z+Math.sin(a)*7);w.scale.set(sc,sc,sc);w.rotation.set(on?0:-.55,Math.PI/2-a,whk&&on?Math.sin(T*40)*.1:0,'YXZ');
  if(h.fast>0&&R()<.4)puff(h.x,h.y+4,10,R(3,6),'#c98d52',.4,.4);if(lv('fire')&&mode==='play'){const l=reach()*.8;halo(h.x+Math.cos(a)*l,h.y+Math.sin(a)*l,20,70,1,.45,.08);if(T%.06<.02)bits.push({x:h.x+Math.cos(a)*l,y:h.y+Math.sin(a)*l,h:20,vx:0,vy:0,vh:45,t:.35,c:pick(['#ff8a2f','#ffd23f']),s:6,g:0})}if(h.big>0||h.spin>0)halo(h.x,h.y,20,230,.6,.48,.15)}

/* Little portraits for the field guide, drawn once. */
let shotsOf=null;
function portraits(){if(shotsOf)return shotsOf;shotsOf={};const q=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});q.setSize(176,176);q.outputEncoding=THREE.sRGBEncoding;const s=new THREE.Scene,c=new THREE.PerspectiveCamera(26,1,1,2000),sl=new THREE.DirectionalLight(0xffffff,.95);sl.position.set(-1,2,1.500);s.add(sl,new THREE.HemisphereLight(0xffffff,0x8899bb,.6));
  for(const k in MODEL){const g=new THREE.Group;g.add(new THREE.Mesh(inst[k].m.geometry,toy),new THREE.Mesh(inst[k].m.geometry,inkM),new THREE.Mesh(inst[k+'_'].m.geometry,glow));g.rotation.y=.45;s.add(g);const bx=new THREE.Box3().setFromObject(g),m=bx.getCenter(V()),r=bx.getSize(V()).length()*.5;c.position.set(m.x,m.y+r*1.700,m.z+r*3.800);c.lookAt(m);q.render(s,c);shotsOf[k]=q.domElement.toDataURL('image/png');s.remove(g)}
  q.dispose();q.forceContextLoss();return shotsOf}

/* ---------- Flat layer ---------- */
const path=p=>{X.beginPath();p.forEach((q,i)=>i?X.lineTo(q[0],q[1]):X.moveTo(q[0],q[1]))};
const circ=(x,y,r,h=3)=>Array.from({length:33},(_,i)=>pj(x+Math.cos(i*TAU/32)*r,y+Math.sin(i*TAU/32)*r,h));
const bar=(x,y,w,k,c,h=6)=>{X.fillStyle='#1d2433';X.beginPath();X.roundRect(x-w/2-1.500,y-1.500,w+3,h+3,(h+3)/2);X.fill();if(k>0){X.fillStyle=c;X.beginPath();X.roundRect(x-w/2,y,Math.max(h,w*Math.min(1,k)),h,h/2);X.fill()}};
function txt(s,x,y,z=17,c='#fff'){X.font=`400 ${z}px "Lilita One",sans-serif`;X.lineWidth=z*.26;X.lineJoin='round';X.strokeStyle='#1d2433';X.strokeText(s,x,y);X.fillStyle=c;X.fillText(s,x,y)}
function overlay(){X.setTransform(S,0,0,S,0,0);X.clearRect(0,0,W,H);X.textAlign='center';const h=hero;
  // swing trail
  if(h.down<=0&&mode==='play'){const rg=reach(),full=wp().arc>3,spin=h.spin>0||h.big>0,N=16,fire=lv('fire');if(spin||h.sw>0){const k=spin?1:h.sw/h.sw0,e=spin?0:1-k*k,arc=Math.min(wp().arc,1.300),dir=spin||h.side>0?1:-1,head=spin?h.swA:full?T*30:h.swA+dir*(-arc+e*2*arc),len=spin||full?4.200:Math.min(2*arc*e,1.900),q=h.big>0?rg*1.600:rg;
    for(let i=0;i<N;i++){const u=i/N,a=head-dir*len*u,b=head-dir*len*(u+1/N)*1.002,o=q,w=q*(.62+.3*u),w2=q*(.62+.3*(u+1/N)),z=h.big>0?22:14;path([pj(h.x+Math.cos(a)*o,h.y+Math.sin(a)*o,z),pj(h.x+Math.cos(b)*o,h.y+Math.sin(b)*o,z),pj(h.x+Math.cos(b)*w2,h.y+Math.sin(b)*w2,z),pj(h.x+Math.cos(a)*w,h.y+Math.sin(a)*w,z)]);X.fillStyle=(fire||h.big>0?'rgba(255,190,70,':'rgba(255,255,255,')+(1-u)*.72*(spin?1:Math.min(1,k*2.500))+')';X.fill()}}}
  for(const r of rings){if(r.t<0)continue;const k=1-(1-r.t)**3;path(circ(r.x,r.y,r.r*k));if(r.f){X.globalAlpha=(1-r.t)*(r.f>1?.35:.55);X.fillStyle='#ffd257';X.fill()}X.globalAlpha=1-r.t;X.strokeStyle=r.c;X.lineWidth=12*(1-r.t)+1;X.stroke();X.strokeStyle='#ffffff';X.lineWidth=4*(1-r.t);X.stroke();X.globalAlpha=1}
  for(const e of foes)if(e.k==='speaker'){path(circ(e.x,e.y,95));X.strokeStyle='rgba(110,215,255,.55)';X.lineWidth=2;X.setLineDash([5,6]);X.lineDashOffset=-T*14;X.stroke();X.setLineDash([])}
  for(const a of arcs){const b=pj(a.x,a.y,12),s=a.sky?[b[0]+R(-30,30),0]:pj(a.a,a.b,12),n=a.sky?9:4,p=[s];for(let i=1;i<n;i++)p.push([s[0]+(b[0]-s[0])*i/n+R(-9,9),s[1]+(b[1]-s[1])*i/n+R(-7,7)]);p.push(b);path(p);X.lineJoin='round';X.strokeStyle='#6a9bff99';X.lineWidth=a.sky?10:6;X.stroke();X.strokeStyle='#fff';X.lineWidth=a.sky?3.500:2;X.stroke()}
  if(mode==='play'||mode==='paused'||mode==='prep')ENT.forEach((n,i)=>{const p=pj(n.x,HY+16,0),k=G.boards[i]/G.bmax;bar(p[0],p[1],56,k,k>.5?'#8fe06a':k>.25?'#ffc93c':'#ff6a55');if(k<=0&&T%.5<.3)txt('OPEN',p[0],p[1]-8,18,'#ff8a78')});
  G.plots.forEach((p,i)=>{const q=plotXY(i);if(p?.k==='fence'&&p.hp<fenceHp(p.l)){const a=pj(q.x,q.y,34);bar(a[0],a[1],40,p.hp/fenceHp(p.l),'#fff',4)}if(mode==='prep'){const a=pj(q.x,q.y,0);if(!p)txt('+',a[0],a[1]+9,28);else if(p.k===tool&&p.l<3)txt('Upgrade '+buildCost(i),a[0],a[1]+22,14,'#ffe27a');else if(p.l>1)txt('Level '+p.l,a[0],a[1]+22,14)}});
  for(const n of nums){const a=pj(n.x,n.y,n.h);X.globalAlpha=Math.min(1,n.t*4);txt(n.n,a[0],a[1],n.b?18:13,n.b?'#ffd23f':'#fff')}X.globalAlpha=1;
  for(const e of foes){if(e.f.boss){}else if(e.el){const a=pj(e.x,e.y,54);bar(a[0],a[1],30,e.hp/e.max,'#ffd23f',4)}if(e.st&&e.k!=='toast'&&e.k!=='bell'){const a=pj(e.x,e.y,e.f.boss?80:44);txt('!',a[0],a[1],28,'#ff6a55')}}
  if(mode==='play'&&h.hp<hpMax()-.5&&h.down<=0){const a=pj(h.x,h.y,62);bar(a[0],a[1],38,h.hp/hpMax(),'#ff8fae',5)}
  if(h.down>0&&mode==='play'){const a=pj(h.x,h.y,26);for(let i=0;i<3;i++){const t=T*5+i*TAU/3;txt('★',a[0]+Math.cos(t)*18,a[1]-10+Math.sin(t)*6,14,'#ffc93c')}}
  if(mode==='play'&&h.fix&&T%.35<.18){const a=pj(h.x,h.y,66);txt('Tap tap tap',a[0],a[1],13,'#ffe27a')}
  for(const p of pops){const a=pj(p.x,p.y,p.h);X.globalAlpha=Math.min(1,p.t*2);txt(p.s,clamp(a[0],p.s==='BIG SWEEP'?92:62,W-(p.s==='BIG SWEEP'?92:62)),a[1],p.s==='BIG SWEEP'?30:17,p.s==='BIG SWEEP'?'#ffe27a':'#fff')}X.globalAlpha=1;
  if(md('rain')&&(mode==='play'||mode==='prep'||mode==='boon')&&!calm){X.strokeStyle='rgba(205,232,255,.4)';X.lineWidth=1.300;X.beginPath();for(let i=0;i<46;i++){const x=(i*83.700+T*-90)%W,y=(i*131.300+T*(620+i*4))%H,xx=x<0?x+W:x;X.moveTo(xx,y);X.lineTo(xx-3,y+15)}X.stroke()}
  if(mode==='play'&&G.breach>.02){const g=X.createLinearGradient(0,H,0,H*.45);g.addColorStop(0,`rgba(226,40,25,${.25+G.breach*.45})`);g.addColorStop(1,'rgba(226,40,25,0)');X.fillStyle=g;X.fillRect(0,0,W,H)}
  if(G.hint&&mode==='play'){const t=T%2/2,x=W/2+Math.sin(t*TAU)*46,y=H*.8;X.globalAlpha=.9;X.strokeStyle='#fff';X.lineWidth=3;X.beginPath();X.arc(W/2,y,46,0,TAU);X.stroke();X.fillStyle='#fff';X.beginPath();X.arc(x,y,18,0,TAU);X.fill();X.globalAlpha=1;txt('Drag to move',W/2,y-62,22)}
  if(joy&&mode==='play'){X.strokeStyle='#ffffff99';X.lineWidth=3;X.beginPath();X.arc(joy.x,joy.y,36,0,TAU);X.stroke();const d=Math.hypot(joy.dx,joy.dy)||1,m=Math.min(36,d);X.fillStyle='#ffffffd0';X.beginPath();X.arc(joy.x+joy.dx/d*m,joy.y+joy.dy/d*m,16,0,TAU);X.fill()}}
