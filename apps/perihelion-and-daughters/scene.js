// One world, five lenses. World frame: ecliptic of date, z toward its pole, Earth at the centre.
import { D, mod, wrap, PLANETS, SIGNS, body, gmst, obliquity, precession, equatorial, plutoKnown, utYear } from './core.js';
import { TRADITIONS, RINGS, DESCENT, byId } from './traditions.js';
const { Deck, OrbitView, LightingEffect, AmbientLight, DirectionalLight, SimpleMeshLayer, ScatterplotLayer, PathLayer, LineLayer, TextLayer, IconLayer, SolidPolygonLayer } = globalThis.deck;

export const COLOR = { Sun: [255, 200, 61], Moon: [243, 238, 255], Mercury: [140, 222, 240], Venus: [255, 150, 185], Mars: [255, 88, 52], Jupiter: [255, 165, 84], Saturn: [222, 200, 128], Uranus: [98, 228, 196], Neptune: [125, 170, 255], Pluto: [205, 150, 255] };
export const GLYPH = { Sun: '☉', Moon: '☽', Mercury: '☿', Venus: '♀', Mars: '♂', Jupiter: '♃', Saturn: '♄', Uranus: '♅', Neptune: '♆', Pluto: '♇' };
export const SIGN_GLYPH = [...'♈♉♊♋♌♍♎♏♐♑♒♓'];
export const ASPECT = { 0: ['joined', [255, 205, 90]], 60: ['sextile', [98, 228, 196]], 90: ['square', [255, 84, 54]], 120: ['trine', [130, 172, 255]], 180: ['opposed', [255, 120, 178]] };
export const LENSES = ['sky', 'web', 'descent', 'fortune', 'life'];
const GILT = [246, 188, 62], RED = [255, 84, 54], BONE = [250, 226, 214], NIGHT = [14, 12, 62];
const ENAMEL = [[142, 40, 44], [28, 104, 86], [104, 78, 158], [30, 78, 158]];
const SIZE = { Sun: 2.4, Moon: 1.2, Mercury: .75, Venus: 1, Mars: .9, Jupiter: 1.6, Saturn: 1.35, Uranus: 1.1, Neptune: 1.1, Pluto: .65 };
const TRAIL = { Moon: [.5, 13], Mercury: [3, 60], Venus: [5, 60], Mars: [7, 60], Jupiter: [18, 110], Saturn: [24, 130], Uranus: [36, 130], Neptune: [36, 130], Pluto: [40, 90], Sun: [6, 30] };
const R = 10, IN = 60, COIL = { z0: 13, rise: .82, r: 27 };
const reach = d => 18 + 38 * Math.log(d / .0024) / Math.log(50 / .0024);
const tier = r => Math.max(0, r - 68) * .34; // the outer rings climb like the steps of a theatre
const polar = (l, b, r, z = 0) => [r * Math.cos(b * D) * Math.cos(l * D), r * Math.cos(b * D) * Math.sin(l * D), r * Math.sin(b * D) + z];
const mul = (m, p) => [0, 1, 2].map(i => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2]), unmul = (m, p) => [0, 1, 2].map(i => m[i * 4] * p[0] + m[i * 4 + 1] * p[1] + m[i * 4 + 2] * p[2]);
const spinMatrix = (g, e) => { const c = Math.cos(e * D), s = Math.sin(e * D), a = Math.cos(g * D), b = Math.sin(g * D); return [a, c * b, -s * b, 0, -b, c * a, -s * a, 0, 0, s, c, 0, 0, 0, 0, 1]; };
const turn = a => { const c = Math.cos(a * D), s = Math.sin(a * D); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), smooth = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
const ADD = { blend: true, blendColorOperation: 'add', blendColorSrcFactor: 'src-alpha', blendColorDstFactor: 'one', blendAlphaOperation: 'add', blendAlphaSrcFactor: 'one', blendAlphaDstFactor: 'one', depthWriteEnabled: false }, SOFT = { depthWriteEnabled: false }, OVER = { depthWriteEnabled: false, depthCompare: 'always' };
const SANS = '"Alegreya Sans", "Noto Serif TC", sans-serif', DISPLAY = '"Grenze Gotisch", "Alegreya Sans"', SYMBOL = '"Noto Sans Symbols", "Noto Sans Symbols 2"';
const CHARS = [...new Set([...PLANETS.join(''), ...SIGNS.join(''), ...'0123456789 ,.’‘-'])];

function sphere(nx, ny, u0) {
  const P = [], N = [], T = [], I = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const p = polar(i / nx * 360 + u0, 90 - j / ny * 180, 1); P.push(...p); N.push(...p); T.push(i / nx, j / ny); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  return { topology: 'triangle-list', attributes: { positions: { value: new Float32Array(P), size: 3 }, normals: { value: new Float32Array(N), size: 3 }, texCoords: { value: new Float32Array(T), size: 2 } }, indices: { value: new Uint32Array(I), size: 1 } };
}
function glowAtlas() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), f = g.createRadialGradient(64, 64, 0, 64, 64, 64); [[0, 1], [.12, .72], [.3, .3], [.6, .08], [1, 0]].forEach(([k, a]) => f.addColorStop(k, `rgba(255,255,255,${a})`)); g.fillStyle = f; g.fillRect(0, 0, 128, 128); return c.toDataURL(); }
const arc = (r, a, b, z = 0) => { const n = Math.max(2, Math.ceil(Math.abs(b - a) / 3)); return Array.from({ length: n + 1 }, (_, i) => polar(a + (b - a) * i / n, 0, r, z)); };
const bridge = (a, b, h, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + Math.sin(t * Math.PI) * h]; });
function greatArc(p, q, n = 40) { const a = polar(p.lon, p.lat, 1), b = polar(q.lon, q.lat, 1), w = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) || .001, lift = .7 + w * 2.6; return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, s = Math.sin((1 - t) * w) / Math.sin(w), u = Math.sin(t * w) / Math.sin(w), k = R + .75 + Math.sin(t * Math.PI) * lift; return a.map((v, j) => (v * s + b[j] * u) * k); }); }
const along = (path, t) => { const x = Math.max(0, Math.min(path.length - 1.001, t * (path.length - 1))), i = Math.floor(x), f = x - i; return path[i].map((v, j) => v + (path[i + 1][j] - v) * f); };
export const cellAt = (id, l, ut) => { const st = RINGS[id].starts(ut); let best = 0, d = 1e9; st.forEach((s, i) => { const x = mod(l - s, 360); if (x < d) { d = x; best = i; } }); return best; };

