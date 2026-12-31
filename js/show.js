'use strict';
// Jam WIB dan formasi tengah malam tiap ikon.
// Letak titik tembak mengikuti pertunjukan aslinya: Burj Khalifa dari teras-teras di sepanjang menara dan puncaknya,
// London Eye dari lingkar luar, poros, dan tongkang di Thames. Monas memakai titik keliling tugu dan video mapping (adaptasi).
const LEN = 60, DAY = 86400e3, AFTER = 600; // panjang pertunjukan (detik); lewat 10 menit, jam mulai menuju malam berikutnya
let nowMs = () => Date.now();
const CLOCK = {
  skew: 0, now() { return nowMs() + (NET.on ? NET.off : this.skew); },
  real() { const t = (this.now() + 7 * 3600e3) % DAY / 1000; return t < AFTER ? t : t - 86400; }, // detik terhadap 00.00 WIB terdekat
  mid() { return st.sim || Math.round((this.now() - this.real() * 1000) / 1000) * 1000; },
  clk() { return st.sim ? (this.now() - st.sim) / 1000 : this.real(); },
  // Jam HP yang meleset dikoreksi memakai waktu server halaman ini
  async sync() { try { const a = Date.now(), r = await fetch(location.pathname, { method: 'HEAD', cache: 'no-store' }), b = Date.now(), d = Date.parse(r.headers.get('date')); if (d && b - a < 3000) { const s = d + 500 - (a + b) / 2; this.skew = Math.abs(s) > 2500 ? s : 0; } } catch (e) { } },
  text() { const s = Math.floor(((this.now() + 7 * 3600e3) % DAY) / 1000), q = st.sim ? Math.floor((86400 + st.clk) % 86400) : s, f = v => String(v | 0).padStart(2, '0'); return `${f(q / 3600)}.${f(q / 60 % 60)}.${f(q % 60)}`; },
  left(c) { const m = Math.ceil(-c / 60), h = Math.floor(m / 60); return -c < 90 ? `${Math.ceil(-c)} detik` : h ? `${h} jam${m % 60 ? ` ${m % 60} menit` : ''}` : `${m} menit`; },
};

const SHOW = {
  list: null, i: 0, reset() { this.list = null; },
  build() { const Q = seeded(1 + Math.floor(CLOCK.mid() / 1000) % 2e9), E = []; Q(); const lv = st.lv || 2; FORMASI[st.loc]((t, f) => E.push([t, f]), Q, lv); ambient((t, f) => E.push([t, f]), Q, lv); this.list = E.sort((a, b) => a[0] - b[0]); this.i = 0; },
  run(c) { if (!this.list) this.build(); while (this.i < this.list.length && this.list[this.i][0] <= c) { const e = this.list[this.i++]; if (c - e[0] < .6) e[1](); } }, // yang sudah lewat dilompati
  // Armada drone: bentuknya ditentukan oleh jam, jadi yang datang terlambat melihat hal yang sama
  drones(dt, c) {
    const on = c > -45 && c < LEN + 30, D = world.drones; if (on) { const n = c < -.2 ? 'ikon' : c < 15 ? 'tahun' : c < 27 ? 'hati' : c < 40 ? 'ikon' : 'tahun', k = n + st.loc; if (D.name !== k && D.t >= 1) D.form(k, this.shape(n)); } D.update(dt, on ? 1 : 0);
  },
  shape(n) {
    const red = '#ff2a1c', gold = '#ffb63e', cream = '#fff0dc', pal = { dubai: gold, monas: cream, london: '#ff5a8a' }[st.loc];
    return shapePts(520, g => {
      if (n === 'tahun') { g.scale(.01, .01); g.font = '900 86px Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = pal; if (st.loc === 'monas') { const l = g.createLinearGradient(0, -34, 0, 34); l.addColorStop(.48, red); l.addColorStop(.52, cream); g.fillStyle = l; } g.fillText(String(YEAR), 0, 4, 198); }
      else if (n === 'hati') { g.fillStyle = red; g.beginPath(); heartPts(60).forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0] * .8, -p[1] * .8)); g.fill(); g.fillStyle = cream; }
      else { g.fillStyle = pal; g.scale(1.9 / 92, 1.9 / 92); g.translate(-50, -44); for (const m of PLACES[st.loc].art.matchAll(/ d="([^"]+)"/g)) g.fill(new Path2D(m[1])); }
    });
  },
};
const cnt = v => Math.max(3, Math.round(v * Math.min(1.2, fw.mul + .12)));
// satu tembakan komet
const jet = (x, y, z, vx, vy, vz, life, c1, c2, s, tail, dl = 0, k = .8, g = 14, fl = 0) => fw.star(x, y, z, vx, vy, vz, life, mulc(c1, 2.2), mulc(c2 || c1, 1.5), s, tail, k, g, fl, dl);

