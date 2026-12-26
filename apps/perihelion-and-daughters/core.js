// Time, places and planetary positions. `ut` is days since 2000-01-01 12:00 UT everywhere.
const A = globalThis.Astronomy;
export const D = Math.PI / 180, J2000 = 2451545;
export const mod = (a, n) => ((a % n) + n) % n;
export const wrap = a => mod(a + 180, 360) - 180;
export const PLANETS = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
export const UT_MIN = -1867300, UT_MAX = 1100000; // 3114 BCE to about 5011 CE

export const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
export const RULERS = ['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter'];

// ---------- calendars ----------
export function toJdn(y, m, d, julian = false) {
  const a = Math.floor((14 - m) / 12), Y = y + 4800 - a, M = m + 12 * a - 3;
  const base = d + Math.floor((153 * M + 2) / 5) + 365 * Y + Math.floor(Y / 4);
  return julian ? base - 32083 : base - Math.floor(Y / 100) + Math.floor(Y / 400) - 32045;
}
export function fromJdn(jdn, julian = jdn < 2299161) {
  let b = 0, c = jdn + 32082;
  if (!julian) { const a = jdn + 32044; b = Math.floor((4 * a + 3) / 146097); c = a - Math.floor(146097 * b / 4); }
  const d = Math.floor((4 * c + 3) / 1461), e = c - Math.floor(1461 * d / 4), m = Math.floor((5 * e + 2) / 153);
  return { d: e - Math.floor((153 * m + 2) / 5) + 1, m: m + 3 - 12 * Math.floor(m / 10), y: 100 * b + d - 4800 + Math.floor(m / 10), julian };
}
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const yearName = y => y > 0 ? String(y) : `${1 - y} BCE`;
export function dateName(jdn, short) {
  const c = fromJdn(jdn);
  return `${c.d} ${short ? MONTHS[c.m - 1].slice(0, 3) : MONTHS[c.m - 1]} ${yearName(c.y)}`;
}
export const utName = (ut, short) => dateName(Math.floor(ut + J2000 + .5), short);
export const utYear = ut => 2000 + ut / 365.2425;