export class Scene {
  constructor(parent, sky, { onHover, onPick, onMove }) {
    this.sky = sky; this.cam = { target: [0, 0, 0], zoom: 4.2, rotationX: 22, rotationOrbit: -40 }; this.goal = null; this.trails = {}; this.ringCache = {}; this.lens = 'sky'; this.W = { sky: 1, web: 0, descent: 0, fortune: 0, life: 0 };
    this.earthMesh = sphere(180, 90, -180); this.skyMesh = sphere(96, 48, 0); this.ball = sphere(32, 18, 0); this.atlas = glowAtlas(); this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; this.t = 0;
    this.state = { ut: 0, spin: 0, natal: null, sel: null, place: null }; this.sun = new DirectionalLight({ color: [255, 246, 232], intensity: 1, direction: [1, 0, 0] }); this.parent = parent;
    this.ticks = Array.from({ length: 360 }, (_, i) => ({ a: polar(i, 0, i % 10 ? i % 5 ? 61.3 : 60.9 : 60.3), b: polar(i, 0, 62), w: i % 10 ? 1 : 1.8 }));
    this.deck = new Deck({
      parent, views: new OrbitView({ id: 'o', orbitAxis: 'Z', fovy: 42, near: .05, far: 4000 }), viewState: this.cam, controller: { inertia: 300, scrollZoom: { speed: .008, smooth: true } }, style: { position: 'absolute', inset: 0 }, pickingRadius: 7, layers: [], parameters: { depthCompare: 'less-equal' },
      effects: [new LightingEffect({ ambient: new AmbientLight({ color: [255, 255, 255], intensity: 1 }), sun: this.sun })],
      onViewStateChange: ({ viewState: v }) => { this.goal = null; this.follow = false; this.cam = { target: this.cam.target, zoom: Math.min(7.2, Math.max(.6, v.zoom)), rotationX: v.rotationX, rotationOrbit: v.rotationOrbit }; onMove?.(); this.draw(); },
      onHover: i => { const o = i.object?.kind ? i.object : null; this.hover = o; onHover(o, i.x, i.y); }, getCursor: ({ isDragging }) => isDragging ? 'grabbing' : this.hover ? 'pointer' : 'grab',
    }); this.press(parent, onPick);
  }
  press(parent, onPick) { // our own click, steady even when frames are slow
    let d = null; parent.addEventListener('pointerdown', e => { d = e.isPrimary && !e.button ? { x: e.clientX, y: e.clientY } : null; }, true);
    parent.addEventListener('pointerup', e => { if (!d || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) { d = null; return; } d = null; const b = parent.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, o = this.deck.pickObject({ x, y, radius: e.pointerType === 'touch' ? 16 : 7 })?.object; onPick(o?.kind ? o : null, x, y, this.ground(x, y)); }, true);
  }
  // ---------- camera ----------
  size() { const b = this.parent.getBoundingClientRect(); return Math.min(b.width, b.height * 1.25); }
  fit(r) { return Math.log2(this.size() * .5 / r); }
  setLens(l, still) { this.lens = l; if (still) return; const o = this.cam.rotationOrbit; this.follow = false;
    if (l === 'sky') this.fly({ target: [0, 0, 4], zoom: this.fit(90), rotationX: 34, rotationOrbit: o + 20 }); if (l === 'web') this.fly({ target: [0, 0, 8], zoom: this.fit(86), rotationX: 47, rotationOrbit: o - 15 });
    if (l === 'descent') this.lookAt(30, 62, this.fit(15.5)); if (l === 'fortune') { const p = this.state.place ?? this.state.here; this.lookAt(p.lat, p.lon, this.fit(16)); } if (l === 'life') this.fly({ target: [0, 0, 50], zoom: this.fit(80), rotationX: 13, rotationOrbit: o + 40 }); }
  fly(to, ms = 1900) { if (this.calm) ms = 1; const from = { ...this.cam }; to.target ??= [0, 0, 0]; to.rotationOrbit = from.rotationOrbit + wrap(to.rotationOrbit - from.rotationOrbit); this.goal = { from, to, t0: performance.now(), ms }; }
  aim({ lat, lon }) { const p = mul(this.spin, polar(lon, Math.max(-55, lat - 4), 1)); return { rotationX: Math.max(-85, Math.min(85, Math.asin(p[2]) / D)), rotationOrbit: -90 - Math.atan2(p[1], p[0]) / D }; }
  lookAt(lat, lon, zoom) { this.follow = { lat, lon }; this.fly({ ...this.aim(this.follow), zoom }); }
  tick(now) {
    const dt = Math.min(.1, (now - (this.last ?? now)) / 1000); this.last = now; if (!this.calm) this.t += dt; let live = !this.calm || this.pending;
    for (const l of LENSES) { const to = l === this.lens ? 1 : 0, w = this.W[l]; if (w !== to) { this.W[l] = Math.abs(to - w) < .012 || this.calm ? to : w + (to - w) * Math.min(1, dt * 4.2); live = true; } }
    if (this.goal) { const g = this.goal, k = Math.max(0, Math.min(1, (now - g.t0) / g.ms)), e = smooth(k), to = this.follow ? { ...g.to, ...this.aim(this.follow) } : g.to, m = (a, b) => a + (b - a) * e; this.cam = { target: g.from.target.map((v, i) => m(v, to.target[i])), zoom: m(g.from.zoom, to.zoom), rotationX: m(g.from.rotationX, to.rotationX), rotationOrbit: g.from.rotationOrbit + wrap(to.rotationOrbit - g.from.rotationOrbit) * e }; if (k === 1) this.goal = null; return true; }
    if (this.follow) { const a = this.aim(this.follow); if (Math.abs(wrap(a.rotationOrbit - this.cam.rotationOrbit)) > .02) { this.cam = { ...this.cam, ...a }; live = true; } }
    return live;
  }
  distance() { return this.parent.clientHeight * .5 / Math.tan(21 * D) / 2 ** this.cam.zoom; }
  facing() { return polar(-90 - this.cam.rotationOrbit, this.cam.rotationX, 1); }
  viewport() { return this.deck.isInitialized ? this.deck.getViewports()[0] : null; }
  ground(x, y) { // the point of the globe under the pointer
    const vp = this.viewport(); if (!vp) return null; const a = vp.unproject([x, y, .2]), b = vp.unproject([x, y, .98]), d = b.map((v, i) => v - a[i]), l = Math.hypot(...d), u = d.map(v => v / l), k = -(a[0] * u[0] + a[1] * u[1] + a[2] * u[2]), c = a[0] ** 2 + a[1] ** 2 + a[2] ** 2 - R * R, q = k * k - c; if (q < 0) return null;
    const s = k - Math.sqrt(q), p = unmul(this.spin, a.map((v, i) => v + u[i] * s)); return { lat: Math.asin(p[2] / R) / D, lon: Math.atan2(p[1], p[0]) / D };
  }
  set(s) { const o = this.state; this.state = { ...o, ...s }; this.spin = spinMatrix(this.state.spin, obliquity(this.state.ut)); if (s.natal !== undefined && s.natal !== o.natal) this.natalLines = this.quills = null; if (s.conv !== undefined && s.conv !== o.conv) this.coil = null; }

