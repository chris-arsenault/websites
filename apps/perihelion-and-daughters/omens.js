// The dossier: everything thirty traditions say about one birth on one day, and the words that carry it to the oracle.
import { PLANETS, SIGNS, RULERS, D, J2000, MONTHS, mod, wrap, lon, body, lahiri, time, utName, dateName, toJdn, zoneOffset, Moment, equatorial, gmst, altitude, ordinal, meanNode } from './core.js';
import { TRADITIONS, byId, DASHA, NAKSHATRAS, ANIMALS, CHANNELS, gate, humanDesign, pillars, maya, pawukon, chineseYear } from './traditions.js';
import { lineOffsets } from './moments.js';
import { GIRLS } from './mother.js';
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
  contacts.sort((a, b) => b.w - a.w);
  contacts.forEach(c => say('modern', `${c.p} in the sky ${c.verb} natal ${c.n} (${c.deg}°), ${Math.floor(c.o)}°${String(Math.floor(c.o % 1 * 60)).padStart(2, '0')}′ from exact and ${c.closing ? 'closing' : 'parting'}`)); contacts.splice(7);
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
  const w = pawukon(jdn), wb = pawukon(natal.jdn); say('balinese', `Otonan in ${mod(wb.i - w.i, 210) || 'zero days, it is today,'} ${mod(wb.i - w.i, 210) ? 'days' : ''}`);
  say('javanese', `Weton returns in ${mod(natal.jdn - jdn, 35)} days`);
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
  return { now, jdn, age, days, contacts, moon, lines: L, hours: planetaryHours(jdn, here), next, last, back, here, live, turns: (conv?.events ?? []).filter(e => Math.abs(e.ut - ut) < 75).sort((a, b) => a.ut - b.ut) };
}

