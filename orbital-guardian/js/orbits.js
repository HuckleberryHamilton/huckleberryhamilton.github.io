/* Orbital Guardian · orbits.js
   Load order 3. Orbit maths shared by the sim, the 3D track, the map and the flight computer (planIntercept),
   platform and module 3D models, the selection visuals, the particle system, and beams/flashes/explosions. */
/* ================= orbit maths (sim, 3D track, map and planner all share these) ================= */
const RK=()=>S.linkOn?1.25:1,halfR=rf=>.8*Math.acos(R/rf)*(S.linkOn?1.15:1),omegaO=(rf,trim)=>.55*Math.pow(14/rf,1.5)*(1+.3*trim),comF=pos=>1+4*IMW.dot(pos.clone().normalize());
const spdOf=p=>HULLS[p.hull].spd;
function orbitXYZ(rf,inc,node,th){const cn=Math.cos(node),sn=Math.sin(node),ci=Math.cos(inc),si=Math.sin(inc),c=Math.cos(th),s=Math.sin(th);return[(cn*c+ci*sn*s)*rf,si*s*rf,(sn*c-ci*cn*s)*rf]}
const orbitPos=(p,th)=>{const a=orbitXYZ(p.rf,p.inc,p.node,th);return V(a[0],a[1],a[2])};
function orbitOf(p,d){const L=d?d.layer:p.layer,rf=LR[L];return{rf,inc:d?d.inc:p.incT,node:p.node,th:p.th,w:omegaO(rf,d?d.trim:p.trim)*spdOf(p)*comF(p.pos)}}
function subAt(o,t){const u=orbitXYZ(1,o.inc,o.node,o.th+o.w*t),a=planet.rotation.y+ROT*t,ca=Math.cos(a),sa=Math.sin(a);return[u[0]*ca-u[2]*sa,u[1],u[0]*sa+u[2]*ca]}
function etaO(o,dir,tmax){const cs=Math.cos(halfR(o.rf));for(let t=0;t<=tmax;t+=.5){const s=subAt(o,t);if(s[0]*dir.x+s[1]*dir.y+s[2]*dir.z>cs)return t}return null}
const armed=(q,h)=>q.kind!=='arr'&&(q.slots.includes(h.counter)||q.slots.includes('rod'));
const covers=(q,wd)=>q.kind!=='arr'&&wd.dot(q.pos.clone().normalize())>Math.cos(halfR(q.rf));
const draftCost=(p,d)=>Math.abs(d.layer-p.layer)*COST.alt+Math.round(Math.abs(d.inc-p.incT)/TILT_STEP)*COST.tilt+Math.abs(d.trim-p.trim)*COST.spd;
const layerFull=(L,p)=>S.pl.filter(q=>q!==p&&q.layer===L).length>=CAP[L];
function freeLayer(from){for(let k=0;k<5;k++){const l=(from+k)%5;if(S.pl.filter(q=>q.layer===l).length<CAP[l])return l}return -1}
const fleetCap=()=>TIERCAP[S.tier-1]+S.extraCap;
/* flight computer: cheapest burn that puts an armed platform over threat h with 2s to spare */
function planIntercept(h,clean){let best=null;
 for(const p of S.pl){if(!armed(p,h))continue;const fits=p.slots.includes(h.counter);if(clean&&!fits)continue;const f=comF(p.pos),incs=[p.incT];for(let k=0;k<=6;k++)incs.push(k*TILT_STEP);
  for(let dl=-1;dl<=1;dl++){const L=p.layer+dl;if(L<0||L>4||(dl&&layerFull(L,p)))continue;
   for(let tr=-2;tr<=2;tr++)for(const inc of incs){const d={layer:L,inc,trim:tr},cost=draftCost(p,d);if(cost>p.fuel)continue;
    const o={rf:LR[L],inc,node:p.node,th:p.th,w:omegaO(LR[L],tr)*spdOf(p)*f},e=etaO(o,h.c.dir,h.t-2);if(e===null)continue;
    const sc=cost+(fits?0:30)+e*.4;if(!best||sc<best.sc)best={p,d,e,cost,sc,fits}}}}
 return best}
