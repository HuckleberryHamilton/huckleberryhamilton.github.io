/* Promoted outward: scene, simulation, input, HUD and screens. Words and upgrade tables live in index.html. */
{
const $=id=>document.getElementById(id),T=THREE,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),D=Math.PI/180;
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],clamp=(v,a,b)=>v<a?a:v>b?b:v;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const dirOf=(y,p)=>V(Math.sin(y*D)*Math.cos(p*D),Math.sin(p*D),-Math.cos(y*D)*Math.cos(p*D));
const yawOf=v=>Math.atan2(v.x,-v.z)/D,pitchOf=v=>Math.atan2(v.y,Math.hypot(v.x,v.z))/D,wrap=a=>((a+180)%360+360)%360-180;
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{v===null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const opt=Object.assign({snd:true,flip:false,sens:1},store.get('po-opt')||{});

/* ---------- renderer ---------- */
let ren;try{ren=new T.WebGLRenderer({canvas:$('view'),antialias:true,powerPreference:'high-performance'})}catch(e){$('best').textContent='This browser can\u2019t show 3D graphics right now. Try closing other tabs, or another browser.';$('start').disabled=true;throw e}
let dpr=Math.min(devicePixelRatio||1,2),W=1,H=1,hfov=46;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.1,7000);cam.rotation.order='YXZ';scene.add(cam);
const sunDir=dirOf(-48,34),sun=new T.DirectionalLight(0xfff0d8,1.25),amb=new T.HemisphereLight(0x8899cc,0x332233,.55);
sun.position.copy(sunDir);scene.add(sun,amb);
const hud=$('hud'),g=hud.getContext('2d'),dash=$('dash'),q2=dash.getContext('2d');let FL=null;
function size(){W=innerWidth;H=innerHeight;ren.setPixelRatio(dpr);ren.setSize(W,H,false);const a=W/H;
  cam.aspect=a;cam.fov=a<1?Math.min(82,2*Math.atan(Math.tan(24*D)/a)/D):56;hfov=2*Math.atan(Math.tan(cam.fov*D/2)*a)/D;cam.updateProjectionMatrix();
  const r=Math.min(devicePixelRatio||1,2);hud.width=dash.width=W*r;hud.height=dash.height=H*r;g.setTransform(r,0,0,r,0,0);q2.setTransform(r,0,0,r,0,0);FL=POFrame.size(W,H,r);placeKit();const gx0=GX;GX=a<.8?.62:1;{/* lift the barrels clear of the base when the base sits high */const row=FL.baseTop-H*.05,ndc=1-2*row/H,z=6;GY=Math.max(0,ndc*Math.tan(cam.fov*D/2)*z+1.38)}if(GX!==gx0&&run)makeGun(run.w);pm.uniforms.k.value=H*dpr/(2*Math.tan(cam.fov*D/2))}

/* ---------- textures and geometry helpers ---------- */
function tex(n,f){const c=document.createElement('canvas');c.width=c.height=n;f(c.getContext('2d'),n);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
const panel=tex(256,(c,n)=>{c.fillStyle='#fff';c.fillRect(0,0,n,n);for(let i=0;i<46;i++){const x=(rnd(8)|0)*32,y=(rnd(8)|0)*32,w=32*(1+rnd(3)|0),h=32*(1+rnd(2)|0);c.fillStyle=`rgba(20,12,40,${rnd(.02,.16)})`;c.fillRect(x,y,w,h);c.strokeStyle='rgba(20,10,40,.4)';c.strokeRect(x+.5,y+.5,w,h)}
  for(let i=0;i<60;i++){c.fillStyle='rgba(20,10,40,.4)';c.fillRect(rnd(n),rnd(n),rnd(2,9),2)}});
const lights=tex(256,(c,n)=>{c.fillStyle='#000';c.fillRect(0,0,n,n);for(let y=12;y<n;y+=22)for(let x=6;x<n;x+=9)if(Math.random()<.3){c.fillStyle=pick(['#ffd890','#ffe9bd','#ffb765','#a8e8ff']);c.fillRect(x,y,4,5)}});
class Kit{constructor(s=16){this.s=s;this.p=[];this.n=[];this.u=[];this.c=[]}
  add(geo,col,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){let q=geo.index?geo.toNonIndexed():geo.clone();q.applyMatrix4(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(sx,sy,sz)));q.computeVertexNormals();
    const P=q.attributes.position.array,N=q.attributes.normal.array,c=new T.Color(col);for(let i=0;i<P.length;i+=3){this.p.push(P[i],P[i+1],P[i+2]);this.n.push(N[i],N[i+1],N[i+2]);this.c.push(c.r,c.g,c.b);
      const a=Math.abs(N[i]),b=Math.abs(N[i+1]),d=Math.abs(N[i+2]);a>b&&a>d?this.u.push(P[i+2]/this.s,P[i+1]/this.s):b>d?this.u.push(P[i]/this.s,P[i+2]/this.s):this.u.push(P[i]/this.s,P[i+1]/this.s)}return this}
  box(w,h,d,col,...r){return this.add(new T.BoxGeometry(w,h,d),col,...r)}
  cyl(a,b,h,s,col,...r){return this.add(new T.CylinderGeometry(a,b,h,s),col,...r)}
  geo(){const q=new T.BufferGeometry();for(const[k,a,n]of[['position',this.p,3],['normal',this.n,3],['uv',this.u,2],['color',this.c,3]])q.setAttribute(k,new T.Float32BufferAttribute(a,n));return q}}
const mShip=new T.MeshLambertMaterial({vertexColors:true,map:panel}),mHull=new T.MeshLambertMaterial({vertexColors:true,map:panel,emissiveMap:lights,emissive:0xffffff});
mHull.onBeforeCompile=s=>{/* windows on walls only, never on decks */s.vertexShader='varying float vUp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvUp=abs(normal.y);');s.fragmentShader='varying float vUp;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=step(vUp,.6);')};
const HX=Math.PI/2;
const GEO={
 fighter:new Kit(8).add(new T.ConeGeometry(1.7,13,6),'#6b3fa0',0,0,-1.5,-HX).box(15,.7,4.5,'#4a2a78',0,0,2).box(1,6,4,'#e2483a',7.2,0,1.5).box(1,6,4,'#e2483a',-7.2,0,1.5).box(2,1.6,3,'#ffb03a',0,1.3,0).cyl(1.5,1.9,2.5,8,'#2a1a3c',0,0,6,HX).geo(),
 shuttle:new Kit(8).box(6,5,14,'#f2c230',0,0,0).box(6.2,5.2,1.4,'#2a2430',0,0,-3).box(6.2,5.2,1.4,'#2a2430',0,0,0).add(new T.CylinderGeometry(1.6,3.6,5,4),'#f5efe0',0,0,-9,-HX,HX/2).box(18,.8,5,'#f5efe0',0,-1.5,3).box(.8,6,4,'#d9553a',0,4,5).cyl(1.6,2,3,8,'#444',-2.4,0,8,HX).cyl(1.6,2,3,8,'#444',2.4,0,8,HX).geo(),
 liner:new Kit(14).box(16,12,74,'#f2ece0',0,0,0).box(16.4,3,74.4,'#c8412c',0,-2,0).box(10,7,42,'#f8f4ea',0,9,5).box(6,5,18,'#e3a32e',0,14,10).add(new T.CylinderGeometry(3,10,20,6),'#f2ece0',0,0,-46,-HX).cyl(4,5,8,10,'#39405a',-5,0,40,HX).cyl(4,5,8,10,'#39405a',5,0,40,HX).box(2,16,10,'#c8412c',0,18,22).geo(),
 raider:new Kit(10).box(9,9,34,'#46324f',0,0,0).box(26,4,12,'#6b2f4e',0,0,6).box(5,12,9,'#e2483a',12,0,8).box(5,12,9,'#e2483a',-12,0,8).add(new T.ConeGeometry(6,16,5),'#5d4468',0,0,-24,-HX).box(4,8,8,'#ffb03a',0,7,2).cyl(3,4,5,8,'#221a2c',0,0,19,HX).geo(),
 torp:new Kit(4).cyl(.9,1.1,7,7,'#d8d0c0',0,0,0,HX).add(new T.ConeGeometry(.95,2.6,7),'#ff4a2a',0,0,-4.6,-HX).box(4,.3,2,'#ff4a2a',0,0,3).box(.3,4,2,'#ff4a2a',0,0,3).geo(),
 leech:new Kit(4).add(new T.SphereGeometry(2.4,7,5),'#b8e04a',0,0,0,0,0,0,1,.7,1.5).box(.4,.4,6,'#ff8fd0',1.2,-.4,4.5,.2,.2).box(.4,.4,7,'#ff8fd0',-1.2,-.4,4.8,.1,-.2).box(.4,.4,5,'#ff8fd0',0,.8,4.3,-.2).geo(),
 drifter:new Kit(8).add(new T.SphereGeometry(8,10,6,0,6.283,0,1.7),'#3fd0c0',0,0,0).add(new T.SphereGeometry(4,7,6),'#ff5fb0',0,.5,0).box(.8,18,.8,'#8ff0e0',4,-9,2,.1,0,.12).box(.8,22,.8,'#8ff0e0',-3,-11,3,-.1,0,-.1).box(.8,17,.8,'#8ff0e0',0,-9,-5,.12).box(.8,20,.8,'#8ff0e0',-5,-10,-2,0,0,-.15).geo(),
 hulk:new Kit(12).box(20,16,40,'#6b6a66',0,0,0,.1).box(14,12,26,'#7d5a42',4,6,-24,.3,.4).box(30,2,10,'#4d4c4a',-8,2,14,0,.3,.4).cyl(6,6,18,8,'#5a5450',-6,-4,24,HX,.4).geo(),
 whale:new Kit(20).add(new T.SphereGeometry(20,14,10),'#4a6fa8',0,0,0,0,0,0,1,.8,2.6).add(new T.ConeGeometry(10,46,8),'#3f5f94',0,0,66,HX).box(46,2,14,'#6f92c4',0,0,88,0,0,0).box(44,2,16,'#6f92c4',0,-5,-8,0,0,.0).add(new T.SphereGeometry(17,12,8),'#d6dfe8',0,-5,-10,0,0,0,1,.72,2.2).geo()};
const ROCK=[0,1,2,3].map(s=>{const q=new T.IcosahedronGeometry(1,2),P=q.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),k=1+.2*Math.sin(x*3.1+s*2)+.16*Math.sin(y*4.3+s*5+x*2)+.13*Math.sin(z*5.7+s+y*3);P.setXYZ(i,x*k*(1+s*.06),y*k,z*k*(1.15-s*.05))}q.computeVertexNormals();return q});
const mRock=['#b98a66','#9c7f8f','#c9a06a','#8a8794'].map(c=>new T.MeshLambertMaterial({color:c})),mIce=new T.MeshLambertMaterial({color:'#c8f0ff',emissive:'#2a6a88'});

/* ---------- sky ---------- */
const NOISE=`float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.03+7.;a*=.5;}return s;}`;
const skyRT=new T.WebGLRenderTarget(2048,1024,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,wrapS:T.RepeatWrapping}),skyMat=new T.ShaderMaterial({uniforms:{a:{value:new T.Color},b:{value:new T.Color},c:{value:new T.Color},d:{value:1},s:{value:0}},depthTest:false,
 vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`precision highp float;varying vec2 u;uniform vec3 a,b,c;uniform float d,s;${NOISE}
 void main(){float y=u.x*6.28318,p=(u.y-.5)*3.14159;vec3 r=vec3(sin(y)*cos(p),sin(p),-cos(y)*cos(p));float w=fbm(r*2.2+s);float q=fbm(r*2.6+w*2.4+s*2.);float f=fbm(r*7.+q*3.);
 float m=smoothstep(.34,.78,q)*d;vec3 k=a*(.55+.45*smoothstep(-.3,.6,r.y))*.75;k=mix(k,b*.85,m*.85);k=mix(k,c,smoothstep(.56,.8,q+f*.16)*d*.72);k*=1.-.55*smoothstep(.5,.72,f)*m;k+=(h(r*900.)-.5)*.014;gl_FragColor=vec4(k,1.);}`});
