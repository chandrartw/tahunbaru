'use strict';
// Semua suara dibuat langsung dengan WebAudio, tanpa berkas audio.
const SFX = {
  ctx: null, vol: .8, mute: false, live: 0,
  start() {
    if (this.ctx) { this.ctx.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try {
      const c = this.ctx = new A(); this.out = c.createGain(); const k = c.createDynamicsCompressor(); k.threshold.value = -16; k.ratio.value = 6; this.out.connect(k); k.connect(c.destination); this.setVol(this.vol);
      const n = this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const cr = this.crk = c.createBuffer(1, c.sampleRate * 1.5, c.sampleRate), e = cr.getChannelData(0); for (let q = 0; q < 130; q++) { const s = Math.random() * e.length | 0, l = 60 + Math.random() * 240, v = Math.random() ** 2; for (let i = 0; i < l && s + i < e.length; i++) e[s + i] += (Math.random() * 2 - 1) * v * (1 - i / l); }
      this.hiss = this.loop('bandpass', 5200, .6, 0); this.roar = this.loop('bandpass', 620, .9, 0); this.murmur = this.loop('bandpass', 420, .7, .03); this.fount = this.loop('highpass', 2600, .4, 0);
      const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = .23; lg.gain.value = .012; l.connect(lg); lg.connect(this.murmur.gain); l.start();
    } catch (e) { this.ctx = null; }
  },
  setVol(v) { this.vol = v; if (this.ctx) this.out.gain.setTargetAtTime(this.mute ? 0 : v, this.ctx.currentTime, .05); },
  loop(type, f, q, g) { const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(); s.buffer = this.noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; a.gain.value = g; s.connect(b); b.connect(a); a.connect(this.out); s.start(0, Math.random() * 2); return a; },
  set(k, g) { if (this.ctx) this[k].gain.setTargetAtTime(g, this.ctx.currentTime, .12); },
  hit(buf, t, dur, type, f0, f1, g, pan = 0, rate = 1) {
    if (!this.ctx || this.mute || this.live > 26) return; const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(); s.buffer = buf; s.playbackRate.value = rate; b.type = type; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0005, t + dur); s.connect(b); b.connect(a);
    if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(pan, -.8, .8); a.connect(p); p.connect(this.out); } else a.connect(this.out); this.live++; s.onended = () => this.live--; s.start(t, Math.random() * .4); s.stop(t + dur);
  },
  tone(f0, f1, t, dur, g, type = 'sine') { if (!this.ctx || this.mute) return; const c = this.ctx, o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); a.gain.setValueAtTime(.0001, t); a.gain.linearRampToValueAtTime(g, t + .01); a.gain.exponentialRampToValueAtTime(.0004, t + dur); o.connect(a); a.connect(this.out); o.start(t); o.stop(t + dur + .02); },
  pan(x, z) { const y = camYaw(), dx = x - CAM.position.x, dz = z - CAM.position.z; return (dx * Math.cos(y) - dz * Math.sin(y)) / (Math.hypot(dx, dz) + 1); },
  boom(d, s, x = 0, z = -1) { if (!this.ctx) return; const t = this.ctx.currentTime + Math.min(d / 500, 1.1), g = clamp(s * 60 / (50 + d * .55), .02, .95), p = this.pan(x, z); this.hit(this.noise, t, .9 + s * .9, 'lowpass', 900 / (1 + d / 240), 60, g, p, .7); this.tone(95 - s * 20, 32, t, .5 + s * .3, g * .8); if (d < 200) this.hit(this.noise, t, .12, 'highpass', 1200, 900, g * .3, p); },
  thump(d) { if (!this.ctx) return; const t = this.ctx.currentTime, g = clamp(14 / (14 + d), .03, .5); this.tone(130, 45, t, .2, g); this.hit(this.noise, t, .22, 'lowpass', 1400, 200, g * .6); },
  whistle(dur) { if (!this.ctx) return; const t = this.ctx.currentTime; this.tone(900, 2400, t, dur * .9, .03, 'triangle'); this.hit(this.noise, t, dur * .8, 'bandpass', 1800, 4200, .16); },
  crackle(d, dur, delay = 0) { if (!this.ctx) return; this.hit(this.crk, this.ctx.currentTime + delay + Math.min(d / 500, 1), dur, 'highpass', 1500, 1200, clamp(70 / (70 + d), .08, .5)); },
  pop(g = .5) { if (!this.ctx) return; const t = this.ctx.currentTime; this.hit(this.noise, t, .07, 'bandpass', 2400, 500, g, rnd(-.4, .4)); this.tone(210, 60, t, .06, g * .6); },
  tick(last) { if (this.ctx) this.tone(last ? 880 : 520, last ? 880 : 500, this.ctx.currentTime, .25, .3, 'triangle'); },
  cheer(g = .3, dur = 3) { if (!this.ctx) return; const t = this.ctx.currentTime; for (const [f, k] of [[700, 1], [1250, .7], [2100, .3]]) this.hit(this.noise, t + rnd(.1), dur, 'bandpass', f, f * .8, g * k, rnd(-.5, .5)); for (let i = 0; i < 4; i++) { const f = rnd(700, 1500); this.tone(f, f * rnd(1.1, 1.5), t + rnd(.7), rnd(.3, .6), .014, 'sawtooth'); } },
  bell(n) { if (!this.ctx) return; const t = this.ctx.currentTime; for (let i = 0; i < n; i++) for (const [m, g, d] of [[1, .3, 3.6], [2, .16, 2.4], [2.4, .12, 2], [3.01, .07, 1.4], [4.2, .04, .9]]) this.tone(165 * m, 164 * m, t + i * 2.2, d, g); },
  // Auld Lang Syne, melodi tradisional
  song() { if (!this.ctx) return; const N = { C: 261.6, D: 293.7, F: 349.2, G: 392, A: 440, c: 523.3, d: 587.3 }, s = 'C1 F1.5 F.5 F1 A1 G1.5 F.5 G1 A1 F1.5 F.5 A1 c1 d3 d1 c1.5 A.5 A1 F1 G1.5 F.5 G1 A1 F1.5 D.5 D1 C1 F3 d1 c1.5 A.5 A1 F1 G1.5 F.5 G1 d1 c1.5 A.5 A1 c1 d3 d1 c1.5 A.5 A1 F1 G1.5 F.5 G1 A1 F1.5 D.5 D1 C1 F3'; let t = this.ctx.currentTime + .1; for (const q of s.split(' ')) { const f = N[q[0]], d = parseFloat(q.slice(1)) * .5; this.tone(f * 2, f * 2, t, d + .7, .085, 'triangle'); this.tone(f, f, t, d + .5, .07); t += d; } },
};