/* ================= platform models (local frame: +y forward along orbit, +z toward planet, -z = top) ================= */
const MATS={hull:new THREE.MeshPhongMaterial({color:0xc9d3e8,shininess:50,specular:0x445566}),dark:new THREE.MeshPhongMaterial({color:0x3a465e,shininess:30,specular:0x223344}),panel:new THREE.MeshPhongMaterial({color:0x1d4f9c,emissive:0x05173a,shininess:90,specular:0x88aaff}),gold:new THREE.MeshPhongMaterial({color:0xd9a441,emissive:0x2a1800,shininess:70,specular:0x997733}),glowC:new THREE.MeshBasicMaterial({color:0x8affd0}),hot:new THREE.MeshBasicMaterial({color:0xff6040})};
const MM=(c,e)=>new THREE.MeshPhongMaterial({color:c,emissive:e||0,shininess:40});
const box=(w,h,d,m)=>new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m),cyl=(r,h,m,s)=>new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,s||8),m);
const at=(o,x,y,z)=>{o.position.set(x,y,z);return o};
const tube=(r,h,m,z,x,y)=>{const c=cyl(r,h,m);c.rotation.x=Math.PI/2;c.position.set(x||0,y||0,z);return c};
const HGLOW={picket:0x7fd0ff,sentinel:0x5cd8ff,carrier:0x8affd0,bastion:0xffd27a,array:0xffc060};
function hullModel(k){const g=new THREE.Group(),bm=MATS.hull.clone();let body,sk=[],span=2;
 const panels=(x,w,d,m)=>{for(const sg of[-1,1]){const p=box(w,d,.05,m||MATS.panel);p.position.x=sg*x;g.add(p)}g.add(box(2*x-w,.06,.05,MATS.dark));span=x+w/2};
 if(k==='picket'){body=box(.4,1.1,.3,bm);const nose=new THREE.Mesh(new THREE.ConeGeometry(.2,.45,6),bm);nose.position.y=.77;g.add(nose,box(.9,.28,.04,MATS.dark));panels(.75,.6,.35);sk=[V(0,.05,-.24)];const e=glow(0x7fd0ff,.9,.9);e.position.y=-.62;g.add(e)}
 else if(k==='sentinel'){body=box(.9,.9,.55,bm);panels(1.35,1.7,.65);const an=tube(.02,.6,MATS.dark,-.5,.32,.32);g.add(an);sk=[V(.24,-.1,-.33),V(-.24,-.1,-.33)]}
 else if(k==='carrier'){body=box(.95,2.1,.55,bm);g.add(at(box(.42,.5,.32,MATS.dark),0,-.65,-.42));const m=box(.62,.05,.32,MATS.glowC);m.position.y=1.06;g.add(m);for(const sg of[-1,1]){const st=box(.03,1.6,.12,MATS.gold);st.position.x=sg*.49;g.add(st)}panels(1.35,1.1,.5);sk=[V(0,.35,-.36)];for(const sg of[-1,1]){const e=glow(0x8affd0,.8,.9);e.position.set(sg*.25,-1.12,0);g.add(e)}}
 else if(k==='bastion'){body=new THREE.Mesh(new THREE.SphereGeometry(.52,20,14),bm);g.add(new THREE.Mesh(new THREE.TorusGeometry(1.2,.12,10,40),MATS.dark),box(2.4,.08,.08,MATS.dark),box(.08,2.4,.08,MATS.dark));for(let i=0;i<4;i++){const a=i/4*TAU+Math.PI/4,m=box(.26,.26,.22,MATS.gold);m.position.set(Math.cos(a)*1.2,Math.sin(a)*1.2,0);g.add(m)}panels(2.15,1.2,.62);sk=[V(0,0,-.56),V(.62,.4,-.2),V(-.62,.4,-.2)]}
 else{body=box(.8,.8,.5,bm);const d=new THREE.Mesh(new THREE.ConeGeometry(.78,.34,24,1,true),new THREE.MeshPhongMaterial({color:0xffe9a8,side:THREE.DoubleSide,shininess:80}));d.rotation.x=-Math.PI/2;d.position.z=.42;g.add(d,tube(.03,.5,MATS.dark,.45));panels(1.3,1.2,.5,MATS.gold)}
 g.add(body);const gl=glow(HGLOW[k],2.8,.5);g.add(gl);
 const lights=[];for(const[sg,col]of[[-1,0xff3030],[1,0x30ff60]]){const l=glow(col,.55,1);l.position.x=sg*span;g.add(l);lights.push(l)}
 g.scale.setScalar(k==='picket'?.8:k==='bastion'?.9:.85);return{g,body,sk,gl,lights}}
