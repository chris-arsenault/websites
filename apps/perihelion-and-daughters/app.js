import { Moment, PLANETS, SIGNS, MONTHS, J2000, UT_MIN, UT_MAX, body, lon, gmst, wrap, mod, fromJdn, toJdn, localToUt, zoneOffset, utName, dateName, utYear, yearName } from './core.js';
import { TRADITIONS, RINGS, byId } from './traditions.js';
import { findMoments, converge, lineOffsets, THEMES, FAMOUS, LIFE } from './moments.js';
import { Scene, prepareSky, cellAt, GLYPH, SIGN_GLYPH, COLOR, ASPECT, LENSES } from './scene.js';
import { dossier, seancePrompt, readSeance, mend, clock, nextExact } from './omens.js';
import { Drum, Dial, Shuttle, cityFinder, fold } from './controls.js';
import { sigil, icon } from './sigils.js';
import { portrait, greeting, outOfTrue, gauge, ticket } from './mother.js';

const $ = s => document.querySelector(s), KEY = 'perihelion-and-daughters:birth', HERE = 'perihelion-and-daughters:here', TOLD = 'perihelion-and-daughters:reading', YEAR = 365.2425;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }, drop(k) { try { localStorage.removeItem(k); } catch {} } };
const nowUt = () => (Date.now() - 946728000000) / 86400000, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const S = { ut: nowUt(), spin: null, natal: null, birth: null, here: null, events: null, conv: null, tab: 'seance', sel: null, play: 0, speed: 0, travel: null, mode: 'strong', lens: 'sky', concord: null, focus: null, seance: null, told: null, view: [nowUt() - 60 * YEAR, nowUt() + 60 * YEAR] };
let scene, cities, shuttle, dirty = true, d0 = null;

const atBirth = () => S.natal && Math.abs(S.ut - S.natal.ut) < .0007;
const current = () => new Moment(S.ut, atBirth() ? S.birth.place : S.here, true);
const spinNow = () => S.spin ?? gmst(S.ut), clampUt = u => Math.max(UT_MIN, Math.min(UT_MAX, u));
const deg = l => { const m = Math.floor(mod(l, 360) * 60); return `${Math.floor(m / 60) % 30}°${String(m % 60).padStart(2, '0')}′ ${SIGNS[Math.floor(m / 1800)]}`; };
const orb = o => `${Math.floor(o)}°${String(Math.floor(o % 1 * 60)).padStart(2, '0')}′`, css = c => `rgb(${c.slice(0, 3).join()})`;
const cap = s => s[0].toUpperCase() + s.slice(1), localDay = ut => dateName(new Moment(ut, S.here).jdn);
const goto = (ut, t = 'Go there') => `<button class="plain" data-go="${ut}">${t}</button>`;

// ---------- the thirty ----------
const opts = { nearLines: m => lineOffsets(m, m.place.lat, m.place.lon) };
const read = (t, m) => { try { return t.read(m, opts); } catch (e) { console.error(t.id, e); return { head: 'Not in his room on this date', facts: [] }; } };
const facts = r => `<p class="head">${esc(r.head)}</p><dl class="facts">${r.facts.map(([k, v, w]) => `<div><dt>${esc(k)}</dt><dd><b>${esc(v)}</b>${w ? `<p>${esc(w)}</p>` : ''}</dd></div>`).join('')}</dl>`;
const KINDS = [['stars', 'First floor: they watch the planets'], ['moon', 'Second floor: they keep the Moon’s hours'], ['days', 'Third floor: they count, all night'], ['years', 'Attic: they only come down at New Year']];
function thirtyPanel() {
  const t = byId[S.sel], now = current();
  if (t) { const birth = S.natal && S.which !== 'date';
    return `<button class="plain" data-act="list">Back to the landing</button><div class="plate">${sigil(t.id)}<div><h2>${esc(t.name)}</h2><p>${esc(t.place)}<br>${esc(t.era)}</p></div></div><p>${esc(t.about)}</p>
      ${S.natal ? `<div class="choice"><button data-act="birth" aria-pressed="${birth}">At your birth</button><button data-act="date" aria-pressed="${!birth}">On ${localDay(S.ut)}</button></div>` : `<h3>On ${localDay(S.ut)}</h3>`}<div id="reading">${facts(read(t, birth ? S.natal : now))}</div>`; }
  return `<h2>The lodgers upstairs</h2><p>Thirty astrologers, thirty rooms, thirty calendars on thirty walls. They have not dined together since the Julian reform. ${S.natal ? 'Each has a word for you, and under it a word for the day on the clock.' : 'Each has a word for the day on the clock.'} Knock on any door.</p>
    ${KINDS.map(([k, n]) => `<h3>${n}</h3><ul class="list trads">${TRADITIONS.filter(t => t.kind === k).map(t => `<li><button data-trad="${t.id}">${sigil(t.id)}<b>${esc(t.name)}</b><span>${esc(read(t, S.natal ?? now).head)}</span>${S.natal ? `<i>${esc(read(t, now).head)}</i>` : ''}</button></li>`).join('')}</ul>`).join('')}`;
}

// ---------- moments ----------
const ageAt = ut => { const a = (ut - S.natal.ut) / YEAR; return a < 1 ? 'the first year' : `at ${Math.floor(a)}`; };
const monthOf = ut => { const c = fromJdn(Math.floor(ut + J2000 + .5)); return `${MONTHS[c.m - 1]} ${yearName(c.y)}`; };
const force = k => `<div class="force" role="img" aria-label="Force ${Math.round(k * 12)} of 12">${Array.from({ length: 12 }, (_, i) => `<i class="${i < Math.round(k * 12) ? 'on' : ''}"></i>`).join('')}</div>`;
const omens = (E, n) => `<ul>${E.slice(0, n).map(e => `<li>${sigil(e.tid)}<span><b>${esc(e.title)}.</b> ${esc(e.text)}</span></li>`).join('')}</ul>`;
const peakCard = (p, past) => `<article class="moment ${past ? 'past' : ''}"><span class="when">${monthOf(p.ut)}</span><span class="age">${ageAt(p.ut)}</span>${force(p.score / S.conv.max)}${omens(p.events, 6)}${goto(p.ut)}</article>`;
function momentsPanel() {
  const famous = `<h3>Days the whole street felt</h3>${FAMOUS.map(f => `<article class="moment past"><span class="when">${utName(f.ut)}</span><p><b>${esc(f.title)}.</b> ${esc(f.text)}</p>${goto(f.ut)}</article>`).join('')}`;
  if (!S.natal) return `<h2>Apsis keeps the ledger</h2><p>My middle girl writes down every momentous moment before it happens. It saves time. Sit for Mother first, and she will find your page.</p><button class="seal" data-tab="seance">Sit for Mother</button>${famous}`;
  if (!S.conv) return '<h2>Apsis keeps the ledger</h2><p>She is licking her thumb and turning a hundred years of pages…</p>';
  const now = nowUt(), peaks = [...S.conv.peaks], next = peaks.filter(p => p.ut > now).sort((a, b) => a.ut - b.ut)[0]; if (S.mode === 'date') peaks.sort((a, b) => a.ut - b.ut);
  const list = S.mode === 'all' ? S.events.map(e => `<article class="moment ${e.ut < now ? 'past' : ''}"><span class="when">${utName(e.ut)}</span><span class="age">${ageAt(e.ut)}</span><ul><li>${sigil(e.tid)}<span><b>${esc(e.title)}.</b> ${esc(e.text)}</span></li></ul>${goto(e.ut)}</article>`).join('') : peaks.map(p => peakCard(p, p.ut < now)).join('');
  return `<h2>Apsis keeps the ledger</h2><p>You have ${S.events.length} entries over a hundred years. She has underlined ${peaks.length} momentous months, where lodgers who are not on speaking terms wrote the same date.</p>${next ? `<div class="card next"><h3 style="margin:0 0 6px">The next one</h3>${`<span class="when">${monthOf(next.ut)}</span><span class="age">${ageAt(next.ut)}</span>`}${force(next.score / S.conv.max)}<div class="moment" style="border:0;padding:0">${omens(next.events, 6)}</div>${goto(next.ut)}</div>` : ''}
    <div class="choice modes">${[['strong', 'By force'], ['date', 'By age'], ['all', 'Every turning']].map(([k, n]) => `<button data-mode="${k}" aria-pressed="${S.mode === k}">${n}</button>`).join('')}</div>${list}${famous}`;
}

