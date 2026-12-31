'use strict';
// Pembuat bentuk: prisma, loft, tabung, dan permukaan halus dari SDF (tangan, orang, pohon).
class Geo {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.m = []; this.i = []; }
  v(p, n, u, c, m) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.u.push(u[0], u[1]); this.c.push(c[0], c[1], c[2]); this.m.push(m[0] || 0, m[1] || 0, m[2] || 0, m[3] || 0); return this.p.length / 3 - 1; }
  // n: satu normal atau empat; urutan sisi dibalik otomatis agar menghadap normal
  quad(a, b, c, d, n, uv, col, m) {
    const N = n[0].length ? n : [n, n, n, n], C = col[0].length ? col : [col, col, col, col], M = Array.isArray(m[0]) ? m : [m, m, m, m];
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const g = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    const k = this.v(a, N[0], uv[0], C[0], M[0]); this.v(b, N[1], uv[1], C[1], M[1]); this.v(c, N[2], uv[2], C[2], M[2]); this.v(d, N[3], uv[3], C[3], M[3]);
    if (g[0] * N[0][0] + g[1] * N[0][1] + g[2] * N[0][2] >= 0) this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); else this.i.push(k, k + 2, k + 1, k, k + 3, k + 2);
  }
  // Prisma dari denah [x,z][]; s1 = skala atas terhadap pusat
  prism(pts, y0, y1, col, m, { s1 = 1, cx, cz, smooth = false, top = true, bottom = false, uo = [0, 0], topM } = {}) {
    const n = pts.length; if (cx === undefined) { cx = cz = 0; for (const q of pts) { cx += q[0] / n; cz += q[1] / n; } }
    const nor = pts.map((q, i) => { const r = pts[(i + 1) % n]; let x = r[1] - q[1], z = -(r[0] - q[0]); if (x * ((q[0] + r[0]) / 2 - cx) + z * ((q[1] + r[1]) / 2 - cz) < 0) { x = -x; z = -z; } const l = Math.hypot(x, z) || 1; return [x / l, 0, z / l]; });
    const T1 = q => [cx + (q[0] - cx) * s1, y1, cz + (q[1] - cz) * s1]; let u = uo[0];
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n], w = Math.hypot(a[0] - b[0], a[1] - b[1]) / 38;
      let N = nor[i]; if (smooth) { const A = nor[(i + n - 1) % n], B = nor[(i + 1) % n], h = (p, q) => { const x = p[0] + q[0], z = p[2] + q[2], l = Math.hypot(x, z) || 1; return [x / l, 0, z / l]; }; const n0 = h(A, N), n1 = h(N, B); N = [n0, n1, n1, n0]; }
      this.quad([a[0], y0, a[1]], [b[0], y0, b[1]], T1(b), T1(a), N, [[u, y0 / 112 + uo[1]], [u + w, y0 / 112 + uo[1]], [u + w, y1 / 112 + uo[1]], [u, y1 / 112 + uo[1]]], col, m); u += w;
    }
    if (top) this.cap(pts.map(T1), [0, 1, 0], [cx, y1, cz], col, topM || [m[1] ? 0 : m[0], 0, m[2], 0]);
    if (bottom) this.cap(pts.map(q => [q[0], y0, q[1]]), [0, -1, 0], [cx, y0, cz], col, [m[1] ? 0 : m[0], 0, m[2], 0]);
    return this;
  }
  cap(ring, n, c, col, m) {
    const k = this.v(c, n, [0, 0], col, m), s = ring.length; ring.forEach(q => this.v(q, n, [0, 0], col, m));
    for (let i = 0; i < s; i++) {
      const a = k + 1 + i, b = k + 1 + (i + 1) % s, P = this.p, x = (P[a * 3] - c[0]) * (P[b * 3 + 2] - c[2]) - (P[a * 3 + 2] - c[2]) * (P[b * 3] - c[0]);
      const yUp = -x; // komponen y dari perkalian silang
      if (yUp * n[1] >= 0) this.i.push(k, a, b); else this.i.push(k, b, a);
    }
  }
  box(x, y, z, w, h, d, col, m = [0], o = {}) {
    const r = o.rot || 0, c = Math.cos(r), s = Math.sin(r), f = (a, b) => [x + a * c - b * s, z + a * s + b * c];
    return this.prism([f(-w / 2, -d / 2), f(w / 2, -d / 2), f(w / 2, d / 2), f(-w / 2, d / 2)], y, y + h, col, m, o);
  }
  cyl(x, y, z, r, h, col, m = [0], o = {}) { return this.prism(ring(x, z, r, o.n || 10), y, y + h, col, m, Object.assign({ smooth: true }, o)); }
  // Menara dari profil [y, setengah lebar, pancaran?]; sisi=4 menghasilkan bujur sangkar
  loft(x, z, prof, col, m, sides = 4, rot = 0) {
    for (let k = 0; k + 1 < prof.length; k++) {
      const A = prof[k], B = prof[k + 1], f = sides === 4 ? Math.SQRT2 : 1, off = sides === 4 ? Math.PI / 4 : 0;
      const dy = B[0] - A[0], dr = A[1] - B[1], L = Math.hypot(dy, dr) || 1;
      for (let i = 0; i < sides; i++) {
        const a0 = i / sides * TAU + off + rot, a1 = (i + 1) / sides * TAU + off + rot, am = (a0 + a1) / 2, P = (a, q) => [x + Math.cos(a) * q[1] * f, q[0], z + Math.sin(a) * q[1] * f];
        const N = a => [Math.cos(a) * dy / L, dr / L, Math.sin(a) * dy / L], ns = sides > 6 ? [N(a0), N(a1), N(a1), N(a0)] : N(am);
        const mA = [A[2] ?? m[0], m[1], m[2], m[3]], mB = [B[2] ?? m[0], m[1], m[2], m[3]];
        this.quad(P(a0, A), P(a1, A), P(a1, B), P(a0, B), ns, [[i / sides, A[0] / 112], [(i + 1) / sides, A[0] / 112], [(i + 1) / sides, B[0] / 112], [i / sides, B[0] / 112]], A[3] || col, [mA, mA, mB, mB]);
      }
    }
    return this;
  }
  tube(a, b, r0, r1, col, m = [0], n = 6) {
    const d = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = Math.abs(d.y) > .9 ? V3(1, 0, 0) : V3(0, 1, 0), s = V3().crossVectors(d, u).normalize(), t = V3().crossVectors(d, s);
    for (let i = 0; i < n; i++) {
      const N = k => { const g = k / n * TAU, c = Math.cos(g), q = Math.sin(g); return [s.x * c + t.x * q, s.y * c + t.y * q, s.z * c + t.z * q]; }, n0 = N(i), n1 = N(i + 1), P = (o, q, r) => [o[0] + q[0] * r, o[1] + q[1] * r, o[2] + q[2] * r];
      this.quad(P(a, n0, r0), P(a, n1, r0), P(b, n1, r1), P(b, n0, r1), [n0, n1, n1, n0], [[i / n, 0], [(i + 1) / n, 0], [(i + 1) / n, 1], [i / n, 1]], col, m);
    }
    return this;
  }
  // Menempel hasil jaring SDF
  add(o, col, m = [0]) { const k = this.p.length / 3; for (let i = 0; i < o.p.length; i += 3) this.v([o.p[i], o.p[i + 1], o.p[i + 2]], [o.n[i], o.n[i + 1], o.n[i + 2]], [0, 0], o.c ? o.c[i / 3] : col, o.m ? o.m[i / 3] : m); for (const q of o.i) this.i.push(k + q); return this; }
  build() {
    const g = new T.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new T.BufferAttribute(new Float32Array(a), n));
    f('position', this.p, 3); f('normal', this.n, 3); f('uv', this.u, 2); f('color', this.c, 3); f('aM', this.m, 4);
    g.setIndex(new T.BufferAttribute(this.p.length / 3 > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1)); return g;
  }
}
const ring = (x, z, r, n, a = 0) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU + a) * r, z + Math.sin(i / n * TAU + a) * r]);

