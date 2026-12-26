// Finds the dates each tradition singles out in one life, then looks for the months where they pile up.
import { mod, wrap, lon, body, lahiri, meanNode, time, toJdn, J2000, SIGNS, RULERS, angles, plutoKnown, equatorial, gmst, altitude, Moment, ordinal } from './core.js';
import { DASHA, DASHA_TEXT, ANIMALS, STEMS, pillars, chineseYear, tibetanYear, lots, sexagenary } from './traditions.js';
const A = globalThis.Astronomy, YEAR = 365.2425, signOf = l => Math.floor(mod(l, 360) / 30);
export const LIFE = 100;

function track(name, a, b, step) { const n = Math.ceil((b - a) / step) + 1, v = new Float64Array(n); for (let i = 0; i < n; i++) v[i] = lon(name, a + i * step); return { name, a, step, v }; }
function hits(tr, target) { // every exact pass of a slow planet over a degree
  const out = [];
  for (let i = 1; i < tr.v.length; i++) {
    const p = wrap(tr.v[i - 1] - target), q = wrap(tr.v[i] - target);
    if (p * q <= 0 && Math.abs(p - q) < 60) {
      let lo = tr.a + (i - 1) * tr.step, hi = lo + tr.step, fl = p;
      for (let k = 0; k < 9; k++) { const c = lo + (hi - lo) / 2, f = wrap(lon(tr.name, c) - target); if (f * fl > 0) { lo = c; fl = f; } else hi = c; }
      out.push((lo + hi) / 2);
    }
  }
  const groups = []; out.forEach(t => { const g = groups.at(-1); g && t - g.at(-1) < 420 ? g.push(t) : groups.push([t]); });
  return groups;
}
const idle = () => new Promise(r => setTimeout(r));
const jan = (y, m = 1, d = 1) => toJdn(y, m, d) - J2000;
const lunarNewYear = new Map();
function newYear(y) { // civil date of the lunar new year in Gregorian year y
  if (!lunarNewYear.has(y)) { // the second new Moon after the winter solstice, or the third if a month is skipped
    const pl = { lat: 35, lon: 120, tz: 'Asia/Shanghai' }; let r = jan(y, 2, 5);
    for (let u = jan(y, 1, 20); u < jan(y, 2, 23); u++) { const f = new Intl.DateTimeFormat('en-u-ca-chinese', { timeZone: 'UTC', month: 'numeric', day: 'numeric' }).formatToParts(new Date((u + J2000 - 2440588) * 86400000 + 43200000)); const p = Object.fromEntries(f.map(x => [x.type, x.value])); if (p.month === '1' && p.day === '1') { r = u; break; } }
    lunarNewYear.set(y, r);
  }
  return lunarNewYear.get(y);
}

