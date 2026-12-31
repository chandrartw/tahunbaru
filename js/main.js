'use strict';
// Permainan: kontrol, waktu, aksi kembang api, pertunjukan tengah malam, dan kualitas otomatis.
const $ = id => document.getElementById(id);
const REDUCED = matchMedia('(prefers-reduced-motion:reduce)').matches;
const CAM = new T.PerspectiveCamera(65, 1, .25, 4000); CAM.rotation.order = 'YXZ';
const camYaw = () => CAM.rotation.y;
const now0 = new Date(), YEAR = now0.getMonth() < 2 ? now0.getFullYear() : now0.getFullYear() + 1; // tahun yang dirayakan
const store = { get(k, d) { try { return localStorage.getItem('mtb.' + k) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('mtb.' + k, v); } catch (e) { } } };

const PLACES = {
  dubai: { name: 'Burj Khalifa', city: 'Dubai', art: '<path d="M44 84V60l3-1V44l3-1V26l1.500-1L52.500 2 54 25l1.500 1v17l3 1v15l3 1v24zM10 84V62h14v22zM28 84V52h9v32zM68 84V56h10v28zM82 84V66h13v18z"/>' },
  monas: { name: 'Monas', city: 'Jakarta', art: '<path d="M52.500 2c4 5 4.500 9 0 12-4.500-3-4-7 0-12zM47 15h11v3H47zM49 19h7l2 44c1 5 6 6 18 7v4H29v-4c12-1 17-2 18-7zM40 75h25l3 5h18v4H19v-4h18z"/>' },
  london: { name: 'London Eye', city: 'London', art: '<path d="M46 4a34 34 0 1 0 0 68 34 34 0 0 0 0-68zm0 4a30 30 0 1 1 0 60 30 30 0 0 1 0-60zM45 8h2v60h-2zM16 37h60v2H16zM24 18l1.500-1.500 43 43L67 61zM67 16l1.500 1.500-43 43L24 59zM44 38h4l14 46h-4L46 45 34 84h-4zM90 26l3-9 3 9v58h-6z"/>' },
};
const st = { phase: 'menu', loc: store.get('loc', 'monas'), clk: -120, item: 0, tab: 0, cd: 0, hold: false, lit: null, hype: 12, fired: 0, kinds: new Set(), last: [], sens: +store.get('sens', 1), done: false, seen: false, ended: 0, bg: 1, best: 0 };
if (!PLACES[st.loc]) st.loc = 'monas';

let R3, post, world, fw, hand, scene, Qi = 1, autoQ = true, res = 1, W = 1, H = 1, yaw = 0, pitch = .16, fwd = 0, side = 0, shake = 0, step = 0;
const look = { dx: 0, dy: 0 }, keys = {}, groundProps = [];

// ---------- Mulai ----------
function boot() {
  const c = $('c'); let gl0;
  try {
    const g = guess(); R3 = new T.WebGLRenderer({ canvas: c, antialias: g === 0, powerPreference: 'high-performance', stencil: false }); Qi = g;
  } catch (e) { $('msg').textContent = 'Browser ini belum mendukung WebGL, jadi pemandangan 3D tidak bisa ditampilkan. Coba buka lewat Chrome atau Safari terbaru.'; return; }
  R3.autoClear = false; R3.setClearColor(0x050a10, 1); R3.outputEncoding = T.LinearEncoding; R3.debug.checkShaderErrors = !!window.DEBUG_GL;
  c.addEventListener('webglcontextlost', e => { e.preventDefault(); $('msg').textContent = 'Grafis terhenti oleh perangkat. Muat ulang halaman untuk melanjutkan.'; $('msg').hidden = false; });
  const q = store.get('q', 'auto'); autoQ = q === 'auto'; if (!autoQ) Qi = clamp(+q | 0, 0, 3);
  makeTextures(); makeMaterials(); scene = new T.Scene(); fw = new Fireworks(scene); post = new Post(R3); hand = new Hand(); CAM.layers.enable(1); makeGroundProps();
  applyQuality(Qi, true); ui(); travel(st.loc, true); requestAnimationFrame(loop);
}
function guess() { // tebakan awal; pengukuran di menu yang menentukan
  const m = navigator.deviceMemory || 4, k = navigator.hardwareConcurrency || 4, touch = matchMedia('(pointer:coarse)').matches; let g = '';
  try { const x = document.createElement('canvas').getContext('webgl'), e = x && x.getExtension('WEBGL_debug_renderer_info'); g = e ? x.getParameter(e.UNMASKED_RENDERER_WEBGL) : x ? x.getParameter(x.RENDERER) : ''; const l = x && x.getExtension('WEBGL_lose_context'); if (l) l.loseContext(); } catch (e) { }
  if (/SwiftShader|llvmpipe|Mali-(4|T)|Mali-G(31|51|52|57)|Adreno \(TM\) ?([345]\d\d|61\d)|PowerVR.*(GE|Rogue)/i.test(g) || m <= 3 || k <= 4 && touch && !/Apple/.test(g)) return 0;
  if (/Adreno \(TM\) ?(7[3-9]\d|8\d\d)|Mali-G(71\d|72\d|61[05]|62\d)|Immortalis|Apple|RTX|Radeon RX|GTX/i.test(g)) return 2;
  return 1;
}
function applyQuality(i, first) {
  Qi = i; const Q = QUALITY[i]; for (const k in DEF) delete DEF[k]; if (Q.post) DEF.POST = 1; if (Q.hq) DEF.HQ = 1;
  for (const m of mats) { m.defines = Object.assign({}, DEF, m.own); m.needsUpdate = true; }
  fw.setup(Q); if (world) world.quality(Q); res = 1; resize(); perf.reset(1.2); if (!first) paintQ();
}
function resize() {
  const Q = QUALITY[Qi]; W = Math.max(1, innerWidth); H = Math.max(1, innerHeight); const pr = Math.min(window.devicePixelRatio || 1, Q.dpr) * res; R3.setPixelRatio(pr); R3.setSize(W, H, false);
  const w = Math.floor(W * pr), h = Math.floor(H * pr); if (Q.post) post.size(w, h, Q.msaa); else post.dispose();
  if (rfl) rfl.dispose(); rfl = new T.WebGLRenderTarget(Math.max(64, w * Q.refl | 0), Math.max(64, h * Q.refl | 0), { minFilter: T.LinearFilter, magFilter: T.LinearFilter, type: Q.post ? post.type : T.UnsignedByteType, stencilBuffer: false }); M.water.uniforms.uRefl.value = rfl.texture;
  CAM.aspect = W / H; CAM.fov = CAM.aspect < 1 ? lerp(76, 66, clamp((CAM.aspect - .45) / .55, 0, 1))   : 62; CAM.updateProjectionMatrix();
}
let rfl = null;
const perf = { t: 0, n: 0, skip: 1, bad: 0, good: 0, top: 3, prev: 0, stuck: 0,
  reset(s = .6) { this.t = this.n = 0; this.skip = s; },
  tick(dt) {
    if (document.hidden || dt > .4) return this.reset(); if (this.skip > 0) { this.skip -= dt; return; } this.t += dt; this.n++; if (this.t < 1.4) return; const f = this.n / this.t; this.fps = f; this.t = this.n = 0;
    if (!autoQ) return;
    if (f < 43) { this.good = 0;
      // Kalau penurunan tidak membantu, berarti layar memang dibatasi 30 fps
      if (this.prev && f < this.prev * 1.07 && f > 27) { if (++this.stuck > 2) return; } else this.stuck = 0; this.prev = f;
      if (f < 24 && Qi > 0) { this.top = Qi - 1; applyQuality(Qi - 1); } else if (res > .72) { res = Math.max(.7, res * (f < 30 ? .8 : .88)); resize(); this.reset(); } else if (Qi > 0) { this.top = Qi - 1; applyQuality(Qi - 1); }
      else if (res > .56) { res = .55; resize(); this.reset(); }
    } else { this.prev = 0; if (f > 55) this.good++; else this.good = 0;
      if (this.good >= 2 && res < 1 && st.phase === 'menu') { res = Math.min(1, res + .15); resize(); this.good = 0; this.reset(); }
      else if (this.good >= 2 && st.phase === 'menu' && Qi < this.top) { this.good = 0; applyQuality(Qi + 1); } }
  } };
