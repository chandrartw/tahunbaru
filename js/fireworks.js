'use strict';
// Kembang api: semua lintasan dihitung di GPU. CPU hanya mengirim data sekali saat bintang lahir.
const STRIDE = 20;
const RED = [1, .1, .06], GOLD = [1, .55, .16], GREEN = [.16, 1, .3], BLUE = [.2, .4, 1], PINK = [1, .16, .6], WHITE = [1, .92, .8], CYAN = [.15, .85, 1], ORANGE = [1, .32, .06], VIOLET = [.6, .25, 1];
const COLS = [RED, GOLD, GREEN, BLUE, PINK, WHITE, CYAN, ORANGE, VIOLET];
const mulc = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

const STAR_HEAD = `
attribute vec4 a0,a1,a2,a3,a4; uniform vec2 uVp; uniform float uPx,uMin,uWind,uShore,uWatY; varying vec3 vC; varying vec2 vS;
vec3 P(float t){ float e=(1.-exp(-a4.x*t))/a4.x; vec3 p=a0.xyz+a1.xyz*e+vec3(uWind*.3,-a4.y,0.)*(t-e)/a4.x; float f=p.z<uShore?uWatY:.03; float b=f-p.y; if(b>0.) p.y=f+min(b*.22,1.2)*exp(-b*.1); return p; }
`;
const RIB_VS = STAR_HEAD + `
void main(){ vC=vec3(0.); vS=vec2(0.); gl_Position=vec4(2.,2.,2.,1.); float t=uT-a0.w; if(t<0.||t>a1.w||a3.w<=0.) return;
  float u=t/a1.w, s=position.x, tl=a3.w*min(1.,.25+t*3.); float ts=max(t-s*tl,0.);
  vec4 c0=projectionMatrix*viewMatrix*vec4(P(ts),1.), c1=projectionMatrix*viewMatrix*vec4(P(ts+.02+tl*.02),1.); if(c0.w<.2||c1.w<.2) return;
  vec2 d=(c1.xy/c1.w-c0.xy/c0.w)*uVp; float L=length(d); d=L>1e-4?d/L:vec2(0.,1.);
  float px=a2.w*uPx/c0.w*1.4, w=clamp(px,uMin,uPx*.011); c0.xy+=vec2(-d.y,d.x)*position.y*w*(1.-s*.55)/uVp*c0.w; gl_Position=c0;
  float f=pow(1.-u,.7)*(1.-s); f*=f*.4+.6; vec3 col=mix(a2.rgb,a3.rgb,smoothstep(.3,.62,u-s*.1)); col=mix(col,col*vec3(1.,.62,.3)+vec3(.12,.045,.01)*dot(col,vec3(.4)),s*.75);
  float tw=1.; if(a4.z>0.) tw=mix(1.,step(.45,fract(sin(floor(ts*14.)*12.9+a4.w*78.2)*43758.5))*1.7,a4.z*step(.25,u));
  vC=col*f*tw*clamp(px/uMin,.4,1.); vS=vec2(position.y,s); }`;
const RIB_FS = `varying vec3 vC; varying vec2 vS; void main(){ float a=max(1.-vS.x*vS.x,0.); gl_FragColor=vec4(addc(max(vC,0.)*a),1.); }`;
const GLOW_VS = STAR_HEAD + `
void main(){ vC=vec3(0.); vS=vec2(0.); gl_Position=vec4(2.,2.,2.,1.); float t=uT-a0.w; if(t<0.||t>a1.w) return;
  float u=t/a1.w; vec4 c=projectionMatrix*viewMatrix*vec4(P(t),1.); if(c.w<.2) return;
  float px=a2.w*uPx/c.w*5.5, w=clamp(px,uMin*3.,uPx*1.1); c.xy+=position.xy*w/uVp*c.w; gl_Position=c;
  float tw=1.; if(a4.z>0.) tw=mix(1.,step(.45,fract(sin(floor(t*14.)*12.9+a4.w*78.2)*43758.5))*1.9,a4.z*step(.25,u));
  vC=mix(a2.rgb,a3.rgb,smoothstep(.3,.62,u))*pow(1.-u,.6)*tw*clamp(px/(uMin*3.),.35,1.)*(1.+2.*exp(-t*9.)); vS=position.xy; }`;
