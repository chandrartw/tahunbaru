'use strict';
// Tiga lokasi. Pemain berdiri di titik nol menghadap -Z, bangunan ikon ada di depan.
const DARK = [.05, .055, .065], STONE = [.32, .29, .25], CONC = [.2, .2, .21], WARM = [1, .62, .3], COOL = [.7, .86, 1];

function city(g, L, o) { // gedung-gedung latar
  const R = seeded(o.seed || 5);
  for (let i = 0; i < o.n; i++) {
    const a = lerp(o.a0, o.a1, (i + R() * .8) / o.n), d = lerp(o.d0, o.d1, R()), x = Math.sin(a) * d, z = -Math.cos(a) * d;
    if (o.skip && o.skip(x, z)) { R(); continue; }
    const h = lerp(o.h0, o.h1, Math.pow(R(), o.pw || 1.7)), w = lerp(20, 44, R()) * (o.s || 1), b = lerp(20, 40, R()) * (o.s || 1), t = .035 + R() * .05, col = [t, t * 1.08, t * 1.22], st = R() < .55 ? 1 : 2, uo = [(R() * 16 | 0) / 16, (R() * 32 | 0) / 32], rot = R() * 1.5, k = R();
    if (k < .5) { g.box(x, 0, z, w, h, b, col, [.0, st], { rot, uo }); if (R() < .6) g.box(x, h, z, w * .6, h * .1 + 4, b * .6, col, [0, st], { rot, uo }); }
    else if (k < .7) g.cyl(x, 0, z, w * .55, h, col, [0, st], { n: 14, uo });
    else { g.box(x, 0, z, w, h * .68, b, col, [0, st], { rot, uo }); g.box(x, h * .68, z, w * .72, h * .2, b * .72, col, [0, st], { rot, uo }); g.box(x, h * .88, z, w * .45, h * .12, b * .45, col, [0, st], { rot, uo, s1: R() < .4 ? .1 : 1 }); }
    if (R() < .35) { const c = pick([RED, GOLD, CYAN, WHITE, BLUE]); g.box(x, h * .97, z, w * 1.02, 2.2, b * 1.02, c, [1.1], { rot, top: false }); }
    if (h > (o.h0 + o.h1) * .4) { g.tube([x, h, z], [x, h * 1.16, z], .7, .2, DARK, [0], 4); L.add(x, h * 1.17, z, mulc(RED, 1.6), 5, 1); }
  }
}
function palmGeo() {
  const g = new Geo(), tr = [.2, .15, .1]; let p = [0, 0, 0]; const H = 9;
  for (let i = 0; i < 6; i++) { const q = [Math.sin(i * .25) * .35, (i + 1) * H / 6, 0]; g.tube(p, q, .24 - i * .018, .22 - i * .018, tr, [.02], 6); p = q; }
  for (let f = 0; f < 15; f++) {
    const a = f / 15 * TAU + (f % 2) * .2, up = f % 3 ? .55 : 1, L = 3.6; const at = s => [p[0] + Math.cos(a) * L * s * (1 - s * .12), p[1] + up * Math.sin(s * 2.2) * 1.3 - s * s * 2.6 * (1.4 - up * .5), p[2] + Math.sin(a) * L * s * (1 - s * .12)], sx = -Math.sin(a), sz = Math.cos(a);
    for (let j = 0; j < 9; j++) { const s = j / 9, A = at(s), B = at(s + .1), M = at(Math.min(1, s + .2)), w = 1.05 * Math.sin(Math.PI * (s * .8 + .16)); for (const d of [-1, 1]) { const T1 = [M[0] + sx * w * d, M[1] - w * .45, M[2] + sz * w * d]; g.quad(A, B, T1, T1, [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], [.05, .1, .04], [0]); } }
  }
  return g.build();
}
function treeGeo() { // pohon rindang tropis
  const g = new Geo(), caps = [], R = seeded(9); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, r = i ? 1.7 + R() * .5 : 0, x = Math.cos(a) * r, z = Math.sin(a) * r, y = 4.6 + (i ? R() * 1.1 : 1.3); caps.push([x, y, z, x * .6, y + .4, z * .6, 1.35, 1.2, 0]); }
  const b = capsules(caps, .5), f = (x, y, z) => b(x, y, z) + .16 * Math.sin(x * 5.1 + y * 2) * Math.sin(y * 4.7 + z) * Math.sin(z * 5.3 + x) + .07 * Math.sin(x * 11) * Math.sin(y * 12) * Math.sin(z * 10), o = nets(f, [-4, 2.6, -4], [4, 8.2, 4], .54);
  o.c = []; for (let i = 0; i < o.p.length; i += 3) { const k = .55 + .5 * clamp((o.p[i + 1] - 3) / 4, 0, 1); o.c.push([.045 * k, .12 * k, .04 * k]); }
  g.tube([0, 0, 0], [.1, 2.4, 0], .28, .2, [.12, .09, .06]); g.tube([.1, 2.3, 0], [1.2, 4.2, .4], .16, .08, [.12, .09, .06]); g.tube([.1, 2.3, 0], [-1, 4.3, -.5], .16, .08, [.12, .09, .06]); return g.add(o).build();
}
function bareGeo(L) { // pohon musim dingin London, dililit lampu
  const g = new Geo(), R = seeded(21), tips = [];
  const br = (p, d, l, r, n) => { const q = [p[0] + d[0] * l, p[1] + d[1] * l, p[2] + d[2] * l]; g.tube(p, q, r, r * .66, [.1, .085, .07], [0], n > 3 ? 6 : 3); tips.push(q, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]); if (!n) return; for (let i = 0; i < (n > 3 ? 4 : 3); i++) { const v = V3(d[0] + rs(R) * .75, d[1] + rs(R) * .45 + .12, d[2] + rs(R) * .75).normalize(); br(q, [v.x, v.y, v.z], l * (.62 + R() * .2), r * .6, n - 1); } };
  br([0, 0, 0], [0, 1, 0], 2.6, .19, 4); g.tips = tips; const o = g.build(); o.tips = tips; return o;
}
const rs = R => R() * 2 - 1;

