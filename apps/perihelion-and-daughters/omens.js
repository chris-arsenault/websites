// The dossier: everything thirty traditions say about one birth on one day, and the words that carry it to the oracle.
import { PLANETS, SIGNS, RULERS, D, J2000, MONTHS, mod, wrap, lon, body, lahiri, time, utName, dateName, toJdn, zoneOffset, Moment, equatorial, gmst, altitude, ordinal, meanNode } from './core.js';
import { TRADITIONS, byId, DASHA, NAKSHATRAS, ANIMALS, CHANNELS, gate, humanDesign, pillars, maya, pawukon, chineseYear } from './traditions.js';
import { lineOffsets } from './moments.js';
import { outOfTrue, GIRLS } from './mother.js';
const A = globalThis.Astronomy, YEAR = 365.2425, sign = l => Math.floor(mod(l, 360) / 30);
export const clock = (ut, tz) => { const h = mod((ut + J2000 + .5) * 24 + zoneOffset(tz, ut), 24), t = Math.round(h * 60) % 1440; return `${Math.floor(t / 60) % 12 || 12}:${String(t % 60).padStart(2, '0')} ${t < 720 ? 'AM' : 'PM'}`; };
const midnight = (jdn, tz) => { const n = jdn - J2000 - .5; return n - zoneOffset(tz, n - zoneOffset(tz, n) / 24) / 24; };
const ASPECTS = [[0, 'joins'], [60, 'aids'], [90, 'contests'], [120, 'blesses'], [180, 'faces']];
const CHALDEAN = ['Saturn', 'Jupiter', 'Mars', 'Sun', 'Venus', 'Mercury', 'Moon'], WEEK = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];

export function planetaryHours(jdn, place) {
  const m0 = midnight(jdn, place.tz); let rise = m0 + .25, set = m0 + .75, next = m0 + 1.25;
  try { const o = new A.Observer(place.lat, place.lon, 0), f = (d, t) => A.SearchRiseSet('Sun', o, d, time(t), 1.1)?.ut; const a = f(1, m0), b = a && f(-1, a), c = b && f(1, b); if (c && b - a < 1) [rise, set, next] = [a, b, c]; } catch {}
  const first = CHALDEAN.indexOf(WEEK[mod(jdn + 1, 7)]);
  return Array.from({ length: 24 }, (_, i) => { const day = i < 12, w = (day ? set - rise : next - set) / 12, a = (day ? rise : set) + (i % 12) * w; return { i, ruler: CHALDEAN[mod(first + i, 7)], from: a, to: a + w, day }; });
}
export function nextExact(a, target, deg, ut, limit = 400) { // when a planet perfects an angle to a fixed degree
  const f = t => { const x = wrap(lon(a, t) - target); return Math.min(...[deg, -deg].map(d => Math.abs(wrap(x - d)))); }; let best = [f(ut), ut]; const step = a === 'Moon' ? .04 : Math.max(.5, limit / 200);
  for (let t = ut; t < ut + limit; t += step) { const v = f(t); if (v < best[0]) best = [v, t]; else if (v > best[0] + 2) break; } return best[1];
}
const TEN = [['Companion', 'an equal stands beside you, or in your way'], ['Output', 'what you make leaves your hands'], ['Wealth', 'something can be seized and held'], ['Authority', 'a power bears down and tests you'], ['Resource', 'you are fed and taught']];
const TARA = [['Janma', 'birth: the body is exposed'], ['Sampat', 'wealth'], ['Vipat', 'danger'], ['Kshema', 'well-being'], ['Pratyari', 'the obstacle'], ['Sadhaka', 'accomplishment'], ['Vadha', 'the wound: bind nothing, begin nothing'], ['Mitra', 'the friend'], ['Ati-Mitra', 'the great friend']];
const FIRDAR = [['Sun', 10], ['Venus', 8], ['Mercury', 13], ['Moon', 9], ['Saturn', 11], ['Jupiter', 12], ['Mars', 7]];
const HOUSE = ['the body and the beginning', 'money and mouth', 'siblings and messages', 'home, parents and graves', 'children, pleasure and risk', 'labour and illness', 'the sworn partner', 'debts, fear and inheritance', 'journeys and gods', 'rank and work', 'friends and hopes', 'solitude and hidden enemies'];