// ---------- places ----------
function cityLines() { return S.cityLines ??= THEMES.map(([name, planet, angle, text]) => { const near = []; for (const c of cities.slice(0, 2600)) { const o = lineOffsets(S.natal, c.lat, c.lon).find(x => x.planet === planet && x.angle === angle); if (o && o.off < 4 && Math.abs(c.lat) < 66) near.push({ c, off: o.off }); }
  near.sort((a, b) => a.off - b.off); const pick = []; for (const n of near) { if (pick.length > 4) break; if (pick.every(p => Math.hypot(p.c.lat - n.c.lat, wrap(p.c.lon - n.c.lon)) > 7)) pick.push(n); } return { name, planet, angle, text, pick }; }); }
function placesPanel() {
  if (!S.natal) return '<h2>Nadir walks the ground</h2><p>My youngest does not care for ceilings. She has walked every line the planets drew on the Earth the minute you were born. Sit for Mother, and she will tell you where to stand.</p><button class="seal" data-tab="seance">Sit for Mother</button>';
  if (!S.natal.timeKnown) return '<h2>Nadir walks the ground</h2><p>The lines move a quarter of a degree every minute. Without your hour of birth she would be walking until Thursday.</p><button class="seal" data-act="change">Set the hour</button>';
  return `<h2>Nadir walks the ground</h2><p>She plants a quill wherever a planet pressed hardest as you were born. These are the cities where she wore through a boot.</p>${cityLines().map(t => `<section class="theme"><h3><span style="font-family:var(--sym);font-weight:500">${GLYPH[t.planet]}</span> ${t.name}</h3><p>${t.text}</p>${t.pick.map(p => `<button class="plain" data-city="${p.c.i}" data-planet="${t.planet}">${esc(p.c.name)}, ${esc(p.c.country)}</button>`).join('') || '<p class="mute">This line passes only over sea and empty land.</p>'}</section>`).join('')}`;
}

// ---------- the séance ----------
const YY = { female: '<svg viewBox="0 0 26 26"><path d="M4 6.500h7M15 6.500h7M4 13h7M15 13h7M4 19.500h7M15 19.500h7" stroke="currentColor" stroke-width="3"/></svg>', male: '<svg viewBox="0 0 26 26"><path d="M4 6.500h18M4 13h18M4 19.500h18" stroke="currentColor" stroke-width="3"/></svg>', '': '<svg viewBox="0 0 26 26"><circle cx="13" cy="13" r="8" fill="none" stroke="currentColor" stroke-width="2"/></svg>' };
const seanceDay = () => S.day ?? nowUt(), isToday = () => S.day == null;
const toldKey = () => S.natal && [S.natal.ut.toFixed(4), S.natal.timeKnown, new Moment(seanceDay(), S.here).jdn, S.here.name].join('|');
const birthPanel = () => `<div class="birth"><div><div class="counter">${portrait()}<div><h2>Sit. Hold still.</h2><p>I am Mother Perihelion. We true vibes here. Tell me when you were made, and where, and I will see how far you have wandered.</p></div></div></div>
  <div><h3>The day</h3><div class="drums"><div id="b-day"></div><div id="b-month"></div><div id="b-year"></div></div></div>
  <div><h3>The hour</h3><div class="hour"><div id="dial"></div><div><div class="hm"><div id="b-hour"></div><div id="b-min"></div></div><div class="choice" id="half"><button type="button" data-half="0">AM<small>morning</small></button><button type="button" data-half="12">PM<small>evening</small></button></div></div></div><p class="aside" id="hour-says" aria-live="polite"></p></div>
  <div><h3>The place</h3><span id="b-city"></span></div>
  <div><h3>The breath</h3><div class="choice" id="sex">${[['female', 'Yin', 'a woman'], ['male', 'Yang', 'a man'], ['', 'Unspoken', 'left open']].map(([v, n, s]) => `<button type="button" data-sex="${v}">${YY[v]}${n}<small>${s}</small></button>`).join('')}</div><p class="aside">Four of the lodgers insist on knowing. I do not.</p></div>
  <div><button type="button" class="seal" id="cast">Put me on the wheel</button><p class="error" id="birth-error" role="alert"></p>${S.natal ? '<p style="margin:14px 0 0"><button type="button" class="plain" data-act="keep">Keep the birth as it was</button></p>' : ''}</div></div>`;
