'use strict';
// Inti render: tingkat kualitas, uniform bersama, material, dan pasca-proses (bloom).
const T = THREE;
const V3 = (x, y, z) => new T.Vector3(x, y, z);
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
// Acak tetap, supaya kota selalu sama setiap dibuka
function seeded(s) { return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

const QUALITY = [
  { name: 'Rendah', dpr: 1, parts: 1500, mul: .5, seg: 3, refl: .28, post: 0, hq: 0, msaa: 0, crowd: 45, trees: .55, smoke: 12, jets: .5 },
  { name: 'Sedang', dpr: 1.2, parts: 2800, mul: .75, seg: 5, refl: .4, post: 1, hq: 0, msaa: 0, crowd: 85, trees: .8, smoke: 24, jets: .7 },
  { name: 'Tinggi', dpr: 1.7, parts: 5200, mul: 1, seg: 7, refl: .5, post: 1, hq: 1, msaa: 4, crowd: 130, trees: 1, smoke: 40, jets: 1 },
  { name: 'Ultra', dpr: 2.6, parts: 9500, mul: 1.5, seg: 10, refl: .75, post: 1, hq: 1, msaa: 4, crowd: 190, trees: 1, smoke: 64, jets: 1 },
];

const NF = 5; // jumlah cahaya ledakan serentak
const U = {
  uT: { value: 0 }, uPx: { value: 500 }, uMin: { value: 1.3 }, uVp: { value: new T.Vector2(1, 1) },
  uFp: { value: Array.from({ length: NF }, () => new T.Vector4(0, 100, -100, 60)) },
  uFc: { value: Array.from({ length: NF }, () => V3(0, 0, 0)) },
  uHp: { value: V3(0, 1, 0) }, uHc: { value: V3(0, 0, 0) },
  uSkyTop: { value: V3(.004, .008, .02) }, uSkyHor: { value: V3(.05, .045, .05) }, uAmb: { value: V3(.05, .06, .08) },
  uFog: { value: .0007 }, uHype: { value: 0 }, uWin: { value: null }, uLed: { value: null }, uShow: { value: 0 },
  uCyc: { value: .06 }, uWind: { value: 1.5 },
};

const GL_COMMON = `
uniform float uT; uniform vec4 uFp[${NF}]; uniform vec3 uFc[${NF}]; uniform vec3 uHp,uHc,uSkyTop,uSkyHor,uAmb; uniform float uFog;
vec3 lite(vec3 p, vec3 n){
  vec3 l = uAmb*(.65+.35*n.y) + uSkyHor*(.5-.4*n.y);
  for(int i=0;i<${NF};i++){ vec3 d=uFp[i].xyz-p; float q=dot(d,d); float r=uFp[i].w*uFp[i].w;
    l += uFc[i]*max(dot(n,d)/sqrt(q)*.8+.2,0.)*r/(r+q); }
  vec3 h=uHp-p; float q=dot(h,h); l += uHc*max(dot(n,h)/sqrt(q)*.75+.25,0.)*.55/(.12+q);
  return l;
}
vec3 cyc(float x){ return .5+.5*cos(6.2832*(x+vec3(0.,.33,.67))); }
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
`;
const GL_FRAG = `
vec3 tm(vec3 c){ c*=1.15; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.),vec3(.4545)); }
vec3 dither(){ return vec3((hash(gl_FragCoord.xy*.0137)-.5)/200.); }
#ifdef POST
vec3 fin(vec3 c){ return max(c,0.); }
vec3 addc(vec3 c){ return c; }
vec3 dec(vec3 c){ return c; }
#else
vec3 fin(vec3 c){ return tm(c)+dither(); }
vec3 addc(vec3 c){ return tm(c); }
vec3 dec(vec3 c){ return pow(c,vec3(2.2))*.85; }
#endif
`;

const mats = [], DEF = {};
function mat(vs, fs, opt = {}, uni = {}, defs = {}) {
  const m = new T.ShaderMaterial(Object.assign({
    vertexShader: GL_COMMON + vs, fragmentShader: GL_COMMON + GL_FRAG + fs,
    uniforms: Object.assign({}, U, uni),
  }, opt));
  m.own = defs; m.defines = Object.assign({}, DEF, defs); mats.push(m);
  return m;
}
const ADD = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor };

// ---------- Material untuk semua benda padat ----------
// aM: x = pancaran, y = gaya jendela (1 kotak, 2 pita, 3 LED Burj), z = ikut warna instance, w = warna berganti
const LIT_VS = `
attribute vec3 color; attribute vec4 aM;
varying vec3 vC,vN,vW; varying vec2 vU; varying vec4 vM; varying float vF;
#ifndef HQ
varying vec3 vL;
#endif
uniform float uHype;
void main(){
  vec4 p=vec4(position,1.); vec3 n=normal; vC=color;
  #ifdef USE_INSTANCING
    float ph=instanceMatrix[3].x*3.1+instanceMatrix[3].z*1.7;
    #ifdef CROWD
      float j=max(sin(uT*(6.+fract(ph)*2.5)+ph*5.),0.); p.y+=j*j*.22*uHype*step(.25,fract(ph*.37));
      p.x+=sin(uT*(1.2+fract(ph))+ph)*.028*p.y*p.y; p.z+=cos(uT*.9+ph)*.012*p.y*p.y;
    #endif
    #ifdef SWAY
      p.x+=sin(uT*.8+ph+p.y*.3)*.012*p.y; p.z+=cos(uT*.7+ph)*.008*p.y;
    #endif
    p=instanceMatrix*p; n=normalize(mat3(instanceMatrix)*n);
    #ifdef USE_INSTANCING_COLOR
      vC=mix(vC,vC*instanceColor,aM.z);
    #endif
  #endif
  vec4 w=modelMatrix*p; vW=w.xyz; vN=normalize(mat3(modelMatrix)*n); vU=uv; vM=aM;
  float d=distance(w.xyz,cameraPosition); vF=1.-exp(-d*uFog*(1.-.35*clamp(w.y/400.,0.,1.)));
  #ifndef HQ
    vL=lite(vW,vN);
  #endif
  gl_Position=projectionMatrix*viewMatrix*w;
}`;
const LIT_FS = `
varying vec3 vC,vN,vW; varying vec2 vU; varying vec4 vM; varying float vF;
#ifndef HQ
varying vec3 vL;
#endif
uniform sampler2D uWin,uLed; uniform float uShow,uCyc;
void main(){
  vec3 n=normalize(vN);
  #ifdef HQ
    vec3 l=lite(vW,n);
  #else
    vec3 l=vL;
  #endif
  vec3 c=vC*l, e=vC*vM.x;
  if(vM.w>0.) e*=mix(vec3(1.),cyc(vU.x+uT*uCyc)*1.4,vM.w);
  if(vM.y>2.5){
    // Fasad LED Burj Khalifa: sirip vertikal + pola cahaya berjalan
    vec4 t=texture2D(uWin,vU*vec2(1.6,1.));
    float h=vW.y, a=vU.x*40.; float fin1=.55+.45*cos(a*6.2832*.8);
    vec3 warm=vec3(1.,.74,.45)*(.05+t.g*.5);
    float w1=pow(.5+.5*sin(h*.035-uT*1.7+a*.35),3.), w2=pow(.5+.5*sin(h*.012+uT*.6),2.);
    float tw=step(.965,hash(floor(vec2(a*1.3,h*.22))+floor(uT*3.)));
    vec3 led=cyc(h*.0011-uT*.05+w2*.15)*(w1*.9+.12)*fin1+tw*vec3(1.4);
    e+=mix(warm+led*.16,led*1.05+warm*.35,uShow);
    vec2 q=vec2((vW.x-12.)/62.+.5,(h-120.)/290.);
    if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&n.z>.1){ float x=texture2D(uLed,q).r; e=mix(e,vec3(2.2,2.,1.7),x*uShow); }
  } else if(vM.y>.5){
    vec4 t=texture2D(uWin,vU); float w=vM.y<1.5?t.r:t.g;
    e+=mix(vec3(1.,.66,.34),vec3(.72,.86,1.),t.b)*w*1.15;
    e+=uSkyHor*exp(-max(vW.y,0.)*.05)*1.2*(vC+.1);
    #ifdef HQ
      vec3 v=normalize(cameraPosition-vW), r=reflect(-v,n);
      for(int i=0;i<${NF};i++){ vec3 d=uFp[i].xyz-vW; e+=uFc[i]*pow(max(dot(r,normalize(d)),0.),12.)*.35*uFp[i].w*uFp[i].w/(uFp[i].w*uFp[i].w+dot(d,d)); }
    #endif
  }
  c=mix(c+e,uSkyHor*.9,vF*(1.-.45*clamp(dot(e,vec3(.33)),0.,1.)));
  gl_FragColor=vec4(fin(c),1.);
}`;