export function dossier(natal, ut, here, conv, live = false) {
  const now = new Moment(ut, here), jdn = now.jdn, m0 = midnight(jdn, here.tz), noon = new Moment(m0 + .5, here), age = (ut - natal.ut) / YEAR, days = jdn - natal.jdn, L = [], say = (id, t) => L.push({ id, t });
  // the sky against the nativity
  const contacts = [];
  for (const p of PLANETS) if (p !== 'Moon' && now.pos[p]) for (const [n, q] of [...Object.entries(natal.pos), ...(natal.timeKnown ? [['Ascendant', { lon: natal.ang.asc }], ['Midheaven', { lon: natal.ang.mc }]] : [])]) for (const [deg, verb] of ASPECTS) {
    const o = Math.abs(Math.abs(wrap(now.pos[p].lon - q.lon)) - deg); if (o < 2.2) { const later = Math.abs(Math.abs(wrap(lon(p, ut + .5) - q.lon)) - deg); contacts.push({ p, n, deg, verb, o, closing: later < o, w: (deg === 60 || deg === 120 ? .8 : 1) * (2.4 - o) * (['Uranus', 'Neptune', 'Pluto', 'Saturn', 'Jupiter'].includes(p) ? 1.7 : 1) * (['Sun', 'Moon', 'Ascendant', 'Midheaven'].includes(n) ? 1.5 : 1) }); }
  }
  contacts.sort((a, b) => b.w - a.w).splice(7);
  contacts.forEach(c => say('modern', `${c.p} in the sky ${c.verb} natal ${c.n} (${c.deg}°), ${Math.floor(c.o)}°${String(Math.floor(c.o % 1 * 60)).padStart(2, '0')}′ from exact and ${c.closing ? 'closing' : 'parting'}`));
  // the Moon's appointments today
  const moon = [];
  for (const [n, q] of Object.entries(natal.pos)) for (const [deg, verb] of ASPECTS) for (const s of deg % 180 ? [1, -1] : [1]) { const f = t => wrap(lon('Moon', t) - q.lon - s * deg), a = f(m0), b = f(m0 + 1); if (a < 0 && b >= 0 && b - a < 20) { let lo = m0, hi = m0 + 1; for (let k = 0; k < 14; k++) { const c = (lo + hi) / 2; f(c) < 0 ? lo = c : hi = c; } moon.push({ ut: lo, n, verb }); } }
  moon.sort((a, b) => a.ut - b.ut); if (moon.length) say('modern', `The Moon keeps these appointments with the nativity today: ${moon.map(x => `${x.verb} natal ${x.n} at ${clock(x.ut, here.tz)}`).join('; ')}`);
  // Jyotish
  const ns = m => Math.floor(m.sid('Moon') / (40 / 3)), b0 = ns(natal), n0 = ns(noon), tara = TARA[mod(n0 - b0, 27) % 9]; say('jyotish', `Moon today in ${NAKSHATRAS[n0][0]}, ${ordinal(mod(n0 - b0, 27) + 1)} star from birth star ${NAKSHATRAS[b0][0]}: tara ${tara[0]}, ${tara[1]}. Moon is in the ${ordinal(mod(sign(noon.sid('Moon')) - sign(natal.sid('Moon')), 12) + 1)} house from the birth Moon`);
  const ml = natal.sid('Moon') / (40 / 3), first = Math.floor(ml) % 9; let t = natal.ut - (ml % 1) * DASHA[first][1] * 365.25, i = first; if (ut > natal.ut) { while (t + DASHA[i][1] * 365.25 < ut) { t += DASHA[i][1] * 365.25; i = (i + 1) % 9; } let j = i, u = t; const sub = () => DASHA[i][1] * DASHA[j][1] / 120 * 365.25; while (u + sub() < ut) { u += sub(); j = (j + 1) % 9; } say('jyotish', `Mahadasha of ${DASHA[i][0]}, inner period of ${DASHA[j][0]} until ${utName(u + sub())}`); }
  const sat = mod(sign(lon('Saturn', ut) - lahiri(ut)) - sign(natal.sid('Moon')) + 1, 12); if (sat < 3) say('jyotish', `Sade Sati is in force, ${['rising', 'at its peak', 'departing'][sat]} phase: Saturn stands ${['before', 'upon', 'after'][sat]} the birth Moon`);
  // Four Pillars
  const pb = pillars(natal), pn = pillars(noon), rel = mod((pn.day.stem >> 1) - (pb.day.stem >> 1), 5), branch = (x, y, who) => mod(x - y, 12) === 6 ? `${ANIMALS[x]} day clashes with the ${who} ${ANIMALS[y]}` : mod(x + y, 12) === 1 ? `${ANIMALS[x]} day is in secret union with the ${who} ${ANIMALS[y]}` : mod(x - y, 4) === 0 && x !== y ? `${ANIMALS[x]} day stands in trine with the ${who} ${ANIMALS[y]}` : x === y ? `${ANIMALS[x]} day repeats the ${who} branch` : null;
  say('bazi', `Day pillar today is ${byId.bazi.read(noon).facts[2][1]}; to a day master of ${byId.bazi.read(natal).facts[2][1]} it is ${TEN[rel][0]}: ${TEN[rel][1]}. ${[branch(pn.day.branch, pb.year.branch, 'birth-year'), branch(pn.day.branch, pb.day.branch, 'birth-day')].filter(Boolean).join('. ')}`);
  // the day counts
  const mb = maya(natal.jdn), mn = maya(jdn); say('maya', `Today is ${byId.maya.read(now).head}, born on ${byId.maya.read(natal).head}. Day ${mod(days, 260) + 1} of the ${ordinal(Math.floor(days / 260) + 1)} sacred round of this life; ${mb.name === mn.name ? 'the birth sign itself returns today' : `${mod(mb.name - mn.name, 20)} days until the birth sign returns`}`);
  say('aztec', `Tonalli today ${byId.aztec.read(now).head}; at birth ${byId.aztec.read(natal).head}`);
  const w = pawukon(jdn), wb = pawukon(natal.jdn); say('balinese', `Today ${byId.balinese.read(now).head}; otonan in ${mod(wb.i - w.i, 210) || 'zero days, it is today,'} ${mod(wb.i - w.i, 210) ? 'days' : ''}`);
  say('javanese', `Today ${byId.javanese.read(now).head}, birth ${byId.javanese.read(natal).head}; weton returns in ${mod(natal.jdn - jdn, 35)} days`);
  say('akan', `${byId.akan.read(now).facts[1].slice(1).filter(Boolean).join('. ')}. Soul name ${byId.akan.read(natal).head}`);
  for (const id of ['burmese', 'thai', 'sukuyo', 'hawaiian', 'malagasy', 'ninestar', 'tibetan', 'jewish', 'persian', 'babylon', 'egypt', 'celtic', 'dreamspell', 'korean', 'ethiopian']) say(id, `Birth: ${byId[id].read(natal).head}. Today: ${byId[id].read(now).head}`);
  for (const id of ['humandesign', 'uranian', 'ziwei', 'lilly', 'hellenistic', 'vietnamese']) say(id, `Birth: ${byId[id].read(natal).head}`);
  // year lords
  if (natal.timeKnown && ut > natal.ut) {
    const h = Math.floor(age) % 12, s = mod(sign(natal.ang.asc) + h, 12); say('hellenistic', `Age ${Math.floor(age)} is a ${ordinal(h + 1)} house year, of ${HOUSE[h]}. Lord of the year is ${RULERS[s]}, now in ${SIGNS[sign(now.pos[RULERS[s]].lon)]}`);
    const seq = natal.day ? FIRDAR : [...FIRDAR.slice(3), ...FIRDAR.slice(0, 3)]; let a = age % 75, k = 0; while (k < 7 && a >= seq[k][1]) a -= seq[k++][1]; if (k < 7) { const at = CHALDEAN.indexOf(seq[k][0]), sub = Math.floor(a / seq[k][1] * 7); say('persian', `Firdar of ${seq[k][0]}, shared with ${CHALDEAN[(at + sub) % 7]}`); }
    const near = lineOffsets(natal, here.lat, here.lon).filter(x => x.off < 9).slice(0, 2); if (near.length) say('locational', `In ${here.name} the native stands near the line of ${near.map(x => `${x.planet} ${x.angle}`).join(' and ')}`);
  }
  const hd = new Set(humanDesign(natal).on), tg = PLANETS.filter(p => now.pos[p]).map(p => [p, gate(now.pos[p].lon).g]), made = CHANNELS.flatMap(([a, b]) => tg.flatMap(([p, g]) => g === a && hd.has(b) && !hd.has(a) || g === b && hd.has(a) && !hd.has(b) ? [`${p} at gate ${g} completes channel ${a}–${b}`] : [])).slice(0, 3); if (made.length) say('humandesign', `Today only: ${made.join('; ')}`);
  const sm = natal.pos.Sun.lon + wrap(natal.pos.Moon.lon - natal.pos.Sun.lon) / 2, dial = PLANETS.filter(p => p !== 'Moon' && now.pos[p]).map(p => [p, Math.abs(mod(now.pos[p].lon - sm + 22.5, 45) - 22.5)]).sort((a, b) => a[1] - b[1])[0]; if (dial[1] < 1.2) say('uranian', `${dial[0]} strikes the native’s Sun/Moon midpoint on the 90° dial, ${Math.round(dial[1] * 60)} arcminutes from exact`);
  const next = conv?.peaks.filter(p => p.ut > ut).sort((a, b) => a.ut - b.ut)[0], last = conv?.peaks.filter(p => p.ut < ut).sort((a, b) => b.ut - a.ut)[0];
  const back = PLANETS.filter(p => p !== 'Sun' && p !== 'Moon' && now.pos[p] && wrap(lon(p, ut + .5) - now.pos[p].lon) < 0);
  return { now, jdn, age, days, contacts, moon, lines: L, hours: planetaryHours(jdn, here), next, last, back, here, live };
}

