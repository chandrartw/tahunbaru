'use strict';
// Semua suara dibuat langsung dengan WebAudio, tanpa berkas audio.
// Ledakan disintesis sekali di awal (retakan, badan, sub, gemuruh), lalu diputar dengan jarak, tundaan suara, dan gema kota.
const SFX = {
  ctx: null, vol: .8, mute: false, live: 0, big: [], mid: [], crk: null,
  start() {
    if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try {
      const c = this.ctx = new A(), low = Qi === 0; this.out = c.createGain(); this.bus = c.createGain();
      const k = c.createDynamicsCompressor(); k.threshold.value = -13; k.knee.value = 12; k.ratio.value = 5; k.attack.value = .004; k.release.value = .22; this.bus.connect(k); k.connect(this.out); this.out.connect(c.destination); this.setVol(this.vol);
      this.rev = c.createConvolver(); this.rev.buffer = this.echo(low ? 1.5 : 3.2, low ? 1 : 2); const rg = c.createGain(); rg.gain.value = low ? .8 : .95; this.rev.connect(rg); rg.connect(this.bus);
      const n = this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const cr = this.crk = c.createBuffer(1, c.sampleRate * 1.8, c.sampleRate), e = cr.getChannelData(0); for (let q = 0; q < 150; q++) { const s = Math.random() * e.length | 0, l = 40 + Math.random() * 260, v = Math.random() ** 2.2 * 1.3, f = .2 + Math.random() * .5; let y = 0; for (let i = 0; i < l && s + i < e.length; i++) { const x = (Math.random() * 2 - 1); y += (x - y) * f; e[s + i] += (x * .5 + y) * v * Math.exp(-i / l * 5); } }
      // buat sampel ledakan bertahap supaya layar tidak tersendat
      const jobs = low ? [[1, 1.9], [0, .9], [1, 1.9]] : [[1, 2.8], [0, 1.1], [1, 2.8], [0, 1.1], [1, 2.8]]; const next = () => { const j = jobs.shift(); if (!j) return; (j[0] ? this.big : this.mid).push(this.shell(j[1], j[0])); setTimeout(next, 30); }; next();
      this.hiss = this.loop('bandpass', 5200, .6, 0); this.roar = this.loop('bandpass', 620, .9, 0); this.murmur = this.loop('bandpass', 420, .7, .03); this.fount = this.loop('highpass', 2600, .4, 0);
      const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = .23; lg.gain.value = .012; l.connect(lg); lg.connect(this.murmur.gain); l.start();
    } catch (e) { this.ctx = null; }
  },
  // Satu ledakan mortir. big: badan lebih dalam dan gemuruh panjang
  shell(dur, big) {
    const c = this.ctx, sr = c.sampleRate, N = sr * dur | 0, b = c.createBuffer(1, N, sr), o = b.getChannelData(0), W = TAU / sr; let ph = 0, a = 0, a2 = 0, br = 0, w = 1, wt = 1, hp = 0; const f0 = big ? rnd(74, 88) : rnd(120, 150), f1 = big ? rnd(27, 33) : rnd(52, 62), rl = big ? 1.5 : 4.5, e2 = rnd(.035, .06), slap = sr * e2 | 0;
    for (let i = 0; i < N; i++) {
      const t = i / sr, x = Math.random() * 2 - 1; // cutoff badan menyapu turun dengan cepat
      const fc = (big ? 95 : 260) + (big ? 3200 : 5200) * Math.exp(-t * (big ? 17 : 26)), k = Math.min(1, W * fc); a += (x - a) * k; a2 += (a - a2) * k; br += (x - br) * .012;
      if (i % 900 === 0) wt = rnd(.35, 1.2); w += (wt - w) * .0012; ph += W * (f1 + (f0 - f1) * Math.exp(-t * 9)); hp = x - hp * .4;
      const crack = hp * Math.exp(-t * 95) * 1.1 + (i > slap ? x * Math.exp(-(t - e2) * 70) * .35 : 0), body = a2 * Math.exp(-t * (big ? 5.2 : 10)) * 3.1, sub = Math.sin(ph) * Math.exp(-t * (big ? 3.3 : 8)) * 1.15 * Math.min(1, t * 260), rum = br * 5.5 * w * Math.exp(-t * rl) * Math.min(1, t * 9);
      o[i] = Math.tanh((crack + body + sub + rum) * 1.55) * .9 * Math.min(1, (N - i) / (sr * .15));
    } return b;
  },
  // Gema: pantulan gedung yang terpisah lalu ekor yang makin redup dan gelap
  echo(dur, ch) {
    const c = this.ctx, sr = c.sampleRate, N = sr * dur | 0, b = c.createBuffer(ch, N, sr); for (let q = 0; q < ch; q++) { const o = b.getChannelData(q); let y = 0; for (let i = 0; i < N; i++) { const t = i / N; y += ((Math.random() * 2 - 1) - y) * lerp(.42, .035, Math.pow(t, .5)); o[i] = y * Math.pow(1 - t, 2.6) * .17 * Math.min(1, i / (sr * .07)); }
      for (const [t, g] of [[.13, .5], [.21, .42], [.34, .4], [.52, .3], [.81, .2], [1.2, .12]]) { const s = (t + rnd(-.02, .02) + q * .017) * sr | 0; let z = 0; for (let i = 0; i < 1400 && s + i < N; i++) { z += ((Math.random() * 2 - 1) - z) * .3; o[s + i] += z * g * Math.exp(-i / 300); } } } return b;
  },
  setVol(v) { this.vol = v; if (this.ctx) this.out.gain.setTargetAtTime(this.mute ? 0 : v * .92, this.ctx.currentTime, .05); },
  loop(type, f, q, g) { const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(); s.buffer = this.noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; a.gain.value = g; s.connect(b); b.connect(a); a.connect(this.out); s.start(0, Math.random() * 2); return a; },
  set(k, g) { if (this.ctx) this[k].gain.setTargetAtTime(g, this.ctx.currentTime, .12); },
  to(node, pan, wet) { const c = this.ctx; let o = node; if (c.createStereoPanner) { o = c.createStereoPanner(); o.pan.value = clamp(pan, -.85, .85); node.connect(o); } o.connect(this.bus); if (wet) { const w = c.createGain(); w.gain.value = wet; o.connect(w); w.connect(this.rev); } },
  // Memutar sampel utuh dengan filter jarak
  play(buf, t, g, rate, cut, pan, wet) { if (!this.ctx || this.mute || !buf || this.live > 22) return; const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain(); s.buffer = buf; s.playbackRate.value = rate; f.type = 'lowpass'; f.frequency.value = cut; a.gain.value = g; s.connect(f); f.connect(a); this.to(a, pan, wet); this.live++; s.onended = () => this.live--; s.start(t); },
  hit(buf, t, dur, type, f0, f1, g, pan = 0, rate = 1, wet = 0) {
    if (!this.ctx || this.mute || this.live > 28) return; const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; b.type = type; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0005, t + dur); s.connect(b); b.connect(a); this.to(a, pan, wet); this.live++; s.onended = () => this.live--; s.start(t, Math.random() * .4); s.stop(t + dur);
  },
  tone(f0, f1, t, dur, g, type = 'sine', wet = 0) { if (!this.ctx || this.mute) return; const c = this.ctx, o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); a.gain.setValueAtTime(.0001, t); a.gain.linearRampToValueAtTime(g, t + .01); a.gain.exponentialRampToValueAtTime(.0004, t + dur); o.connect(a); this.to(a, 0, wet); o.start(t); o.stop(t + dur + .02); },
  pan(x, z) { const y = camYaw(), dx = x - CAM.position.x, dz = z - CAM.position.z; return (dx * Math.cos(y) - dz * Math.sin(y)) / (Math.hypot(dx, dz) + 1); },
  late(d) { return Math.min(d / 340, 1.5); }, // suara datang setelah cahaya
  // d = jarak (m), s = besar ledakan
  boom(d, s, x = 0, z = -1, type) {
    if (!this.ctx) return; const t = this.ctx.currentTime + this.late(d), p = this.pan(x, z) * .9, g = clamp((.35 + s) * 95 / (70 + d * .5), .05, 1.25), cut = clamp(15000 / (1 + d / 75), 900, 14000), L = s > .32 ? this.big : this.mid;
    this.play(pick(L), t, g, clamp(1.22 - s * .32, .7, 1.25) * rnd(.93, 1.07), cut, p, clamp(.22 + d / 420, .22, .95)); if (s > .32 && d < 260) this.play(pick(this.mid), t + rnd(.004), g * .45, rnd(.9, 1.2), cut * 1.4, p, .3);
    if (type === 'willow') this.sizzle(d, 2.8, .6, .35, p); else if (type === 'strobo') this.crackle(d, 2.2, .5); else if (type === 'krisan' || type === 'palem') this.sizzle(d, 1.1, .4, .12, p);
  },
  sizzle(d, dur, g = .6, dl = 0, p = 0) { if (!this.ctx) return; const t = this.ctx.currentTime + this.late(d) + dl, k = clamp(60 / (60 + d), .06, .5) * g; this.hit(this.noise, t, dur, 'bandpass', 5200, 2600, k * .3, p, 1, .3); this.hit(this.crk, t, dur, 'highpass', 2400, 1500, k * .8, p, rnd(1.1, 1.5), .3); },
  // Rentetan letupan peluncuran sepanjang dur detik
  volley(n, dur, d) { if (!this.ctx) return; n = Math.min(n, Qi === 0 ? 5 : 12); for (let i = 0; i < n; i++) this.play(pick(this.mid), this.ctx.currentTime + this.late(d) + (i + rnd(.5)) / n * dur, clamp(40 / (60 + d * .4), .06, .35), rnd(.8, 1.3), 2600, rnd(-.5, .5), .5); },
  thump(d) { if (!this.ctx) return; const t = this.ctx.currentTime + this.late(d), g = clamp(16 / (14 + d), .03, .62); this.tone(165, 42, t, .24, g); this.hit(this.noise, t, .16, 'lowpass', 1900, 160, g * .8, 0, .8, .5); this.hit(this.noise, t + .02, .5, 'bandpass', 900, 260, g * .16); },
  whistle(dur) { if (!this.ctx || this.mute) return; const c = this.ctx, t = c.currentTime, o = c.createOscillator(), v = c.createOscillator(), vg = c.createGain(), a = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(1300, t); o.frequency.exponentialRampToValueAtTime(3100, t + dur * .85); v.frequency.value = 23; vg.gain.value = 46; v.connect(vg); vg.connect(o.frequency); a.gain.setValueAtTime(.0001, t); a.gain.linearRampToValueAtTime(.045, t + .06); a.gain.exponentialRampToValueAtTime(.002, t + dur); o.connect(a); this.to(a, 0, .5); o.start(t); v.start(t); o.stop(t + dur); v.stop(t + dur); this.hit(this.noise, t, dur * .8, 'bandpass', 1500, 4600, .2, 0, 1, .2); },
  crackle(d, dur, delay = 0) { if (!this.ctx) return; this.hit(this.crk, this.ctx.currentTime + delay + this.late(d), dur, 'highpass', 1500, 1200, clamp(80 / (70 + d), .1, .7), rnd(-.3, .3), rnd(.8, 1.1), .45); },
  pop(g = .5) { if (!this.ctx) return; const t = this.ctx.currentTime; this.play(pick(this.mid), t, g * .7, rnd(1.7, 2.4), 9000, rnd(-.4, .4), .25); },
  tick(last) { if (this.ctx) this.tone(last ? 880 : 520, last ? 880 : 500, this.ctx.currentTime, .25, .3, 'triangle', .25); },
  cheer(g = .3, dur = 3) { if (!this.ctx) return; const t = this.ctx.currentTime; for (const [f, k] of [[700, 1], [1250, .7], [2100, .3]]) this.hit(this.noise, t + rnd(.1), dur, 'bandpass', f, f * .8, g * k, rnd(-.5, .5)); for (let i = 0; i < 4; i++) { const f = rnd(700, 1500); this.tone(f, f * rnd(1.1, 1.5), t + rnd(.7), rnd(.3, .6), .014, 'sawtooth'); } },
  bell(n) { if (!this.ctx) return; const t = this.ctx.currentTime; for (let i = 0; i < n; i++) for (const [m, g, d] of [[1, .32, 3.6], [2, .17, 2.4], [2.4, .13, 2], [3.01, .07, 1.4], [4.2, .05, .9]]) this.tone(165 * m, 164 * m, t + i * 2.2, d, g, 'sine', .25); },
  // Auld Lang Syne, melodi tradisional
  song() { if (!this.ctx) return; const N = { C: 261.6, D: 293.7, F: 349.2, G: 392, A: 440, c: 523.3, d: 587.3 }, s = 'C1 F1.5 F.5 F1 A1 G1.5 F.5 G1 A1 F1.5 F.5 A1 c1 d3 d1 c1.5 A.5 A1 F1 G1.5 F.5 G1 A1 F1.5 D.5 D1 C1 F3 d1 c1.5 A.5 A1 F1 G1.5 F.5 G1 d1 c1.5 A.5 A1 c1 d3 d1 c1.5 A.5 A1 F1 G1.5 F.5 G1 A1 F1.5 D.5 D1 C1 F3'; let t = this.ctx.currentTime + .1; for (const q of s.split(' ')) { const f = N[q[0]], d = parseFloat(q.slice(1)) * .5; this.tone(f * 2, f * 2, t, d + .7, .085, 'triangle', .3); this.tone(f, f, t, d + .5, .07); t += d; } },
};