function modModel(s){const g=new THREE.Group(),col=MODS[s].col,m=MATS.dark,a=MM(col,col&0x3f3f3f);
 switch(s){
 case'rod':g.add(box(.4,.3,.14,m));for(let i=0;i<3;i++){g.add(tube(.045,.48,m,-.3,(i-1)*.12));const t=new THREE.Mesh(new THREE.SphereGeometry(.05,6,4),a);t.position.set((i-1)*.12,0,-.55);g.add(t)}break;
 case'split':g.add(tube(.17,.1,m,-.05),tube(.04,.5,a,-.32,.07),tube(.04,.5,a,-.32,-.07));break;
 case'pd':{g.add(new THREE.Mesh(new THREE.SphereGeometry(.17,10,8),m));const b=new THREE.Group();for(let i=0;i<4;i++)b.add(tube(.025,.42,a,0,Math.cos(i/4*TAU)*.05,Math.sin(i/4*TAU)*.05));b.position.z=-.3;b.userData.spinZ=1;g.add(b);break}
 case'emp':{const t=new THREE.Mesh(new THREE.TorusGeometry(.2,.05,6,16),a);t.position.z=-.16;const c=new THREE.Mesh(new THREE.SphereGeometry(.09,8,6),new THREE.MeshBasicMaterial({color:0xd8fff0}));c.position.z=-.16;g.add(tube(.03,.14,m,-.07),t,c);break}
 case'storm':{const d=new THREE.Mesh(new THREE.ConeGeometry(.28,.2,16,1,true),MM(col,0x203060));d.material.side=THREE.DoubleSide;d.rotation.x=Math.PI/2;d.position.z=-.22;g.add(tube(.03,.2,m,-.1),d);break}
 case'missile':{g.add(at(box(.42,.32,.24,m),0,0,-.12));for(let i=0;i<4;i++)g.add(tube(.055,.04,MATS.hot,-.25,(i%2-.5)*.2,(Math.floor(i/2)-.5)*.15));break}
 case'lance':{g.add(tube(.07,.9,m,-.45));const t=new THREE.Mesh(new THREE.SphereGeometry(.09,8,6),new THREE.MeshBasicMaterial({color:col}));t.position.z=-.92;g.add(t);break}
 case'drone':{g.add(at(box(.44,.36,.22,m),0,0,-.11));const o=box(.3,.02,.12,MATS.glowC);o.position.set(0,.18,-.11);g.add(o);break}
 case'defl':g.add(tube(.03,.2,m,-.1));for(const ry of[0,Math.PI/2]){const t=new THREE.Mesh(new THREE.TorusGeometry(.26,.035,6,20),a);t.position.z=-.3;t.rotation.y=ry;t.userData.spin=1;g.add(t)}break;
 case'purge':g.add(box(.3,.3,.1,m),tube(.2,.12,a,-.12));{const k=new THREE.Mesh(new THREE.TorusGeometry(.2,.04,6,18),new THREE.MeshBasicMaterial({color:0xf4ffc0}));k.position.z=-.2;g.add(k)}break;
 case'heal':g.add(tube(.03,.3,m,-.15));for(let i=0;i<5;i++){const l=new THREE.Mesh(new THREE.SphereGeometry(.09,6,5),MM(col,0x2a6a1a)),an=i/5*TAU;l.position.set(Math.cos(an)*.16,Math.sin(an)*.16,-.32);g.add(l)}break;
 case'link':{g.add(tube(.03,.45,m,-.22));const r=new THREE.Mesh(new THREE.TorusGeometry(.14,.025,6,16),a);r.position.z=-.3;const t=new THREE.Mesh(new THREE.OctahedronGeometry(.1),MM(col,0x806010));t.position.z=-.5;t.userData.spin=1;g.add(r,t);break}}
 return g}