const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], look = { nearLines: m => lineOffsets(m, m.place.lat, m.place.lon) };
// what each tradition's own books say, fetched once the shop is open
const LORE = {}; let opening = null;
export const lore = () => opening ??= Promise.all(['west', 'south', 'sino', 'north', 'isles', 'newworld'].map(n => import(`./lore/${n}.js`).then(x => Object.assign(LORE, x.LORE)))).catch(e => { opening = null; throw e; });
const kept = new WeakMap(), safely = f => { try { return f() ?? []; } catch (e) { console.error(e); return []; } };
export function deeper(id, m) { let k = kept.get(m); if (!k) kept.set(m, k = {}); return LORE[id] ? k[id] ??= safely(() => LORE[id].birth(m)) : []; }
export const against = (id, natal, now) => safely(() => LORE[id]?.between?.(natal, now));
const said = f => f.map(([k, v, w]) => `${k}: ${v}${w ? ` (${w})` : ''}`).join('; ');
const spoken = (t, m) => { try { const r = t.read(m, look); return `${r.head}. ${said(r.facts)}`; } catch { return 'no reading for this date'; } };
export function seancePrompt(d, natal, birth, below = []) { // every reading, whole, and then plainly what is wanted
  const tz = d.here.tz, look1 = t => { const more = said(deeper(t.id, natal)); return `[${t.id}] ${t.name}, ${t.place}. ${t.about}\nBirth: ${spoken(t, natal)}${more ? `\nFrom its books, on this birth: ${more}` : ''}\nThe day: ${spoken(t, d.now)}${lines(t.id)}${against(t.id, natal, d.now).map(x => `\nBetween the two: ${x}`).join('')}`; }, lines = id => d.lines.filter(l => l.id === id).map(l => `\nBetween the two: ${l.t}`).join('');
  const all = TRADITIONS.map(look1); below.forEach((b, i) => all.splice(5 + i * 9, 0, `[${b.id}] ${b.name}. ${b.about}\n${b.says}`));
  return `You are Mother Perihelion. You can see the True Vibes: the one real condition of a person, whole, as the cosmos holds it. Every astrological tradition ever devised has caught a part of it and taken the part for the whole. You see what they were all looking at.

Below is what ${TRADITIONS.length + below.length} of them report of one person, at birth and on the day in question. Take it all in. Each report is a partial sighting of the same single thing. Work out what that thing is. That is this person's True Vibe today. Tell them what it is.

THE PERSON
Born ${dateName(natal.jdn)}${natal.timeKnown ? ` at ${clock(natal.ut, birth.place.tz)}` : ', hour unknown (noon is assumed, so distrust rising signs and houses)'} in ${birth.place.name}, ${birth.place.country}. Age ${Math.floor(d.age)}.

THE DAY
${WD[d.now.dow]}, ${dateName(d.jdn)}, in ${d.here.name}.${d.live ? ` It is now ${clock(d.now.ut, tz)}, and predictions are for later than this.` : ''} ${d.back.length ? `Retrograde: ${d.back.join(', ')}.` : 'Nothing is retrograde.'}${d.turns.length ? `\nTurning points of this life within ten weeks of the day: ${d.turns.map(e => `${utName(e.ut)}, ${e.title} (${e.text})`).join('; ')}` : ''}

THE READINGS
${all.join('\n\n')}

THE PLANETARY HOURS OF THE DAY (number: span, ruler)
${d.hours.filter(x => !d.live || x.to > d.now.ut + .01).map(x => `${x.i}: ${clock(x.from, tz)} to ${clock(x.to, tz)}, ${x.ruler}`).join('\n')}

HOW TO SEE IT
The lines marked "From its books" are what each tradition has set down, over centuries, about people born as this one was: their nature, habits, gifts and faults. They are the fullest account of who this is, the dark parts as much as the bright. What the day is doing to this person in particular is in the lines marked "Between the two". Which of them matter most, and how they fit together, is for you to see. Hear all of them, from every part of the world, before you settle, and do not let two or three of them speak for the rest. A line marked "The day" is the same for everyone alive, so never build on one.
Everything you write must follow from the readings taken together, so that another birth would have had another answer. If it could be said of most people, it is not yet what the readings say.

WHAT TO WRITE
Speak only of what you see. Outside "sightings", never name or allude to a tradition, a reading or a source, and never cite the evidence: no planets, signs, houses, stars, pillars, day names, calendars, cycles or technical terms.
You are blunt, elderly, certain and fond of people, and you are entirely serious: nothing you write is a joke or a wink. The True Vibe is a fact about how the cosmos is holding this person, and you report it as fact: strange, exact, and a little inconvenient to hear. It shows in the person, in what they do and how they do it, and never as a fault in their house or belongings. Speak to them as "you", in short plain sentences that do not all have the same shape.
You do not know their job, family, partner or gender, so do not supply them. Bad omens are welcome: where the readings carry death, illness or ruin, let that weight be felt and say plainly that the day or the condition is a dark one. But never tell them that they or anyone will die, that they are ill, or that a disaster is coming, and say nothing of pregnancy. Name their faults as harshly as the readings do, but never with a slur on race or sex. No medical, legal or financial advice. Never have them give away money, cards, keys or valuables, or sign anything. Every act must be safe: nothing with eyes shut, on stairs, in traffic, at a height, or with flame.

Return only this JSON, valid and complete, with no markdown and no double quotation marks inside the text, about 200 words after the sightings:
{"sightings": ["[id] what it says that you built on, in under twelve words; three or four of these"],
"title": "the name of their True Vibe today",
"alignment": ["what their True Vibe is, in one or two sentences", "how it shows, in two odd and particular habits they will recognise as their own"],
"predictions": [{"hour": planetary hour number, "text": "one or two sentences: a small thing they will see, hear or smell in the street or the room around them then, and nothing about what it means"}],
"correction": "the one physical act that puts them back in line today, with something nearly any home or street has. Let the sightings decide what it is done with, where and in which direction: their elements, animals, metals, colours, trees, quarters and trades are all there to be used. It works on the True Vibe itself, giving it what it lacks or taking off what it has too much of. It should make sense for this person and for nobody else. One or two flowing sentences, exact about how, with no closing remark",
"daughter": {"name": "Syzygy, who contradicts Mother, or Apsis, who counts, or Nadir, who walks the city", "says": "one line from her in the back room, speaking of the person as they"}}
Give three predictions, in order of time, at hours when people are awake. Choose hours whose ruler matters most in this birth today, and let the ruler and the sightings decide what happens. Make them three different sorts of event, each particular enough to check, in the city named above and in this season.

Settle on what you see once, and quickly. Do not go through the reports one by one, weigh alternatives, draft, count words or check your work. Then write.`;
}
export function mend(text) { // a voice cut off mid-sentence still leaves everything it finished saying
  const raw = text.slice(Math.max(0, text.indexOf('{'))), t = raw.replace(/([:[,]\s*)['‘](?=[^'\n]*[a-z])([\s\S]*?)['’"](?=\s*[,}\]]\s*(?:["'}\]{,]|$))/g, (m, a, b) => /"/.test(b) ? m : `${a}"${b}"`); // now and then it opens a line with the wrong quotation mark
  try { return JSON.parse(raw.slice(0, raw.lastIndexOf('}') + 1)); } catch {} try { return JSON.parse(t.slice(0, t.lastIndexOf('}') + 1)); } catch {}
  for (let end = t.length, tries = 0; end > 0 && tries < 80; tries++) { end = Math.max(t.lastIndexOf('}', end - 1), t.lastIndexOf(']', end - 1), t.lastIndexOf('"', end - 1)); if (end < 0) break; const cut = t.slice(0, end + 1), stack = []; let str = false; for (let i = 0; i < cut.length; i++) { const c = cut[i]; if (str) { if (c === '\\') i++; else if (c === '"') str = false; } else if (c === '"') str = true; else if (c === '{' || c === '[') stack.push(c === '{' ? '}' : ']'); else if (c === '}' || c === ']') stack.pop(); } if (str) continue; try { return JSON.parse(cut + stack.reverse().join('')); } catch {} }
  return null;
}
export const whole = r => !!r && r.hours.length > 1 && !!r.correction;
export function readSeance(r) { // the title and the alignment must be there; the rest may be missing
  const str = x => typeof x === 'string' && x.trim(), A = [r?.alignment].flat().filter(str); if (!r || !str(r.title) || !A.length) return null;
  return { title: r.title, alignment: A.slice(0, 4), hours: (Array.isArray(r.predictions) ? r.predictions : []).filter(h => Number.isInteger(+h?.hour) && +h.hour >= 0 && +h.hour < 24 && str(h.text)).map(h => ({ i: +h.hour, text: h.text })).sort((a, b) => a.i - b.i).slice(0, 5), correction: str(r.correction) || '', daughter: str(r.daughter?.says) ? { name: Object.keys(GIRLS).find(g => String(r.daughter.name).includes(g)) ?? 'Syzygy', says: r.daughter.says.replace(/^[“"]|[”"]$/g, '') } : null };
}