const GLOW_FS = `varying vec3 vC; varying vec2 vS; void main(){ float r=dot(vS,vS); if(r>1.) discard; float a=max(exp(-r*5.5)-.0042,0.); float k=exp(-r*42.); gl_FragColor=vec4(addc(vC*(a*.3+k*1.6)+dot(vC,vec3(.33))*k*.8),1.); }`;
const SMOKE_VS = `
attribute vec4 a0,a1,a2; varying vec4 vC; varying vec2 vS; uniform float uWind;
void main(){ float t=uT-a0.w; vC=vec4(0.); vS=position.xy; gl_Position=vec4(2.,2.,2.,1.); if(t<0.||t>a1.w) return; float u=t/a1.w;
  vec3 p=a0.xyz+a1.xyz*(1.-exp(-t*.8))+vec3(uWind*.8*t,0.,0.); float s=a2.w*(.35+1.1*sqrt(u)); vec4 q=viewMatrix*vec4(p,1.); if(-q.z<s*.35+.3) return;
  float g=a2.y*6.28+t*.05; q.xy+=mat2(cos(g),sin(g),-sin(g),cos(g))*position.xy*s; gl_Position=projectionMatrix*q;
  vec3 l=uAmb*.35+uSkyHor*.35; for(int i=0;i<${NF};i++){ vec3 d=uFp[i].xyz-p; float r=uFp[i].w*uFp[i].w*.7; l+=uFc[i]*r/(r+dot(d,d)); } vec3 h=uHp-p; l+=uHc*.25/(.3+dot(h,h));
  vC=vec4(l*(.55+.4*a2.z),a2.x*smoothstep(0.,.08,u)*(1.-u)*(1.-u)); }`;
const SMOKE_FS = `varying vec4 vC; varying vec2 vS; uniform sampler2D uPuff; void main(){ float a=texture2D(uPuff,vS*.5+.5).r*vC.a; if(a<.003) discard; gl_FragColor=vec4(fin(vC.rgb),a); }`;

function instBuf(n, stride, names) {
  const b = new T.InstancedInterleavedBuffer(new Float32Array(n * stride), stride, 1); b.setUsage(T.DynamicDrawUsage);
  for (let i = 0; i < n; i++) b.array[i * stride + 3] = -1e4;
  b.at = names.map((k, i) => [k, new T.InterleavedBufferAttribute(b, 4, i * 4)]); return b;
}
function instGeo(pos, idx, buf, n) {
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx);
  buf.at.forEach(([k, a]) => g.setAttribute(k, a)); g.instanceCount = n; return g;
}
const QUADP = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], QUADI = [0, 1, 2, 0, 2, 3];