// Bola-bola langit di belakang ikon, supaya langitnya ikut penuh
function ambient(at, Q, lv) {
  const T = ['krisan', 'peony', 'willow', 'palem', 'strobo', 'cincin', 'krek', 'crossette']; for (let t = 4; t < LEN - 9; t += [2.6, 1.9, 1.35][lv - 1] * (.7 + Q() * .6)) { const ty = T[Q() * T.length | 0], q = seeded(1 + (Q() * 2e9 | 0)); at(t, () => bigShell(ty, { mute: Math.random() < .35 }, q)); }
  for (const t of [1.5, 14, 30, 46, 56]) at(t, () => SFX.cheer(.42, 5));
}

const FORMASI = {
  // ===== Burj Khalifa: titik tembak bertingkat di kedua sisi menara + mahkota di puncak =====
  dubai(at, Q) {
    const { X, Z, H } = world.tower, F = Z + 16, rad = h => lerp(48, 4, Math.pow(h / H, .8));
    const N = cnt(17), H0 = i => H * (.06 + .88 * i / (N - 1));
    const shot = (h, d, e, v, c, c2, dl = 0, o = {}) => jet(X + d * rad(h), h, F, d * Math.cos(e) * v, Math.sin(e) * v, o.z ?? rnd(-6, 16), o.life || 2.6, c, c2, o.s || 1.75, o.tail ?? 1.1, dl, o.k || .8, o.g ?? 16, o.fl || 0);
    const hit = (y, c, I = 1.5, b = 1.1) => { fw.flash(X, H * y, Z + 210, c, I * .75, 230, 1.9); if (b) SFX.boom(420, b, X, Z); for (const s of [-1, 1]) if (fw.sn > 20) fw.smoke(X + s * 95, H * y + rnd(-60, 60), Z - 20, 80, 9, .22, s * 6, 3, 0); };
    const crown = (type, c, R = 95) => fw.burst(type, X, H * 1.05, Z, R, { c1: c, c2: WHITE, I: 1.1, n: .9 });
    // semua tingkat menembak ke samping; m = daftar sudut, w = jeda antar tingkat
    const wings = (t, c, c2, m, w, v = 150) => at(t, () => { for (let i = 0; i < N; i++) for (const s of [-1, 1]) m.forEach((e, j) => shot(H0(i), s, e, v * lerp(1.1, .75, i / N) * (1 - j * .06), j % 2 ? c2 : c, c2, w > 0 ? i / N * w : (1 - i / N) * -w)); hit(.45, c); if (Math.abs(w) > .6) SFX.volley(8, Math.abs(w), 420); });
    // 1. menyala dari kaki ke puncak, lalu mahkota
    wings(0, GOLD, WHITE, [.15], 1.5); wings(.25, WHITE, GOLD, [.75], 1.5, 135); at(1.7, () => { crown('willow', GOLD, 120); hit(.95, GOLD, 1.8, 1.4); }); wings(2.6, RED, GOLD, [.05, .5, 1], 0);
    // 2. spiral ganda memanjat
    for (const [t, c, a0] of [[4.6, CYAN, 0], [4.6, VIOLET, Math.PI], [7.2, PINK, 1.5], [7.2, GOLD, 1.5 + Math.PI]]) at(t, () => { const n = cnt(52); for (let i = 0; i < n; i++) { const u = i / n, a = a0 + u * TAU * 3.5, h = H * (.05 + .9 * u), r = rad(h), v = 120; jet(X + Math.cos(a) * r, h, F + Math.sin(a) * r * .4, Math.cos(a) * v, 20, Math.sin(a) * v * .5, 1.9, c, WHITE, 1.3, .8, u * 2.2, 1, 12); } hit(.4, c, 1.2, .8); SFX.volley(12, 2.2, 420); });
    // 3. pohon palem raksasa: makin ke atas makin tegak
    at(10.2, () => { for (let i = 0; i < N; i++) for (const s of [-1, 1]) for (const j of [0, 1]) shot(H0(i), s, lerp(.1, 1.25, i / N) + j * .28, 165, GOLD, ORANGE, j * .5, { life: 3.6, g: 24, tail: 1.9, fl: .35 }); hit(.6, GOLD, 1.8, 1.4); }); at(10.9, () => crown('palem', GOLD, 110)); at(12, () => crown('willow', GOLD, 125));
    // 4. air terjun perak dari teras
    for (let q = 0; q < 6; q++) at(14 + q * .55, () => { const n = cnt(34); for (let i = 0; i < n; i++) { const h = H * [.3, .48, .64, .8][i % 4], x = (i / n * 2 - 1) * rad(h) * 1.25; jet(X + x, h, F + 6, x * .7 + rnd(-6, 6), rnd(4, 16), 14, 3.2, WHITE, GOLD, 1.4, 1.2, rnd(.5), .35, 26, .5); } if (q % 2 < 1) { fw.flash(X, H * .4, Z + 130, WHITE, .9, 220, 1.2); SFX.sizzle(420, 2.4, .8); } });
    // 5. saling sahut kiri dan kanan, turun dari puncak
    for (let q = 0; q < 10; q++) at(18.4 + q * .3, () => { const s = q % 2 ? 1 : -1, h = H * (.92 - q * .085), c = COLS[q % 9], m = cnt(9); for (let j = 0; j < m; j++) shot(h, s, -.5 + j / m * 1.6, 150, c, WHITE, 0, { life: 2 }); fw.flash(X + s * 60, h, Z + 90, c, 1.2, 170, 2); SFX.boom(420, .7, X + s * 80, Z); });
    // 6. pita warna di seluruh menara
    [[22, [RED, GOLD]], [23.3, [GREEN, CYAN]], [24.6, [VIOLET, PINK]]].forEach(([t, [a, b]], q) => { wings(t, a, b, [-.35, .3, .95], q % 2 ? -.9 : .9, 155); at(t + .9, () => crown('peony', b, 80)); });
    // 7. menara berkelip, mawar komet dari tongkang di danau
    for (let q = 0; q < 7; q++) at(26.6 + q * .5, () => { const n = cnt(46); for (let i = 0; i < n; i++) { const h = H * rnd(.05, .97); jet(X + rnd(-1, 1) * rad(h), h, F + 4, rnd(-9, 9), rnd(-4, 9), 8, 1.1, WHITE, WHITE, 1.7, 0, rnd(.5), 1, 2, 1); } if (q % 3 < 1) SFX.crackle(420, 1.3); });
    for (const [q, t] of [27, 28.4, 29.8, 31.2].entries()) at(t, () => { for (const x of [-128, -44, 52, 134]) { const m = cnt(9), c = COLS[(q * 2 + 1) % 9]; for (let j = 0; j < m; j++) { const e = lerp(.75, Math.PI - .75, j / (m - 1)); jet(x, 1, -226, Math.cos(e) * 88, Math.sin(e) * 88, 0, 2.6, c, GOLD, .62, .9, q % 2 ? j * .06 : 0, .7, 17); } } fw.flash(0, 50, -190, GOLD, 1.3, 130, 1.8); SFX.boom(230, .8); });
    // 8. menara mekar: gelombang ke samping makin rapat
    for (let q = 0; q < 6; q++) wings(33 + q * 1.35, COLS[(q * 4 + 1) % 9], WHITE, q % 2 ? [.9, .2] : [.55, -.3], q % 2 ? 1 : -1, 160); at(38, () => crown('strobo', WHITE, 120));
    // 9. penutup: tiga hantaman penuh, lalu emas runtuh dari puncak ke kaki
    for (let q = 0; q < 4; q++) { wings(44 + q * 1.1, [RED, WHITE, CYAN, GOLD][q], GOLD, [-.2, .35, .85, 1.3], 0, 175); at(44.3 + q * 1.1, () => crown(['krisan', 'peony', 'krisan', 'willow'][q], [RED, WHITE, CYAN, GOLD][q], 110)); }
    for (let q = 0; q < 7; q++) at(49 + q * .75, () => { for (let i = 0; i < N; i++) for (const s of [-1, 1]) shot(H0(i), s, rnd(.2, 1.3), rnd(125, 185), GOLD, ORANGE, rnd(.6), { life: 4, tail: 2, g: 20, fl: .4 }); hit(rnd(.3, .9), GOLD, 1.6, 1.2); }); at(54.6, () => { crown('willow', GOLD, 150); hit(1, GOLD, 2, 1.4); });
  },

  // ===== London Eye: dentang Big Ben, tembakan radial dari lingkar roda, poros, dan tongkang =====
  london(at, Q) {
    const w = world.wheel, cs = Math.cos(w.ry), sn = Math.sin(w.ry), R = 62, UNI = [RED, WHITE, BLUE];
    // a = sudut di roda; vr/vt = kecepatan keluar dan menyinggung lingkaran
    const rim = (a, r, vr, vt, c, c2, dl = 0, o = {}) => { const dx = Math.cos(a), dy = Math.sin(a), ux = dx * vr - dy * vt, uy = dy * vr + dx * vt; jet(w.X + dx * r * cs, w.Y + dy * r, w.Z - dx * r * sn + 5, ux * cs, uy, -ux * sn, o.life || 2.1, c, c2, o.s || .72, o.tail ?? .8, dl, o.k || .85, o.g ?? 8, o.fl || 0); };
    const hit = (c, I = 1.5, b = 1) => { fw.flash(w.X, w.Y, w.Z + 70, c, I * .6, 110, 2); if (b) SFX.boom(265, b, w.X, w.Z); if (fw.sn > 20) fw.smoke(w.X + rnd(-60, 60), w.Y + rnd(-20, 50), w.Z - 10, 45, 9, .22, 3, 2, 0); };
    const star = (t, c, c2, v = 62, o = {}) => at(t, () => { const n = cnt(64); for (let i = 0; i < n; i++) rim(i / n * TAU, R, v * (o.alt && i % 2 ? .6 : 1), o.vt || 0, Array.isArray(c[0]) ? c[i % c.length] : c, c2, o.dl ? o.dl(i / n) : 0, o); hit(Array.isArray(c[0]) ? c[0] : c); if (o.dl) SFX.volley(10, 1.4, 265); });
    const hub = (t, c, c2) => at(t, () => { const n = cnt(40); for (let i = 0; i < n; i++) rim(i / n * TAU, 4, 105, 0, c, c2, 0, { k: 1.5, life: 1.5, g: 2 }); hit(c, 1.2, .8); });
    const barge = (t, c, c2, q) => at(t, () => { const n = cnt(11); world.barges.forEach((x, b) => { for (let j = 0; j < n; j++) { const e = lerp(.7, Math.PI - .7, j / (n - 1)); jet(x, 0, -158, Math.cos(e) * 66, Math.sin(e) * 74, 0, 2.5, b % 2 ? c2 : c, GOLD, .46, .8, q ? j * .05 : 0, .75, 15); } }); fw.flash(-30, 40, -140, c, 1.3, 100, 1.8); SFX.boom(165, .9, -30, -158); });
    // 1. dua belas dentang: tiap dentang satu angka jam menyala dari poros ke luar
    at(0, () => SFX.bell(12)); star(0, [WHITE, GOLD], GOLD, 66);
    for (let q = 0; q < 12; q++) at(q * 2.2 + .05, () => { const a0 = Math.PI / 2 - (q + 1) / 12 * TAU, n = cnt(15), c = q === 11 ? GOLD : UNI[q % 3]; for (let j = 0; j < n; j++) { const a = a0 + (j / (n - 1) - .5) * .5; rim(a, R, 88, 0, c, WHITE, 0, { life: 2.4 }); if (j % 2) rim(a, 6, 74, 0, WHITE, c, 0, { k: 1.2, life: 1.3 }); } hit(c, 1.2, .9); });
    // di sela dentang: kejar-kejaran searah jarum jam, setengah roda bergantian, bunga dua lapis
    star(3.3, [PINK, WHITE], VIOLET, 30, { vt: -58, dl: u => (1 - u) * 1.6 }); for (const s of [0, 1]) at(7.7 + s * .7, () => { const n = cnt(36); for (let i = 0; i < n; i++) rim((s ? 0 : Math.PI) - Math.PI / 2 + i / n * Math.PI, R, 64, 0, s ? BLUE : RED, WHITE); hit(s ? BLUE : RED, 1.3, .8); });
    barge(5.5, RED, BLUE, 0); hub(12.1, GOLD, WHITE); star(12.6, GOLD, ORANGE, 74, { alt: 1 }); barge(14.4, WHITE, CYAN, 1); star(16.6, UNI, WHITE, 68, { dl: u => Math.abs(u - .5) * 2.4 }); barge(20.8, BLUE, RED, 0); star(23, [CYAN, VIOLET], WHITE, 40, { vt: 55, dl: u => u * 1.4 });
    // 2. roda api: seluruh lingkar menyembur menyamping dan berputar
    for (let q = 0; q < 16; q++) at(28 + q * .25, () => { const n = cnt(20); for (let i = 0; i < n; i++) rim(i / n * TAU - q * .13, R, 26, -72, q % 8 < 4 ? GOLD : PINK, WHITE, i % 3 * .08, { life: 1.5, s: .6 }); if (q % 3 < 1) hit(q % 8 < 4 ? GOLD : PINK, 1.1, 0); if (q % 4 < 1) SFX.volley(7, 1, 265); });
    // 3. jari-jari: dari poros ke lingkar, lalu lingkar membalas ke luar
    [[33, CYAN, BLUE], [35.2, PINK, RED], [37.4, GREEN, GOLD]].forEach(([t, a, b], q) => { hub(t, WHITE, a); star(t + .75, [a, b], WHITE, 70); barge(t + 1.3, a, b, q % 2); });
    // 4. Union Jack: delapan lengan merah putih biru
    for (let q = 0; q < 3; q++) at(40 + q * 1.1, () => { const n = cnt(9); for (let k = 0; k < 8; k++) for (let j = 0; j < n; j++) rim(k * Math.PI / 4 + (j / (n - 1) - .5) * .26, R, 58 + j % 3 * 12, 0, k % 2 ? (j % 3 === 1 ? RED : WHITE) : (j % 3 ? WHITE : RED), k % 2 ? BLUE : RED, 0, { life: 2.2 }); hit(UNI[q], 1.5, 1); });
    // 5. penutup: roda, poros, dan tongkang menembak bersama, lalu willow emas
    for (let q = 0; q < 5; q++) { star(44.5 + q * 1.15, [UNI[q % 3], WHITE], GOLD, 78, { alt: q % 2 }); barge(45 + q * 1.15, UNI[(q + 1) % 3], WHITE, q % 2); } hub(47, WHITE, GOLD);
    for (let q = 0; q < 6; q++) at(50.5 + q * .7, () => { const n = cnt(38); for (let i = 0; i < n; i++) rim(i / n * TAU + q, R, rnd(50, 85), 0, GOLD, ORANGE, rnd(.4), { life: 3.6, tail: 1.6, g: 13, fl: .35 }); hit(GOLD, 1.5, 1); }); at(55, () => { for (const x of [-90, 0, 90]) fw.burst('willow', w.X + x, 178, w.Z - 10, 62, { c1: GOLD, mute: x !== 0 }); });
  },

  // ===== Monas: 24 titik mengelilingi tugu, lidah api emas, air mancur, video mapping =====
  monas(at, Q) {
    const Z = world.monZ, P = world.pads, TOP = 118, RW = i => i % 2 ? WHITE : RED;
    const hit = (c, y = 70, I = 1.5, b = 1) => { fw.flash(0, y, Z + 80, c, I * .6, 100, 2); if (b) SFX.boom(195, b, 0, Z); if (fw.sn > 20) fw.smoke(rnd(-50, 50), rnd(30, 110), Z - 25, 38, 9, .2, 3, 2, 0); };
    // cincin tugu: v = laju ke atas, o = condong ke luar, dl = pola urutan
    const ring = (t, cf, v = 82, out = 0, dl = () => 0, o = {}) => at(t, () => { const n = fw.mul < .7 ? 2 : 1; P.forEach(([x, z], i) => { if (i % n) return; const a = i / P.length, dx = x / 46, dz = (z - Z) / 46; jet(x, 1, z, dx * out, v, dz * out, o.life || 2.7, cf(i / n), o.c2 || cf(i / n), o.s || .5, o.tail ?? .9, dl(a), .75, o.g ?? 15, o.fl || 0); }); hit(cf(0), 50, 1.3, .9); if (dl(.5) + dl(.9)) SFX.volley(10, 1.4, 195); });
    // mahkota dari cawan api
    const crown = (t, c, c2, v = 34, up = 26) => at(t, () => { const n = cnt(40); for (let i = 0; i < n; i++) { const a = i / n * TAU; jet(Math.cos(a) * 6, TOP, Z + Math.sin(a) * 6, Math.cos(a) * v, up + i % 3 * 6, Math.sin(a) * v, 3.2, c, c2, .5, 1.4, i % 2 * .15, .8, 12, .45); } hit(c, 112, 1.6, 1); });
    const fan = (t, c, c2, q) => at(t, () => { const n = cnt(15); for (const s of [-1, 1]) for (let j = 0; j < n; j++) { const e = lerp(.3, 1.5, j / (n - 1)); jet(s * 62, 1, Z + 30, -s * Math.cos(e) * 78, Math.sin(e) * 88, 0, 2.6, j % 2 ? c2 : c, c, .52, .9, q ? j * .06 : 0, .75, 15); } hit(c, 60, 1.4, 1); });
    // bendera: merah meledak di atas, putih di bawah
    const flag = (t, x, R = 46) => { at(t, () => { fw.launch([x, 2, Z - 70], [x, 196, Z - 90], 1.3, 'peony', R, { c1: RED, c2: RED, s: .6, I: 1.5 }); fw.launch([x, 2, Z - 70], [x, 142, Z - 90], 1.3, 'peony', R, { c1: WHITE, c2: WHITE, s: .6, I: 1, mute: true }); }); };
    // 1. api tugu mekar, lalu cincin merah putih berkejaran mengelilingi tugu
    crown(0, GOLD, ORANGE, 42, 30); ring(.5, RW, 86, 0, a => a * 1.7); ring(2.7, i => RW(i + 1), 86, 0, a => (1 - a) * 1.7); flag(4.2, 0, 56);
    // 2. teratai: cincin merekah ke luar dalam tiga lapis
    [[7, 12, 92, WHITE], [7.45, 30, 74, PINK], [7.9, 48, 52, RED]].forEach(([t, o, v, c]) => ring(t, () => c, v, o, undefined, { c2: GOLD })); crown(8.6, GOLD, WHITE);
    // 3. kipas bersilang dari kiri dan kanan
    fan(11, RED, WHITE, 0); fan(12.2, WHITE, GOLD, 1); fan(13.4, RED, GOLD, 0); flag(13.2, -86); flag(14.1, 86);
    // 4. tirai emas turun dari cawan
    for (let q = 0; q < 7; q++) at(16.4 + q * .5, () => { const n = cnt(34); for (let i = 0; i < n; i++) { const a = i / n * TAU + q; jet(Math.cos(a) * 9, TOP - 3, Z + Math.sin(a) * 9, Math.cos(a) * 9, rnd(0, 7), Math.sin(a) * 9, 3.4, GOLD, ORANGE, .38, 1.5, rnd(.4), .4, 13, .5); } if (q % 3 < 1) { hit(GOLD, 90, 1.2, 0); SFX.sizzle(195, 2.2, .9); } });
    // 5. gelombang: titik tembak bernapas mengelilingi tugu, berganti warna
    for (let q = 0; q < 5; q++) ring(21 + q * 1.1, i => [RED, GOLD, GREEN, CYAN, PINK][(q + (i >> 2)) % 5], 70 + q * 6, 14, a => Math.abs(Math.sin(a * TAU)) * .7, { c2: WHITE }); crown(24, WHITE, GOLD, 26, 40); crown(26, RED, GOLD, 48, 14);
    // 6. kolam: kipas kecil sepanjang tepi air mancur
    for (let q = 0; q < 8; q++) at(28 + q * .42, () => { const z = -22 - q * 14, m = cnt(6); for (const s of [-1, 1]) for (let j = 0; j < m; j++) { const e = lerp(.9, 1.7, j / m); jet(s * 13, .5, z, s * Math.cos(e) * 24, Math.sin(e) * 34, 0, 1.6, RW(q), GOLD, .16, .6, j * .03, .8, 13); } fw.flash(0, 12, z, RW(q), 1, 32, 2.6); SFX.boom(40 - z, .28, 0, z); });
    // 7. bendera besar berjajar
    flag(31.6, -120, 42); flag(32.1, 120, 42); flag(32.8, -48); flag(33.3, 48); flag(35, 0, 64); ring(36.6, RW, 92, -10, a => a * 1.2); fan(38, WHITE, RED, 1);
    // 8. spiral memanjat tugu
    for (const [t, c, a0] of [[39.6, GOLD, 0], [39.6, RED, Math.PI], [41.6, WHITE, .8], [41.6, RED, .8 + Math.PI]]) at(t, () => { const n = cnt(38); for (let i = 0; i < n; i++) { const u = i / n, a = a0 + u * TAU * 3, r = lerp(9, 4, u); jet(Math.cos(a) * r, lerp(20, TOP, u), Z + Math.sin(a) * r, Math.cos(a) * 38, 12, Math.sin(a) * 38, 1.7, c, GOLD, .46, .7, u * 1.8, 1, 9); } SFX.volley(9, 1.8, 195); hit(c, 70, 1, .6); });
    // 9. penutup: semua titik, kipas, bendera, dan mahkota api
    for (let q = 0; q < 5; q++) { ring(44.6 + q * 1.1, i => RW(i + q), 94, q % 2 ? 26 : 4); fan(45 + q * 1.1, RW(q), GOLD, q % 2); } flag(45, -70); flag(46.2, 70); flag(48, 0, 66); crown(47, GOLD, ORANGE, 46, 30);
    for (let q = 0; q < 6; q++) ring(50.4 + q * .75, () => GOLD, 78 + rnd(26), 10 + q * 5, () => 0, { c2: ORANGE, life: 4, tail: 1.9, fl: .4, g: 13 }); crown(51, GOLD, ORANGE, 40, 40); crown(53.5, GOLD, WHITE, 54, 34); at(55, () => { for (const x of [-95, 0, 95]) fw.burst('willow', x, 188, Z - 60, 60, { mute: x !== 0 }); });
  },
};