const skyScene=new T.Scene(),skyCam=new T.OrthographicCamera(-1,1,1,-1,0,1);skyScene.add(new T.Mesh(new T.PlaneGeometry(2,2),skyMat));
const sky=new T.Mesh(new T.SphereGeometry(6000,48,24),new T.ShaderMaterial({uniforms:{t:{value:skyRT.texture}},side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 r;void main(){r=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 r;uniform sampler2D t;void main(){vec3 d=normalize(r);float y=atan(d.x,-d.z)/6.28318;gl_FragColor=texture2D(t,vec2(y<0.?y+1.:y,asin(clamp(d.y,-1.,1.))/3.14159+.5),-8.);}'}));sky.renderOrder=-10;scene.add(sky);
let stars=null,world=null,planet=null,spin=null;
function makeStars(n){if(stars){scene.remove(stars);stars.geometry.dispose();stars.material.dispose()}const p=[],c=[],s=[];for(let i=0;i<n;i++){const v=V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize().multiplyScalar(5200);p.push(v.x,v.y,v.z);const b=rnd(.35,1),q=new T.Color(pick(['#ffffff','#ffe6c0','#c8dcff','#ffd0c0'])).multiplyScalar(b);c.push(q.r,q.g,q.b);s.push(Math.random()<.05?rnd(3.4,5):rnd(1.1,2.5))}
  const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(p,3));q.setAttribute('color',new T.Float32BufferAttribute(c,3));q.setAttribute('s',new T.Float32BufferAttribute(s,1));
  stars=new T.Points(q,new T.ShaderMaterial({uniforms:{k:{value:dpr}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:'attribute float s;attribute vec3 color;varying vec3 c;uniform float k;void main(){c=color;gl_PointSize=s*k;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c,smoothstep(1.,.2,d));}'}));stars.renderOrder=-9;stars.frustumCulled=false;scene.add(stars)}
function makePlanet(o){if(planet){scene.remove(planet);planet.traverse(o=>{if(o.geometry){o.geometry.dispose();o.material.dispose()}});planet=null}if(!o)return;planet=new T.Group();const R=4000*Math.sin(o.r*D),col=x=>({value:new T.Color(x)});
  const m=new T.Mesh(new T.SphereGeometry(R,64,40),new T.ShaderMaterial({uniforms:{a:col(o.a),b:col(o.b),c:col(o.c),s:{value:sunDir},city:{value:o.city?1:0},R:{value:R}},
   vertexShader:'varying vec3 n,l,w;void main(){n=normalize(normal);l=position;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
   fragmentShader:`precision highp float;varying vec3 n,l,w;uniform vec3 a,b,c,s;uniform float city,R;${NOISE}
   void main(){vec3 q=normalize(l);vec3 N=normalize(n);float f=fbm(q*vec3(3.,5.,3.)+3.);float g2=fbm(q*9.+f*2.);float land=smoothstep(.48,.54,f*.75+g2*.25);vec3 k=mix(a*(.7+g2*.6),b*(.6+g2*.7),land);float cl=smoothstep(.52,.72,fbm(q*vec3(4.,9.,4.)+g2+9.));k=mix(k,vec3(1.),cl*.6);
   float d=dot(N,s);float lit=smoothstep(-.12,.5,d);vec3 e=normalize(-w);float rim=pow(1.-max(dot(N,e),0.),3.);k=k*(lit*1.05+.05);k+=c*rim*(lit*.95+.12);
   float cy=step(.62,n3(q*130.))*smoothstep(.45,.6,n3(q*15.))*land*city;k+=vec3(1.,.75,.38)*cy*(1.-lit)*1.2;gl_FragColor=vec4(k,1.);}`}));planet.add(m);
  if(o.ring){const r=new T.Mesh(new T.RingGeometry(R*1.35,R*2.1,90,1),new T.ShaderMaterial({uniforms:{c:col(o.b),a:{value:R*1.35},b:{value:R*2.1}},side:T.DoubleSide,transparent:true,depthWrite:false,vertexShader:'varying float d;void main(){d=length(position.xy);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float d;uniform vec3 c;uniform float a,b;void main(){float t=(d-a)/(b-a);float s=.45+.4*sin(t*38.)*sin(t*11.+1.);gl_FragColor=vec4(c,s*smoothstep(0.,.05,t)*smoothstep(1.,.92,t)*.8);}'}));r.rotation.set(1.25,.35,0);planet.add(r)}
  planet.position.copy(dirOf(o.y,o.p).multiplyScalar(4000));scene.add(planet)}

/* ---------- the place you are defending: named sections, each with its own mesh and distance fields ---------- */
const HOLE=10.5;/* damage that breaches a section */
let secs=[],guns=[],self=null,dock=null;const mBurnt=new T.MeshLambertMaterial({vertexColors:true,map:panel,color:'#5a4a48'}),L3=V();
class Sec{constructor(n){this.n=n;this.kit=new Kit(16);this.parts=[];this.dmg=0;this.said={}}
  part(k,a,b,c,col,x,y,z,rx=0,ry=0,rz=0,solid=1){const q=k==='box'?new T.BoxGeometry(a,b,c):k==='ball'?new T.SphereGeometry(a,16,11):k==='ring'?new T.TorusGeometry(a,b,8,72):k==='cone'?new T.ConeGeometry(a,b,8):new T.CylinderGeometry(a,b,c,12);this.kit.add(q,col,x,y,z,rx,ry,rz);
    if(solid)this.parts.push({k:k==='cyl'||k==='cone'?'box':k,a:k==='cyl'?Math.max(a,b)*.88:k==='cone'?a*.6:k==='box'?a/2:a,b:k==='cyl'?c/2:k==='cone'?b/2:k==='box'?b/2:b,c:k==='cyl'?Math.max(a,b)*.88:k==='cone'?a*.6:c/2,m:new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(1,1,1)).invert()});return this}
  done(mat=mHull){const q=this.kit.geo();q.computeBoundingSphere();this.c=q.boundingSphere.center;this.R=q.boundingSphere.radius;this.m=new T.Mesh(q,mat);world.add(this.m);secs.push(this);return this}}
function field(p,skip){/* distance from p to the nearest section */let d=1e9,sec=null;for(const s of secs){if(s===skip||p.distanceTo(s.c)-s.R>d)continue;for(const q of s.parts){L3.copy(p).applyMatrix4(q.m);let v;
    if(q.k==='box'){const x=Math.abs(L3.x)-q.a,y=Math.abs(L3.y)-q.b,z=Math.abs(L3.z)-q.c;v=Math.hypot(Math.max(x,0),Math.max(y,0),Math.max(z,0))+Math.min(Math.max(x,y,z),0)}else if(q.k==='ball')v=L3.length()-q.a;else v=Math.hypot(Math.hypot(L3.x,L3.y)-q.a,L3.z)-q.b;
    if(v<d){d=v;sec=s}}}field.s=sec;return d}
const RP=V();function ray(from,dir,skip,max=170){/* first section along a line, or null */let t=2;for(let i=0;i<40&&t<max;i++){RP.copy(from).addScaledVector(dir,t);const d=field(RP,skip);if(d<.4)return field.s;t+=Math.max(d,.5)}return null}
const half=()=>run&&run.juno?90:HALF[run?run.post:0],inSec=y=>Math.abs(wrap(y))<=half();
function makeWorld(P,seed){if(world){scene.remove(world);world.traverse(o=>o.geometry&&o.geometry.dispose())}world=new T.Group();spin=null;secs=[];guns=[];dock=null;const pal=P.paint,[a,b,c]=pal,i0=seed-1;let sd=seed*97+13;const r=(x,y)=>{sd=(sd*16807)%2147483647;return x+(sd/2147483647)*(y-x)};
  const ship=P.build==='ship'||P.build==='cruiser'||P.build==='breaker',H0=HALF[i0];
  self=new Sec(ME[i0]);self.part('cyl',4.2,6.5,3,b,0,-4.6,0);if(ship)self.part('box',P.build==='ship'?36:P.build==='cruiser'?24:16,12,P.build==='breaker'?34:42,a,0,-14.5,2).part('box',(P.build==='ship'?36:P.build==='cruiser'?24:16)+1,3,(P.build==='breaker'?34:42)+.4,b,0,-13,2);else self.part('cyl',14,18,5,a,0,-9,0).part('cyl',7,11,40,c,0,-31,0);self.pt=V(0,-2,0);self.yaw=0;self.done();
  for(const[n,k,yw,ds,w,h,d,top,ci,fl]of SECTIONS[i0]){const s=new Sec(n),q=dirOf(yw,0).multiplyScalar(ds),ry=-yw*D,col=pal[ci],alt=pal[(ci+1)%3],low=Math.abs(wrap(yw))<H0+8;s.yaw=yw;s.food=fl==='food';s.pt=V(q.x,top,q.z);
    if(k==='box'){s.part('box',w,h,d,col,q.x,top-h/2,q.z,0,ry);s.part('box',w+.6,Math.min(3,h*.2),d+.6,alt,q.x,top-Math.min(4,h*.45),q.z,0,ry);
      const nt=ship?2:3;for(let i=0;i<nt;i++){const bw=w*r(.2,.4),bh=low?r(1,2.4):r(3,h*.35),bd=d*r(.2,.45),ox=r(-.3,.3)*w,oz=r(-.3,.3)*d,X=q.x+ox*Math.cos(ry)+oz*Math.sin(ry),Z=q.z-ox*Math.sin(ry)+oz*Math.cos(ry);if(fl!=='dock')s.part('box',bw,bh,bd,pal[r(0,3)|0],X,top+bh/2,Z,0,ry);if(!low&&i===0)s.part('cyl',.25,.4,14,a,X,top+bh+6,Z)}
      if(fl==='dock'){s.part('box',w*.7,.5,d*.7,'#f2c230',q.x,top+.2,q.z,0,ry);s.part('box',w*.5,.6,d*.5,'#2a2430',q.x,top+.25,q.z,0,ry);dock=s}
      if(P.build==='ship'&&low&&yw===0)for(const x of[-1,1])for(const z of[-.3,.25])s.part('cyl',2.4,3,2.2,c,q.x+x*w*.34,top+1,q.z+z*d).part('cyl',.4,.5,8,a,q.x+x*w*.34,top+1.6,q.z+z*d-4,HX-.06,0,0,0)}
    else if(k==='ball'){s.part('ball',w,0,0,col,q.x,top,q.z);s.part('cyl',w*1.05,w*1.05,2,alt,q.x,top,q.z);s.part('cyl',w*.3,w*.5,24,c,q.x,top-w-8,q.z);s.pt.y=top+w*.8}
    else if(k==='ring'){s.part('ring',w,h,0,col,0,top,0,HX-.3,0,.25);s.part('ring',w,h*.36,0,alt,0,top+h*1.05,0,HX-.3,0,.25);s.pt=V(0,top+w*Math.sin(.3),w*Math.cos(.3));s.yaw=180}
    else{s.part('ball',w*.6,0,0,col,q.x,top,q.z);const g2=new Kit(6).add(new T.ConeGeometry(7,20,8),'#c9c2b0',0,0,0,-HX);for(let i=0;i<9;i++)g2.box(2,4,3,'#e0a02c',Math.sin(i*2.1)*(6-i*.55),Math.cos(i*2.1)*(6-i*.55),7-i*1.7,0,0,-i*2.1);spin=new T.Mesh(g2.geo(),mShip);spin.position.set(q.x,top,q.z-6);world.add(spin)}
    if(k!=='ring'&&!ship)s.part('box',4,3,Math.max(4,ds-14),c,q.x*.56,-17,q.z*.56,0,ry);else if(k==='box'&&Math.abs(wrap(yw))>20&&Math.abs(yw)<170)s.part('box',5,3,Math.max(4,ds-8),b,q.x*.5,-13.5,q.z*.5,0,ry);
    s.done();if(run&&run.sec&&run.sec[n]){s.dmg=run.sec[n];if(s.dmg>=HOLE)s.m.material=mBurnt}}
  for(const[n,yw,ds,top]of run&&run.juno&&i0===7?[JUNO]:GUNS[i0]){const s=new Sec(n),q=dirOf(yw,0).multiplyScalar(ds);s.yaw=yw;s.gun=1;s.pt=V(q.x,top,q.z);s.part('cyl',2.2,3.6,top+20,a,q.x,(top-20)/2-2.5,q.z).part('cyl',4,3,2,b,q.x,top-2.4,q.z).part('ball',2.6,0,0,'#9fc8d8',q.x,top,q.z);s.done();
    const bk=new Kit(3).box(1.3,1.2,3.4,'#d9553a',0,0,-1.6).cyl(.22,.28,7,8,'#3a3444',-.7,0,-5,HX).cyl(.22,.28,7,8,'#3a3444',.7,0,-5,HX),m=new T.Mesh(bk.geo(),mShip);m.position.copy(s.pt);m.position.y+=.6;world.add(m);guns.push({n,y:yw,s,m,p:m.position.clone(),dir:dirOf(yw,15),cool:rnd(1),think:rnd(.5),tg:null,mark:null,quiet:0})}
  mHull.emissiveIntensity=P.ly>5000?.35:.9;
  const dm=new T.MeshLambertMaterial({color:c}),ribs=new Kit(8);for(let i=0;i<6;i++)ribs.add(new T.TorusGeometry(3.5,.028,5,26,1.02*HX),'#fff',0,-.9,0,0,i*Math.PI/3,0,1,1.06,1);
  ribs.add(new T.TorusGeometry(3.5,.05,6,48),'#fff',0,-1.05,0,HX).add(new T.TorusGeometry(1.3,.035,5,32),'#fff',0,2.5,0,HX);world.add(new T.Mesh(ribs.geo(),dm));scene.add(world)}

/* ---------- gun you can see change ---------- */
const gun=new T.Group();cam.add(gun);let tips=[V()],recoil=0,GX=1,GY=0;
function makeGun(w){gun.children.slice().forEach(m=>{gun.remove(m);m.geometry.dispose()});const k=new Kit(1.2),n=Math.min(w.rounds,4),len=clamp(2.2+w.speed/260,2.6,5.4),fat=clamp(.075+w.dmg/260,.09,.2);tips=[];
  for(const s of[-1,1]){const x=s*GX;k.box(.42,.4,1.5,'#d9553a',x*1.2,-1.44,-2.4).box(.46,.12,1,'#f2ece0',x*1.2,-1.26,-2.4);for(let i=0;i<n;i++){const ox=(i%2-.5)*(n>1?.24:0),oy=n>2?((i>>1)-.5)*.24:0;k.cyl(fat*.8,fat,len,10,w.pierce?'#8ff0e0':'#4d4658',x*1.2+ox,-1.38+oy,-2.6-len/2,HX).cyl(fat*1.35,fat*1.35,.28,10,w.flak?'#f2c230':'#2a2434',x*1.2+ox,-1.38+oy,-2.6-len,HX)}
    if(w.missiles)k.box(.62,.42,1.3,'#8a7a5a',s*(1.2*GX+.75),-1.25,-2.6).box(.2,.2,.1,'#ff4a2a',s*(1.2*GX+.62),-1.2,-3.28).box(.2,.2,.1,'#ff4a2a',s*(1.2*GX+.88),-1.2,-3.28);
    tips.push(V(x*1.2,-1.38,-2.8-len))}
  gun.add(new T.Mesh(k.geo(),mShip));gun.position.y=0}

/* ---------- particles, tracers, rings ---------- */
const PN=1500,pp=new Float32Array(PN*3),pc=new Float32Array(PN*3),ps=new Float32Array(PN),pv=new Float32Array(PN*3),pl=new Float32Array(PN),pL=new Float32Array(PN),pS=new Float32Array(PN),pC=new Float32Array(PN*3);let pi=0;
const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pp,3));pg.setAttribute('color',new T.BufferAttribute(pc,3));pg.setAttribute('s',new T.BufferAttribute(ps,1));
const pm=new T.ShaderMaterial({uniforms:{k:{value:600}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:'attribute float s;attribute vec3 color;varying vec3 c;uniform float k;void main(){c=color;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=min(s*k/max(-m.z,1.),420.);gl_Position=projectionMatrix*m;}',fragmentShader:'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=max(1.-d,0.);gl_FragColor=vec4(c*a*(.6+a),1.);}'});
const points=new T.Points(pg,pm);points.frustumCulled=false;scene.add(points);
const tc=new T.Color();
function puff(x,y,z,vx,vy,vz,life,sz,col){const i=pi,j=i*3;pi=(pi+1)%PN;pp[j]=x;pp[j+1]=y;pp[j+2]=z;pv[j]=vx;pv[j+1]=vy;pv[j+2]=vz;pl[i]=pL[i]=life;pS[i]=sz;tc.set(col);pC[j]=tc.r;pC[j+1]=tc.g;pC[j+2]=tc.b}
function boom(p,r,cols,n=26){puff(p.x,p.y,p.z,0,0,0,.22,r*7,'#fff0d0');puff(p.x,p.y,p.z,0,0,0,.5,r*4.5,cols[0]);for(let i=0;i<n;i++){const v=V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize().multiplyScalar(rnd(.4,1)*r*3.4+4);puff(p.x,p.y,p.z,v.x,v.y,v.z,rnd(.35,1.1),rnd(.25,.9)*r*.7,pick(cols))}ring(p,r)}
const rings=[...Array(10)].map(()=>{const m=new T.Mesh(new T.RingGeometry(.86,1,40),new T.MeshBasicMaterial({color:'#ffd9a0',transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));m.visible=false;scene.add(m);return m});let ri=0;
function ring(p,r){const m=rings[ri++%10];m.position.copy(p);m.visible=true;m.userData={t:0,r}}
const tracer=(n,col)=>{const q=new T.BoxGeometry(1,1,1),m=new T.InstancedMesh(q,new T.MeshBasicMaterial({color:col,transparent:true,blending:T.AdditiveBlending,depthWrite:false}),n);m.frustumCulled=false;m.count=0;scene.add(m);return m};
const tMine=tracer(220,'#ffe08a'),tBeam=tracer(120,'#8ffff0'),tFoe=tracer(90,'#ff5a3c'),tAlly=tracer(120,'#ffc9a0');
const M=new T.Matrix4,Q=new T.Quaternion,Z=V(0,0,1),S=V(),A=V(),B=V(),C=V();
function drawT(m,list,wd,len){let i=0;for(const b of list){if(i>=m.instanceMatrix.count)break;A.copy(b.v).normalize();Q.setFromUnitVectors(Z,A);const l=Math.min(len,b.d===undefined?len:b.d*.6+.5),k=wd*clamp(b.p.length()/70,.08,1);/* thin at the muzzle */M.compose(B.copy(b.p).addScaledVector(A,-l/2),Q,S.set(k,k,l));m.setMatrixAt(i++,M)}m.count=i;m.instanceMatrix.needsUpdate=true}

/* ---------- sound ---------- */
let ac=null,mg,nb,hum;
function audio(){if(!opt.snd)return;try{if(!ac){ac=new(window.AudioContext||webkitAudioContext)();mg=ac.createGain();mg.gain.value=.5;const c=ac.createDynamicsCompressor();mg.connect(c).connect(ac.destination);nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  hum=ac.createGain();hum.gain.value=.05;for(const f of[46,69.3]){const o=ac.createOscillator();o.type='triangle';o.frequency.value=f;o.connect(hum);o.start()}hum.connect(mg)}ac.resume()}catch(e){ac=null}}
const on=()=>ac&&opt.snd;
function tone(f0,f1,t,v,type='square',dl=0){if(!on())return;const o=ac.createOscillator(),q=ac.createGain(),n=ac.currentTime+dl;o.type=type;o.frequency.setValueAtTime(f0,n);o.frequency.exponentialRampToValueAtTime(Math.max(f1,20),n+t);q.gain.setValueAtTime(v,n);q.gain.exponentialRampToValueAtTime(.001,n+t);o.connect(q).connect(mg);o.start(n);o.stop(n+t)}
function hiss(f,t,v,q0=1){if(!on())return;const s=ac.createBufferSource(),q=ac.createGain(),b=ac.createBiquadFilter(),n=ac.currentTime;s.buffer=nb;b.type='lowpass';b.Q.value=q0;b.frequency.setValueAtTime(f,n);b.frequency.exponentialRampToValueAtTime(60,n+t);q.gain.setValueAtTime(v,n);q.gain.exponentialRampToValueAtTime(.001,n+t);s.connect(b).connect(q).connect(mg);s.start(n,Math.random()*.4);s.stop(n+t)}

/* ---------- radio ---------- */
let rq=[],rt=0;
function radio(who,msg,cls='',front){if(front)rq.unshift([who,msg,cls,time+7]);else if(rq.length<6)rq.push([who,msg,cls,1e9])}
function showRadio([who,msg,cls]){const li=document.createElement('li'),b=document.createElement('b');li.className=cls;b.textContent=who+':';li.append(b,msg);const u=$('radio');u.append(li);[...u.children].slice(0,-2).forEach(e=>e.classList.add('old'));while(u.children.length>4)u.firstChild.remove();li.age=0;hiss(3200,.09,.12,6);tone(1250,900,.05,.03)}

/* ---------- state ---------- */
let mode='title',run=null,ents=[],shots=[],foe=[],ally=[],rockets=[],labels=[],looking=null,yaw=0,pitch=8,vy=0,vp=0,shake=0,cool=0,queued=0,mark=0,friendMark=0,hurt=0,side=0,shotNo=0,time=0,st=null,callout=null,cracks=[],msgN=0;
const P=()=>POSTS[run.post],fresh=()=>({v:1,post:0,watch:0,here:0,w:NEWGUN(),hull:100,merit:0,sec:{},tot:{kills:0,shots:0,hits:0,coll:0},taken:{}});
const maxHull=()=>P().hull+run.w.plate;
const fmt=(y,p)=>{const f=v=>(v<0?'\u2212':'+')+Math.abs(Math.round(v));return f(y)+', '+f(p)};
const paintSky=()=>{ren.setRenderTarget(skyRT);ren.render(skyScene,skyCam);ren.setRenderTarget(null)};
$('view').addEventListener('webglcontextrestored',()=>setTimeout(paintSky,50));
function setPlace(i){const p=POSTS[i];skyMat.uniforms.a.value.set(p.sky[0]);skyMat.uniforms.b.value.set(p.sky[1]);skyMat.uniforms.c.value.set(p.sky[2]);skyMat.uniforms.d.value=p.dens;skyMat.uniforms.s.value=i*3.7+1.3;paintSky();
  makeStars(p.stars);makePlanet(p.planet);makeWorld(p,i+1);amb.color.set(p.sky[1]).lerp(new T.Color('#ffffff'),.35+.055*i);amb.intensity=.62-.025*i;sun.intensity=1.25-.07*i}

/* ---------- things in the sky ---------- */
const hp=n=>n*(1+.08*run.post+(run.post===7?.05*run.here:0));
function put(type,geo,mat,o){const m=new T.Mesh(geo,mat);scene.add(m);const e=Object.assign({type,m,p:V(),v:V(),r:7,hp:10,side:'h',t:rnd(9),hit:0,dmg:5,worth:1},o);e.max=e.hp;if(e.scale)m.scale.setScalar(e.scale);m.position.copy(e.p);ents.push(e);return e}
function target(p){/* what this would hit coming from here: usually the section under its own bearing */const y=yawOf(p);if(Math.random()<.1)return self;let best=self,bs=-1;for(const s of secs){if(s===self)continue;const w=Math.exp(-Math.abs(wrap(s.yaw-y))/24)*rnd(.3,1)*(s.gun?.6:1);if(w>bs){bs=w;best=s}}return best}
function aimAt(p,sp,off=5,sec=target(p)){return V(rnd(-off,off),rnd(-1,2),rnd(-off,off)).add(sec.pt).sub(p).normalize().multiplyScalar(sp)}
function rock(p,z,v){const r=[4.5,8,13][z],e=put('stroid',pick(ROCK),pick(mRock),{p,r,scale:r,hp:hp([9,22,48][z]),z,dmg:[3,6,11][z],spin:V(rnd(-1,1),rnd(-1,1),rnd(-1,1))});e.v=v||aimAt(p,rnd(23,30)+run.post*.6);return e}
function fighter(p,friend){return put('fighter',GEO.fighter,mShip,{p,r:7.5,hp:hp(18),sp:rnd(58,68)+run.post*1.5,friend,v:aimAt(p,50),gun:rnd(1,2),face:1,ph:rnd(6)})}
const EV={
 storm(y,p){const n=4+Math.round(run.post*.4+rnd(1.5));for(let i=0;i<n;i++)later(i*rnd(.7,1.3),()=>rock(dirOf(y+rnd(-13,13),clamp(p+rnd(-8,14),3,76)).multiplyScalar(rnd(430,520)),Math.random()<.5?0:Math.random()<.72?1:2))},
 comet(y,p){const q=dirOf(y,p).multiplyScalar(620);put('comet',ROCK[1],mIce,{p:q,r:9,scale:8,hp:hp(30),dmg:13,v:aimAt(q,76+run.post,8),spin:V(2,1,0)})},
 escort(y,p){const s=dirOf(y,Math.max(p,14)).multiplyScalar(500),f=put('shuttle',GEO.shuttle,mShip,{p:s,r:8.5,hp:60,side:'f',v:V(0,4,0).add((dock||self).pt).sub(s).normalize().multiplyScalar(33),face:1});const n=Math.min(1+Math.ceil(run.post*.45),4);for(let i=0;i<n;i++)fighter(s.clone().multiplyScalar(1.12+i*.05).add(V(rnd(-30,30),rnd(-5,30),rnd(-30,30))),f)},
 raid(y,p){const n=2+Math.round(run.post*.25);for(let i=0;i<n;i++)fighter(dirOf(y+rnd(-9,9),p+rnd(-5,8)).multiplyScalar(rnd(480,560)))},
 raider(y,p){put('raider',GEO.raider,mShip,{p:dirOf(y,p).multiplyScalar(560),r:15,hp:hp(120),dmg:0,gun:4,face:1,worth:2,ang:y,pit:clamp(p,8,45),dir:pick([-1,1])})},
 leech(y,p){const n=4+(run.post>>1);for(let i=0;i<n;i++)later(i*.35,()=>{const q=dirOf(y+rnd(-6,6),p+rnd(-5,5)).multiplyScalar(460);put('leech',GEO.leech,mShip,{p:q,sec:target(q),r:4.5,scale:1.5,hp:hp(7),dmg:2,sp:46,face:1,ph:i})})},
 drifter(y,p){const n=1+(run.post>6?1:0);for(let i=0;i<n;i++)put('drifter',GEO.drifter,mShip,{sec:target(dirOf(y+i*16,0)),p:dirOf(y+i*16,clamp(p,12,60)).multiplyScalar(440),r:10,hp:hp(56),dmg:10,sp:19,worth:2})},
 hulk(y,p){const q=dirOf(y,p).multiplyScalar(520);put('hulk',GEO.hulk,mShip,{p:q,r:22,hp:hp(170),dmg:18,v:aimAt(q,14,5),spin:V(.2,.12,.07),worth:2})},
 liner(y,p){const a=dirOf(y,p).multiplyScalar(rnd(330,430)),d=pick([-1,1]),t=V(Math.cos(y*D),0,Math.sin(y*D)).multiplyScalar(d);a.addScaledVector(t,-230);put('liner',GEO.liner,mShip,{p:a,r:20,long:42,hp:150,side:'n',v:t.multiplyScalar(17),face:1,ttl:30})},
 whale(y,p){const a=dirOf(y,clamp(p,15,50)).multiplyScalar(420),t=V(Math.cos(y*D),.06,Math.sin(y*D)).multiplyScalar(pick([-1,1]));a.addScaledVector(t,-260);put('whale',GEO.whale,mShip,{p:a,r:26,long:60,hp:1e6,side:'n',v:t.multiplyScalar(14),face:1,ttl:38})}};
let todo=[];const later=(t,f)=>todo.push([time+t,f]);
function torpedo(e){const p=e.p.clone(),sec=target(p),t=put('torp',GEO.torp,mShip,{p,sec,r:4.5,scale:1.4,hp:hp(8),dmg:7,sp:42,face:1,ph:rnd(6)});t.v=aimAt(p,42,5,sec)}
function remove(e){scene.remove(e.m);e.dead=1}
function call(kind,y,p){const cls=kind==='liner'||kind==='whale'?'ok':'hot';radio(VOICE[run.post],SAY[kind](fmt(y,p)),cls,1);callout={y,p,t:7,ok:cls==='ok'}}
function spawn(kind,y,p,quiet){y=wrap(y);EV[kind](y,p);if(!quiet)call(kind,y,p)}

function kill(e,by){if(e.dead)return;remove(e);
  const c={stroid:['#ffb46a','#c98a5a','#ffe0b0'],comet:['#9fe8ff','#ffffff','#5ab8e0'],leech:['#c8f05a','#ff8fd0'],drifter:['#5ff0e0','#ff5fb0']}[e.type]||['#ff9a3c','#ff5a2a','#ffe08a'];boom(e.p,e.r,c,e.r>12?44:22);const d=e.p.length();hiss(700,.5,clamp(90/d,.08,.5));tone(130,38,.35,clamp(60/d,.05,.3),'sine');
  if(e.side==='h'){const mine=inSec(yawOf(e.p));if(by===1)mine?st.kills+=e.worth:st.help+=e.worth;else if(by){if(mine)st.called++;if(e.mark===by||by.quiet<time){by.quiet=time+rnd(14,26);radio(by.n,pick(GUNNER.kill),'ok')}}if(e.type==='stroid'&&e.z>0&&d>45){const n=e.z===2?3:2;for(let i=0;i<n;i++){const s=rock(e.p.clone().add(V(rnd(-6,6),rnd(-6,6),rnd(-6,6))),e.z-1);s.v.multiplyScalar(1.05).add(V(rnd(-7,7),rnd(-5,7),rnd(-7,7)));s.child=1}}}
  else{if(by===1)st.coll+=3;else st.lost++;radio(VOICE[run.post],pick(LOST),'hot',1)}}
function damage(e,d,grp,by=1){if(e.dead)return;e.hit=.12;
  if(e.side!=='h'){e.hp-=d*run.w.iff*(e.side==='f'?.8:1);friendMark=.5;if(!grp||!grp.f){if(grp)grp.f=1;st.coll++;if(e.type==='whale')st.whale=1;tone(190,120,.25,.16,'sawtooth');if(msgN++%2===0)radio(VOICE[run.post],e.type==='whale'?'It felt that. Please don\u2019t do that.':pick(OUCH),'hot',1)}if(e.hp<=0)kill(e,1);return}
  e.hp-=d;if(by===1)mark=.16;if(e.type==='drifter'&&e.hp>0){boom(e.p,3,['#5ff0e0'],8);const n=dirOf(yawOf(e.p)+rnd(8,16)*pick([-1,1]),clamp(pitchOf(e.p)+rnd(-8,8),8,65)).multiplyScalar(e.p.length());e.p.copy(n)}
  if(e.hp<=0){kill(e,by);if(by===1)mark=.3}else if(by===1)tone(900,500,.05,.05)}
const CREW=[2,2,2,1,1,1,1,1];let lost={},live=null;
function tally(){/* what the breached sections are costing you right now */lost={};for(const s of secs)if(s.dmg>=HOLE&&ROLE[s.n]&&!s.gun)lost[ROLE[s.n]]=(lost[ROLE[s.n]]||0)+1;live={...run.w};if(lost.power)live.rate*=.75;if(lost.ammo)live.dmg*=.8;if(lost.food)live.spread=live.spread*1.7+.3}
function say(sec,k){/* a section answers for itself, not too often */if((sec.said[k]||-9)>time-(k==='b'?0:7)||(k!=='b'&&k!=='s'&&(say.t||0)>time))return;sec.said[k]=time;say.t=time+3.2;const l=sec.gun?{s:GUNNER.shot,f:GUNNER.hit,h:GUNNER.hit,b:GUNNER.hit}:LINES[sec.n]||{},a=l[k]&&(k==='b'||sec.gun||Math.random()<.65)?l[k]:LINES._[k];radio(sec.n,pick(a).replace('{me}',ME[run.post]),'hot',1)}
const CRACK=[.82,.64,.48,.33,.2,.1];/* hull fractions where the dome glass gives a little more */
function strike(sec,d,p,k){/* k: h something landed, f gunfire, s you did it */d*=.75;const mine=sec===self||inSec(sec.yaw),near=sec===self?1:clamp(38/sec.pt.length(),.15,.7);run.hull-=d*(mine||k==='s'?1:.4);if(mine&&k!=='s')st.taken+=d;
  if(k==='h'){boom(p,6+d*.5,['#ffb46a','#ff5a2a','#ffe0a0'],26);hiss(500,.7,.6*near);tone(75,28,.6,.5*near,'sine')}else{puff(p.x,p.y,p.z,0,0,0,.25,8,'#ff9a50');hiss(900,.15,.25*near)}
  shake=Math.max(shake,Math.min(1,(.2+d/12)*near*(k==='h'?1:.4)));if(sec===self)hurt=Math.min(1,.35+d/15);
  const was=sec.dmg<HOLE;sec.dmg+=d*1.5;if(sec!==self&&was&&sec.dmg>=HOLE){sec.m.material=mBurnt;if(!sec.gun)st.holes++;boom(sec.pt,11,['#ff9a3c','#ffe08a','#ff5a2a'],40);say(sec,'b');label(sec,sec.gun?'Hit hard':'Breached');const had=lost[ROLE[sec.n]];tally();if(!sec.gun&&!had&&ROLE[sec.n])later(3,()=>radio(VOICE[run.post],LOSS[ROLE[sec.n]][2],'hot',1))}else if(sec!==self){say(sec,k);const weak=!sec.gun&&was&&sec.dmg>=6;if(k!=='f'||weak)label(sec,weak?'Won\u2019t take much more':sec.n)}
  if(sec===self&&k!=='s'&&d>=2){POFrame.hit(d);tone(2600,1700,.09,.07,'triangle');hiss(6000,.35,.22,3)}
  while(st.cr<CRACK.length&&run.hull<maxHull()*CRACK[st.cr]){st.cr++;POFrame.fault();tone(1900,1300,.14,.05,'triangle',.05);hiss(4500,.5,.12,2)}
  if(run.hull<maxHull()*.35&&!st.warned){st.warned=1;radio(VOICE[run.post],'Hull is going. We need the next one stopped.','hot',1)}
  if(run.hull<=0){run.hull=0;lose()}}
function label(sec,txt){labels=labels.filter(l=>l.sec!==sec);labels.push({sec,txt,t:3.5})}

/* ---------- the other gunners ---------- */
const sees=(g0,e)=>{const d=B.copy(e.p).sub(g0.p);return!ray(g0.p,d.normalize().clone(),g0.s)};
function stepGuns(dt){const f=run.juno?1.1:1-.06*run.post,hf=(360-2*half())/Math.max(1,guns.length)/2;
  for(const o of guns){o.think-=dt;o.cool-=dt;if(o.mark&&(o.mark.dead||(o.mt-=dt)<0)){if(!o.mark.dead){radio(o.n,pick(GUNNER.lost));o.mark.mark=null}o.mark=null}
    if(o.think<0||(o.tg&&o.tg.dead)){o.think=rnd(.35,.6);o.tg=o.mark&&sees(o,o.mark)?o.mark:null;if(!o.tg){const l=ents.filter(e=>e.side==='h'&&!e.dead&&Math.abs(wrap(yawOf(e.p)-o.y))<=hf+5&&e.p.length()<460).sort((a,b)=>a.p.length()/Math.max(8,a.v.length())-b.p.length()/Math.max(8,b.v.length()));for(const e of l.slice(0,4))if(sees(o,e)){o.tg=e;break}}}
    if(o.tg){const s=300,q=o.tg.p.clone().sub(o.p),v=o.tg.v,a=v.dot(v)-s*s,b=2*q.dot(v),c=q.dot(q),t=(-b-Math.sqrt(Math.max(0,b*b-4*a*c)))/(2*a);A.copy(q).addScaledVector(v,clamp(t,0,4)).normalize();const an=o.dir.angleTo(A);o.dir.lerp(A,Math.min(1,dt*1.5/Math.max(an,.02))).normalize();
      if(an<.03&&o.cool<0){o.cool=rnd(.36,.52)/f;const n=lost.food?.03:.018,v2=o.dir.clone().add(V(rnd(-n,n),rnd(-n,n),rnd(-n,n))).normalize().multiplyScalar(s),k=o.p.clone().addScaledVector(o.dir,8);ally.push({p:k,v:v2,life:2,d:0,o});puff(k.x,k.y,k.z,0,0,0,.09,5,'#ffd080');if(o.p.length()<60)hiss(1500,.07,.035)}}
    B.copy(o.p).sub(o.dir);o.m.lookAt(B)}
  for(const b of ally){for(const e of ents)if(!e.dead&&e.side==='h'&&segHit(b.p,b.v,dt,e,e.r+1.5)){puff(e.p.x,e.p.y,e.p.z,0,0,0,.15,5,'#ffd080');damage(e,11*(1+.1*run.post),null,b.o);b.life=0;break}b.p.addScaledVector(b.v,dt);b.d+=300*dt;b.life-=dt}ally=ally.filter(b=>b.life>0)}
function ask(e){/* you marked something: can anyone else take it? */if(e.mark)return;tone(660,990,.12,.08,'sine');if(!guns.length){radio('Wren',pick(['There\u2019s nobody else, Admiral. Just you.','Wish I could. You\u2019re the only gun.']),'',1);return}
  const y=yawOf(e.p),l=guns.slice().sort((a,b)=>Math.abs(wrap(a.y-y))-Math.abs(wrap(b.y-y))),can=l.filter(o=>Math.abs(wrap(o.y-y))<125&&sees(o,e)),free=can.find(o=>!o.mark);
  if(free){free.mark=e;free.mt=14;free.think=0;e.mark=free;radio(free.n,pick(GUNNER.yes),'ok',1)}else radio(l[0].n,pick(can.length?GUNNER.busy:GUNNER.no),'',1)}

/* ---------- firing ---------- */
const fwd=V(),aimP=V();
function fire(){const w=live;cool=1/w.rate;queued=0;shotNo++;recoil=1;side^=1;fwd.copy(dirOf(yaw,pitch));aimP.copy(fwd).multiplyScalar(340);const grp={n:w.rounds,hit:0};st.shots++;
  gun.updateWorldMatrix(true,false);const tip=tips[side].clone().add(gun.position).applyMatrix4(cam.matrixWorld);
  for(let i=0;i<w.rounds;i++){const s=w.spread*Math.sqrt(Math.random())*D,a=rnd(6.28),v=aimP.clone().sub(tip).normalize();const x=V(0,1,0).cross(v).normalize(),y=v.clone().cross(x);v.addScaledVector(x,Math.cos(a)*Math.tan(s)).addScaledVector(y,Math.sin(a)*Math.tan(s)).normalize().multiplyScalar(w.speed);shots.push({p:tip.clone(),v,g:grp,life:720/w.speed,pc:w.pierce,seen:null,d:0})}
  puff(tip.x,tip.y,tip.z,fwd.x*8,fwd.y*8,fwd.z*8,.09,2.2,w.pierce?'#8ffff0':'#ffd080');
  if(looking)st.warn=1;const pit=clamp(1.25-w.dmg/70+w.rate/40,.35,1.4);w.pierce?tone(1900*pit,240,.16,.12,'sawtooth'):(tone(520*pit,70,.12,.16),hiss(2400*pit,.1,.2));
  if(w.missiles&&shotNo%w.every===0){const T2=ents.filter(e=>e.side==='h'&&!e.dead).map(e=>[A.copy(e.p).normalize().angleTo(fwd),e]).filter(q=>q[0]<.7).sort((a,b)=>a[0]-b[0]);if(T2.length)for(let i=0;i<w.missiles;i++)rockets.push({p:tips[i%2].clone().setX(i%2?2:-2).add(gun.position).applyMatrix4(cam.matrixWorld),v:fwd.clone().multiplyScalar(80).add(V(rnd(-25,25),rnd(0,30),rnd(-25,25))),e:T2[i%T2.length][1],life:5});hiss(1600,.5,.2)}}
function segHit(p,v,dt,e,r){/* closest approach of the round to the target this step, in the target's frame */
  const dx=e.p.x-p.x,dy=e.p.y-p.y,dz=e.p.z-p.z,ux=(v.x-e.v.x)*dt,uy=(v.y-e.v.y)*dt,uz=(v.z-e.v.z)*dt,uu=ux*ux+uy*uy+uz*uz,t=clamp((dx*ux+dy*uy+dz*uz)/(uu||1),0,1),x=dx-ux*t,y=dy-uy*t,z=dz-uz*t;
  if(e.long){A.copy(e.v).normalize();const q=clamp(-(x*A.x+y*A.y+z*A.z),-e.long,e.long),X=x+A.x*q,Y=y+A.y*q,Zz=z+A.z*q,R=r*.55;return X*X+Y*Y+Zz*Zz<R*R}
  return x*x+y*y+z*z<r*r}
function stepShots(dt){const w=live;
  for(const b of shots){let done=0;for(const e of ents){if(e.dead||(b.seen&&b.seen.includes(e)))continue;const foeE=e.side==='h',pad=foeE?1.2+b.d*.007:0;
      if(foeE&&w.flak&&segHit(b.p,b.v,dt,e,e.r+pad+w.flak*.65)){const at=e.p.clone().add(A.copy(b.p).sub(e.p).normalize().multiplyScalar(e.r*.6));boom(at,w.flak*.45,['#ffd060','#ff8a3a'],9);if(!b.g.hit){b.g.hit=1;st.hits++}damage(e,w.dmg,b.g);for(const o of ents.slice())if(o!==e&&!o.dead&&o.type!=='whale'&&o.p.distanceTo(at)<w.flak+o.r)damage(o,w.dmg*.6,b.g);done=1;break}
      if(segHit(b.p,b.v,dt,e,e.r+pad)){if(foeE&&!b.g.hit){b.g.hit=1;st.hits++}for(let i=0;i<5;i++)puff(e.p.x+rnd(-3,3),e.p.y+rnd(-3,3),e.p.z+rnd(-3,3),rnd(-14,14),rnd(-14,14),rnd(-14,14),.3,2,foeE?'#ffd080':'#ffffff');damage(e,w.dmg,b.g);if(foeE&&b.pc>0){b.pc--;(b.seen=b.seen||[]).push(e)}else{done=1;break}}}
    if(!done&&b.d<175){const n=Math.ceil(w.speed*dt/5);for(let i=1;i<=n;i++){RP.copy(b.p).addScaledVector(b.v,dt*i/n);if(field(RP,self)<.3){const sec=field.s;done=1;if(!b.g.s){b.g.s=1;st.coll++;st.own++;if(sec.food)st.soup=1;strike(sec,1.2,RP.clone(),'s');if(mode!=='play')return}break}}}
    b.p.addScaledVector(b.v,dt);b.d+=w.speed*dt;b.life-=dt;b.x=done||b.life<=0}
  shots=shots.filter(b=>!b.x);
  for(const m of rockets){m.life-=dt;if(m.e.dead){let bd=1e9,n=null;for(const e of ents)if(e.side==='h'&&!e.dead){const d=e.p.distanceTo(m.p);if(d<bd){bd=d;n=e}}if(n)m.e=n;else m.life=0}
    A.copy(m.e.p).sub(m.p);const d=A.length();A.normalize().multiplyScalar(190);m.v.lerp(A,1-Math.exp(-3.4*dt));if(m.p.length()<150&&m.life<4.7&&field(m.p,self)<12)m.v.y+=420*dt;m.p.addScaledVector(m.v,dt);puff(m.p.x,m.p.y,m.p.z,rnd(-2,2),rnd(-2,2),rnd(-2,2),.5,2,'#ff9a50');puff(m.p.x,m.p.y,m.p.z,0,0,0,.05,4,'#ffe0b0');if(d<m.e.r+5&&!m.e.dead){boom(m.p,5,['#ff9a50','#ffe08a'],10);damage(m.e,Math.max(16,live.dmg*1.5),null);m.life=0}}
  rockets=rockets.filter(m=>m.life>0);
  for(const b of foe){b.life-=dt;b.p.addScaledVector(b.v,dt);if(b.life<=0&&b.on&&mode==='play')strike(b.sec,b.dmg,b.p,'f')}foe=foe.filter(b=>b.life>0)}

/* ---------- behaviour ---------- */
function bolt(from,to,dmg,on,sec){const v=to.clone().sub(from),d=v.length();foe.push({p:from.clone(),v:v.normalize().multiplyScalar(210),life:Math.max(.05,(d-3)/210),dmg,on,sec});if(d<300)tone(700,200,.1,.035,'sawtooth')}
function steer(e,to,k,dt){A.copy(to).sub(e.p).normalize().multiplyScalar(e.sp);e.v.lerp(A,1-Math.exp(-k*dt))}
function stepEnts(dt){for(const e of ents.slice()){if(e.dead)continue;e.t+=dt;e.hit-=dt;const d=e.p.length();
  switch(e.type){
   case'fighter':{e.gun-=dt;if(e.friend&&!e.friend.dead){const f=e.friend;C.copy(f.v).normalize();B.copy(f.p).addScaledVector(C,-34).add(V(Math.sin(e.t*1.3+e.ph)*17,Math.cos(e.t*1.7+e.ph)*9+5,Math.sin(e.t+e.ph*2)*17));const q=e.sp;e.sp=clamp(B.distanceTo(e.p)*1.4,30,q);steer(e,B,2.4,dt);e.sp=q;if(e.gun<0&&e.p.distanceTo(f.p)<90){e.gun=1.5;bolt(e.p,f.p,0,0);if(Math.random()<.34){f.hp-=5;f.hit=.12;puff(f.p.x,f.p.y,f.p.z,0,0,0,.2,14,'#ff9a50');if(f.hp<=0)kill(f)}}}
     else{e.friend=null;if(!e.to||(e.out&&e.p.distanceTo(e.to)<50)){e.out=0;e.sec=target(e.p);e.to=e.sec.pt.clone().add(V(rnd(-8,8),rnd(22,34),rnd(-8,8)))}if(!e.out&&e.p.distanceTo(e.to)<62){e.out=1;e.to=dirOf(yawOf(e.p)+rnd(-70,70),rnd(8,50)).multiplyScalar(rnd(300,380))}
       B.copy(e.to);const s=Math.sin(e.t*1.5+e.ph)*26;B.x+=Math.cos(yawOf(e.p)*D)*s;B.z+=Math.sin(yawOf(e.p)*D)*s;B.y+=Math.cos(e.t*1.1+e.ph)*14;steer(e,B,e.out?1.5:1.9,dt);if(e.gun<0&&!e.out&&d<270){e.gun=1.25;bolt(e.p,e.sec.pt.clone().add(V(rnd(-4,4),rnd(-3,1),rnd(-4,4))),1.1+run.post*.07,Math.random()<.4,e.sec)}
       if(st.over>38){e.to=e.p.clone().multiplyScalar(9);e.out=1;if(d>620)remove(e)}}
     if(d<200){const c=field(e.p);if(c<30)e.v.y+=(30-c)*7*dt}
     if(Math.random()<dt*50)puff(e.p.x,e.p.y,e.p.z,-e.v.x*.2,-e.v.y*.2,-e.v.z*.2,.35,3.2,'#ff5a3c');break}
   case'raider':{e.gun-=dt;e.ang+=e.dir*dt*3;const R=Math.max(255,d-dt*38);B.copy(dirOf(e.ang,e.pit+Math.sin(e.t*.4)*4)).multiplyScalar(R);e.v.copy(B).sub(e.p).divideScalar(dt||.016);if(e.gun<0&&d<330){e.gun=7.5;torpedo(e);radio(VOICE[run.post],`Torpedo away, ${fmt(yawOf(e.p),pitchOf(e.p))}.`,'hot',1)}if(st.over>45)e.hp=0,remove(e);break}
   case'torp':case'leech':{B.copy(e.sec.pt);steer(e,B,1.2,dt);const s=e.type==='leech'?30:10;A.set(Math.cos(yawOf(e.p)*D),0,Math.sin(yawOf(e.p)*D)).multiplyScalar(Math.sin(e.t*2.6+e.ph)*s*clamp(d/200,.1,1));e.p.addScaledVector(A,dt);e.p.y+=Math.cos(e.t*2.6+e.ph)*s*clamp(d/200,.1,1)*dt;if(Math.random()<dt*40)puff(e.p.x,e.p.y,e.p.z,0,0,0,.5,e.type==='leech'?2:3,e.type==='leech'?'#a8e04a':'#ff7a3a');break}
   case'drifter':{B.copy(e.sec.pt);steer(e,B,.8,dt);e.p.y+=Math.sin(e.t*1.8)*9*dt;const k=1+.12*Math.sin(e.t*3.4);e.m.scale.set(k,2-k,k);e.m.lookAt(0,e.p.y,0);break}
   case'comet':for(let i=0;i<2;i++)puff(e.p.x+rnd(-4,4),e.p.y+rnd(-4,4),e.p.z+rnd(-4,4),-e.v.x*.25,-e.v.y*.25,-e.v.z*.25,rnd(.6,1.5),rnd(3,8),pick(['#5ab8e0','#bfefff']));break;
   case'shuttle':B.set(0,3,0).add((dock||self).pt).sub(e.p).normalize().multiplyScalar(33);e.age=(e.age||0)+dt;e.v.lerp(B,Math.min(1,dt*2));{const q=e.p.distanceTo((dock||self).pt);if(d<190&&q>42&&e.age<24&&field(e.p,dock||self)<17)e.v.y+=95*dt}if(e.p.distanceTo((dock||self).pt)<13+Math.max(0,e.age-22)*5){remove(e);st.saved++;radio(VOICE[run.post],pick(DOCK),'ok');tone(520,780,.18,.08,'sine');continue}if(Math.random()<dt*50)puff(e.p.x,e.p.y,e.p.z,-e.v.x*.4,-e.v.y*.4,-e.v.z*.4,.5,4,'#6fe0ff');break;
   case'liner':case'whale':e.ttl-=dt;if(e.ttl<0){remove(e);continue}if(e.type==='whale')e.p.y+=Math.sin(e.t*.8)*4*dt}
  if(e.type!=='raider')e.p.addScaledVector(e.v,dt);else e.p.copy(B);
  if(e.side==='h'&&e.spin&&d>60&&e.p.dot(e.v)>0&&field(e.p)>45){remove(e);continue}/* a fragment that has missed us */
  const nd=e.p.length();if(e.p.y<-.17*nd)e.p.y=-.17*nd;
  if(e.side==='h'&&nd<210&&field(e.p)<e.r*(e.type==='fighter'?.3:.75)){const sec=field.s;remove(e);if(sec===self||inSec(sec.yaw))st.leak++;strike(sec,e.dmg||6,e.p,'h');if(mode!=='play')return;continue}
  e.m.position.copy(e.p);if(e.spin){e.m.rotation.x+=e.spin.x*dt*.8;e.m.rotation.y+=e.spin.y*dt*.8;e.m.rotation.z+=e.spin.z*dt*.4}else if(e.face&&e.v.lengthSq()>.01){A.copy(e.p).sub(e.v);e.m.lookAt(A);if(e.type==='fighter')e.m.rotateZ(Math.sin(e.t*1.5+e.ph)*.7)}
 }ents=ents.filter(e=>!e.dead)}

/* ---------- the watch ---------- */
function clearSky(){pl.fill(0);ps.fill(0);rings.forEach(m=>m.visible=false);mark=friendMark=0;ents.forEach(e=>scene.remove(e.m));ents=[];shots=[];foe=[];ally=[];rockets=[];labels=[];say.t=0;todo=[];rq=[];callout=null;$('radio').replaceChildren()}
let snap='';const lunch=()=>secs.some(s=>s.food&&s.dmg>=HOLE)?'Lunch is cancelled. Lunch has left through the hole.':run.juno?'Lunch is picklebutter and jalape\u00f1o sandwiches. Real ones.':P().lunch;
function begin(){run.sec=run.sec||{};run.re=run.re||[];run.lt=run.lt||0;delete run.start;const joins=run.post===7&&run.lt>=LETTERS.length&&run.here>run.jt&&!run.juno;if(joins){run.juno=1;run.jh=run.here}time=0;clearSky();setPlace(run.post);makeGun(run.w);tally();snap=JSON.stringify(run);store.set('po-run',run);POFrame.reset(run.hull/maxHull());held.clear();for(const k in keys)keys[k]=0;firing=queued=rt=0;document.activeElement&&document.activeElement.blur();yaw=0;pitch=10;vy=vp=0;hurt=shake=0;cool=0;
  st={t:0,len:Math.min(72+run.post*3,95),next:run.post||run.watch?4:19,over:0,kills:0,leak:0,shots:0,hits:0,coll:0,own:0,help:0,called:0,soup:0,whale:0,holes:0,next2:run.post||run.watch?7:22,cr:CRACK.filter(f=>run.hull<maxHull()*f).length,saved:0,lost:0,taken:0,chat:run.post||run.watch?11:24,said:[],n:0};time=0;mode='play';screens();msgN=0;
  if(!run.post&&!run.watch){radio('Control','Welcome to turret six, Ensign. Drag to swing the gun, tap to fire.');radio('Control','Put your rounds on the gold ring. It shows where the target will be.');later(9,()=>radio('Control','Your sector is the bright part of the tape. The other turrets have the rest.'));later(25,()=>radio('Turret 40','Juno here, next dome over. Too many? Tap one and I\u2019ll see if I have the angle.'));later(4,()=>{rock(dirOf(5,14).multiplyScalar(300),1,dirOf(5,14).multiplyScalar(-20));rock(dirOf(-9,20).multiplyScalar(340),0,dirOf(-9,20).multiplyScalar(-21))});
    later(17,()=>spawn('storm',-40,15));later(33,()=>radio('Commissary',lunch()));later(40,()=>spawn('escort',28,22));st.next=54}
  else if(joins){radio('Wren','Shuttle docked aft, Admiral. One passenger. One helmet with a plant in it.','ok');radio('Juno','Is this seat taken?','ok');radio('Juno','Watch your front. I\u2019ve got your back.','ok');later(14,()=>radio('Pell',lunch()))}
  else{radio(VOICE[run.post],run.here?pick(['Back in the chair. Watch begins.','New watch. Same sky.','You\u2019re on, gunner.']):`${P().name}. Glad you\u2019re here, ${P().rank}.`);if(!run.here)later(9,()=>radio(run.post===7?'Pell':run.post>3?VOICE[run.post]:'Galley',lunch()))}}
function director(dt){st.t+=dt;for(const q of todo)if(q[0]<=time){q[1]();q[0]=1e9}todo=todo.filter(q=>q[0]<1e8);
  const hostile=ents.reduce((n,e)=>n+(e.side==='h'&&inSec(yawOf(e.p))),0);
  for(const s of secs)if(s.dmg>=HOLE&&!s.gun&&s!==self&&Math.random()<dt*13)puff(s.pt.x+rnd(-5,5),s.pt.y+rnd(-2,1),s.pt.z+rnd(-5,5),rnd(-1,1),rnd(4,9),rnd(-1,1),rnd(.8,1.8),rnd(3,8),pick(['#c2451c','#7a3a24','#ff9a3c']));
  if(guns.length&&st.t<st.len&&(st.next2-=dt)<0&&ents.length<34){const o=pick(guns),hf=(360-2*half())/guns.length/2;const kd=pick(run.post>3?['storm','raid','leech']:run.post?['storm','storm','raid']:['storm']);spawn(kd,o.y+rnd(-hf+12,hf-12),rnd(8,44),1);st.next2=rnd(15,20)/Math.sqrt(guns.length);if(Math.random()<.45)radio(o.n,pick(kd==='storm'?GUNNER.own:GUNNER.own.slice(1)))}
  if(st.t<st.len){st.next-=dt;if(st.next<0&&hostile<8+run.post*.7){const ev=P().ev;let tot=0;for(const k in ev)tot+=k===st.last?ev[k]*.3:ev[k];let x=rnd(tot),k;for(k in ev){x-=k===st.last?ev[k]*.3:ev[k];if(x<=0)break}
      const hf=half()-8,y=clamp(wrap(half()>=180?yaw+rnd(25,120)*pick([-1,1]):rnd(-hf,hf)),-hf,hf);spawn(k,y,rnd(8,run.post<2?34:54));st.last=k;st.n++;st.next=(k==='liner'||k==='whale'?3.5:10.5-run.post*.22)*rnd(.85,1.2)}}
  else{st.over+=dt;if((!hostile&&!todo.length&&!ents.some(e=>e.side==='f'))||st.over>75)return win()/* never hang on a straggler */}
  st.chat-=dt;if(st.chat<0){st.chat=rnd(10,17)+run.post*1.2;const c=(run.juno?CHAT_JUNO.concat(CHAT[7].slice(2)):CHAT[run.post]).filter(q=>!st.said.includes(q));if(c.length&&!rq.length){const q=pick(c);st.said.push(q);radio(...q)}}}

/* ---------- screens ---------- */
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
function screens(){$('title').hidden=mode!=='title';$('sheet').hidden=mode!=='sheet';$('pausebox').hidden=mode!=='pause';$('pause').hidden=mode!=='play';$('radio').hidden=mode!=='play'&&mode!=='pause';if(ac&&hum)hum.gain.value=mode==='play'?.05:.015}
const paper=()=>['#fdfdfb','#eef4fb','#fdf0b8','#fbd9cf','#dfe9e2','#e6dcef','#d9cbb4','#c9b592'][run&&!run.home?run.post:0];
function sheet(html){const hot=mode!=='sheet';mode='sheet';$('form').style.setProperty('--paper',paper());$('form').innerHTML=html;const f=$('form');f.inert=true;clearTimeout(sheet.t);sheet.t=setTimeout(()=>f.inert=false,hot?700:200);screens();$('sheet').scrollTop=0}
const pct=(a,b)=>b?Math.round(a/b*100):0;
function rows(a){return'<dl class="rows">'+a.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')+'</dl>'}
function bank(){const t=run.tot;t.kills+=st.kills;t.shots+=st.shots;t.hits+=st.hits;t.coll+=st.coll;for(const k of['own','help','called','saved','soup','whale','holes'])t[k]=(t[k]||0)+st[k]}
function win(){const acc=st.shots?st.hits/st.shots:0,held=st.kills+st.called*.5,stop=held/((held+st.leak)||1);const holed=secs.filter(s=>s!==self&&!s.gun&&s.dmg>=HOLE).map(s=>s.n);run.sec={};secs.forEach(s=>{if(s!==self&&!s.gun&&s.dmg>5)run.sec[s.n]=s.dmg>=HOLE?HOLE:s.dmg-1});let sc=Math.round(38*Math.min(1,acc/.55)+36*stop+26*(1-Math.min(1,st.taken/45))+Math.min(6,st.help)-5*st.coll-10*st.lost+4*st.saved-6*Math.min(2,lost.home||0));sc=clamp(sc,0,100);bank();run.merit+=sc;run.watch++;run.here++;
  const need=P().need,last=run.post===7,up=!last&&run.merit>=need;run.hull=Math.min(maxHull(),run.hull+run.w.repair*(lost.dock?.5:1));tone(440,440,.12,.1,'triangle');tone(660,660,.3,.1,'triangle',.13);
  const v=sc>=85?'Exemplary watch':sc>=65?'Commended':sc>=45?'Adequate':'We need to talk';
  const why=last?`There is nowhere further to send you. Watch ${run.here} at Little Mercy is done, and they are still here because of you.`:up?`Command has noticed. That is rarely good news.`:sc>=65?'Keep this up and they will move you somewhere worse.':st.own>2?'The people you live with would like a word. No transfer today.':st.coll>2?'Friendly traffic would like a word. No transfer today.':'No transfer yet. It is safe here, and there is a kettle.';
  const deal=draw().slice(0,lost.mail?2:3);sheet(`<h2>${v}</h2><p>${why}</p>${rows([['Accuracy',pct(st.hits,st.shots)+'%'],['Stopped',Math.round(stop*100)+'%'],['Collateral',st.coll+(st.lost?' +'+st.lost+' lost':'')],['Hull',Math.round(run.hull/maxHull()*100)+'%']])}
   ${last?'':`<div>Merit toward transfer: ${run.merit} of ${need}</div><div class="merit"><i style="width:${Math.min(100,run.merit/need*100)}%"></i></div>`}
   <p>Graded on your own sector.${st.help?` You also covered ${st.help} for the other guns.`:''}${st.called?` They took ${st.called} of yours.`:''}${st.own?` You shot your own ${run.post===1||run.post===3||run.post===5||run.post===7?'ship':'station'} ${st.own===1?'once':st.own+' times'}.`:''}${holed.length?` Breached: ${esc(holed.join(', ').toLowerCase())}.`:''}</p><h3>${['Quartermaster approved one change to your gun','Quartermaster approved one change to your gun','The mechanic has something for the gun','The mechanic has something for the gun','Osei found this in the parts bin','A hauler traded you for it','Nobody will miss it. Pick one','Wren built this out of the last thing that attacked us'][run.post]}</h3>`+deal.map((b,i)=>card(b,i)).join(''));
  $('form').querySelectorAll('.boon').forEach((el,i)=>el.onclick=()=>{audio();const h=maxHull();deal[i].f(run.w,tier());run.taken[deal[i].n]=(run.taken[deal[i].n]||0)+1;run.hull+=maxHull()-h;tone(300,600,.15,.1);if(up)promote();else patch(Math.min(3,CREW[run.post]+(run.taken['Damage crew']||0)))})}
/* the repair crew can only be in one place */
function patch(n){const l=Object.keys(run.sec).sort((a,b)=>run.sec[b]-run.sec[a]).slice(0,5);if(!n||!l.length)return mail();const add=Math.min(25,Math.round(maxHull()-run.hull));
  sheet(`<h2>${n>1?`${['','','Two','Three'][n]} repair crews are free`:'One repair crew is free'}</h2><p>Whatever you leave stays that way through the next watch.</p>${l.map(k=>`<button class="boon" data-k="${esc(k)}"><strong>${esc(k)}<span>${run.sec[k]>=HOLE?'Breached':'Cracked'}</span></strong>${run.sec[k]>=HOLE?LOSS[ROLE[k]][1]:`One more good hit breaches it. If it goes: ${LOSS[ROLE[k]][1][0].toLowerCase()+LOSS[ROLE[k]][1].slice(1)}`}</button>`).join('')}${add>0?`<button class="boon"><strong>The hull<span>${Math.round(run.hull)} of ${maxHull()}</span></strong>${n>1?'One crew welds':'The crew welds'} plate instead.<ul><li>Hull <span class="up">+${add}</span></li></ul></button>`:''}`);
  $('form').querySelectorAll('.boon').forEach(el=>el.onclick=()=>{audio();if(el.dataset.k)delete run.sec[el.dataset.k];else run.hull+=add;hiss(2600,.25,.15,4);tone(180,240,.2,.1,'triangle');patch(n-1)})}
/* the post: one letter a watch at most, and none while the mail section is breached */
function mail(){const i=run.lt=run.lt||0,L=LETTERS[i];run.re=run.re||[];const due=L&&(i<6?run.post>i+1||(run.post===i+1&&run.here>=1):run.post===7&&run.here>=i-6);if(!due&&run.juno&&!run.offer&&run.here>=run.jh+2)return offer();if(!due||Object.keys(run.sec).some(k=>run.sec[k]>=HOLE&&ROLE[k]==='mail'))return begin();
  const o=L.o&&L.o[run.re[i-2]],old=POSTS.slice(L.to,run.post).map(p=>`<s>${p.name}</s>`),txt=((o?o+'|':'')+L.b(run)).split('|');
  sheet(`<h2>A letter from Juno</h2><p class="addr">${[...old,`<strong>${P().name}</strong>`].join(', ')}<br>Sent from ${L.from} ${L.ago} ago</p><div class="hand">${txt.map(t=>`<p>${esc(t)}</p>`).join('')}<p>Juno${i<6?', Turret 40':''}</p></div><h3>${L.r.length>1?'Write back':'Write back, though she may beat it here'}</h3>${L.r.map(t=>`<button class="boon reply">${esc(t)}</button>`).join('')}`);
  hiss(5000,.12,.1,2);$('form').querySelectorAll('.boon').forEach((el,j)=>el.onclick=()=>{audio();run.re[i]=j;run.lt=i+1;run.jt=run.here;tone(620,820,.1,.07,'triangle');begin()})}
const medals=()=>{const l=MEDALS.filter(m=>m[2](Object.assign({soup:0,help:0,called:0,saved:0,holes:0,whale:0},run.tot),run));return l.length?`<h3>Service medals</h3><ul class="medals">${l.map(m=>`<li><strong>${m[0]}</strong> ${m[1]}</li>`).join('')}</ul>`:''};
const career=()=>{const t=run.tot;return rows([['Stopped',t.kills],['Accuracy',pct(t.hits,t.shots)+'%'],['Collateral',t.coll],['Watches',run.watch]])};
function offer(){/* the way home */sheet(`<h2>A letter from Command</h2><p class="addr"><strong>Little Mercy</strong><br>Sent from Halcyon High, priority</p><p>Admiral, we have reviewed your record: ${run.tot.kills} stopped in ${run.watch} watches, 48,000 light years from home. We regret the delay in reading it.</p><p>A desk is ready for you at Halcyon High. It has a window and a kettle. The shuttle is already at your dock.</p><div class="hand"><p>Go, if you want to. I\u2019ve got the gun. I was always a better shot than I let on.</p><p>Juno</p></div><button class="boon reply" id="home">Take the desk</button><button class="boon reply" id="remain">Stay on the gun</button>`);
  $('home').onclick=()=>{audio();store.set('po-best',Object.assign(store.get('po-best')||{},{post:7,kills:run.tot.kills,home:1}));store.set('po-run',null);tone(440,440,.5,.08,'sine');tone(554,554,.7,.08,'sine',.25);tone(660,660,1.1,.08,'sine',.5);
    run.home=1;sheet(`<h2>Home</h2><p>The trip is long. Halcyon High is the way you left it, only louder. Lunch is synthesized picklebutter and jalape\u00f1o sandwiches.</p><p>There\u2019s a new ensign in your old dome. She hits everything. You bring her a sandwich, sit down beside her, and tell her to slow down.</p><p>In time a letter comes from Little Mercy.</p><div class="hand"><p>Everyone\u2019s fine. The light\u2019s still on.</p></div>${career()}${medals()}<div class="acts"><button class="go" id="fin">End of watch</button></div>`);$('fin').onclick=title};
  $('remain').onclick=()=>{audio();run.offer=1;store.set('po-best',Object.assign(store.get('po-best')||{},{post:7,kills:run.tot.kills,stayed:1}));sheet(`<h2>You stay</h2><p>The shuttle goes back with a jar of peppers on the pilot\u2019s seat and a note that says to send gunners, not desks.</p><p>Nobody at Little Mercy mentions it. Pell puts the kettle on. The cat moves over to make room for you.</p>${career()}${medals()}<div class="acts"><button class="go" id="fin">Back to the gun</button></div>`);$('fin').onclick=()=>{audio();begin()}}}
const tier=()=>run.post<2?.7:run.post<5?1:1.35;
function draw(){const ok=BOONS.filter(b=>b.min<=run.post&&!(b.n==='Friend-or-foe board'&&run.w.iff<.2)&&!(b.n==='Gyro collar'&&run.w.spread<.04)&&!(b.n==='Field breaker'&&run.w.rounds>6)),paths=ok.filter(b=>b.p),out=[];const take=(a)=>{const w=a.filter(b=>!out.includes(b));if(w.length)out.push(pick(w))};if(paths.length){take(paths);take(paths.filter(b=>run.taken[b.n]).length&&Math.random()<.6?paths.filter(b=>run.taken[b.n]):run.post>2?paths:ok)}while(out.length<3)take(out.length<2||!paths.length?ok:ok.filter(b=>!b.p));return out}
function card(b){const w={...run.w};b.f(w,tier());const ch=STATS.filter(([k])=>w[k]!==run.w[k]&&!(k==='every'&&!w.missiles)).map(([k,l,f,s])=>`<li>${l} <span class="${(w[k]-run.w[k])*s>0?'up':'dn'}">${f(run.w[k])} \u2192 ${f(w[k])}</span></li>`).join('');return`<button class="boon"><strong>${b.n}<span>${b.p||''}</span></strong>${b.d}<ul>${ch}</ul></button>`}
function promote(){run.post++;run.here=0;run.merit=0;run.sec={};run.hull=maxHull();const p=P();store.set('po-run',run);record();
  sheet(`<h2>Congratulations, ${p.rank}</h2><p>For good shooting, you are transferred to <strong>${p.name}</strong>. ${p.kind}.</p>
  <ol class="route" aria-hidden="true">${POSTS.map((q,i)=>`<li class="${i<=run.post?'d':''} ${i===run.post?'h':''}"></li>`).join('')}</ol><div class="ends"><span>Halcyon High</span><strong>${p.ly.toLocaleString('en-US')} light years from home</strong></div>
  <p class="note">${p.note}</p><div class="acts"><button class="go" id="ship">Ship out</button><button class="plain" id="stay">Ask to stay</button></div>`);
  $('ship').onclick=()=>{audio();mail()};$('stay').onclick=e=>{e.target.disabled=true;e.target.style.textDecoration='none';e.target.textContent='Request denied. You\u2019re too good.'}}
function record(){const b=store.get('po-best')||{post:0,kills:0};if(run.post>b.post||(run.post===b.post&&run.tot.kills>b.kills))store.set('po-best',{post:run.post,kills:run.tot.kills})}
function lose(){boom(dirOf(yaw,pitch).multiplyScalar(30),12,['#ff9a3c','#ffe08a','#ff5a2a'],60);hiss(300,1.6,.8);const back=snap;bank();record();mode='dead';screens();setTimeout(()=>{const p=P();
  sheet(`<h2>${['You have been relieved','The Resplendent will be repainted','Tollgate Nine is closed','Second Helping is adrift','The lantern went out','Margaret ran out of patience','Dregs Landing has gone quiet','Little Mercy stops transmitting'][run.post]}</h2><p>${run.post<2?'Everyone got to the shelters. The paperwork will outlive us all.':run.post<5?'The crew made the lifeboats. They are asking who was on the gun, and saying it kindly.':'The lifeboat has room for you, everyone else, and no radio.'}</p>
  ${career()}<p>${p.rank} at ${p.name}, ${p.ly.toLocaleString('en-US')} light years from home.</p>${medals()}<div class="acts"><button class="go" id="again">Retry this watch</button><button class="plain" id="anew">Start over as an ensign</button></div>`);
  $('again').onclick=()=>{audio();run=JSON.parse(back);run.hull=Math.max(run.hull,maxHull()*.7);begin()};sure($('anew'),()=>{run=fresh();begin()})},1400)}
/* wiping a career takes two taps */
function sure(b,f){b.onclick=()=>{audio();if(b.dataset.s)return f();b.dataset.s=1;b.textContent='Tap again to erase this career'}}
function title(){mode='title';clearSky();POFrame.clear();run=null;const s=store.get('po-run'),b=store.get('po-best'),i=s&&s.v===1&&POSTS[s.post]?s.post:0;setPlace(i);makeGun(s&&s.w||NEWGUN());const has=!!(s&&(s.watch||s.post)),c=$('cont'),a=$('start');c.hidden=!has;c.className='go';a.className=has?'plain':'go';a.textContent=has?'Start over as an ensign':'Report for duty';delete a.dataset.s;if(has){c.textContent=`Continue at ${POSTS[i].name}`;sure(a,()=>{run=fresh();begin()})}else a.onclick=()=>{audio();run=fresh();begin()};$('best').textContent=b&&b.home?'You made it home once. Someone has your old dome.':b&&b.stayed?'You were offered a desk once. You stayed.':b&&b.post?`Furthest post: ${POSTS[b.post].name}, ${POSTS[b.post].ly.toLocaleString('en-US')} light years out.`:'';yaw=0;pitch=9;screens()}
$('cont').onclick=()=>{audio();run=store.get('po-run')||fresh();begin()};
const pause=()=>{if(mode==='play'){mode='pause';held.clear();firing=0;const n=Math.min(run.lt,LETTERS.length),m=$('bag');m.hidden=!n;if(n){m.querySelector('summary').textContent=`Letters from Juno (${n})`;m.querySelector('div').innerHTML=LETTERS.slice(0,n).map((L,i)=>{const o=L.o&&L.o[run.re[i-2]];return`<p class="addr">From ${L.from}</p><div class="hand">${((o?o+'|':'')+L.b(run)).split('|').map(t=>`<p>${esc(t)}</p>`).join('')}</div>${run.re[i]===undefined?'':`<p>You wrote back: ${esc(L.r[run.re[i]])}</p>`}`}).reverse().join('')}screens()}};
$('pause').onclick=pause;$('resume').onclick=()=>{audio();mode='play';screens()};$('quit').onclick=title;
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();ac&&ac.suspend()}else ac&&opt.snd&&ac.resume()});
$('osnd').checked=opt.snd;$('oflip').checked=opt.flip;$('osens').value=opt.sens;
$('osnd').onchange=e=>{opt.snd=e.target.checked;store.set('po-opt',opt);opt.snd?audio():ac&&ac.suspend()};$('oflip').onchange=e=>{opt.flip=e.target.checked;store.set('po-opt',opt)};$('osens').oninput=e=>{opt.sens=+e.target.value;store.set('po-opt',opt)};

/* ---------- input: drag aims, tap fires, a still hold keeps firing, a second finger fires at once ---------- */
const held=new Map(),keys={};let firing=0,sticky=1;const view=$('view');
view.addEventListener('pointerdown',e=>{if(mode!=='play'||e.button)return;e.preventDefault();try{view.setPointerCapture(e.pointerId)}catch(x){}const second=held.size>0;held.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t:performance.now(),lt:performance.now(),moved:0,fire:second});if(second)queued=.3;vy=vp=0});
view.addEventListener('pointermove',e=>{const h=held.get(e.pointerId);if(!h||mode!=='play')return;const dx=e.clientX-h.x,dy=e.clientY-h.y,n=performance.now(),dt=Math.max(n-h.lt,4);h.x=e.clientX;h.y=e.clientY;h.lt=n;if(Math.hypot(h.x-h.x0,h.y-h.y0)>9)h.moved=1;
  const sp=Math.hypot(dx,dy)/dt,k=hfov/W*1.25*(1+clamp((sp-.35)*.9,0,1.5))*opt.sens*(opt.flip?-1:1)*(sp<.6?sticky:1)*(W>700?1.4:1);yaw=wrap(yaw+dx*k);pitch=clamp(pitch-dy*k,-10,80);vy=vy*.5+dx*k/dt*500;vp=vp*.5-dy*k/dt*500});