export async function findMoments(m, { sex } = {}) {
  const E = [], add = (ut, tid, title, text, w, extra = {}) => { if (ut > m.ut + 1 && ut < m.ut + LIFE * YEAR) E.push({ ut, tid, title, text, w, ...extra }); };
  const age = n => m.ut + n * YEAR, end = m.ut + (LIFE + 1) * YEAR, N = m.pos;
  const T = {};
  for (const [p, s] of [['Jupiter', 12], ['Saturn', 12], ['Uranus', 20], ['Neptune', 24], ['Pluto', 28]]) { if (p === 'Pluto' && !(plutoKnown(m.ut) && plutoKnown(end))) continue; T[p] = track(p, m.ut + 200, end, s); await idle(); }

  // --- Western returns and transits
  const transit = (p, deg, target, title, text, w, tid = 'modern') => T[p] && hits(T[p], mod(target + deg, 360)).filter(g => deg || target !== N[p]?.lon || g[0] > m.ut + 550).forEach((g, i) => add(g[Math.floor(g.length / 2)], tid, title(i), text(i) + (g.length > 1 ? ` Exact ${g.length} times.` : ''), w, { passes: g, look: p }));
  transit('Saturn', 0, N.Saturn.lon, i => `${ordinal(i + 1)} Saturn return`, i => ['Saturn is back where it was at your birth for the first time. The end of borrowed adulthood and the start of your own.', 'Saturn closes its second lap. Harvest: what the last thirty years were for.', 'A third Saturn return. Few see it; read as wisdom and release.'][i] ?? '', 10);
  transit('Saturn', 180, N.Saturn.lon, () => 'Saturn opposite its birth place', () => 'The halfway point of a Saturn cycle. A test of what was started fourteen years ago.', 5);
  transit('Uranus', 180, N.Uranus.lon, () => 'Uranus opposition', () => 'Whatever was postponed now breaks the door.', 9);
  transit('Uranus', 0, N.Uranus.lon, () => 'Uranus return', () => 'Uranus finishes its 84-year lap. A second, freer birth.', 10);
  transit('Neptune', 90, N.Neptune.lon, () => 'Neptune square', () => 'Certainties blur. Disillusion that makes room for something truer.', 6);
  transit('Neptune', 180, N.Neptune.lon, () => 'Neptune opposition', () => 'Half of Neptune’s 165-year orbit. Loosening and forgiveness.', 7);
  if (N.Pluto) transit('Pluto', 90, N.Pluto.lon, () => 'Pluto square', () => 'A reckoning with power. Something is taken so that something can be held.', 7);
  transit('Jupiter', 0, N.Jupiter.lon, i => `${ordinal(i + 1)} Jupiter return`, () => 'A twelve-year cycle of growth begins again.', 4);
  const points = [['Sun', N.Sun.lon, 'your sense of self'], ['Moon', N.Moon.lon, 'home and feeling'], ...(m.timeKnown ? [['Ascendant', m.ang.asc, 'body and direction'], ['Midheaven', m.ang.mc, 'work and standing']] : [])];
  for (const [n, l, what] of points) for (const [p, verb, w] of [['Pluto', 'remakes', 9], ['Neptune', 'dissolves', 7], ['Uranus', 'overturns', 8], ['Saturn', 'tests', 5]]) transit(p, 0, l, () => `${p} meets your ${n}`, () => `${p} ${verb} ${what}.`, w);
  await idle();
  const nodeRate = -1934.136261 / 36525; for (let k = 1; k < 6; k++) add(m.ut + k * 360 / -nodeRate, 'modern', `${ordinal(k)} nodal return`, 'The Moon’s nodes come back to their birth degree after 18.6 years. A return to the main road.', 5);

  // --- secondary progressions: one day of sky for one year of life
  const prog = a => m.ut + a, pf = (n, a) => lon(n, prog(a)); let ph = mod(pf('Moon', 0) - pf('Sun', 0), 360), ss = signOf(pf('Sun', 0)), turns = 0;
  for (let a = .1; a < LIFE; a += .1) {
    const s = pf('Sun', a), l = pf('Moon', a), q = mod(l - s, 360);
    if (q < ph - 180) add(age(a), 'modern', 'Progressed new Moon', 'In the progressed chart, where a day stands for a year, a thirty-year chapter closes and a new one opens in the dark.', 8);
    if (ph < 180 && q >= 180) add(age(a), 'modern', 'Progressed full Moon', 'The chapter begun at the last progressed new Moon reaches full light.', 7);
    if (signOf(s) !== ss) { ss = signOf(s); add(age(a), 'modern', `Progressed Sun enters ${SIGNS[ss]}`, `The slow inner Sun changes sign, which it does about three times in a life.`, 6); }
    ph = q;
  }
  await idle();

  // --- eclipses touching the birth chart
  const near = (l, orb) => points.map(([n, x]) => [n, Math.min(Math.abs(wrap(l - x)), Math.abs(wrap(l - x + 180)))]).filter(x => x[1] < orb).sort((a, b) => a[1] - b[1])[0];
  let e = A.SearchGlobalSolarEclipse(time(m.ut)); for (let i = 0; e.peak.ut < end && i < 280; i++) { const n = near(lon('Sun', e.peak.ut), 1.2); if (n) add(e.peak.ut, 'babylon', `Solar eclipse on your ${n[0]}`, `${e.kind === 'annular' ? 'An' : 'A'} ${e.kind} eclipse within ${n[1].toFixed(1)}° of your birth ${n[0]}. Eclipses were the loudest omens of the ancient world.`, e.kind === 'partial' ? 4 : 6, { look: 'Sun' }); e = A.NextGlobalSolarEclipse(e.peak); if (i % 60 === 59) await idle(); }
  let u = A.SearchLunarEclipse(time(m.ut)); for (let i = 0; u.peak.ut < end && i < 280; i++) { const n = u.kind === 'total' && near(lon('Moon', u.peak.ut), 1); if (n) add(u.peak.ut, 'babylon', `Lunar eclipse on your ${n[0]}`, `A total eclipse of the Moon within ${n[1].toFixed(1)}° of your birth ${n[0]}.`, 5, { look: 'Moon' }); u = A.NextLunarEclipse(u.peak); }
  await idle();

  // --- Hellenistic: zodiacal releasing from Spirit
  if (m.timeKnown) {
    const Y = [15, 8, 20, 25, 19, 20, 8, 15, 12, 27, 30, 12], L = lots(m); let s = signOf(L.spirit); if (s === signOf(L.fortune)) s = (s + 1) % 12;
    const f = signOf(L.fortune);
    for (let t = m.ut, g = 0; t < end && g < 12; g++) {
      const len = Y[s] * 360, peak = [0, 9].includes(mod(s - f, 12));
      if (g) add(t, 'hellenistic', `New chapter of Spirit: ${SIGNS[s]}`, `Zodiacal releasing hands your life’s work to ${RULERS[s]} for ${Y[s]} years.${peak ? ' This sign is prominent from Fortune, and Valens names it a peak.' : ''}`, peak ? 10 : 8);
      let q = s, x = t, k = 0, loosed = false; while (x < t + len) { if (k === 12 && !loosed) { q = (s + 6) % 12; loosed = true; add(x, 'hellenistic', 'Loosing of the bond', `Halfway through the ${SIGNS[s]} chapter the count jumps to the opposite sign, ${SIGNS[q]}. What was fastened comes undone, and the road turns.`, 8); } x += Y[q] * 30; q = (q + 1) % 12; k++; }
      t += len; s = (s + 1) % 12;
    }
    // --- Persian firdaria
    const day = [['Sun', 10], ['Venus', 8], ['Mercury', 13], ['Moon', 9], ['Saturn', 11], ['Jupiter', 12], ['Mars', 7]], order = [...(m.day ? day : [...day.slice(3), ...day.slice(0, 3)]), ['the North Node', 3], ['the South Node', 2]]; let a = 0;
    for (const [p, n] of [...order, ...order]) { if (a) add(age(a), 'persian', `${p[0].toUpperCase() + p.slice(1)} takes charge`, `${n} years under one ruler, called a firdar, in the Persian sequence.`, 5); a += n; }
  }

  // --- Jyotish: dashas and sade sati
  const ml = m.sid('Moon') / (40 / 3), first = Math.floor(ml) % 9; let t = m.ut + (1 - ml % 1) * DASHA[first][1] * 365.25;
  for (let i = 1; t < end; i++) { const [p, n] = DASHA[(first + i) % 9]; add(t, 'jyotish', `The years of ${p} begin`, `${n} years coloured by ${DASHA_TEXT[p]}. In India this is the ${p} mahadasha.`, 8); t += n * 365.25; }
  const ms = signOf(m.sid('Moon')), S = T.Saturn; let on = null, last = -1e9; const spans = [];
  for (let i = 0; i < S.v.length; i++) { const ut = S.a + i * S.step, d = mod(signOf(S.v[i] - lahiri(ut)) - ms + 1, 12); if (d < 3) { if (!on || ut - last > 400) spans.push(on = [ut, ut]); on[1] = last = ut; } }
  spans.forEach(([a, b], i) => { if (a > S.a + 1) add(a, 'jyotish', 'Saturn’s long test begins', 'Sade Sati. Saturn enters the sign before your Moon and stays near it for about seven and a half years. He takes what is loose and teaches with what is left.', 7, { look: 'Saturn' }); add(b, 'jyotish', 'Saturn’s long test ends', 'Sade Sati is over. Saturn finally clears your Moon. The weight lifts.', 6, { look: 'Saturn' }); });

  // --- East Asian cycles
  const c = chineseYear(m), y0 = sexagenary(c.i), lunarY = m.jdn - J2000 >= newYear(m.greg.y) ? m.greg.y : m.greg.y - 1, animal = ANIMALS[c.branch];
  for (let n = 1; n <= LIFE; n++) {
    const s = newYear(lunarY + n), stop = newYear(lunarY + n + 1);
    if (n === 60) add(s, 'bazi', 'Sixty-year cycle completes', `The exact stem and branch of your birth year return. Called huánjiǎ in China, hwangap in Korea and kanreki in Japan, and celebrated as a rebirth.`, 9, { end: stop });
    else if (n % 12 === 0) add(s, 'bazi', `Your own year, the ${animal}`, 'Běnmìng nián. Offending the Grand Duke Jupiter by sharing his seat; people wear red for protection.', 4, { end: stop });
    else if (n % 12 === 6) add(s, 'bazi', `Year of the ${ANIMALS[(c.branch + 6) % 12]} clashes with yours`, 'The branch directly opposite your birth year. Movement, breakage and relocation.', 3, { end: stop });
    if (mod(c.branch + n, 12) === mod([2, 11, 8, 5][c.branch % 4], 12)) add(s, 'korean', 'Samjae begins', 'Three calamity years enter together for everyone in your group of animal signs.', 3, { end: newYear(lunarY + n + 3) });
  }
  const yaku = { male: [25, 42, 61], female: [19, 33, 37] }[sex]; yaku?.forEach(a => add(jan(m.greg.y + a - 1), 'ninestar', `Yakudoshi, age ${a} by East Asian count`, a === 42 || a === 33 ? 'The great calamity year. Shrines hold purification rites for it.' : 'An unlucky year, met with a visit to the shrine.', a === 42 || a === 33 ? 6 : 4, { end: jan(m.greg.y + a) }));
  if (sex) {
    const p = pillars(m), fwd = (p.year.stem % 2 === 0) === (sex === 'male'), base = Math.floor(mod(N.Sun.lon - 315, 360) / 30) * 30 + 315;
    const from = fwd ? m.ut : m.ut - 33, edge = A.SearchSunLongitude(mod(base + (fwd ? 30 : 0), 360), time(from), 40)?.ut, startAge = Math.abs(edge - m.ut) / 3;
    for (let i = 0; i < 10; i++) { const st = mod(p.month.stem + (fwd ? i + 1 : -i - 1), 10), br = mod(p.month.branch + (fwd ? i + 1 : -i - 1), 12); add(age(startAge + i * 10), 'bazi', `Luck pillar: ${STEMS[st]} ${ANIMALS[br]}`, `A new ten-year pillar of ${['wood', 'fire', 'earth', 'metal', 'water'][st >> 1]} over the ${ANIMALS[br]}.`, 6); }
  }

  // --- Mesoamerica: the 52-year Calendar Round
  add(m.ut + 18980, 'maya', 'Calendar Round completes', 'After 52 years the 260-day and 365-day calendars line up exactly as at your birth. The Maya count it as becoming an elder, and the Aztecs lit a new fire for the whole world.', 10);
  for (let k = 1; k < 5; k++) add(m.ut + 7200 * k, 'maya', `${ordinal(k)} k’atun of life`, `You are ${(7200 * k).toLocaleString('en-US')} days old, a full k’atun in the Long Count.`, 3);
  E.sort((a, b) => a.ut - b.ut);
  return E;
}

