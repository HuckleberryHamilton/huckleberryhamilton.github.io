/* ---------- THE SHUTTLE: how it looks, inside and out, and the short launch and landing scenes ----------
   One file, no edits to index.html. It never touches the rules: it draws, it plays a scene, and it calls you back.

   SHUTTLE.init({...K,std,grit,holed,size:()=>[W,Ht]})   once. K is the mission kit, the other four are the game's own
   SHUTTLE.dress(b,g,o)            a furniture recipe like the station's own: hull to waist height, racks, seats, helm. Middle of the room is 0,0, the way in is at -z.
                                   o.len = length of the room, o.docked = 1 when it hangs outside in space, so its belly shows
   SHUTTLE.stand(root,x,z,deg,len) puts the moving parts (lid, ramp, crates) on the shuttle in the place being shown. root = that place's group, or null to take them away
   SHUTTLE.fill(n)                 crates in the racks: a number, or a list of kinds like ['fuel','salvage'], or a hold like {fuel:30,salvage:12}
   SHUTTLE.launch(done,o)          about 4 seconds. o.build is called once while the screen is black: build the place there
   SHUTTLE.land(done,o)            about 2 and a half seconds
   SHUTTLE.frame(dt,me,roofs,over) every frame, after the game has placed its camera and before anything is drawn
   SHUTTLE.seats                   where people sit, best first: [x, z, face] from the middle of the room, for a room 8 long
   SHUTTLE.on                      true while a scene plays: show the station (page 0) with its roofs on
   SHUTTLE.mark                    a number that changes when the still shadows need drawing again
   SHUTTLE.sound(on)               the one switch for its sound. Leave out the value to read it */
