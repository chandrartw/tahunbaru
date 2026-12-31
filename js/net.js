'use strict';
// Main bareng: sambungan ke server ruang, jam bersama, dan sosok pemain lain.
// Alamat server bila game dibuka dari tempat lain (misalnya GitHub Pages). Ganti kalau nama Worker-mu berbeda.
const SERVER = 'tahunbaru.chandrartw.workers.dev';
const NET = {
  on: false, host: false, adm: false, id: -1, code: '', off: 0, others: new Map(), ws: null, last: '', next: 0, tries: 0, rtt: 1e9, first: false,
  shirts: [[1, .16, .1], [.15, .5, 1], [1, .7, .1], [.2, .85, .4], [1, .3, .65], [.95, .92, .85], [.2, .85, .9], [1, .42, .1], [.6, .35, 1], [.65, .9, .2], [.55, .3, .18], [.5, .55, .62], [1, .6, .5], [.1, .3, .75], [.75, .1, .3], [.5, 1, .8], [.85, .75, 1], [.35, .45, .15]],
  css(i) { return `rgb(${this.shirts[i % this.shirts.length].map(v => Math.round(255 * Math.pow(v, .6))).join()})`; },
  base() { const h = location.hostname, own = /\.workers\.dev$/.test(h) || h === 'localhost' || h === '127.0.0.1'; return own ? `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}` : `wss://${SERVER}`; },
  count() { return this.others.size + 1; },
  send(o) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(o)); },
  fire(it, s, me, pts) { this.send({ t: 'f', it, s, p: [me.x, me.z, me.yaw, me.pitch], pts }); },

  // ---------- Sambungan ----------
  join(code, make) {
    this.close(); this.err('Menyambung…'); const nick = $('nick').value.trim(); store.set('nick', nick); this.code = code; this.make = make; let ws;
    try { ws = new WebSocket(`${this.base()}/ruang/${code}?nama=${encodeURIComponent(nick)}${make ? `&baru=1&loc=${st.loc}${$('priv').checked ? '&privat=1' : ''}` : ''}`); } catch (e) { return this.err('Server ruang tidak bisa dihubungi dari halaman ini.'); }
    this.ws = ws; const wait = setTimeout(() => { if (!this.on) ws.close(); }, 12000);
    ws.onmessage = e => { if (ws !== this.ws) return; let m; try { m = JSON.parse(e.data); } catch (_) { return; } clearTimeout(wait); this.got(m); };
    ws.onclose = e => {
      clearTimeout(wait); if (ws !== this.ws) return; this.ws = null; const why = { 4003: 'Ruang ini sudah penuh.', 4004: 'Ruang dengan kode itu tidak ada. Cek lagi kodenya.', 4010: 'Kuota main bareng hari ini sudah habis. Buka lagi pukul 07.00 WIB. Main sendiri tetap bisa.', 4011: 'Semua ruang sedang terpakai. Coba beberapa menit lagi, atau main sendiri dulu.' }[e.code];
      if (e.code === 4009 && make) return this.join(this.newCode(), true); // kode kebetulan sudah dipakai
      if (this.on && !why && this.tries < 5) { this.wipe(); this.toast('Sambungan terputus, mencoba lagi…'); clearTimeout(this.rt); this.rt = setTimeout(() => this.join(this.code, false), 800 * 2 ** this.tries++); return; }
      if (this.on && e.code === 4010) { this.leave(); $('room').hidden = true; this.toast('Kuota main bareng habis. Kamu lanjut main sendiri.'); return; }
      if (this.on) { this.leave(); play(false); this.sheet(); } this.err(why || 'Server ruang tidak bisa dihubungi. Cek koneksimu, lalu coba lagi.');
    };
  },
  newCode() { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', b = crypto.getRandomValues(new Uint8Array(5)); return Array.from(b, v => A[v % 32]).join(''); },
  close() { clearTimeout(this.rt); const w = this.ws; this.ws = null; if (w) w.close(); },
  leave() { this.close(); this.on = this.host = this.adm = false; this.wipe(); this.tries = 0; $('pill').hidden = true; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { } this.paint(); },
  wipe() { for (const id of [...this.others.keys()]) this.drop(id); },
  got(m) {
    if (m.t === 'hai') {
      const re = this.on; this.id = m.id; this.adm = !!m.adm; this.wipe(); m.players.forEach(p => this.add(p.id, p.name, p.p)); this.on = true; this.first = !re; this.tries = 0; this.rtt = 1e9; this.last = ''; this.err(''); for (let i = 0; i < 4; i++) setTimeout(() => this.send({ t: 'ping', c: Date.now() }), i * 400);
      try { history.replaceState(null, '', '#' + this.code); } catch (e) { }
    } else if (m.t === 'pong') { const n = Date.now(), r = n - m.c; if (r >= 0 && r < this.rtt) { this.rtt = r; this.off = m.s + r / 2 - n; } }
    else if (m.t === 'state') {
      if (this.rtt === 1e9) this.off = m.now - Date.now(); const was = this.host, moved = m.loc !== st.loc; this.host = m.host === this.id; this.hostId = m.host; this.priv = m.priv; if (m.sim && m.sim !== st.sim) $('end').hidden = true; st.sim = m.sim;
      if (this.first || moved) { const f = this.first; this.first = false; $('end').hidden = true; if (f) { $('room').hidden = !this.make; play(true); this.spawn(); } if (moved) travel(m.loc); }
      st.hype = m.hype; if (this.host && !was && !this.make) this.toast('Sekarang kamu tuan rumah'); this.paint();
    } else if (m.t === 'masuk') { this.add(m.id, m.name); this.last = ''; this.toast(`${m.name} bergabung`); this.paint(); }
    else if (m.t === 'keluar') { const o = this.others.get(m.id); if (o) this.toast(`${o.name} keluar`); this.drop(m.id); this.paint(); }
    else if (m.t === 'p') { const o = this.others.get(m.id); if (o) this.pose(o, m.p); }
    else if (m.t === 'padam') { const o = this.others.get(m.id); if (o) o.lit = null; }
    else if (m.t === 'f') {
      st.hype = Math.max(m.h, st.done ? st.hype : 0); if (m.id === this.id || document.hidden || !world) return; const o = this.others.get(m.id), it = ITEMS.find(i => i.id === m.it); if (!o || !it) return;
      const me = { x: m.p[0], z: m.p[1], yaw: m.p[2], pitch: m.p[3] }; if (it.g < 2) o.jab = 1; ignite(it, me, m.s, o);
    }
  },
  spawn() { const i = this.id; CAM.position.x = [0, 1.5, -1.5, 3, -3, 4.3][i % 6]; CAM.position.z = 3.4 + (i / 6 | 0) * 1.6; },
  arrive() { if (this.on) { this.spawn(); this.last = ''; } for (const o of this.others.values()) this.dress(o); },

  // ---------- Pemain lain ----------
  pose(o, p) { o.to = p; if (!o.x && o.x !== 0) { [o.x, o.z, o.yaw, o.pitch] = p; } },
  add(id, name, p) { this.drop(id); const o = { id, name, lit: null, w: 0, wt: 0, jab: 0, tip: V3(0, 0, 0), lt: V3(0, 0, 0), g: new T.Group(), step: 0 }; o.g.visible = false; scene.add(o.g); this.others.set(id, o); this.dress(o); this.label(o); if (p) this.pose(o, p); },
  drop(id) { const o = this.others.get(id); if (!o) return; this.others.delete(id); scene.remove(o.g); if (o.tag) { o.tag.material.map.dispose(); o.tag.material.dispose(); } },
  dress(o) { // sosok memakai baju khas lokasi, warnanya per pemain
    if (o.loc === st.loc) return; o.loc = st.loc; const G = AVA[st.loc] || (AVA[st.loc] = peopleGeos(st.loc, true)), c = this.shirts[o.id % this.shirts.length], mk = g => { const m = new T.InstancedMesh(g, M.ava, 1); m.setMatrixAt(0, new T.Matrix4()); m.setColorAt(0, new T.Color(c[0] * 1.5, c[1] * 1.5, c[2] * 1.5)); m.frustumCulled = false; return m; };
    if (o.body) o.g.remove(o.body, o.arm); o.body = mk(G[0]); o.arm = mk(G[1]); o.arm.position.set(.22, 1.36, 0); o.g.add(o.body, o.arm);
  },
  label(o) {
    const t = canvasTex(256, 64, c => { c.font = '700 34px Figtree,system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = Math.min(248, c.measureText(o.name).width + 34); c.fillStyle = 'rgba(7,19,28,.72)'; c.beginPath(); const x = 128 - w / 2, r = 24; c.moveTo(x + r, 6); c.arcTo(x + w, 6, x + w, 58, r); c.arcTo(x + w, 58, x, 58, r); c.arcTo(x, 58, x, 6, r); c.arcTo(x, 6, x + w, 6, r); c.fill(); c.fillStyle = this.css(o.id); c.fillText(o.name, 128, 34, 226); });
    o.tag = new T.Sprite(new T.SpriteMaterial({ map: t, color: 0xb8b8b8, transparent: true, depthWrite: false })); o.tag.scale.set(.88, .22, 1); o.tag.position.set(0, 1.98, 0); o.tag.renderOrder = 12; o.g.add(o.tag);
  },
  clearLit() { for (const o of this.others.values()) o.lit = null; },
  update(dt) {
    if (!this.on) return; const k = 1 - Math.exp(-dt * 10); let lights = 0;
    for (const o of this.others.values()) {
      if (!o.to) continue; const [x, z, y, p] = o.to, dx = x - o.x, dz = z - o.z; o.x += dx * k; o.z += dz * k; o.yaw += Math.atan2(Math.sin(y - o.yaw), Math.cos(y - o.yaw)) * k; o.pitch += (p - o.pitch) * k;
      const sp = Math.min(1, Math.hypot(dx, dz) * 3), wv = o.lit && o.to[5] && o.lit.it.id !== 'tembak' ? 1 : 0; o.step += dt * 9 * sp; o.w += (wv - o.w) * k; o.wt += dt * o.w * 7.5; o.jab = Math.max(0, o.jab - dt * 2.4);
      o.g.position.set(o.x, Math.abs(Math.sin(o.step)) * .045 * sp, o.z); o.g.rotation.y = o.yaw; const d = Math.hypot(o.x - CAM.position.x, o.z - CAM.position.z); o.g.visible = st.phase === 'play' && d > .55; o.tag.visible = !$('hud').classList.contains('clean');
      o.arm.rotation.set(clamp(o.pitch * .5, -.4, .9) + (o.lit ? .3 : 0) + Math.sin(o.wt * 2) * .22 * o.w - Math.sin(o.jab * Math.PI) * .9, Math.sin(o.wt) * .5 * o.w, -Math.sin(o.wt) * .35 * o.w);
      if (!o.lit) continue; o.g.updateMatrixWorld(true); o.tip.set(.11, .42, -.52).applyMatrix4(o.arm.matrixWorld); if (o.fresh !== o.lit) { o.fresh = o.lit; o.lt.copy(o.tip); }
      const L = o.lit, D = L.it.hold, f = Math.min(1, L.t * 2.5 + .05, Math.max(0, (D - L.t) * 1.5)), F = o.dir || (o.dir = V3(0, 0, 0)); F.set(-Math.sin(o.yaw) * Math.cos(o.pitch), Math.sin(o.pitch), -Math.cos(o.yaw) * Math.cos(o.pitch)); burn(dt, L, o.tip, o.lt, F, 2.2, f); o.lt.copy(o.tip);
      if (lights++ < 2 && L.it.id !== 'tembak') fw.flash(o.tip.x, o.tip.y, o.tip.z, L.it.id === 'suar' ? L.c : GOLD, .4 * f * rnd(.8, 1.1), 1.1, 6, o); if (L.t >= D) o.lit = null;
    }
    // kirim posisi sendiri hanya bila berubah, paling sering sekitar 7 kali per detik
    this.next -= dt; if (this.next < 0 && st.phase === 'play') { this.next = .15; const p = [+CAM.position.x.toFixed(2), +CAM.position.z.toFixed(2), +yaw.toFixed(2), +pitch.toFixed(2), st.item, st.hold && st.lit ? 1 : 0], s = p.join(); if (s !== this.last) { this.last = s; this.send({ t: 'p', p }); } }
  },

  // ---------- Tampilan ----------
  err(s) { $('nerr').textContent = s; },
  toast(s) { const t = $('toast'); t.textContent = s; t.classList.add('on'); clearTimeout(this.tt); this.tt = setTimeout(() => t.classList.remove('on'), 2600); },
  link() { const own = /github\.io$|workers\.dev$|^localhost$|^127\./.test(location.hostname); return (own ? location.origin + location.pathname : `https://${SERVER}/`) + '#' + this.code; },
  // Daftar ruang terbuka: disegarkan tiap 10 detik selama lembarnya terlihat, paling lama 3 menit
  async rooms(n = 18) {
    clearTimeout(this.lt); if (this.on || $('room').hidden) return; const ul = $('rooms'); let L = null;
    try { const r = await fetch(this.base().replace(/^ws/, 'http') + '/ruang', { cache: 'no-store' }); if (r.ok) L = await r.json(); } catch (e) { } if (this.on || $('room').hidden) return;
    const li = (...c) => { const e = document.createElement('li'); e.append(...c); return e; }, el = (t, x) => { const e = document.createElement(t); e.textContent = x; return e; };
    ul.replaceChildren(...(L && L.length ? L.map(r => { const b = el('button', r.n >= r.maks ? 'Penuh' : 'Masuk'), d = document.createElement('div'); d.append(el('b', `Ruang ${r.nama || 'Tamu'}`), el('span', `${(PLACES[r.loc] || PLACES.monas).name}, ${r.n}/${r.maks} orang`)); b.disabled = r.n >= r.maks; b.setAttribute('aria-label', `Masuk ke ruang ${r.nama}`); b.onclick = () => { SFX.start(); this.join(r.code, false); }; return li(d, b); }) : [li(el('span', L ? 'Belum ada ruang yang buka. Buat yang pertama!' : 'Daftar ruang belum bisa dimuat.'))]));
    if (n > 1) this.lt = setTimeout(() => this.rooms(n - 1), 10000);
  },
  sheet() { this.err(''); this.paint(); $('room').hidden = false; this.rooms(); st.hold = false; if (document.pointerLockElement) document.exitPointerLock(); },
  paint() {
    $('lobby').hidden = this.on; $('inroom').hidden = !this.on; $('mkloc').textContent = PLACES[st.loc].name; const p = $('pill'); p.hidden = !this.on; if (!this.on) return; p.textContent = `Ruang ${this.code}, ${this.count()} orang`; $('rcode').textContent = this.code; $('rlink').value = this.link(); $('rhint').textContent = this.priv ? 'Ruang privat. Hanya yang punya kode atau link ini yang bisa masuk.' : 'Ruang ini tampil di daftar, jadi siapa saja bisa masuk. Ajak temanmu lewat link ini.'; $('rloc').hidden = !this.host;
    const L = [{ id: this.id, name: `${$('nick').value.trim() || 'Tamu'} (kamu)` }, ...this.others.values()]; $('plist').replaceChildren(...L.map(o => { const li = document.createElement('li'), i = document.createElement('i'); i.style.background = this.css(o.id); li.append(i, o.name + (o.id === this.hostId ? ', tuan rumah' : '')); return li; }));
    $('rlocs').innerHTML = Object.entries(PLACES).map(([k, q]) => `<button data-k="${k}" aria-pressed="${k === st.loc}">${q.name}</button>`).join('');
  },
  ui(on, pickB) {
    // Pratinjau di claude.ai memblokir sambungan ke server lain
    if (window.claude || /claude/.test(location.hostname)) { $('mp').hidden = true; return; }
    $('nick').value = store.get('nick', ''); on('mp', () => this.sheet()); on('pill', () => this.sheet()); on('rback', () => $('room').hidden = true); on('rclose', () => $('room').hidden = true); on('rleave', () => { $('room').hidden = true; this.leave(); play(false); });
    on('mk', () => { SFX.start(); this.join(this.newCode(), true); }); const jn = () => { const c = $('code').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 5) return this.err('Kodenya terdiri dari 5 huruf atau angka.'); SFX.start(); this.join(c, false); }; on('jn', jn); $('code').onkeydown = e => { if (e.key === 'Enter') jn(); };
    on('copy', async () => { const b = $('copy'); try { await navigator.clipboard.writeText(this.link()); b.textContent = 'Link tersalin'; } catch (e) { $('rlink').focus(); $('rlink').select(); b.textContent = 'Salin dari kotak di bawah'; } setTimeout(() => b.textContent = 'Salin link undangan', 2200); });
    pickB('rlocs', d => { if (d.k !== st.loc) { this.send({ t: 'lokasi', loc: d.k }); $('room').hidden = true; } });
    const h = location.hash.slice(1).toUpperCase(); if (/^[A-Z0-9]{5}$/.test(h)) { $('code').value = h; this.sheet(); }
  },
};
const AVA = {};