// Convergence: each event casts a hump about five months wide. Different traditions agreeing counts for more than one repeating itself.
export function converge(E, from, spanYears = LIFE) {
  const step = 10, n = Math.ceil(spanYears * YEAR / step), curve = new Float32Array(n), S = 75;
  for (let i = 0; i < n; i++) {
    const t = from + i * step, by = {};
    for (const e of E) {
      let v = 0; for (const p of e.passes ?? [e.ut]) { const d = (t - p) / S; if (Math.abs(d) < 4) v = Math.max(v, e.w * Math.exp(-d * d / 2)); }
      if (e.end && t > e.ut && t < e.end) v = Math.max(v, e.w * .45);
      if (v > .2) by[e.tid] = Math.max(by[e.tid] ?? 0, v) + Math.min(by[e.tid] ?? 0, v) * .3;
    }
    const vs = Object.values(by); curve[i] = vs.reduce((a, b) => a + b, 0) * (1 + .2 * Math.max(0, vs.filter(v => v > 1.5).length - 1));
  }
  const order = [...curve.keys()].sort((a, b) => curve[b] - curve[a]), peaks = [];
  for (const i of order) {
    if (peaks.length >= 12 || curve[i] < 6) break;
    if (peaks.some(p => Math.abs(p.i - i) * step < 600)) continue;
    const ut = from + i * step, near = E.filter(e => (e.passes ?? [e.ut]).some(p => Math.abs(p - ut) < 200) || (e.end && e.ut < ut + 60 && e.end > ut - 60)).sort((a, b) => b.w - a.w);
    if (near.length) peaks.push({ i, ut, score: curve[i], events: near, traditions: new Set(near.map(e => e.tid)).size });
  }
  return { curve, step, from, events: E, peaks, max: Math.max(...curve, 1) };
}