function tapped(x,y){/* a hostile under the finger, unless it is the one in the crosshair */if(Math.hypot(x-W/2,y-H/2)<52)return null;let b=null,bd=1e9;for(const e of ents)if(e.side==='h'&&!e.dead){const q=proj(e.p),s=clamp(e.r*1.25/e.p.length()*H/(2*Math.tan(cam.fov*D/2)),9,W*.25)+13,d=Math.hypot(q.x-x,q.y-y);if(q.f&&d<s&&d<bd){bd=d;b=e}}return b}
const up=e=>{const h=held.get(e.pointerId);if(!h)return;held.delete(e.pointerId);if(!h.moved&&!h.fire&&e.type==='pointerup'&&mode==='play'){const c=tapped(h.x0,h.y0);c?ask(c):queued=.3}if(!h.moved||performance.now()-h.lt>60)vy=vp=0};
view.addEventListener('pointerup',up);view.addEventListener('pointercancel',up);view.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{if(mode==='play'&&/^(Arrow|Space|Key[WASD])/.test(e.code)){e.preventDefault();keys[e.code]=1}if(e.code==='KeyM'&&mode==='play'&&lock)ask(lock);if(e.code==='KeyP'||e.code==='Escape'){if(mode==='play')pause();else if(mode==='pause')$('resume').click()}});addEventListener('keyup',e=>{keys[e.code]=0});
function aimStep(dt){const kx=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0),ky=(keys.ArrowUp||keys.KeyW?1:0)-(keys.ArrowDown||keys.KeyS?1:0);if(kx||ky){vy+=(kx*85*opt.sens*sticky-vy)*Math.min(1,dt*9);vp+=(ky*55*opt.sens*sticky-vp)*Math.min(1,dt*9)}
  if(!held.size){yaw=wrap(yaw+vy*dt);pitch=clamp(pitch+vp*dt,-10,80);const f=Math.exp(-(kx||ky?0:7)*dt);vy*=f;vp*=f}
  firing=keys.Space;for(const h of held.values()){if(!h.moved&&!h.fire&&performance.now()-h.t>210)h.fire=1;if(h.fire)firing=1}
  cool-=dt;queued-=dt;if((firing||queued>0)&&cool<=0)fire()}