  // ---------- geometry ----------
  trail(name, ut, budget) {
    const [step, n] = TRAIL[name], c = this.trails[name] ??= new Map(), k0 = Math.round(ut / step), miss = []; for (let k = k0 - n; k <= k0 + n; k++) if (!c.has(k)) miss.push(k);
    if (miss.length > budget.left) { for (const k of miss.slice(0, Math.max(0, budget.left))) this.put(c, name, k, step); budget.left = 0; this.pending = true; return null; }
    miss.forEach(k => this.put(c, name, k, step)); budget.left -= miss.length; if (c.size > 900) for (const k of c.keys()) if (Math.abs(k - k0) > n * 2) c.delete(k);
    const path = [], colors = [], C = COLOR[name]; for (let k = k0 - n; k <= k0 + n; k++) { const p = c.get(k); if (!p) continue; const f = 1 - Math.abs(k - k0) / n; path.push(p); colors.push([...C, k <= k0 ? 30 + 220 * f * f : 20 + 90 * f]); } return { path, colors, name };
  }
  put(c, name, k, step) { const t = k * step; if (name === 'Pluto' && !plutoKnown(t)) return c.set(k, null); const b = body(name, t); c.set(k, polar(b.lon, b.lat, reach(b.dist))); }
  rings(ut) {
    const key = Math.round(ut / 3000); if (this.ringCache.key === key) return this.ringCache.v;
    const v = Object.entries(RINGS).map(([id, g]) => { const st = g.starts(ut), [a, b] = g.r, z = tier(a), n = st.length, big = id === 'tropical', cells = [], edges = [], labels = [], glyphs = [], small = n > 40 ? 1.5 : n > 30 ? .95 : n > 20 ? 1.25 : 2.6;
      st.forEach((l, i) => { const w = mod(st[(i + 1) % n] - l, 360), m = l + w / 2; cells.push({ kind: 'cell', ring: id, i, polygon: [...arc(a, l, l + w, z), ...arc(b, l + w, l, z)] }); edges.push({ path: [polar(l, 0, a, z), polar(l, 0, b, z)] }); labels.push({ p: polar(m, 0, big ? 66.35 : (a + b) / 2, z + .02), text: g.labels[i], angle: m + 90, size: big ? 2 : Math.min(small, w / 360 * 6.28 * a / g.labels[i].length * 1.65) }); if (big) glyphs.push({ p: polar(m, 0, 63.95, z + .02), text: SIGN_GLYPH[i], angle: m + 90 }); });
      edges.push({ path: arc(a, 0, 360, z), rim: 1 }, { path: arc(b, 0, 360, z), rim: 1 }); return { id, z, cells, edges, labels, glyphs }; });
    this.ringCache = { key, v }; return v;
  }
  lines(pos, ut) { const g = gmst(ut), out = [];
    for (const [name, p] of Object.entries(pos)) { const q = equatorial(p.lon, p.lat, ut), mer = l => Array.from({ length: 57 }, (_, i) => polar(l, -84 + i * 3, R + .05)), c = COLOR[name], add = (path, angle, w) => out.push({ kind: 'line', path, c, w, planet: name, angle }); add(mer(q.ra - g), 'overhead', 2.6); add(mer(q.ra - g + 180), 'underfoot', 1.3);
      const up = [], down = [], lim = Math.min(84, 89.9 - Math.abs(q.dec)); for (let f = -lim; f <= lim + .01; f += lim / 40) { const h = Math.acos(Math.max(-1, Math.min(1, -Math.tan(f * D) * Math.tan(q.dec * D)))) / D; up.push(polar(q.ra - h - g, f, R + .05)); down.push(polar(q.ra + h - g, f, R + .05)); } add(up, 'rising', 2.6); add(down, 'setting', 1.6); } return out; }
  field(pos, ut) { // quills: how loudly the planets press on each patch of ground
    const g = gmst(ut), eq = Object.entries(pos).map(([n, p]) => { const q = equatorial(p.lon, p.lat, ut); return { n, ra: q.ra, s: Math.sin(q.dec * D), c: Math.cos(q.dec * D) }; }), out = [], N = 3000, S = 2 * 3.4 ** 2;
    for (let i = 0; i < N; i++) { const lat = Math.asin(1 - 2 * (i + .5) / N) / D, lon = wrap(i * 137.50776405), sl = Math.sin(lat * D), cl = Math.cos(lat * D); if (Math.abs(lat) > 74) continue; let sum = 0, best = 0, who, how;
      for (const q of eq) { const h = wrap(g + lon - q.ra), alt = Math.asin(sl * q.s + cl * q.c * Math.cos(h * D)) / D; for (const [o, a] of [[alt, h < 0 ? 'rising' : 'setting'], [h * cl, 'overhead'], [(180 - Math.abs(h)) * cl, 'underfoot']]) { const v = Math.exp(-o * o / S); sum += v; if (v > best) { best = v; who = q.n; how = a; } } }
      if (sum > .42) { const u = polar(lon, lat, 1), h = .12 + Math.min(3.2, sum ** 1.4 * 1.05); out.push({ kind: 'quill', lat, lon, sum, planet: who, angle: how, a: u.map(v => v * R), b: u.map(v => v * (R + h)), c: [...mixc(COLOR[who], [255, 255, 255], Math.max(0, Math.min(.3, (sum - 1) * .25))), 90 + 165 * Math.min(1, sum)] }); } }
    return out; }
  helix(natal, conv) { // a hundred turns of the Sun, one coil a year, swelling where traditions agree
    const l0 = natal.pos.Sun.lon, at = (ut, bulge = 0) => { const a = (ut - natal.ut) / 365.2425; return polar(l0 + a * 360, 0, COIL.r + bulge, COIL.z0 + a * COIL.rise); }, swell = ut => conv.curve[Math.max(0, Math.min(conv.curve.length - 1, Math.round((ut - conv.from) / conv.step)))] / conv.max, path = [], colors = [], n = conv.curve.length;
    for (let i = 0; i < n; i++) { const v = conv.curve[i] / conv.max, ut = conv.from + i * conv.step; path.push(at(ut, v * 15)); colors.push([...(v < .4 ? mixc([96, 108, 230], [255, 150, 185], v / .4) : mixc([255, 150, 185], [255, 205, 80], (v - .4) / .6)), 110 + 145 * v]); }
    const peaks = conv.peaks.map(p => ({ kind: 'peak', peak: p, p: at(p.ut, p.score / conv.max * 15), s: p.score / conv.max })), beads = conv.events.map(e => ({ kind: 'bead', e, p: at(e.ut, swell(e.ut) * 15 + 1.6), r: .22 + e.w * .045 })), decades = Array.from({ length: 11 }, (_, i) => ({ path: arc(COIL.r - 3, 0, 360, COIL.z0 + i * 10 * COIL.rise), p: polar(l0, 0, COIL.r - 3, COIL.z0 + i * 10 * COIL.rise), text: i ? String(i * 10) : 'Birth' }));
    return { path, colors, peaks, beads, decades, at: ut => at(ut, swell(ut) * 15), spine: [polar(l0, 0, COIL.r - 3, COIL.z0), polar(l0, 0, COIL.r - 3, COIL.z0 + 100 * COIL.rise)] }; }
  wheels(t) {
    const { now, natal } = this.state; if (!t?.cycles || !now || t.id === 'ziwei' && !now.timeKnown) return null;
    const n = polar(t.lon, t.lat, 1), east = [-Math.sin(t.lon * D), Math.cos(t.lon * D), 0], north = [n[1] * east[2] - n[2] * east[1], n[2] * east[0] - n[0] * east[2], n[0] * east[1] - n[1] * east[0]], at = (r, a) => [0, 1, 2].map(i => n[i] * (R + 1.5) + r * (Math.cos(a * D) * east[i] + Math.sin(a * D) * north[i])), sweep = (r, a, b) => { const k = Math.max(3, Math.ceil(Math.abs(b - a) / 4)); return Array.from({ length: k + 1 }, (_, i) => at(r, a + (b - a) * i / k)); }, bands = [], ticks = [], labels = [];
    t.cycles.forEach((c, j) => { const r = 3.3 + j * 1.35, m = c.labels.length, x = c.at(now), w = 360 / m, birth = natal && (t.id !== 'ziwei' || natal.timeKnown) ? Math.floor(c.at(natal)) : -1;
      c.labels.forEach((l, i) => { const a = 90 - (i - x) * w, b = a - w, on = Math.floor(x) === i, d = Math.abs(wrap((i + .5 - x) * w)); bands.push({ kind: 'wheel', label: l, on, birth: i === birth, t: t.id, path: sweep(r, a - .4, b + .4), c: on ? [200, 48, 24, 255] : i === birth ? [...GILT, 255] : [...mixc([24, 20, 92], [44, 40, 140], i % 2), 238] }); if (m <= 20 || d < 62 || i === birth) labels.push({ p: at(r, a - w / 2), text: l, c: on ? [255, 255, 255] : i === birth ? NIGHT : BONE, now: on }); }); ticks.push({ path: sweep(r + .52, 0, 360) }, { path: sweep(r - .52, 0, 360) }); });
    ticks.push({ path: [at(2.5, 90), at(3.3 + t.cycles.length * 1.35 - .5, 90)], strong: true }); return { bands, ticks, labels };
  }
  contacts(pos, natal) { const N = Object.entries(pos), key = [Math.round(this.state.ut * 4), natal?.ut].join(); if (this.webKey === key) return this.webCache; const out = [], test = (a, la, b, lb, mine, orb) => { const l = Math.abs(wrap(la - lb)); for (const d of [0, 60, 90, 120, 180]) { const o = Math.abs(l - d); if (o < orb) out.push({ kind: 'aspect', a, b, deg: d, orb: o, mine, k: 1 - o / orb, path: bridge(polar(la, 0, IN), polar(lb, 0, IN), d < 5 ? 4 : 5 + 20 * (1 - o / orb) + d * .05), c: ASPECT[d][1] }); } };
    N.forEach(([a, x], i) => N.slice(i + 1).forEach(([b, y]) => test(a, x.lon, b, y.lon, false, 5))); if (natal) N.forEach(([a, x]) => Object.entries(natal.pos).forEach(([b, y]) => a !== 'Moon' && test(a, x.lon, b, y.lon, true, 1.6))); this.webKey = key; return this.webCache = out; }