class Fireworks {
  constructor(scene) {
    this.scene = scene; this.q = []; this.fl = Array.from({ length: NF }, () => ({ i: 0, d: 5, key: null })); this.alive = 0;
    this.mR = mat(RIB_VS, RIB_FS, Object.assign({ side: T.DoubleSide }, ADD)); this.mG = mat(GLOW_VS, GLOW_FS, Object.assign({}, ADD));
    this.mS = mat(SMOKE_VS, SMOKE_FS, { transparent: true, depthWrite: false }, { uPuff: { value: this.puff() } });
  }
  puff() {
    return canvasTex(128, 128, (g) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 46; i++) { const a = rnd(TAU), d = Math.sqrt(rnd()) * 34, r = rnd(12, 28), x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, h = g.createRadialGradient(x, y, 0, x, y, r); h.addColorStop(0, 'rgba(255,255,255,.13)'); h.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = h; g.fillRect(0, 0, 128, 128); }
    });
  }
  setup(Q) {
    (this.objs || []).forEach(o => { this.scene.remove(o); o.geometry.dispose(); });
    this.mul = Q.mul; this.n = Q.parts; this.head = 0; this.sn = Q.smoke; this.sh = 0;
    const pos = [], idx = []; for (let i = 0; i <= Q.seg; i++) { const s = i / Q.seg; pos.push(s, -1, 0, s, 1, 0); if (i < Q.seg) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    this.buf = instBuf(this.n, STRIDE, ['a0', 'a1', 'a2', 'a3', 'a4']); this.sbuf = instBuf(this.sn, 12, ['a0', 'a1', 'a2']);
    const mk = (p, i, b, n, m, ro) => { const o = new T.Mesh(instGeo(p, i, b, n), m); o.frustumCulled = false; o.renderOrder = ro; o.layers.enable(1); this.scene.add(o); return o; };
    this.objs = [mk(QUADP, QUADI, this.sbuf, this.sn, this.mS, 9), mk(pos, idx, this.buf, this.n, this.mR, 10), mk(QUADP, QUADI, this.buf, this.n, this.mG, 11)];
    this.d0 = this.sd = false; this.wrap = false; this.from = 0;
  }
  // Satu bintang. t0 boleh di masa depan: GPU menyembunyikannya sampai waktunya.
  star(x, y, z, vx, vy, vz, life, c1, c2, size, tail = 0, drag = 1.4, grav = 5, flick = 0, delay = 0) {
    const a = this.buf.array; let i = this.head * STRIDE;
    a[i++] = x; a[i++] = y; a[i++] = z; a[i++] = U.uT.value + delay; a[i++] = vx; a[i++] = vy; a[i++] = vz; a[i++] = life;
    a[i++] = c1[0]; a[i++] = c1[1]; a[i++] = c1[2]; a[i++] = size; a[i++] = c2[0]; a[i++] = c2[1]; a[i++] = c2[2]; a[i++] = tail; a[i++] = drag; a[i++] = grav; a[i++] = flick; a[i] = Math.random();
    this.d0 = true; if (++this.head >= this.n) { this.head = 0; this.wrap = true; }
  }
  // Posisi setelah t detik, sama persis dengan rumus di shader
  static at(p, v, t, k, g) { const e = (1 - Math.exp(-k * t)) / k, r = (t - e) / k; return [p[0] + v[0] * e + U.uWind.value * .3 * r, p[1] + v[1] * e - g * r, p[2] + v[2] * e]; }
  static aim(p, to, t, k, g) { const e = (1 - Math.exp(-k * t)) / k, r = (t - e) / k; return [(to[0] - p[0] - U.uWind.value * .3 * r) / e, (to[1] - p[1] + g * r) / e, (to[2] - p[2]) / e]; }
  smoke(x, y, z, size, life, alpha, vx = 0, vy = 1, vz = 0) {
    const a = this.sbuf.array; let i = this.sh * 12; a[i++] = x; a[i++] = y; a[i++] = z; a[i++] = U.uT.value; a[i++] = vx; a[i++] = vy; a[i++] = vz; a[i++] = life; a[i++] = alpha; a[i++] = Math.random(); a[i++] = Math.random(); a[i] = size;
    this.sh = (this.sh + 1) % this.sn; this.sd = true;
  }
  flash(x, y, z, c, I, R, decay = 5, key = null) {
    if (REDUCED && !key) I *= .4;
    let b = key ? this.fl.findIndex(f => f.key === key) : -1; if (b < 0) { b = 0; let m = 1e9; this.fl.forEach((f, i) => { const s = f.key ? f.i + 1e3 : f.i; if (s < m) { m = s; b = i; } }); }
    const f = this.fl[b]; f.i = I; f.d = decay; f.key = key; f.c = c; U.uFp.value[b].set(x, y, z, R);
  }
  after(t, fn) { this.q.push({ t: U.uT.value + t, fn }); }
  clear() { this.q = []; this.buf.array.fill(0); for (let i = 0; i < this.n; i++) this.buf.array[i * STRIDE + 3] = -1e4; this.wrap = this.d0 = true; for (let i = 0; i < this.sn; i++) this.sbuf.array[i * 12 + 3] = -1e4; this.sd = true; this.fl.forEach(f => { f.i = 0; f.key = null; }); }
  update(dt) {
    const now = U.uT.value; for (let i = 0; i < this.q.length; i++) if (this.q[i].t <= now) { const e = this.q[i]; this.q.splice(i--, 1); e.fn(); }
    this.fl.forEach((f, i) => { const v = U.uFc.value[i]; if (f.i < .002) { f.i = 0; f.key = null; v.set(0, 0, 0); return; } v.set(f.c[0], f.c[1], f.c[2]).multiplyScalar(f.i); f.i *= Math.exp(-f.d * dt); });
  }
  upload() { // hanya bagian yang berubah yang dikirim ke GPU
    if (this.d0) { if (this.wrap) this.buf.updateRange = { offset: 0, count: -1 }; else this.buf.updateRange = { offset: this.from * STRIDE, count: (this.head - this.from) * STRIDE }; this.buf.needsUpdate = true; this.from = this.head; this.d0 = this.wrap = false; }
    if (this.sd) { this.sbuf.updateRange = { offset: 0, count: -1 }; this.sbuf.needsUpdate = true; this.sd = false; }
  }

  // ---------- Ledakan ----------
  burst(type, x, y, z, R, o = {}) {
    const n0 = k => Math.max(6, Math.round(k * this.mul * (o.n || 1))), B = 1.9, sz = R * .0125 * clamp(R / 22, .3, 1);
    const c1 = mulc(o.c1 || pick(COLS), B), c2 = mulc(o.c2 || pick(COLS), B);
    let light = o.c1 || [c1[0] / B, c1[1] / B, c1[2] / B];
    const sphere = (i, n) => { const h = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - h * h), a = i * 2.39996 + this.sp; return [Math.cos(a) * r, h, Math.sin(a) * r]; }; this.sp = rnd(TAU);
    const S = (d, v, life, a, b, s, tail, k, g, f, dl) => this.star(x, y, z, d[0] * v, d[1] * v, d[2] * v, life, a, b, s, tail, k, g, f, dl);
    const ball = (n, k, v, life, a, b, s, tail, g, f = 0, jit = .08) => { for (let i = 0; i < n; i++) S(sphere(i, n), v * rnd(1 - jit, 1 + jit), life * rnd(.85, 1.1), a, b, s, tail, k, g, f); };
    if (type === 'krisan') { ball(n0(130), 1.5, R * 1.5, 2.3, c1, c2, sz, .55, R * .11); ball(n0(40), 1.6, R * .7, 1.7, mulc(WHITE, B), c2, sz * .9, .2, R * .1); }
    else if (type === 'peony') ball(n0(95), 1.7, R * 1.7, 1.9, c1, c2, sz * 1.15, .16, R * .1);
    else if (type === 'willow') { light = GOLD; const g = mulc(GOLD, 1.7), h = mulc([1, .36, .08], 1.1); ball(n0(100), 1.05, R * 1.15, 4.3, g, h, sz * .8, 1.7, R * .16, .35, .16); }
    else if (type === 'palem') { light = GOLD; const n = n0(16); for (let i = 0; i < n; i++) { const a = i / n * TAU + this.sp, e = rnd(.1, .75); for (let j = 0; j < 3; j++) S([Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)], R * 1.6 * (1 - j * .05), 2.6, mulc(GOLD, 2.2), mulc(ORANGE, 1.5), sz * 1.5, .9, 1.35, R * .2); } }
    else if (type === 'cincin') { const n = n0(56), a = rnd(TAU), b = rnd(-.7, .7), m = new T.Euler(1.2 + b, a, 0); for (let i = 0; i < n; i++) { const t = i / n * TAU, v = V3(Math.cos(t), 0, Math.sin(t)).applyEuler(m); S([v.x, v.y, v.z], R * 1.6, 2, c1, c1, sz * 1.2, .14, 1.6, R * .08); } ball(n0(34), 1.6, R * .7, 1.6, c2, c2, sz, .15, R * .09); }
    else if (type === 'strobo') { light = WHITE; ball(n0(110), 1.6, R * 1.6, 3.6, mulc(o.c1 || WHITE, 2.1), mulc(WHITE, 2.4), sz * 1.2, .1, R * .05, 1, .3); }
    else if (type === 'hati' || type === 'teks') {
      const yaw = o.yaw ?? camYaw(), cx = Math.cos(yaw), sx = -Math.sin(yaw), pts = o.pts || heartPts(n0(70)), k = 2.4, a = type === 'hati' ? mulc(PINK, 2.2) : c1, b = type === 'hati' ? mulc(RED, 2.2) : c2; if (type === 'hati') light = PINK;
      const cp = Math.cos(o.pitch || 0), sp = Math.sin(o.pitch || 0); for (const p of pts) S([p[0] * cx - p[1] * sx * sp, p[1] * cp, p[0] * sx + p[1] * cx * sp], R * k, o.life || 2.6, a, b, sz * (type === 'hati' ? 1.5 : 1.3), .08, k, R * .05, 0);
      if (type === 'hati') ball(n0(24), 1.8, R * .5, 1.3, mulc(WHITE, 1.6), a, sz * .8, .1, R * .08);
    }
    else if (type === 'crossette') { const n = n0(16), T1 = .75, k = 1.5, g = R * .1; for (let i = 0; i < n; i++) { const d = sphere(i, n), v = d.map(q => q * R * 1.35); this.star(x, y, z, ...v, T1, c1, c1, sz * 1.5, .4, k, g); const p = Fireworks.at([x, y, z], v, T1, k, g); for (let j = 0; j < 4; j++) { const a = j / 4 * TAU + .6, w = R * .75; this.star(p[0], p[1], p[2], Math.cos(a) * w, Math.sin(a) * w, d[2] * w * .3, 1, c2, c2, sz * 1.2, .3, 2, g, 0, T1); } } SFX.crackle(this.dist(x, y, z), .5, T1); }
    else if (type === 'krek') { ball(n0(60), 1.6, R * 1.5, 1.2, mulc(GOLD, 1.8), mulc(GOLD, 1), sz, .35, R * .1); const n = n0(110); for (let i = 0; i < n; i++) { const d = sphere(i, n), v = d.map(q => q * R * rnd(.7, 1.6)), t = rnd(1, 2.1), p = Fireworks.at([x, y, z], v, t, 1.6, R * .1); this.star(p[0], p[1], p[2], 0, 0, 0, .1, mulc(WHITE, 3), mulc(GOLD, 3), sz * 2, 0, 1, 0, 0, t); } SFX.crackle(this.dist(x, y, z), 1.1, 1); }
    // kilat pusat, cahaya ke kota, asap
    this.star(x, y, z, 0, 0, 0, .28, mulc(light, 2.6), mulc(light, 1), R * .13, 0, 1, 0);
    this.flash(x, y, z, light, o.I ?? 1.1, Math.max(R * 2.2, 18), type === 'willow' ? 1.1 : 2.3);
    if (!o.nosmoke) { const k = this.sn > 30 ? 3 : 1; for (let i = 0; i < k; i++) this.smoke(x + rnd(-R, R) * .3, y + rnd(-R, R) * .25, z + rnd(-R, R) * .3, R * rnd(.5, .8), rnd(7, 11), .3, rnd(-2, 2), rnd(-1, 1), 0); }
    if (!o.mute) SFX.boom(this.dist(x, y, z), clamp(R / 55, .15, 1.4), x, z, type);
  }
  dist(x, y, z) { const c = CAM.position; return Math.hypot(x - c.x, y - c.y, z - c.z); }
  // Meluncur dari p ke titik `to`, lalu meledak
  launch(p, to, time, type, R, o = {}) {
    const k = .55, g = o.g ?? 9, v = Fireworks.aim(p, to, time, k, g), s = o.s || .16, gold = mulc(GOLD, 1.5);
    this.star(p[0], p[1], p[2], v[0], v[1], v[2], time, gold, gold, s, o.tail ?? .42, k, g);
    const n = Math.round(16 * this.mul); for (let i = 0; i < n; i++) { const t = i / n * time * .95, q = Fireworks.at(p, v, t, k, g); this.star(q[0], q[1], q[2], rnd(-2, 2), rnd(-6, -1), rnd(-2, 2), rnd(.3, .7), gold, mulc(ORANGE, .8), s * .35, .08, 1.5, 6, 0, t); }
    if (o.whistle) SFX.whistle(time); if (!o.mute) SFX.thump(this.dist(...p));
    this.after(time, () => this.burst(type, to[0], to[1], to[2], R, o));
  }
  // Komet berekor tanpa ledakan
  comet(x, y, z, vx, vy, vz, life, c, size, tail = .6, k = .9, g = 9) { this.star(x, y, z, vx, vy, vz, life, mulc(c, 2), mulc(c, 1.4), size, tail, k, g); }
}
function heartPts(n) { return Array.from({ length: n }, (_, i) => { const t = i / n * TAU, s = Math.sin(t); return [s * s * s * .98, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16.5 + .1]; }); }
function textPts(str, n) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 80; const g = c.getContext('2d', { willReadFrequently: true }); g.font = '900 74px Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(str, 128, 44, 250);
  const d = g.getImageData(0, 0, 256, 80).data, on = (x, y) => d[(y * 256 + x) * 4 + 3] > 128; let A = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 128) A++;
  const st = Math.max(3, Math.sqrt(A / n)), out = []; for (let y = 1; y < 80; y += st) for (let x = 1; x < 256; x += st) if (on(x | 0, y | 0)) out.push([(x - 128) / 90, (42 - y) / 90]); return out;
}