function buildMods(p){if(p.modG)p.obj.remove(p.modG);const g=new THREE.Group();p.slots.forEach((s,i)=>{const m=modModel(s);if(p.sk[i])m.position.copy(p.sk[i]);g.add(m)});p.modG=g;p.obj.add(g)}
const _m4=new THREE.Matrix4(),_x=V(0,0,0),_y=V(0,0,0),_z=V(0,0,0),_t=V(0,0,0);
function orientPlat(p){const a=orbitXYZ(p.rf,p.inc,p.node,p.th+.01);_z.copy(p.pos).negate().normalize();_y.set(a[0]-p.pos.x,a[1]-p.pos.y,a[2]-p.pos.z);_y.addScaledVector(_z,-_y.dot(_z)).normalize();_x.crossVectors(_y,_z);_m4.makeBasis(_x,_y,_z);p.obj.quaternion.setFromRotationMatrix(_m4)}
const droneCap=p=>(HULLS[p.hull].hangar||0)+2*p.slots.filter(s=>s==='drone').length;
function addPlat(hk,layer,inc){const H=HULLS[hk],p={id:S.nid++,hull:hk,kind:hk==='array'?'arr':'wpn',layer,rf:LR[layer],th:rnd(0,TAU),inc:inc??Math.round(rnd(0,6))*TILT_STEP,incT:0,node:rnd(0,TAU),trim:0,hp:H.hp,fuel:100,slots:H.def.slice(),cd:H.def.map(()=>0),draft:null,drones:[],droneT:1};p.incT=p.inc;
 const m=hullModel(hk);Object.assign(p,{obj:m.g,body:m.body,sk:m.sk,gl:m.gl,lights:m.lights});scene.add(m.g);buildMods(p);p.pos=orbitPos(p,p.th);m.g.position.copy(p.pos);orientPlat(p);S.pl.push(p);S.sel=p;return p}
/* ================= selection visuals ================= */
function mkLine(n,col,parent,opts){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));if(opts&&opts.vc)g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*3),3));
 const l=new THREE.Line(g,new THREE.LineBasicMaterial({color:opts&&opts.vc?0xffffff:col,vertexColors:!!(opts&&opts.vc),transparent:true,opacity:opts&&opts.op||1,blending:THREE.AdditiveBlending,depthWrite:false}));l.frustumCulled=false;(parent||scene).add(l);return l}
const ring=mkLine(97,0x5cd8ff,null,{op:.35}),ghostRing=mkLine(97,0xffa24a,null,{op:.75}),foot=mkLine(65,0x5cd8ff,null,{op:.9}),tether=mkLine(2,0x5cd8ff,null,{op:.35});
const TRK=160,trackLine=mkLine(TRK+1,0,planet,{vc:1}),draftLine=mkLine(TRK+1,0,planet,{vc:1});
const tickGeo=new THREE.BufferGeometry();tickGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(16*3),3));const ticks=new THREE.Points(tickGeo,new THREE.PointsMaterial({color:0xbff6ff,size:5,sizeAttenuation:false}));ticks.frustumCulled=false;planet.add(ticks);
const rangeGlow=new THREE.Mesh(new THREE.SphereGeometry(1,40,24),new THREE.ShaderMaterial({uniforms:{c:{value:new THREE.Color(0x5cd8ff)}},transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,
 vertexShader:'varying vec3 n;varying vec3 v;void main(){n=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);v=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
 fragmentShader:'uniform vec3 c;varying vec3 n;varying vec3 v;void main(){float f=pow(1.-abs(dot(n,v)),3.);gl_FragColor=vec4(c*(f*.09+.002),1.);}'}));scene.add(rangeGlow);