// ---------- Pasca-proses ----------
const fsTri = new T.BufferGeometry();
fsTri.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
class Post {
  constructor(r) {
    this.r = r; this.scene = new T.Scene(); this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const vs = 'varying vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
    const mk = (fs, u, o = {}) => new T.ShaderMaterial(Object.assign({ vertexShader: vs, fragmentShader: 'varying vec2 v; uniform sampler2D t; uniform vec2 px;' + fs, uniforms: Object.assign({ t: { value: null }, px: { value: new T.Vector2() } }, u), depthTest: false, depthWrite: false }, o));
    this.down = mk(`uniform float th; void main(){ vec3 c=texture2D(t,v).rgb*4.; c+=texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+vec2(px.x,-px.y)).rgb+texture2D(t,v+vec2(-px.x,px.y)).rgb; c/=8.;
      float b=max(c.r,max(c.g,c.b)); if(th>0.) c=min(c,vec3(6.))*smoothstep(th*.4,th*1.6,b); gl_FragColor=vec4(c,1.); }`, { th: { value: 0 } });
    this.up = mk(`uniform float k; void main(){ vec2 p=px; vec3 c=texture2D(t,v+vec2(p.x*2.,0.)).rgb+texture2D(t,v-vec2(p.x*2.,0.)).rgb+texture2D(t,v+vec2(0.,p.y*2.)).rgb+texture2D(t,v-vec2(0.,p.y*2.)).rgb;
      c+=2.*(texture2D(t,v+p).rgb+texture2D(t,v-p).rgb+texture2D(t,v+vec2(p.x,-p.y)).rgb+texture2D(t,v+vec2(-p.x,p.y)).rgb); gl_FragColor=vec4(c/12.*k,1.); }`, { k: { value: 1 } }, ADD);
    this.comp = mk(`uniform sampler2D b; uniform float s; float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      void main(){ vec3 c=texture2D(t,v).rgb+texture2D(b,v).rgb*s; vec2 q=v-.5; c*=1.-dot(q,q)*.65; c*=1.15;
      c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(.4545)); gl_FragColor=vec4(c+(h(gl_FragCoord.xy*.0137)-.5)/180.,1.); }`, { b: { value: null }, s: { value: .55 } });
    this.quad = new T.Mesh(fsTri, this.down); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const gl = r.getContext();
    this.hdr = r.capabilities.isWebGL2 && (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    this.type = this.hdr ? T.HalfFloatType : T.UnsignedByteType;
  }
  dispose() { if (this.main) this.main.dispose(); (this.lv || []).forEach(x => x.dispose()); this.main = null; this.lv = []; }
  size(w, h, msaa) {
    this.dispose();
    const o = { type: this.type, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, stencilBuffer: false };
    if (msaa && this.r.capabilities.isWebGL2) { this.main = new T.WebGLMultisampleRenderTarget(w, h, o); this.main.samples = msaa; }
    else this.main = new T.WebGLRenderTarget(w, h, o);
    const n = clamp(Math.floor(Math.log2(Math.min(w, h))) - 4, 3, 6);
    for (let i = 1; i <= n; i++) { const t = new T.WebGLRenderTarget(Math.max(2, w >> i), Math.max(2, h >> i), Object.assign({ depthBuffer: false }, o)); this.lv.push(t); }
  }
  pass(m, src, dst) {
    m.uniforms.t.value = src.texture; m.uniforms.px.value.set(.5 / src.width, .5 / src.height);
    if (m === this.down) m.uniforms.px.value.multiplyScalar(2);
    this.quad.material = m; this.r.setRenderTarget(dst); this.r.render(this.scene, this.cam);
  }
  run() {
    const L = this.lv; let s = this.main;
    for (let i = 0; i < L.length; i++) { this.down.uniforms.th.value = i ? 0 : .55; this.pass(this.down, s, L[i]); s = L[i]; }
    for (let i = L.length - 1; i > 0; i--) { this.up.uniforms.k.value = .85; this.pass(this.up, L[i], L[i - 1]); }
    this.comp.uniforms.b.value = L[0].texture; this.pass(this.comp, this.main, null);
  }
}

// ---------- Tekstur buatan ----------
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t;
}
function dataTex(w, h, f) {
  const d = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = f(x, y), i = (y * w + x) * 4; for (let k = 0; k < 4; k++) d[i + k] = clamp(c[k] * 255, 0, 255); }
  const t = new T.DataTexture(d, w, h, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
function makeTextures() {
  const R = seeded(77), lit = [];
  for (let i = 0; i < 512; i++) { const floor = R(); lit.push([R() < .42 ? .35 + R() * .65 : R() * .05, R(), floor]); }
  const strip = Array.from({ length: 32 }, () => R() < .55 ? .3 + R() * .7 : .04);
  // R: jendela kotak, G: pita per lantai, B: hangat atau dingin
  U.uWin.value = dataTex(256, 512, (x, y) => {
    const cx = x >> 4, cy = y >> 4, L = lit[cy * 16 + cx], fx = x & 15, fy = y & 15;
    const w = fx > 2 && fx < 13 && fy > 3 && fy < 12 ? L[0] * (fy > 9 ? 1 : .75) : 0;
    const s = fy > 5 && fy < 11 && fx !== 0 ? strip[cy] * (.45 + .55 * lit[cy * 16 + (cx >> 1)][1]) : 0;
    return [w, s, L[1] > .72 ? .9 : L[1] * .25, 1];
  });
  // Normal gelombang yang bisa diulang tanpa sambungan
  const W = Array.from({ length: 14 }, (_, i) => { const f = 1 + (i / 2 | 0); return [Math.round(rnd(-f, f)), Math.round(rnd(-f, f)) || 1, rnd(TAU), 1 / Math.sqrt(f)]; });
  U.uWave = { value: dataTex(128, 128, (x, y) => { let a = 0, b = 0; for (const w of W) { const c = Math.cos((x * w[0] + y * w[1]) / 128 * TAU + w[2]) * w[3]; a += c * w[0]; b += c * w[1]; } return [.5 + a * .035, .5 + b * .035, 1, 1]; }) };
  // Ubin trotoar: R warna, G celah
  const tone = Array.from({ length: 64 }, () => .75 + R() * .5);
  U.uPave = { value: dataTex(256, 256, (x, y) => {
    const row = y >> 5, sx = (x + (row & 1) * 32) & 255, col = sx >> 6, fx = sx & 63, fy = y & 31;
    const g = fx < 2 || fy < 2 ? 0 : 1; return [clamp((g ? tone[row * 4 + col] : .5) * (.86 + R() * .2) * .62, 0, 1), g, R(), 1];
  }) };
}