let form = null;
function mountBirth() {
  const b = S.birth, [y, m, d] = b ? b.date.split('-').map(Number) : [1990, 1, 1], f = form ??= { y, m, d, h: b?.time ? +b.time.slice(0, 2) : 12, mi: b?.time ? +b.time.slice(3) : 0, known: !!b?.time, sex: b?.sex ?? '', place: b?.place ?? null };
  const days = () => new Date(Date.UTC(f.y, f.m, 0)).getUTCDate(), day = new Drum($('#b-day'), { min: 1, max: days(), value: Math.min(f.d, days()), loop: true, label: 'Day of birth', onChange: v => f.d = v }), fix = () => { day.limit(days()); f.d = day.value; };
  new Drum($('#b-month'), { min: 1, max: 12, value: f.m, loop: true, format: v => MONTHS[v - 1], label: 'Month of birth', onChange: v => { f.m = v; fix(); } }); new Drum($('#b-year'), { min: 1600, max: 2100, value: f.y, label: 'Year of birth', onChange: v => { f.y = v; fix(); } });
  const hour = new Drum($('#b-hour'), { min: 1, max: 12, value: f.h % 12 || 12, loop: true, label: 'Hour of birth', onChange: v => put(v % 12 + (f.h >= 12 ? 12 : 0), f.mi, 1) }), min = new Drum($('#b-min'), { min: 0, max: 59, value: f.mi, loop: true, format: v => String(v).padStart(2, '0'), label: 'Minute of birth', onChange: v => put(f.h, v, 1) });
  const dial = new Dial($('#dial'), () => put(dial.h, dial.m, 0, 1));
  function put(h, mi, fromDrum, fromDial) { f.h = h; f.mi = mi; f.known = true; if (!fromDrum) { hour.set(h % 12 || 12, true); min.set(mi, true); } say(fromDial); }
  function say(fromDial) { if (!fromDial) { dial.h = f.h; dial.m = f.mi; dial.known = f.known; dial.draw(); } document.querySelectorAll('#half [data-half]').forEach(x => x.setAttribute('aria-pressed', f.known && (f.h >= 12) === (x.dataset.half === '12'))); $('#hour-says').innerHTML = f.known ? `Born at ${f.h % 12 || 12}:${String(f.mi).padStart(2, '0')} ${f.h < 12 ? 'AM' : 'PM'}. <button type="button" class="plain" id="unknown">The hour is not known</button>` : 'Set the hands if your mother told you. If she did not, leave it, and I will work around the hole.'; if ($('#unknown')) $('#unknown').onclick = () => { f.known = false; say(); }; }
  $('#half').onclick = e => { const x = e.target.closest('[data-half]'); if (x) put(f.h % 12 + +x.dataset.half, f.mi); }; say();
  const sex = () => document.querySelectorAll('[data-sex]').forEach(x => x.setAttribute('aria-pressed', x.dataset.sex === f.sex)); $('#sex').onclick = e => { const x = e.target.closest('[data-sex]'); if (x) { f.sex = x.dataset.sex; sex(); } }; sex();
  f.city = cityFinder($('#b-city'), cities, c => { f.place = c; $('#birth-error').textContent = ''; scene.lookAt(c.lat, c.lon, scene.fit(20)); S.mark = c; dirty = true; }, f.place);
  $('#cast').onclick = () => { if (!f.city.value) { $('#birth-error').textContent = f.city.input.value ? 'Nadir has never been there, and Nadir has been everywhere. Name a larger city near it, or press the globe.' : 'Everyone is from somewhere. Name the city.'; f.city.input.focus(); return; }
    const c = f.city.value, z = n => String(n).padStart(2, '0'), made = { date: `${f.y}-${z(f.m)}-${z(f.d)}`, time: f.known ? `${z(f.h)}:${z(f.mi)}` : '', sex: f.sex, place: { name: c.name, country: c.country, lat: c.lat, lon: c.lon, tz: c.tz } }; store.set(KEY, made); form = null; S.mark = null; cast(made); };
}
function hoursWheel(d) {
  const P = (r, a) => `${(r * Math.sin(a * Math.PI / 180)).toFixed(2)} ${(-r * Math.cos(a * Math.PI / 180)).toFixed(2)}`, now = nowUt(), told = new Set(S.told?.key === toldKey() ? S.told.r.hours.map(h => h.i) : []), cur = isToday() ? d.hours.find(h => now >= h.from && now < h.to) : null;
  return `<div class="hours"><svg viewBox="-150 -150 300 300" role="img" aria-label="The planetary hours, sunrise at left">${d.hours.map(h => { const a = -90 + h.i * 15, b = a + 15, [x, y] = P(127, a + 7.5).split(' '); return `<g data-hour="${h.i}" class="${h.day ? '' : 'night'} ${h === cur ? 'now' : ''} ${told.has(h.i) ? 'told' : ''}"><path d="M${P(106, a)}A106 106 0 0 1 ${P(106, b)}L${P(148, b)}A148 148 0 0 0 ${P(148, a)}Z"/><text x="${x}" y="${+y + 5.5}">${GLYPH[h.ruler]}</text></g>`; }).join('')}
    <text class="mid" y="-8" id="hr-name"></text><text class="sub" y="18" id="hr-span"></text></svg></div>`;
}
function sayHour(i) { if (!d0 || !$('#hr-name')) return; const now = nowUt(), h = i != null ? d0.hours[i] : (isToday() && d0.hours.find(h => now >= h.from && now < h.to)) || d0.hours[0]; $('#hr-name').textContent = `Hour of ${h.ruler === 'Sun' || h.ruler === 'Moon' ? 'the ' : ''}${h.ruler}`; $('#hr-span').textContent = `${clock(h.from, S.here.tz)} to ${clock(h.to, S.here.tz)}`; }
const VERB = { joins: 'upon', aids: 'aids', contests: 'against', blesses: 'blesses', faces: 'facing' };
function report(r) {
  const tz = S.here.tz; return `<article class="report"><p class="day">Work order ${ticket(d0.jdn, d0.days)}<br>${localDay(seanceDay())}</p><h2>${esc(r.title)}</h2><p class="omen">${esc(r.omen)}</p>${r.verdict.map(v => `<p class="verdict">${esc(v)}</p>`).join('')}
    ${r.hours.length ? `<h3>Your adjustments</h3><ul class="list told-hours">${r.hours.map(h => { const x = d0.hours[h.i]; return `<li><button data-go="${(x.from + x.to) / 2}"><span class="g">${GLYPH[x.ruler]}</span><b>${esc(h.name && cap(h.name))}</b><small>${clock(x.from, tz)} to ${clock(x.to, tz)}</small><span>${esc(h.act)}${h.refuse ? `<em>${esc(h.refuse)}</em>` : ''}</span></button></li>`; }).join('')}</ul>` : ''}
    ${r.signs.length ? `<h3>How you will know it took</h3><ul class="list signs">${r.signs.map(s => `<li><b>${esc(s.sign)}</b><span>${esc(s.means)}</span></li>`).join('')}</ul>` : ''}
    ${r.concord.length ? `<h3>Lodgers who will swear to it</h3><ul class="list concord">${r.concord.map((c, i) => `<li><button data-concord="${i}" aria-pressed="${S.concord === c.ids}" title="Show them on the globe"><span class="set">${c.ids.map(sigil).join('')}</span><span>${esc(c.claim)} <small>${c.ids.map(x => esc(byId[x].name)).join(', ')}</small></span></button></li>`).join('')}</ul>` : ''}
    ${Object.keys(r.keys).length ? '<h3>Carry these</h3>' : ''}<dl class="keys">${[['colour', 'Colour'], ['number', 'Number'], ['direction', 'Face'], ['object', 'In the pocket'], ['word', 'Leave unsaid']].filter(([k]) => r.keys[k]).map(([k, n]) => `<dt>${n}</dt><dd>${esc(cap(r.keys[k]))}</dd>`).join('')}</dl>${r.daughter ? `<p class="daughter"><b>${esc(r.daughter.name)}, from the back room:</b> “${esc(r.daughter.says)}”</p>` : ''}${r.seal ? `<p class="sealing">${esc(r.seal)}</p>` : ''}<div class="stamp" aria-label="Stamped: trued by Perihelion and Daughters"><b>Trued</b><span>Perihelion & Daughters</span></div></article>`;
}
function seancePanel() {
  if (!S.natal || form) return birthPanel();
  const b = S.birth, today = isToday(), day = localDay(seanceDay()), away = Math.abs(S.ut - seanceDay()) > 1 && !S.travel, told = S.told?.key === toldKey() ? S.told.r : null;
  d0 = dossier(S.natal, seanceDay(), S.here, S.conv, today);
  const top = `<div class="sitter"><p>Born ${dateName(S.natal.jdn)}${b.time ? ` at ${clock(S.natal.ut, b.place.tz)}` : ''} in ${esc(b.place.name)}</p><button class="plain" data-act="change">Change</button><button class="plain" data-act="forget">Burn my ticket</button></div>`;
  if (S.seance) return `${top}<div class="listen" role="status"><div id="ls-sigil">${sigil('babylon')}</div><p class="mute" style="min-height:0;margin:0">Mother is knocking on the door of</p><h3 id="ls-name">Babylonian</h3><p id="ls-head"></p><button class="plain" data-act="hush">Climb down off the bench</button></div>`;
  const offer = told ? '' : `${today ? '' : `<h2>${day}</h2>`}<div class="counter">${portrait()}<p>${today ? greeting(d0.hours.find(h => nowUt() >= h.from && nowUt() < h.to) ?? d0.hours.at(-1)) : 'You want a day that is not today. That is extra, but I like your face.'}</p></div>${gauge(outOfTrue(d0))}<button class="seal" data-act="open">True me up</button><p class="error" role="alert" style="margin-top:12px">${esc(S.fault ?? '')}</p><p class="mute" style="font-size:15.5px;margin-top:12px">Mother’s voice is Claude. Getting on the bench sends it your birth date, hour and city.</p>`;
  return `${top}${told ? gauge(outOfTrue(d0), true) + report(told) : offer}${!today ? '<p><button class="plain" data-act="day-now">Read today instead</button></p>' : away ? `<p><button class="plain" data-act="day-map">Read ${localDay(S.ut)} instead</button></p>` : ''}
    <h3>${today ? 'The hours of today' : `The hours of ${day}`}</h3><div class="mute" style="margin-bottom:8px">Counted from sunrise in ${esc(S.here.name)}. <button class="plain" data-act="move">I am elsewhere</button><span id="here-city"></span></div>${hoursWheel(d0)}
    <h3>What is leaning on you</h3><ul class="list contacts">${d0.contacts.map(c => `<li><span class="g" style="color:${css(COLOR[c.p])}">${GLYPH[c.p]}${GLYPH[c.n] ?? ''}</span><span>${c.p} ${VERB[c.verb]} your ${c.n}</span><small>${orb(c.o)}, ${c.closing ? 'closing' : 'parting'}</small></li>`).join('') || '<li>No planet stands near your nativity.</li>'}</ul>
    ${d0.moon.length ? `<h3>The Moon’s house calls</h3><ul class="list contacts">${d0.moon.map(x => `<li><span>${clock(x.ut, S.here.tz)}</span><span>${cap(x.verb)} your ${x.n}</span>${goto(x.ut, 'See it')}</li>`).join('')}</ul>` : ''}
    <p class="credit">City names from <a href="https://www.geonames.org/">GeoNames</a>, CC BY 4.0.</p>`;
}
let sampler = null, hush = null;
function voice() { return sampler ??= (async () => { for (let i = 0; i < 48 && !window.claude?.use; i++) await new Promise(r => setTimeout(r, 250)); const s = await window.claude?.use('sample'); if (!s) throw Object.assign(new Error('no voice'), { code: 'absent' }); return s; })().catch(e => { sampler = null; throw e; }); }
const FAULT = { rate_limited: 'There is a queue out to the horse trough. Come back within the hour.', refused: 'Mother looked at you for some time and went to put the kettle on. Ask again.', absent: 'Mother has stepped out. The girls have left your measurements below.' };
async function openSeance() {
  const mine = S.natal, key = toldKey(), d = dossier(S.natal, seanceDay(), S.here, S.conv, isToday()), prompt = seancePrompt(d, S.natal, S.birth), ctl = hush = new AbortController(), timer = setTimeout(() => ctl.abort(), 150000); let r = null;
  S.fault = null; S.concord = null; S.sel = null; closeSheet(); S.seance = performance.now(); setLens('sky'); S.tab = 'seance'; render(); let k = 0;
  const names = setInterval(() => { const t = TRADITIONS[k++ % 30], n = $('#ls-name'); if (n) { n.textContent = t.name; $('#ls-sigil').innerHTML = sigil(t.id); $('#ls-head').textContent = read(t, mine).head; } }, 1250);
  try { const sample = await voice(); for (let go = 0; go < 2 && !r; go++) { let text = ''; try { ({ text } = await sample(prompt, { signal: ctl.signal })); } catch (e) { if (go || ctl.signal.aborted || e.code in FAULT) throw e; } r = readSeance(mend(text)); } if (!r) throw new Error('garbled'); }
  catch (e) { if (ctl.quiet) S.fault = null; else { console.warn('séance', e.code ?? e.name, e.message); S.fault = FAULT[e.code] ?? (ctl.signal.aborted ? 'Mother fell asleep mid-sentence. Ask again, louder.' : 'The lodgers began to argue and Mother lost her place. Ask again.'); } }
  clearInterval(names); clearTimeout(timer); if (hush === ctl) { S.seance = null; hush = null; } if (S.natal !== mine || hush) return; dirty = true; if (r) { S.told = { key, r }; store.set(TOLD, S.told); } if (S.tab === 'seance' && !form) render();
}
function endSeance() { if (hush) { hush.quiet = true; hush.abort(); hush = null; } S.seance = null; dirty = true; }