window.SHUTTLE=(()=>{
'use strict';
// everything worth tuning. Seconds and metres
const N={
  len:8, half:2.2,                                  // the walk-in room this is drawn for. Other lengths are stretched a little
  open:1.15, lidNear:1.3,                           // seconds the ramp takes, and how close to the way in the lid starts to fade
  leave:.38,                                        // ramp up and fade to black before the scene
  launch:{doors:[.05,.95],drop:[.55,1.75],burn:1.7,fly:[1.75,3.5],black:3.3,end:3.62},
  land:{come:[0,1.05],rise:[.95,1.75],doors:[1.6,2.05],black:1.85,end:2.15},
  hard:5800,                                        // milliseconds. Whatever happens, done() has been called by now
  deaf:350,                                         // milliseconds in which a tap does not skip, so the press that started it cannot end it
  slots:24, volume:.5};
const NEEDS=['T','C','Build','std','grit','holed','shipMat','flameMat','glowMat','personMat','scene','cam','STORE','size'];
let dice=9;const chance=()=>(dice=dice*16807%2147483647)/2147483647;      // its own dice, so a scene never changes what the station rolls next
let K=null,T,C,live=null,rig=null,run=null,shade=null,hot=false;
const S={on:false,mark:0};
const c01=v=>v<0?0:v>1?1:v,ease=u=>u*u*(3-2*u),part=(t,[a,b])=>c01((t-a)/(b-a)),mix=(a,b,k)=>a+(b-a)*k,rad=d=>d*Math.PI/180;

/* ---------- 1. SHAPES. Everything goes into the station's own builder, so it lands in the station's own meshes and materials ---------- */
const bx=(b,c,w,h,d,x,y,z,ry=0,rz=0)=>b.geo(new T.BoxGeometry(w,h,d).rotateZ(rz).rotateY(ry).translate(x,y,z),c);
const cy=(b,c,r0,r1,h,x,y,z,n=14)=>b.geo(new T.CylinderGeometry(r0,r1,h,n).translate(x,y,z),c);
const cz=(b,c,r0,r1,l,x,y,z,n=14)=>b.geo(new T.CylinderGeometry(r0,r1,l,n).rotateX(Math.PI/2).translate(x,y,z),c);
// a smooth skin over rings of points. colOf(i along, j around) gives each patch its colour, or null to leave it open
function skin(b,rings,colOf,mid){
  const M=rings.length,L=rings[0].length,nor=rings.map((r,i)=>r.map((p,j)=>{const a=rings[Math.max(0,i-1)][j],e=rings[Math.min(M-1,i+1)][j],u=r[Math.max(0,j-1)],v=r[Math.min(L-1,j+1)];
    const ax=e[0]-a[0],ay=e[1]-a[1],az=e[2]-a[2],bx=v[0]-u[0],by=v[1]-u[1],bz=v[2]-u[2];let x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,l=Math.hypot(x,y,z);if(l<1e-6){x=0;y=.25;z=.97;l=1}x/=l;y/=l;z/=l;      // the very tip has no width, so it simply faces forward
   
    return x*(p[0]-mid[0])+y*(p[1]-mid[1])+z*(p[2]-mid[2])<0?[-x,-y,-z]:[x,y,z]}));
  const col=new T.Color,put=(i,j)=>{b.p.push(...rings[i][j]);b.n.push(...nor[i][j]);b.c.push(col.r,col.g,col.b);b.o.push(0,0)};
  const tri=(A,B,D)=>{const[a,q,d]=[A,B,D].map(([i,j])=>rings[i][j]),x=(q[1]-a[1])*(d[2]-a[2])-(q[2]-a[2])*(d[1]-a[1]),y=(q[2]-a[2])*(d[0]-a[0])-(q[0]-a[0])*(d[2]-a[2]),z=(q[0]-a[0])*(d[1]-a[1])-(q[1]-a[1])*(d[0]-a[0]);
    if(x*x+y*y+z*z<1e-12)return;const n=nor[A[0]][A[1]],m=nor[D[0]][D[1]],f=x*(n[0]+m[0])+y*(n[1]+m[1])+z*(n[2]+m[2])<0;put(...A);if(f){put(...D);put(...B)}else{put(...B);put(...D)}};
  for(let i=0;i<M-1;i++)for(let j=0;j<L-1;j++){const c=colOf(i,j);if(!c)continue;col.set(c);tri([i,j],[i+1,j],[i+1,j+1]);tri([i,j],[i+1,j+1],[i,j+1])}}

// the outline: how wide and how tall it is along its length (tail at -z, nose at +z)
const TAIL=-4.06,LINE=[[TAIL,.945,.95],[-3.9,.985,.985],[-3.6,1,1],[-2.9,1,1],[1.7,1,1],[2.35,.997,1],[2.62,.99,.985],[3.3,.96,.9],[3.95,.895,.7],[4.4,.8,.46],[4.68,.66,.26],[4.84,.42,.12],[4.9,0,0]];
const LOW=[[1.98,0],[2.4,.2],[2.56,.42],[2.62,.72],[2.62,.86],[2.61,1]];                          // from the floor to the waist
const TOP=[[2.61,1],[2.6,1.14],[2.57,1.45],[2.48,1.85],[2.3,2.24],[1.98,2.56],[1.5,2.79],[.82,2.93],[0,2.98]];   // from the waist over the roof
const ringsOf=(prof,tall)=>LINE.map(([z,w,h])=>prof.map(([x,y])=>[x*w,tall?1+(y-1)*h:y+(1-w)*(1-y)*.55*(z>0),z]));
const both=half=>[...half,...half.slice(0,-1).reverse().map(([x,y])=>[-x,y])];
const waistAt=z=>{let i=1;while(i<LINE.length-1&&LINE[i][0]<z)i++;const a=LINE[i-1],q=LINE[i];return 2.61*mix(a[1],q[1],c01((z-a[0])/(q[0]-a[0])))};

function engines(b){for(const s of[-1,1]){const x=s*3.22,y=1.02;
  bx(b,C.bone2,.72,.26,1.5,s*2.72,1,-2.35);bx(b,C.cap,.5,.4,.9,s*2.75,.92,-2.45);
  b.geo(new T.SphereGeometry(.56,14,5,0,6.2832,0,Math.PI/2).rotateX(Math.PI/2).scale(1,1,.8).translate(x,y,-1.35),C.bone);cz(b,C.bone,.56,.6,1.5,x,y,-2.1);cz(b,C.coral,.625,.625,.34,x,y,-2.05);cz(b,C.bone2,.6,.54,.35,x,y,-3.02);b.geo(new T.CylinderGeometry(.44,.58,.52,14,1,true).rotateX(Math.PI/2).translate(x,y,-3.42),C.kick);
  {const q=new T.CylinderGeometry(.36,.53,.46,14,1,true).rotateX(Math.PI/2).translate(x,y,-3.45),n=q.attributes.normal,ix=q.index.array;for(let i=0;i<n.array.length;i++)n.array[i]*=-1;for(let i=0;i<ix.length;i+=3){const v=ix[i];ix[i]=ix[i+1];ix[i+1]=v}b.geo(q,'#3a2a44')}b.geo(new T.RingGeometry(.5,.58,14).rotateY(Math.PI).translate(x,y,-3.68),C.cap);bx(b,C.coral,.1,.5,.9,x,1.76,-2.55,0,-s*.12)}}
const nozzles=(g,c='#ffb27a')=>{for(const s of[-1,1])g.geo(new T.CircleGeometry(.4,12).rotateY(Math.PI).translate(s*3.22,1.02,-3.26),c)};
const lamps=g=>{for(const s of[-1,1])g.geo(new T.SphereGeometry(.21,12,4,0,6.2832,0,Math.PI/2).rotateX(Math.PI/2).scale(1,1,.5).rotateY(s*.35).translate(s*1.36,.64,4.77),'#fff0cf')};
// the outside of the hull up to the waist: coral, with a dark skirt and a bone line
function waist(b){skin(b,ringsOf(LOW),(i,j)=>j===0?C.kick:j===3?C.bone:C.coral,[0,.6,0]);skin(b,ringsOf(LOW).map(r=>r.map(([x,y,z])=>[-x,y,z])),(i,j)=>j===0?C.kick:j===3?C.bone:C.coral,[0,.6,0]);
  for(const s of[-1,1]){bx(b,C.coral,1.1,1,.08,s*1.92,.5,TAIL);bx(b,'#ff5a46',.2,.3,.05,s*2.1,.72,TAIL-.05);b.geo(new T.TorusGeometry(.24,.06,5,14).rotateY(s*.35).translate(s*1.36,.64,4.78),C.bone)}}
// the top half: bone roof, coral bands, glass all round the front, portholes, a roof rack. It lifts away (fades) when you go in
function lid(b,g){const R=ringsOf(both(TOP),true),n=both(TOP).length-1;
  skin(b,R,(i,j)=>{const k=Math.min(j,n-1-j);           // k: 0 at the waist, 7 on the roof ridge
    if(i<=0||i===2||i===5||i>=10)return C.coral;if(i>=6&&k>=2)return C.glass;return k===0?C.bone2:C.bone},[0,1,0]);
  // the tail wall above the waist, round the way in
  {const t=TAIL,e=R[0],half=e.slice(0,TOP.length),k=half.findIndex(p=>p[0]<=1.36),mid=half[k];for(const s of[-1,1]){const V=([x,y])=>[s*x,y,t],q=(a,c,d,f)=>b.quad(V(a),V(c),V(d),V(f),[0,0,-1],C.bone2);
    for(let i=0;i<k;i++){const a=half[i],c=half[i+1];if(a[1]<2.08&&c[1]<=2.08)q(a,c,[1.36,c[1]],[1.36,a[1]]);else q(a,c,[1.36,2.08],[1.36,Math.min(2.08,a[1])])}
    for(let i=k;i<half.length-1;i++)q(half[i],half[i+1],[half[i+1][0],2.08],[half[i][0],2.08]);q([1.36,2.08],mid,[mid[0],2.08],[1.36,2.08])}}
  for(const s of[-1,1])bx(b,C.cap,.12,1.12,.12,s*1.4,1.53,TAIL-.02);bx(b,C.cap,2.92,.13,.12,0,2.12,TAIL-.02);
  // pillars down the windscreen, following the glass
  for(const j of[6,10]){const at=i=>{const p=R[i][j],q=R[i][j<8?j+1:j-1],k=.25;return new T.Vector3(mix(p[0],q[0],k),mix(p[1],q[1],k),mix(p[2],q[2],k))};for(let i=6;i<10;i++){const a=at(i),q=at(i+1),l=a.distanceTo(q);b.geo(new T.BoxGeometry(.13,.09,l+.04).applyMatrix4(new T.Matrix4().lookAt(q,a,new T.Vector3(j<8?.35:-.35,1,.3))).translate((a.x+q.x)/2,(a.y+q.y)/2,(a.z+q.z)/2),C.bone)}}
  for(const s of[-1,1])for(const z of[-1.75,-.2,1.3]){const y=1.72,x=s*2.51,t=.22,put=(q,k)=>q.translate(x+s*k,y+k*.2,z);b.geo(put(new T.CylinderGeometry(.36,.36,.06,12).rotateZ(-s*(Math.PI/2-t)),0),C.glass);b.geo(put(new T.TorusGeometry(.38,.065,4,14).rotateY(Math.PI/2).rotateZ(s*t),.02),C.coral);if(g)g.geo(put(new T.CylinderGeometry(.33,.33,.02,12).rotateZ(-s*(Math.PI/2-t)),.035),'#ffcf9e')}
  // up on the roof: two rails, a rolled awning, a crate, a kettle-lid hatch and an aerial with a red ball
  for(const s of[-1,1]){bx(b,C.cap,.07,.07,3.5,s*1.05,3.06,-1.35);for(const z of[-2.9,-1.35,.2])bx(b,C.cap,.07,.2,.07,s*1.05,2.95,z)}for(const z of[-2.6,-1.5,-.4])bx(b,C.cap,2.1,.05,.07,0,3.04,z);
  cz(b,C.teal,.17,.17,2.9,-.68,3.22,-1.4,10);for(const z of[-2.4,-.5])cz(b,C.must,.185,.185,.12,-.68,3.22,z,10);bx(b,C.must,.72,.34,.8,.42,3.23,-2.05,.06);bx(b,C.kick,.75,.07,.83,.42,3.23,-2.05,.06);bx(b,C.rose,.6,.26,.6,.38,3.19,-.98,-.1);
  cy(b,C.bone2,.5,.56,.12,0,3.0,1.05,18);b.geo(new T.SphereGeometry(.46,16,5,0,6.2832,0,Math.PI/2).scale(1,.32,1).translate(0,3.05,1.05),C.coral);cy(b,C.cap,.08,.08,.1,0,3.23,1.05,8);
  cy(b,C.cap,.025,.03,.9,-1.25,3.12,1.35,6);b.geo(new T.IcosahedronGeometry(.09,1).translate(-1.25,3.6,1.35),'#ff5a46')}
// under the floor, only ever seen in the scene: a round belly, two skids and four lift jets
function belly(b){skin(b,LINE.map(([z,w])=>[[-1.98*w,0],[-1.7*w,-.26],[-.9*w,-.44],[0,-.48],[.9*w,-.44],[1.7*w,-.26],[1.98*w,0]].map(([x,y])=>[x,y+(1-w)*.55*(z>0),z])),()=>C.hull2,[0,.6,0]);
  for(const s of[-1,1]){bx(b,C.kick,.2,.14,4.6,s*1.25,-.68,-.2);for(const z of[-1.8,1.4]){bx(b,C.cap,.14,.4,.14,s*1.25,-.5,z);cy(b,C.cap,.26,.32,.22,s*1.72,-.32,z,12)}}}
function plate(b,shut){       // the ramp, lying down from its hinge at the tail. shut: standing up, as part of the closed ship
  const q=new K.Build;bx(q,C.cap,2.7,.07,2.06,0,.02,-1.03);bx(q,C.bone2,2.44,.03,1.9,0,.06,-1.03);for(let i=0;i<4;i++)for(const s of[-1,1])bx(q,i%2?C.must:C.kick,1.2,.02,.17,s*.55,.08,-.3-i*.44,s*.34);for(const s of[-1,1])bx(q,C.coral,.12,.1,2.06,s*1.3,.05,-1.03);bx(q,C.coral,2.3,.03,.24,0,-.02,-1.2);bx(q,C.bone,2.3,.03,1.5,0,-.025,-1.05);
  if(!shut){for(const k of['p','n','c','o'])for(const v of q[k])b[k].push(v);return}
  for(let i=0;i<q.p.length;i+=3){b.p.push(q.p[i],-q.p[i+2],q.p[i+1]+TAIL);b.n.push(q.n[i],-q.n[i+2],q.n[i+1])}for(const v of q.c)b.c.push(v);for(const v of q.o)b.o.push(v)}

// inside: ribs, racks for the hold at the back, four seats, and the helm under the windscreen with its small lit map
function cabin(b,g){
  // the wall you see from inside, its top edge, and the flat shelf of the dash that fills the nose
  for(const s of[-1,1]){bx(b,C.bone2,.06,1,7.2,s*2.23,.5,-.42);bx(b,C.cap,.4,.07,7.3,s*2.4,1,-.42);bx(b,C.kick,.08,.2,7.2,s*2.19,.1,-.42);for(let i=0;i<6;i++)bx(b,C.bone,.16,1.16,.14,s*2.17,.58,-3.72+i*1.18);bx(g,C.strip,.03,.05,6.9,s*2.19,.86,-.5);
    bx(b,C.cap,.94,.07,.16,s*1.88,1,TAIL+.02);bx(b,C.bone2,.9,1,.05,s*1.85,.5,TAIL+.09)}
  {const e=LINE.filter(q=>q[0]>3).map(([z,w])=>[2.6*w,z]),pts=[[waistAt(3.1),3.1],...e];for(let i=0;i<pts.length-1;i++){const[a,z0]=pts[i],[q,z1]=pts[i+1];b.quad([-a,1.02,z0],[a,1.02,z0],[q,1.02,z1],[-q,1.02,z1],[0,1,0],i?C.bone2:C.cap)}for(const s of[-1,1]){bx(b,C.kick,.8,.02,.34,s*1.05,1.03,3.72);for(let i=0;i<3;i++)bx(b,C.cap,.74,.03,.05,s*1.05,1.035,3.62+i*.1)}bx(b,C.coral,.34,.03,.34,0,1.03,3.95);b.quad([-2.4,0,3.1],[2.4,0,3.1],[2.4,1.02,3.1],[-2.4,1.02,3.1],[0,0,-1],C.bone2)}
  // floor: a warm runner with a light down each side that leads to the helm
  for(let i=0;i<6;i++)for(const s of[-1,1])bx(b,['#cfc2b0','#d8cbb9','#c8baa9'][(i+(s>0)*2)%3],2.17,.012,1.16,s*1.1,.006,-3.42+i*1.19);
  bx(b,C.bone,1.16,.012,5.7,0,.014,-1);bx(b,'#b9574a',1,.014,5.6,0,.016,-1);for(const s of[-1,1])bx(g,'#ffcf9e',.045,.02,5.7,s*.7,.012,-1);
  // the hold
  for(const s of[-1,1]){const x=s*1.8;bx(b,C.kick,.72,.06,3.06,x,.05,-2.2);bx(b,C.kick,.7,.05,3.06,x,.66,-2.2);for(const z of[-3.7,-2.2,-.7])for(const u of[-.33,.33])bx(b,C.must,.07,1.2,.07,x+u,.6,z);bx(b,C.must,.05,.05,3.06,x-s*.35,1.2,-2.2);bx(b,C.must,.05,.05,3.06,x-s*.35,.3,-2.2)}
  // the seats: one each, backs to the wall
  for(const s of[-1,1])for(const z of[.2,1.15]){const x=s*1.74;bx(b,C.kick,.5,.34,.56,x,.17,z);bx(b,C.coral,.62,.15,.7,x-s*.02,.42,z);bx(b,C.coral,.16,.72,.7,s*2.05,.82,z);bx(b,'#e0694e',.13,.26,.46,s*2.03,1.26,z);for(const u of[-.17,.17]){bx(b,C.bone,.03,.6,.07,s*1.955,.82,z+u);bx(b,C.bone,.5,.02,.07,x,.505,z+u)}for(const u of[-.4,.4])bx(b,C.cap,.5,.08,.09,x+s*.02,.66,z+u)}
  // the helm
  bx(b,C.kick,2.7,.84,.5,0,.42,2.86);bx(b,C.bone,2.86,.09,.72,0,.89,2.84);for(const s of[-1,1])bx(b,C.bone,.8,.09,.6,s*1.66,.89,2.62,s*.5);bx(b,C.coral,2.7,.1,.04,0,.7,2.6);
  cy(b,'#24565c',.45,.48,.06,0,.95,2.94,24);g.geo(new T.TorusGeometry(.43,.022,4,22).rotateX(Math.PI/2).translate(0,.985,2.94),'#8ff0dd');g.geo(new T.TorusGeometry(.13,.02,4,12).rotateX(Math.PI/2).translate(-.17,.985,2.86),'#8ff0dd');bx(g,'#8ff0dd',.3,.012,.025,-.17,.985,2.86);bx(g,'#8ff0dd',.025,.012,.3,-.17,.985,2.86);
  for(let i=0;i<3;i++)bx(g,'#ffcf9e',.045,.014,.03,-.01+i*.09,.985,2.95+i*.045,-.45);g.geo(new T.CylinderGeometry(.05,.05,.02,10).translate(.27,.99,3.09),'#ff7a5c');
  for(const s of[-1,1]){bx(b,C.kick,.72,.46,.08,s*.98,1.24,3.12,s*.22);bx(g,s<0?'#8ff0dd':'#ffcf9e',.6,.34,.02,s*.98-s*.012,1.25,3.07,s*.22);for(let i=0;i<3;i++)bx(g,['#ff7a5c','#f0b84a','#7dffb0'][i],.07,.03,.07,s*(.66+i*.16),.945,2.68)}
  cy(b,C.cap,.045,.045,.26,0,.86,2.52,8);b.geo(new T.TorusGeometry(.21,.035,7,20).rotateX(-.95).translate(0,.98,2.46),C.coral);b.geo(new T.CylinderGeometry(.06,.06,.05,10).rotateX(.62).translate(0,.98,2.46),C.bone);
  // someone lives here: a mug, and a plant that likes the window
  cy(b,C.teal,.075,.065,.15,1.62,1.01,2.6,10);cy(b,'#5b4038',.06,.06,.01,1.62,1.09,2.6,10);cy(b,C.bone,.15,.11,.18,-1.95,1.1,3.5,10);[[0,.3,0,.17],[.12,.38,.04,.12],[-.1,.4,-.05,.12]].forEach(([x,y,z,r],i)=>b.geo(new T.IcosahedronGeometry(r,1).translate(-1.95+x,1+y,3.5+z),['#5e9a5b','#7bb364','#4a8461'][i]))}
// what people bump into: [width, depth, x, z] each. Two for the sides, one for the nose, the engines, the racks, the seats and the helm
const FEET=[[.5,8.1,-2.45,0],[.5,8.1,2.45,0],[1.3,3.1,-3.2,-2.3],[1.3,3.1,3.2,-2.3],[4,2,0,4],[2.9,.8,0,2.85],[.75,3.1,-1.82,-2.2],[.75,3.1,1.82,-2.2],[.8,1.75,-1.8,.68],[.8,1.75,1.8,.68]];
function dress(b,g,o={}){
  if(!K)throw new Error('SHUTTLE.init first');
  waist(b);engines(b);cabin(b,g);lamps(g);nozzles(g,'#6b3b3a');if(o.docked)belly(b);const k=(o.len||N.len)/N.len;if(k!==1)for(const q of[b,g])for(let i=2;i<q.p.length;i+=3)q.p[i]*=k;
  const sit=(x,z)=>({at:[x*.42,z*k],seat:[x*.96,0,z*k],look:x<0?Math.PI/2:-Math.PI/2,pose:'sit'});
  return{feet:FEET.map(([w,d,x,z])=>[w,d*k,x,z*k]),spots:[{at:[0,2.05*k],look:0,pose:'work'},...[-1.74,1.74].flatMap(x=>[sit(x,.2),sit(x,1.15)])]}}

/* ---------- 2. THE PARTS THAT MOVE: a lid that fades, a ramp, and crates in the racks. Made once and moved from place to place ---------- */
const slotAt=i=>{const tier=i>>3,k=i&7,s=k&1?1:-1;return[s*1.8,[.08,.69,1.21][tier],-.98-(k>>1)*.79,((i*37)%7-3)*.02]};
function makeLive(){const root=new T.Group,a=new K.Build,r=new K.Build,c=new K.Build;root.name='shuttle';
  lid(a);plate(r);
  for(let i=0;i<N.slots;i++){const[x,y,z,t]=slotAt(i);bx(c,'#ffffff',.46,.42,.54,x,y+.21,z,t);bx(c,C.kick,.48,.07,.56,x,y+.21,z,t);bx(c,'#fff6ea',.02,.16,.17,x-Math.sign(x)*.235,y+.23,z,t)}
  const lidM=a.mesh(K.grit(K.holed(K.std({blending:T.NoBlending})),'hull')),rampM=r.mesh(K.grit(K.std(),'hull')),crates=c.mesh(K.personMat);
  for(const m of[lidM,rampM,crates]){m.castShadow=m.receiveShadow=true;root.add(m)}lidM.name='shuttle lid';rampM.name='shuttle ramp';crates.name='shuttle crates';rampM.position.z=TAIL+.03;crates.geometry.setDrawRange(0,0);crates.visible=false;
  return{root,lid:lidM,ramp:rampM,crates,per:c.p.length/3/N.slots,fade:1,down:0,n:0,key:''}}
function stand(root,x=0,z=0,deg=0,len=N.len){live??=makeLive();const L=live;if(!root){L.root.removeFromParent();return}
  L.root.position.set(x,0,z);L.root.rotation.y=rad(deg);L.root.scale.z=len/N.len;L.down=run?0:L.root.parent===root?L.down:0;root.add(L.root);S.mark++}
const KIND=['fuel','salvage','power','air'];
function fill(v){live??=makeLive();const L=live,list=typeof v==='number'?Array.from({length:v|0},(_,i)=>KIND[(i*5+(i>>2))%4]):Array.isArray(v)?v:Object.entries(v||{}).flatMap(([k,n])=>Array(Math.ceil((+n||0)/(k==='salvage'?14:10))).fill(k));
  const n=Math.max(0,Math.min(N.slots,list.length)),key=list.slice(0,n).join();if(key===L.key)return n;L.key=key;L.n=n;const q=L.crates.geometry,col=new T.Color,a=q.attributes.color;
  for(let i=0;i<n;i++){col.set(K.STORE[list[i]]?.col||C.must);for(let j=0;j<36;j++)a.setXYZ(i*L.per+j,col.r,col.g,col.b)}a.needsUpdate=true;q.setDrawRange(0,n*L.per);L.crates.visible=n>0;S.mark++;return n}
const at={x:0,z:0};
function near(me){const L=live.root,p=L.parent?.position,dx=me.x-L.position.x-(p?.x||0),dz=me.z-L.position.z-(p?.z||0),c=Math.cos(L.rotation.y),s=Math.sin(L.rotation.y);at.x=dx*c-dz*s;at.z=(dx*s+dz*c)/L.scale.z;return Math.abs(at.x)<2.4&&at.z<4.6&&at.z>TAIL-N.lidNear}
function liveFrame(dt,me,roofs,over){const L=live;if(!L?.root.parent)return;
  const leaving=run&&run.st==='out',want=roofs==='on'||over?1:roofs==='off'?0:me&&near(me)&&!leaving?.08:1,was=Math.round(L.fade*8)+(L.down*20|0);
  L.fade+=(want-L.fade)*(K.calm?1:Math.min(1,dt*(leaving?14:9)));if(Math.abs(want-L.fade)<.01)L.fade=want;
  const m=L.lid.material,see=L.fade<.995;if(m.transparent!==see){m.transparent=see;m.depthWrite=!see;m.blending=see?T.NormalBlending:T.NoBlending}m.opacity=L.fade;L.lid.visible=L.fade>.01;L.lid.castShadow=L.fade>.6;
  if(leaving)L.down=Math.max(0,L.down-dt/N.leave*1.1);else if(!run||run.st==='in'){const d=L.down;L.down=K.calm?1:Math.min(1,d+dt/N.open);if(d<.86&&L.down>=.86&&run)noise.clunk(.7)}
  const d=L.down,u=d<.86?ease(d/.86):1-.035*Math.sin((d-.86)/.14*Math.PI);L.ramp.rotation.x=(1-u)*Math.PI/2;if(Math.round(L.fade*8)+(L.down*20|0)!==was)S.mark++}

/* ---------- 3. THE SCENE, played on the real station: doors under the hub, the drop, the burn, stars going past ---------- */
const HOME=-6.9,LOW_Y=-16.4,SIDE=rad(157);         // the height it parks at under the hub, the height it flies at, and where the camera stands (the sunny side, clear of the brig)
const STREAKS=130;
function makeRig(){const root=new T.Group,ship=new T.Group,bay=new T.Group,q=new K.Build,g=new K.Build,h=new K.Build,hg=new K.Build;root.name='shuttle scene';
  // the ship, shut: one mesh, plus one for what glows
  waist(q);engines(q);lid(q,g);belly(q);plate(q,true);lamps(g);nozzles(g);
  const add=(o,b,mat)=>{const m=b.mesh(mat);m.frustumCulled=false;o.add(m);return m},plain=(c,op)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:op,depthWrite:false});
  add(ship,q,K.shipMat);add(ship,g,K.glowMat);
  const cones=(list,r,l,mat)=>{const b=new K.Build;for(const[x,y,z,dn]of list){const c=new T.ConeGeometry(r,l,12).translate(0,l/2,0).rotateX(dn?Math.PI:-Math.PI/2).translate(x,dn?0:y,dn?z:0);b.geo(c,'#ffffff')}const g2=b.mesh(mat);g2.frustumCulled=false;g2.geometry.deleteAttribute('aOut');ship.add(g2);g2.position.set(0,list[0][3]?list[0][1]:0,list[0][3]?0:list[0][2]);return g2};
  const two=[-1,1].map(s=>[s*3.22,1.02,-3.5,0]),four=[-1,1].flatMap(s=>[-1.8,1.4].map(z=>[s*1.72,-.42,z,1])),jet=cones(two,.48,4.4,K.flameMat),core=cones(two,.27,2.3,plain('#fff3e0',.95)),lift=cones(four,.24,1.5,K.flameMat);
  // the lower deck, hanging under the hub, with two doors in its floor
  const box=(b,x0,x1,z0,z1,y0,y1,c,t)=>b.bar(0,x0,x1,z0,z1,y0,y1,c,t),W=11,D=9.5,T0=-2.5,B0=-7.3;
  for(const[x,z,r]of[[-W+2,-D+2,2],[W-2,-D+2,2],[-W+2,D-2,2],[W-2,D-2,2]])cy(h,C.hull,r,r,T0-B0,x,(T0+B0)/2,z,20);
  box(h,-W+2,W-2,-D,D,B0,T0,C.hull);box(h,-W,W,-D+2,D-2,B0,T0,C.hull);box(h,-W+2.4,W-2.4,-D+2.4,D-2.4,T0,T0+1.3,C.hull2);
  for(const[y,t,e,c]of[[-6.95,.36,.07,C.kick],[-6.35,.3,.05,C.coral],[-2.75,.3,.06,C.bone2]]){box(h,-W+2,W-2,-D-e,D+e,y-t/2,y+t/2,c);box(h,-W-e,W+e,-D+2,D-2,y-t/2,y+t/2,c);for(const[x,z]of[[-W+2,-D+2],[W-2,-D+2],[-W+2,D-2],[W-2,D-2]])cy(h,c,2+e,2+e,t,x,y,z,20)}
  const lit=['#ffd9a0','#ffcf9e','#ffe9c4'];for(let i=0;i<7;i++){const u=-6.6+i*2.2;for(const s of[-1,1]){bx(h,C.kick,1.6,1.25,.1,u,-4.35,s*(D+.02));bx(i%5===2?h:hg,i%5===2?C.glass:lit[i%3],1.36,1,.1,u,-4.35,s*(D+.05))}if(i<6){const v=-5.5+i*2.2;for(const s of[-1,1]){bx(h,C.kick,.1,1.25,1.6,s*(W+.02),-4.35,v);bx(i%4===1?h:hg,i%4===1?C.glass:lit[(i+1)%3],.1,1,1.36,s*(W+.05),-4.35,v)}}}
  for(const s of[-1,1])for(const z of[-6.4,-2.2,2.2,6.4])bx(h,C.hull2,.5,3.6,.4,s*(W+.12),-4.6,z);
  const lamp=[-1,1].flatMap(s=>[-1,1].map(e=>[s*4.7,e*6]));for(const[x,z]of lamp)cy(h,C.kick,.16,.2,.3,x,B0-.12,z,8);
  add(bay,h,K.shipMat);add(bay,hg,K.glowMat);
  const leaf=s=>{const b=new K.Build,p=new T.Group,g3=new K.Build;bx(b,C.hull2,8.2,.22,5.6,0,0,-s*2.8);bx(b,C.must,8.22,.26,.32,0,0,-s*5.44);for(let i=0;i<4;i++)bx(b,C.hull,.4,.1,5,-3+i*2,-.14,-s*2.6);bx(g3,'#ffc890',7.6,.02,5,0,.125,-s*2.6);add(p,b,K.shipMat);add(p,g3,K.glowMat);p.position.set(0,B0-.02,.3+s*5.6);bay.add(p);return p};
  const doors=[leaf(-1),leaf(1)],bulbs=new K.Build;for(const[x,z]of lamp)bulbs.geo(new T.IcosahedronGeometry(.2,1).translate(x,B0-.38,z),'#ffffff');const bulbMat=plain('#ff7a5c',1),bulb=add(bay,bulbs,bulbMat);bulb.geometry.deleteAttribute('aOut');
  // light falling out of the open doors: slabs inside each other, each one shorter, so it thins out on the way down
  const shaftB=new K.Build;for(let n=0;n<6;n++){const w0=3.9-n*.3,w1=w0+1.5-n*.22,d0=5.3-n*.3,d1=d0+1-n*.15,l=8.6-n*1.35,a=[[-w0,-d0],[w0,-d0],[w0,d0],[-w0,d0]],e=[[-w1,-d1],[w1,-d1],[w1,d1],[-w1,d1]];for(let i=0;i<4;i++){const j=(i+1)%4;shaftB.quad([a[i][0],0,a[i][1]+.3],[a[j][0],0,a[j][1]+.3],[e[j][0],-l,e[j][1]+.3],[e[i][0],-l,e[i][1]+.3],[a[i][0]+a[j][0],0,a[i][1]+a[j][1]],'#ffffff')}}
  const shaftMat=plain('#ffc890',.042),shaft=add(bay,shaftB,shaftMat);shaft.geometry.deleteAttribute('aOut');shaft.position.y=B0;
  // stars that stretch as it speeds up. One mesh, its corners are written each frame
  const sg=new T.BufferGeometry,sp=new Float32Array(STREAKS*12),ix=[];for(let i=0;i<STREAKS;i++)ix.push(i*4,i*4+2,i*4+1,i*4+2,i*4+3,i*4+1);sg.setAttribute('position',new T.BufferAttribute(sp,3));sg.setIndex(ix);const starMat=plain('#ffe9d2',0),stars=new T.Mesh(sg,starMat);stars.frustumCulled=false;
  let s=5;const R=()=>(s=s*16807%2147483647)/2147483647,dots=Array.from({length:STREAKS},()=>{const far=R();return{x:mix(-26,26,R()),y:mix(-24,20,R()),z:R()*110,w:mix(.018,.055,far*far),v:mix(.55,1.35,far)}}).filter(d=>Math.hypot(d.x,d.y*.9)>4.4||(d.y-=14,true));
  root.add(ship,bay,stars);root.visible=false;K.scene.add(root);root.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=false});for(const m of[jet,core,lift,stars,shaft])m.renderOrder=4;
  return{root,ship,bay,doors,jet,core,lift,bulbMat,shaft,shaftMat,stars,starMat,dots,sp,go:0}}