function travel(id, first) {
  $('fade').style.opacity = 1; setTimeout(() => {
    if (world) { scene.remove(world.group); world.dispose(); } fw.clear(); stopLit(); NET.clearLit(); groundProps.forEach(p => { p.o.visible = false; p.on = false; });
    st.loc = id; store.set('loc', id); world = new Place(id, QUALITY[Qi]); scene.add(world.group); hand.skin(id); U.uShow.value = 0; setLed(''); CAM.position.set(0, 1.62, 3.4); yaw = id === 'london' ? -.13 : id === 'dubai' ? -.02 : 0; pitch = .23; st.clk = -120; st.done = false; st.ended = 0; st.seen = false; perf.reset(1);
    $('msg').hidden = true; $('fade').style.opacity = 0; paintLocs(); NET.arrive();
  }, first ? 60 : 460);
}

// ---------- Benda di tanah ----------
const GP = {};
function makeGroundProps() {
  const R = [.6, .03, .03], Y = [.8, .5, .08], G = (k, f) => { const g = new Geo(); f(g); GP[k] = g.build(); };
  G('mortir', g => { g.cyl(0, 0, 0, .11, .5, [.07, .07, .08], [0], { n: 16 }); g.cyl(0, .16, 0, .114, .2, R, [.03], { n: 16 }); g.box(0, 0, 0, .5, .04, .5, [.16, .1, .06]); });
  G('cake', g => { g.box(0, 0, 0, .62, .34, .62, R, [.04]); g.box(0, .1, 0, .63, .14, .63, Y, [.05]); for (let i = 0; i < 25; i++) g.cyl(-.24 + (i % 5) * .12, .34, -.24 + (i / 5 | 0) * .12, .045, .03, [.04, .04, .04], [0], { n: 8 }); });
  G('kerucut', g => { g.loft(0, 0, [[0, .16, .02], [.42, .025, .02]], R, [0], 16); g.loft(0, 0, [[.12, .123, .03], [.2, .099, .03]], Y, [.03], 16); });
  G('gasing', g => { g.cyl(0, .04, 0, .13, .05, Y, [.05], { n: 18 }); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; g.tube([Math.cos(a) * .13, .065, Math.sin(a) * .13], [Math.cos(a) * .13 + Math.sin(a) * .1, .065, Math.sin(a) * .13 - Math.cos(a) * .1], .025, .025, R); } });
  G('renteng', g => { for (let i = 0; i < 26; i++) for (const s of [-1, 1]) g.tube([-.8 + i * .064, .03, 0], [-.8 + i * .064 + .02, .03, s * .1], .017, .017, R, [.03], 6); });
  for (let i = 0; i < 18; i++) { const o = new T.Mesh(GP.mortir, M.lit); o.visible = false; scene.add(o); groundProps.push({ o, on: false, t: 0 }); }
}
function place(me, kind, dist, life, off = 0) {
  const f = clamp(dist, 2, 6), a = me.yaw + off, x = clamp(me.x - Math.sin(a) * f, -9, 9), z = clamp(me.z - Math.cos(a) * f, world.front + .9, 13), p = groundProps.find(q => !q.on) || groundProps.reduce((a, b) => a.t < b.t ? a : b);
  p.on = true; p.t = life; p.o.geometry = GP[kind]; p.o.visible = true; p.o.position.set(x, 0, z); p.o.rotation.set(0, me.yaw, 0); p.x = x; p.z = z; p.run = null; return p;
}