// ---------- Surface nets ----------
function nets(f, lo, hi, h) {
  const N = [0, 1, 2].map(k => Math.ceil((hi[k] - lo[k]) / h) + 1), [X, Y, Z] = N, D = new Float32Array(X * Y * Z), id = (x, y, z) => x + X * (y + Y * z);
  for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) D[id(x, y, z)] = f(lo[0] + x * h, lo[1] + y * h, lo[2] + z * h);
  const cell = new Int32Array(X * Y * Z).fill(-1), p = [], n = [], ind = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let z = 0; z < Z - 1; z++) for (let y = 0; y < Y - 1; y++) for (let x = 0; x < X - 1; x++) {
    let mask = 0; const v = []; for (let k = 0; k < 8; k++) { const q = D[id(x + (k & 1), y + (k >> 1 & 1), z + (k >> 2))]; v.push(q); if (q < 0) mask |= 1 << k; }
    if (!mask || mask === 255) continue;
    let a = 0, b = 0, c = 0, s = 0; for (const [i, j] of E) if ((v[i] < 0) !== (v[j] < 0)) { const t = v[i] / (v[i] - v[j]); a += lerp(i & 1, j & 1, t); b += lerp(i >> 1 & 1, j >> 1 & 1, t); c += lerp(i >> 2, j >> 2, t); s++; }
    const P = [lo[0] + (x + a / s) * h, lo[1] + (y + b / s) * h, lo[2] + (z + c / s) * h], e = h * .5;
    let gx = f(P[0] + e, P[1], P[2]) - f(P[0] - e, P[1], P[2]), gy = f(P[0], P[1] + e, P[2]) - f(P[0], P[1] - e, P[2]), gz = f(P[0], P[1], P[2] + e) - f(P[0], P[1], P[2] - e); const l = Math.hypot(gx, gy, gz) || 1;
    cell[id(x, y, z)] = p.length / 3; p.push(...P); n.push(gx / l, gy / l, gz / l);
  }
  const q = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; fl ? ind.push(a, c, b, a, d, c) : ind.push(a, b, c, a, c, d); };
  for (let z = 1; z < Z - 1; z++) for (let y = 1; y < Y - 1; y++) for (let x = 1; x < X - 1; x++) {
    const s = D[id(x, y, z)] < 0, C = (i, j, k) => cell[id(x - i, y - j, z - k)];
    if (s !== D[id(x + 1, y, z)] < 0) q(C(0, 1, 1), C(0, 0, 1), C(0, 0, 0), C(0, 1, 0), !s);
    if (s !== D[id(x, y + 1, z)] < 0) q(C(1, 0, 1), C(1, 0, 0), C(0, 0, 0), C(0, 0, 1), !s);
    if (s !== D[id(x, y, z + 1)] < 0) q(C(1, 1, 0), C(0, 1, 0), C(0, 0, 0), C(1, 0, 0), !s);
  }
  return { p, n, i: ind };
}
// caps: [ax,ay,az, bx,by,bz, ra,rb, kelas]; k = kehalusan sambungan
function capsules(caps, k) {
  const one = (q, x, y, z) => { const dx = q[3] - q[0], dy = q[4] - q[1], dz = q[5] - q[2], px = x - q[0], py = y - q[1], pz = z - q[2], t = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz + 1e-9), 0, 1); const a = px - dx * t, b = py - dy * t, c = pz - dz * t; return Math.sqrt(a * a + b * b + c * c) - lerp(q[6], q[7], t); };
  const f = (x, y, z) => { let d = 9; for (const q of caps) { const e = one(q, x, y, z), h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * .25; } return d; };
  f.cls = (x, y, z) => { let d = 9, c = 0; for (const q of caps) { const e = one(q, x, y, z); if (e < d) { d = e; c = q[8]; } } return c; };
  return f;
}
function sdfMesh(caps, k, lo, hi, h, pal) { // pal: kelas -> [warna, aM]
  const f = capsules(caps, k), o = nets(f, lo, hi, h); o.c = []; o.m = [];
  for (let i = 0; i < o.p.length; i += 3) { const q = pal[f.cls(o.p[i], o.p[i + 1], o.p[i + 2])]; o.c.push(q[0]); o.m.push(q[1]); }
  return o;
}