const eye={look:null,dir:null,el:0,half:9,side:SIDE};
function aim(x,y,z,el,half,az){const c=K.cam,[W,Ht]=K.size(),k=half/Math.min(W,Ht);eye.look??=new T.Vector3;eye.dir??=new T.Vector3;eye.look.set(x,y,z);eye.dir.set(Math.cos(az)*Math.cos(el),Math.sin(el),Math.sin(az)*Math.cos(el));
  c.position.copy(eye.look).addScaledVector(eye.dir,170);c.lookAt(eye.look);c.near=120;c.left=-W*k;c.right=W*k;c.top=Ht*k;c.bottom=-Ht*k;c.updateProjectionMatrix();c.updateMatrixWorld()}
function drawStars(dt,speed,show){const R=rig;R.starMat.opacity=show*.85;R.stars.visible=show>.01;if(!R.stars.visible)return;R.go+=speed*dt;const p=R.sp,d=eye.dir,P=R.ship.position,sx=-d.y,sy=d.x,l=Math.hypot(sx,sy)||1;let k=0;       // each one is a thin strip along z, turned to face the camera
  for(const q of R.dots){const len=Math.max(q.w*1.6,speed*.055*q.v),z=((q.z-R.go*q.v)%110+110)%110-55,w=q.w*(1+speed*.004),ox=sx/l*w,oy=sy/l*w,x=P.x+q.x,y=P.y+q.y;
    for(const[e,f]of CORNER){p[k++]=x+ox*e;p[k++]=y+oy*e;p[k++]=P.z+z+len*f}}
  R.stars.geometry.attributes.position.needsUpdate=true}
