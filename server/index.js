// Server multiplayer: satu Durable Object per ruang, meneruskan pesan antarpemain lewat WebSocket.
import { DurableObject } from 'cloudflare:workers';

const CODE = /^[A-HJ-NP-Z2-9]{5}$/, LOCS = ['dubai', 'monas', 'london'];
const ITEMS = ['roket', 'krisan', 'willow', 'hati', 'strobo', 'cake', 'mancur', 'gasing', 'petasan', 'kawat', 'tembak', 'suar'];
const MAX = 18, SIM = 62e3, DAY = 86400e3, EXPIRE = 10 * 60e3, DECAY = 1.15;

const ADMIN = 'adminganteng'; // nickname yang boleh memutar simulasi pukul 00.00 untuk seluruh ruang
const num = (v, a, b) => Number.isFinite(v) ? Math.min(b, Math.max(a, Math.round(v * 1000) / 1000)) : 0;
const cleanName = s => String(s || '').replace(/[\p{C}<>]/gu, '').trim().slice(0, 14) || 'Tamu';

const LIST = { t: 0, s: '[]' };

export default {
  async fetch(req, env) {
    const url = new URL(req.url), m = url.pathname.match(/^\/ruang\/([A-Z0-9]{5})$/), origin = req.headers.get('Origin') || '', ok = (env.ALLOWED_ORIGINS || '').split(',').includes(origin);
    if (url.pathname === '/ruang' && req.method === 'GET') { // daftar ruang terbuka, disimpan 4 detik supaya hemat kuota
      if (Date.now() - LIST.t > 4000) { LIST.t = Date.now(); try { LIST.s = JSON.stringify(await env.GATE.get(env.GATE.idFromName('gate')).daftar()); } catch { LIST.s = '[]'; } }
      return new Response(LIST.s, { headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...(ok && { 'access-control-allow-origin': origin, vary: 'Origin' }) } });
    }
    if (!m || !CODE.test(m[1])) return new Response('Tidak ditemukan', { status: 404 });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Butuh WebSocket', { status: 426 });
    // Hanya halaman game ini yang boleh tersambung
    let host = ''; try { host = new URL(origin).host; } catch { }
    if (host !== url.host && !ok) return new Response('Asal tidak diizinkan', { status: 403 });
    return env.ROOM.get(env.ROOM.idFromName(m[1])).fetch(req);
  },
};