// ---------- Titik cahaya (lampu, bintang, layar ponsel) ----------
class Lamps {
  constructor() { this.p = []; this.c = []; this.k = []; }
  add(x, y, z, c, size, blink = 0) { this.p.push(x, y, z); this.c.push(...c); this.k.push(size, blink, Math.random()); }
  build(m) { const g = new T.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new T.BufferAttribute(new Float32Array(a), n)); f('position', this.p, 3); f('color', this.c, 3); f('aK', this.k, 3); const o = new T.Points(g, m); o.frustumCulled = false; o.renderOrder = 8; o.layers.enable(1); return o; }
}
// blink: 0 diam, 1 berkedip pelan (suar gedung), 2 kerlip bintang, 3 percikan, 4 warna berjalan
const LAMP_VS = `
attribute vec3 color; attribute vec3 aK; uniform float uPx,uMin; varying vec3 vC;
void main(){ vec4 q=viewMatrix*modelMatrix*vec4(position,1.); float w=-q.z; gl_Position=projectionMatrix*q; float b=1.,s=aK.x;
  if(aK.y>3.5) vC=color*cyc(aK.z*.3+position.x*.02+uT*.12)*1.5; else vC=color;
  if(aK.y>.5&&aK.y<1.5) b=smoothstep(.2,1.,sin(uT*2.2+aK.z*.8)); else if(aK.y<2.5&&aK.y>1.5) b=.6+.4*sin(uT*(1.+aK.z*3.)+aK.z*50.);
  else if(aK.y>2.5&&aK.y<3.5) b=.4+.9*fract(sin(floor(uT*18.)+aK.z*91.)*437.5);
  float px=s*uPx/max(w,.1), mn=uMin*2.2; vC*=b*mix(clamp(px*px/(mn*mn),.35,1.),1.,step(mn,px)); if(aK.y<1.5||aK.y>2.5) vC*=exp(-w*uFog*.5);
  gl_PointSize=clamp(px,mn,uPx*.16); if(w<.2) gl_Position=vec4(2.,2.,2.,1.); }`;
const LAMP_FS = `varying vec3 vC; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); if(r>1.) discard; float a=exp(-r*5.)-.0067; gl_FragColor=vec4(addc(vC*(a*a*1.6+a*.35)),1.); }`;