// ---------- Daftar kembang api pemain ----------
const ITEMS = [
  { id: 'roket', g: 0, name: 'Roket', cd: .3, prop: 'roket', pts: 5, hint: 'Meluncur ke titik bidik, ke mana saja' },
  { id: 'krisan', g: 0, name: 'Krisan', cd: .6, prop: 'tabung', c: RED, pts: 8, hint: 'Bola besar dua warna' },
  { id: 'willow', g: 0, name: 'Willow', cd: .7, prop: 'tabung', c: GOLD, pts: 8, hint: 'Hujan emas yang jatuh pelan' },
  { id: 'hati', g: 0, name: 'Hati', cd: .6, prop: 'tabung', c: PINK, pts: 8, hint: 'Bentuk hati di langit' },
  { id: 'strobo', g: 0, name: 'Kelip', cd: .6, prop: 'tabung', c: WHITE, pts: 8, hint: 'Ratusan titik putih berkelip' },
  { id: 'cake', g: 0, name: 'Cake 25', cd: 3, prop: 'dupa', pts: 14, hint: 'Dua puluh lima tembakan beruntun' },
  { id: 'mancur', g: 1, name: 'Air mancur', cd: 1.2, prop: 'dupa', pts: 7, hint: 'Muncul di lantai yang kamu lihat' },
  { id: 'gasing', g: 1, name: 'Gasing', cd: 1, prop: 'dupa', pts: 6, hint: 'Berputar liar di lantai' },
  { id: 'petasan', g: 1, name: 'Petasan', cd: 1.5, prop: 'dupa', pts: 7, hint: 'Renteng merah yang ribut' },
  { id: 'kawat', g: 2, name: 'Kawat', cd: .5, prop: 'kawat', pts: 6, hold: 28, hint: 'Tahan tombol untuk melukis cahaya' },
  { id: 'tembak', g: 2, name: 'Tabung', cd: .8, prop: 'lilin', pts: 9, hold: 8.5, hint: 'Sepuluh bola api ke arah pandangan' },
  { id: 'suar', g: 2, name: 'Suar', cd: .5, prop: 'suar', pts: 6, hold: 22, hint: 'Tahan tombol untuk mengayunkan' },
];