// ---------- Orang ----------
function peopleGeos(loc, ava) {
  const skin = loc === 'london' ? [.42, .28, .21] : loc === 'dubai' ? [.34, .21, .14] : [.33, .2, .13], pal = [[skin, [0]], [[.03, .024, .02], [0]], [[.6, .6, .6], [0, 0, 1]], [[.055, .06, .085], [0]], [[.03, .03, .03], [0]], [[1.4, 1.7, 2], [1]]];
  const body = (long) => [[.1, .05, .03, .1, .05, -.12, .05, .045, 4], [-.1, .05, .03, -.1, .05, -.12, .05, .045, 4], [.1, .1, 0, .095, .85, 0, .065, .095, long ? 2 : 3], [-.1, .1, 0, -.095, .85, 0, .065, .095, long ? 2 : 3], [.07, .92, 0, .09, 1.3, 0, .125, .125, 2], [-.07, .92, 0, -.09, 1.3, 0, .125, .125, 2], [-.17, 1.38, 0, .17, 1.38, 0, .075, .075, 2], [0, 1.4, 0, 0, 1.5, 0, .055, .055, 0], [0, 1.58, -.01, 0, 1.65, -.01, .09, .1, 0]];
  const hair = [[0, 1.67, .03, 0, 1.6, .045, .098, .085, 1]], long = [...hair, [0, 1.6, .05, 0, 1.38, .08, .09, .06, 1]], veil = [[0, 1.66, .02, 0, 1.42, .05, .115, .15, 2], [0, 1.42, 0, 0, 1.3, .02, .15, .16, 2]];
  const arm = (s, e, h) => [[s * .22, 1.36, 0, ...e, .055, .048, 2], [...e, ...h, .046, .036, 2], [...h, h[0], h[1] + .05, h[2] - .02, .04, .036, 0]];
  if (ava) return [ // badan tanpa lengan kanan, dan lengan kanan berporos di bahu
    new Geo().add(sdfMesh([...body(), ...(loc === 'dubai' ? hair : long), ...arm(-1, [-.27, 1.08, .02], [-.24, .86, -.08])], .07, [-.45, -.02, -.3], [.4, 1.85, .32], .042, pal)).tube([.038, 1.645, -.095], [.038, 1.645, -.112], .013, .009, [.02, .015, .015], [0], 8).tube([-.038, 1.645, -.095], [-.038, 1.645, -.112], .013, .009, [.02, .015, .015], [0], 8).tube([-.03, 1.592, -.098], [0, 1.58, -.106], .006, .007, [.3, .06, .06], [0], 5).tube([0, 1.58, -.106], [.03, 1.592, -.098], .007, .006, [.3, .06, .06], [0], 5).build(),
    new Geo().add(sdfMesh([[0, 0, 0, .1, -.13, -.17, .056, .048, 2], [.1, -.13, -.17, .09, .06, -.4, .046, .036, 2], [.09, .06, -.4, .09, .11, -.42, .04, .036, 0]], .05, [-.1, -.25, -.52], [.2, .22, .1], .03, pal)).tube([.09, .06, -.42], [.11, .42, -.52], .007, .005, [.2, .2, .2], [0], 4).build()];
  const P = [ // memotret, melambai, dua tangan ke atas, berdiri, memegang kembang api
    [...body(), ...hair, ...arm(1, [.27, 1.24, -.2], [.1, 1.56, -.36]), ...arm(-1, [-.27, 1.24, -.2], [-.1, 1.56, -.36])],
    [...body(), ...long, ...arm(1, [.4, 1.58, -.03], [.36, 1.88, -.05]), ...arm(-1, [-.27, 1.08, .02], [-.24, .86, -.08])],
    [...body(), ...hair, ...arm(1, [.38, 1.62, 0], [.3, 1.93, -.03]), ...arm(-1, [-.38, 1.62, 0], [-.3, 1.93, -.03])],
    [...body(loc !== 'london'), ...(loc === 'london' ? [...hair, [0, 1.72, .01, 0, 1.68, .02, .1, .108, 2]] : veil), ...arm(1, [.28, 1.1, 0], [.12, 1.02, -.2]), ...arm(-1, [-.28, 1.1, 0], [-.12, 1.02, -.2])],
    [...body(), ...long, ...arm(1, [.33, 1.22, -.18], [.34, 1.42, -.4]), ...arm(-1, [-.27, 1.08, .02], [-.24, .86, -.08])],
  ];
  return P.map((c, i) => { const g = new Geo().add(sdfMesh(c, .07, [-.55, -.02, -.5], [.55, 2.08, .32], .052, pal)); if (i === 0) { g.box(0, 1.56, -.41, .17, .09, .012, [.02, .02, .02], [0]); g.box(0, 1.565, -.402, .155, .078, .004, [.35, .5, .8], [1.1]); } if (i === 4) g.tube([.34, 1.44, -.42], [.36, 1.78, -.52], .006, .004, [.2, .2, .2], [0], 3); return g.build(); });
}

// ---------- Permukaan ----------
const WATER_VS = `uniform mat4 uTM; varying vec4 vR; varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vR=uTM*w; gl_Position=projectionMatrix*viewMatrix*w; }`;
const WATER_FS = `uniform sampler2D uRefl,uWave; uniform vec3 uDeep; uniform float uRip; varying vec4 vR; varying vec3 vW;
void main(){ vec3 V=cameraPosition-vW; float D=length(V); V/=D; vec2 p=vW.xz;
  vec2 n=texture2D(uWave,p*.043+uT*vec2(.011,.017)).xy+texture2D(uWave,p*.13-uT*vec2(.031,.012)).xy-1.;
  #ifdef HQ
    n+=(texture2D(uWave,p*.41+uT*vec2(.05,-.07)).xy-.5)*.7*exp(-D*.02);
  #endif
  n*=uRip; vec2 uv=vR.xy/vR.w; vec2 o=n*vec2(.05,.16)*(.35+.65*exp(-D*.006)); vec3 r;
  #ifdef HQ
    r=dec(texture2D(uRefl,uv+o).rgb)*.4+dec(texture2D(uRefl,uv+o*.4+vec2(0.,.012)).rgb)*.3+dec(texture2D(uRefl,uv+o*1.7-vec2(0.,.014)).rgb)*.3;
  #else
    r=dec(texture2D(uRefl,uv+o).rgb);
  #endif
  float f=.22+.78*pow(1.-clamp(V.y+n.x*.12,0.,1.),2.5); vec3 c=uDeep*(.5+uAmb*8.)+r*f*.95;
  for(int i=0;i<${NF};i++){ vec3 d=uFp[i].xyz-vW; c+=uFc[i]*uDeep*2.5*uFp[i].w*uFp[i].w/(uFp[i].w*uFp[i].w+dot(d,d)); }
  gl_FragColor=vec4(fin(mix(c,uSkyHor*.7,1.-exp(-D*uFog*.8))),1.); }`;