const TABS = [['seance', 'The bench'], ['thirty', 'Lodgers'], ['moments', 'Moments'], ['places', 'Places']];
function render(keep) {
  const p = $('#panel'), top = p.scrollTop; document.querySelectorAll('.tabs [data-tab]').forEach(b => { const on = b.dataset.tab === S.tab; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; }); p.setAttribute('aria-labelledby', 't-' + S.tab);
  p.innerHTML = { seance: seancePanel, thirty: thirtyPanel, moments: momentsPanel, places: placesPanel }[S.tab](); p.scrollTop = keep ? top : 0; if ($('#cast')) mountBirth(); sayHour();
}
const live = () => S.tab === 'thirty';

// ---------- lenses, hover cards and sheets ----------
const key = o => `<div class="key">${o.map(([n, c]) => `<i style="--c:${css(c)}">${n}</i>`).join('')}</div>`;
const LENS = { sky: ['Heavens', () => 'The seven wheels. Touch a planet to see where it sits on each. Do not touch the rings. Fine, touch the rings.'], web: ['Contacts', () => 'Every angle the planets hold tonight. The brighter the bridge, the nearer to exact.' + key(Object.values(ASPECT).map(([n, c]) => [n, c]))], descent: ['Descent', () => 'Who taught whom, and who denies it. Run time back and watch the lodgers move out.'],
  fortune: ['Ground', () => (S.natal?.timeKnown ? 'Where the planets pressed hardest at your birth.' : 'Where the planets press hardest at this minute.') + ' The taller the quill, the louder the place.'], life: ['Life', () => 'One coil for each year, from birth at the foot to a hundred at the crown. It swells where the lodgers agree.'] };