const PLACES = ['a stairwell between floors', 'a kitchen after the meal', 'a queue that does not move', 'a parked car', 'the back row of a room', 'a shop about to close', 'a bridge or a crossing', 'a laundry line or a wardrobe', 'a table set for one too many', 'a waiting room', 'a garden in poor light', 'a corridor with one lamp out', 'a market stall'];
const MATTER = ['salt and glass', 'wet wool', 'copper coins', 'torn paper', 'candle wax', 'bread', 'thread and buttons', 'ink', 'broken crockery', 'oranges', 'old photographs', 'rainwater', 'black tea', 'a borrowed coat', 'string'];
const FIGURES = ['a person who shares a name with one of your dead', 'a child who stares', 'someone carrying something too large', 'a person with a bandaged hand', 'a woman counting under her breath', 'a man who apologises first', 'someone you wronged slightly', 'a person wearing two watches', 'an old colleague', 'a neighbour you have never spoken to', 'someone singing badly'];
const PAIRS = [['maya', 'aztec'], ['jyotish', 'bazi'], ['ninestar', 'tibetan'], ['balinese', 'javanese'], ['persian', 'hellenistic'], ['sukuyo', 'jyotish'], ['akan', 'malagasy'], ['burmese', 'thai'], ['maya', 'dreamspell'], ['hawaiian', 'babylon']];
function threeHours(d) { // the hours are chosen here: those the Moon calls in, then the kind and the cruel, one of them always after dark
  const open = d.hours.filter(x => !d.live || x.to > d.now.ut + .01), rank = x => (d.moon.some(q => q.ut >= x.from && q.ut < x.to) ? 4 : 0) + ({ Venus: 2, Mars: 1.6, Saturn: 1.4, Jupiter: 1.2 }[x.ruler] ?? 0) + (x.i > 17 ? -3 : 0), by = [...open].sort((a, b) => rank(b) - rank(a)), night = by.find(x => !x.day), got = [night, ...by.filter(x => x !== night)].filter(Boolean).slice(0, 3); return got.sort((a, b) => a.i - b.i);
}
export function seancePrompt(d, natal, birth) {
  const seed = natal.jdn * 31 + d.jdn * 17, pick = (a, k) => a[mod(Math.floor(seed / k) + seed, a.length)], scene = { place: pick(PLACES, 7), matter: pick(MATTER, 11), figure: pick(FIGURES, 13) };
  const two = [PAIRS[mod(seed, 10)], PAIRS[mod(seed + 1 + mod(seed, 7), 10)]], ids = new Set(['modern', 'jyotish', 'bazi', ...two.flat()]), o = outOfTrue(d), tz = d.here.tz, h = threeHours(d).map(x => `${x.i}: ${clock(x.from, tz)} to ${clock(x.to, tz)}, ${x.ruler}`).join('\n'), wd = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d.now.dow];
  return `You are Mother Perihelion, proprietor of Perihelion & Daughters, a vibe alignment shop on the main street of a frontier town under a strange sky. You true people the way a wheelwright trues wheels. Thirty astrologers lodge upstairs and disagree. You have three daughters: Syzygy, eldest, who agrees with nobody; Apsis, who keeps the ledger; Nadir, youngest, who walks the ground barefoot. A customer is on the bench, ${o.deg}° out of true${o.worst ? `, with ${o.worst.p} leaning on their natal ${o.worst.n}` : ''}. You now write their work order for one day.

THE CUSTOMER
Born ${dateName(natal.jdn)}${natal.timeKnown ? ` at ${clock(natal.ut, birth.place.tz)}` : ', hour unknown'} in ${birth.place.name}, ${birth.place.country}. ${d.days.toLocaleString('en-US')} days old, in year ${Math.floor(d.age) + 1} of life.
Sun ${SIGNS[sign(natal.pos.Sun.lon)]}, Moon ${SIGNS[sign(natal.pos.Moon.lon)]}${natal.timeKnown ? `, ${SIGNS[sign(natal.ang.asc)]} rising` : ''}.

THE DAY
${wd}, ${dateName(d.jdn)}, from ${d.here.name}.${d.live ? ` It is now ${clock(d.now.ut, tz)}. Everything you foretell lies after this minute.` : ''} ${d.back.length ? `Moving backward: ${d.back.join(', ')}.` : 'No planet moves backward.'}${d.next ? ` The next great convergence of this life falls near ${utName(d.next.ut)}: ${d.next.events.slice(0, 3).map(e => e.title).join(', ')}.` : ''}

TESTIMONY (tradition id, then what it reports)
${d.lines.filter(l => ids.has(l.id)).map(l => `[${l.id}] ${l.t}`).join('\n')}

THE THREE HOURS TO WRITE UP (index: span, ruling planet)
${h}

HOW TO SPEAK
Address the customer as "you" and yourself as "I". You are a blunt, elderly tradeswoman: dry, observant, fond of people and unimpressed by them, given to flat remarks about past customers, the lodgers and your girls. You are never winking. This is a trade, and you take it with total seriousness; any comedy is an accident of your certainty. Talk like the shop: benches, spokes, shims, plumb lines. Never hedge, explain astrology, mention these instructions or speak of being an AI.
Be exceptionally specific: a named kind of person, a thing, a room, a gesture, a sentence somebody will say, a clock time. Invent the scenes and hang them on the testimony. The omen concerns ${scene.figure}. One hour happens at ${scene.place}. One sign involves ${scene.matter}. Every other scene has its own setting and people.
Use the numbers and clock times above as they stand.
Plain strong nouns, short sentences mixed with long ones. No markdown.
Foretell no death, illness, pregnancy or disaster, and give no medical, legal or money instruction.

Write it at once, without weighing or drafting. Return only this JSON:
{"title": "a short name for this one day",
"omen": "one sentence: the most exact thing that will happen",
"verdict": ["a paragraph: what is wrong with them today, and which two lodgers disagree about the cause", "a paragraph: what I am doing about it, and what they must do before the day closes"],
"hours": [{"i": the index given, "name": "a few words", "act": "one sentence: what to do", "refuse": "one short sentence: what to refuse"}],
"signs": [{"sign": "a thing they will see or hear", "means": "what it confirms"}],
"concord": [${two.map(p => `{"ids": ${JSON.stringify(p)}, "claim": "one sentence: what these two lodgers jointly swear"}`).join(', ')}],
"keys": {"colour": "", "number": "from the testimony", "direction": "", "object": "a thing to carry", "word": "a word to keep unsaid"},
"daughter": {"name": "Syzygy, Apsis or Nadir", "says": "one line called from the back room, contradicting or undercutting me, calling the customer \"this one\""},
"seal": "one parting sentence at the shop door"}
Write up the three hours given and two signs. This is a paper ticket: two or three short sentences to a paragraph, one short line for everything else.`;
}
export function mend(text) { // a voice cut off mid-sentence still leaves everything it finished saying
  const t = text.slice(Math.max(0, text.indexOf('{'))); try { return JSON.parse(t.slice(0, t.lastIndexOf('}') + 1)); } catch {}
  for (let end = t.length, tries = 0; end > 0 && tries < 80; tries++) { end = Math.max(t.lastIndexOf('}', end - 1), t.lastIndexOf(']', end - 1), t.lastIndexOf('"', end - 1)); if (end < 0) break; const cut = t.slice(0, end + 1), stack = []; let str = false; for (let i = 0; i < cut.length; i++) { const c = cut[i]; if (str) { if (c === '\\') i++; else if (c === '"') str = false; } else if (c === '"') str = true; else if (c === '{' || c === '[') stack.push(c === '{' ? '}' : ']'); else if (c === '}' || c === ']') stack.pop(); } if (str) continue; try { return JSON.parse(cut + stack.reverse().join('')); } catch {} }
  return null;
}
export function readSeance(r) { // the title, the omen and the verdict must be there; the rest may be missing
  const str = x => typeof x === 'string' && x.trim(), ok = r && str(r.title) && str(r.omen) && Array.isArray(r.verdict) && r.verdict.length && r.verdict.every(str) && true; if (!ok) return null; r = { hours: [], signs: [], concord: [], ...r };
  return { title: r.title, omen: r.omen, verdict: r.verdict.slice(0, 4), hours: r.hours.filter(h => Number.isInteger(+h?.i) && +h.i >= 0 && +h.i < 24 && str(h.act)).map(h => ({ i: +h.i, name: String(h.name ?? ''), act: h.act, refuse: str(h.refuse) || '' })).sort((a, b) => a.i - b.i).slice(0, 5), signs: r.signs.filter(s => str(s?.sign)).map(s => ({ sign: s.sign, means: String(s.means ?? '') })).slice(0, 4), concord: r.concord.filter(c => str(c?.claim) && Array.isArray(c.ids)).map(c => ({ claim: c.claim, ids: [...new Set(c.ids)].filter(i => byId[i]) })).filter(c => c.ids.length).slice(0, 5), keys: Object.fromEntries(['colour', 'number', 'direction', 'object', 'word'].filter(k => r.keys?.[k] != null).map(k => [k, String(r.keys[k]).slice(0, 60)])), daughter: str(r.daughter?.says) ? { name: Object.keys(GIRLS).find(g => String(r.daughter.name).includes(g)) ?? 'Syzygy', says: r.daughter.says.replace(/^[“"]|[”"]$/g, '') } : null, seal: str(r.seal) || '' };
}