const CORNER=[[1,.5],[1,-.5],[-1,.5],[-1,-.5]];
const flick=(m,v)=>{m.visible=v>.03;const k=Math.max(.01,v*(.88+chance()*.24));m.scale.set(1,m===rig.lift?k:1,m===rig.lift?1:k)};
function pose(o){const R=rig,P=R.ship;P.position.set(o.x||0,o.y,o.z);P.rotation.set(o.pitch||0,0,o.roll||0);R.doors[0].rotation.x=o.doors*1.42;R.doors[1].rotation.x=-o.doors*1.42;R.shaft.visible=o.doors>.02;R.shaftMat.opacity=.042*o.doors;R.shaft.scale.z=Math.max(.05,o.doors);
  flick(R.jet,o.jet||0);flick(R.core,o.jet||0);flick(R.lift,o.lift||0);R.bulbMat.color.set(o.t%.4<.22?'#ff7a5c':'#5a2a35')}
function drawLaunch(t,dt){const L=N.launch,doors=ease(part(t,L.doors)),d=ease(part(t,L.drop)),f=part(t,L.fly),z=78*f**2.7,speed=78*2.7/(L.fly[1]-L.fly[0])*f**1.7,burn=c01((t-L.burn)*3.2),y=mix(HOME,LOW_Y,d)+Math.sin(t*3)*.08*d-Math.sin(c01((t-L.burn)/.5)*Math.PI)*.25-15*ease(c01(f*1.25));
  pose({t,y,z,doors:doors*(1-.0*f),jet:burn*mix(.55,1.35,c01(f*1.6)),lift:t<L.drop[0]+.1?0:c01((L.burn+.35-t)*3)*.9,pitch:-.05*Math.sin(d*Math.PI)+.2*Math.sin(c01(f*1.15)*Math.PI),roll:.05*Math.sin(f*5)});
  const crane=ease(c01((t-1.7)/1.6)),lead=f*f*3.2;aim(0,mix(-9.4,y+1.1,ease(c01((t-.5)/1.1))),z-lead,rad(mix(6,30,crane)),mix(12,8.4,ease(c01(t/1.7)))+f*1.6,SIDE-.36*crane);
  drawStars(dt,speed,c01(f*3.2));noise.hum(burn*(.45+.55*f),.35+f)}