// ---------- Menyalakan ----------
function target(me, R, d, up = .22, jit = .05) { const e = clamp(me.pitch + up, .4, 1.3) + (R() * 2 - 1) * jit, a = me.yaw + (R() * 2 - 1) * jit * 1.6; return [me.x - Math.sin(a) * Math.cos(e) * d, Math.max(1.62 + Math.sin(e) * d, 30), me.z - Math.cos(a) * Math.cos(e) * d]; }
function use() {
  const it = ITEMS[st.item]; if (st.cd > 0 || st.phase !== 'play') return; if (it.g === 2 && st.lit) return; st.cd = it.cd; SFX.start();
  st.fired++; st.kinds.add(it.id); const rep = st.last.filter(x => x === it.id).length; st.last.push(it.id); if (st.last.length > 4) st.last.shift(); const pts = it.pts * [1, .75, .5, .32, .25][rep], seed = 1 + (Math.random() * 2e9 | 0), me = { x: CAM.position.x, z: CAM.position.z, yaw, pitch }; addHype(pts); if (NET.on) NET.fire(it.id, seed, me, pts);
  if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) { }
  if (it.g < 2) hand.jab = 1; ignite(it, me, seed); paintFire();
}
// Menyalakan kembang api milik siapa pun. Benih acak yang sama membuat semua pemain melihat bentuk yang sama.
function ignite(it, me, seed, who) {
  const R = seeded(seed), ch = a => a[R() * a.length | 0], rr = (a, b) => a + R() * (b - a), two = () => ({ c1: ch(COLS), c2: ch(COLS) }), busy = who ? .75 : 1; R();
  const fuse = (p, y, t) => { for (let i = 0; i < 14; i++) fw.star(p.x, y, p.z, rnd(-1, 1), rnd(.5, 2), rnd(-1, 1), .25, mulc(GOLD, 1.8), ORANGE, .008, .05, 2, 9, 0, i / 14 * t); };
  if (it.id === 'roket') { const p = place(me, 'mortir', 4, 2.4, rr(-.25, .25)), to = target(me, R, 105, .2, .09), ty = ch(['peony', 'cincin', 'krek', 'palem', 'crossette']), sz = rr(17, 23), o = two(); fuse(p, .55, .25); fw.after(.28, () => fw.launch([p.x, .7, p.z], to, 1.05, ty, sz, Object.assign(o, { whistle: true, s: .1, tail: .5, n: busy }))); puff(p, .28); }
  else if (['krisan', 'willow', 'hati', 'strobo'].includes(it.id)) { const p = place(me, 'mortir', 4.2, 3, rr(-.2, .2)), to = target(me, R, 150, .22, .04), o = it.id === 'strobo' ? {} : two(); fuse(p, .55, .4); fw.after(.45, () => fw.launch([p.x, .6, p.z], to, 1.45, it.id, it.id === 'willow' ? 40 : it.id === 'hati' ? 34 : 38, Object.assign(o, { I: 1.5, n: busy }))); puff(p, .45); }
  else if (it.id === 'cake') { const p = place(me, 'cake', 4.2, 13), y0 = me.yaw; fuse(p, .4, .6); for (let i = 0; i < 25; i++) { const row = i / 5 | 0, k = i < 20 ? ((row % 2 ? 4 - i % 5 : i % 5) - 2) / 2 : 0, t = i < 20 ? .7 + i * .36 : 8.4 + (i - 20) * .09; fw.after(t, () => { const kk = i < 20 ? k : (i - 22) / 2, a = y0 - kk * .42, e = 1.0 - Math.abs(kk) * .12, d = rnd(66, 76), c = COLS[(row * 2 + (i % 2)) % 9]; fw.launch([p.x + kk * .2, .45, p.z], [p.x - Math.sin(a) * Math.cos(e) * d, Math.sin(e) * d, p.z - Math.cos(a) * Math.cos(e) * d], .85, i >= 20 ? 'willow' : ['peony', 'krek', 'palem', 'crossette', 'peony'][row], i >= 20 ? 20 : 13, { c1: c, n: .55, s: .07, I: .8, nosmoke: i % 3 > 0 }); }); } fw.after(.7, () => fw.smoke(p.x, .8, p.z, 1.6, 6, .25, 0, .6, 0)); }
  else if (it.id === 'mancur') { const p = place(me, 'kerucut', 5.4, 12), c = ch([GOLD, WHITE, GOLD]), c2 = ch([PINK, GREEN, CYAN, RED, BLUE]); p.run = (dt, t) => { if (t > 10.5) return; const k = Math.min(1, t * 1.5) * (t > 9.5 ? 10.5 - t : 1), m = t > 4 && t < 8 ? c2 : c; p.acc = (p.acc || 0) + dt * 260 * fw.mul * k; while (p.acc > 1) { p.acc--; const a = rnd(TAU), s = rnd(.2, 1.15) * (t > 8 ? 1.6 : 1), v = rnd(6.5, 9.2) * (.5 + .5 * k); fw.star(p.x, .42, p.z, Math.cos(a) * s, v, Math.sin(a) * s, rnd(.8, 1.35), mulc(m, 1.7), mulc(m === c ? ORANGE : WHITE, 1.1), .014, .1, .5, 8.5, Math.random() < .25 ? 1 : 0); } fw.flash(p.x, 1.9, p.z, m, .75 * k * rnd(.8, 1.1), 2.4, 6, p); if (Math.random() < dt * 1.3) fw.smoke(p.x, 2.4, p.z, 1.7, 5, .16, 0, .9, 0); st.fount = Math.max(st.fount || 0, .16 * k); }; }
  else if (it.id === 'gasing') { const p = place(me, 'gasing', 5, 7.4), a0 = rr(0, TAU); p.run = (dt, t) => { const k = t < .4 ? t * 2.5 : 1; if (t > 7) return; const hop = t > 5.6 ? Math.sin((t - 5.6) / 1.4 * Math.PI) * 2.6 : 0, w = a0 + t * 1.3; p.o.position.set(p.x + Math.cos(w) * Math.sin(t * .9) * 1.3, hop, p.z + Math.sin(w * 1.2) * Math.sin(t * .7) * .9); p.o.rotation.y += dt * 38 * k; const q = p.o.position, c = COLS[(t * 1.1 | 0) % 9]; p.acc = (p.acc || 0) + dt * 300 * fw.mul * k; while (p.acc > 1) { p.acc--; const b = p.o.rotation.y + (Math.random() * 4 | 0) * Math.PI / 2 + rnd(.5), s = rnd(3, 6.5); fw.star(q.x + Math.cos(b) * .13, q.y + .08, q.z + Math.sin(b) * .13, Math.cos(b + 1.2) * s, rnd(.1, 1.4), Math.sin(b + 1.2) * s, rnd(.3, .7), mulc(c, 2), mulc(GOLD, 1.2), .012, .09, 1.8, 5); } fw.flash(q.x, q.y + .5, q.z, c, .7 * k * rnd(.7, 1.1), 1.8, 6, p); st.fount = Math.max(st.fount || 0, .2 * k); if (!p.end && t > 6.9) { p.end = true; p.o.visible = false; fw.burst('peony', q.x, q.y + .4, q.z, 3.2, { n: .5, nosmoke: true, I: .8 }); } }; p.end = false; }
  else if (it.id === 'petasan') { const p = place(me, 'renteng', 4.8, 6.4), c = Math.cos(p.o.rotation.y), s = Math.sin(p.o.rotation.y); p.run = (dt, t) => { if (t < .5 || t > 5.6) return; const burst = t > 4.8 ? 2 : 1; p.acc = (p.acc || 0) + dt * 17 * burst; while (p.acc > 1) { p.acc--; const u = .8 - (t - .5) / 5.1 * 1.6 + rnd(-.1, .1), x = p.x + u * c, z = p.z - u * s, y = rnd(.05, .5); fw.star(x, y, z, 0, 0, 0, .09, mulc(WHITE, 3), mulc(GOLD, 2), .075, 0, 1, 0); for (let i = 0; i < 5 * fw.mul + 2; i++) fw.star(x, y, z, rnd(-4, 4), rnd(.5, 5), rnd(-4, 4), rnd(.2, .5), mulc(GOLD, 1.8), mulc(RED, 1), .01, .05, 1.5, 9); if (Math.random() < .6) fw.star(x, y, z, rnd(-1.5, 1.5), rnd(2, 4.5), rnd(-1.5, 1.5), rnd(1, 1.8), [.4, .02, .02], [.25, .01, .01], .014, 0, 2.2, 5); fw.flash(x, .5, z, WHITE, REDUCED ? .5 : 1.6, 1.8, 22, p); SFX.pop(rnd(.3, .6)); if (Math.random() < .14) fw.smoke(x, .5, z, 1.5, 5, .3, 0, .5, 0); } }; }
  else { const L = { it, t: 0, n: 0, c: ch([RED, GREEN, CYAN, PINK, GOLD]) }; if (who) who.lit = L; else { st.lit = L; SFX.crackle(1, .4); } }
}
const puff = (p, t) => fw.after(t, () => { fw.smoke(p.x, .9, p.z, 1.3, 4, .3, 0, .8, 0); fw.flash(p.x, .8, p.z, GOLD, 1.1, 2, 7); });
function stopLit() { if (st.lit && NET.on) NET.send({ t: 'padam' }); st.lit = null; SFX.set('hiss', 0); U.uHc.value.set(0, 0, 0); paintFire(); }
const lt = V3(0, 0, 0), BF = V3(0, 0, 0);
function burnHand(dt, tip) { // benda yang menyala di tangan sendiri: ada cahaya ke tangan dan desis
  const L = st.lit, h = U.uHc.value; U.uHp.value.copy(tip); if (!L) { h.multiplyScalar(Math.exp(-dt * 8)); if (hand.cur === 'dupa') h.set(.02, .007, .002); lt.copy(tip); return; }
  const id = L.it.id, D = L.it.hold, f = Math.min(1, (L.t + dt) * 2.5, Math.max(0, (D - L.t - dt) * 1.5)); BF.set(0, 0, -1).applyEuler(CAM.rotation); const shot = burn(dt, L, tip, lt, BF, 1, f);
  if (id === 'kawat') { hand.tip.position.y = lerp(.34, .12, clamp(L.t / D, 0, 1)); h.set(1, .66, .34).multiplyScalar(.5 * f * rnd(.75, 1.15)); SFX.set('hiss', .11 * f); if (!NET.on) st.hype += dt * .5; }
  else if (id === 'suar') { h.set(...L.c).multiplyScalar(.62 * f * rnd(.85, 1.1)); SFX.set('hiss', .07 * f); if (!NET.on) st.hype += dt * .4; }
  else { if (shot) { hand.sway.y -= .05; h.set(...shot).multiplyScalar(1.6); } h.multiplyScalar(Math.exp(-dt * 5)); h.x = Math.max(h.x, .1 * f); h.y = Math.max(h.y, .05 * f); SFX.set('hiss', .03 * f); }
  lt.copy(tip); if (L.t >= D) { stopLit(); hand.tip.position.y = hand.props[hand.cur] ? hand.props[hand.cur].tip[1] : 0; }
}
// Percikan benda genggam. B = pembesaran untuk pemain lain yang terlihat dari jauh. Mengembalikan warna bila baru menembak.
function burn(dt, L, tip, lt, F, B, f) {
  L.t += dt; const id = L.it.id, x = tip.x, y = tip.y, z = tip.z, few = B > 1 ? .35 : 1, mix3 = k => [lerp(lt.x, x, k), lerp(lt.y, y, k), lerp(lt.z, z, k)];
  if (id === 'kawat') {
    L.acc = (L.acc || 0) + dt * 420 * fw.mul * f * few;
    while (L.acc > 1) { L.acc--; const u = V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(), s = rnd(.5, 2.4), q = mix3(Math.random()); fw.star(q[0], q[1], q[2], u.x * s, u.y * s, u.z * s, rnd(.1, .3), mulc(GOLD, 1.9), mulc(ORANGE, 1.1), .0016 * B, .06, 5, 5, Math.random() < .3 ? 1 : 0); }
    const n = Math.min(B > 1 ? 3 : 7, 1 + (lt.distanceTo(tip) / (.012 * B) | 0)); for (let i = 0; i < n; i++) fw.star(...mix3(i / n), 0, 0, 0, .75, mulc(WHITE, .75 * f), mulc(ORANGE, .5), .0042 * B, 0, 1, 0);
    fw.star(x, y, z, 0, 0, 0, .05, mulc(WHITE, 1.5 * f), GOLD, .016 * B, 0, 1, 0);
  } else if (id === 'suar') {
    const c = L.c; L.acc = (L.acc || 0) + dt * 130 * fw.mul * f * few; while (L.acc > 1) { L.acc--; fw.star(...mix3(Math.random()), rnd(-.5, .5), rnd(.1, 1.1), rnd(-.5, .5), rnd(.15, .45), mulc(c, 2), mulc(c, 1), .0032 * B, .06, 2, 3); }
    const n = Math.min(B > 1 ? 3 : 6, 1 + (lt.distanceTo(tip) / (.02 * B) | 0)); for (let i = 0; i < n; i++) { const q = mix3(i / n); fw.star(q[0], q[1], q[2], 0, .15, 0, .5, mulc(c, 1.1 * f), mulc(c, .5), .011 * B, 0, 1, 0); }
    fw.star(x, y + .015, z, 0, 0, 0, .05, mulc(WHITE, 1.1 * f), c, .02 * B, 0, 1, 0); if (Math.random() < dt * 3.2 * few) fw.smoke(x + F.x * .8, y + .35, z + F.z * .8, 1.1, 5, .24, F.x * .8, .9, F.z * .8);
  } else {
    let shot = null; if (L.t > .6 + L.n * .72 && L.n < 10) { L.n++; const c = shot = COLS[(L.n * 2 + (L.c === RED ? 1 : 4)) % 9], v = 62, sp = [x + F.x * .3, y + F.y * .3, z + F.z * .3], T1 = 1, d = [F.x * v, (F.y + .16) * v, F.z * v]; fw.star(...sp, ...d, T1, mulc(c, 2.2), mulc(c, 2), .09, .3, .7, 9); const e = Fireworks.at(sp, d, T1, .7, 9), last = L.n === 10; fw.after(T1, () => fw.burst(last ? 'krek' : 'peony', e[0], Math.max(e[1], 3), e[2], last ? 14 : 7, { c1: c, c2: WHITE, n: last ? .8 : .4, I: .7, nosmoke: !last })); SFX.thump(fw.dist(x, y, z)); fw.smoke(x + F.x * 1.2, y + F.y + .2, z + F.z * 1.2, .8, 3, .2, F.x * 2, .6, F.z * 2); for (let i = 0; i < 14 * fw.mul; i++) fw.star(x, y, z, d[0] * .06 + rnd(-1, 1), d[1] * .06 + rnd(-1, 1), d[2] * .06 + rnd(-1, 1), .3, mulc(GOLD, 1.8), ORANGE, .003 * B, .06, 2, 6); }
    if (Math.random() < dt * 40 * f * few) fw.star(x, y, z, rnd(-.4, .4), rnd(.2, 1), rnd(-.4, .4), .3, mulc(GOLD, 1.6), ORANGE, .002 * B, .05, 2, 5); return shot;
  }
}
function addHype(v) { const a = st.hype; st.hype = clamp(st.hype + v, 0, 100); for (const m of [40, 70, 95]) if (a < m && st.hype >= m) SFX.cheer(.16 + m / 500, 2.6); }