/* ---------- HUD ---------- */
const sv=V();function proj(p){sv.copy(p).applyMatrix4(cam.matrixWorldInverse);const front=sv.z<0;sv.applyMatrix4(cam.projectionMatrix);return{x:(sv.x+1)/2*W,y:(1-sv.y)/2*H,f:front&&Math.abs(sv.x)<1.02&&Math.abs(sv.y)<1.02}}
let lock=null;const CR='#fff3dc',CO='#ff7a58',TE='#7ff0d8',GO='#ffd257';
const font=(n,w=600)=>g.font=`${w} ${n}px "Saira Semi Condensed","Arial Narrow",sans-serif`;
function lead(e){const s=run.w.speed,p=e.p,v=e.v,a=v.dot(v)-s*s,b=2*p.dot(v),c=p.dot(p),q=b*b-4*a*c;let t=q>0?(-b-Math.sqrt(q))/(2*a):0;if(t<0||!isFinite(t))t=0;return p.clone().addScaledVector(v,t)}
function drawHud(){g.clearRect(0,0,W,H);
  q2.clearRect(0,0,W,H);
  if(mode!=='play'&&mode!=='pause'){if(FL){for(const w of[FL.comp,...FL.plate.wins]){face(w.x,w.y,w.r);glare(w.x,w.y,w.r)}for(const p of FL.pods){const[x0,y0,x1,y1]=p.win;slab(x0,y0,x1,y1);glare((x0+x1)/2,(y0+y1)/2,(x1-x0)/2)}}return}const cx=W/2,cy=H/2,w=live;g.lineJoin='round';
  /* contacts */
  const f=dirOf(yaw,pitch);let best=null,ba=.34;const threats=[];looking=ray(cam.position,f,self);
  for(const e of ents){const d=e.p.length(),q=proj(e.p),h=e.side==='h';if(h){const a=A.copy(e.p).normalize().angleTo(f);if(a<ba&&d<560){ba=a;best=e}threats.push([d/Math.max(8,e.v.length())+(e.dmg?0:12),e,q])}
    if(q.f){const s=clamp((e.long||e.r)*1.25/d*H/(2*Math.tan(cam.fov*D/2)),9,W*.4);g.lineWidth=h&&e.dmg&&d<130&&e.type!=='fighter'?4:2;g.strokeStyle=e.hit>0?'#fff':h?CO:TE;const mineE=!h||inSec(yawOf(e.p));g.globalAlpha=h?(!mineE&&e!==best?.38:e===best?1:.75):.9;g.beginPath();
      if(h){const k=s*.4;for(const[i,j]of[[-1,-1],[1,-1],[1,1],[-1,1]]){g.moveTo(q.x+i*s,q.y+j*(s-k));g.lineTo(q.x+i*s,q.y+j*s);g.lineTo(q.x+i*(s-k),q.y+j*s)}}else g.arc(q.x,q.y,s,0,7);g.stroke();
      if(!h){g.fillStyle=TE;font(14);g.textAlign='center';g.fillText(e.type==='whale'?'Leave it be':'Friendly',q.x,q.y+s+16)}else if(e===best&&e.hp<e.max){g.fillStyle='#0008';g.fillRect(q.x-s,q.y+s+5,s*2,4);g.fillStyle=CO;g.fillRect(q.x-s,q.y+s+5,s*2*Math.max(0,e.hp/e.max),4)}g.globalAlpha=1;if(e.mark){g.strokeStyle=TE;g.lineWidth=2.5;g.beginPath();g.moveTo(q.x,q.y-s-9);g.lineTo(q.x+s+9,q.y);g.lineTo(q.x,q.y+s+9);g.lineTo(q.x-s-9,q.y);g.closePath();g.stroke();font(14);g.fillStyle=TE;g.textAlign='center';g.fillText(e.mark.n+' has it',q.x,q.y+s+26)}}}
  g.shadowColor='#000';g.shadowBlur=4;for(const l of labels){const q=proj(l.sec.pt);if(q.f){font(16,700);g.fillStyle=CO;g.globalAlpha=Math.min(1,l.t);g.textAlign='center';g.fillText(l.sec.n,q.x,q.y-16);if(l.txt!==l.sec.n){font(14);g.fillText(l.txt,q.x,q.y)}g.globalAlpha=1}}
  if(looking||!inSec(yaw)){font(15);g.textAlign='center';g.fillStyle=looking?CO:CR;let o='';if(!looking){let b=1e9;for(const q of guns){const a=Math.abs(wrap(q.y-yaw));if(a<b){b=a;o=q.n}}o+=/s$/.test(o)?'\u2019 sector':'\u2019s sector'}g.fillText(looking?`${looking.n} in the way`:o,cx,cy+84)}g.shadowBlur=0
  lock=best;sticky=1;if(best){const q=proj(lead(best));if(q.f){const o=proj(best.p),near=Math.hypot(q.x-cx,q.y-cy)<18;if(Math.hypot(q.x-cx,q.y-cy)<48)sticky=.6;g.strokeStyle='rgba(255,210,87,.5)';g.lineWidth=1.5;g.beginPath();g.moveTo(o.x,o.y);g.lineTo(q.x,q.y);g.stroke();g.strokeStyle=GO;g.lineWidth=near?4:2.5;g.beginPath();g.arc(q.x,q.y,8,0,7);g.stroke()}}
  /* arrows to what is off screen */
  threats.sort((a,b)=>a[0]-b[0]);const R=Math.min(W,H)*.37;let n=0;const arrow=(y,p,col,big)=>{const dx=wrap(y-yaw),dy=p-pitch,a=Math.atan2(-dy,dx);g.save();g.translate(cx+Math.cos(a)*R,cy+Math.sin(a)*R);g.rotate(a);g.fillStyle=col;g.strokeStyle='#0008';g.lineWidth=2;g.beginPath();g.moveTo(big,0);g.lineTo(-big*.6,-big*.75);g.lineTo(-big*.2,0);g.lineTo(-big*.6,big*.75);g.closePath();g.stroke();g.fill();g.restore()};
  for(const[t,e,q]of threats)if(!q.f&&n<4&&!e.mark&&inSec(yawOf(e.p))&&!lost.scope&&e.p.length()<P().scope){n++;arrow(yawOf(e.p),pitchOf(e.p),CO,t<5?17:11)}
  if(callout){const q=proj(dirOf(callout.y,callout.p).multiplyScalar(400));if(!q.f)arrow(callout.y,callout.p,callout.ok?TE:GO,14)}
  /* crosshair with cooldown */
  const cd=clamp(1-cool*w.rate,0,1),sp=clamp(w.spread/hfov*W,0,60);g.strokeStyle='#0007';g.lineWidth=5;g.beginPath();g.arc(cx,cy,23+sp,0,7);g.stroke();g.strokeStyle=CR;g.lineWidth=2.5;g.beginPath();g.arc(cx,cy,23+sp,-HX,-HX+cd*6.283);g.stroke();
  g.beginPath();for(const[i,j]of[[1,0],[-1,0],[0,1],[0,-1]]){g.moveTo(cx+i*6,cy+j*6);g.lineTo(cx+i*15,cy+j*15)}g.stroke();g.fillStyle=CR;g.fillRect(cx-1.5,cy-1.5,3,3);
  if(mark>0){g.strokeStyle=mark>.17?GO:'#fff';g.lineWidth=3;const a=10,b=19;g.beginPath();for(const[i,j]of[[1,1],[-1,1],[1,-1],[-1,-1]]){g.moveTo(cx+i*a,cy+j*a);g.lineTo(cx+i*b,cy+j*b)}g.stroke()}
  if(friendMark>0){g.fillStyle=CO;font(20,700);g.textAlign='center';g.fillText('Friendly hit',cx,cy+58+sp)}
  instruments(cx,cy)}