function drawLand(t,dt){const L=N.land,c=part(t,L.come),k=(1-c)**2.4,r=ease(part(t,L.rise)),shut=ease(part(t,L.doors)),y=mix(LOW_Y,HOME,r);
  pose({t,y,z:-38*k,doors:1-shut,jet:.9*(1-c)**1.2,lift:c>.45&&r<1?.9*Math.min(1,(c-.45)*4):0,pitch:.13*Math.sin(c01(c*1.05)*Math.PI)*(1-r)});
  aim(0,mix(-12.8,-9.8,r),-19*k,rad(mix(15,6,ease(c01(t/1.8)))),mix(9.5,11,c01(t/2)),SIDE);drawStars(dt,50*2.4/(L.come[1]-L.come[0])*(1-c)**1.4,c01((1-c)*2-.2)*.7);noise.hum(.75*(1-c)+.25*(1-r),.4+.5*(1-c))}

/* ---------- 4. RUNNING IT. The clock is the game's own, with a hard stop on the real one ---------- */
// run.st: 'out' = the ramp goes up and the picture fades, 'show' = the scene, 'end' = black, then done(), 'in' = the picture comes back
function begin(kind,done,o={}){
  if(run){if(run.st==='in')clear();else{finish()}}
  const r=run={kind,done,build:o.build,title:o.title||'',st:'out',t:0,wall:performance.now(),at:performance.now(),built:false,called:false};S.on=false;
  try{if(!K)throw new Error('SHUTTLE.init first');curtain();shade.hint.textContent=kind==='launch'?'Tap to skip':'';shade.title.textContent=r.title;rig??=makeRig();shade.root.hidden=false;document.body.classList.add('fv-scene');noise.start()}catch(e){console.error(e);r.broken=true}
  r.timer=setTimeout(()=>{if(run===r)finish()},r.broken?0:N.hard);return r}
