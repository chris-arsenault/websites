// The Earth, lit from within: blue seas over a seven-coloured lotus, and every planet's seal where it stands overhead.
const { SimpleMeshLayer } = globalThis.deck, BEINGS = 10, V4 = 'vec4<f32>';
const each = f => Array.from({ length: BEINGS }, (_, i) => f(i)).join('\n');
const soul = {
  name: 'soul',
  fs: `layout(std140) uniform soulUniforms { vec4 cam; vec4 mood; ${each(i => `vec4 b${i}; vec4 c${i};`)} } soul;
const float PI = 3.14159265;
float soul_hash(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float soul_noise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(soul_hash(i), soul_hash(i + vec3(1,0,0)), f.x), mix(soul_hash(i + vec3(0,1,0)), soul_hash(i + vec3(1,1,0)), f.x), f.y), mix(mix(soul_hash(i + vec3(0,0,1)), soul_hash(i + vec3(1,0,1)), f.x), mix(soul_hash(i + vec3(0,1,1)), soul_hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
float soul_cloud(vec3 p) { return soul_noise(p) * .64 + soul_noise(p * 2.7) * .36; }
vec3 soul_chakra(float k) { // root at the south pole, crown at the north
  k = clamp(k, 0., 1.) * 6.; vec3 c = mix(vec3(1.,.16,.2), vec3(1.,.48,.12), clamp(k, 0., 1.)); c = mix(c, vec3(1.,.83,.25), clamp(k - 1., 0., 1.)); c = mix(c, vec3(.3,.9,.5), clamp(k - 2., 0., 1.)); c = mix(c, vec3(.2,.72,1.), clamp(k - 3., 0., 1.)); c = mix(c, vec3(.42,.36,1.), clamp(k - 4., 0., 1.)); return mix(c, vec3(.85,.45,1.), clamp(k - 5., 0., 1.)); }
float soul_line(float x, float w) { float a = fwidth(x) + 1e-5; return 1. - smoothstep(w, w + a * 1.6, abs(x)); }
float soul_lotus(float r, float a, float petals) { float p = abs(cos(a * petals * .5)); return max(soul_line(r - (.6 + .34 * pow(p, .7)), .012), soul_line(r - (.3 + .22 * pow(abs(sin(a * petals * .5)), .7)), .01)); }
vec3 soul_seal(vec3 n, vec3 v, vec4 b, vec4 c, float sea) { // a lotus beneath the planet, a ripple leaving it, and the planet's light on the water
  if (b.w < .001) return vec3(0.); vec3 q = b.xyz, col = c.rgb, o = vec3(0.); float near = dot(n, q), glint = dot(n, normalize(q + v)); if (sea > 0. && glint > .97) o += col * pow(glint, 220.) * sea * 1.1;
  if (near < 1. - 2.42 * b.w * b.w) return o; float d = acos(clamp(near, -1., 1.)) / b.w, petals = floor(c.a), t = soul.mood.x; vec3 u = normalize(cross(vec3(0., 0., 1.), q)), w = cross(q, u); float a = atan(dot(n, w), dot(n, u)) + t * .06, wave = fract(t * .11 + petals * .137);
  o += col * (soul_lotus(d, a, petals) * .85 + soul_line(d - 1., .012) * .8 + exp(-d * d * 5.) * .55 + exp(-d * d * 1.1) * .16) * step(d, 1.6); o += col * soul_line(d - 1. - wave * 1.1, .008) * (1. - wave) * .6; return o; }
vec3 soul_earth(sampler2D map, vec2 uv) {
  float lon = uv.x * 2. * PI - PI, lat = PI * .5 - uv.y * PI, t = soul.mood.x, close = soul.mood.y, rich = soul.mood.z; vec3 n = vec3(cos(lat) * cos(lon), cos(lat) * sin(lon), sin(lat)), v = normalize(soul.cam.xyz - n * 10.);
  float s = texture(map, vec2(uv.x, clamp(uv.y * .5, .0004, .4996))).r - .5, aa = max(fwidth(s) * .8, .012), land = smoothstep(-aa, aa, s), sea = 1. - land, off = pow(clamp(abs(s) * 2., 0., 1.), 1.667), edge = texture(map, vec2(uv.x, clamp(.5 + uv.y * .5, .5004, .9996))).r;
  float face = max(dot(n, v), 0.), day = smoothstep(-.35, .45, dot(n, soul.b0.xyz)), shine = mix(.72, 1.06, day);
  // the sea, deep blue and paling to the shore
  float drift = land < 1. ? soul_noise(n * 5. + vec3(0., 0., t * .03)) : .5; vec3 water = mix(vec3(.07, .50, .93), vec3(.02, .15, .56), smoothstep(0., .8, off)); water = mix(water, vec3(.04, .27, .78), drift * .55);
  water += vec3(.25, .65, 1.) * pow(.5 + .5 * sin(off * 26. - t * .9 + drift * 5.), 8.) * exp(-off * 3.6) * .28;
  // the soul: a sphere within, seen through the water
  vec3 o = n * 10.; float b = dot(o, -v), k = b * b - (100. - 42.25); float inner = 0.; vec3 within = vec3(0.);
  if (k > 0. && land < 1.) { vec3 q = normalize(o - v * (b * -1. - sqrt(k))); float h = asin(clamp(q.z, -1., 1.)) / PI + .5, a = atan(q.y, q.x) + t * .05, band = fract(h * 7.), row = floor(h * 7.), pet = 8. + 4. * min(row, 6. - row), arch = abs(cos(a * pet * .5 + mod(row, 2.) * 1.5708)); arch = pow(arch, .75); inner = smoothstep(.12, .0, abs(band - .1 - .8 * arch)) + smoothstep(.09, 0., abs(band - .1 - .45 * arch)) * .6 + smoothstep(.1 + .8 * arch, 0., band) * .3; within = soul_chakra((row + .5) / 7.) * inner * smoothstep(0., 24., k); }
  float breath = .86 + .14 * sin(t * .8); vec3 heart = soul_chakra(n.z * .5 + .5); water = mix(water, water * .8 + within * .85, min(1., inner) * breath * rich) + heart * pow(face, 3.) * .1 * breath * rich;
  // the land, pale and solid, with the light rising in it
  float ridge = land > 0. ? soul_cloud(n * 14.) : .5; vec3 ground = mix(vec3(.93, .76, .47), vec3(1., .92, .72), ridge * 1.1); ground = mix(ground, vec3(.98, .97, 1.), smoothstep(1.08, 1.3, abs(lat) + ridge * .16)); ground = mix(ground, ground * .55 + heart * .5, .24 * breath); ground *= 1. - .34 * edge * smoothstep(.05, .5, close + .2);
  vec3 col = mix(water, ground, land) * shine; col = mix(col, vec3(.05, .04, .26), (1. - smoothstep(0., aa * 2.2, abs(s))) * .55); col += vec3(.45, .85, 1.) * exp(-off * 16.) * sea * .3;
  vec3 seals = vec3(0.); ${each(i => `seals += soul_seal(n, v, soul.b${i}, soul.c${i}, sea);`)}
  seals = min(seals, vec3(1.)) * rich; col = mix(col + seals * .8, mix(col, col * (.45 + seals), min(1., max(seals.r, max(seals.g, seals.b)) * 1.1)), land);
  float rim = pow(1. - face, 3.2); return col + mix(vec3(.25, .55, 1.), heart, .45) * rim * .85; }`,
  uniformTypes: Object.fromEntries([['cam', V4], ['mood', V4], ...Array.from({ length: BEINGS }, (_, i) => [[`b${i}`, V4], [`c${i}`, V4]]).flat()]),
};
export class EarthLayer extends SimpleMeshLayer {
  getShaders() { const s = super.getShaders(); return { ...s, modules: [...s.modules, soul], fs: s.fs.replace('vec4 color = simpleMesh.hasTexture ? texture(sampler, vTexCoord) : vColor;', 'vec4 color = vec4(soul_earth(sampler, vTexCoord), 1.);') }; }
  draw(o) { this.state.model?.shaderInputs.setProps({ soul: this.props.soul }); super.draw(o); }
}
EarthLayer.layerName = 'EarthLayer'; EarthLayer.defaultProps = { soul: { type: 'object', value: {}, compare: false } };