/* ---------- instruments in the bubble's metal: compass up top, scope, hull and watch clock in the plate, counters in the pods ---------- */
const f2=(n,w=600)=>q2.font=`${w} ${Math.round(n)}px "Saira Semi Condensed","Arial Narrow",sans-serif`;
function face(x,y,r){q2.save();q2.beginPath();q2.arc(x,y,r,0,7);q2.clip();const k=q2.createRadialGradient(x,y-r*.35,r*.05,x,y,r);k.addColorStop(0,'#1b2633');k.addColorStop(1,'#05080c');q2.fillStyle=k;q2.fillRect(x-r,y-r,2*r,2*r)}
function slab(x0,y0,x1,y1){q2.save();q2.beginPath();q2.rect(x0,y0,x1-x0,y1-y0);q2.clip();const k=q2.createLinearGradient(0,y0,0,y1);k.addColorStop(0,'#04070a');k.addColorStop(1,'#15202a');q2.fillStyle=k;q2.fillRect(x0,y0,x1-x0,y1-y0)}
function glare(x,y,r){const k=q2.createLinearGradient(x-r,y-r,x+r*.3,y+r*.3);k.addColorStop(0,'rgba(255,255,255,.17)');k.addColorStop(.42,'rgba(255,255,255,.035)');k.addColorStop(.5,'rgba(255,255,255,0)');q2.fillStyle=k;q2.fillRect(x-r,y-r,2*r,2*r);q2.restore()}
function stamp(t,x,y,n){/* letters pressed into the metal */f2(n,700);q2.textAlign='center';q2.fillStyle='rgba(255,255,255,.38)';q2.fillText(t,x+.8,y+1);q2.fillStyle='#0b0c0e';q2.fillText(t,x,y)}
function lamp(x,y,r,on,col,txt){q2.beginPath();q2.arc(x,y,r,0,7);if(on){q2.shadowColor=col;q2.shadowBlur=r*2.4;q2.fillStyle=col;q2.fill();q2.shadowBlur=0}else{q2.fillStyle='#2a1512';q2.fill()}q2.strokeStyle='#0009';q2.lineWidth=1.2;q2.stroke();
  q2.fillStyle='rgba(255,255,255,'+(on?.6:.12)+')';q2.beginPath();q2.arc(x-r*.3,y-r*.35,r*.3,0,7);q2.fill();if(txt){f2(r*1.05,700);q2.textAlign='center';q2.fillStyle=on?'#3a0a00':'#4a3532';q2.fillText(txt,x,y+r*.38)}}