const callBuild=r=>{if(r.built)return;r.built=true;try{r.build?.()}catch(e){console.error(e)}r.wall=performance.now();r.held=true};
// black screen: make sure the place is built, hand over, then let the picture back in
const home=()=>{if(rig)rig.root.visible=false;if(K&&K.cam.near!==1){K.cam.near=1;K.cam.updateProjectionMatrix()}};
function finish(){const r=run;if(!r||r.called)return;clearTimeout(r.timer);S.on=false;home();callBuild(r);r.called=true;r.st='in';r.t=0;if(shade){shade.black.style.opacity=1;shade.hint.textContent='';shade.title.textContent='';shade.root.style.pointerEvents='none'}document.body.classList.remove('fv-scene');if(live){live.down=0;S.mark++}noise.stop(.35);noise.clunk(1);
  r.timer=setTimeout(()=>{if(run===r)clear()},2500);try{r.done?.()}catch(e){console.error(e)}}
function clear(){const r=run;if(!r)return;clearTimeout(r.timer);run=null;S.on=false;home();document.body.classList.remove('fv-scene');if(shade){shade.root.hidden=true;shade.black.style.opacity=0;shade.root.style.pointerEvents=''}}
function skip(){const r=run;if(!r||r.called||r.quick||performance.now()-r.at<N.deaf)return;r.quick=true;r.q=0;r.q0=+shade.black.style.opacity||0}
function sceneFrame(dt){const r=run;if(!r)return;const now=performance.now(),wall=Math.min(.25,(now-r.wall)/1000);r.wall=now;if(dt>=.0499&&!r.held)dt=Math.max(dt,wall);r.held=false;       // a slow phone still gets the scene in its real length
  const black=v=>shade.black.style.opacity=v;r.t+=dt;
  if(r.st==='in'){const u=c01(r.t/(K.calm?.2:.5));black(1-u);if(u>=1&&(!live?.root.parent||live.down>=1||r.t>2))clear();return}
  if(r.quick){r.q+=dt;black(Math.max(r.q0,c01(r.q/.2)));if(r.q>=.22){finish();return}}
  if(r.st==='out'){if(!r.quick)black(c01((r.t-.1)/(N.leave-.12)));if(r.t<N.leave)return;
    callBuild(r);if(K.calm){finish();return}                       // for people who asked for less motion: only the fade
    r.st='show';r.t=0;S.on=true;rig.root.visible=true;rig.go=0;return}
  if(r.st==='show'){const L=N[r.kind];if(r.kind==='launch'&&!r.k1&&r.t>.06){r.k1=1;noise.clunk(.9)}if(r.kind==='launch'&&!r.k2&&r.t>L.burn-.04){r.k2=1;noise.whoosh()}
    if(!r.quick)black(Math.max(1-c01(r.t/.28),c01((r.t-L.black)/(L.end-L.black-.03))));if(r.t>=L.end)finish()}}