// ---------- places ----------
export function lineOffsets(m, lat, lng) { // how far each planetary line is from a place, in degrees
  const g = gmst(m.ut), out = [];
  for (const [p, q] of Object.entries(m.once('eq', () => Object.fromEntries(Object.entries(m.pos).map(([k, v]) => [k, equatorial(v.lon, v.lat, m.ut)]))))) {
    const h = wrap(g + lng - q.ra), alt = altitude(q.ra, q.dec, lat, lng, g), cos = Math.cos(lat * Math.PI / 180);
    out.push({ planet: p, angle: h < 0 ? 'rising' : 'setting', off: Math.abs(alt) }, { planet: p, angle: 'overhead', off: Math.abs(h) * cos }, { planet: p, angle: 'underfoot', off: (180 - Math.abs(h)) * cos });
  }
  return out.sort((a, b) => a.off - b.off);
}
export const THEMES = [
  ['Love', 'Venus', 'setting', 'Venus was setting here at your birth. The place where partners find you.'], ['Career', 'Sun', 'overhead', 'The Sun stood highest here. Visibility and recognition.'], ['Home', 'Moon', 'underfoot', 'The Moon was beneath your feet. Belonging.'],
  ['Luck', 'Jupiter', 'rising', 'Jupiter was coming up. Confidence and open doors.'], ['Reinvention', 'Uranus', 'rising', 'Uranus was coming up. Freedom, sudden and unstable.'], ['Study', 'Mercury', 'overhead', 'Mercury stood highest. Writing, teaching and trade.'], ['Hard lessons', 'Saturn', 'overhead', 'Saturn stood highest. Heavy duty and slow reward.']];