const zoneFormats = new Map();
export function zoneOffset(tz, ut) { // hours east of Greenwich
  if (!zoneFormats.has(tz)) zoneFormats.set(tz, new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', era: 'short', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }));
  const ms = Math.floor((ut * 86400000 + 946728000000) / 1000) * 1000;
  const p = Object.fromEntries(zoneFormats.get(tz).formatToParts(new Date(ms)).map(x => [x.type, x.value]));
  const y = p.era.startsWith('B') ? 1 - p.year : +p.year;
  const jdn = toJdn(y, +p.month, +p.day);
  const local = (jdn - 2440587.5 - .5) * 86400000 + ((+p.hour * 60 + +p.minute) * 60 + +p.second) * 1000;
  return (local - ms) / 3600000;
}
export function localToUt(y, m, d, h, tz) {
  const naive = toJdn(y, m, d) - J2000 - .5 + h / 24;
  let ut = naive - zoneOffset(tz, naive) / 24;
  return naive - zoneOffset(tz, ut) / 24;
}

// ---------- sky ----------
export const time = ut => A.MakeTime(ut);
const T = ut => ut / 36525;
export const obliquity = ut => 23.4392911 - .0130042 * T(ut);
export const precession = ut => { const t = T(ut); return (5028.796195 * t + 1.1054348 * t * t) / 3600; };
export const lahiri = ut => 23.853 + precession(ut);
export const fagan = ut => 24.7403 + precession(ut);
export const gmst = ut => A.SiderealTime(time(ut)) * 15;
export const meanNode = ut => mod(125.04452 - 1934.136261 * T(ut) + .0020708 * T(ut) ** 2, 360);
export const plutoKnown = ut => ut > -730000 && ut < 730000;

export function body(name, ut) {
  if (name === 'Node') return { lon: meanNode(ut), lat: 0, dist: .00257 };
  const t = time(ut);
  if (name === 'Moon') { const e = A.EclipticGeoMoon(t); return { lon: e.lon, lat: e.lat, dist: e.dist }; }
  const v = A.GeoVector(name, t, true), e = A.Ecliptic(v);
  return { lon: e.elon, lat: e.elat, dist: v.Length() };
}
export const lon = (name, ut) => body(name, ut).lon;
export function trueNode(ut) {
  const t = time(ut), s = A.GeoMoonState(t), r = A.RotateState(A.Rotation_EQJ_ECT(t), s);
  const hx = r.y * r.vz - r.z * r.vy, hy = r.z * r.vx - r.x * r.vz;
  return mod(Math.atan2(hx, -hy) / D, 360);
}
export function equatorial(l, b, ut) {
  const e = obliquity(ut) * D, L = l * D, B = b * D;
  const x = Math.cos(B) * Math.cos(L), y = Math.cos(B) * Math.sin(L), z = Math.sin(B);
  const Y = y * Math.cos(e) - z * Math.sin(e), Z = y * Math.sin(e) + z * Math.cos(e);
  return { ra: mod(Math.atan2(Y, x) / D, 360), dec: Math.asin(Z) / D };
}
export function angles(ut, lat, lng) {
  const th = mod(gmst(ut) + lng, 360) * D, e = obliquity(ut) * D, p = Math.max(-89.9, Math.min(89.9, lat)) * D;
  const mc = mod(Math.atan2(Math.sin(th), Math.cos(th) * Math.cos(e)) / D, 360);
  let asc = mod(Math.atan2(Math.cos(th), -(Math.sin(th) * Math.cos(e) + Math.tan(p) * Math.sin(e))) / D, 360);
  if (Math.abs(lat) > 66 && mod(asc - mc, 360) > 180) asc = mod(asc + 180, 360);
  return { asc, mc };
}
export function altitude(ra, dec, lat, lng, g) {
  const h = (g + lng - ra) * D;
  return Math.asin(Math.sin(lat * D) * Math.sin(dec * D) + Math.cos(lat * D) * Math.cos(dec * D) * Math.cos(h)) / D;
}

// A place and an instant, with everything the traditions ask for computed on demand.
export class Moment {
  constructor(ut, place, timeKnown = true) {
    this.ut = ut; this.place = place; this.timeKnown = timeKnown; this.cache = {};
    const off = zoneOffset(place.tz, ut), loc = ut + J2000 + .5 + off / 24;
    this.jdn = Math.floor(loc + 1e-9); this.hour = (loc - this.jdn) * 24; this.offset = off;
    Object.assign(this, fromJdn(this.jdn)); // y, m, d
    this.dow = mod(this.jdn + 1, 7); // 0 = Sunday
    this.greg = fromJdn(this.jdn, false);
  }
  once(k, f) { return k in this.cache ? this.cache[k] : (this.cache[k] = f()); }
  get pos() { return this.once('pos', () => Object.fromEntries(PLANETS.filter(p => p !== 'Pluto' || plutoKnown(this.ut)).map(p => [p, body(p, this.ut)]))); }
  get ang() { return this.once('ang', () => angles(this.ut, this.place.lat, this.place.lon)); }
  sid(p) { return mod(this.pos[p].lon - lahiri(this.ut), 360); }
  get day() { // Sun above the horizon
    return this.once('day', () => { const s = this.pos.Sun, q = equatorial(s.lon, s.lat, this.ut); return altitude(q.ra, q.dec, this.place.lat, this.place.lon, gmst(this.ut)) > -.833; });
  }
  get age() { return mod(this.pos.Moon.lon - this.pos.Sun.lon, 360); } // Moon phase angle
  get newMoon() { return this.once('nm', () => {
    let t = this.ut - this.age / 12.19; for (let i = 0; i < 5; i++) t -= wrap(lon('Moon', t) - lon('Sun', t)) / 12.19;
    return t > this.ut ? A.SearchMoonPhase(0, time(this.ut - 31), 5)?.ut ?? t - 29.53 : t;
  }); }
  get nightsSinceNewMoon() { return this.jdn - Math.floor(this.newMoon + J2000 + .5 + this.offset / 24); }
  get sun() { return this.once('sun', () => { // previous and next sunrise / sunset
    try {
      const o = new A.Observer(this.place.lat, this.place.lon, 0), f = (dir, from) => A.SearchRiseSet('Sun', o, dir, time(from), 1.2)?.ut;
      const last = dir => { let t = f(dir, this.ut - 1.1), n; while (t && (n = f(dir, t + .01)) && n <= this.ut) t = n; return t <= this.ut ? t : null; };
      const a = { rise: last(1), set: last(-1), nextRise: f(1, this.ut), nextSet: f(-1, this.ut) };
      return Object.values(a).every(Boolean) ? a : null;
    } catch { return null; }
  }); }
  get planetaryHour() { return this.once('ph', () => {
    const s = this.sun; if (!s) return null;
    const chaldean = ['Saturn', 'Jupiter', 'Mars', 'Sun', 'Venus', 'Mercury', 'Moon'], days = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
    const daytime = s.rise > s.set;
    const n = daytime ? Math.floor((this.ut - s.rise) / (s.nextSet - s.rise) * 12) : 12 + Math.floor((this.ut - s.set) / (s.nextRise - s.set) * 12);
    const dow = mod(Math.floor(s.rise + J2000 + .5 + this.offset / 24) + 1, 7);
    return { day: days[dow], hour: chaldean[mod(chaldean.indexOf(days[dow]) + n, 7)], n: n % 12 + 1, daytime };
  }); }
}

const calFormats = {};
export function intlDate(calendar, m, tz = 'UTC') { // civil date rendered in another calendar
  const f = calFormats[calendar] ??= new Intl.DateTimeFormat(`en-u-ca-${calendar}`, { timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric' });
  const g = calFormats[calendar + 'n'] ??= new Intl.DateTimeFormat(`en-u-ca-${calendar}`, { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' });
  const date = new Date((m.jdn - 2440588) * 86400000 + 43200000);
  const p = Object.fromEntries(f.formatToParts(date).map(x => [x.type, x.value])), q = Object.fromEntries(g.formatToParts(date).map(x => [x.type, x.value]));
  return { year: parseInt(p.relatedYear ?? p.year), month: parseInt(q.month), leap: /bis/.test(q.month), monthName: p.month, day: parseInt(p.day) };
}
export const lunar = m => m.once('lunar', () => intlDate('chinese', m));
export const degree = l => `${Math.floor(mod(l, 30))}°${String(Math.floor(mod(l, 1) * 60)).padStart(2, '0')}′ ${SIGNS[Math.floor(mod(l, 360) / 30)]}`;
export const ordinal = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