  // ---------- drawing ----------
  draw() {
    const s = this.state, { ut } = s, M = this.spin; if (!M) return; this.pending = false;
    const W = this.W, px = 2 ** this.cam.zoom, close = Math.min(1, Math.max(0, (this.cam.zoom - 3.2) / 1.1)), pre = turn(precession(ut)), sel = byId[s.sel], L = [], t = this.t, year = utYear(ut), near = Math.round((-90 - this.cam.rotationOrbit) / 15) * 15, H = this.hover, orbitW = Math.max(W.sky, W.web * .9, W.life * .5) * (1 - close * .75) + close * .12;
    const names = PLANETS.filter(p => p !== 'Pluto' || plutoKnown(ut)), pos = Object.fromEntries(names.map(p => [p, body(p, ut)])); this.pos = pos; this.sun.direction = polar(pos.Sun.lon, pos.Sun.lat, -1);
    const planets = names.map(p => ({ kind: 'planet', name: p, p: polar(pos[p].lon, pos[p].lat, reach(pos[p].dist)), c: COLOR[p], s: SIZE[p] })), at = Object.fromEntries(planets.map(p => [p.name, p]));
    const focus = H?.kind === 'planet' ? H.name : H?.kind === 'natal' ? null : s.focus ?? null, focusLon = H?.kind === 'natal' ? s.natal?.pos[H.name].lon : focus ? pos[focus]?.lon : null, focusC = COLOR[focus ?? H?.name] ?? GILT;
    const glow = (id, data, opacity = 1, extra = {}) => data.length && opacity > .02 && L.push(new IconLayer({ id, data, iconAtlas: this.atlas, iconMapping: { g: { x: 0, y: 0, width: 128, height: 128, mask: true } }, getIcon: () => 'g', getPosition: d => d.p, getSize: d => d.g, sizeUnits: 'common', getColor: d => d.gc, billboard: true, opacity, parameters: ADD, ...extra }));
    const text = (id, data, o) => data.length && L.push(new TextLayer({ id, data, getPosition: d => d.p, getText: d => d.text, fontFamily: SANS, fontWeight: 700, characterSet: 'auto', parameters: SOFT, ...o }));

    // --- vault
    L.push(new SimpleMeshLayer({ id: 'sky', data: [0], mesh: this.skyMesh, texture: 'data/sky.webp', getPosition: [0, 0, 0], getColor: [255, 255, 255], getScale: [900, 900, 900], material: { ambient: 1, diffuse: 0, shininess: 1, specularColor: [0, 0, 0] }, modelMatrix: pre, parameters: { cullMode: 'none', depthWriteEnabled: false } }));
    L.push(new LineLayer({ id: 'figures', data: this.sky.segments, getSourcePosition: d => d.a, getTargetPosition: d => d.b, getColor: d => d.z ? [246, 188, 62, 130] : [170, 185, 255, 50], getWidth: d => d.z ? 1.5 : 1, modelMatrix: pre, parameters: SOFT }));
    L.push(new ScatterplotLayer({ id: 'stars', data: this.sky.points, getPosition: d => d.p, getRadius: d => d.r, radiusUnits: 'pixels', radiusScale: 560 / this.distance(), billboard: true, getFillColor: d => d.c, modelMatrix: pre, parameters: SOFT }));
    glow('starglow', this.sky.bright, .75, { modelMatrix: pre });

    // --- the seven rings
    const occ = {}; for (const id in RINGS) { occ[id] = {}; for (const p of names) (occ[id][cellAt(id, pos[p].lon, ut)] ??= []).push(p); } const occKey = JSON.stringify(occ) + focusLon?.toFixed(1);
    for (const g of this.rings(ut)) {
      const base = g.id === 'tropical', on = g.id === sel?.ring && !base, w = Math.min(1, (base ? Math.max(W.sky, W.web, W.life * .55) : Math.max(W.sky, W.web * .22, W.life * .16)) * (1 - close * .85) + close * .1), lit = focusLon != null ? cellAt(g.id, focusLon, ut) : -1; if (w < .02) continue;
      const own = base ? i => ENAMEL[i % 4] : { decans: () => [70, 34, 92], sidereal: i => i % 2 ? [36, 42, 130] : [48, 56, 156], nakshatras: i => i % 2 ? [34, 30, 104] : [46, 40, 128], manazil: i => i % 2 ? [24, 62, 104] : [30, 78, 122], lodges: i => mixc([[24, 84, 78], [30, 30, 84], [92, 88, 116], [116, 40, 50]][Math.floor(i / 7)], [20, 20, 80], i % 2 * .3), gates: i => i % 2 ? [40, 32, 110] : [56, 46, 140] }[g.id];
      L.push(new SolidPolygonLayer({ id: 'ring-' + g.id, data: g.cells, getPolygon: d => d.polygon, getFillColor: d => { const o = occ[g.id][d.i], c = own(d.i); return d.i === lit ? [...mixc(focusC, [255, 255, 255], .1), 255] : [...(o ? mixc(c, COLOR[o[0]], base ? .22 : .42) : c), on ? 250 : base ? 240 : 205]; }, updateTriggers: { getFillColor: [occKey, on] }, opacity: w, pickable: w > .4, parameters: { cullMode: 'none', depthWriteEnabled: false } }));
      L.push(new PathLayer({ id: 'edge-' + g.id, data: g.edges, getPath: d => d.path, getColor: base || on ? [250, 204, 104] : [136, 142, 240], getWidth: d => d.rim ? base || on ? 2.6 : 1.4 : base || on ? 1.3 : .8, widthUnits: 'pixels', opacity: w * (base || on ? 1 : .7), updateTriggers: { getColor: on, getWidth: on }, parameters: SOFT }));
      if (base || on || px > 2.4) { const flip = d => d.angle + (Math.cos((d.angle - 90 - near) * D) < 0 ? 180 : 0), o = { getAngle: flip, sizeUnits: 'common', billboard: false, opacity: w, parameters: { cullMode: 'none', depthWriteEnabled: false } }, col = d => (d.i ?? g.labels.indexOf(d)) === lit ? NIGHT : on || base ? [255, 226, 160] : [206, 210, 255];
        text('label-' + g.id, g.labels, { ...o, getSize: d => d.size, getColor: col, fontFamily: base ? DISPLAY : SANS, fontSettings: { fontSize: 80 }, updateTriggers: { getAngle: near, getColor: [lit, on] } }); if (base) text('zodiac', g.glyphs, { ...o, getSize: 3, getColor: [255, 214, 120], fontFamily: SYMBOL, fontWeight: 500, characterSet: SIGN_GLYPH, fontSettings: { fontSize: 80 }, updateTriggers: { getAngle: near } }); }
    }
    if (orbitW > .1) L.push(new LineLayer({ id: 'degrees', data: this.ticks, getSourcePosition: d => d.a, getTargetPosition: d => d.b, getColor: [250, 204, 104], getWidth: d => d.w, opacity: orbitW * .8, parameters: SOFT }));

    // --- planets and their roads
    const budget = { left: s.rushing ? 0 : 90 }, trails = names.map(n => this.trail(n, ut, budget)).filter(Boolean), dim = focus ? .22 : 1;
    L.push(new PathLayer({ id: 'trails', data: trails, getPath: d => d.path, getColor: d => d.colors, getWidth: d => d.name === focus ? 4 : 2, widthUnits: 'pixels', jointRounded: true, opacity: orbitW * (focus ? .9 : 1) * (1 - W.web * .75) * (1 - W.life * .8), updateTriggers: { getWidth: focus }, parameters: ADD }));
    L.push(new LineLayer({ id: 'plumbs', data: planets, getSourcePosition: d => d.p, getTargetPosition: d => polar(pos[d.name].lon, 0, 62), getColor: d => [...d.c, d.name === focus ? 255 : 130 * dim], getWidth: d => d.name === focus ? 3 : 1.2, opacity: orbitW, updateTriggers: { getColor: focus, getWidth: focus }, parameters: SOFT }));
    if (!this.calm) glow('drips', planets.map((d, i) => { const k = mod(t * .22 + i * .137, 1), e = polar(pos[d.name].lon, 0, 62); return { p: d.p.map((v, j) => v + (e[j] - v) * k), g: 1.9, gc: [...d.c, 255 * Math.sin(k * Math.PI)] }; }), orbitW);
    if (focusLon != null && orbitW > .2) { const path = [polar(focusLon, 0, IN)]; for (const g of this.rings(ut)) { const [a, b] = RINGS[g.id].r; path.push(polar(focusLon, 0, a, g.z + .1), polar(focusLon, 0, b, g.z + .1)); } L.push(new PathLayer({ id: 'plumb-line', data: [{ path }], getPath: d => d.path, getColor: [255, 255, 255], getWidth: 3, widthUnits: 'pixels', parameters: OVER })); glow('plumb-end', [{ p: path.at(-1), g: 9, gc: [...focusC, 255] }]); }
    glow('planet-glow', planets.map(d => ({ p: d.p, g: d.name === 'Sun' ? 21 + Math.sin(t * 1.1) * .8 : d.s * 5.4 * (d.name === focus ? 1.7 : 1), gc: [...d.c, d.name === 'Sun' ? 255 : 190] })), 1 - close * .7);
    L.push(new SimpleMeshLayer({ id: 'planets', data: planets, mesh: this.ball, getPosition: d => d.p, getColor: d => d.c, getScale: d => Array(3).fill(d.s * (1 - close * (d.name === 'Moon' ? .82 : .55))), material: { ambient: .92, diffuse: .3, shininess: 40, specularColor: [70, 70, 70] }, pickable: true, updateTriggers: { getScale: close } }));
    if (at.Saturn) L.push(new PathLayer({ id: 'saturn', data: [1.75, 2.15].map(k => ({ path: Array.from({ length: 41 }, (_, i) => { const a = i * 9 * D, r = SIZE.Saturn * k; return [at.Saturn.p[0] + r * Math.cos(a), at.Saturn.p[1] + r * Math.sin(a) * .9, at.Saturn.p[2] + r * Math.sin(a) * .44]; }) })), getPath: d => d.path, getColor: [238, 216, 150], getWidth: .22, widthUnits: 'common', opacity: 1 - close, parameters: SOFT }));
    if (orbitW > .25) { const off = this.spread(planets, px); text('planet-names', planets, { getText: d => d.name, getSize: 19, getPixelOffset: d => [0, off[d.name] ?? -d.s * px - 12], getColor: d => [...mixc(d.c, [255, 255, 255], .5), focus && d.name !== focus ? 110 : 255], fontFamily: DISPLAY, characterSet: CHARS, opacity: orbitW * (1 - W.life), updateTriggers: { getPixelOffset: off, getColor: focus }, parameters: OVER }); }
    if (s.natal) { const N = Object.entries(s.natal.pos).map(([k, v]) => ({ kind: 'natal', name: k, p: polar(v.lon, 0, 58.6) })); if (orbitW > .1) { L.push(new ScatterplotLayer({ id: 'natal', data: N, getPosition: d => d.p, getRadius: 10, radiusUnits: 'pixels', billboard: true, getFillColor: BONE, stroked: true, getLineColor: d => COLOR[d.name], lineWidthUnits: 'pixels', getLineWidth: 2.5, opacity: orbitW, pickable: true, parameters: SOFT })); text('natal-glyph', N, { getText: d => GLYPH[d.name], getSize: 15, getColor: NIGHT, fontFamily: SYMBOL, fontWeight: 500, characterSet: Object.values(GLYPH), opacity: orbitW }); } }

    // --- web: bridges of aspect
    if (W.web > .02 || W.sky > .5 && s.natal && !s.rushing) { const all = s.rushing ? [] : this.contacts(pos, s.natal), show = W.web > .02 ? all : all.filter(a => a.mine), fw = W.web > .02 ? W.web : .5, has = d => H === d || H?.kind === 'planet' && (d.a === H.name || !d.mine && d.b === H.name) || H?.kind === 'natal' && d.mine && d.b === H.name;
      const any = H && show.some(has); L.push(new PathLayer({ id: 'web', data: show, getPath: d => d.path, getColor: d => [...d.c, (any && !has(d) ? 26 : 70 + 185 * d.k)], getWidth: d => (has(d) ? 3 : 0) + 1 + 4 * d.k ** 2, widthUnits: 'pixels', jointRounded: true, opacity: fw, pickable: W.web > .5, updateTriggers: { getColor: H, getWidth: H }, parameters: SOFT }));
      if (!this.calm) glow('web-pulse', show.filter(d => d.k > .25).map((d, i) => { const k = mod(t * (.12 + d.k * .3) + i * .31, 1); return { p: along(d.path, k), g: 2 + d.k * 3.5, gc: [...d.c, 255 * Math.sin(k * Math.PI)] }; }), fw); }

    // --- Earth
    glow('air', [{ p: [0, 0, 0], g: R * 3.05, gc: [70, 190, 215, 235] }], .4 + close * .35);
    L.push(new SimpleMeshLayer({ id: 'earth', data: [{}], mesh: this.earthMesh, texture: 'data/earth.webp', getPosition: [0, 0, 0], getColor: [255, 255, 255], getScale: [R, R, R], modelMatrix: M, material: { ambient: .58, diffuse: .55, shininess: 12, specularColor: [18, 22, 30] } }));
    const turning = close > .3 && W.descent < .5 && W.fortune < .5 && !!sel?.cycles;
    const chart = s.natal?.timeKnown ? s.natal : null, lines = chart ? (this.natalLines ??= this.lines(chart.pos, chart.ut)) : this.lines(pos, ut), only = s.onlyPlanet ?? (H?.kind === 'line' || H?.kind === 'quill' ? H.planet : null), lw = Math.max(.25 * (1 - close) * (1 - W.descent), W.fortune, close * (1 - W.descent) * (turning ? 0 : .6));
    if (lw > .03) L.push(new PathLayer({ id: 'lines', data: lines, getPath: d => d.path, getColor: d => [...d.c, only && d.planet !== only ? 30 : 240], getWidth: d => d.w + (only === d.planet ? 1.4 : 0), widthUnits: 'pixels', opacity: lw, modelMatrix: M, pickable: W.fortune > .5 || close > .6 && W.descent < .5, updateTriggers: { getColor: only, getWidth: only } }));
    if (W.fortune > .02) { let q; if (chart) q = this.quills ??= this.field(chart.pos, chart.ut); else { if (!this.fieldNow || Math.abs(this.fieldNow.ut - ut) > .01 && performance.now() - this.fieldNow.t > 350) this.fieldNow = { ut, t: performance.now(), q: this.field(pos, ut) }; q = this.fieldNow.q; } L.push(new LineLayer({ id: 'quills', data: q, getSourcePosition: d => d.a, getTargetPosition: d => d.b, getColor: d => only && d.planet !== only ? [...d.c.slice(0, 3), 40] : d.c, getWidth: 3, widthUnits: 'pixels', opacity: W.fortune, modelMatrix: M, pickable: true, updateTriggers: { getColor: only } })); }
    const face = this.facing(), live = id => W.descent < .5 || byId[id].since <= year, pins = TRADITIONS.map(x => { const n = polar(x.lon, x.lat, 1), w = mul(M, n); return { kind: 'pin', id: x.id, t: x, base: n.map(v => v * R), p: n.map(v => v * (R + .75)), w: w.map(v => v * (R + .75)), front: w[0] * face[0] + w[1] * face[1] + w[2] * face[2], on: x.id === s.sel || s.concord?.includes(x.id), live: live(x.id) }; });
    L.push(new LineLayer({ id: 'posts', data: pins, getSourcePosition: d => d.base, getTargetPosition: d => d.p, getColor: d => d.live ? [255, 240, 205] : [120, 120, 190, 60], getWidth: 1.5, modelMatrix: M, updateTriggers: { getColor: pins.map(p => p.live).join() } }));
    glow('pin-glow', pins.filter(p => p.live).map((d, i) => ({ p: d.p, g: d.on ? 2.6 + Math.sin(t * 3) * .4 : 1.05 + Math.sin(t * 1.4 + i) * .12, gc: d.on ? [...RED, 255] : [...GILT, 190] })), .4 + close * .6, { modelMatrix: M });
    L.push(new ScatterplotLayer({ id: 'pins', data: pins, getPosition: d => d.p, getRadius: d => (d.on ? 7 : 4.4) * (.5 + close / 2), radiusUnits: 'pixels', billboard: true, getFillColor: d => !d.live ? [90, 90, 160, 120] : d.on ? RED : GILT, stroked: true, getLineColor: NIGHT, getLineWidth: 1.5, lineWidthUnits: 'pixels', modelMatrix: M, pickable: true, updateTriggers: { getRadius: [s.sel, close, s.concord], getFillColor: [s.sel, s.concord, pins.map(p => p.live).join()] } }));
    for (const [id, p, c] of [['born', s.place, RED], ['here', s.here, [98, 228, 196]]]) if (p) L.push(new ScatterplotLayer({ id, data: [{ kind: 'spot', what: id, p: polar(p.lon, p.lat, R + .12) }], getPosition: d => d.p, getRadius: 6, radiusUnits: 'pixels', billboard: true, getFillColor: [255, 255, 255], stroked: true, getLineColor: c, getLineWidth: 3, lineWidthUnits: 'pixels', modelMatrix: M, pickable: true }));

    // --- descent: who taught whom
    this.lineage ??= DESCENT.map(([a, b, y, text]) => ({ kind: 'descent', a, b, year: y, text, path: greatArc(byId[a], byId[b]) }));
    if (W.descent > .02) { const seen = this.lineage.filter(d => d.year <= year), hot = d => H === d || H?.kind === 'pin' && (H.id === d.a || H.id === d.b), any = H && seen.some(hot); L.push(new PathLayer({ id: 'lineage', data: seen, getPath: d => d.path, getColor: d => d.path.map((_, i) => [...mixc(GILT, [255, 130, 170], i / 40), any && !hot(d) ? 35 : 215]), getWidth: d => hot(d) ? 5 : 2.4, widthUnits: 'pixels', billboard: true, opacity: W.descent, modelMatrix: M, pickable: true, updateTriggers: { getColor: [H, seen.length], getWidth: H }, parameters: SOFT }));
      if (!this.calm) glow('lineage-pulse', seen.map((d, i) => { const k = mod(t * .16 + i * .37, 1); return { p: along(d.path, k), g: 1.5, gc: [255, 225, 150, 255 * Math.sin(k * Math.PI)] }; }), W.descent, { modelMatrix: M }); }
    if (s.concord?.length > 1) { const c = s.concord.map(i => byId[i]), a = c.flatMap((x, i) => c.slice(i + 1).map(y => ({ path: greatArc(x, y) }))); L.push(new PathLayer({ id: 'concord', data: a, getPath: d => d.path, getColor: RED, getWidth: 4, widthUnits: 'pixels', billboard: true, modelMatrix: M, parameters: SOFT })); glow('concord-pulse', a.map((d, i) => ({ p: along(d.path, mod(t * .5 + i * .3, 1)), g: 2.6, gc: [255, 200, 160, 255] })), 1, { modelMatrix: M }); }
    const wheel = turning && this.wheels(sel);
    if (wheel) { L.push(new PathLayer({ id: 'wheel', data: wheel.bands, getPath: d => d.path, getColor: d => d.c, getWidth: 1.02, widthUnits: 'common', billboard: true, modelMatrix: M, pickable: true, parameters: SOFT })); L.push(new PathLayer({ id: 'wheel-ticks', data: wheel.ticks, getPath: d => d.path, getColor: d => d.strong ? RED : [250, 204, 104], getWidth: d => d.strong ? 3 : 1.6, widthUnits: 'pixels', billboard: true, modelMatrix: M, parameters: SOFT })); text('wheel-text', wheel.labels, { getColor: d => d.c, getSize: d => d.now ? 16 : 12.5, modelMatrix: M, parameters: OVER }); }
    else if (close > .45 && W.fortune < .5) text('pin-text', this.uncrowd(pins.filter(p => p.live)), { getText: d => d.t.name, getSize: d => d.on ? 19 : 16, getPixelOffset: [0, -15], getColor: [255, 240, 214], fontFamily: DISPLAY, fontWeight: 500, background: true, getBackgroundColor: d => d.on ? [160, 34, 14, 245] : [18, 14, 72, 225], backgroundPadding: [7, 2, 7, 4], modelMatrix: M, pickable: true, parameters: OVER });

    // --- the threads of a séance
    if (s.seance) { const el = (performance.now() - s.seance) / 1000, T = pins.slice(0, Math.floor(el * .8) + 1).map((d, i) => { const n = Object.values(s.natal.pos), g = RINGS[d.t.ring].r, e = polar(n[i % n.length].lon + i * 2.1, 0, (g[0] + g[1]) / 2, tier(g[0])), k = smooth(Math.min(1, Math.max(0, el * .8 - i))); return { a: d.w, b: d.w.map((v, j) => v + (e[j] - v) * k), e, k, i }; });
      L.push(new LineLayer({ id: 'threads', data: T, getSourcePosition: d => d.a, getTargetPosition: d => d.b, getColor: d => [...mixc(GILT, [255, 120, 150], d.i / 30), 130 + 90 * Math.sin(t * 2 + d.i)], getWidth: 1.8, parameters: ADD })); glow('thread-heads', T.map(d => ({ p: d.k < 1 ? d.b : d.a.map((v, j) => v + (d.e[j] - v) * mod(t * .35 + d.i * .21, 1)), g: 4.5, gc: [255, 214, 130, 255] }))); }

    // --- life: the coil of years
    if (W.life > .02 && s.conv && s.natal) { const c = this.coil ??= this.helix(s.natal, s.conv), p = c.at(ut), inside = ut >= s.natal.ut && ut < s.natal.ut + 36525;
      L.push(new PathLayer({ id: 'decades', data: c.decades, getPath: d => d.path, getColor: [150, 150, 240, 80], getWidth: 1, widthUnits: 'pixels', opacity: W.life, parameters: SOFT })); L.push(new LineLayer({ id: 'spine', data: [c.spine], getSourcePosition: d => d[0], getTargetPosition: d => d[1], getColor: [250, 204, 104, 200], getWidth: 1.6, opacity: W.life, parameters: SOFT }));
      L.push(new PathLayer({ id: 'coil', data: [c], getPath: d => d.path, getColor: d => d.colors, getWidth: 2.6, widthUnits: 'pixels', jointRounded: true, billboard: true, opacity: W.life, parameters: ADD }));
      L.push(new ScatterplotLayer({ id: 'beads', data: c.beads, getPosition: d => d.p, getRadius: d => d.r, radiusUnits: 'common', radiusMinPixels: 2.5, billboard: true, getFillColor: d => d.e.ut < ut ? [255, 190, 170] : [150, 160, 255], opacity: W.life, pickable: true, updateTriggers: { getFillColor: Math.round(ut / 60) }, parameters: SOFT }));
      glow('peak-glow', c.peaks.map((d, i) => ({ p: d.p, g: 6 + d.s * 5 + Math.sin(t * 1.6 + i) * .7, gc: [255, 120, 60, 255] })), W.life); L.push(new ScatterplotLayer({ id: 'peaks', data: c.peaks, getPosition: d => d.p, getRadius: d => .7 + d.s * .7, radiusUnits: 'common', billboard: true, getFillColor: [255, 232, 180], opacity: W.life, pickable: true, parameters: SOFT }));
      text('peak-text', c.peaks, { getText: d => String(Math.floor(utYear(d.peak.ut))), getSize: 20, getPixelOffset: [0, -17], getColor: [255, 226, 160], fontFamily: DISPLAY, characterSet: CHARS, opacity: W.life, parameters: OVER }); text('decade-text', c.decades, { getSize: 14, getColor: [190, 190, 255], getPixelOffset: [-20, 0], opacity: W.life });
      if (inside) { glow('you', [{ p, g: 9 + Math.sin(t * 3), gc: [98, 228, 196, 255] }], W.life); L.push(new ScatterplotLayer({ id: 'you-dot', data: [{ p }], getPosition: d => d.p, getRadius: 5, radiusUnits: 'pixels', billboard: true, getFillColor: [255, 255, 255], opacity: W.life, parameters: OVER })); } }
    this.deck.setProps({ viewState: this.cam, layers: L });
  }
  spread(planets, px) { const vp = this.viewport(), out = {}, kept = []; if (!vp) return out;
    for (const d of planets.map(d => { const [x, y] = vp.project(d.p); return { d, x, y, w: d.name.length * 4.4 + 4 }; }).sort((a, b) => b.y - a.y)) { let top = d.y - d.d.s * px - 12; for (let k = 0; k < 6; k++) { const hit = kept.find(q => Math.abs(q.x - d.x) < q.w + d.w && Math.abs(q.top - top) < 17); if (!hit) break; top = hit.top - 17.5; } kept.push({ ...d, top }); out[d.d.name] = top - d.y; } return out; }
  uncrowd(pins) { const vp = this.viewport(), kept = []; if (!vp) return kept; for (const p of pins.filter(p => p.front > .28).sort((a, b) => b.on - a.on || b.front - a.front)) { const [x, y] = vp.project(p.w), w = p.t.name.length * 3.9 + 9; if (kept.every(k => Math.abs(k.x - x) > k.w + w || Math.abs(k.y - y) > 25)) kept.push({ ...p, x, y, w }); } return kept; }
}
const ZODIAC = new Set(['Ari', 'Tau', 'Gem', 'Cnc', 'Leo', 'Vir', 'Lib', 'Sco', 'Sgr', 'Cap', 'Aqr', 'Psc']);
export function prepareSky(j) {
  const FAR = 560, tint = bv => bv < 0 ? [190, 208, 255] : bv < .6 ? [255, 255, 255] : bv < 1.1 ? [255, 232, 190] : [255, 196, 150], segments = [];
  const points = j.stars.map(([l, b, m, bv]) => ({ p: polar(l, b, FAR), r: Math.max(.75, 4 - m * .62), c: [...tint(bv), Math.min(255, 300 - m * 34)] })), bright = j.stars.filter(s => s[2] < 2.6).map(([l, b, m, bv]) => ({ p: polar(l, b, FAR), g: 26 - m * 6, gc: [...tint(bv), 255] }));
  for (const [id, a] of j.lines) for (let i = 0; i + 3 < a.length; i += 2) segments.push({ a: polar(a[i], a[i + 1], FAR), b: polar(a[i + 2], a[i + 3], FAR), z: ZODIAC.has(id) }); return { points, segments, bright };
}
