// The last touches on the picture: contact shadows, glow round bright things, film tone, a little colour and a soft dark edge.
// Only the bare three.js is used, so the passes are written out here.
const T = window.THREE;
const V = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const pass = (uniforms, fragmentShader, o = {}) => new T.ShaderMaterial({ uniforms, vertexShader: V, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false, ...o });
const LV = 5;
export class Post {
  constructor(r, samples) {
    this.r = r; this.ao = true; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new T.Mesh(g); this.q.frustumCulled = false; this.s = new T.Scene(); this.s.add(this.q);
    const F = { type: T.HalfFloatType, depthBuffer: false, magFilter: T.LinearFilter, minFilter: T.LinearFilter };
    this.main = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples }); this.main.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
    this.mips = Array.from({ length: LV }, () => new T.WebGLRenderTarget(4, 4, F)); this.aoT = new T.WebGLRenderTarget(4, 4, { depthBuffer: false, magFilter: T.LinearFilter, minFilter: T.LinearFilter });
    const t = v => ({ value: v }), px = () => t(new T.Vector2());
    // shrink: four soft taps. The first step keeps only what is brighter than paper
    this.down = pass({ m: t(null), p: px(), first: t(0) }, `varying vec2 u;uniform sampler2D m;uniform vec2 p;uniform float first;vec3 s(vec2 o){vec3 c=min(texture2D(m,u+o*p).rgb,vec3(24.));if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.95,2.1,l)/(1.+l*.06);}return c;}
void main(){gl_FragColor=vec4((s(vec2(0.))*4.+s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.))+(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,-2.))+s(vec2(0.,2.)))*.5)/10.,1.);}`);
    this.up = pass({ m: t(null), p: px(), k: t(1) }, `varying vec2 u;uniform sampler2D m;uniform vec2 p;uniform float k;void main(){vec3 c=texture2D(m,u).rgb*4.;c+=(texture2D(m,u+vec2(p.x,0.)).rgb+texture2D(m,u-vec2(p.x,0.)).rgb+texture2D(m,u+vec2(0.,p.y)).rgb+texture2D(m,u-vec2(0.,p.y)).rgb)*2.;c+=texture2D(m,u+p).rgb+texture2D(m,u-p).rgb+texture2D(m,u+vec2(p.x,-p.y)).rgb+texture2D(m,u+vec2(-p.x,p.y)).rgb;gl_FragColor=vec4(c/16.*k,1.);}`, { blending: T.AdditiveBlending, transparent: true });
    // contact shadow: look round each spot for things that stand in front of it
    this.aoM = pass({ d: t(null), inv: t(new T.Matrix4()), pj: t(new T.Matrix4()), p: px() }, `varying vec2 u;uniform highp sampler2D d;uniform mat4 inv;uniform mat4 pj;uniform vec2 p;
vec3 at(vec2 q){vec4 v=inv*vec4(vec3(q,texture2D(d,q).x)*2.-1.,1.);return v.xyz/v.w;}
void main(){vec2 u=u+p*.5;vec3 o=at(u);if(o.z<-150.){gl_FragColor=vec4(1.);return;}vec3 a=at(u+vec2(p.x,0.))-o,b=o-at(u-vec2(p.x,0.)),c=at(u+vec2(0.,p.y))-o,e=o-at(u-vec2(0.,p.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
float g=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))),s=0.,R=1.15*pj[1][1]*.5/-o.z;vec2 as=vec2(pj[0][0]/pj[1][1],1.);
for(int i=0;i<10;i++){float f=(float(i)+g)/10.,t=(float(i)+g)*2.4;vec3 v=at(u+vec2(cos(t),sin(t))*as*R*sqrt(f))-o;float l=dot(v,v);s+=max(0.,dot(v,n)-.06)/(l+.12)*smoothstep(3.2,.6,l);}
gl_FragColor=vec4(vec3(clamp(1.-s*.21,0.,1.)),1.);}`);
    this.out = pass({ m: t(null), b: t(null), a: t(null), ap: px(), hasA: t(1), glow: t(.5), ex: t(1.1), tint: t(new T.Color(1, 1, 1)), asp: t(1), tm: t(0), hurt: t(0) }, `varying vec2 u;uniform sampler2D m,b,a;uniform vec2 ap;uniform float hasA,glow,ex,asp,tm,hurt;uniform vec3 tint;
vec3 fit(vec3 v){vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081;return a/b;}
vec3 aces(vec3 c){const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);return clamp(B*fit(A*(c*ex/.6)),0.,1.);}
void main(){vec2 q=u-.5;float r=dot(q*vec2(min(asp,1.4),1.),q*vec2(min(asp,1.4),1.));vec3 c=texture2D(m,u).rgb;
if(hasA>.5){float s=texture2D(a,u+ap*vec2(-.75,-.75)).r+texture2D(a,u+ap*vec2(.75,-.75)).r+texture2D(a,u+ap*vec2(-.75,.75)).r+texture2D(a,u+ap*vec2(.75,.75)).r;c*=mix(vec3(.12,.1,.16),vec3(1.),s*.25);}
c+=texture2D(b,u).rgb*glow;c*=tint*(1.-smoothstep(.16,.95,r)*.55);c=aces(c);
float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.05);c=mix(c*vec3(.965,.985,1.05),c*vec3(1.03,1.005,.965),smoothstep(.1,.75,l));c=clamp(c,0.,1.);
c=mix(c*12.92,1.055*pow(c,vec3(.41666))-.055,step(.0031308,c));c+=(fract(sin(dot(gl_FragCoord.xy+tm,vec2(12.9898,78.233)))*43758.5)-.5)*.018;gl_FragColor=vec4(c,1.);}`);
  }
  size(w, h) { this.main.setSize(w, h); let a = w, b = h; for (const m of this.mips) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); m.setSize(a, b); } this.aoT.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1)); this.w = w; this.h = h; }
  go(mat, to) { this.q.material = mat; this.r.setRenderTarget(to); this.r.render(this.s, this.cam); }
  render(scene, cam, tm, tint) {
    const r = this.r, M = this.mips, auto = r.autoClear; r.setRenderTarget(this.main); r.autoClear = true; r.render(scene, cam); r.autoClear = false; const shade = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    if (this.ao) { const U = this.aoM.uniforms; U.d.value = this.main.depthTexture; U.inv.value.copy(cam.projectionMatrixInverse); U.pj.value.copy(cam.projectionMatrix); U.p.value.set(1 / this.w, 1 / this.h); this.go(this.aoM, this.aoT); }
    let from = this.main; M.forEach((m, i) => { const U = this.down.uniforms; U.m.value = from.texture; U.p.value.set(1 / from.width, 1 / from.height); U.first.value = i ? 0 : 1; this.go(this.down, m); from = m; });
    for (let i = LV - 1; i > 0; i--) { const U = this.up.uniforms; U.m.value = M[i].texture; U.p.value.set(1 / M[i].width, 1 / M[i].height); U.k.value = .9; this.go(this.up, M[i - 1]); }
    const U = this.out.uniforms; U.m.value = this.main.texture; U.b.value = M[0].texture; U.a.value = this.aoT.texture; U.ap.value.set(1 / this.aoT.width, 1 / this.aoT.height); U.hasA.value = this.ao ? 1 : 0; U.asp.value = this.w / this.h; U.tm.value = tm % 7; if (tint) U.tint.value.copy(tint); this.go(this.out, null); r.autoClear = auto; r.shadowMap.autoUpdate = shade;
  }
}