function drawLenses() { $('#lenses').innerHTML = LENSES.map(l => `<button type="button" data-lens="${l}" aria-pressed="${l === S.lens}">${icon(l)}${LENS[l][0]}</button>${l === S.lens ? `<div class="about">${LENS[l][1]()}</div>` : ''}`).join(''); }
function setLens(l, keepCam) { if (l === 'life' && !S.natal) { S.tab = 'seance'; render(); S.fault = null; $('#panel').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); const e = $('#birth-error'); if (e) e.textContent = 'I cannot wind a spring with no beginning. Set your birth first.'; return; } S.lens = l; closeSheet(); $('#tip').hidden = true; if (l !== 'descent') S.concord = null; S.onlyPlanet = null; drawLenses(); scene.set({ ut: S.ut, spin: spinNow(), place: S.birth?.place ?? null, here: S.here }); scene.setLens(l, keepCam); dirty = true; }
const NATURE = { Sun: 'The king and the lamp. What must be seen.', Moon: 'The mother of tides. Body, memory and crowds.', Mercury: 'The scribe. Trade, wit and theft.', Venus: 'The lover and the peacemaker. Pleasure, and its price.', Mars: 'The iron one. Severance, heat and will.', Jupiter: 'The judge. Increase and mercy.', Saturn: 'The keeper of the gate. Time, debt and stone.', Uranus: 'The breaker of towers.', Neptune: 'The drowner and the dreamer.', Pluto: 'The lord beneath. What is buried and does not stay so.' };
const ANGLE = { rising: 'rose', setting: 'set', overhead: 'stood overhead', underfoot: 'lay underfoot' };
const nearest = (lat, lo, max = 4000) => { let best = null, d = 1e9; const c = Math.cos(lat * Math.PI / 180); for (const x of cities.slice(0, max)) { const q = Math.hypot(x.lat - lat, wrap(x.lon - lo) * c); if (q < d) { d = q; best = x; } } return { c: best, d }; };
function crossing(f, step, n) { let a = f(S.ut); for (let i = 1; i <= n; i++) { const t = S.ut + i * step, b = f(t); if (b !== a) { let lo = t - step, hi = t; for (let k = 0; k < 16; k++) { const c = (lo + hi) / 2; f(c) === a ? lo = c : hi = c; } return { ut: hi, to: b }; } } return null; }
function cardFor(o, full) {
  const pos = scene.pos, pairs = P => `<dl class="pairs">${P.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`, g = n => `<span class="g" style="color:${css(COLOR[n])}">${GLYPH[n]}</span>`;
  switch (o.kind) {
    case 'planet': { const l = pos[o.name].lon, back = wrap(lon(o.name, S.ut + .5) - l) < 0, seats = Object.entries(RINGS).map(([id, r]) => [r.name, esc(r.labels[cellAt(id, l, S.ut)])]); let h = `<h4>${g(o.name)}${o.name}</h4><p>${deg(l)}${back ? ', moving backward' : ''}</p>`; if (!full) return h + pairs(seats.slice(1, 4)) + '<p class="mute">Press for all seven seats.</p>';
      const slow = ['Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'].includes(o.name), c = crossing(t => Math.floor(mod(lon(o.name, t), 360) / 30), o.name === 'Moon' ? .25 : slow ? 12 : 1, slow ? 900 : 260); return h + `<p>${NATURE[o.name]}</p>${pairs(seats)}${S.natal ? `<p>At your birth it stood at ${S.natal.pos[o.name] ? deg(S.natal.pos[o.name].lon) : 'a place unseen'}.</p>` : ''}${c ? `<p>Enters ${SIGNS[c.to]} on ${localDay(c.ut)}.</p>${goto(c.ut, 'Go to the crossing')}` : ''}`; }
    case 'natal': { const l = S.natal.pos[o.name].lon, hit = PLANETS.filter(p => pos[p]).flatMap(p => [0, 60, 90, 120, 180].map(a => [p, a, Math.abs(Math.abs(wrap(pos[p].lon - l)) - a)])).filter(x => x[2] < 3).sort((a, b) => a[2] - b[2]); return `<h4>${g(o.name)}Your ${o.name}</h4><p>${deg(l)}, fixed there since your birth.</p>${full ? `<p>${NATURE[o.name]}</p>` : ''}${hit.length ? pairs(hit.slice(0, full ? 6 : 2).map(([p, a, q]) => [`${p} ${ASPECT[a][0]}`, orb(q)])) : '<p>Nothing touches it now.</p>'}`; }
    case 'cell': { const R = RINGS[o.ring], inside = PLANETS.filter(p => pos[p] && cellAt(o.ring, pos[p].lon, S.ut) === o.i), mine = S.natal ? Object.keys(S.natal.pos).filter(p => cellAt(o.ring, S.natal.pos[p].lon, S.ut) === o.i) : []; const h = `<h4>${o.ring === 'tropical' ? `<span class="g">${SIGN_GLYPH[o.i]}</span>` : ''}${esc(R.labels[o.i])}</h4><p>${esc(R.name)}, ${o.i + 1} of ${R.labels.length}</p>${pairs([...(inside.length ? [['Seated here', inside.join(', ')]] : []), ...(mine.length ? [['Yours', mine.join(', ')]] : [])])}`; if (!full) return h;
      const st = t => RINGS[o.ring].starts(t)[o.i]; let t = S.ut + mod(st(S.ut) - lon('Sun', S.ut), 360) / .98565; for (let k = 0; k < 4; k++) t += wrap(st(t) - lon('Sun', t)) / .98565; const T = TRADITIONS.find(x => x.ring === o.ring && o.ring !== 'tropical'); return h + `<p>The Sun enters on ${localDay(t)}.</p>${goto(t, 'Go to that day')}${T ? `<button class="plain" data-trad="${T.id}">Visit the ${esc(T.name)} lodger</button>` : ''}`; }
    case 'aspect': { const [w, c] = ASPECT[o.deg], h = `<h4>${g(o.a)}${g(o.b)}${cap(w)}</h4><p>${o.a} and ${o.mine ? 'your ' : ''}${o.b}, ${orb(o.orb)} from exact.</p>`; if (!full) return h; const e = o.mine ? nextExact(o.a, S.natal.pos[o.b].lon, o.deg, S.ut - 30, 260) : (() => { let b = [9, S.ut]; const fast = [o.a, o.b].includes('Moon'), st = fast ? .04 : .5; for (let t = S.ut - 160 * st; t < S.ut + 160 * st; t += st) { const q = Math.abs(Math.abs(wrap(lon(o.a, t) - lon(o.b, t))) - o.deg); if (q < b[0]) b = [q, t]; } return b[1]; })(); return h + `<p>${NATURE[o.a]} ${NATURE[o.b]}</p><p>Nearest to exact on ${localDay(e)}.</p>${goto(e, 'Go to that hour')}`; }
    case 'line': return `<h4>${g(o.planet)}${o.planet} ${o.angle}</h4><p>${S.natal?.timeKnown ? `Along this line ${o.planet} ${ANGLE[o.angle]} at the minute you were born.` : `Along this line ${o.planet} is ${o.angle} now.`}</p>${full ? `<p>${NATURE[o.planet]}</p>` : ''}`;
    case 'quill': { const { c, d } = nearest(o.lat, o.lon); return `<h4>${g(o.planet)}${d < 6 ? `${d > 1.5 ? 'Near ' : ''}${esc(c.name)}` : 'Open water'}</h4><p>${o.planet} ${o.angle} is loudest here.</p>${full ? `<p>${NATURE[o.planet]}</p>${pairs((S.natal?.timeKnown ? lineOffsets(S.natal, o.lat, o.lon) : lineOffsets(current(), o.lat, o.lon)).slice(0, 4).map(x => [`${x.planet} ${x.angle}`, `${orb(x.off)} away`]))}` : ''}`; }
    case 'pin': { const t = byId[o.id]; return `<h4>${sigil(t.id)}${esc(t.name)}</h4><p>${esc(t.place)}. ${esc(t.era)}.</p>${pairs([...(S.natal ? [['You', esc(read(t, S.natal).head)]] : []), ['This day', esc(read(t, current()).head)]])}`; }
    case 'spot': return o.what === 'born' ? (q => q ? `<h4>Your birthplace</h4><p>${esc(q.name)}, ${esc(q.country)}</p>` : '')(S.mark ?? S.birth?.place) : `<h4>Where you sit</h4><p>${esc(S.here.name)}, ${esc(S.here.country)}</p>`;
    case 'descent': return `<h4>${sigil(o.a)}${sigil(o.b)}${o.year < 0 ? `${-o.year} BCE` : o.year}</h4><p><b>${esc(byId[o.a].name)} to ${esc(byId[o.b].name)}.</b> ${esc(o.text)}</p>${full ? `<button class="plain" data-trad="${o.a}">Visit the teacher</button><button class="plain" data-trad="${o.b}">Visit the pupil</button>` : ''}`;
    case 'peak': return `<h4>${monthOf(o.peak.ut)}</h4><p>${cap(ageAt(o.peak.ut))}. ${o.peak.traditions} lodgers agree.</p>${force(o.peak.score / S.conv.max)}<div class="moment" style="border:0;padding:0">${full ? omens(o.peak.events, 5) : `<p>${o.peak.events.slice(0, 3).map(e => esc(e.title)).join('. ')}.</p>`}</div>${full ? goto(o.peak.ut) : ''}`;
    case 'bead': return `<h4>${sigil(o.e.tid)}${esc(o.e.title)}</h4><p>${utName(o.e.ut)}, ${ageAt(o.e.ut)}</p>${full ? `<p>${esc(o.e.text)}</p>${goto(o.e.ut)}` : ''}`;
    case 'wheel': return `<h4>${sigil(o.t)}${esc(o.label)}</h4><p>${o.on ? 'Governs this day.' : ''} ${o.birth ? 'Governed your birth.' : ''}${!o.on && !o.birth ? 'Waiting its turn.' : ''}</p>`;
    case 'fame': return `<h4>${esc(o.f.title)}</h4><p>${utName(o.f.ut)}</p><p>${esc(o.f.text)}</p>`;
  }
  return '';
}
function placeCard(el, x, y, W, H) { const w = el.offsetWidth, h = el.offsetHeight; let l = x + 20, t = y + 16; if (l + w > W - 8) l = x - w - 16; if (t + h > H - 8) t = y - h - 14; el.style.transform = `translate(${Math.round(Math.max(8, Math.min(W - w - 8, l)))}px,${Math.round(Math.max(8, Math.min(H - h - 8, t)))}px)`; }
let tipped = null; const fine = matchMedia('(hover: hover)');
function onHover(o, x, y) { const el = $('#tip'); if (!o || !fine.matches || S.seance || !$('#sheet').hidden) { el.hidden = true; tipped = null; return; } if (tipped !== o) { tipped = o; el.innerHTML = cardFor(o); } el.hidden = false; placeCard(el, x, y, $('.stage').clientWidth, $('.stage').clientHeight); }
function closeSheet() { $('#sheet').hidden = true; S.focus = null; dirty = true; }
function onPick(o, x, y, ground) {
  if (form || S.tab === 'seance' && !S.natal) { if (ground) { const { c } = nearest(ground.lat, ground.lon, 18400); form.place = c; form.city.set(c); S.mark = c; $('#birth-error').textContent = ''; dirty = true; } return; }
  $('#tip').hidden = true; if (!o || S.seance) return closeSheet(); if (o.kind === 'pin' && S.lens !== 'descent') return select(o.id);
  const el = $('#sheet'); el.innerHTML = `<button class="shut" aria-label="Close">×</button>${cardFor(o, true)}${o.kind === 'pin' ? `<button class="plain" data-trad="${o.id}">Knock on this door</button>` : ''}`; el.hidden = false; el.scrollTop = 0; S.focus = o.kind === 'planet' ? o.name : null; if (o.planet) S.onlyPlanet = o.planet; dirty = true; placeCard(el, x, y, $('.stage').clientWidth, $('.stage').clientHeight);
}