const linkGeo=new THREE.BufferGeometry();linkGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(300*3),3));const linkLines=new THREE.LineSegments(linkGeo,new THREE.LineBasicMaterial({color:0xffd24a,transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false}));linkLines.frustumCulled=false;scene.add(linkLines);
const comMark=new THREE.Mesh(new THREE.OctahedronGeometry(.4),new THREE.MeshBasicMaterial({color:0xffd24a}));scene.add(comMark);
function fillTrack(line,o,T,c0){const pa=line.geometry.attributes.position.array,ca=line.geometry.attributes.color.array,y0=planet.rotation.y;
 for(let i=0;i<=TRK;i++){const t=i/TRK*T,u=orbitXYZ(1,o.inc,o.node,o.th+o.w*t),a=y0+ROT*t,c=Math.cos(a),s=Math.sin(a),k=i*3,f=Math.pow(1-i/TRK,1.3);
  pa[k]=(u[0]*c-u[2]*s)*R*1.045;pa[k+1]=u[1]*R*1.045;pa[k+2]=(u[0]*s+u[2]*c)*R*1.045;ca[k]=c0[0]*f;ca[k+1]=c0[1]*f;ca[k+2]=c0[2]*f}
 line.geometry.attributes.position.needsUpdate=line.geometry.attributes.color.needsUpdate=true}
const lapT=o=>Math.min(60,TAU/Math.abs(o.w)*1.1);
function updTrack(){const p=S.sel,ok=!!p;trackLine.visible=ticks.visible=ok;draftLine.visible=!!(ok&&p.draft);if(!ok)return;
 const o=orbitOf(p),T=lapT(o);fillTrack(trackLine,o,T,[.36,.85,1]);
 const ta=tickGeo.attributes.position.array;let n=0;for(let t=5;t<T&&n<16;t+=5,n++){const s=subAt(o,t);ta[n*3]=s[0]*R*1.05;ta[n*3+1]=s[1]*R*1.05;ta[n*3+2]=s[2]*R*1.05}
 tickGeo.setDrawRange(0,n);tickGeo.attributes.position.needsUpdate=true;
 if(p.draft){const od=orbitOf(p,p.draft);fillTrack(draftLine,od,lapT(od),[1,.6,.22])}}
/* ================= particles (one GPU buffer: sparks, smoke, trails, tracers) ================= */
const PMAX=5000,pP=new Float32Array(PMAX*3),pC=new Float32Array(PMAX*3),pS=new Float32Array(PMAX),pV=new Float32Array(PMAX*3),pL=new Float32Array(PMAX),pM=new Float32Array(PMAX),pB=new Float32Array(PMAX*3),pS0=new Float32Array(PMAX),pD=new Float32Array(PMAX);let pN=0;
const pGeo=new THREE.BufferGeometry();pGeo.setAttribute('position',new THREE.BufferAttribute(pP,3));pGeo.setAttribute('color',new THREE.BufferAttribute(pC,3));pGeo.setAttribute('size',new THREE.BufferAttribute(pS,1));
const pts=new THREE.Points(pGeo,new THREE.ShaderMaterial({uniforms:{map:{value:GLOW},pr:{value:PR}},vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
 vertexShader:'attribute float size;uniform float pr;varying vec3 vC;void main(){vC=color;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=size*pr*(380./max(1.,-mv.z));gl_Position=projectionMatrix*mv;}',
 fragmentShader:'uniform sampler2D map;varying vec3 vC;void main(){float a=texture2D(map,gl_PointCoord).a;gl_FragColor=vec4(vC*a,1.);}'}));pts.frustumCulled=false;scene.add(pts);