// ---------- Pertunjukan tengah malam ----------
const far = { dubai: { z: -520, y: [240, 430], x: 330, R: [62, 100], tz: -380, ty: 235, tR: 120 }, monas: { z: -320, y: [140, 245], x: 175, R: [38, 62], tz: -260, ty: 185, tR: 66 }, london: { z: -330, y: [140, 235], x: 190, R: [38, 62], tz: -250, ty: 185, tR: 66 } };
function bigShell(type, o = {}, Q = Math.random) { const f = far[st.loc], x = (Q() * 2 - 1) * f.x, y = lerp(...f.y, Q()), z = f.z - 60 + Q() * 80, R = lerp(...f.R, Q()); o = Object.assign({ c1: COLS[Q() * 9 | 0], c2: COLS[Q() * 9 | 0] }, o); fw.launch([x * .6, 2, z], [x, y, z], 1.5, type, R, Object.assign({ s: R * .012, mute: false, I: 1.3 }, o)); }
function iconFx(k) { // tembakan khas dari bangunan ikon
  const n = v => Math.round(v * Math.min(1.2, fw.mul + .2)), c = COLS[k % 9], c2 = COLS[(k * 3 + 1) % 9];
  if (st.loc === 'dubai') { const { X, Z, H } = world.tower, N = n(34), mode = k % 3; for (let i = 0; i < N; i++) { const t = i / N, h = H * (.1 + .8 * t), r = lerp(52, 5, t), a = mode === 1 ? t * TAU * 3 : i % 2 ? 0 : Math.PI, dl = mode === 2 ? (1 - t) * 1.2 : mode === 1 ? t * 1.6 : 0, x = Math.cos(a) * r, s = lerp(62, 48, t); fw.star(X + x, h, Z + 12 + Math.sin(a) * r * .5, Math.cos(a) * s, 34, Math.abs(Math.sin(a)) * s * .6 + 8, 2.5, mulc(mode ? c : i % 4 < 2 ? c : c2, 2.1), mulc(GOLD, 1.3), 1.25, 1.1, .8, 16, 0, dl); } fw.flash(X, H * .4, Z + 120, c, 1.5, 200, 1.4); fw.after(.4, () => fw.burst('willow', X, H * 1.04, Z, 85, { I: 1, n: .8 })); SFX.boom(300, 1.2); }
  else if (st.loc === 'london') { const w = world.wheel, cs = Math.cos(w.ry), sn = Math.sin(w.ry), N = n(44), mode = k % 3; for (let j = 0; j < (mode === 2 ? 2 : 1); j++) for (let i = 0; i < N; i++) { const a = i / N * TAU + rnd(.03), dx = Math.cos(a), dy = Math.sin(a), tw = mode === 1 ? 1 : 0, vx = (dx * (1 - tw * .4) - dy * tw), vy = (dy * (1 - tw * .4) + dx * tw), s = 40 + j * 16; fw.star(w.X + dx * w.R * cs, w.Y + dy * w.R, w.Z - dx * w.R * sn + 5, vx * s * cs, vy * s + 5, -vx * s * sn, 2.1, mulc(j ? c2 : c, 2.2), mulc(j ? c : c2, 1.6), .62, .85, .9, 9, 0, j * .35 + (tw ? i / N * .7 : 0)); } fw.flash(w.X, w.Y, w.Z + 40, c, 1.6, 100, 1.5); SFX.boom(200, 1); }
  else { const Z = -186, N = n(20); for (const s of [-1, 1]) for (let i = 0; i < N; i++) { const a = lerp(.35, 1.45, i / N); fw.star(s * 30, 2, Z + 24, s * Math.cos(a) * 58, Math.sin(a) * 84, 0, 2.5, mulc(i % 2 ? RED : WHITE, 2.2), mulc(i % 2 ? RED : WHITE, 1.5), .55, .9, .75, 15, 0, k % 2 ? i * .05 : 0); } for (let i = 0; i < N * 1.6; i++) { const a = i / (N * 1.6) * TAU; fw.star(Math.cos(a) * 5, 117, Z + Math.sin(a) * 5, Math.cos(a) * 25, 24, Math.sin(a) * 25, 3, mulc(GOLD, 2), mulc(ORANGE, 1.4), .42, 1.3, .8, 12, .5, .3); } fw.flash(0, 90, Z + 50, k % 2 ? GOLD : RED, 1.5, 90, 1.5); SFX.boom(160, 1); }
}
function finale(level) {
  const Q = seeded(NET.on ? 1 + Math.floor(NET.mid % 2e9) : 1 + (Math.random() * 2e9 | 0)); Q();
  const D = 44, types = ['krisan', 'peony', 'willow', 'palem', 'strobo', 'cincin', 'krek', 'crossette', 'krisan']; let k = 0;
  const yr = () => { const f = far[st.loc], pts = textPts(String(YEAR), Math.round(150 * Math.min(1.3, fw.mul + .25))); fw.launch([0, 2, f.tz], [0, f.ty, f.tz], 1.4, 'teks', f.tR, { pts, yaw: 0, life: 4.2, c1: GOLD, c2: WHITE, s: 1, I: 1.6, n: 1 }); };
  iconFx(0); fw.after(1.5, yr); fw.after(22, yr); for (let t = 2.8; t < D - 6; t += lerp(3.6, 2.3, level / 3)) fw.after(t, () => iconFx(++k)); for (let t = .3; t < D - 6; t += [1.5, 1, .66][level - 1] * (.7 + Q() * .6)) { const ty = types[Q() * types.length | 0], q = seeded(1 + (Q() * 2e9 | 0)); fw.after(t, () => bigShell(ty, { mute: Math.random() < .3 }, q)); }
  for (let i = 0; i < 5 + level * 4; i++) fw.after(D - 6 + i * .18, () => bigShell(i % 3 ? 'willow' : 'krisan', { c1: GOLD, mute: i % 2 > 0 })); fw.after(D - 4, () => iconFx(1)); for (const t of [2, 14, 28, 41]) fw.after(t, () => SFX.cheer(.42, 5)); st.ended = D + 5;
}
let ledS = null;
function setLed(s) { // angka raksasa di fasad Burj Khalifa
  if (ledS === s) return; ledS = s; const t = canvasTex(128, 512, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; const n = s.length; if (!n) return; const z = n > 2 ? 132 : 190; g.font = `900 ${z}px Arial,sans-serif`; [...s].forEach((c, i) => g.fillText(c, w / 2, h / 2 + (i - (n - 1) / 2) * z * .92, 110)); }); if (U.uLed.value) U.uLed.value.dispose(); U.uLed.value = t;
}