// ---------- time ----------
function showClock() {
  const m = current(), l = $('#line'), fast = S.travel || S.play && S.speed >= 1; $('#date-text').textContent = `${m.d} ${MONTHS[m.m - 1]} ${yearName(m.y)}`;
  $('#time-text').textContent = fast ? (S.natal && S.ut > S.natal.ut && S.ut < S.natal.ut + 130 * YEAR ? cap(ageAt(S.ut)) : '') : atBirth() ? (S.natal.timeKnown ? `The minute of your birth, ${clock(S.ut, S.birth.place.tz)}` : 'The day of your birth') : `${clock(S.ut, S.here.tz)}, ${S.here.name} time${fromJdn(m.jdn).julian ? ', Julian calendar' : ''}`;
  l.setAttribute('aria-valuenow', Math.round(utYear(S.ut))); l.setAttribute('aria-valuemin', -3113); l.setAttribute('aria-valuemax', 5000); l.setAttribute('aria-valuetext', $('#date-text').textContent);
}
function settle() { if (S.spin !== null) { S.ut = clampUt(S.ut + wrap(S.spin - gmst(S.ut)) / 360.9856); S.spin = null; } }
function run(dir, rate) { if (S.travel) finishTravel(); settle(); S.play = dir; S.speed = rate; if (dir && rate >= 1) S.spin = gmst(S.ut); dirty = true; if (!dir && live()) render(true); }
function halt() { shuttle.set(0, true); if (S.play) run(0, 0); }
function finishTravel() { S.ut = S.travel.to; S.spin = null; S.travel = null; dirty = true; }
function travel(to, ms = 2000) { halt(); to = clampUt(to); if (still) ms = 1; S.travel = { from: S.ut, to, t0: performance.now(), ms, s0: spinNow(), turn: wrap(gmst(to) - spinNow()) }; const [a, b] = S.view, w = b - a; if (to < a || to > b) S.viewGoal = [to - w / 2, to + w / 2]; }
let lastPanel = 0, lastFrame = performance.now(), lastDraw = 0;
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (t - lastFrame) / 1000); lastFrame = t; let moved = false;
  if (S.travel) { const v = S.travel, k = Math.max(0, Math.min(1, (t - v.t0) / v.ms)), e = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; S.ut = v.from + (v.to - v.from) * e; S.spin = v.s0 + v.turn * e; moved = true; if (k === 1) { finishTravel(); if (live() || S.tab === 'seance' && !form && !S.seance) render(true); } }
  else if (S.play) { const n = clampUt(S.ut + S.play * S.speed * dt); if (n === S.ut) halt(); S.ut = n; moved = true; if (S.play > 0 && S.ut > S.view[1] || S.play < 0 && S.ut < S.view[0]) { const w = S.view[1] - S.view[0]; S.view = [S.ut - w / 2, S.ut + w / 2]; } }
  if (S.viewGoal) { S.view = S.view.map((x, i) => x + (S.viewGoal[i] - x) * .14); if (Math.abs(S.view[0] - S.viewGoal[0]) < (S.view[1] - S.view[0]) / 900) { S.view = S.viewGoal; S.viewGoal = null; } moved = true; }
  const changed = moved || dirty; if (changed) { scene.set({ ut: S.ut, spin: spinNow(), natal: S.natal, sel: S.sel, place: S.mark ?? S.birth?.place ?? null, here: S.here, conv: S.conv, concord: S.concord, seance: S.seance, focus: S.focus, now: current(), onlyPlanet: S.onlyPlanet, rushing: !!S.travel || S.play && S.speed > 700 }); showClock(); drawLine(); }
  const alive = scene.tick(t); if (changed || scene.goal || alive && t - lastDraw > 30) { lastDraw = t; scene.draw(); } dirty = false;
  if (S.play && live() && t - lastPanel > 400) { lastPanel = t; const r = $('#reading'); if (r) { if (!(S.natal && S.which !== 'date')) r.innerHTML = facts(read(byId[S.sel], current())); } else document.querySelectorAll('.trads [data-trad]').forEach(b => { b.querySelector(S.natal ? 'i' : 'span').textContent = read(byId[b.dataset.trad], current()).head; }); }
}