const GROUND_VS = `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const GROUND_FS = `uniform sampler2D uPave,uMap; uniform float uSpan; uniform vec3 uTone,uLamp; varying vec3 vW;
void main(){ vec3 V=cameraPosition-vW; float D=length(V); V/=D; vec4 t=texture2D(uPave,vW.xz*.42); vec4 m=texture2D(uMap,vW.xz/(uSpan*2.)+.5);
  float far=exp(-D*.05); vec3 a=mix(uTone*.5,uTone*t.r,.35+.65*far); float gn=hash(floor(vW.xz*14.)); a=mix(a,vec3(.035,.085,.03)*(.7+.6*gn*far),m.g);
  vec3 N=normalize(vec3((t.b-.5)*.12*far,1.,(t.r-.4)*.12*far)); vec3 l=lite(vW,N)+uLamp*m.r*.95; vec3 c=a*l;
  float wet=(1.-m.g)*(.25+.5*t.g); vec3 R=reflect(-V,N);
  for(int i=0;i<${NF};i++){ vec3 d=uFp[i].xyz-vW; float q=dot(d,d); c+=uFc[i]*pow(max(dot(R,d/sqrt(q)),0.),18.)*.3*wet*uFp[i].w*uFp[i].w/(uFp[i].w*uFp[i].w+q); }
  vec3 h=uHp-vW; c+=uHc*pow(max(dot(R,normalize(h)),0.),30.)*.25*wet/(.2+dot(h,h));
  c+=uSkyHor*pow(1.-max(V.y,0.),4.)*.35*wet; c+=uLamp*m.r*pow(1.-max(V.y,0.),3.)*.12*wet;
  gl_FragColor=vec4(fin(mix(c,uSkyHor*.9,1.-exp(-D*uFog))),1.); }`;
const SKY_VS = `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`;
const SKY_FS = `varying vec3 vD; uniform vec3 uMoon;
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y); }
void main(){ vec3 d=normalize(vD); float h=max(d.y,0.); vec3 c=mix(uSkyHor,uSkyTop,pow(clamp(h*1.5,0.,1.),.45));
  vec3 g=vec3(0.); for(int i=0;i<${NF};i++){ vec3 q=normalize(uFp[i].xyz-cameraPosition); float k=max(dot(q,d),0.); g+=uFc[i]*(pow(k,6.)*.05+pow(k,60.)*.1)*step(20.,uFp[i].w); }
  c+=g*.42;
  #ifdef HQ
    vec2 p=d.xz/(h+.18)*1.3+uT*.004; float f=vn(p)*.5+vn(p*2.1+3.)*.27+vn(p*4.3+7.)*.15+vn(p*8.7)*.08; f=smoothstep(.5,.9,f)*smoothstep(0.,.2,d.y); c+=f*(uSkyHor*.3+g*1.5);
  #endif
  float mo=dot(d,normalize(uMoon)); c+=vec3(1.,.95,.85)*(smoothstep(.99986,.99991,mo)*.62+pow(max(mo,0.),1500.)*.035);
  gl_FragColor=vec4(fin(c),1.); }`;
const JET_VS = `attribute vec4 aJ; uniform float uShow; varying vec2 v; varying float vB; varying vec3 vC;
void main(){ float g=aJ.w, ph=aJ.z; float a=sin(uT*.7+ph*6.28)*.5+.5, b=sin(uT*.33+g*2.)*.5+.5; float h=(5.+(a*a*18.+b*b*26.)*(.55+.45*step(g,1.5)))*(1.+uShow*.7);
  vec4 q=vec4(aJ.x,-1.2,aJ.y,1.); q.y+=position.y*h; q.x+=sin(uT*1.1+ph*9.)*position.y*position.y*h*.22; vec4 e=viewMatrix*q; e.x+=position.x*(.35+position.y*1.5); gl_Position=projectionMatrix*e; v=position.xy; vB=ph; vC=mix(vec3(1.,.86,.66),cyc(uT*.05+ph*.3),uShow*.8); }`;
const JET_FS = `varying vec2 v; varying float vB; varying vec3 vC; uniform sampler2D uWave; void main(){ float n=texture2D(uWave,vec2(v.x*.35+vB*7.,v.y*1.3-uT*.9)).x; float a=(1.-v.x*v.x)*(1.-v.y)*(.35+n*1.1); a*=smoothstep(0.,.04,v.y); gl_FragColor=vec4(addc(vC*a*.55),1.); }`;

const SKYPAL = {
  dubai: { top: [.004, .009, .022], hor: [.075, .056, .045], amb: [.05, .055, .07], fog: .00055, tone: [.62, .52, .42], lamp: [1, .7, .4], deep: [.004, .02, .026], rip: 1, moon: [-.62, .5, -.6] },
  monas: { top: [.005, .012, .022], hor: [.075, .06, .042], amb: [.05, .06, .06], fog: .00085, tone: [.5, .47, .43], lamp: [1, .78, .5], deep: [.003, .014, .016], rip: .28, moon: [.36, .5, -.8] },
  london: { top: [.006, .01, .02], hor: [.062, .058, .062], amb: [.055, .062, .08], fog: .001, tone: [.42, .42, .42], lamp: [1, .72, .42], deep: [.006, .014, .017], rip: 1.35, moon: [.3, .5, -.8] },
};

class Place {
  constructor(id, quality) {
    this.id = id; this.group = new T.Group(); this.spin = []; const P = SKYPAL[id];
    U.uSkyTop.value.set(...P.top); U.uSkyHor.value.set(...P.hor); U.uAmb.value.set(...P.amb); U.uFog.value = P.fog;
    this.waterY = id === 'monas' ? .06 : -1.4;
    const g = new Geo(), L = new Lamps(); this.inst = []; this.map = { l: [], gr: null };
    for (let i = 0; i < 420; i++) { const a = rnd(TAU), y = Math.pow(rnd(), .8), r = Math.sqrt(1 - y * y); const b = Math.pow(rnd(), 4) * 1.6 + .22; L.add(Math.cos(a) * r * 3000, y * 3000 + 60, Math.sin(a) * r * 3000, [b, b * .95, b * 1.05], b > 1 ? 7 : 3, 2); }
    this[id](g, L);
    this.solid(g.build(), M.lit, 1);
    const sky = new T.Mesh(new T.SphereBufferGeometry(10, 24, 16), M.sky); sky.frustumCulled = false; sky.renderOrder = 6; sky.layers.enable(1); M.sky.uniforms.uMoon.value.set(...P.moon); this.group.add(sky);
    this.group.add(L.build(M.lamp)); this.ground(P); this.crowd(id); this.quality(quality);
  }
  solid(geo, m, refl) { const o = new T.Mesh(geo, m); if (refl) o.layers.enable(1); this.group.add(o); return o; }
  many(geo, m, list, refl, kind) { // list: [x,y,z,skala,rotasi]
    const o = new T.InstancedMesh(geo, m, list.length), q = new T.Object3D(); list.forEach((e, i) => { q.position.set(e[0], e[1], e[2]); q.scale.setScalar(e[3]); q.rotation.y = e[4]; q.updateMatrix(); o.setMatrixAt(i, q.matrix); if (e[5]) o.setColorAt(i, new T.Color(...e[5])); });
    o.frustumCulled = false; if (refl) o.layers.enable(1); o.full = list.length; o.kind = kind; this.inst.push(o); this.group.add(o); return o;
  }
  quality(Q) { this.inst.forEach(o => { o.count = Math.ceil(o.full * (o.kind === 'crowd' ? Q.crowd / 190 : o.kind === 'jet' ? Q.jets : Q.trees)); }); if (this.jets) this.jets.geometry.instanceCount = Math.ceil(this.jets.n * Q.jets); }
  water(x0, x1, z0, z1) { const g = new T.PlaneBufferGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); const o = new T.Mesh(g, M.water); o.position.set((x0 + x1) / 2, this.waterY, (z0 + z1) / 2); o.renderOrder = 7; this.group.add(o); this.waterMesh = o; }
  ground(P) {
    const span = this.span || 45, s = 512, G = this.map;
    const tex = canvasTex(s, s, c => { c.fillStyle = '#000'; c.fillRect(0, 0, s, s); c.globalCompositeOperation = 'lighter'; const X = v => (v / (span * 2) + .5) * s; if (G.gr) G.gr.forEach(r => { c.fillStyle = r[4] ? 'rgb(0,255,0)' : '#000'; c.globalCompositeOperation = r[4] ? 'lighter' : 'source-over'; c.fillRect(X(r[0]), X(r[1]), X(r[2]) - X(r[0]), X(r[3]) - X(r[1])); }); c.globalCompositeOperation = 'lighter'; G.l.forEach(q => { const r = (q[2] || 9) / (span * 2) * s, h = c.createRadialGradient(X(q[0]), X(q[1]), 0, X(q[0]), X(q[1]), r); h.addColorStop(0, 'rgb(150,0,0)'); h.addColorStop(.35, 'rgb(60,0,0)'); h.addColorStop(1, '#000'); c.fillStyle = h; c.beginPath(); c.arc(X(q[0]), X(q[1]), r, 0, 7); c.fill(); }); });
    tex.flipY = false; const u = M.ground.uniforms; if (u.uMap.value) u.uMap.value.dispose(); u.uMap.value = tex; u.uSpan.value = span; u.uTone.value.set(...P.tone); u.uLamp.value.set(...P.lamp); M.water.uniforms.uDeep.value.set(...P.deep); M.water.uniforms.uRip.value = P.rip;
    const z0 = this.shore ?? -900, w = 1800, d = 900 - z0, g = new T.PlaneBufferGeometry(w, d, 1, 1); g.rotateX(-Math.PI / 2); const o = new T.Mesh(g, M.ground); o.position.set(0, 0, z0 + d / 2); this.group.add(o);
  }
  crowd(id) {
    const geos = PEOPLE[id] || (PEOPLE[id] = peopleGeos(id)), R = seeded(31), sets = geos.map(() => []), glow = new Lamps();
    const tint = { dubai: [[1.3, 1.25, 1.15], [.08, .08, .09], [.5, .1, .08], [.12, .2, .4], [.8, .65, .4]], monas: [[1, .15, .12], [1.2, 1.15, 1.1], [.15, .3, .6], [.9, .55, .1], [.1, .4, .25], [.5, .15, .4]], london: [[.12, .13, .17], [.35, .08, .08], [.1, .18, .3], [.35, .27, .18], [.5, .5, .52]] }[id];
    for (let i = 0, t = 0; i < 190 && t < 4000; t++) {
      const back = R() < .3, x = back ? rs(R) * 24 : (R() < .5 ? -1 : 1) * lerp(5.3, 25, Math.pow(R(), 1.7)), z = back ? lerp(10.5, 17, R()) : lerp(this.front, 9.5, Math.pow(R(), 1.9));
      if (sets.some(s => s.some(q => (q[0] - x) ** 2 + (q[2] - z) ** 2 < .5))) continue; if (this.map.l.some(l => (l[0] - x) ** 2 + (l[1] - z) ** 2 < .6)) continue;
      const k = i % 5, s = .9 + R() * .16 - (R() < .12 ? .32 : 0), rot = clamp(-Math.atan2(-x * .25, 9), -1, 1) * .6 + rs(R) * .35; sets[k].push([x, 0, z, s, -rot, pick(tint)]); i++;
      const c = Math.cos(-rot), q = Math.sin(-rot), at = (a, y, b) => [x + (a * c + b * q) * s, y * s, z + (-a * q + b * c) * s];
      if (k === 4) glow.add(...at(.36, 1.79, -.52), mulc(GOLD, 2.6), .11, 3);
    }
    sets.forEach((s, i) => this.many(geos[i], M.crowd, s, 0, 'crowd')); const o = glow.build(M.lamp); o.layers.disable(1); this.group.add(o);
  }
  lampPost(g, L, x, z, st) {
    if (st === 'london') { g.cyl(x, 0, z, .3, .5, DARK); g.tube([x, .5, z], [x, 3.4, z], .11, .07, [.04, .045, .05]); L.add(x, 3.75, z, mulc(WARM, 2), .62); g.cyl(x, 3.5, z, .19, .42, WARM, [1.6], { n: 8 }); g.cyl(x, 3.92, z, .1, .16, DARK, [0], { n: 8, s1: .2 }); }
    else if (st === 'monas') { g.tube([x, 0, z], [x, 5.4, z], .09, .06, [.12, .12, .12]); for (const s of [-1, 1]) { g.tube([x, 5.3, z], [x + s * .9, 5.6, z], .04, .04, [.12, .12, .12], [0], 4); g.cyl(x + s * .95, 5.35, z, .2, .26, WARM, [1.6], { n: 8 }); L.add(x + s * .95, 5.5, z, mulc(WARM, 1.5), .75); } }
    else { g.box(x, 0, z, .16, 3.6, .16, [.2, .16, .12]); g.box(x, 3.3, z, .4, .7, .4, WARM, [1.5]); L.add(x, 3.6, z, mulc(WARM, 1.7), .8); }
    this.map.l.push([x, z, 10]);
  }
  rail(g, x0, x1, z, st) {
    if (st === 'wall') { g.box((x0 + x1) / 2, 0, z, x1 - x0, .95, .45, [.3, .29, .27]); g.box((x0 + x1) / 2, .95, z, x1 - x0, .12, .6, [.5, .48, .45], [.03]); for (let x = x0; x <= x1; x += 4) { g.box(x, 0, z + .06, .5, 1.02, .5, [.4, .38, .36], [.03]); g.box(x + 2, .2, z + .24, 2.9, .56, .03, [.2, .19, .18], [.02]); } g.box((x0 + x1) / 2, .925, z + .29, x1 - x0, .02, .02, WARM, [1.1]); return; }
    for (let x = x0; x <= x1; x += 2) g.box(x, 0, z, .09, 1.05, .09, [.35, .32, .28]); g.box((x0 + x1) / 2, 1.02, z, x1 - x0, .06, .12, [.42, .38, .32], [.05]); g.box((x0 + x1) / 2, 1.0, z, x1 - x0, .018, .05, WARM, [1]); for (const y of [.2, .47, .74]) g.box((x0 + x1) / 2, y, z, x1 - x0, .025, .025, [.4, .38, .34]);
  }

  // ===== Burj Khalifa =====
  dubai(g, L) {
    this.shore = -6.5; this.front = -5.4; this.water(-520, 520, -420, this.shore);
    const X = 12, Z = -740, H = 670, H0 = H * .73, N = 9, led = new Geo();
    for (let w = 0; w < 3; w++) {
      const a = w / 3 * TAU + Math.PI / 2 + .32, c = Math.cos(a), s = Math.sin(a);
      for (let k = 0; k < N; k++) {
        const t = (k * 3 + w) / (N * 3 - 1), h = H * (.12 + .6 * Math.pow(t, .9)), r = lerp(56, 13, k / (N - 1)), hw = lerp(11.5, 7.5, k / (N - 1)), pts = [[0, -hw], [r - hw, -hw]];
        for (let i = 1; i < 8; i++) { const b = -Math.PI / 2 + i / 8 * Math.PI; pts.push([r - hw + Math.cos(b) * hw, Math.sin(b) * hw]); } pts.push([r - hw, hw], [0, hw]);
        const q = pts.map(p => [X + p[0] * c - p[1] * s, Z + p[0] * s + p[1] * c]); led.prism(q, 0, h, [.13, .14, .16], [0, 3], { cx: X + (r - hw) * .5 * c, cz: Z + (r - hw) * .5 * s, smooth: true, topM: [0] });
        const e = [X + (r - hw) * c, Z + (r - hw) * s]; led.cyl(e[0], h, e[1], hw * .82, 2.4, WHITE, [1.1], { n: 10 });
        if (k % 3 === 0) L.add(X + r * c, h + 3, Z + r * s, mulc(RED, 1.5), 6, 1);
      }
    }
    for (const [r, y0, y1] of [[12, 0, .74], [8.5, .74, .79], [6, .79, .84], [4, .84, .89], [2.4, .89, .94]]) led.cyl(X, y0 * H, Z, r, (y1 - y0) * H, [.15, .16, .18], [0, 3], { n: 12, topM: [0] });
    led.tube([X, H * .94, Z], [X, H, Z], 1.4, .3, WHITE, [.9], 6); L.add(X, H + 2, Z, mulc(RED, 2.4), 9, 1);
    this.solid(led.build(), M.lit, 1); this.tower = { X, Z, H };
    // pulau di kaki menara
    g.box(0, -2, -610, 1200, 2.4, 390, [.12, .1, .08]); g.box(X, .4, Z + 40, 170, 9, 60, [.2, .17, .13], [0, 1]);
    // Address Downtown: puncak melengkung
    { const x = -185, z = -520, h = 300; g.box(x, 0, z, 48, h * .8, 26, [.1, .1, .11], [0, 1], { rot: .35 }); g.box(x, h * .8, z, 38, h * .12, 22, [.1, .1, .11], [0, 1], { rot: .35 }); for (let i = 0; i < 8; i++) { const t = i / 8, u = (i + 1) / 8, f = q => [x - 19 + q * 34, h * (.92 + .12 * Math.sin(q * 1.9)), z]; g.tube(f(t), f(u), 2.4, 2.4, WARM, [1], 5); } L.add(x, h * 1.05, z, mulc(RED, 1.6), 5, 1); }
    // Souk dan promenade di kanan-kiri danau
    const R = seeded(12); for (const s of [-1, 1]) for (let i = 0; i < 13; i++) { const x = s * (150 + R() * 40 + i * 5), z = -60 - i * 27, h = 9 + R() * 14; g.box(x, -1, z, 30 + R() * 16, h, 24, [.3, .22, .15], [.05, 1]); g.box(x, h - 1, z, 9, 5 + R() * 5, 9, [.34, .25, .17], [.1]); for (let j = 0; j < 4; j++) L.add(x - s * 19, 3, z + j * 7 - 10, mulc(WARM, 1.6), 1.7); }
    city(g, L, { n: 60, a0: -2.6, a1: 2.6, d0: 520, d1: 1250, h0: 70, h1: 330, seed: 5, pw: 1.6, skip: (x, z) => Math.abs(x - X) < 125 && z < 0 || Math.abs(x + 185) < 60 && z > -700 && z < -400 });
    city(g, L, { n: 20, a0: 2.2, a1: 4.1, d0: 70, d1: 190, h0: 30, h1: 130, seed: 8 });
    this.rail(g, -60, 60, this.shore + .3); g.box(0, -3, this.shore - .1, 1040, 3.05, .4, [.3, .26, .2]);
    for (let i = -4; i <= 4; i++) if (i) this.lampPost(g, L, i * 7.2 - Math.sign(i) * 1, -5.7, 'dubai'); for (const x of [-15, 0, 15]) this.lampPost(g, L, x, 12.5, 'dubai');
    const pal = []; for (let i = 0; i < 9; i++) for (const s of [-1, 1]) pal.push([s * (9.5 + i * 7), 0, i % 2 ? 3 : 10.5, .85 + R() * .3, R() * 6]); for (let i = 0; i < 40; i++) pal.push([rs(R) * 200, .3, -424 - R() * 40, 1.3 + R() * .6, R() * 6]);
    this.many(PALM || (PALM = palmGeo()), M.leaf, pal, 1, 'tree'); pal.slice(0, 18).forEach(p => { for (let j = 0; j < 26; j++) { const a = j * .95; L.add(p[0] + Math.cos(a) * .28, .3 + j * .27, p[2] + Math.sin(a) * .28, mulc(WARM, .9), .07); } });
    // Air mancur menari
    const J = []; for (let r = 0; r < 3; r++) { const n = 26 + r * 10; for (let i = 0; i < n; i++) { const a = i / n * TAU; J.push(Math.cos(a) * (26 + r * 24), -165 + Math.sin(a) * (13 + r * 15), i / n * 2, r); } } for (let i = 0; i < 46; i++) J.push(-110 + i * 4.9, -120 + Math.sin(i * .28) * 14, i / 46 * 3, 1);
    const jg = new T.InstancedBufferGeometry(), jp = [], ji = []; for (let i = 0; i <= 6; i++) { jp.push(-1, i / 6, 0, 1, i / 6, 0); if (i < 6) { const k = i * 2; ji.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } const n = J.length / 4, sh = Array.from({ length: n }, (_, i) => i).sort(() => R() - .5), JA = new Float32Array(J.length); sh.forEach((q, i) => { for (let k = 0; k < 4; k++) JA[i * 4 + k] = J[q * 4 + k]; });
    jg.setAttribute('position', new T.BufferAttribute(new Float32Array(jp), 3)); jg.setAttribute('aJ', new T.InstancedBufferAttribute(JA, 4)); jg.setIndex(ji); jg.instanceCount = n; const jm = new T.Mesh(jg, M.jet); jm.n = n; jm.frustumCulled = false; jm.renderOrder = 8; jm.layers.enable(1); this.jets = jm; this.group.add(jm);
  }

  // ===== Monas =====
  monas(g, L) {
    this.span = 190; this.front = -7; const Z = -186, MB = [.5, .47, .43], pz0 = -140, pz1 = -10, pw = 11;
    this.water(-pw, pw, pz0, pz1);
    for (const s of [-1, 1]) g.box(s * (pw + .35), 0, (pz0 + pz1) / 2, .7, .45, pz1 - pz0 + 1.4, [.45, .43, .4]); for (const z of [pz0 - .35, pz1 + .35]) g.box(0, 0, z, pw * 2, .45, .7, [.45, .43, .4]);
    for (let z = pz0 + 6; z < pz1; z += 9) for (const s of [-1, 1]) { L.add(s * (pw - .4), .35, z, mulc(CYAN, 1.2), .5, 4); }
    const G = this.map.gr = []; for (const s of [-1, 1]) { const a = s < 0 ? -185 : 26, b = s < 0 ? -26 : 185; G.push([a, -112, b, -20, 1]); G.push([a, 26, b, 160, 1]); G.push([s < 0 ? -185 : 48, -188, s < 0 ? -48 : 185, -146, 1]); }
    // pelataran dan cawan
    g.box(0, 0, Z, 66, 1.2, 66, MB, [.05]); g.box(0, 1.2, Z, 58, 1, 58, MB, [.07]);
    g.loft(0, Z, [[2.2, 6.5, .5], [5, 7.4, .42], [8.5, 9.6, .3], [11.5, 13.2, .22], [14, 17.6, .16], [15.6, 21.8, .13], [16, 22.6, .5], [17.6, 22.6, .62], [17.7, 22, .1], [17.7, 21.8, .05]], MB, [0, 0, 0, .12]);
    g.box(0, 17.2, Z, 44, .5, 44, MB, [.12]);
    // tugu
    const pr = []; for (let i = 0; i <= 26; i++) { const y = 17.6 + (114 - 17.6) * i / 26, t = i / 26; pr.push([y, 2.15 + 1.9 * (1 - t) + 7 * Math.exp(-t * 11), .62 * Math.exp(-t * 3.4) + .11 + .1 * t]); } g.loft(0, Z, pr, [.72, .68, .6], [0, 0, 0, .1]);
    g.loft(0, Z, [[113.6, 2.2, .5], [114.6, 5.2, .6], [115, 5.6, .8], [117, 5.6, .7], [117.1, 5, .2], [117.6, 3, .5], [118.6, 2.6, .6]], MB, [0]); g.box(0, 116.9, Z, 11, .3, 11, MB, [.3]);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; L.add(Math.sin(a) * 5.8, 117.4, Z + Math.cos(a) * 5.8, mulc(RED, 1.8), 1.4, 1); }
    // lidah api emas
    { const n = 18, rows = 13, F = (i, j) => { const t = j / rows, a = i / n * TAU + t * 1.1, r = (3.3 * Math.sin(Math.PI * Math.pow(t * .93 + .06, .72)) + .12) * (1 + .13 * Math.sin(a * 5 + t * 5) * (.3 + t)); return [Math.cos(a) * r + Math.sin(t * 3) * .5, 118.4 + t * 14, Z + Math.sin(a) * r]; }; for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const p = [F(i, j), F(i + 1, j), F(i + 1, j + 1), F(i, j + 1)], N = p.map(q => { const v = V3(q[0], (q[1] - 123) * .35, q[2] - Z).normalize(); return [v.x, v.y, v.z]; }), sh = .55 + .45 * Math.sin((i / n * TAU + j / rows * 1.1) * 5 + j / rows * 5); g.quad(...p, N, [[0, 0], [0, 0], [0, 0], [0, 0]], [1, .5, .1], [.35 + sh * 1.5]); } L.add(0, 125, Z, mulc(GOLD, .55), 26); }
    // lampu sorot tanah
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; L.add(Math.cos(a) * 31, 2, Z + Math.sin(a) * 31, mulc(WARM, 1.3), 1.1); }
    // Istiqlal di kanan belakang
    { const x = 250, z = -430, w = [.75, .75, .72]; g.box(x, 0, z, 130, 26, 70, w, [.13, 0]); for (let i = 0; i < 16; i++) g.box(x - 62 + i * 8.2, 2, z + 35.4, 5, 20, .5, WARM, [.3]); g.cyl(x, 26, z, 27, 9, w, [.2], { n: 24 }); g.loft(x, z, Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI / 2; return [35 + Math.sin(a) * 24, Math.cos(a) * 25 + .1, .34 - i * .02]; }), w, [.3], 24); g.tube([x, 58, z], [x, 74, z], .7, .2, w, [.4], 5); g.cyl(x + 88, 0, z, 3.4, 78, w, [.3], { n: 10 }); g.tube([x + 88, 78, z], [x + 88, 104, z], 2, .2, w, [.45], 6); L.add(x + 88, 106, z, mulc(GREEN, 1.5), 4); }
    city(g, L, { n: 74, a0: -2.9, a1: 2.9, d0: 520, d1: 1250, h0: 40, h1: 285, seed: 15, pw: 1.8, skip: (x, z) => Math.abs(x) < 60 && z < 0 || Math.abs(x - 250) < 100 && z > -700 && z < 0 });
    { const x = -300, z = -760; g.box(x, 0, z, 44, 300, 44, [.07, .08, .1], [0, 2]); g.loft(x, z, [[300, 22, .4], [330, 12, .8], [352, 1, 1.2]], COOL, [.8]); L.add(x, 356, z, mulc(RED, 2), 7, 1); }
    // pohon, lampu taman, umbul-umbul merah putih
    const R = seeded(4), tr = []; for (let i = 0; i < 9; i++) for (const s of [-1, 1]) tr.push([s * (31 + R() * 6), 0, -22 - i * 10.5, 1 + R() * .4, R() * 6]); for (let i = 0; i < 90; i++) { const a = R() * TAU, d = 110 + R() * 190, x = Math.cos(a) * d, z = -40 + Math.sin(a) * d; if (Math.abs(x) < 48 && z < 0) continue; tr.push([x, 0, z, 1.3 + R() * .9, R() * 6]); } this.many(TREE || (TREE = treeGeo()), M.leaf2, tr, 1, 'tree');
    for (let i = 0; i < 10; i++) for (const s of [-1, 1]) this.lampPost(g, L, s * 17.5, 6 - i * 14, 'monas');
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const x = s * 22, z = -14 - i * 12; g.tube([x, 0, z], [x, 7, z], .06, .04, [.3, .3, .3], [0], 4); for (const [a, b, c] of [[4.4, 6.9, [.8, .03, .03]], [1.9, 4.4, [.8, .78, .74]]]) for (const q of [-1, 1]) g.quad([x, a, z], [x + 1, a, z + .1], [x + 1, b, z + .1], [x, b, z], [0, 0, q], [[0, 0], [0, 0], [0, 0], [0, 0]], c, [.16]); }
    // gerobak jajanan
    for (const [x, z] of [[-14, 4], [14.5, 1.5]]) { g.box(x, .5, z, 1.9, .9, .9, [.6, .12, .08], [.05]); g.box(x, 1.4, z, 1.8, .7, .8, [1, .8, .5], [.55]); g.box(x, 2.2, z, 2.3, .12, 1.3, [.1, .3, .6], [.05]); for (const s of [-.7, .7]) g.tube([x + s, .35, z - .5], [x + s, .35, z + .5], .35, .35, DARK, [0], 10); L.add(x, 2, z + .5, mulc(WHITE, 1.4), .5); this.map.l.push([x, z, 5]); }
  }

  // ===== London Eye =====
  london(g, L) {
    this.shore = -6.5; this.front = -5.2; this.water(-900, 900, -262, this.shore);
    const X = -18, Y = 71, Z = -262, RR = 60; g.box(0, -3, -480, 1900, 4, 440, [.13, .12, .11]);
    for (let i = 0; i < 70; i++) { const x = -420 + i * 12; if (Math.abs(x - X) > 6) L.add(x, 6.2, -264, mulc(i % 2 ? WARM : [.7, .5, 1], 1.4), 1.8); }
    // roda berputar
    const w = new Geo(), N = 64, wl = new Lamps(), sp = [];
    for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU, P = (q, r, z) => [Math.cos(q) * r, Math.sin(q) * r, z], hue = i / N; for (const [r, z] of [[RR, -2.6], [RR, 2.6], [RR - 4.4, 0]]) { const k = w.p.length / 3; w.tube(P(a, r, z), P(b, r, z), .42, .42, [.95, .9, 1], [.9, 0, 0, 1], 5); for (let q = k; q < w.p.length / 3; q++) w.u[q * 2] = hue; } w.tube(P(a, RR, -2.6), P(b, RR - 4.4, 0), .16, .16, WHITE, [.35], 3); w.tube(P(a, RR, 2.6), P(b, RR - 4.4, 0), .16, .16, WHITE, [.35], 3); sp.push(0, 0, i % 2 ? 5 : -5, ...P(a, RR - 4.4, 0)); wl.add(...P(a, RR + .4, 2.8), [1, 1, 1], 2, 4); }
    for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, x = Math.cos(a) * 64, y = Math.sin(a) * 64, c = [.55, .7, .85]; for (let j = 0; j < 6; j++) { const z0 = -4 + j * 8 / 6, z1 = z0 + 8 / 6, r = q => 2.05 * Math.sqrt(Math.max(.02, 1 - (q / 4.05) ** 2)); w.tube([x, y, z0], [x, y, z1], r(z0), r(z1), c, [j === 2 || j === 3 ? .22 : .5], 10); } w.cap(ring(0, 0, .3, 6).map(p => [x + p[0], y + p[1], 4]), [0, 0, 1], [x, y, 4], c, [.5]); }
    w.tube([0, 0, -9], [0, 0, 9], 2, 2, [.6, .6, .62], [.35], 12); w.tube([0, 0, 9], [0, 0, 9.4], 2.4, .1, WHITE, [.9], 12);
    const W = new T.Group(); W.position.set(X, Y, Z); W.rotation.y = .42; const in1 = new T.Group(); W.add(in1); const wm = new T.Mesh(w.build(), M.lit); wm.layers.enable(1); in1.add(wm, wl.build(M.lamp));
    const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(new Float32Array(sp), 3)); const ln = new T.LineSegments(lg, M.line); ln.layers.enable(1); in1.add(ln); this.group.add(W); this.spin.push([in1, .035]); this.wheel = { X, Y, Z, R: 64, ry: .42 };
    { const c = Math.cos(.42), s = Math.sin(.42), f = (x, y, z) => [X + x * c + z * s, y, Z - x * s + z * c]; for (const q of [-1, 1]) { g.tube(f(q * 30, 0, -34), f(q * 1.2, Y, -9), 1.7, 1.1, [.7, .7, .74], [.3], 8); g.tube(f(q * 1.2, Y, -9), f(q * 6, 1, -78), .3, .3, [.6, .6, .6], [.25], 4); } L.add(...f(0, Y, 11), mulc(WHITE, 1), 7); g.box(X, 1, Z - 6, 70, 5, 14, [.3, .3, .33], [.12, 2]); }
    // County Hall
    { const s = [.42, .37, .29]; for (const [x, w1, h] of [[118, 74, 30], [70, 26, 38], [166, 26, 38]]) { g.box(x, 0, -290, w1, h, 34, s, [.17, 1]); g.box(x, 0, -272.8, w1 + 1, 6, 1.5, s, [.4]); g.box(x, h, -290, w1 * .96, 9, 28, [.12, .1, .1], [0], { s1: .6 }); } g.loft(118, -288, [[38, 4, .4], [52, 3.4, .4], [53, 4, .5], [60, .3, .4]], s, [.3], 8); }
    // tepi barat: Westminster
    { const s = [.46, .36, .22], bx = 112, bz = -104; g.box(230, -3, -66, 290, 3.6, 118, [.16, .15, .13]);
      g.loft(bx, bz, [[0, 6.6, .5], [54, 6.3, .16], [54, 7.2, .5], [56, 7.2, .4], [68, 7.2, .3], [68.2, 7.8, .5], [70, 7.8, .4]], s, [0]); for (let y = 5; y < 52; y += 8) for (const [dx, dz] of [[-6.5, 0], [0, 6.5]]) for (let k = -2; k <= 2; k++) g.box(bx + dx * 1.02 + (dz ? k * 2.1 : 0), y, bz + dz * 1.02 + (dx ? k * 2.1 : 0), dz ? .8 : .3, 5.6, dz ? .3 : .8, [.1, .07, .04], [.1]);
      for (const [px, pz, dz] of [[bx - 7.35, bz, 0], [bx, bz + 7.35, 1]]) { const P = (r, a, o) => dz ? [px + Math.cos(a) * r, 62 + Math.sin(a) * r, pz + o] : [px - o, 62 + Math.sin(a) * r, pz + Math.cos(a) * r]; const nn = dz ? [0, 0, 1] : [-1, 0, 0]; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, b = (i + 1) / 24 * TAU, z4 = [[0, 0], [0, 0], [0, 0], [0, 0]]; g.quad(P(0, a, .1), P(4.1, a, .1), P(4.1, b, .1), P(0, b, .1), nn, z4, [1, .9, .68], [1.25]); g.quad(P(4.1, a, .15), P(4.8, a, .15), P(4.8, b, .15), P(4.1, b, .15), nn, z4, [.8, .5, .14], [.45]); if (i % 2 === 0) g.quad(P(3.2, a - .035, .2), P(3.95, a - .035, .2), P(3.95, a + .035, .2), P(3.2, a + .035, .2), nn, z4, [.02, .02, .02], [0]); } }
      g.loft(bx, bz, [[70, 6.2, .75], [76, 6.2, .75], [76.1, 7, .4], [84, 3.8, .2], [84.2, 3.4, .8], [87, 3.4, .8], [87.1, 3.8, .3], [97, .25, .3]], [.3, .36, .2], [0]); L.add(bx, 85.5, bz, mulc(GREEN, .5), 9); L.add(bx, 98, bz, mulc(WARM, 2), 2.4);
      for (const dx of [-5.8, 5.8]) for (const dz of [-5.8, 5.8]) g.loft(bx + dx, bz + dz, [[70, 1, .4], [75, .9, .4], [81, .1, .3]], s, [.3]);
      const pal = [.42, .32, .2]; g.box(196, 0, -84, 144, 24, 30, pal, [.14, 1]); for (let i = 0; i < 17; i++) { const x = 124 + i * 9; g.box(x, 0, -68.5, 1.6, 27, 1.6, pal, [.34]); g.loft(x, -68.5, [[27, .8, .4], [33, .1, .4]], pal, [.4]); } g.box(272, 0, -86, 24, 92, 24, pal, [.24, 1]); for (const dx of [-11, 11]) for (const dz of [-11, 11]) g.loft(272 + dx, -86 + dz, [[0, 2.4, .3], [98, 2.4, .4], [108, .2, .5]], pal, [.3], 6);
      this.clock = [[bx - 7.62, bz, -Math.PI / 2], [bx, bz + 7.62, 0]].map(([x, z, r]) => { const G1 = new T.Group(); G1.position.set(x, 62, z); G1.rotation.y = r; const mk = (l, wd) => { const h = new T.Mesh(new Geo().box(0, -.6, 0, wd, l + .6, .08, [.01, .01, .01], [0]).build(), M.lit); h.layers.enable(1); G1.add(h); return h; }; this.group.add(G1); return [mk(2.5, .5), mk(3.8, .34)]; });
      // Jembatan Westminster
      const A = [92, -98], B = [66, -266], n = 7, c = [.1, .17, .11], len = Math.hypot(B[0] - A[0], B[1] - A[1]), rot = Math.atan2(B[1] - A[1], B[0] - A[0]); const at = t => [lerp(A[0], B[0], t), lerp(A[1], B[1], t)];
      const m0 = at(.5); g.box(m0[0], 4.6, m0[1], len, 1.7, 13, c, [.1], { rot }); g.box(m0[0], 6.3, m0[1], len, 1.1, 13, c, [.2], { rot, top: false }); for (let i = 0; i <= n; i++) { const p = at(i / n); g.box(p[0], -2, p[1], 3, 7, 14.5, STONE, [.12], { rot }); L.add(p[0], 9.6, p[1], mulc(WARM, 1.8), 2.2); g.tube([p[0], 6, p[1]], [p[0], 9.4, p[1]], .14, .1, DARK, [0], 4); if (i < n) for (let j = 0; j < 8; j++) { const t = j / 8, q = at((i + (j + .5) / 8) / n), y = 4.6 - 3.8 * Math.pow(Math.abs(t + .0625 - .5) * 2, 2.4); g.box(q[0], y, q[1], len / n / 8 + .1, 4.8 - y, 12.6, c, [.08], { rot }); } } for (let i = 0; i < 9; i++) { const p = at((i + .3) / 9); L.add(p[0], 7.4, p[1], mulc(i % 2 ? RED : WHITE, 1.4), 1.3); } { const p = at(.42); g.box(p[0], 6.3, p[1], 9, 4.2, 2.6, [.6, .03, .03], [.22, 0], { rot }); g.box(p[0], 8.4, p[1], 9.1, .9, 2.7, WARM, [.7], { rot, top: false }); }
    }
    // Shard dan kota di seberang
    g.loft(-330, -900, [[0, 34, .05], [250, 5, .5], [300, .5, 1]], [.25, .32, .4], [0, 2]); L.add(-330, 302, -900, mulc(WHITE, 1.6), 9);
    { const x = -470, z = -520, s = [.5, .48, .42]; g.box(x, 0, z, 60, 26, 40, s, [.2]); g.cyl(x, 26, z, 17, 20, s, [.3], { n: 18 }); g.loft(x, z, Array.from({ length: 8 }, (_, i) => { const a = i / 7 * 1.45; return [46 + Math.sin(a) * 22, Math.cos(a) * 17, .26]; }), [.4, .46, .5], [.2], 18); g.tube([x, 66, z], [x, 88, z], 2.6, .3, s, [.5], 6); }
    city(g, L, { n: 74, a0: -1.35, a1: 1.5, d0: 420, d1: 1000, h0: 16, h1: 120, seed: 44, pw: 2.4, skip: (x, z) => z > -330 || Math.abs(x + 330) < 45 && z < -800 });
    city(g, L, { n: 26, a0: 1.75, a1: 4.6, d0: 46, d1: 120, h0: 16, h1: 34, seed: 23, s: .9, skip: (x, z) => z < 24 });
    // perahu sungai
    for (const [x, z, r] of [[-70, -95, .1], [44, -150, -.2], [-150, -190, .15]]) { g.box(x, -1.5, z, 26, 2, 6, [.35, .36, .4], [.05], { rot: r }); g.box(x, .5, z, 19, 2.4, 5, WARM, [.5], { rot: r }); g.box(x, 2.9, z, 20, .3, 5.4, [.4, .4, .42], [.1], { rot: r }); for (let i = -4; i <= 4; i++) L.add(x + i * 2.3, 3.7, z, mulc(COLS[(i + 9) % 9], 1.3), .7); }
    this.rail(g, -120, 80, this.shore + .3, 'wall'); g.box(0, -4, this.shore - .1, 1800, 4.05, .5, [.24, .23, .21]);
    for (let i = -5; i <= 5; i++) if (i) this.lampPost(g, L, i * 8 - Math.sign(i) * 2.4, -6, 'london'); for (const x of [-20, -7, 7, 20]) this.lampPost(g, L, x, 13, 'london');
    const R = seeded(6), tr = []; for (let i = 0; i < 9; i++) for (const s of [-1, 1]) tr.push([s * (10 + i * 8.5), 0, 6.5 + R(), .95 + R() * .25, R() * 6]); BARE = BARE || bareGeo(); this.many(BARE, M.lit2, tr, 1, 'tree'); tr.slice(0, 6).forEach(p => BARE.tips.forEach((q, i) => { if (i % 3) return; const c = Math.cos(p[4]), s = Math.sin(p[4]); L.add(p[0] + (q[0] * c + q[2] * s) * p[3], q[1] * p[3], p[2] + (-q[0] * s + q[2] * c) * p[3], mulc(i % 2 ? WARM : [.75, .85, 1], 1.1), .06); }));
  }
  update(dt, clock) {
    for (const [o, s] of this.spin) o.rotation.z -= s * dt; // roda berputar pelan
    if (this.clock) { const s = clock, m = -(s / 3600) * TAU, h = -(s / 43200) * TAU; for (const [a, b] of this.clock) { a.rotation.z = h; b.rotation.z = m; } }
  }
  dispose() { this.group.traverse(o => { if (o.geometry && ![PALM, TREE, BARE].includes(o.geometry) && !Object.values(PEOPLE).flat().includes(o.geometry)) o.geometry.dispose(); }); }
}
let PALM, TREE, BARE; const PEOPLE = {}, M = {};
function makeMaterials() {
  M.lit = mat(LIT_VS, LIT_FS); M.lit2 = mat(LIT_VS, LIT_FS, {}, {}, { SWAY: 1 }); M.leaf = mat(LIT_VS, LIT_FS, { side: T.DoubleSide }, {}, { SWAY: 1 }); M.leaf2 = mat(LIT_VS, LIT_FS, {}, {}, { SWAY: 1 }); M.crowd = mat(LIT_VS, LIT_FS, {}, {}, { CROWD: 1 }); M.ava = mat(LIT_VS, LIT_FS);
  M.lamp = mat(LAMP_VS, LAMP_FS, Object.assign({}, ADD)); M.sky = mat(SKY_VS, SKY_FS, { side: T.BackSide, depthWrite: false }, { uMoon: { value: V3(0, 1, 0) } });
  M.water = mat(WATER_VS, WATER_FS, {}, { uRefl: { value: null }, uTM: { value: new T.Matrix4() }, uDeep: { value: V3(0, 0, 0) }, uRip: { value: 1 } });
  M.ground = mat(GROUND_VS, GROUND_FS, {}, { uMap: { value: null }, uSpan: { value: 45 }, uTone: { value: V3(0, 0, 0) }, uLamp: { value: V3(0, 0, 0) } });
  M.jet = mat(JET_VS, JET_FS, Object.assign({ side: T.DoubleSide }, ADD));
  M.line = mat(`varying float vF; void main(){ vec4 w=modelMatrix*vec4(position,1.); vF=length(position.xy)/56.; gl_Position=projectionMatrix*viewMatrix*w; }`, `varying float vF; void main(){ gl_FragColor=vec4(addc(vec3(.35,.32,.42)*(.25+.5*vF)),1.); }`, Object.assign({}, ADD));
}