export const PETALS = { Sun: 12, Moon: 16, Mercury: 8, Venus: 5, Mars: 10, Jupiter: 4, Saturn: 6, Uranus: 7, Neptune: 9, Pluto: 3 };
const SPAN = { Sun: .3, Moon: .25, Jupiter: .21, Venus: .19, Saturn: .19 };
export function soulOf({ cam, t, close, rich, beings }) { // everything in the Earth's own frame
  const u = { cam: [...cam, 1], mood: [t, close, rich, 0] };
  for (let i = 0; i < BEINGS; i++) { const b = beings[i]; u[`b${i}`] = b ? [...b.at, SPAN[b.name] ?? .16] : [0, 0, 1, 0]; u[`c${i}`] = b ? [...b.c.map(v => v / 255), PETALS[b.name] + .5] : [0, 0, 0, 0]; } return u;
}
export function mandala() { // the seven rings of petals that stand open behind the Earth
  const c = document.createElement('canvas'), S = c.width = c.height = 1024, g = c.getContext('2d'), hue = ['#ff5a52', '#ff9a3c', '#ffd84d', '#5fe08a', '#4fc3ff', '#7d74ff', '#d98bff']; g.translate(S / 2, S / 2); g.lineJoin = 'round';
  hue.forEach((h, k) => { const n = [8, 12, 12, 16, 16, 24, 24][k], r0 = 250 + k * 26, r1 = r0 + 62, w = Math.PI / n; g.strokeStyle = h; g.globalAlpha = .95 - k * .1; g.lineWidth = 2.6; g.shadowColor = h; g.shadowBlur = 12;
    for (let i = 0; i < n; i++) { g.save(); g.rotate((i + k % 2 * .5) * 2 * w); g.beginPath(); g.moveTo(r0 * Math.cos(w), -r0 * Math.sin(w)); g.bezierCurveTo(r0 + 34, -r0 * Math.sin(w) * 1.05, r1 - 14, -r0 * w * .34, r1, 0); g.bezierCurveTo(r1 - 14, r0 * w * .34, r0 + 34, r0 * Math.sin(w) * 1.05, r0 * Math.cos(w), r0 * Math.sin(w)); g.stroke(); g.restore(); } });
  return c.toDataURL();
}