// Satu penjaga untuk semua ruang: membatasi ruang aktif dan pemakaian per hari supaya kuota gratis tidak terlewati
const TTL = 10 * 60e3, REPORT = 20e3, today = () => new Date().toISOString().slice(0, 10); // kuota Cloudflare kembali penuh pukul 00.00 UTC
export class Gate extends DurableObject {
  constructor(ctx, env) { super(ctx, env); ctx.blockConcurrencyWhile(async () => { this.d = await ctx.storage.get('d') || { day: today(), m: 0, s: 0, rooms: {} }; for (const c in this.d.rooms) if (typeof this.d.rooms[c] === 'number') this.d.rooms[c] = { t: this.d.rooms[c], n: 0 }; }); }
  daftar() { this.d.m += 20; const n = Date.now(); return Object.entries(this.d.rooms).filter(([, r]) => r.n > 0 && !r.priv && n - r.t < TTL).map(([code, r]) => ({ code, loc: r.loc, n: r.n, maks: MAX, nama: r.nama })).sort((a, b) => (a.n >= MAX) - (b.n >= MAX) || b.n - a.n).slice(0, 30); }
  // m = pesan masuk, s = detik aktif sejak laporan terakhir. Mengembalikan '' bila boleh lanjut
  async lapor(code, m, s, aksi, info) {
    const d = this.d, n = Date.now(), v = (k, x) => { const q = parseInt(this.env[k], 10); return q >= 0 ? q : x; }; if (d.day !== today()) { d.day = today(); d.m = d.s = 0; }
    d.m += m; d.s += s; for (const c in d.rooms) if (n - d.rooms[c].t > TTL) delete d.rooms[c];
    let no = ''; if (aksi === 'tutup') delete d.rooms[code];
    else if (d.m >= v('PESAN_HARIAN', 1.6e6) || d.s >= v('DETIK_HARIAN', 75e3)) { no = 'habis'; delete d.rooms[code]; }
    else if (aksi === 'buka' && !d.rooms[code] && Object.keys(d.rooms).length >= v('MAX_RUANG', 10)) no = 'penuh'; else d.rooms[code] = { t: n, ...info };
    await this.ctx.storage.put('d', d); return no;
  }
}

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.rate = new Map(); this.saved = 0; this.told = 0; this.seen = 0;
    // Bangun dari tidur: hitungan yang belum dilaporkan hilang, jadi diganti taksiran tertinggi
    const k = ctx.getWebSockets().length; this.use = { m: k * 150, s: k ? 20 : 0 };
    ctx.blockConcurrencyWhile(async () => { this.room = await ctx.storage.get('room') || null; });
  }
  async report(aksi, join) { const L = this.live(), n = L.length + (join ? 1 : 0), info = { n, loc: this.room.loc, priv: !!this.room.priv, nama: L.length ? L[0].a.name : join || '' }; if (aksi === 'lanjut' && !n) return ''; this.gate ||= this.env.GATE.get(this.env.GATE.idFromName('gate')); const u = this.use; this.use = { m: 0, s: 0 }; this.told = Date.now(); try { return await this.gate.lapor(this.room.code, u.m, Math.ceil(u.s), aksi, info); } catch { this.gate = null; return 'habis'; } }
  // Kabari penjaga: pemakaian, jumlah pemain, dan lokasi. Kalau kuota habis, semua diputus
  tell() { this.ctx.waitUntil(this.report('lanjut').then(no => { if (no) for (const { ws } of this.live()) try { ws.close(4010, 'kuota habis'); } catch { } })); }
  live(except) { // pemain yang masih tersambung, urut waktu masuk; yang pertama jadi tuan rumah
    return this.ctx.getWebSockets().filter(w => w !== except && w.readyState === 1 && w.deserializeAttachment()).map(ws => ({ ws, a: ws.deserializeAttachment() })).sort((x, y) => x.a.join - y.a.join || x.a.id - y.a.id);
  }
  send(o, except) { const s = JSON.stringify(o); for (const { ws } of this.live(except)) try { ws.send(s); } catch { } }
  state(except) { const L = this.live(except); return { t: 'state', priv: !!this.room.priv, loc: this.room.loc, sim: this.sim(), hype: this.hype(), host: L.length ? L[0].a.id : -1, now: Date.now() }; }
  hype(add = 0) { const n = Date.now(), r = this.room; r.h = Math.min(100, Math.max(0, r.h - (n - r.ht) / 1000 * DECAY) + add); r.ht = n; return Math.round(r.h * 10) / 10; }
  // Simulasi hitung mundur yang masih berjalan; pertunjukan utama selalu mengikuti jam WIB di tiap pemain
  sim() { const s = this.room.sim || 0; return Date.now() < s + SIM ? s : 0; }
  fresh() { Object.assign(this.room, { sim: 0, h: 12, ht: Date.now() }); }
  save() { this.saved = Date.now(); return this.ctx.storage.put('room', this.room); }

  async fetch(req) {
    const url = new URL(req.url), q = url.searchParams, [client, ws] = Object.values(new WebSocketPair()); let L = this.live();
    const refuse = (code, why) => { ws.accept(); ws.close(code, why); return new Response(null, { status: 101, webSocket: client }); };
    if (L.length >= MAX) return refuse(4003, 'penuh');
    let fresh = false; if (!this.room) { if (q.get('baru') !== '1') return refuse(4004, 'tidak ada'); this.room = { loc: LOCS.includes(q.get('loc')) ? q.get('loc') : 'monas', priv: q.get('privat') === '1' }; fresh = true; this.fresh(); }
    else if (q.get('baru') === '1') return refuse(4009, 'kode terpakai');
    this.room.code = url.pathname.slice(-5);
    if (!L.length) { const no = await this.report('buka', cleanName(q.get('nama'))); if (no) { if (fresh) this.room = null; return no === 'habis' ? refuse(4010, 'kuota habis') : refuse(4011, 'semua ruang terpakai'); } L = this.live(); }
    const used = new Set(L.map(p => p.a.id)); let id = 0; while (used.has(id)) id++;
    this.ctx.acceptWebSocket(ws); const a = { id, name: cleanName(q.get('nama')), join: Date.now() }; a.adm = a.name.toLowerCase() === ADMIN; ws.serializeAttachment(a);
    await this.ctx.storage.deleteAlarm(); await this.save();
    ws.send(JSON.stringify({ t: 'hai', id, adm: a.adm, players: L.map(p => ({ id: p.a.id, name: p.a.name, p: p.a.p })) })); ws.send(JSON.stringify(this.state()));
    this.send({ t: 'masuk', id, name: a.name }, ws); if (id || L.length) this.tell();
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, raw) {
    if (!this.room) return; const t = Date.now(); this.use.m++; this.use.s += Math.min(10, (t - (this.seen || t)) / 1000); this.seen = t;
    if (t - this.told > REPORT) this.tell();
    if (typeof raw !== 'string' || raw.length > 400) return;
    const a = ws.deserializeAttachment(), n = Date.now(); if (!a) return;
    const r = this.rate.get(ws) || { t: n, c: 0, f: 0 }; if (n - r.t > 1000) { r.t = n; r.c = 0; } r.c++; this.rate.set(ws, r); if (r.c > 120) return ws.close(4008, 'terlalu cepat'); if (r.c > 40) return;
    let m; try { m = JSON.parse(raw); } catch { return; } if (!m || typeof m !== 'object') return;
    const host = () => this.live()[0]?.a.id === a.id;
    if (m.t === 'ping') ws.send(JSON.stringify({ t: 'pong', c: num(m.c, 0, 1e15), s: n }));
    else if (m.t === 'p' && Array.isArray(m.p)) { // x, z, arah, tengadah, benda, mengayun
      const p = [num(m.p[0], -6, 6), num(m.p[1], -8, 10), num(m.p[2], -1e4, 1e4), num(m.p[3], -1.6, 1.6), num(m.p[4], 0, ITEMS.length - 1) | 0, m.p[5] ? 1 : 0];
      if (n - (a.at || 0) > 3000) { a.p = p; a.at = n; ws.serializeAttachment(a); } this.send({ t: 'p', id: a.id, p }, ws);
    } else if (m.t === 'f' && ITEMS.includes(m.it)) {
      if (n - r.f < 200) return; r.f = n; const h = this.hype(num(m.pts, 0, 14)); if (n - this.saved > 10e3) this.save();
      this.send({ t: 'f', id: a.id, it: m.it, s: num(m.s, 1, 2e9) | 0, p: (Array.isArray(m.p) ? m.p : []).slice(0, 4).map((v, i) => num(v, i > 1 ? -1e4 : -10, i > 1 ? 1e4 : 10)), h });
    } else if (m.t === 'padam') this.send({ t: 'padam', id: a.id }, ws);
    else if (m.t === 'cepat') { const w = (n + 7 * 3600e3) % DAY; if (!a.adm || this.sim() || w < SIM || w > DAY - 75e3) return; this.room.sim = n + 10.5e3; await this.save(); this.send(this.state()); }
    else if (host()) {
      if (m.t === 'lokasi' && LOCS.includes(m.loc)) { this.fresh(); this.room.loc = m.loc; } else return;
      this.tell(); await this.save(); this.send(this.state());
    }
  }
  async gone(ws) {
    const a = ws.deserializeAttachment(); this.rate.delete(ws); if (!a) return; ws.serializeAttachment(null);
    if (this.live(ws).length) { this.send({ t: 'keluar', id: a.id }, ws); this.send(this.state(ws), ws); this.tell(); } else { if (this.room) await this.report('tutup'); await this.ctx.storage.setAlarm(Date.now() + EXPIRE); }
  }
  async webSocketClose(ws, code) { try { ws.close(code === 1005 || code === 1006 ? 1000 : code); } catch { } await this.gone(ws); }
  async webSocketError(ws) { await this.gone(ws); }
  async alarm() { if (!this.live().length) { this.room = null; await this.ctx.storage.deleteAll(); } }
}