function part(x,y,z,vx,vy,vz,life,r,g,b,size,drag){const i=pN,k=i*3;pN=(pN+1)%PMAX;pP[k]=x;pP[k+1]=y;pP[k+2]=z;pV[k]=vx;pV[k+1]=vy;pV[k+2]=vz;pB[k]=r;pB[k+1]=g;pB[k+2]=b;pL[i]=pM[i]=life;pS0[i]=size;pD[i]=drag||0}
function partUpdate(dt){if(dt<=0)return;for(let i=0;i<PMAX;i++){if(pL[i]<=0)continue;pL[i]-=dt;const k=i*3;if(pL[i]<=0){pS[i]=0;continue}const dr=Math.max(0,1-pD[i]*dt);pV[k]*=dr;pV[k+1]*=dr;pV[k+2]*=dr;pP[k]+=pV[k]*dt;pP[k+1]+=pV[k+1]*dt;pP[k+2]+=pV[k+2]*dt;const f=pL[i]/pM[i];pC[k]=pB[k]*f;pC[k+1]=pB[k+1]*f;pC[k+2]=pB[k+2]*f;pS[i]=pS0[i]*(.45+.55*f)}
 pGeo.attributes.position.needsUpdate=pGeo.attributes.color.needsUpdate=pGeo.attributes.size.needsUpdate=true}
function burst(p,c,n,spd,life,size,drag){for(let i=0;i<n;i++){const d=rndDir(),s=spd*rnd(.25,1);part(p.x,p.y,p.z,d.x*s,d.y*s,d.z*s,life*rnd(.6,1.25),c[0],c[1],c[2],size*rnd(.7,1.3),drag??1.6)}}
function puff(p,c,size,life,v,jit){const j=jit??.3;part(p.x+rnd(-.05,.05),p.y+rnd(-.05,.05),p.z+rnd(-.05,.05),(v?v.x:0)+rnd(-j,j),(v?v.y:0)+rnd(-j,j),(v?v.z:0)+rnd(-j,j),life,c[0],c[1],c[2],size,1)}
function tracer(a,b,c){const d=b.clone().sub(a),L=d.length()||1,v=d.multiplyScalar(90/L);part(a.x,a.y,a.z,v.x,v.y,v.z,L/90,c[0],c[1],c[2],.55,0);part(a.x,a.y,a.z,0,0,0,.08,1,.9,.6,.9,0)}
/* ================= beams, flashes, shockwaves, explosions ================= */
const beamGeo=new THREE.CylinderGeometry(1,1,1,6,1,true);
function addBeam(a,b,col,t,w){const d=b.clone().sub(a),L=d.length();if(L<.01)return;const m=new THREE.Mesh(beamGeo,new THREE.MeshBasicMaterial({color:col,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());const W=w||.05;m.scale.set(W,L,W);scene.add(m);S.beams.push({m,t,T:t,W})}
function addFx(pos,m,col){const s=glow(col,1,1);s.position.copy(pos);scene.add(s);S.fx.push({s,r:.3,m:m*2.2})}
function addShock(pos,col,m){const n=pos.clone().normalize(),k=new THREE.Mesh(new THREE.RingGeometry(.75,1,48),new THREE.MeshBasicMaterial({color:col,transparent:true,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));k.position.copy(n).multiplyScalar(R*1.05);k.quaternion.setFromUnitVectors(V(0,0,1),n);scene.add(k);S.fx.push({s:k,r:.3,m})}
function explode(pos,col,sc){const c=new THREE.Color(col);addFx(pos,sc*1.5,col);burst(pos,[c.r,c.g,c.b],Math.round(12*sc)+2,5*sc,.7,.6*Math.sqrt(sc));burst(pos,[1,.95,.85],Math.round(4*sc)+1,7*sc,.25,.5);burst(pos,[.3,.26,.24],Math.round(5*sc),1.4*sc,1.5,1.2*Math.sqrt(sc),.9)}