const glow=(c,b)=>{q2.shadowColor=c;q2.shadowBlur=b};
function instruments(){if(!FL)return;q2.lineCap='round';q2.lineJoin='round';const t=performance.now()/1000,blink=Math.sin(t*9)>0;
  /* compass: the card turns under a fixed lubber mark; your sector is the gold band */
  {const c=FL.comp,x=c.x,y=c.y,r=c.r,rot=a=>(-90+wrap(a-yaw))*D;face(x,y,r);
    if(half()<180){q2.strokeStyle='rgba(255,210,87,.42)';q2.lineWidth=r*.12;q2.beginPath();const a0=rot(-half());q2.arc(x,y,r*.88,a0,a0+2*half()*D);q2.stroke()}
    glow('#ffb765',4);q2.strokeStyle=CR;for(let b=0;b<360;b+=5){const a=rot(b),l=b%45===0?.2:b%15===0?.13:.07;q2.globalAlpha=b%15===0?.95:.5;q2.lineWidth=b%15===0?1.8:1;q2.beginPath();q2.moveTo(x+Math.cos(a)*r*.94,y+Math.sin(a)*r*.94);q2.lineTo(x+Math.cos(a)*r*(.94-l),y+Math.sin(a)*r*(.94-l));q2.stroke()}q2.globalAlpha=1;
    f2(r*.16,600);q2.fillStyle=CR;q2.textAlign='center';for(let b=0;b<360;b+=90){const a=rot(b);if(Math.abs(wrap(b-yaw))<28)continue;const w2=wrap(b);q2.fillText(String(w2===-180?180:w2).replace('-','\u2212'),x+Math.cos(a)*r*.6,y+Math.sin(a)*r*.6+r*.06)}
    if(!lost.scope)for(const e of ents){if(e.p.length()>P().scope&&e.side==='h')continue;const a=rot(yawOf(e.p)),k=r*.74;q2.fillStyle=e.side==='h'?CO:TE;q2.beginPath();if(e.side==='h'){q2.save();q2.translate(x+Math.cos(a)*k,y+Math.sin(a)*k);q2.rotate(a+HX);q2.moveTo(-r*.06,-r*.05);q2.lineTo(r*.06,-r*.05);q2.lineTo(0,r*.07);q2.restore()}else q2.arc(x+Math.cos(a)*k,y+Math.sin(a)*k,r*.04,0,7);q2.fill()}
    else{for(let i=0;i<40;i++){const a=rnd(6.28),k=Math.sqrt(Math.random())*r;q2.fillStyle='rgba(255,243,220,.3)';q2.fillRect(x+Math.cos(a)*k,y+Math.sin(a)*k,2,2)}}
    if(callout){const a=rot(callout.y);q2.strokeStyle=callout.ok?TE:GO;q2.lineWidth=r*.07;q2.globalAlpha=blink?1:.55;q2.beginPath();q2.arc(x,y,r*.88,a-.14,a+.14);q2.stroke();q2.globalAlpha=1}
    q2.fillStyle=GO;q2.beginPath();q2.moveTo(x,y-r*.7);q2.lineTo(x-r*.08,y-r*.86);q2.lineTo(x+r*.08,y-r*.86);q2.fill();
    f2(r*.25,700);q2.fillStyle=CR;q2.fillText(fmt(yaw,pitch),x,y+r*.12);q2.shadowBlur=0;f2(r*.1,600);q2.fillStyle='rgba(255,243,220,.5)';q2.fillText(P().name.toUpperCase(),x,y+r*.34);glare(x,y,r)}
  const [ws,wh,wc]=FL.plate.wins;
  /* scope: you at the middle, straight overhead at the centre, heading up */
  {const x=ws.x,y=ws.y,r=ws.r*.9;face(x,y,ws.r);q2.strokeStyle='rgba(127,240,216,.3)';q2.lineWidth=1;for(const k of[1,.55]){q2.beginPath();q2.arc(x,y,r*k,0,7);q2.stroke()}q2.beginPath();q2.moveTo(x-r,y);q2.lineTo(x+r,y);q2.moveTo(x,y-r);q2.lineTo(x,y+r);q2.stroke();
    if(half()<180){q2.fillStyle='rgba(255,210,87,.16)';q2.beginPath();q2.moveTo(x,y);q2.arc(x,y,r,-HX+(-half()-yaw)*D,-HX+(half()-yaw)*D);q2.fill()}q2.fillStyle='rgba(127,240,216,.16)';q2.beginPath();q2.moveTo(x,y);q2.arc(x,y,r,-HX-hfov*D/2,-HX+hfov*D/2);q2.fill();
    if(lost.scope){for(let i=0;i<40;i++){const a=rnd(6.28),k=Math.sqrt(Math.random())*r;q2.fillStyle='rgba(200,255,240,.35)';q2.fillRect(x+Math.cos(a)*k,y+Math.sin(a)*k,2,2)}f2(r*.26);q2.textAlign='center';q2.fillStyle=CO;q2.fillText('No scope',x,y+r*.1)}
    else{const sw=(t*2.2)%6.283;const k=q2.createConicGradient?q2.createConicGradient(sw-1.2,x,y):null;if(k){k.addColorStop(0,'rgba(127,240,216,0)');k.addColorStop(.19,'rgba(127,240,216,.22)');k.addColorStop(.191,'rgba(127,240,216,0)');q2.fillStyle=k;q2.beginPath();q2.arc(x,y,r,0,7);q2.fill()}
      glow('#7ff0d8',5);for(const e of ents){if(e.p.length()>P().scope)continue;const a=(yawOf(e.p)-yaw)*D,k=clamp((90-pitchOf(e.p))/92,0,1)*r;q2.fillStyle=e.side==='h'?CO:TE;q2.beginPath();q2.arc(x+Math.sin(a)*k,y-Math.cos(a)*k,e.r>9?r*.075:r*.055,0,7);q2.fill()}q2.shadowBlur=0}
    glare(x,y,ws.r)}
  /* hull: a needle gauge with the red band where the dome starts to go */
  {const x=wh.x,y=wh.y,r=wh.r*.9,h=clamp(run.hull/maxHull(),0,1),a0=.75*Math.PI,sw=1.5*Math.PI,low=h<.35;face(x,y,wh.r);
    q2.lineWidth=r*.1;q2.strokeStyle='rgba(255,90,60,.55)';q2.beginPath();q2.arc(x,y,r*.82,a0,a0+sw*.35);q2.stroke();q2.strokeStyle='rgba(255,243,220,.18)';q2.beginPath();q2.arc(x,y,r*.82,a0+sw*.35,a0+sw);q2.stroke();
    q2.strokeStyle=CR;for(let i=0;i<=10;i++){const a=a0+sw*i/10,l=i%5?.1:.18;q2.lineWidth=i%5?1:2;q2.beginPath();q2.moveTo(x+Math.cos(a)*r*.95,y+Math.sin(a)*r*.95);q2.lineTo(x+Math.cos(a)*r*(.95-l),y+Math.sin(a)*r*(.95-l));q2.stroke()}
    const shk=low&&!calm?rnd(-.03,.03):0,na=a0+sw*h+shk;glow(low?'#ff5a3c':'#ffb765',6);q2.strokeStyle=low?CO:GO;q2.lineWidth=r*.07;q2.beginPath();q2.moveTo(x-Math.cos(na)*r*.15,y-Math.sin(na)*r*.15);q2.lineTo(x+Math.cos(na)*r*.78,y+Math.sin(na)*r*.78);q2.stroke();q2.shadowBlur=0;
    q2.fillStyle='#3a3d42';q2.beginPath();q2.arc(x,y,r*.12,0,7);q2.fill();f2(r*.32,700);q2.textAlign='center';q2.fillStyle=low&&blink?CO:low?'#ff9a7f':CR;q2.fillText(Math.round(h*100),x,y+r*.62);f2(r*.15,600);q2.fillStyle='rgba(255,243,220,.6)';q2.fillText('HULL',x,y-r*.3);glare(x,y,wh.r)}
  /* the watch clock: sweeps round until your relief comes */
  {const x=wc.x,y=wc.y,r=wc.r*.9,left=Math.ceil(st.len-st.t),f=clamp(st.t/st.len,0,1);face(x,y,wc.r);
    q2.fillStyle='rgba(127,240,216,.13)';q2.beginPath();q2.moveTo(x,y);q2.arc(x,y,r*.86,-HX,-HX+f*6.283);q2.fill();q2.strokeStyle=CR;for(let i=0;i<12;i++){const a=i/12*6.283,l=i%3?.08:.15;q2.lineWidth=i%3?1:2;q2.beginPath();q2.moveTo(x+Math.cos(a)*r*.95,y+Math.sin(a)*r*.95);q2.lineTo(x+Math.cos(a)*r*(.95-l),y+Math.sin(a)*r*(.95-l));q2.stroke()}
    glow('#7ff0d8',5);q2.strokeStyle=TE;q2.lineWidth=r*.05;q2.beginPath();q2.moveTo(x,y);q2.lineTo(x+Math.cos(-HX+f*6.283)*r*.8,y+Math.sin(-HX+f*6.283)*r*.8);q2.stroke();q2.shadowBlur=0;q2.textAlign='center';
    if(left>0){f2(r*.42,700);q2.fillStyle=CR;q2.fillText(left,x,y+r*.15);f2(r*.15,600);q2.fillStyle='rgba(255,243,220,.6)';q2.fillText('RELIEF',x,y+r*.52)}else{f2(r*.24,700);q2.fillStyle=blink?GO:CR;q2.fillText('CLEAR',x,y+r*.02);f2(r*.17,600);q2.fillText('THE SKY',x,y+r*.3)}glare(x,y,wc.r)}
  /* pods: aim on the left with the damage lamps, friendly hits on the right */
  const[pl,pr]=FL.pods;
  for(const[pd,val,lab,bad]of[[pl,pct(st.hits,st.shots)+'%','AIM',0],[pr,String(st.coll),'COLLATERAL',st.coll>0]]){const[x0,y0,x1,y1]=pd.win,h=y1-y0;slab(x0,y0,x1,y1);glow(bad?'#ff5a3c':'#ffb765',6);f2(h*.5,700);q2.textAlign='center';q2.fillStyle=bad?CO:CR;q2.fillText(val,(x0+x1)/2,y0+h*.68);q2.shadowBlur=0;glare((x0+x1)/2,(y0+y1)/2,Math.max(x1-x0,h)/2);stamp(lab,(x0+x1)/2,y1+Math.max(9,h*.22)*1.15,Math.max(9,h*.22))}
  {const[x0,,x1,y1]=pl.win,b=pl.box,r=Math.max(5,(x1-x0)*.16),cx=(b[0]+b[2])/2,y=y1+(b[3]-y1)*.42,dx=r*1.6;[['power','P'],['ammo','A'],['food','F'],['scope','S']].forEach(([k,c],i)=>lamp(cx+(i%2?dx:-dx),y+(i>>1)*r*2.9,r,!!lost[k]&&(blink||i%2),'#ff4a2a',c))}}
