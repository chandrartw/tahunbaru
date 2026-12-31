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
  { name: 'Rendah', dpr: 1, parts: 2300, mul: .5, seg: 3, refl: .28, post: 0, hq: 0, msaa: 0, crowd: 45, trees: .55, smoke: 12, jets: .5 },
  { name: 'Sedang', dpr: 1.2, parts: 3800, mul: .75, seg: 5, refl: .4, post: 1, hq: 0, msaa: 0, crowd: 85, trees: .8, smoke: 24, jets: .7 },
  { name: 'Tinggi', dpr: 1.7, parts: 6500, mul: 1, seg: 7, refl: .5, post: 1, hq: 1, msaa: 4, crowd: 130, trees: 1, smoke: 40, jets: 1 },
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
  uCyc: { value: .06 }, uWind: { value: 1.5 }, uSkyT: { value: null }, uGrS: { value: V3(.01, .016, .03) }, uGrH: { value: V3(1, .98, .94) },
  uShore: { value: -1e5 }, uWatY: { value: 0 }, uGlow: { value: V3(.3, .16, .07) },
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
const GL_GRADE = `
// Color grading: bayangan sejuk, sorotan hangat, kontras lembut
vec3 grade(vec3 c){ float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.1); c=mix(c,c*c*(3.-2.*c),.32); float k=1.-l; return c*mix(vec3(1.),uGrH,l)+uGrS*k*k*k*k; }
`;
const GL_FRAG = `
uniform vec3 uGrS,uGrH,uGlow; uniform sampler2D uSkyT;
// Langit dipanggang sekali ke tekstur (rgb = akar warna, a = kerapatan awan)
vec4 skyT(vec3 d){ vec4 t=texture2D(uSkyT,vec2(atan(d.z,d.x)*.159155+.5,.01+.98*sqrt(clamp(d.y,0.,1.)))); t.rgb*=t.rgb; return t; }
${GL_GRADE}
vec3 tm(vec3 c){ c*=1.15; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.),vec3(.4545)); }
vec3 dither(){ return vec3((hash(gl_FragCoord.xy*.0137)-.5)/200.); }
#ifdef POST
vec3 fin(vec3 c){ return max(c,0.); }
vec3 addc(vec3 c){ return c; }
vec3 dec(vec3 c){ return c; }
#else
vec3 fin(vec3 c){ return grade(tm(c))+dither(); }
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
varying vec3 vC,vN,vW,vP; varying vec2 vU; varying vec4 vM; varying float vF;
#ifndef HQ
varying vec3 vL;
#endif
uniform float uHype;
void main(){
  vec4 p=vec4(position,1.); vec3 n=normal; vC=color; vP=position;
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
  float d=distance(w.xyz,cameraPosition); vF=1.-exp(-d*uFog*(.45+.75*exp(-max(w.y,0.)*.011)));
  #ifndef HQ
    vL=lite(vW,vN);
  #endif
  gl_Position=projectionMatrix*viewMatrix*w;
}`;
const LIT_FS = `
varying vec3 vC,vN,vW,vP; varying vec2 vU; varying vec4 vM; varying float vF;
#ifndef HQ
varying vec3 vL;
#endif
uniform sampler2D uWin,uLed; uniform float uShow,uCyc;
void main(){
  vec3 n=normalize(vN), V=normalize(vW-cameraPosition); vec3 A=vC;
  #ifdef LEAF
    // Tepi rimbun: buang potongan kecil di pinggir siluet
    vec3 q3=floor(vP*7.5); float hs=fract(sin(dot(q3,vec3(12.9,78.2,37.7)))*43758.5); if(hs>.28+1.25*abs(dot(n,V))) discard; A*=.55+.9*hs;
  #endif
  #ifdef HQ
    vec3 l=lite(vW,n);
  #else
    vec3 l=vL;
  #endif
  vec3 c=A*l, e=vC*vM.x;
  if(vM.w>0.) e*=mix(vec3(1.),cyc(vU.x+uT*uCyc)*1.4,vM.w);
  float rim=pow(1.-abs(dot(n,V)),3.);
  #ifdef CROWD
    c=A*l*.75+uSkyHor*rim*1.5+uGlow*rim*.25;
  #endif
  if(vM.y>3.5){
    // Monas: marmer disorot dari bawah; saat pertunjukan menjadi video mapping merah putih
    float h=vW.y; vec3 m=vec3(0.); float a=vU.x*4.;
    float fl=fract(a), sw=smoothstep(.0,.06,fract(h*.016-uT*.16))-smoothstep(.5,.56,fract(h*.016-uT*.16));
    m=mix(vec3(1.1,1.02,.95),vec3(1.25,.04,.03),sw);
    float par=sin(h*.55+abs(fl-.5)*11.+uT*1.4)*sin(h*.21-uT*.7); m*=.55+.75*smoothstep(-.1,.5,par);
    m+=vec3(1.3,.75,.2)*pow(.5+.5*sin(h*.09-uT*3.2),22.);
    e=mix(e,m*.42,uShow); c*=mix(1.,.45,uShow);
  } else if(vM.y>2.5){
    // Fasad LED Burj Khalifa: baja dan kaca bercahaya sampanye, pola penuh saat pertunjukan
    vec4 t=texture2D(uWin,vU*vec2(1.6,1.)); float h=vW.y, a=vU.x*40., fn=.5+.5*cos(a*5.03);
    vec3 r=reflect(V,n); c+=skyT(vec3(r.x,abs(r.y),r.z)).rgb*(.25+.75*rim);
    vec3 warm=vec3(1.,.76,.5)*(.035+.12*fn*fn+t.g*.34)*(.55+.45*exp(-h*.004)); warm+=vec3(1.,.8,.55)*.5*smoothstep(.93,1.,fract(h/28.));
    float w1=pow(.5+.5*sin(h*.035-uT*1.7+a*.35),3.), w2=pow(.5+.5*sin(h*.012+uT*.6),2.);
    float tw=step(.975,hash(floor(vec2(a*1.3,h*.22))+floor(uT*3.)));
    vec3 led=mix(cyc(h*.0011-uT*.05+w2*.15),vec3(1.,.85,.6),.25)*(w1*.95+.1)*(.35+.65*fn)+tw*vec3(1.4);
    e+=mix(warm+tw*vec3(.5,.42,.3),led*.8+warm*.3,uShow); c*=mix(1.,.4,uShow);
    vec2 q=vec2((vW.x-12.)/62.+.5,(h-120.)/290.);
    if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&n.z>.1){ float x=texture2D(uLed,q).r; e=mix(e*mix(1.,.35,uShow),vec3(2.4,2.15,1.8),x*uShow); }
  } else if(vM.y>.5){
    // Gedung: jendela menyala berkelompok, kaca memantulkan langit
    vec4 t=texture2D(uWin,vU); float st=step(1.5,vM.y), w=mix(t.r,t.g,st);
    vec3 wc=mix(vec3(1.,.56,.24),vec3(1.,.83,.6),smoothstep(0.,.5,t.b)); wc=mix(wc,vec3(.66,.84,1.),smoothstep(.62,.9,t.b));
    vec3 r=reflect(V,n); float F=.1+.9*rim; c+=skyT(vec3(r.x,abs(r.y),r.z)).rgb*mix(t.a,.7,st)*F*1.1;
    e+=wc*w*w*1.55; float g0=exp(-max(vW.y,0.)*.028); e+=uGlow*g0*(vC*3.+.06)*.9; c*=.55+.45*(1.-g0);
    #ifdef HQ
      for(int i=0;i<${NF};i++){ vec3 d=uFp[i].xyz-vW; e+=uFc[i]*pow(max(dot(r,normalize(d)),0.),14.)*.4*uFp[i].w*uFp[i].w/(uFp[i].w*uFp[i].w+dot(d,d)); }
    #endif
  }
  vec3 fg=skyT(normalize(vec3(V.x,.012+max(V.y,0.)*.35,V.z))).rgb;
  for(int i=0;i<${NF};i++) fg+=uFc[i]*.012*step(20.,uFp[i].w);
  c=mix(c+e,fg,vF*(1.-.5*clamp(dot(e,vec3(.33)),0.,1.)));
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
    this.comp = mk(`uniform sampler2D b; uniform float s,tm; uniform vec3 uGrS,uGrH; ${GL_GRADE} float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      void main(){ vec3 c=texture2D(t,v).rgb+texture2D(b,v).rgb*s*vec3(1.06,1.,.95); vec2 q=v-.5; c*=1.-dot(q,q)*.65; c*=1.15;
      c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=grade(pow(clamp(c,0.,1.),vec3(.4545))); float gr=h(gl_FragCoord.xy*.0137+fract(tm)*.31)-.5; gl_FragColor=vec4(c+gr*.022*(1.-.6*c),1.); }`, { b: { value: null }, s: { value: .55 }, tm: U.uT, uGrS: U.uGrS, uGrH: U.uGrH });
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
  // Jendela: 32 kolom x 64 lantai. R jendela satuan, G pita per lantai, B suhu warna, A kaca
  const R = seeded(77), C = 32, F = 64, lit = [], fl = Array.from({ length: F }, () => ({ on: R() < .34 ? .55 + R() * .45 : R() < .2 ? .16 : 0, w: R() })), zone = Array.from({ length: 8 * 16 }, () => R());
  for (let y = 0; y < F; y++) for (let x = 0; x < C; x++) { const z = zone[(y >> 2) * 8 + (x >> 2)], p = z < .3 ? .06 : z < .75 ? .26 : .6; lit.push({ a: R() < p ? .35 + R() ** 2 * .65 : R() < .1 ? .1 : 0, w: clamp(z * .55 + R() * .45, 0, 1), b: R() < .35 ? .35 + R() * .5 : 1, k: R() }); }
  U.uWin.value = dataTex(512, 1024, (x, y) => {
    const cx = x >> 4, cy = y >> 4, L = lit[cy * C + cx], fx = x & 15, fy = y & 15, pane = fx > 1 && fx < 14 && fy > 3 && fy < 14, mul = fx === 7 ? .35 : 1;
    const blind = fy > 13 - (1 - L.b) * 10 ? .35 : 1, a = pane ? L.a * mul * blind * (.75 + .25 * (13 - fy) / 10) : 0, Q = fl[cy], on = fy > 4 && fy < 12, seg = lit[cy * C + (cx >> 1)];
    return [a, on ? Q.on * (seg.k < .72 ? .5 + .5 * seg.k : .08) * (fx === 0 ? .3 : 1) : 0, Q.on && fy ? lerp(L.w, Q.w, .4) : L.w, pane ? 1 : .12];
  });
  // Normal gelombang yang bisa diulang tanpa sambungan
  const W = Array.from({ length: 14 }, (_, i) => { const f = 1 + (i / 2 | 0); return [Math.round(rnd(-f, f)), Math.round(rnd(-f, f)) || 1, rnd(TAU), 1 / Math.sqrt(f)]; });
  U.uWave = { value: dataTex(128, 128, (x, y) => { let a = 0, b = 0; for (const w of W) { const c = Math.cos((x * w[0] + y * w[1]) / 128 * TAU + w[2]) * w[3]; a += c * w[0]; b += c * w[1]; } return [.5 + a * .035, .5 + b * .035, 1, 1]; }) };
  // Lempeng batu 1,2 x 0,6 m. R warna, G permukaan (0 = nat), B dan A riak halus
  const tone = Array.from({ length: 16 }, () => .82 + R() * .3), sm = Array.from({ length: 33 * 33 }, () => R()), sn = (x, y) => { const f = 32 / 512, X = x * f, Y = y * f, i = X | 0, j = Y | 0, u = X - i, v = Y - j, q = (a, b) => sm[(b % 32) * 33 + a % 32]; return lerp(lerp(q(i, j), q(i + 1, j), u), lerp(q(i, j + 1), q(i + 1, j + 1), u), v); };
  U.uPave = { value: dataTex(512, 512, (x, y) => { const row = y >> 7, sx = (x + (row & 1) * 128) & 511, col = sx >> 8, fx = sx & 255, fy = y & 127, e = Math.min(fx, 255 - fx, fy, 127 - fy), g = e < 1.5 ? 0 : e < 4 ? .7 : 1, n = sn(x, y); return [(.5 + .5 * g) * tone[row * 2 + col] * (.72 + n * .22 + R() * .13) * .72, g, .5 + (n - .5) * .5 + (R() - .5) * .16, .5 + (sn(y, x) - .5) * .5 + (R() - .5) * .16]; }) };
}