// ---------- Pantulan air ----------
const vc = new T.PerspectiveCamera(), rp = new T.Plane(), cp = new T.Vector4(), qv = new T.Vector4(), v1 = V3(0, 0, 0), v2 = V3(0, 0, 0), rm = new T.Matrix4(); vc.layers.set(1);
function reflect() {
  const y = world.waterY, C = CAM; vc.position.set(C.position.x, 2 * y - C.position.y, C.position.z); v1.set(0, 0, -1).applyQuaternion(C.quaternion).add(C.position); v1.y = 2 * y - v1.y; v2.set(0, 1, 0).applyQuaternion(C.quaternion); v2.y = -v2.y; vc.up.set(-v2.x, -v2.y, -v2.z); vc.up.set(v2.x, -v2.y, v2.z);
  // kamera cermin: atas dibalik terhadap bidang air
  vc.up.set(0, 1, 0).applyQuaternion(C.quaternion); vc.up.y *= -1; vc.lookAt(v1); vc.near = C.near; vc.far = C.far; vc.updateMatrixWorld(); vc.matrixWorldInverse.copy(vc.matrixWorld).invert(); vc.projectionMatrix.copy(C.projectionMatrix);
  M.water.uniforms.uTM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
  rp.setFromNormalAndCoplanarPoint(v1.set(0, 1, 0), v2.set(0, y, 0)); rp.applyMatrix4(vc.matrixWorldInverse); cp.set(rp.normal.x, rp.normal.y, rp.normal.z, rp.constant); const e = vc.projectionMatrix.elements;
  qv.set((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(qv)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1 - .003; e[14] = cp.w; vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();
  world.waterMesh.visible = false; view(rfl.width, rfl.height, .9); R3.setRenderTarget(rfl); R3.clear(); R3.render(scene, vc); world.waterMesh.visible = true;
}
const view = (w, h, m) => { U.uVp.value.set(w, h); U.uPx.value = h / (2 * Math.tan(CAM.fov * Math.PI / 360)); U.uMin.value = Math.max(1, m * h / 900); };

// ---------- Putaran utama ----------
let last = 0, frame = 0, secs = null;
function loop(t) {
  requestAnimationFrame(loop); const raw = (t - last) / 1000; last = t; if (!world || document.hidden) return; const paused = sheetOpen(), still = paused && !NET.on; const dt = clamp(raw, 0, .07); tick(still ? dt * .35 : dt, paused); draw(); perf.tick(raw);
}
function tick(dt, paused) {
  U.uT.value += dt; frame++; const play = st.phase === 'play';
  // gerak
  if (play && !paused) {
    const kx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x, kz = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y, s = Math.hypot(kx, kz) > 1 ? 1 / Math.hypot(kx, kz) : 1, a = 1 - Math.exp(-dt * 8); side += (kx * s * 2.6 - side) * a; fwd += (kz * s * 2.6 - fwd) * a;
    CAM.position.x = clamp(CAM.position.x + (Math.cos(yaw) * side - Math.sin(yaw) * fwd) * dt, -4.8, 4.8); CAM.position.z = clamp(CAM.position.z + (-Math.sin(yaw) * side - Math.cos(yaw) * fwd) * dt, world.front + .35, 9); step += Math.hypot(side, fwd) * dt;
  }
  const mv = Math.min(1, Math.hypot(side, fwd) / 2.6); shake *= Math.exp(-dt * 6);
  if (play) { CAM.position.y = 1.62 + Math.sin(step * 4.6) * .024 * mv; CAM.rotation.set(pitch + rnd(-1, 1) * shake, yaw + rnd(-1, 1) * shake, 0); }
  else { const T0 = U.uT.value, b = st.loc === 'london' ? -.2 : 0; CAM.position.set(Math.sin(T0 * .07) * 1.2, 1.7, 3.4); CAM.rotation.set((CAM.aspect < 1 ? .2 : .17) + Math.sin(T0 * .11) * .015, b + Math.sin(T0 * .09) * .1, 0); }
  CAM.updateMatrixWorld();
  // waktu
  if (play && (!paused || NET.on)) {
    const c0 = st.clk; st.clk = NET.on ? NET.clock() : st.clk + dt; st.cd -= dt; st.hype = Math.max(0, st.hype - dt * (st.done ? .4 : 1.15));
    if (!st.done) { const n = Math.ceil(-st.clk); if (st.clk > -10.02 && n > 0 && n !== secs) { secs = n; count(n); SFX.tick(n <= 3); if (n === 3) SFX.cheer(.2, 3); if (st.loc === 'dubai') setLed(String(n)); } if (st.clk > -12) U.uShow.value = Math.min(1, U.uShow.value + dt);
      if (st.clk >= 0 && (c0 < -.0001 && st.clk > 8)) { st.done = st.seen = true; st.lv = 0; count(null); $('count').hidden = true; setLed(String(YEAR)); } else if (c0 < 0 && st.clk >= 0) { st.done = true; secs = null; st.best = st.hype; const lv = st.hype < 35 ? 1 : st.hype < 70 ? 2 : 3; st.lv = lv; count(null); setLed(String(YEAR)); st.hype = 100; SFX.cheer(.5, 7); SFX.song(); if (st.loc === 'london') SFX.bell(4); if (!REDUCED) shake = .006; finale(lv); } }
    else { U.uShow.value = Math.min(1, U.uShow.value + dt); if (st.ended > 0 && st.clk > st.ended) { st.ended = 0; if (!NET.on || NET.host) ending(); } }
  }
  // kembang api warga di kejauhan
  st.bg -= dt; if (st.bg < 0) { const m = !play; st.bg = m ? rnd(.7, 1.7) : rnd(2.5, 6) / (.6 + st.hype / 80); const f = far[st.loc]; if (m) bigShell(pick(['krisan', 'peony', 'willow', 'cincin', 'palem', 'krek']), { mute: true }); else if (!st.done || st.ended === 0) { const a = rnd(-1.5, 1.5), d = rnd(450, 800), R = rnd(26, 46); fw.launch([Math.sin(a) * d, 20, -Math.cos(a) * d], [Math.sin(a) * d, rnd(90, 210), -Math.cos(a) * d], 1.4, pick(['peony', 'krisan', 'willow', 'cincin']), R, { n: .4, s: .7, I: .5, nosmoke: true, mute: rnd() < .4 }); } }
  st.fount = 0; for (const p of groundProps) if (p.on) { p.t -= dt; p.e = (p.run && p.age !== undefined ? p.age : 0); if (p.run) { p.age = (p.age0 === p.run ? p.age : 0) + dt; p.age0 = p.run; p.run(dt, p.age); } if (p.t <= 0) { p.on = false; p.o.visible = false; p.run = null; } }
  SFX.set('fount', st.fount || 0); U.uHype.value += (st.hype / 100 - U.uHype.value) * Math.min(1, dt * 2); if (frame % 20 === 0) { SFX.set('roar', play ? U.uHype.value ** 2 * .06 : 0); SFX.set('murmur', play ? .035 : 0); }
  const it = ITEMS[st.item]; hand.hold(play ? it.prop === 'tabung' ? it.id : it.prop : null); if (st.lit && st.lit.it !== it) stopLit();
  const tip = hand.update(dt, look, !!st.lit, st.hold && !!st.lit, CAM, CAM.aspect); look.dx *= Math.exp(-dt * 14); look.dy *= Math.exp(-dt * 14); burnHand(play ? dt : 0, tip); NET.update(dt);
  world.update(dt, st.clk); fw.update(dt); if (frame % 6 === 0 && play) hudTick();
}
function draw() {
  fw.upload(); const Q = QUALITY[Qi], hf = CAM.fov * Math.PI / 360; if (CAM.rotation.x - hf < .04 && (Qi > 0 || frame & 1)) reflect(); const pr = R3.getPixelRatio();
  view(W * pr, H * pr, 1.25); const rt = Q.post ? post.main : null; R3.setRenderTarget(rt); R3.clear(); R3.render(scene, CAM); if (st.phase === 'play') { R3.clearDepth(); R3.render(hand.scene, hand.cam); } if (rt) post.run();
}

// ---------- Tampilan ----------
const stick = { x: 0, y: 0 }, sheetOpen = () => ['set', 'end', 'room'].some(i => !$(i).hidden);
const icon = it => { // ikon digambar dari bentuk ledakannya
  const c = `rgb(${(it.c || { roket: ORANGE, cake: CYAN, mancur: GOLD, gasing: GREEN, petasan: RED, kawat: GOLD, tembak: VIOLET, suar: PINK }[it.id] || GOLD).map(v => Math.round(90 + 165 * Math.sqrt(v))).join()})`, s = (d, w = 2.4) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`, P = (a, r, x = 20, y = 20) => `${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`, N = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * TAU, i)).join('');
  const b = { roket: s('M20 4c4 4 5 9 4 14h-8c-1-5 0-10 4-14zM16 18l-4 6h16l-4-6M20 26v10M15 28v4M25 28v4'), krisan: s(N(12, a => `M${P(a, 6)}L${P(a, 17)}`)), willow: s('M20 9C12 8 7 16 6 32M20 9c-5 3-6 12-7 24M20 9v26M20 9c5 3 6 12 7 24M20 9c8-1 13 7 14 23'), hati: s('M20 34C4 22 5 9 13 8c4 0 6 3 7 6 1-3 3-6 7-6 8 1 9 14-7 26z', 3), strobo: N(9, (a, i) => `<circle cx="${20 + Math.cos(a) * (i % 2 ? 9 : 15)}" cy="${20 + Math.sin(a) * (i % 2 ? 9 : 15)}" r="2.200" fill="${c}"/>`), cake: s('M9 26h22v9H9zM13 22 6 8M17 22l-3-16M23 22l3-16M27 22l7-14'), mancur: s('M16 35l4-9 4 9zM20 22V5M17 22C16 14 13 9 8 8M23 22c1-8 4-13 9-14M18.500 22 14 5M21.500 22 26 5', 2), gasing: s(N(5, a => `M${P(a, 5)}Q${P(a + .5, 14)} ${P(a + 1.3, 16)}`) + 'M20 17a3 3 0 1 0 .1 0'), petasan: s('M20 4v32M20 9l-8 3M20 9l8 3M20 16l-8 3M20 16l8 3M20 23l-8 3M20 23l8 3M20 30l-8 3M20 30l8 3', 3), kawat: s('M8 36 21 18' + N(9, a => `M${P(a, 4, 23, 14)}L${P(a, 11, 23, 14)}`), 2), tembak: s('M6 35l11-14 4 3-11 14zM23 16l1-1M28 10l.5-.5M33 5l.5-.5', 4), suar: s('M10 36l9-14M22 18c-5-4 2-7 1-13 7 4 9 12 3 15-2 .8-3-.5-4-2z', 3) }[it.id]; return `<svg viewBox="0 0 40 40" aria-hidden="true">${b}</svg>`;
};
function paintLocs() { $('locs').innerHTML = Object.entries(PLACES).map(([k, p]) => `<button data-k="${k}" aria-pressed="${k === st.loc}"><svg viewBox="0 0 105 88" fill="currentColor" aria-hidden="true">${p.art}</svg><b>${p.name}</b><span>${p.city}</span></button>`).join(''); }
function paintTray() {
  $('tabs').innerHTML = ['Ke langit', 'Di tanah', 'Di tangan'].map((n, i) => `<button data-i="${i}" aria-pressed="${i === st.tab}">${n}</button>`).join(''); const L = ITEMS.filter(i => i.g === st.tab); $('items').className = L.length < 5 ? 'few' : '';
  $('items').innerHTML = L.map(i => `<button data-i="${ITEMS.indexOf(i)}" aria-pressed="${ITEMS[st.item] === i}">${icon(i)}${i.name}</button>`).join(''); const it = ITEMS[st.item]; $('say').innerHTML = `<b>${it.name}</b>${it.hint}`; paintFire();
}
function paintFire() { const b = $('fire'), l = st.lit; b.textContent = l ? (l.it.id === 'tembak' ? 'Arahkan' : 'Ayunkan') : 'Nyalakan'; b.classList.toggle('lit', !!l); }
function select(i) { st.item = (i + ITEMS.length) % ITEMS.length; st.tab = ITEMS[st.item].g; paintTray(); }
function hudTick() { const s = 86400 + st.clk, q = Math.floor(s < 86400 ? s : s - 86400), f = v => String(v | 0).padStart(2, '0'), x = `${f(q / 3600)}:${f(q / 60 % 60)}:${f(q % 60)}`; if ($('clock').textContent !== x) $('clock').textContent = x; $('meter').style.setProperty('--v', (st.hype / 100).toFixed(3)); $('skip').hidden = st.clk > -11 || NET.on && !NET.host; if (st.done && !st.seen && st.clk > 2.7) { st.seen = true; $('count').hidden = true; } }
function count(n) { const c = $('count'); c.hidden = false; c.className = n ? '' : 'year'; c.firstElementChild.textContent = n || `Selamat Tahun Baru ${YEAR}`; if (!REDUCED) c.firstElementChild.animate([{ transform: `scale(${n ? 1.5 : .6})`, opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: .25 }, { transform: 'scale(.96)', opacity: n ? .5 : 1 }], { duration: n ? 950 : 1400, easing: 'ease-out' }); }
function ending() { $('endt').textContent = `Selamat Tahun Baru ${YEAR}`; const lv = ['Penonton masih malu-malu', 'Penonton ikut bersorak', 'Seluruh kota berpesta'][st.lv - 1]; $('endp').textContent = `${lv}: kemeriahan ${Math.round(st.best)}% saat tengah malam. ${NET.on ? `Ruang ini berisi ${NET.count()} orang. ` : ''}Kamu menyalakan ${st.fired} kembang api dan mencoba ${st.kinds.size} dari ${ITEMS.length} jenis.` + (st.lv < 3 ? ' Ganti-ganti jenis supaya kemeriahan naik lebih cepat dan pertunjukannya lebih besar.' : ''); $('end').hidden = false; if (document.pointerLockElement) document.exitPointerLock(); }
function paintQ() { const c = autoQ ? 'auto' : String(Qi); $('qual').innerHTML = [['auto', 'Otomatis'], ...QUALITY.map((q, i) => [String(i), q.name])].map(([k, n]) => `<button data-k="${k}" aria-pressed="${k === c}">${n}</button>`).join(''); $('qinfo').textContent = (autoQ ? `Menyesuaikan dengan perangkatmu. Sekarang memakai ${QUALITY[Qi].name}` : `Memakai ${QUALITY[Qi].name}`) + (perf.fps ? `, sekitar ${Math.round(perf.fps)} fps.` : '.'); }
function play(on) { st.phase = on ? 'play' : 'menu'; $('menu').hidden = on; $('hud').hidden = !on; $('count').hidden = true; if (on) { SFX.start(); st.clk = -120; st.done = false; st.ended = 0; st.seen = false; st.hype = 12; st.fired = 0; st.kinds.clear(); st.last = []; yaw = CAM.rotation.y; pitch = CAM.rotation.x; U.uShow.value = 0; setLed(''); fw.q = []; CAM.position.set(0, 1.62, 3.4); hudTick(); hand.low = 1; } else { stopLit(); SFX.set('murmur', 0); SFX.set('roar', 0); if (document.pointerLockElement) document.exitPointerLock(); } }
function ui() {
  paintLocs(); paintTray(); paintQ(); $('vol').value = SFX.vol = +store.get('vol', .8); $('sens').value = st.sens; const on = (id, f) => $(id).addEventListener('click', f), pickB = (id, f) => $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (b) f(b.dataset); });
  pickB('locs', d => { if (d.k !== st.loc) travel(d.k); }); pickB('tabs', d => { if (+d.i !== st.tab) select(ITEMS.findIndex(i => i.g === +d.i)); }); pickB('items', d => select(+d.i)); pickB('qual', d => { store.set('q', d.k); autoQ = d.k === 'auto'; if (autoQ) { perf.top = 3; perf.stuck = 0; perf.reset(); } else if (+d.k !== Qi) applyQuality(+d.k); paintQ(); });
  on('go', () => play(true)); NET.ui(on, pickB, set0); function set0() { $('set').hidden = true; } const set = () => { paintQ(); $('toMenu').hidden = st.phase === 'menu'; $('toMenu').textContent = NET.on ? 'Keluar ruang' : 'Ganti lokasi'; $('set').hidden = false; st.hold = false; if (document.pointerLockElement) document.exitPointerLock(); }; on('mset', set); on('gear', set); on('setok', () => $('set').hidden = true); on('toMenu', () => { $('set').hidden = true; NET.leave(); play(false); }); on('eye', () => $('hud').classList.toggle('clean'));
  on('snd', () => { SFX.mute = !SFX.mute; SFX.setVol(SFX.vol); $('sndw').setAttribute('d', SFX.mute ? 'M17 9l5 6M22 9l-5 6' : 'M16.5 8.5a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12'); $('snd').setAttribute('aria-label', SFX.mute ? 'Nyalakan suara' : 'Matikan suara'); }); on('skip', () => { if (NET.on) NET.send({ t: 'cepat' }); else st.clk = Math.max(st.clk, -10.5); });
  on('cont', () => $('end').hidden = true); on('again', () => { $('end').hidden = true; if (NET.on) NET.send({ t: 'ulang' }); else play(true); }); on('move', () => { $('end').hidden = true; if (NET.on) NET.sheet(); else play(false); });
  $('vol').oninput = e => { SFX.setVol(+e.target.value); store.set('vol', e.target.value); }; $('sens').oninput = e => { st.sens = +e.target.value; store.set('sens', e.target.value); };
  // melihat sekeliling
  const c = $('c'); let id = null, px = 0, py = 0, moved = 0; const turn = (dx, dy, k) => { yaw -= dx * k * st.sens; pitch = clamp(pitch + -dy * k * st.sens, -1.1, 1.45); look.dx = clamp(look.dx - dx * .0022, -.12, .12); look.dy = clamp(look.dy + dy * .002, -.1, .1); };
  c.addEventListener('pointerdown', e => { if (st.phase !== 'play') return; if (document.pointerLockElement === c) { press(true); return; } if (id !== null) return; id = e.pointerId; px = e.clientX; py = e.clientY; moved = 0; try { c.setPointerCapture(id); } catch (_) { } });
  c.addEventListener('pointermove', e => { if (document.pointerLockElement === c || e.pointerId !== id) return; const dx = e.clientX - px, dy = e.clientY - py; px = e.clientX; py = e.clientY; moved += Math.abs(dx) + Math.abs(dy); turn(dx, dy, e.pointerType === 'mouse' ? .003 : .0048); });
  const up = e => { if (document.pointerLockElement === c) { press(false); return; } if (e.pointerId !== id) return; id = null; if (e.type === 'pointerup' && e.pointerType === 'mouse' && moved < 5 && c.requestPointerLock) { try { const p = c.requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch (_) { } } }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  document.addEventListener('mousemove', e => { if (document.pointerLockElement === c) turn(e.movementX, e.movementY, .0022); });
  c.addEventListener('wheel', e => { if (st.phase === 'play') select(st.item + Math.sign(e.deltaY)); }, { passive: true }); addEventListener('contextmenu', e => { if (e.target.tagName !== 'INPUT') e.preventDefault(); });
  // tombol nyalakan: ketuk untuk menyalakan, tahan untuk mengayun
  const press = v => { st.hold = v; $('fire').classList.toggle('on', v); if (v) use(); }, F = $('fire'); F.addEventListener('pointerdown', e => { e.preventDefault(); try { F.setPointerCapture(e.pointerId); } catch (_) { } press(true); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) F.addEventListener(k, () => press(false)); F.addEventListener('keydown', e => { if (e.code === 'Enter' && !e.repeat) press(true); }); F.addEventListener('keyup', e => { if (e.code === 'Enter') press(false); });
  const S = $('stick'), kn = S.firstElementChild; let sid = null; const mv = e => { const r = S.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 40, y = (e.clientY - r.top - r.height / 2) / 40; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; kn.style.transform = `translate(${x * 34}px,${y * 34}px)`; }; S.addEventListener('pointerdown', e => { sid = e.pointerId; S.setPointerCapture(sid); mv(e); }); S.addEventListener('pointermove', e => { if (e.pointerId === sid) mv(e); }); for (const k of ['pointerup', 'pointercancel']) S.addEventListener(k, () => { sid = null; stick.x = stick.y = 0; kn.style.transform = ''; });
  addEventListener('keydown', e => { if (e.code === 'Escape' && !$('room').hidden) { $('room').hidden = true; return; } if (e.code === 'Escape' && st.phase === 'play' && $('end').hidden) { $('set').hidden ? set() : $('set').hidden = true; return; } if (st.phase !== 'play' || sheetOpen()) return; keys[e.code] = true; if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) press(true); } if (e.repeat) return; if (e.code === 'KeyQ') select(st.item - 1); if (e.code === 'KeyE') select(st.item + 1); if (/^Digit[1-9]$/.test(e.code)) { const L = ITEMS.filter(i => i.g === st.tab), i = L[+e.code[5] - 1]; if (i) select(ITEMS.indexOf(i)); } if (e.code === 'KeyH') $('hud').classList.toggle('clean'); });
  addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'Space') { e.preventDefault(); press(false); } }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; if (st.hold) press(false); });
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { resize(); perf.reset(); }, 120); }); document.addEventListener('visibilitychange', () => { if (SFX.ctx) document.hidden ? SFX.ctx.suspend() : SFX.ctx.resume(); perf.reset(); });
}
boot();