const N_AT=()=>run?.st==='show';
function frame(dt,me,roofs,over){if(!K)return;try{sceneFrame(dt);liveFrame(dt,me,roofs,over);if(N_AT())(run.kind==='launch'?drawLaunch:drawLand)(run.t,dt)}catch(e){console.error(e);if(run&&!run.called)finish();else clear()}}

// the curtain: one element over everything, for the fades, the tap that skips, and the sound switch
function curtain(){if(shade)return;const css=document.createElement('style');css.textContent=`#fvs{position:fixed;inset:0;z-index:15;touch-action:none;-webkit-tap-highlight-color:transparent}#fvs i{position:absolute;inset:0;background:#05030a;opacity:0;pointer-events:none}#fvs u{position:absolute;inset:0;background:radial-gradient(ellipse 80% 72% at 50% 50%,transparent 55%,#05030a99);pointer-events:none;opacity:0}
.fv-scene #fvs u{opacity:1}#fvs p{position:absolute;left:0;right:0;margin:0;text-align:center;pointer-events:none;text-shadow:0 1px 6px #05030a}#fvs .t{top:max(9%,34px);font-size:26px;font-weight:600}#fvs .h{bottom:max(26px,env(safe-area-inset-bottom));font-size:15px;opacity:.75}#fvs button{position:absolute;right:12px;bottom:max(14px,env(safe-area-inset-bottom));width:48px;height:48px;padding:0;background:var(--panel,#33253f);border-radius:12px}body:not(.fv-scene) #fvs button{display:none}
body.fv-scene>:not(canvas):not(#grain):not(#fvs){visibility:hidden!important}`;document.head.append(css);
  const root=document.createElement('div');root.id='fvs';root.hidden=true;root.innerHTML='<u></u><p class="t" aria-live="polite"></p><p class="h"></p><i></i><button type="button"></button>';document.body.append(root);const[,title,hint,black,btn]=root.children;
  shade={root,black,title,hint,btn};btn.addEventListener('pointerdown',e=>e.stopPropagation());btn.onclick=e=>{e.stopPropagation();sound(!sound())};root.addEventListener('pointerdown',e=>{e.preventDefault();skip()});
  addEventListener('keydown',e=>{if(!run||run.called||e.repeat||e.target===btn||!['Space','Enter','Escape'].includes(e.code))return;e.preventDefault();e.stopImmediatePropagation();skip()},true);paintBtn()}