// ---------- the line of years ----------
const line = $('#line'), g = line.getContext('2d'); let marks = [];
function drawLine() {
  const r = devicePixelRatio || 1, w = line.clientWidth, h = line.clientHeight; if (line.width !== Math.round(w * r)) line.width = Math.round(w * r); if (line.height !== Math.round(h * r)) line.height = Math.round(h * r);
  g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); const [a, b] = S.view, X = u => (u - a) / (b - a) * w, base = h - 24; marks = []; const span = (b - a) / YEAR, steps = [.25, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000], step = steps.find(s => span / s < w / 70) ?? 2000;
  g.font = '500 15px "Alegreya Sans"'; g.textAlign = 'center'; for (let y = Math.ceil(utYear(a) / step * 5) / 5 * step; y <= utYear(b); y += step / 5) { const x = X((y - 2000) * YEAR), big = Math.abs(y / step - Math.round(y / step)) < .01; g.fillStyle = big ? '#f6bc3e' : '#a97c33'; g.fillRect(x, base, 1, big ? 8 : 4); if (big && step >= 1 && x > 18 && x < w - 18) { g.fillStyle = '#d6c9f2'; g.fillText(yearName(Math.round(y)), x, h - 2); } }
  g.fillStyle = '#a97c33'; g.fillRect(0, base, w, 1); g.font = '500 17px "Grenze Gotisch"';
  if (S.conv) {
    const c = S.conv, k = (base - 32) / c.max, n = c.curve.length, y = i => base - c.curve[i] * k, s = Math.max(1, Math.floor(n / w / 2)); g.beginPath(); g.moveTo(X(c.from), base); for (let i = 0; i < n; i += s) { let v = 0; for (let j = i; j < Math.min(n, i + s); j++) v = Math.max(v, c.curve[j]); g.lineTo(X(c.from + i * c.step), base - v * k); } g.lineTo(X(c.from + n * c.step), base); g.closePath();
    const f = g.createLinearGradient(0, 20, 0, base); f.addColorStop(0, '#f6bc3e'); f.addColorStop(.55, '#c0408a'); f.addColorStop(1, '#3a2a94'); g.fillStyle = f; g.fill();
    if (S.natal.ut > a) { g.fillStyle = '#fff'; g.fillRect(X(S.natal.ut), base - 30, 1.5, 30); g.textAlign = 'left'; g.fillText('Born', X(S.natal.ut) + 5, base - 19); g.textAlign = 'center'; }
    const used = [[X(S.ut) - 4, X(S.ut) + 4]]; c.peaks.forEach(p => { const x = X(p.ut), py = y(p.i); if (x < 0 || x > w) return; marks.push({ x, ut: p.ut, o: { kind: 'peak', peak: p } }); g.fillStyle = '#ff5436'; g.beginPath(); g.moveTo(x, py - 6); g.lineTo(x + 5, py); g.lineTo(x, py + 6); g.lineTo(x - 5, py); g.fill(); const t = p.events[0].title, tw = g.measureText(t).width / 2 + 7, cx = Math.max(tw, Math.min(w - tw, x)); if (used.every(u => cx + tw < u[0] || cx - tw > u[1])) { used.push([cx - tw, cx + tw]); g.fillStyle = '#fff'; g.fillText(t, cx, py - 11); } });
  } else { const used = []; FAMOUS.forEach(f => { const x = X(f.ut); if (x < 0 || x > w) return; marks.push({ x, ut: f.ut, o: { kind: 'fame', f } }); g.fillStyle = '#f6bc3e'; g.beginPath(); g.moveTo(x, base - 6); g.lineTo(x + 5, base); g.lineTo(x, base + 6); g.lineTo(x - 5, base); g.fill(); const tw = g.measureText(f.title).width / 2 + 7, cx = Math.max(tw, Math.min(w - tw, x)); for (let row = 0; row < 3; row++) if (used.every(u => u[2] !== row || cx + tw < u[0] || cx - tw > u[1])) { used.push([cx - tw, cx + tw, row]); g.fillStyle = '#fff'; g.fillText(f.title, cx, base - 14 - row * 20); break; } }); }
  const x = X(S.ut); g.fillStyle = '#ff5436'; g.fillRect(x - 1, 0, 2, base + 6); g.beginPath(); g.arc(x, 5, 5, 0, 7); g.fill();
}
const at = e => e.clientX - line.getBoundingClientRect().left, toUt = x => S.view[0] + x / line.clientWidth * (S.view[1] - S.view[0]), markAt = x => marks.filter(k => Math.abs(k.x - x) < 9).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0]; let drag = null;
line.addEventListener('pointerdown', e => { halt(); drag = { x: at(e), moved: false }; line.setPointerCapture(e.pointerId); $('#tip').hidden = true; });
line.addEventListener('pointermove', e => { const x = at(e); if (!drag) { const m = markAt(x), el = $('#tip'); if (m && fine.matches) { if (tipped !== m.o) { tipped = m.o; el.innerHTML = cardFor(m.o); } el.hidden = false; placeCard(el, x + line.offsetLeft, scene.parent.clientHeight, $('.stage').clientWidth, scene.parent.clientHeight); } else el.hidden = true; return; } if (!drag.moved && Math.abs(x - drag.x) < 4) return; if (!drag.moved) { if (S.travel) finishTravel(); S.spin = gmst(S.ut); } drag.moved = true; S.ut = clampUt(toUt(Math.max(0, Math.min(line.clientWidth, x)))); dirty = true; });
line.addEventListener('pointerup', e => { if (!drag) return; const x = at(e); if (drag.moved) { settle(); if (live() || S.tab === 'seance' && !form && !S.seance) render(true); } else travel(markAt(x)?.ut ?? toUt(x)); drag = null; dirty = true; });
line.addEventListener('pointercancel', () => { settle(); drag = null; }); line.addEventListener('pointerleave', () => { if (!drag) $('#tip').hidden = true; });
line.addEventListener('wheel', e => { e.preventDefault(); S.viewGoal = null; const w0 = S.view[1] - S.view[0]; if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) S.view = S.view.map(v => v + e.deltaX / line.clientWidth * w0); else { const c = toUt(at(e)), f = Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .004); if (w0 * f < YEAR || w0 * f > 8200 * YEAR) return; S.view = S.view.map(v => c + (v - c) * f); } dirty = true; }, { passive: false });
line.addEventListener('keydown', e => { const d = { ArrowRight: 30.4, ArrowLeft: -30.4, PageUp: YEAR, PageDown: -YEAR }[e.key]; if (d) { e.preventDefault(); travel((S.travel?.to ?? S.ut) + d, 300); } }); new ResizeObserver(() => dirty = true).observe(line);
$('#today').onclick = () => travel(nowUt());
addEventListener('pointermove', e => { const m = $('.mother .pupils'); if (!m) return; const b = m.closest('svg').getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2, r = Math.hypot(x, y) || 1, k = Math.min(4.5, r / 40); m.style.transform = `translate(${x / r * k}px,${y / r * k}px)`; });
const J = {}; const shutJump = () => { $('#jump').hidden = true; $('#now-date').setAttribute('aria-expanded', false); };
function openJump() { if (!$('#jump').hidden) return shutJump(); const c = current(), days = () => J.m.value === 2 ? 29 : [4, 6, 9, 11].includes(J.m.value) ? 30 : 31; $('#jump').hidden = false; $('#now-date').setAttribute('aria-expanded', true);
  if (!J.d) { J.d = new Drum($('#j-day'), { min: 1, max: 31, value: 1, loop: true, label: 'Day' }); J.m = new Drum($('#j-month'), { min: 1, max: 12, value: 1, loop: true, format: v => MONTHS[v - 1], label: 'Month', onChange: () => J.d.limit(days()) }); J.y = new Drum($('#j-year'), { min: -3113, max: 5000, value: 2000, format: yearName, label: 'Year' }); }
  J.m.set(c.m); J.d.set(c.d); J.y.set(c.y); $('#j-year').focus(); }
$('#now-date').onclick = openJump; $('#jump-go').onclick = () => { const [y, m, d] = [J.y.value, J.m.value, J.d.value], jul = toJdn(y, m, d, true) < 2299161, h = current().hour, n = toJdn(y, m, d, jul) - J2000 - .5 + h / 24; travel(n - zoneOffset(S.here.tz, n) / 24); shutJump(); $('#now-date').focus(); };
$('#jump').onkeydown = e => { if (e.key === 'Escape') { shutJump(); $('#now-date').focus(); } if (e.key === 'Enter' && e.target.className === 'drum') $('#jump-go').click(); };
document.addEventListener('pointerdown', e => { if (!$('#jump').hidden && !e.target.closest('#jump, #now-date')) shutJump(); }); document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#sheet').hidden) closeSheet(); });

// ---------- casting ----------
async function cast(b, fresh = true) {
  endSeance(); const [y, m, d] = b.date.split('-').map(Number), [h, mi] = (b.time || '12:00').split(':').map(Number), ut = localToUt(y, m, d, h + mi / 60, b.place.tz);
  Object.assign(S, { birth: b, natal: new Moment(ut, b.place, !!b.time), events: null, conv: null, cityLines: null, which: 'birth', view: [ut - 4 * YEAR, ut + (LIFE + 2) * YEAR], viewGoal: null, sel: null, day: null, fault: null, concord: null, told: store.get(TOLD) }); dirty = true; S.tab = 'seance'; render(); drawLenses(); if (fresh) { travel(nowUt(), 1); setLens('sky'); }
  const mine = S.natal, events = await findMoments(mine, { sex: b.sex }); if (S.natal !== mine) return; S.events = events; S.conv = converge(events, mine.ut); dirty = true; if (S.tab === 'moments') render();
}
function forget() { endSeance(); store.drop(KEY); store.drop(TOLD); form = null; Object.assign(S, { birth: null, natal: null, events: null, conv: null, cityLines: null, onlyPlanet: null, told: null, day: null, concord: null, view: [nowUt() - 60 * YEAR, nowUt() + 60 * YEAR] }); setLens('sky'); render(); }
function findHere() { // the visitor's own clock, and the greatest city that keeps it
  const canon = z => { try { return new Intl.DateTimeFormat('en', { timeZone: z }).resolvedOptions().timeZone; } catch { return z; } }, tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', kept = store.get(HERE), pack = c => ({ name: c.name, country: c.country, lat: c.lat, lon: c.lon, tz: c.tz }); if (kept?.tz === tz && kept.name) return kept;
  const u = nowUt(), same = c => zoneOffset(c.tz, u) === zoneOffset(tz, u) && zoneOffset(c.tz, u + 182) === zoneOffset(tz, u + 182), c = cities.find(c => c.tz === tz) ?? cities.find(c => canon(c.tz) === canon(tz)) ?? cities.find(same); return c ? { ...pack(c), tz } : { name: tz.split('/').pop().replace(/_/g, ' '), country: '', lat: 0, lon: 0, tz };
}

