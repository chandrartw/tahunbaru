'use strict';
// Tangan pemain dan benda yang dipegang, digambar di kamera terpisah agar tidak menembus dunia.
class Hand {
  constructor() {
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(60, 1, .03, 8); this.root = new T.Group(); this.arm = new T.Group(); this.scene.add(this.root); this.root.add(this.arm);
    this.sway = { x: 0, y: 0, r: 0 }; this.low = 1; this.wave = 0; this.wt = 0; this.jab = 0; this.props = {}; this.tip = new T.Object3D(); this.arm.add(this.tip); this.buildProps();
  }
  skin(loc) {
    if (this.mesh) { this.arm.remove(this.mesh); this.mesh.geometry.dispose(); }
    const glove = loc === 'london', s = glove ? [.05, .055, .07] : loc === 'dubai' ? [.4, .25, .17] : [.37, .225, .145], sl = loc === 'london' ? [.055, .085, .16] : loc === 'dubai' ? [.7, .67, .6] : [.5, .05, .045], nail = glove ? s : [.5, .33, .26];
    const c = [], F = [[.037, .0108, 1], [.0125, .0114, 1.06], [-.0125, .0112, 1.03], [-.036, .0098, .9]];
    for (const [y, r, l] of F) { const A = [.04, y * .92, -.024], B = [.012, y, -.036 * l], C = [-.021 * l, y, -.03], D = [-.027 * l, y, -.004], E = [-.017, y, .013]; c.push([...A, ...B, r * 1.12, r, 0], [...B, ...C, r, r * .96, 0], [...C, ...D, r * .96, r * .92, 0], [...D, ...E, r * .92, r * .82, 0]); }
    c.push([.047, .03, -.018, .047, -.03, -.016, .014, .013, 0], [.05, .028, .004, .049, -.034, .006, .0165, .0175, 0], [.043, .024, .022, .046, -.032, .022, .0125, .016, 0]); // telapak
    c.push([.042, -.026, .026, .022, .004, .034, .0165, .0138, 0], [.022, .004, .034, -.004, .024, .0285, .0132, .0118, 0], [-.004, .024, .0285, -.02, .033, .02, .0112, .0095, 0]); // jempol
    c.push([.05, -.04, .008, .06, -.1, .022, .022, .0225, 0]);
    const o = sdfMesh(c, .0065, [-.05, -.11, -.062], [.09, .062, .06], .0036, [[s, [0]], [nail, [0]]]);
    const g = new Geo().add(o), D = [[.0575, -.082, .018, .0315], [.0635, -.1, .0235, .0335], [.085, -.18, .05, .038], [.12, -.32, .1, .047], [.16, -.5, .16, .055]];
    g.tube([.056, -.074, .016], [.0585, -.085, .0195], .0335, .0345, mulc(sl, .75), [0], 18); for (let i = 0; i < 4; i++) g.tube(D[i].slice(0, 3), D[i + 1].slice(0, 3), D[i][3], D[i + 1][3], sl, [0], 18);
    this.mesh = new T.Mesh(g.build(), M.lit); this.mesh.frustumCulled = false; this.arm.add(this.mesh);
  }
  buildProps() {
    const add = (k, g, tip) => { const o = new T.Mesh(g.build(), M.lit); o.visible = false; o.frustumCulled = false; this.arm.add(o); this.props[k] = { o, tip }; }, R = [.62, .03, .03], Y = [.8, .5, .08], W = [.7, .66, .58];
    let g = new Geo(); // roket
    g.tube([0, -.2, 0], [0, .16, 0], .0045, .0045, [.4, .28, .14]); g.cyl(0, .06, 0, .021, .15, R, [0], { n: 18 }); g.cyl(0, .09, 0, .0216, .012, Y, [.05], { n: 18 }); g.cyl(0, .175, 0, .0216, .012, Y, [.05], { n: 18 }); g.loft(0, 0, [[.21, .025, 0], [.262, .001, 0]], Y, [0], 18); g.tube([.012, .06, 0], [.02, .035, .006], .0016, .0016, [.5, .5, .5], [0], 4); add('roket', g, [0, .25, 0]);
    for (const q of ITEMS) if (q.prop === 'tabung') { g = new Geo(); g.cyl(0, -.09, 0, .0235, .27, [.05, .05, .055], [0], { n: 20 }); g.cyl(0, .055, 0, .0245, .105, mulc(q.c, .55), [.03, 0, 0], { n: 20 }); g.cyl(0, .175, 0, .0265, .012, Y, [.05], { n: 20 }); g.cyl(0, .045, 0, .0262, .01, Y, [.05], { n: 20 }); add(q.id, g, [0, .19, 0]); }
    g = new Geo(); g.tube([0, -.1, 0], [0, .2, 0], .0035, .003, [.3, .16, .1]); g.tube([0, .2, 0], [0, .212, 0], .0042, .003, ORANGE, [2.4]); add('dupa', g, [0, .21, 0]);
    g = new Geo(); g.tube([0, -.1, 0], [0, .1, 0], .0017, .0017, [.3, .3, .32], [0], 6); g.tube([0, .1, 0], [0, .34, 0], .0036, .0034, [.14, .14, .15], [0], 7); add('kawat', g, [0, .34, 0]);
    g = new Geo(); for (let i = 0; i < 9; i++) g.cyl(0, -.1 + i * .045, 0, .0125, .045, i % 2 ? W : R, [0], { n: 14, top: i === 8 }); g.cyl(0, .3, 0, .0135, .008, Y, [0], { n: 14 }); add('lilin', g, [0, .31, 0]);
    g = new Geo(); g.cyl(0, -.09, 0, .0155, .21, R, [0], { n: 18 }); g.cyl(0, .1, 0, .0165, .014, W, [0], { n: 18 }); g.cyl(0, .114, 0, .013, .05, [.25, .2, .16], [0], { n: 14 }); add('suar', g, [0, .165, 0]);
  }
  hold(k) { this.want = k; }
  update(dt, look, active, holding, cam, aspect) {
    if (this.want !== this.cur && this.low > .95) { for (const q in this.props) this.props[q].o.visible = q === this.want; this.cur = this.want; if (this.cur) this.tip.position.set(...this.props[this.cur].tip); }
    const tgt = this.want !== this.cur || !this.cur || this.hide ? 1 : 0; this.low += clamp(tgt - this.low, -dt * 5, dt * 6); this.jab = Math.max(0, this.jab - dt * 2.4);
    const S = this.sway, k = 1 - Math.exp(-dt * 9); S.x += (clamp(look.dx * .9, -.09, .09) - S.x) * k; S.y += (clamp(look.dy * .9, -.07, .07) - S.y) * k;
    this.wave += ((holding ? 1 : 0) - this.wave) * (1 - Math.exp(-dt * 7)); this.wt += dt * this.wave;
    const w = this.wave, t = this.wt * 7.5, n = Math.min(1, aspect / .95), e = this.low * this.low * (3 - 2 * this.low), j = Math.sin(this.jab * Math.PI), br = U.uT.value;
    const pt = aspect < 1; const bx = lerp(.085, .2, clamp((aspect - .46) / 1.2, 0, 1)), by = pt ? -.105 : -.165;
    this.arm.position.set(bx + S.x + Math.sin(t) * .1 * w * n - w * (pt ? .02 : .05), by + S.y - e * .42 + Math.sin(t * 2) * .05 * w + Math.sin(br * 1.3) * .003 - j * .16, -.5 - j * .1);
    this.arm.rotation.set(-.42 - S.y * 2 + (active ? .05 : 0) - j * .5 - Math.cos(t * 2) * .12 * w, .12 + S.x * 2, .16 - S.x * 3 - Math.sin(t) * .5 * w);
    this.root.position.copy(cam.position); this.root.quaternion.copy(cam.quaternion); this.cam.position.copy(cam.position); this.cam.quaternion.copy(cam.quaternion); if (this.cam.fov !== cam.fov || this.cam.aspect !== cam.aspect) { this.cam.fov = cam.fov; this.cam.aspect = cam.aspect; this.cam.updateProjectionMatrix(); }
    this.scene.updateMatrixWorld(); return this.tip.getWorldPosition(this.tv || (this.tv = V3(0, 0, 0)));
  }
}