const paintBtn=()=>{if(!shade)return;const on=sound();shade.btn.setAttribute('aria-pressed',false);shade.btn.setAttribute('aria-label',on?'Turn the sound off':'Turn the sound on');shade.btn.innerHTML='<svg viewBox="0 0 24 24"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/>'+(on?'<path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/>':'<path d="M16 9.500l5 5M21 9.500l-5 5"/>')+'</svg>'};

/* ---------- 5. SOUND. The game has none of its own, so this is small, made here, and silent until the player has touched the screen ---------- */
let level=.8,loud=true;const vol=()=>Math.pow(level,1.5)*1.4;                  // the game's volume slider. At 80 percent this is as loud as it was made
try{loud=localStorage.getItem('farvoid-sound')!=='off'}catch(e){}
function sound(v){if(v===undefined)return loud;loud=!!v;try{localStorage.setItem('farvoid-sound',loud?'on':'off')}catch(e){}if(!loud)noise.stop(.05);else if(run&&!run.called){noise.start()}paintBtn();if(S.onsound&&S.told!==loud){S.told=loud;S.onsound(loud)}return loud}
const noise=(()=>{let A=null,out,hiss,H=null;
  const up=()=>{if(!loud||!hot)return false;try{if(!A){const X=window.AudioContext||window.webkitAudioContext;if(!X)return false;A=new X;out=A.createGain();out.gain.value=N.volume*vol();out.connect(A.destination);const n=A.sampleRate;hiss=A.createBuffer(1,n,n);const d=hiss.getChannelData(0);for(let i=0;i<n;i++)d[i]=chance()*2-1}if(A.state==='suspended')A.resume().catch(()=>{});return true}catch(e){A=null;return false}};
  const rustle=(f,q,type='lowpass')=>{const s=A.createBufferSource(),b=A.createBiquadFilter();s.buffer=hiss;s.loop=true;b.type=type;b.frequency.value=f;b.Q.value=q;s.connect(b);return[s,b]};
  return{
    start(){if(!up()||H)return;const g=A.createGain(),lp=A.createBiquadFilter(),o=[0,7,-1195].map(c=>{const v=A.createOscillator();v.type='triangle';v.frequency.value=52;v.detune.value=c;v.connect(lp);v.start();return v});lp.type='lowpass';lp.frequency.value=180;g.gain.value=0;lp.connect(g);const[s,b]=rustle(320,.6),r=A.createGain();r.gain.value=.55;b.connect(r);r.connect(g);s.start();g.connect(out);H={g,o,lp,s,b}},
    hum(v,p){if(!H)return;const t=A.currentTime;H.g.gain.setTargetAtTime(v*.5,t,.07);for(const o of H.o)o.frequency.setTargetAtTime(46+58*p,t,.12);H.lp.frequency.setTargetAtTime(160+620*p,t,.1);H.b.frequency.setTargetAtTime(240+1100*p,t,.12)},
    whoosh(){if(!up())return;const t=A.currentTime,[s,b]=rustle(300,.8,'bandpass'),g=A.createGain();b.frequency.setValueAtTime(220,t);b.frequency.exponentialRampToValueAtTime(1500,t+.5);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.5,t+.12);g.gain.exponentialRampToValueAtTime(.0001,t+1.1);b.connect(g);g.connect(out);s.start(t);s.stop(t+1.2)},
    clunk(v){if(!up())return;const t=A.currentTime,o=A.createOscillator(),g=A.createGain(),[s,b]=rustle(900,.7),q=A.createGain();o.type='sine';o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(42,t+.16);g.gain.setValueAtTime(.8*v,t);g.gain.exponentialRampToValueAtTime(.001,t+.32);o.connect(g);g.connect(out);o.start(t);o.stop(t+.35);q.gain.setValueAtTime(.35*v,t);q.gain.exponentialRampToValueAtTime(.001,t+.07);b.connect(q);q.connect(out);s.start(t);s.stop(t+.1)},
    level(){if(out)out.gain.setTargetAtTime(N.volume*vol(),A.currentTime,.03)},
    stop(f=.2){if(!H)return;const h=H,t=A.currentTime;H=null;h.g.gain.cancelScheduledValues(t);h.g.gain.setTargetAtTime(0,t,f/3);for(const n of[...h.o,h.s])n.stop(t+f+.15)},
    rest(){if(A&&A.state==='running'&&!H)A.suspend().catch(()=>{})},get state(){return A?A.state+(H?' humming':''):'none'}}})();
for(const e of['pointerup','keydown','touchend'])addEventListener(e,()=>{hot=true},{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden){noise.stop(.05);setTimeout(()=>noise.rest(),250)}});

function init(k){const m=k?.mat||{};k={shipMat:m.ship,flameMat:m.flame,glowMat:m.glow,personMat:m.person,...k};const no=NEEDS.filter(q=>!k?.[q]);if(no.length)throw new Error('SHUTTLE needs '+no.join(', '));K=k;T=K.T;C=K.C;return SHUTTLE}
// four seats, then the free corners of the floor
const seats=[[-1.72,.2,Math.PI/2],[1.72,.2,-Math.PI/2],[-1.72,1.15,Math.PI/2],[1.72,1.15,-Math.PI/2],[-1.5,2.12,Math.PI/2],[1.5,2.12,-Math.PI/2],[-1.6,-.44,Math.PI/2],[1.6,-.44,-Math.PI/2]];
return Object.assign(S,{N,init,seats,dress,stand,fill,frame,sound,volume:v=>{level=c01(+v||0);noise.level()},skip,launch:(done,o)=>void begin('launch',done,o),land:(done,o)=>void begin('land',done,o),
  look:()=>({run:run&&{kind:run.kind,st:run.st,t:run.t},live,rig,noise:noise.state})});       // for tests: what it is doing
})();