function placeKit(){const R=FL.radio,r=$('radio').style;r.left=R.left+'px';r.top=R.top+'px';r.width=Math.min(480,R.width)+'px';
  const p=FL.pods[1],b=p.box,w=p.win,s=Math.round(clamp((b[2]-b[0])*.55,44,56)),e=$('pause').style;e.width=e.height=s+'px';e.right='auto';e.left=((b[0]+b[2])/2-s/2)+'px';e.top=(w[3]+(b[3]-w[3])*.58-s/2)+'px'}

/* ---------- loop ---------- */
function fx(dt){for(let i=0;i<PN;i++){const j=i*3;if(pl[i]<=0){ps[i]=0;continue}pl[i]-=dt;const k=Math.max(0,pl[i]/pL[i]);pp[j]+=pv[j]*dt;pp[j+1]+=pv[j+1]*dt;pp[j+2]+=pv[j+2]*dt;ps[i]=pS[i]*(.35+.65*k);pc[j]=pC[j]*k;pc[j+1]=pC[j+1]*k;pc[j+2]=pC[j+2]*k}
  for(const k in pg.attributes)pg.attributes[k].needsUpdate=true;
  for(const m of rings)if(m.visible){const u=m.userData;u.t+=dt*2;m.scale.setScalar(u.r*(1+u.t*3.4));m.material.opacity=Math.max(0,.55*(1-u.t));m.quaternion.copy(cam.quaternion);if(u.t>1)m.visible=false}}