// ---------- famous skies ----------
export const FAMOUS = [
  [[-3113, 8, 11], 12, 'The Maya count begins', 'Day zero of the Long Count, 4 Ajaw 8 Kumk’u.', 'maya'],
  [[-746, 2, 26, 1], 10, 'Era of Nabonassar', 'Babylonian sky records become continuous enough that Ptolemy starts his tables here.', 'babylon'],
  [[-6, 5, 29], 0, 'Triple conjunction in Pisces', 'Jupiter meets Saturn three times in one year. The magi would not have missed it.', 'persian'],
  [[762, 7, 30, 1], 11, 'Baghdad is founded', 'Astrologers led by Nawbakht choose the hour, with Jupiter rising.', 'persian'],
  [[1186, 9, 16, 1], 4, 'The Toledo letter', 'All the visible planets crowd into Libra, and John of Toledo warns kings to seal their windows.', 'persian'],
  [[1524, 2, 20, 1], 12, 'The waters of 1524', 'A pile-up in Pisces sends Toulouse to build an ark. A year later the peasants rise instead.', 'lilly'],
  [[1962, 2, 5], 0, 'Eight in Capricorn', 'Sun, Moon, five planets and the south node gather in sidereal Capricorn during an eclipse. India holds mass prayers.', 'jyotish'],
  [[1999, 8, 11], 11, 'Eclipse over Europe', 'A total eclipse crosses Cornwall to Bengal while the planets form a grand cross.', 'modern'],
  [[2012, 12, 21], 11, 'Thirteen b’ak’tuns', 'The Long Count reads 13.0.0.0.0, as it did on the first day. The age you live in opens.', 'maya'],
  [[2020, 12, 21], 18, 'The great conjunction', 'Jupiter and Saturn pass a tenth of a degree apart, opening some 140 years of meetings in air signs.', 'persian'],
  [[2027, 8, 2], 10, 'Six minutes of darkness at Luxor', 'The Sun goes out over the temple of Amun.', 'egypt'],
  [[2040, 9, 8], 18, 'Five planets in one glance', 'Mercury, Venus, Mars, Jupiter and Saturn stand within ten degrees, with the crescent Moon.', 'bazi'],
  [[2080, 3, 15], 1, 'Closest great conjunction of the century', 'Jupiter and Saturn draw as close as they did in 2020.', 'persian'],
  [[2597, 3, 20], 12, 'The Age of Aquarius', 'The March equinox backs across the border of the Water-Bearer, and the Fishes let go.', 'modern'],
  [[4772, 10, 13], 12, 'The piktun turns', 'An inscription at Palenque looks ahead to this date, when the Long Count’s fifth place rolls over.', 'maya'],
].map(([[y, mo, d, j], h, title, text, tid]) => ({ ut: toJdn(y, mo, d, !!j) - J2000 - .5 + h / 24, title, text, tid }));