// ---------- hands ----------
function select(id) { const t = byId[id]; S.sel = id; S.tab = 'thirty'; S.onlyPlanet = null; S.concord = null; if (S.lens !== 'sky') { S.lens = 'sky'; drawLenses(); scene.setLens('sky', true); } closeSheet(); scene.lookAt(t.lat, t.lon, scene.fit(t.cycles ? 8 + t.cycles.length * 2.6 : 14)); render(); }
function showTab(t) { if (t === 'thirty' && S.tab === 'thirty') S.sel = null; S.tab = t; if (t !== 'seance') { form = S.natal ? null : form; S.mark = null; } if (t === 'places') { S.sel = null; setLens('fortune'); } if (t === 'moments' && S.natal && S.lens !== 'life') { S.sel = null; setLens('life'); } if (t === 'seance' && S.natal && S.lens !== 'sky') { S.sel = null; setLens('sky'); } dirty = true; render(); }
const ACT = { list: () => { S.sel = null; setLens('sky'); render(); }, birth: () => { S.which = 'birth'; render(true); }, date: () => { S.which = 'date'; render(true); }, change: () => { form = null; S.tab = 'seance'; const f = {}; form = f; const b = S.birth, [y, m, d] = b.date.split('-').map(Number); Object.assign(f, { y, m, d, h: b.time ? +b.time.slice(0, 2) : 12, mi: b.time ? +b.time.slice(3) : 0, known: !!b.time, sex: b.sex ?? '', place: b.place }); endSeance(); render(); }, keep: () => { form = null; S.mark = null; dirty = true; render(); }, forget, open: openSeance, hush: () => { endSeance(); render(); },
  'day-now': () => { S.day = null; S.fault = null; render(); travel(nowUt()); }, 'day-map': () => { S.day = S.ut; S.fault = null; render(); }, move: () => { const f = cityFinder($('#here-city'), cities, c => { const mine = Intl.DateTimeFormat().resolvedOptions().timeZone; S.here = { name: c.name, country: c.country, lat: c.lat, lon: c.lon, tz: c.tz }; if (c.tz === mine) store.set(HERE, S.here); dirty = true; render(true); }); f.input.focus(); } };
$('#panel').addEventListener('click', act); $('#sheet').addEventListener('click', act);
function act(e) {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if ((d.go || d.city || d.concord || d.act === 'open') && innerWidth <= 820) $('.stage').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); if (b.classList.contains('shut')) return closeSheet();
  if (d.tab) showTab(d.tab); else if (d.trad) select(d.trad); else if (d.go) { closeSheet(); if (S.sel) { S.sel = null; setLens('sky'); } travel(+d.go); } else if (d.mode) { S.mode = d.mode; render(true); } else if (d.city) { const c = cities[d.city]; if (S.lens !== 'fortune') setLens('fortune'); S.onlyPlanet = d.planet; scene.lookAt(c.lat, c.lon, scene.fit(10)); dirty = true; }
  else if (d.concord) { const c = S.told.r.concord[d.concord], on = S.concord !== c.ids; if (on) { setLens('sky', true); S.concord = c.ids; const v = c.ids.map(i => byId[i]).reduce((a, t) => { const p = t.lat * Math.PI / 180, l = t.lon * Math.PI / 180; return [a[0] + Math.cos(p) * Math.cos(l), a[1] + Math.cos(p) * Math.sin(l), a[2] + Math.sin(p)]; }, [0, 0, 0]); scene.lookAt(Math.atan2(v[2], Math.hypot(v[0], v[1])) * 180 / Math.PI, Math.atan2(v[1], v[0]) * 180 / Math.PI, scene.fit(16)); } else { S.concord = null; setLens('sky'); } document.querySelectorAll('[data-concord]').forEach(x => x.setAttribute('aria-pressed', on && x === b)); dirty = true; }
  else if (d.act) ACT[d.act](); }
$('#panel').addEventListener('pointerover', e => { const h = e.target.closest('[data-hour]'); if (h) sayHour(+h.dataset.hour); else if (e.target.closest('.hours')) sayHour(); }); $('#panel').addEventListener('pointerdown', e => { const h = e.target.closest('[data-hour]'); if (h) sayHour(+h.dataset.hour); });
$('.tabs').innerHTML = TABS.map(([k, n]) => `<button role="tab" id="t-${k}" aria-controls="panel" data-tab="${k}">${icon(k)}${n}</button>`).join('');
$('.tabs').onclick = e => { const t = e.target.closest('[data-tab]'); if (t && scene) showTab(t.dataset.tab); }; $('.tabs').onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const b = [...document.querySelectorAll('.tabs button')], n = b[mod(b.indexOf(document.activeElement) + d, 4)]; n.focus(); n.click(); } };
$('#lenses').onclick = e => { const l = e.target.closest('[data-lens]'); if (l) { S.sel = null; setLens(l.dataset.lens); if (S.tab === 'thirty') render(true); $(`[data-lens=${l.dataset.lens}]`).focus({ preventScroll: true }); } };

// ---------- opening ----------
async function start() {
  const get = u => fetch(u).then(r => { if (!r.ok) throw new Error(`${u} returned ${r.status}`); return r.json(); }), FONTS = [['700 20px "Alegreya Sans"', 'Aé'], ['500 20px "Noto Sans Symbols", "Noto Sans Symbols 2"', '☉☽☿♀♂♃♄♅♆♇♈♉♊♋♌♍♎♏♐♑♒♓'], ['700 20px "Noto Serif TC"', '角亢氐房心尾箕斗牛女虛危室壁奎婁胃昴畢觜參井鬼柳星張翼軫甲乙丙丁戊己庚辛壬癸'], ['700 20px "Grenze Gotisch"', 'A'], ['500 20px "Grenze Gotisch"', 'A']];
  const [sky, raw] = await Promise.all([get('data/sky.json'), get('data/cities.json'), Promise.race([Promise.all(FONTS.map(f => document.fonts.load(...f))), new Promise(r => setTimeout(r, 4000))]).catch(() => {})]), region = new Intl.DisplayNames(['en'], { type: 'region' });
  cities = raw.c.map(([name, cc, lat, lo, tz], i) => { const [k, st] = cc.split('-'); let country = k; try { country = region.of(k); } catch {} return { i, name, country: st ? `${st}, ${country}` : country, lat, lon: lo, tz: raw.tz[tz], key: fold(name) }; }); S.here = findHere();
  shuttle = new Shuttle($('#shuttle'), run); scene = new Scene($('#scene'), prepareSky(sky), { onHover, onPick, onMove: () => { $('#tip').hidden = true; } }); scene.set({ ut: S.ut, spin: spinNow(), now: current(), here: S.here }); $('#loading').remove();
  const saved = store.get(KEY); if (saved?.date && saved.place?.tz) cast(saved, false).catch(e => { console.error(e); forget(); }); else render(); drawLenses();
  scene.lookAt(S.here.lat, S.here.lon, scene.fit(15)); Object.assign(scene.cam, scene.goal.to); scene.setLens('sky'); scene.goal.ms *= 1.9; globalThis.heavens = { S, scene, travel, select, setLens, render }; requestAnimationFrame(frame);
}
start().catch(e => { console.error(e); const l = $('#loading'); if (l) l.textContent = 'The sky did not load. Check your connection and reload the page.'; });