function step(dt){time+=dt;mark-=dt;friendMark-=dt;hurt=Math.max(0,hurt-dt*1.6);shake=Math.max(0,shake-dt*1.8);recoil=Math.max(0,recoil-dt*7);if(callout&&(callout.t-=dt)<0)callout=null;for(const l of labels)l.t-=dt;labels=labels.filter(l=>l.t>0);
  if(mode==='play'){aimStep(dt);stepShots(dt);if(mode==='play')stepGuns(dt);if(mode==='play')stepEnts(dt);if(mode==='play')director(dt);rt-=dt;for(const li of[...$('radio').children]){li.age+=dt;if(li.age>11.5)li.remove();else if(li.age>10.5)li.classList.add('gone')}if(rq.length&&rt<0){rq=rq.filter(q=>q[3]>time);if(rq.length){showRadio(rq.shift());rt=1.8}}}
  if(mode==='title'||mode==='sheet'){yaw=wrap(yaw+(calm?0:dt*1.4))}
  if(spin)spin.rotation.z+=dt*1.6;POFrame.step(dt);if(mode!=='pause')fx(dt)}
function render(){const s=calm?0:shake*shake*1.6;cam.rotation.set((pitch+rnd(-s,s))*D,-(yaw+rnd(-s,s))*D,rnd(-s,s)*.5*D);cam.updateMatrixWorld();gun.position.z=recoil*.22;gun.position.y=GY;gun.visible=mode!=='title'&&mode!=='sheet';
  const beam=run&&run.w.pierce;drawT(tMine,beam?[]:shots,run?clamp(.3+run.w.dmg/70,.34,1):.4,11);drawT(tBeam,beam?shots:[],.5,46);drawT(tFoe,foe,.7,10);drawT(tAlly,ally,.5,12);$('hurt').style.opacity=hurt*(calm?.4:.8);ren.render(scene,cam);drawHud()}
let lt=0,slow=0,fr=0;function loop(t){requestAnimationFrame(loop);const raw=(t-lt)/1000;lt=t;const dt=clamp(raw,0,.05);step(dt);render();
  if(raw<.2){slow+=raw;if(++fr===90){if(slow/90>.0245&&dpr>1){dpr=Math.max(1,dpr-.35);size()}slow=fr=0}}}
addEventListener('resize',size);size();title();requestAnimationFrame(loop);
/* small handle for automated play-testing */
window.__po={get s(){return{mode,run,st,lost,live,ents,secs,guns,labels,yaw,pitch,cool,shots,time}},step,render,lead,yawOf,pitchOf,wrap,aim(y,p){yaw=wrap(y);pitch=clamp(p,-10,80)},fire,go(post,w){run=fresh();run.post=post;run.watch=post?1:0;if(w)Object.assign(run.w,w);run.hull=maxHull();begin()},spawn,strike,patch,offer,get field2(){return field},mail,win,promote,ask,field,ray,proj:p=>proj(p),inSec};
}
