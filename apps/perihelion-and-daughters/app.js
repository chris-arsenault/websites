import { Moment, PLANETS, SIGNS, MONTHS, J2000, UT_MIN, UT_MAX, body, lon, gmst, wrap, mod, fromJdn, toJdn, localToUt, zoneOffset, utName, dateName, utYear, yearName } from './core.js';
import { TRADITIONS, RINGS, byId } from './traditions.js';
import { findMoments, converge, lineOffsets, THEMES, FAMOUS, LIFE } from './moments.js';
import { Scene, prepareSky, cellAt, GLYPH, SIGN_GLYPH, COLOR, ASPECT } from './scene.js';
import { lore, deeper, against, dossier, seancePrompt, readSeance, whole, mend, clock, nextExact, planetaryHours } from './omens.js';
import { readDate, readHour, Shuttle, cityFinder, fold, Calendar, jdnOf } from './controls.js';
import { sigil, icon } from './sigils.js';
import * as cellar from './cellar.js';
import { KEEPERS } from './keepers.js';
import * as music from './music.js';
import { portrait, greeting, outOfTrue, gauge, ticket } from './mother.js';

const $ = s => document.querySelector(s), KEY = 'perihelion-and-daughters:birth', HERE = 'perihelion-and-daughters:here', TOLD = 'perihelion-and-daughters:alignment', YEAR = 365.2425;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }, drop(k) { try { localStorage.removeItem(k); } catch {} } };
const nowUt = () => (Date.now() - 946728000000) / 86400000, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const S = { ut: nowUt(), spin: null, natal: null, birth: null, here: null, events: null, conv: null, tab: 'seance', sel: null, want: 0, city: null, entry: true, play: 0, speed: 0, travel: null, mode: 'strong', lens: 'sky', focus: null, seance: null, told: null, cellar: null, view: [nowUt() - 60 * YEAR, nowUt() + 60 * YEAR] };
let scene, cities, shuttle, dirty = true, d0 = null;

const atBirth = () => S.natal && Math.abs(S.ut - S.natal.ut) < .0007;
const current = () => new Moment(S.ut, atBirth() ? S.birth.place : S.here, true);
const spinNow = () => S.spin ?? gmst(S.ut), clampUt = u => Math.max(UT_MIN, Math.min(UT_MAX, u));
const deg = l => { const m = Math.floor(mod(l, 360) * 60); return `${Math.floor(m / 60) % 30}°${String(m % 60).padStart(2, '0')}′ ${SIGNS[Math.floor(m / 1800)]}`; };
const orb = o => `${Math.floor(o)}°${String(Math.floor(o % 1 * 60)).padStart(2, '0')}′`, css = c => `rgb(${c.slice(0, 3).join()})`;
const cap = s => s[0].toUpperCase() + s.slice(1), localDay = ut => dateName(new Moment(ut, S.here).jdn);
const goto = (ut, t = 'See this sky') => `<button class="plain" data-go="${ut}">${t}</button>`;

// ---------- the day shown ----------
const dayOf = ut => new Moment(ut, S.here).jdn, away = () => dayOf(S.ut) !== dayOf(nowUt()), small = () => innerWidth <= 820;
const toTop = () => { if (small()) $('#panel').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); };
const dateline = (ut, extra = '') => `<div class="dateline"><p>${dayOf(ut) === dayOf(nowUt()) ? 'Today' : 'For'}, <b>${localDay(ut)}</b>, in <b>${esc(S.here.name)}</b></p>${extra}</div>`.replace('For, ', 'For ');
const shown = () => dateline(S.ut, away() ? '<button class="plain" data-act="now">Back to today</button>' : '');

// ---------- the thirty-three ----------
const opts = { nearLines: m => lineOffsets(m, m.place.lat, m.place.lon) };
const read = (t, m) => { try { return t.read(m, opts); } catch (e) { console.error(t.id, e); return { head: 'No reading for this date', facts: [] }; } };
const facts = r => `<p class="head">${esc(r.head)}</p>${books(r.facts)}`;
const books = f => `<dl class="facts">${f.map(([k, v, w]) => `<div><dt>${esc(k)}</dt><dd>${!w && v.length > 60 ? `<p>${esc(v)}</p>` : `<b>${esc(v)}</b>`}${w ? `<p>${esc(w)}</p>` : ''}</dd></div>`).join('')}</dl>`;
function fromBooks(id, now) { // the tradition's own words on this birth, and what the day shown does to it
  const f = deeper(id, S.natal), a = against(id, S.natal, now); return `${f.length ? `<h3>From the texts</h3>${books(f)}` : ''}${a.length ? `<h3>On ${localDay(S.ut)}</h3>${a.map(x => `<p>${esc(x)}${/[.!?]$/.test(x) ? '' : '.'}</p>`).join('')}` : ''}`; }
const KINDS = [['stars', 'By the planets'], ['moon', 'By the Moon'], ['days', 'By the day of birth'], ['years', 'By the year and its pillars']];
const LODGES = (() => { const L = [...TRADITIONS], after = { hilbert: 'hellenistic', galvanic: 'lilly', casimir: 'uranian' }; for (const x of cellar.LODGERS) L.splice(L.findIndex(t => t.id === after[x.id]) + 1, 0, x); return L; })();
const DAILY = { hilbert: r => `${r.pair[0]} and ${r.pair[1]} do not commute`, casimir: r => `The day sounds ${r.chord[0]}`, galvanic: r => `Lowest at ${clock(r.low.ut, S.here.tz)}, best at ${clock(r.high.ut, S.here.tz)}` };
const cellarRow = x => { const r = cellarRead(x.id); return `<li><button data-cellar="${x.id}">${sigil(x.id)}<b>${x.name}</b><span>${r ? esc(r.head) : x.gives}</span>${r ? `<i>${esc(DAILY[x.id](r))}</i>` : ''}</button></li>`; };
const MEET = '<button class="plain" data-act="keeper" aria-haspopup="dialog">Meet the keeper</button>';
function meet() { // the keeper of the open lodge, telling its story
  const t = byId[S.sel] ?? cellar.LODGERS.find(x => x.id === S.cellar), [first, rest] = KEEPERS[t.id], el = $('#keeper'); el.setAttribute('aria-label', t.name);
  el.innerHTML = `<div class="card"><button class="shut" aria-label="Close">×</button>${sigil(t.id)}<p class="where">${esc(t.name)}</p><h2>${esc(first)}</h2><p>${esc(rest)}</p></div>`; el.showModal(); }
$('#keeper').onclick = e => { if (e.target === e.currentTarget || e.target.closest('.shut')) e.currentTarget.close(); };
function thirtyPanel() {
  const t = byId[S.sel], now = current(); if (S.cellar) return cellarPage();
  if (t) { const birth = S.natal && S.which !== 'date';
    return `<button class="plain" data-act="list">All thirty-three</button><div class="plate">${sigil(t.id)}<div><h2>${esc(t.name)}</h2><p>${esc(t.place)}</p>${MEET}</div></div><p>${esc(t.about)}</p>${shown()}
      ${S.natal ? `<div class="choice"><button data-act="birth" aria-pressed="${birth}">At your birth</button><button data-act="date" aria-pressed="${!birth}">On ${localDay(S.ut)}</button></div>` : ''}<div id="reading">${facts(read(t, birth ? S.natal : now))}${birth ? fromBooks(t.id, now) : ''}</div>`; }
  return `<h2>Thirty-three astrologies</h2><p>${S.natal ? 'Your birth in each, with the day beneath it.' : 'The day in each. Cast your chart to see your birth beside it.'}</p>${S.natal ? '' : '<button class="seal" data-act="change">Cast your chart</button>'}${shown()}
    ${KINDS.map(([k, n]) => `<h3>${n}</h3><ul class="list trads">${LODGES.filter(t => t.kind === k).map(t => t.keeper ? cellarRow(t) : `<li><button data-trad="${t.id}">${sigil(t.id)}<b>${esc(t.name)}</b><span>${esc(read(t, S.natal ?? now).head)}</span>${S.natal ? `<i>${esc(read(t, now).head)}</i>` : ''}</button></li>`).join('')}</ul>`).join('')}`;
}

// ---------- moments ----------
const ageAt = ut => { const a = (ut - S.natal.ut) / YEAR; return a < 1 ? 'the first year' : `at ${Math.floor(a)}`; };
const monthOf = ut => { const c = fromJdn(Math.floor(ut + J2000 + .5)); return `${MONTHS[c.m - 1]} ${yearName(c.y)}`; };
const force = k => `<div class="force" role="img" aria-label="Force ${Math.round(k * 12)} of 12">${Array.from({ length: 12 }, (_, i) => `<i class="${i < Math.round(k * 12) ? 'on' : ''}"></i>`).join('')}</div>`;
const omens = (E, n) => `<ul>${E.slice(0, n).map(e => `<li>${sigil(e.tid)}<span><b>${esc(e.title)}.</b> ${esc(e.text)}</span></li>`).join('')}</ul>`;
const peakCard = (p, past) => `<article class="moment ${past ? 'past' : ''}"><span class="when">${monthOf(p.ut)}</span><span class="age">${ageAt(p.ut)}</span>${force(p.score / S.conv.max)}${omens(p.events, 6)}${goto(p.ut)}</article>`;
function momentsPanel() {
  const famous = `<h3>Famous skies</h3>${FAMOUS.map(f => `<article class="moment past"><span class="when">${utName(f.ut)}</span><p><b>${esc(f.title)}.</b> ${esc(f.text)}</p>${goto(f.ut)}</article>`).join('')}`;
  if (!S.natal) return `<h2>Your momentous moments</h2><p>Saturn returns, progressions, dashas and luck pillars: the dates that turn a life, from birth to a hundred. Cast your chart for yours.</p><button class="seal" data-act="change">Cast your chart</button>${famous}`;
  if (!S.conv) return '<h2>Your momentous moments</h2><p>Apsis is casting your hundred years…</p>';
  const now = nowUt(), peaks = [...S.conv.peaks], next = peaks.filter(p => p.ut > now).sort((a, b) => a.ut - b.ut)[0]; if (S.mode === 'date') peaks.sort((a, b) => a.ut - b.ut);
  const list = S.mode === 'all' ? S.events.map(e => `<article class="moment ${e.ut < now ? 'past' : ''}"><span class="when">${utName(e.ut)}</span><span class="age">${ageAt(e.ut)}</span><ul><li>${sigil(e.tid)}<span><b>${esc(e.title)}.</b> ${esc(e.text)}</span></li></ul>${goto(e.ut)}</article>`).join('') : peaks.map(p => peakCard(p, p.ut < now)).join('');
  return `<h2>Your momentous moments</h2><p>${S.events.length} returns, transits and changes of period from birth to a hundred. In ${peaks.length} months several fall together, and those are the turning points.</p>${shown()}${next ? `<div class="card next"><h3 style="margin:0 0 6px">The next one</h3>${`<span class="when">${monthOf(next.ut)}</span><span class="age">${ageAt(next.ut)}</span>`}${force(next.score / S.conv.max)}<div class="moment" style="border:0;padding:0">${omens(next.events, 6)}</div>${goto(next.ut)}</div>` : ''}
    <div class="choice modes">${[['strong', 'Strongest'], ['date', 'By age'], ['all', 'Every date']].map(([k, n]) => `<button data-mode="${k}" aria-pressed="${S.mode === k}">${n}</button>`).join('')}</div>${list}${famous}`;
}

// ---------- places ----------
function cityLines() { return S.cityLines ??= THEMES.map(([name, planet, angle, text]) => { const near = []; for (const c of cities.slice(0, 2600)) { const o = lineOffsets(S.natal, c.lat, c.lon).find(x => x.planet === planet && x.angle === angle); if (o && o.off < 4 && Math.abs(c.lat) < 66) near.push({ c, off: o.off }); }
  near.sort((a, b) => a.off - b.off); const pick = [], from = p => Math.hypot(p.c.lat - S.here.lat, wrap(p.c.lon - S.here.lon) * Math.cos(S.here.lat * Math.PI / 180)); for (const n of near) { if (pick.length > 4) break; if (pick.every(p => Math.hypot(p.c.lat - n.c.lat, wrap(p.c.lon - n.c.lon)) > 7)) pick.push(n); } return { name, planet, angle, text, pick: pick.sort((a, b) => from(a) - from(b)) }; }); }
const theme = () => S.tab === 'places' && S.natal?.timeKnown ? cityLines()[S.want] : null;
function seek(i) { S.want = i; S.city = null; const c = cityLines()[i].pick[0]?.c; if (c) scene.lookAt(c.lat, c.lon, scene.fit(16)); drawCaption(); dirty = true; }
function placesPanel() {
  if (!S.natal) return '<h2>Where you belong</h2><p>The cities on your Venus, Sun, Moon and Jupiter lines, for love, career, home and luck. Cast your chart to find them.</p><button class="seal" data-act="change">Cast your chart</button>';
  if (!S.natal.timeKnown) return '<h2>Where you belong</h2><p>Your planetary lines need the time of birth.</p><button class="seal" data-act="change">Add your birth time</button>';
  const t = theme(); return `<h2>Where you belong</h2><p>Your natal planets on the angles, across the Earth. What are you looking for?</p>
    <div class="wants">${THEMES.map(([n, p], i) => `<button data-want="${i}" aria-pressed="${i === S.want}"><span class="g">${GLYPH[p]}</span>${n}</button>`).join('')}</div>
    <p class="lead">${t.text}</p>${t.pick.length ? `<h3>Cities on the line</h3><ul class="list cities">${t.pick.map(({ c }) => `<li><button data-city="${c.i}" aria-pressed="${S.city === c.i}"><b>${esc(c.name)}</b><span>${esc(c.country)}</span></button></li>`).join('')}</ul><p class="mute">Nearest to ${esc(S.here.name)} first.</p>` : '<p class="mute">This line passes only over sea and empty land.</p>'}`;
}

// ---------- the cellar ----------
let kept = null;
function cellarRead(id = S.cellar) { if (!id || !S.natal) return null; const key = [id, S.natal.ut, S.here.name, S.here.lat, Math.round(S.ut * 96)].join(); if (kept?.key === key) return kept.r; const r = cellar.read(id, S.natal, new Moment(S.ut, S.here, true), S.here, clock); if (id === S.cellar) kept = { key, r }; return r; }
const says = a => `<ul class="list says">${a.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
const working = (rows, leap) => `<h3>Your figures</h3><dl class="working">${rows.map(([f, v]) => `<div><dt>${f}</dt><dd>${v}</dd></div>`).join('')}</dl>${leap ? `<p class="mute">${leap}</p>` : ''}`;
const beats = m => { let k = 0; return `<div class="beats" role="img" aria-label="${m.groups.join(' and ')} beats to the bar">${m.groups.map(n => `<span>${Array.from({ length: n * (m.unit === 4 ? 2 : 1) }, () => `<i data-beat="${k++}"></i>`).join('')}</span>`).join('')}</div>`; };
function staff(r) { // the scale as it is written, from the tonic to its octave
  const N = [...r.notes, { ...r.notes[0], step: r.notes[0].step + 7 }], x0 = 104, dx = (392 - x0) / N.length, Y = s => 74 - (s - 2) * 5, acc = { '-2': '𝄫', '-1': '♭', 1: '♯', 2: '𝄪' };
  return `<svg class="staff" viewBox="0 0 400 112" role="img" aria-label="${r.name} ${r.scale.name}: ${r.notes.map(n => n.text).join(' ')}">${[0, 1, 2, 3, 4].map(i => `<path d="M4 ${74 - i * 10}H396"/>`).join('')}<text class="clef" x="8" y="64">𝄞</text><text class="ts" x="66" y="52">${r.meter.q}</text><text class="ts" x="66" y="73">${r.meter.unit}</text>${N.map((n, i) => { const x = x0 + dx * (i + .5), y = Y(n.step), led = n.step <= 0 ? [84] : n.step >= 12 ? [24] : []; return `<g>${led.map(l => `<path d="M${x - 10} ${l}H${x + 10}"/>`).join('')}${n.a ? `<text class="acc" x="${x - 8}" y="${y + 5}">${acc[n.a]}</text>` : ''}<ellipse cx="${x}" cy="${y}" rx="6" ry="4.4" transform="rotate(-18 ${x} ${y})"/><text class="nm" x="${x}" y="107">${n.text}</text></g>`; }).join('')}</svg>`; }
const PAGE = {
  hilbert: r => `<p class="head">${r.head}</p><p>One is a single mind, and thirteen the most anyone can be. These five hold the largest shares of you.</p>
    <ul class="list odds">${r.top.map(s => `<li><b>${r.pct(s.p)}</b><span>${esc(s.says)}</span><i style="width:${(100 * s.p / r.top[0].p).toFixed(1)}%"></i></li>`).join('')}</ul><p>You change hands between the first two about every ${r.flip * 24 < 1.5 ? `${Math.max(1, Math.round(r.flip * 1440))} minutes` : `${Math.round(r.flip * 24)} hours`}.</p>
    <h3>${r.pair[0]} and ${r.pair[1]} do not commute</h3><p>${r.pair[2]} Each disturbs the other, and the order in which you do them changes who you are afterward.</p>
    ${working([['ψ ∈ ℂ<sup>13</sup>, ‖ψ‖ = 1', 'Your birth, as thirteen Fourier modes on the circle of the zodiac'], ['H = −½ ∂²/∂θ² − 2π Σ g<sub>p</sub> δ(θ − λ<sub>p</sub>)', 'The day: one well for each planet, as deep as the planet is loud'], [`P<sub>n</sub> = |⟨n|ψ⟩|², Σ P<sub>n</sub> = ${r.total.toFixed(4)}`, 'The Born rule. All of you is accounted for'], [`S = −Σ P<sub>n</sub> ln P<sub>n</sub> = ${r.S.toFixed(3)}`, `e<sup>S</sup> = ${r.people.toFixed(1)}, your head count`], [`ΔL · Δcos(θ − θ₀) = ${(r.dL * r.dC).toFixed(3)}`, `At least ½|⟨[L, cos]⟩| = ${r.floor.toFixed(3)}, with θ₀ the sidereal time in ${esc(S.here.name)}`]], '')}`,
  casimir: r => `<div class="score"><p class="opus">You are</p><p class="head">${esc(r.title)} in ${r.name} ${r.scale.name}</p><p class="tempo">${r.meter.q}/${r.meter.unit} at ${r.bpm} BPM</p>${staff(r)}${beats(r.meter)}<button class="seal" data-act="strike">${music.playing() ? 'Stop' : 'Play your music'}</button></div>
    <p>${r.scaleSays}</p><h3>The day sounds ${r.chord[0]}</h3><p>${r.chord[1]}</p>${r.sounding.length ? `<ul class="list contacts tuned">${r.sounding.map(x => `<li><span class="g" style="color:${css(COLOR[x.p])}">${GLYPH[x.p]}</span><span>${x.p} on your ${['', '', '', '', 'root', 'third', 'fifth', 'seventh'][x.n]}</span><small>${Math.abs(x.off) < .5 ? 'dead on' : `${Math.abs(x.off).toFixed(0)} cents ${x.off < 0 ? 'flat' : 'sharp'}, ${x.beat < 1 ? `a throb every ${(1 / x.beat).toFixed(1)} s` : `${x.beat.toFixed(1)} throbs a second`}`}</small></li>`).join('')}</ul>` : ''}
    <h3>What you will hear</h3>${says(r.says)}
    <h3>Your stone</h3><p><b>${cap(r.stone)}, ${r.hand}-handed, ${r.mm.toFixed(2)} millimetres thick.</b> Cut so, it rings at your own note ${r.octaves} octaves up. Cut thicker or thinner, it belongs to someone else. ${r.deaf}</p>
    ${working([[`d = ${Math.round(r.d).toLocaleString('en-US')} km`, r.d <= 1 ? 'You are standing on your birthplace. The gap is taken as one kilometre' : `${esc(S.natal.place.name)} to ${esc(S.here.name)}, plate to plate`], [`f<sub>1</sub> = c / 2d = ${r.f1 < 1000 ? r.f1.toFixed(2) + ' Hz' : (r.f1 / 1000).toFixed(2) + ' kHz'}`, 'The lowest note the gap allows. Everything longer is shut out'], [`P = π²ħc / 240d⁴ = ${cellar.sci(r.pressure)} Pa`, 'The pull of home, from the notes that are missing'], [`f<sub>p</sub> = |λ̇<sub>p</sub>| · 2<sup>m</sup>`, `Each planet’s speed at your birth, raised by octaves. ${r.first.p} fell nearest a mode, the ${ord(r.first.n)}, which makes ${r.name} your tonic`], [`J(A, B) = |A ∩ B| / |A ∪ B| = ${r.scale.j.toFixed(2)}`, `Ten planets against eighteen scales. ${cap(r.scale.name)} fitted best`], [`(λ<sub>☽</sub> − λ<sub>☉</sub>) / 360° ≈ ${r.meter.p}/${r.meter.q}`, `Moon from Sun, as the nearest honest fraction. The denominator is your bar`], [`t = 1661 kHz·mm / ${(r.cut / 1000).toFixed(1)} kHz = ${r.mm.toFixed(2)} mm`, 'Thickness shear in an AT-cut quartz plate, as in a wristwatch']], '')}`,
  galvanic: r => `<p class="head">${esc(r.head)}</p>${voltage(r)}<p>Lowest at ${clock(r.low.ut, S.here.tz)}, best at ${clock(r.high.ut, S.here.tz)}. Put what matters at the second. Until the charge turns, keep ${r.touch} near your hand.</p><h3>Who will do it</h3>${says(r.says)}
    <h3>The shelf</h3><ul class="list shelf">${r.ladder.map(x => `<li class="${x.alt > 0 ? '' : 'down'}"><span class="g" style="color:${css(COLOR[x.p])}">${GLYPH[x.p]}</span><b>${cap(x.metal)}</b><span>${x.dv > 0 ? 'takes from you' : 'gives to you'}</span><small>${cellar.signed(x.dv, 2)} V</small></li>`).join('')}</ul><p class="mute">Dimmed metals are below the horizon in ${esc(S.here.name)}. They still pull, more weakly.</p>
    ${working([['E<sub>p</sub> = E°<sub>p</sub> + (RT / nF) ln a<sub>p</sub>', 'Nernst, at 310.15 K, which is you'], ['a<sub>p</sub> = e<sup>6 sin h</sup>', 'Activity of each metal, from its planet’s height h over the horizon'], [`E<sub>birth</sub> = ${cellar.signed(r.then.E, 3)} V`, `The half cell you were issued in ${esc(S.natal.place.name)}`], [`E<sub>now</sub> = ${cellar.signed(r.now.E, 3)} V`, `The half cell you are standing in. The difference is ${cellar.signed(r.V, 3)} V`], [`I = V / R = ${(r.amps * 1e6).toFixed(1)} µA`, 'The day’s average, through 100 kΩ of dry skin'], [`m = QM / zF = ${Math.round(r.ug)} µg`, 'Faraday’s law, reckoned in copper. That is what the day costs you']], '')}`,
};
const ord = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
function voltage(r) { const v = r.curve.map(p => p.v), lo = Math.min(0, ...v), hi = Math.max(0, ...v), X = ut => 34 + (ut - r.curve[0].ut) / (r.curve.at(-1).ut - r.curve[0].ut) * 356, Y = x => 14 + (hi - x) / (hi - lo || 1) * 96, d = r.curve.map((p, i) => `${i ? 'L' : 'M'}${X(p.ut).toFixed(1)} ${Y(p.v).toFixed(1)}`).join(''), nx = X(S.ut);
  return `<svg class="volts" viewBox="0 0 400 138" role="img" aria-label="Your voltage through the day, from ${r.low.v.toFixed(2)} to ${r.high.v.toFixed(2)} volts"><path class="area" d="${d}L390 ${Y(0)}L34 ${Y(0)}Z"/><path class="zero" d="M34 ${Y(0)}H390"/><path class="curve" d="${d}"/>${[0, 6, 12, 18, 24].map(h => `<text x="${34 + h / 24 * 356}" y="132">${['midnight', '6 AM', 'noon', '6 PM', ''][h / 6]}</text>`).join('')}<text class="l" x="2" y="${Y(0) + 5}">0 V</text>${nx >= 34 && nx <= 390 ? `<path class="now" d="M${nx} 8V114"/><circle cx="${nx}" cy="${Y(r.V)}" r="5"/>` : ''}</svg>`; }
function cellarPage() {
  const L = cellar.LODGERS.find(x => x.id === S.cellar), r = cellarRead(), open = `<button class="plain" data-act="list">All thirty-three</button><div class="plate">${sigil(L.id)}<div><h2>${L.name}</h2><p>The cellar</p>${MEET}</div></div><p>${L.about}</p>`, how = `<h3>Method</h3>${L.how.map(([k, t]) => `<p><b>${k}.</b> ${t}</p>`).join('')}`;
  return r ? `${open}${shown()}${S.natal.timeKnown ? '' : '<p class="mute">Your hour of birth is not known, so noon is used.</p>'}${PAGE[L.id](r).replace('<h3>Your figures', `${how}<h3>Your figures`)}` : `${open}${how}<button class="seal" data-act="change">Cast your chart</button>`;
}
function openCellar(id) { music.hush(); S.cellar = id; S.sel = null; S.tab = 'thirty'; dirty = true; setLens(S.natal ? cellar.LODGERS.find(x => x.id === id).lens : 'sky'); render(); toTop(); }

// ---------- the séance ----------
const seanceDay = () => S.day ?? nowUt(), isToday = () => S.day == null;
const toldKey = () => S.natal && [S.natal.ut.toFixed(4), S.natal.timeKnown, new Moment(seanceDay(), S.here).jdn, S.here.name].join('|');
const welcome = () => `<div class="counter">${portrait()}<h2>Find your True Vibe</h2></div><p class="lead">I am Mother Perihelion. I read your birth through thirty-three astrologies at once. Tell me when and where you were born, and I will tell you your True Vibe today.</p><button class="seal" data-act="change">Cast your chart</button>
  <h3>In your reading</h3><ul class="list says"><li>Your True Vibe, and how far out of alignment you stand.</li><li>Three events to come, each in its planetary hour.</li><li>The remedy that brings you back into alignment.</li></ul>`;

// ---------- the birth, kept under the shop sign on every page ----------
const coarse = matchMedia('(pointer: coarse)').matches, CAL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3.5 5.5h17v15h-17zM3.5 10h17M8 3v4M16 3v4"/></svg>';
let form = null; const day = ({ y, m, d }) => `${d} ${MONTHS[m - 1]} ${yearName(y)}`, hm = (h, mi) => `${h % 12 || 12}:${String(mi).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
function drawBorn() {
  const el = $('#born'), b = S.birth; if (!S.entry) { form = null; S.mark = null; dirty = true; }
  if (S.entry) { if (!form) mountBirth(el); $('#cast').textContent = S.tab === 'seance' ? 'Read my True Vibe' : 'Cast my chart'; return; }
  if (el.querySelector('#here-city input')) return; // the visitor is typing there
  el.innerHTML = (!S.natal ? '<button class="seal" data-act="change">Cast your chart</button>' : S.erasing ? '<p>Erase your birth and your reading from this browser?</p><button class="plain" data-act="forget">Erase both</button><button class="plain" data-act="spare">Keep them</button>'
    : `<p>Born <b>${dateName(S.natal.jdn)}</b>${b.time ? `, ${clock(S.natal.ut, b.place.tz)}` : ''}, in <b>${esc(b.place.name)}</b></p><button class="plain" data-act="change">Change birth</button><button class="plain" data-act="erase">Erase</button>`)
    + `<div class="here"><p>Now in <b>${esc(S.here.name)}</b></p><button class="plain" data-act="move">${S.here.guess ? 'Not there? Change city' : 'Change city'}</button><div id="here-city"></div></div>`;
}
function mountBirth(el) {
  const b = S.birth, f = form = { sex: b?.sex ?? '' }; if (b) { const [y, m, d] = b.date.split('-').map(Number); f.date = { y, m, d }; if (b.time) { const [h, mi] = b.time.split(':').map(Number); f.hour = { h, mi }; } }
  el.innerHTML = `<div class="birth"><button class="shut" data-act="keep" aria-label="Close">×</button><h2>Your birth</h2>
    <label for="b-date">Date</label><div class="dated"><input id="b-date" class="line" placeholder="Choose a day" autocomplete="off" spellcheck="false" ${coarse ? 'inputmode="none"' : ''} aria-haspopup="dialog" aria-expanded="false" value="${f.date ? day(f.date) : ''}"><button type="button" id="b-open" aria-label="Open the calendar" tabindex="-1">${CAL}</button><div id="b-cal" hidden></div><p class="says" id="date-says" aria-live="polite"></p></div>
    <label for="b-time">Time</label><div><input id="b-time" class="line" placeholder="3:30 pm" autocomplete="off" spellcheck="false" value="${f.hour ? hm(f.hour.h, f.hour.mi) : ''}"><p class="says" id="hour-says" aria-live="polite"></p></div>
    <span>Place</span><div id="b-city"></div>
    <span>Now in</span><div id="b-here"></div>
    <span>Nature</span><div class="choice" id="sex">${[['female', 'Yin', 'a woman'], ['male', 'Yang', 'a man'], ['', 'Unspoken', 'left open']].map(([v, n, s]) => `<button type="button" data-sex="${v}">${n}<small>${s}</small></button>`).join('')}</div>
    <div class="wide"><p class="error" id="birth-error" role="alert"></p><button type="button" class="seal" id="cast"></button></div></div>`;
  const D = $('#b-date'), H = $('#b-time'), err = t => $('#birth-error').textContent = t, week = ({ y, m, d }) => ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][(jdnOf({ y, m, d }) + 1) % 7], range = x => x && !x.vague && x.y >= 1600 && x.y <= 2100;
  const sayDate = () => { const x = f.date, p = $('#date-says'); p.innerHTML = range(x) ? `${week(x)}, ${day(x)}${x.other ? `, or <button type="button" class="plain" id="other">${day(x.other)}</button>` : ''}` : ''; if (x?.other) $('#other').onclick = () => { f.date = { ...x.other, other: { y: x.y, m: x.m, d: x.d } }; sayDate(); }; };
  const sayHour = () => { const x = f.hour; $('#hour-says').innerHTML = !H.value.trim() ? 'Leave this empty if you do not know it. Without it there is no rising sign and there are no houses.' : !x ? '' : x.ask ? 'Morning or evening? <button type="button" class="plain" data-half="0">AM</button> <button type="button" class="plain" data-half="12">PM</button>' : hm(x.h, x.mi).toLowerCase() === H.value.trim().toLowerCase() ? '' : hm(x.h, x.mi); };
  const now = new Moment(nowUt(), S.here), box = $('#b-cal'), cal = new Calendar(box, { min: 1600, max: 2100, label: 'The day you were born', onPick: x => { f.date = x; D.value = day(x); err(''); sayDate(); drop(false); D.focus({ preventScroll: true }); } });
  const drop = open => { box.hidden = !open; D.setAttribute('aria-expanded', open); if (open) { cal.show(range(f.date) ? f.date : null, now); const r = box.getBoundingClientRect(); if (small() && r.bottom > innerHeight) box.scrollIntoView({ block: 'nearest' }); } };
  D.onclick = () => { if (box.hidden) drop(true); }; $('#b-open').onclick = () => { drop(box.hidden); D.focus({ preventScroll: true }); };
  D.onkeydown = e => { if (e.key === 'ArrowDown') { e.preventDefault(); if (box.hidden) drop(true); (box.querySelector('[tabindex="0"], [aria-pressed=true]') ?? box.querySelector('[data-y], [data-m]'))?.focus({ preventScroll: true }); } else if (e.key === 'Tab' || e.key === 'Enter') drop(false); };
  el.firstChild.addEventListener('keyup', e => { if (e.key === 'Escape' && !box.hidden) { drop(false); D.focus({ preventScroll: true }); } }); el.firstChild.addEventListener('focusout', e => { if (e.relatedTarget && !e.relatedTarget.closest('.dated')) drop(false); }); el.firstChild.addEventListener('pointerdown', e => { if (!e.target.closest('.dated')) drop(false); });
  D.oninput = () => { f.date = readDate(D.value); err(''); sayDate(); if (!box.hidden && range(f.date)) cal.show(f.date, now); }; H.oninput = () => { f.hour = H.value.trim() ? readHour(H.value) : null; err(''); sayHour(); };
  $('#hour-says').onclick = e => { const x = e.target.closest('[data-half]'); if (x) { f.hour = { h: f.hour.h % 12 + +x.dataset.half, mi: f.hour.mi }; H.value = hm(f.hour.h, f.hour.mi); err(''); sayHour(); f.city.input.focus(); } }; sayDate(); sayHour();
  const sex = () => el.querySelectorAll('[data-sex]').forEach(x => x.setAttribute('aria-pressed', x.dataset.sex === f.sex)); $('#sex').onclick = e => { const x = e.target.closest('[data-sex]'); if (x) { f.sex = x.dataset.sex; sex(); } }; sex();
  f.city = cityFinder($('#b-city'), cities, c => { err(''); S.mark = c; dirty = true; }, b?.place ?? null, 'New York');
  cityFinder($('#b-here'), cities, settleIn, S.here, 'The city you are in');
  el.onkeydown = e => { if (e.key !== 'Enter' || e.defaultPrevented || e.target.tagName !== 'INPUT') return; e.preventDefault(); if (e.target === D) H.focus(); else if (e.target === H && !f.hour?.ask) f.city.input.focus(); else if (e.target === f.city.input) $('#cast').click(); };
  $('#cast').onclick = () => { const stop = (t, x) => { err(t); x.focus(); }, c = f.city.value, z = n => String(n).padStart(2, '0');
    if (!range(f.date)) return stop(!D.value.trim() ? 'Choose the day you were born.' : f.date?.vague ? 'Choose the day and month as well as the year.' : f.date ? 'The year must lie between 1600 and 2100.' : 'That day cannot be read. Use the calendar.', D);
    if (H.value.trim() && !f.hour) return stop('That hour cannot be read. Write it like 3:30 pm, or leave it empty.', H); if (f.hour?.ask) return stop('Say whether that is morning or evening.', H);
    if (!c) return stop(f.city.input.value ? 'That city is not known here. Name a larger one near it.' : 'Name the city where you were born.', f.city.input);
    const made = { date: `${f.date.y}-${z(f.date.m)}-${z(f.date.d)}`, time: f.hour ? `${z(f.hour.h)}:${z(f.hour.mi)}` : '', sex: f.sex, place: { name: c.name, country: c.country, lat: c.lat, lon: c.lon, tz: c.tz } }; store.set(KEY, made); S.entry = false; cast(made); };
}
const The = p => p === 'Sun' || p === 'Moon' ? `The ${p}` : p;
function hourNow() { const now = nowUt(), jdn = dayOf(now), on = h => now >= h.from && now < h.to; return planetaryHours(jdn, S.here).find(on) ?? planetaryHours(jdn - 1, S.here).find(on) ?? planetaryHours(jdn, S.here)[0]; } // before sunrise it is still the night of the day before
const power = () => { if (!isToday()) return `${The(d0.hours[0].ruler)} rules the day.`; const h = hourNow(); return `${The(h.ruler)} is in power until ${clock(h.to, S.here.tz)}.`; };
setInterval(() => { const p = $('#power'); if (!p || S.seance || p.textContent === power()) return; render(true); }, 20000);
function hoursWheel(d) {
  const P = (r, a) => `${(r * Math.sin(a * Math.PI / 180)).toFixed(2)} ${(-r * Math.cos(a * Math.PI / 180)).toFixed(2)}`, now = nowUt(), told = new Set(S.told?.key === toldKey() ? S.told.r.hours.map(h => h.i) : []), cur = isToday() ? d.hours.find(h => now >= h.from && now < h.to) : null;
  return `<div class="hours"><svg viewBox="-150 -150 300 300" role="img" aria-label="The planetary hours, sunrise at left">${d.hours.map(h => { const a = -90 + h.i * 15, b = a + 15, [x, y] = P(127, a + 7.5).split(' '); return `<g data-hour="${h.i}" class="${h.day ? '' : 'night'} ${h === cur ? 'now' : ''} ${told.has(h.i) ? 'told' : ''}"><path d="M${P(106, a)}A106 106 0 0 1 ${P(106, b)}L${P(148, b)}A148 148 0 0 0 ${P(148, a)}Z"/><text x="${x}" y="${+y + 5.5}">${GLYPH[h.ruler]}</text></g>`; }).join('')}
    <text class="mid" y="-8" id="hr-name"></text><text class="sub" y="18" id="hr-span"></text></svg></div>`;
}
function sayHour(i) { if (!d0 || !$('#hr-name')) return; const now = nowUt(), h = i != null ? d0.hours[i] : (isToday() && d0.hours.find(h => now >= h.from && now < h.to)) || d0.hours[0]; $('#hr-name').textContent = `Hour of ${h.ruler === 'Sun' || h.ruler === 'Moon' ? 'the ' : ''}${h.ruler}`; $('#hr-span').textContent = `${clock(h.from, S.here.tz)} to ${clock(h.to, S.here.tz)}`; }
function report(r) {
  const tz = S.here.tz; return `<article class="report"><p class="day">${localDay(seanceDay())}<br>Day ${ticket(d0.days)} of your life</p><h2>${esc(r.title)}</h2>${r.alignment.map((v, i) => `<p class="${i ? 'verdict' : 'omen'}">${esc(v)}</p>`).join('')}
    ${r.hours.length ? `<h3>What the hours bring</h3><ul class="list told-hours">${r.hours.map(h => { const x = d0.hours[h.i]; return `<li><button data-go="${(x.from + x.to) / 2}" title="Show the sky at that hour"><span class="g">${GLYPH[x.ruler]}</span><b>${clock(x.from, tz)} to ${clock(x.to, tz)}</b><span>${esc(h.text)}</span></button></li>`; }).join('')}</ul>` : ''}
    ${r.correction ? `<h3>Your remedy</h3><p class="correction">${esc(r.correction)}</p>` : ''}${r.daughter ? `<p class="daughter"><b>${esc(r.daughter.name)}, from the back room:</b> “${esc(r.daughter.says)}”</p>` : ''}<div class="stamp" aria-label="Aligned by Perihelion and Daughters"><b>Aligned</b><span>Perihelion & Daughters</span></div></article>`;
}
function seancePanel() {
  if (!S.natal) return welcome();
  const b = S.birth, today = isToday(), day = localDay(seanceDay()), told = S.told?.key === toldKey() ? S.told.r : null;
  d0 = dossier(S.natal, seanceDay(), S.here, S.conv, today);
  const sky = dayOf(S.ut) !== dayOf(seanceDay()) && !S.travel, top = `${dateline(seanceDay(), `${today ? '' : '<button class="plain" data-act="day-now">Read today</button>'}${sky ? `<button class="plain" data-act="day-map">Read ${localDay(S.ut)}</button>` : ''}`)}`;
  if (S.seance) return `${top}<div class="listen" role="status">${gauge(outOfTrue(d0), false, true)}<p class="lead">Mother is reading your chart in all thirty-three. Give her half a minute.</p><div class="hearing"><div id="ls-sigil">${sigil('babylon')}</div><div><h3 id="ls-name">Babylonian</h3><p id="ls-head"></p></div></div><button class="plain" data-act="hush">Stop</button></div>`;
  const offer = told ? '' : `<div class="counter">${portrait()}<p>${today ? greeting(hourNow()) : `The transits of ${day}, against your birth.`}</p></div>${gauge(outOfTrue(d0))}<button class="seal" data-act="open">Read my True Vibe${today ? ' today' : ''}</button><p class="error" role="alert" style="margin-top:12px">${esc(S.fault ?? '')}</p>`;
  return `${top}${told ? report(told) + gauge(outOfTrue(d0), true) : offer}
    <h3>Planetary hours</h3><p class="lead" id="power">${power()}</p>${hoursWheel(d0)}
    <h3>${today ? 'Your transits today' : 'Your transits'}</h3><p><button class="plain" data-act="web">${S.lens === 'web' ? 'Hide them in the sky' : 'Show them in the sky'}</button></p><ul class="list contacts">${d0.contacts.map(c => `<li><span class="g" style="color:${css(COLOR[c.p])}">${GLYPH[c.p]}${GLYPH[c.n] ?? ''}</span><span>${c.p} ${c.verb} your natal ${c.n}</span><small>${orb(c.o)} ${c.closing ? 'applying' : 'separating'}</small></li>`).join('') || '<li>No close transits to your natal chart.</li>'}</ul>
    ${d0.moon.length ? `<h3>${today ? 'The Moon today' : 'The Moon'}</h3><ul class="list contacts">${d0.moon.map(x => `<li><span>${clock(x.ut, S.here.tz)}</span><span>${cap(x.verb)} your natal ${x.n}</span><button class="plain" data-go="${x.ut}" data-focus="Moon">Show it</button></li>`).join('')}</ul>` : ''}
    <p class="credit">City names from <a href="https://www.geonames.org/">GeoNames</a>, CC BY 4.0.</p>`;
}
let sampler = null, hush = null;
function voice() { return sampler ??= (async () => { for (let i = 0; i < 48 && !window.claude?.use; i++) await new Promise(r => setTimeout(r, 250)); const s = await window.claude?.use('sample'); if (!s) throw Object.assign(new Error('no voice'), { code: 'absent' }); return s; })().catch(e => { sampler = null; throw e; }); }
const FAULT = { rate_limited: 'Too many have come at once. Come back within the hour.', refused: 'Mother would not read this one. Ask again.', absent: 'Mother cannot speak here. Your transits are below.' };
async function openSeance() {
  const mine = S.natal, key = toldKey(), d = dossier(S.natal, seanceDay(), S.here, S.conv, isToday()), birth = S.birth, below = cellar.testimony(S.natal, d.now, S.here, clock), ctl = hush = new AbortController(), timer = setTimeout(() => ctl.abort(), 150000); let r = null;
  S.fault = null; S.seance ??= performance.now(); if (S.tab === 'seance') { closeSheet(); setLens('sky'); render(); toTop(); } let k = 0;
  const names = setInterval(() => { const t = LODGES[k++ % LODGES.length], n = $('#ls-name'); if (n) { n.textContent = t.name; $('#ls-sigil').innerHTML = sigil(t.id); $('#ls-head').textContent = t.read ? read(t, mine).head : cellarRead(t.id)?.head ?? ''; } }, 1250);
  try { const [sample] = await Promise.all([voice(), lore()]), prompt = seancePrompt(d, mine, birth, below); for (let go = 0; go < 2 && !whole(r); go++) { let text = ''; try { ({ text } = await sample(prompt, { signal: ctl.signal })); } catch (e) { if (r) break; if (go || ctl.signal.aborted || e.code in FAULT) throw e; } const x = readSeance(mend(text)); if (x && (!r || whole(x))) r = x; } if (!r) throw new Error('garbled'); }
  catch (e) { if (ctl.quiet) S.fault = null; else { console.warn('séance', e.code ?? e.name, e.message); S.fault = FAULT[e.code] ?? (ctl.signal.aborted ? 'The sight did not come. Ask again.' : 'The sight broke before it was whole. Ask again.'); } }
  clearInterval(names); clearTimeout(timer); if (hush === ctl) { S.seance = null; hush = null; } if (S.natal !== mine || hush) return; dirty = true; if (r) { S.told = { key, r }; store.set(TOLD, S.told); } if (S.tab === 'seance') { render(); if (r && small()) $('.report').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); else toTop(); }
}
addEventListener('visibilitychange', () => { if (document.hidden && music.playing()) { music.hush(); beatOff(); } });
function beatOff() { const b = $('[data-act=strike]'); if (b) b.textContent = music.playing() ? 'Stop' : 'Play your music'; document.querySelectorAll('.beats .on').forEach(x => x.classList.remove('on')); }
function endSeance() { if (hush) { hush.quiet = true; hush.abort(); hush = null; } S.seance = null; dirty = true; }

const TABS = [['seance', 'Reading', 'your True Vibe'], ['thirty', 'Traditions', 'all thirty-three'], ['moments', 'Moments', 'your life dates'], ['places', 'Places', 'your lines']];
function render(keep) {
  const p = $('#panel'), top = p.scrollTop; document.querySelectorAll('.tabs [data-tab]').forEach(b => { const on = b.dataset.tab === S.tab; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; }); p.setAttribute('aria-labelledby', 't-' + S.tab);
  p.innerHTML = { seance: seancePanel, thirty: thirtyPanel, moments: momentsPanel, places: placesPanel }[S.tab](); p.scrollTop = keep ? top : 0; sayHour(); drawCaption(); drawBorn();
}
const settled = () => { if (!S.seance) render(true); };

// ---------- lenses, hover cards and sheets ----------
const key = o => `<div class="key">${o.map(([n, c]) => `<i style="--c:${css(c)}">${n}</i>`).join('')}</div>`;
const LENS = { sky: ['The sky', () => `The planets in seven zodiacs.${S.natal ? ' The pale discs are your natal planets.' : ''}`], web: ['Aspects', () => 'Between the planets, and from each to your natal chart. The brightest are closest to exact.' + key(Object.values(ASPECT))], descent: ['Lineage', () => 'Where each tradition began, and which ones it learned from.'],
  fortune: ['Where you belong', () => { const t = theme(); return t ? `The bright line is your ${t.planet} ${ANGLE[t.angle]} line.` : 'Your lines are drawn from your date, time and place of birth.'; }], life: ['Your hundred years', () => 'A turn for each year, rising from your birth. It swells at the turning points.'],
  cloud: ['Where you are likely to be', () => 'The height of the curtain is the chance of finding you at that part of the zodiac. The green rod is the direction you are measured from.'], strings: ['The gap, sounding', () => 'Ten planets on the span between your birthplace and where you are. The bright ones are in tune with you.'], volts: ['Your current', () => 'Seven planets, seven metals, one wire. Sparks run toward whatever is taking from you. The faint ones are below the horizon.'] };
function drawCaption() { const t = S.tab === 'thirty' && byId[S.sel], [n, f] = t ? [t.name, () => t.cycles ? `${esc(t.place)}. The wheels stand at the day in red${S.natal ? ' and at your birth in gold' : ''}.` : `${esc(t.place)}.`] : LENS[S.lens]; $('#caption').innerHTML = `<b>${esc(n)}</b><div>${f()}</div>`; }
function setLens(l, keepCam) { S.lens = l; closeSheet(); $('#tip').hidden = true; S.onlyPlanet = null; drawCaption(); scene.set({ ut: S.ut, spin: spinNow(), place: S.birth?.place ?? null, here: S.here }); scene.setLens(l, keepCam); dirty = true; }
const NATURE = { Sun: 'The king and the lamp. What must be seen.', Moon: 'The mother of tides. Body, memory and crowds.', Mercury: 'The scribe. Trade, wit and theft.', Venus: 'The lover and the peacemaker. Pleasure, and its price.', Mars: 'The iron one. Severance, heat and will.', Jupiter: 'The judge. Increase and mercy.', Saturn: 'The keeper of the gate. Time, debt and stone.', Uranus: 'The breaker of towers.', Neptune: 'The drowner and the dreamer.', Pluto: 'The lord beneath. What is buried and does not stay so.' };
const ANGLE = { rising: 'Ascendant', setting: 'Descendant', overhead: 'Midheaven', underfoot: 'Imum Coeli' };
const nearest = (lat, lo, max = 4000) => { let best = null, d = 1e9; const c = Math.cos(lat * Math.PI / 180); for (const x of cities.slice(0, max)) { const q = Math.hypot(x.lat - lat, wrap(x.lon - lo) * c); if (q < d) { d = q; best = x; } } return { c: best, d }; };
function crossing(f, step, n) { let a = f(S.ut); for (let i = 1; i <= n; i++) { const t = S.ut + i * step, b = f(t); if (b !== a) { let lo = t - step, hi = t; for (let k = 0; k < 16; k++) { const c = (lo + hi) / 2; f(c) === a ? lo = c : hi = c; } return { ut: hi, to: b }; } } return null; }
function cardFor(o, full) {
  const pos = scene.pos, pairs = P => `<dl class="pairs">${P.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`, g = n => `<span class="g" style="color:${css(COLOR[n])}">${GLYPH[n]}</span>`;
  switch (o.kind) {
    case 'planet': { const l = pos[o.name].lon, back = wrap(lon(o.name, S.ut + .5) - l) < 0, seats = Object.entries(RINGS).map(([id, r]) => [r.name, esc(r.labels[cellAt(id, l, S.ut)])]); let h = `<h4>${g(o.name)}${o.name}</h4><p>${deg(l)}${back ? ', retrograde' : ''}</p>`; if (!full) return h + pairs(seats.slice(1, 4)) + '<p class="mute">Press for all seven zodiacs.</p>';
      const slow = ['Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'].includes(o.name), c = crossing(t => Math.floor(mod(lon(o.name, t), 360) / 30), o.name === 'Moon' ? .25 : slow ? 12 : 1, slow ? 900 : 260); return h + `<p>${NATURE[o.name]}</p>${pairs(seats)}${S.natal?.pos[o.name] ? `<p>Your natal ${o.name}: ${deg(S.natal.pos[o.name].lon)}.</p>` : ''}${c ? `<p>Enters ${SIGNS[c.to]} on ${localDay(c.ut)}.</p>${goto(c.ut, 'Go to the ingress')}` : ''}`; }
    case 'natal': { const l = S.natal.pos[o.name].lon, hit = PLANETS.filter(p => pos[p]).flatMap(p => [0, 60, 90, 120, 180].map(a => [p, a, Math.abs(Math.abs(wrap(pos[p].lon - l)) - a)])).filter(x => x[2] < 3).sort((a, b) => a[2] - b[2]); return `<h4>${g(o.name)}Your natal ${o.name}</h4><p>${deg(l)}</p>${full ? `<p>${NATURE[o.name]}</p>` : ''}${hit.length ? pairs(hit.slice(0, full ? 6 : 2).map(([p, a, q]) => [`${p} ${ASPECT[a][0]}`, orb(q)])) : '<p>No close transits to it now.</p>'}`; }
    case 'cell': { const R = RINGS[o.ring], inside = PLANETS.filter(p => pos[p] && cellAt(o.ring, pos[p].lon, S.ut) === o.i), mine = S.natal ? Object.keys(S.natal.pos).filter(p => cellAt(o.ring, S.natal.pos[p].lon, S.ut) === o.i) : []; const h = `<h4>${o.ring === 'tropical' ? `<span class="g">${SIGN_GLYPH[o.i]}</span>` : ''}${esc(R.labels[o.i])}</h4><p>${esc(R.name)}, ${o.i + 1} of ${R.labels.length}</p>${pairs([...(inside.length ? [['Here now', inside.join(', ')]] : []), ...(mine.length ? [['Natal', mine.join(', ')]] : [])])}`; if (!full) return h;
      const st = t => RINGS[o.ring].starts(t)[o.i]; let t = S.ut + mod(st(S.ut) - lon('Sun', S.ut), 360) / .98565; for (let k = 0; k < 4; k++) t += wrap(st(t) - lon('Sun', t)) / .98565; const T = TRADITIONS.find(x => x.ring === o.ring && o.ring !== 'tropical'); return h + `<p>The Sun enters on ${localDay(t)}.</p>${goto(t, 'Go to that day')}${T ? `<button class="plain" data-trad="${T.id}">Open ${esc(T.name)}</button>` : ''}`; }
    case 'aspect': { const [w, c] = ASPECT[o.deg], h = `<h4>${g(o.a)}${g(o.b)}${cap(w)}</h4><p>${o.a} and ${o.mine ? 'your natal ' : ''}${o.b}, orb ${orb(o.orb)}.</p>`; if (!full) return h; const e = o.mine ? nextExact(o.a, S.natal.pos[o.b].lon, o.deg, S.ut - 30, 260) : (() => { let b = [9, S.ut]; const fast = [o.a, o.b].includes('Moon'), st = fast ? .04 : .5; for (let t = S.ut - 160 * st; t < S.ut + 160 * st; t += st) { const q = Math.abs(Math.abs(wrap(lon(o.a, t) - lon(o.b, t))) - o.deg); if (q < b[0]) b = [q, t]; } return b[1]; })(); return h + `<p>${NATURE[o.a]} ${NATURE[o.b]}</p><p>Closest on ${localDay(e)}.</p>${goto(e, 'Go to that hour')}`; }
    case 'line': return `<h4>${g(o.planet)}${o.planet} ${ANGLE[o.angle]}</h4><p>${S.natal?.timeKnown ? 'A line of your natal chart.' : `${o.planet} is ${o.angle} here now.`}</p>${full ? `<p>${NATURE[o.planet]}</p>` : ''}`;
    case 'pin': { const t = byId[o.id]; return `<h4>${sigil(t.id)}${esc(t.name)}</h4><p>${esc(t.place)}</p>${pairs([...(S.natal ? [['You', esc(read(t, S.natal).head)]] : []), ['This day', esc(read(t, current()).head)]])}`; }
    case 'spot': return o.what === 'born' ? (q => q ? `<h4>Your birthplace</h4><p>${esc(q.name)}, ${esc(q.country)}</p>` : '')(S.mark ?? S.birth?.place) : `<h4>Where you are</h4><p>${esc(S.here.name)}, ${esc(S.here.country)}</p>`;
    case 'descent': return `<h4>${sigil(o.a)}${sigil(o.b)}${o.year < 0 ? `${-o.year} BCE` : o.year}</h4><p><b>${esc(byId[o.a].name)} to ${esc(byId[o.b].name)}.</b> ${esc(o.text)}</p>${full ? `<button class="plain" data-trad="${o.a}">${esc(byId[o.a].name)}</button><button class="plain" data-trad="${o.b}">${esc(byId[o.b].name)}</button>` : ''}`;
    case 'peak': return `<h4>${monthOf(o.peak.ut)}</h4><p>${cap(ageAt(o.peak.ut))}. ${o.peak.traditions} traditions agree.</p>${force(o.peak.score / S.conv.max)}<div class="moment" style="border:0;padding:0">${full ? omens(o.peak.events, 5) : `<p>${o.peak.events.slice(0, 3).map(e => esc(e.title)).join('. ')}.</p>`}</div>${full ? goto(o.peak.ut) : ''}`;
    case 'bead': return `<h4>${sigil(o.e.tid)}${esc(o.e.title)}</h4><p>${utName(o.e.ut)}, ${ageAt(o.e.ut)}</p>${full ? `<p>${esc(o.e.text)}</p>${goto(o.e.ut)}` : ''}`;
    case 'cloud': { const r = cellarRead('hilbert'), w = r.wave(scene.calm ? 0 : scene.t * .1); let p = 0; for (let a = 0; a < 30; a++) p += cellar.density(w, (o.i * 30 + a + .5) * Math.PI / 180) * Math.PI / 180; return `<h4><span class="g">${SIGN_GLYPH[o.i]}</span>${SIGNS[o.i]}</h4><p>${(p * 100).toFixed(1)}% of you is in here.</p>${full ? `<p>${p > .15 ? 'Look for yourself here first.' : p > .06 ? 'Enough of you to be recognized.' : 'Almost none of you.'}</p>` : ''}`; }
    case 'string': { const x = o.x, n = cellar.pitch(x.f); return `<h4>${g(x.p)}${x.p}, ${n.name}${n.octave}</h4>${pairs([['Pitch', `${x.f.toFixed(1)} Hz`], ['Your mode', ord(x.n)], ['Out by', `${Math.abs(x.off).toFixed(0)} cents ${x.off < 0 ? 'flat' : 'sharp'}`]])}${full ? `<p>${x.near > .5 ? 'Close enough to set you sounding.' : 'Out of tune with you on this day.'}</p>` : ''}`; }
    case 'volt': { const x = o.x, m = cellar.METALS[x.p]; return `<h4>${g(x.p)}${cap(x.metal)}</h4>${pairs([['Standard potential', `${cellar.signed(m[3], 3)} V`], ['As it stands', `${cellar.signed(x.E, 3)} V`], [x.p, `${Math.abs(x.alt).toFixed(0)}° ${x.alt > 0 ? 'up' : 'under'}`]])}<p>${x.dv > 0 ? 'Taking' : 'Giving'} ${Math.abs(x.dv).toFixed(2)} volts.</p>${full ? `<p>${NATURE[x.p]}</p>` : ''}`; }
    case 'wheel': return `<h4>${sigil(o.t)}${esc(o.label)}</h4><p>${[o.on && 'Rules this day.', o.birth && 'Ruled your birth.'].filter(Boolean).join(' ')}</p>`;
    case 'fame': return `<h4>${esc(o.f.title)}</h4><p>${utName(o.f.ut)}</p><p>${esc(o.f.text)}</p>`;
  }
  return '';
}
function placeCard(el, x, y, W, H) { const w = el.offsetWidth, h = el.offsetHeight; let l = x + 20, t = y + 16; if (l + w > W - 8) l = x - w - 16; if (t + h > H - 8) t = y - h - 14; el.style.transform = `translate(${Math.round(Math.max(8, Math.min(W - w - 8, l)))}px,${Math.round(Math.max(8, Math.min(H - h - 8, t)))}px)`; }
let tipped = null; const fine = matchMedia('(hover: hover)');
function onHover(o, x, y) { const el = $('#tip'); if (!o || !fine.matches || S.seance || !$('#sheet').hidden) { el.hidden = true; tipped = null; return; } if (tipped !== o) { tipped = o; el.innerHTML = cardFor(o); } el.hidden = false; placeCard(el, x, y, $('.stage').clientWidth, $('.stage').clientHeight); }
function closeSheet() { $('#sheet').hidden = true; S.focus = null; dirty = true; }
function onPick(o, x, y, ground) {
  if (form && ground && (!o || o.kind === 'spot')) { const { c } = nearest(ground.lat, ground.lon, 18400); form.city.set(c); S.mark = c; $('#birth-error').textContent = ''; dirty = true; return; }
  $('#tip').hidden = true; if (!o || S.seance) return closeSheet(); if (o.kind === 'pin') return select(o.id);
  const el = $('#sheet'); el.innerHTML = `<button class="shut" aria-label="Close">×</button>${cardFor(o, true)}${o.kind === 'pin' ? `<button class="plain" data-trad="${o.id}">Open this astrology</button>` : ''}`; el.hidden = false; el.scrollTop = 0; S.focus = o.kind === 'planet' ? o.name : null; if (o.planet) S.onlyPlanet = o.planet; dirty = true; placeCard(el, x, y, $('.stage').clientWidth, $('.stage').clientHeight);
}

// ---------- time ----------
function showClock() {
  const m = current(), l = $('#line'), fast = S.travel || S.play && S.speed >= 1; $('#date-text').textContent = `${m.d} ${MONTHS[m.m - 1]} ${yearName(m.y)}`;
  $('#time-text').textContent = fast ? (S.natal && S.ut > S.natal.ut && S.ut < S.natal.ut + 130 * YEAR ? cap(ageAt(S.ut)) : '') : atBirth() ? (S.natal.timeKnown ? `The minute of your birth, ${clock(S.ut, S.birth.place.tz)}` : 'The day of your birth') : `${clock(S.ut, S.here.tz)}, ${S.here.name} time${fromJdn(m.jdn).julian ? ', Julian calendar' : ''}`;
  l.setAttribute('aria-valuenow', Math.round(utYear(S.ut))); l.setAttribute('aria-valuemin', -3113); l.setAttribute('aria-valuemax', 5000); l.setAttribute('aria-valuetext', $('#date-text').textContent);
}
function settle() { if (S.spin !== null) { S.ut = clampUt(S.ut + wrap(S.spin - gmst(S.ut)) / 360.9856); S.spin = null; } }
function run(dir, rate) { if (S.travel) finishTravel(); settle(); S.play = dir; S.speed = rate; if (dir && rate >= 1) S.spin = gmst(S.ut); dirty = true; if (!dir) settled(); }
function halt() { shuttle.set(0, true); if (S.play) run(0, 0); }
function finishTravel() { S.ut = S.travel.to; S.spin = null; S.travel = null; dirty = true; }
function travel(to, ms = 2000) { halt(); to = clampUt(to); if (still) ms = 1; S.travel = { from: S.ut, to, t0: performance.now(), ms, s0: spinNow(), turn: wrap(gmst(to) - spinNow()) }; const [a, b] = S.view, w = b - a; if (to < a || to > b) S.viewGoal = [to - w / 2, to + w / 2]; }
let sceneRead = null, sceneAt = 0;
function cellarScene(t) { if (!S.cellar || !S.natal) return sceneRead = null; if (!(S.travel || S.play) || sceneRead?.id !== S.cellar || t - sceneAt > 140) { sceneAt = t; sceneRead = cellarRead(); } return sceneRead; }
let lastPanel = 0, lastFrame = performance.now(), lastDraw = 0;
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (t - lastFrame) / 1000); lastFrame = t; let moved = false;
  if (S.travel) { const v = S.travel, k = Math.max(0, Math.min(1, (t - v.t0) / v.ms)), e = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; S.ut = v.from + (v.to - v.from) * e; S.spin = v.s0 + v.turn * e; moved = true; if (k === 1) { finishTravel(); settled(); } }
  else if (S.play) { const n = clampUt(S.ut + S.play * S.speed * dt); if (n === S.ut) halt(); S.ut = n; moved = true; if (S.play > 0 && S.ut > S.view[1] || S.play < 0 && S.ut < S.view[0]) { const w = S.view[1] - S.view[0]; S.view = [S.ut - w / 2, S.ut + w / 2]; } }
  if (S.viewGoal) { S.view = S.view.map((x, i) => x + (S.viewGoal[i] - x) * .14); if (Math.abs(S.view[0] - S.viewGoal[0]) < (S.view[1] - S.view[0]) / 900) { S.view = S.viewGoal; S.viewGoal = null; } moved = true; }
  const changed = moved || dirty; if (changed) { scene.set({ ut: S.ut, spin: spinNow(), natal: S.natal, sel: S.sel, place: S.mark ?? S.birth?.place ?? null, here: S.here, conv: S.conv, seance: S.seance, focus: S.focus, now: current(), onlyPlanet: S.onlyPlanet, theme: theme(), city: S.city, cellar: cellarScene(t), rushing: !!S.travel || S.play && S.speed > 700 }); showClock(); drawLine(); }
  const alive = scene.tick(t); if (changed || scene.warm || scene.goal || scene.moved || alive && t - lastDraw > 30) { lastDraw = t; scene.moved = false; scene.draw(); } dirty = false;
  if (S.play && S.tab === 'thirty' && !S.cellar && t - lastPanel > 400) { lastPanel = t; const r = $('#reading'); if (r) { if (!(S.natal && S.which !== 'date')) r.innerHTML = facts(read(byId[S.sel], current())); } else document.querySelectorAll('.trads [data-trad]').forEach(b => { b.querySelector(S.natal ? 'i' : 'span').textContent = read(byId[b.dataset.trad], current()).head; }); }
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
    const used = [[X(S.ut) - 4, X(S.ut) + 4], [X(S.natal.ut) - 2, X(S.natal.ut) + 44]]; c.peaks.forEach(p => { const x = X(p.ut), py = y(p.i); if (x < 0 || x > w) return; marks.push({ x, ut: p.ut, o: { kind: 'peak', peak: p } }); g.fillStyle = '#ff5436'; g.beginPath(); g.moveTo(x, py - 6); g.lineTo(x + 5, py); g.lineTo(x, py + 6); g.lineTo(x - 5, py); g.fill(); const t = p.events[0].title, tw = g.measureText(t).width / 2 + 7, cx = Math.max(tw, Math.min(w - tw, x)); if (used.every(u => cx + tw < u[0] || cx - tw > u[1])) { used.push([cx - tw, cx + tw]); g.fillStyle = '#fff'; g.fillText(t, cx, py - 11); } });
  } else { const used = []; FAMOUS.forEach(f => { const x = X(f.ut); if (x < 0 || x > w) return; marks.push({ x, ut: f.ut, o: { kind: 'fame', f } }); g.fillStyle = '#f6bc3e'; g.beginPath(); g.moveTo(x, base - 6); g.lineTo(x + 5, base); g.lineTo(x, base + 6); g.lineTo(x - 5, base); g.fill(); const tw = g.measureText(f.title).width / 2 + 7, cx = Math.max(tw, Math.min(w - tw, x)); for (let row = 0; row < 3; row++) if (used.every(u => u[2] !== row || cx + tw < u[0] || cx - tw > u[1])) { used.push([cx - tw, cx + tw, row]); g.fillStyle = '#fff'; g.fillText(f.title, cx, base - 14 - row * 20); break; } }); }
  const x = X(S.ut); g.fillStyle = '#ff5436'; g.fillRect(x - 1, 0, 2, base + 6); g.beginPath(); g.arc(x, 5, 5, 0, 7); g.fill();
}
const at = e => e.clientX - line.getBoundingClientRect().left, toUt = x => S.view[0] + x / line.clientWidth * (S.view[1] - S.view[0]), markAt = x => marks.filter(k => Math.abs(k.x - x) < 9).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0]; let drag = null;
line.addEventListener('pointerdown', e => { halt(); drag = { x: at(e), moved: false }; line.setPointerCapture(e.pointerId); $('#tip').hidden = true; });
line.addEventListener('pointermove', e => { const x = at(e); if (!drag) { const m = markAt(x), el = $('#tip'); if (m && fine.matches) { if (tipped !== m.o) { tipped = m.o; el.innerHTML = cardFor(m.o); } el.hidden = false; placeCard(el, x + line.offsetLeft, scene.parent.clientHeight, $('.stage').clientWidth, scene.parent.clientHeight); } else el.hidden = true; return; } if (!drag.moved && Math.abs(x - drag.x) < 4) return; if (!drag.moved) { if (S.travel) finishTravel(); S.spin = gmst(S.ut); } drag.moved = true; S.ut = clampUt(toUt(Math.max(0, Math.min(line.clientWidth, x)))); dirty = true; });
line.addEventListener('pointerup', e => { if (!drag) return; const x = at(e); if (drag.moved) { settle(); settled(); } else travel(markAt(x)?.ut ?? toUt(x)); drag = null; dirty = true; });
line.addEventListener('pointercancel', () => { settle(); drag = null; }); line.addEventListener('pointerleave', () => { if (!drag) $('#tip').hidden = true; });
line.addEventListener('wheel', e => { e.preventDefault(); S.viewGoal = null; const w0 = S.view[1] - S.view[0]; if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) S.view = S.view.map(v => v + e.deltaX / line.clientWidth * w0); else { const c = toUt(at(e)), f = Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .004); if (w0 * f < YEAR || w0 * f > 8200 * YEAR) return; S.view = S.view.map(v => c + (v - c) * f); } dirty = true; }, { passive: false });
line.addEventListener('keydown', e => { const d = { ArrowRight: 30.4, ArrowLeft: -30.4, PageUp: YEAR, PageDown: -YEAR }[e.key]; if (d) { e.preventDefault(); travel((S.travel?.to ?? S.ut) + d, 300); } }); new ResizeObserver(() => dirty = true).observe(line);
$('#today').onclick = () => travel(nowUt());
addEventListener('pointermove', e => { const m = $('.mother .pupils'); if (!m) return; const b = m.closest('svg').getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2, r = Math.hypot(x, y) || 1, k = Math.min(4.5, r / 40); m.style.transform = `translate(${x / r * k}px,${y / r * k}px)`; });
const shutJump = () => { $('#jump').hidden = true; $('#now-date').setAttribute('aria-expanded', false); }, leap = x => x && x.y >= -3113 && x.y <= 5000 ? x : null;
const goTo = x => { const { y, m, d } = x, h = current().hour, n = jdnOf(x) - J2000 - .5 + h / 24; travel(n - zoneOffset(S.here.tz, n) / 24); shutJump(); $('#now-date').focus({ preventScroll: true }); }, jumpCal = new Calendar($('#j-cal'), { min: -3113, max: 5000, label: 'Go to a day', onPick: goTo });
$('#now-date').onclick = () => { if (!$('#jump').hidden) return shutJump(); const c = current(), n = new Moment(nowUt(), S.here); $('#jump').hidden = false; $('#now-date').setAttribute('aria-expanded', true); $('#j-date').value = ''; $('#j-says').textContent = ''; jumpCal.show({ y: c.y, m: c.m, d: c.d }, { y: n.y, m: n.m, d: n.d }); $('#j-cal [tabindex="0"]')?.focus({ preventScroll: true }); };
$('#j-date').oninput = () => { const x = leap(readDate($('#j-date').value)); $('#j-says').textContent = x ? day(x) : ''; if (x) jumpCal.show(x, jumpCal.today); };
$('#jump-go').onclick = () => { const x = leap(readDate($('#j-date').value)); if (x) return goTo(x); $('#j-says').textContent = 'Write a day, a month or a year, from 3114 BCE to 5000.'; $('#j-date').focus(); };
$('#jump').onkeydown = e => { if (e.key === 'Escape') { shutJump(); $('#now-date').focus(); } if (e.key === 'Enter' && e.target.id === 'j-date') $('#jump-go').click(); };
document.addEventListener('pointerdown', e => { if (!$('#jump').hidden && !e.target.closest('#jump, #now-date')) shutJump(); }); document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#sheet').hidden) closeSheet(); });

// ---------- casting ----------
async function cast(b, fresh = true) {
  endSeance(); const [y, m, d] = b.date.split('-').map(Number), [h, mi] = (b.time || '12:00').split(':').map(Number), ut = localToUt(y, m, d, h + mi / 60, b.place.tz);
  Object.assign(S, { birth: b, natal: new Moment(ut, b.place, !!b.time), events: null, conv: null, cityLines: null, which: 'birth', view: [ut - 4 * YEAR, ut + (LIFE + 2) * YEAR], viewGoal: null, day: null, fault: null, told: store.get(TOLD) }); dirty = true; S.entry = S.erasing = false; if (fresh) { travel(nowUt(), 1); if (S.tab === 'seance' && S.told?.key !== toldKey()) S.seance = performance.now(); home(); } render(); if (fresh) toTop();
  const mine = S.natal, events = await findMoments(mine, { sex: b.sex }); if (S.natal !== mine) return; S.events = events; S.conv = converge(events, mine.ut); dirty = true; if (fresh && S.seance && !hush) openSeance(); else if (!S.seance) render(true);
}
function forget() { endSeance(); music.hush(); S.cellar = null; S.erasing = false; store.drop(KEY); store.drop(TOLD); form = null; Object.assign(S, { entry: true, birth: null, natal: null, events: null, conv: null, cityLines: null, onlyPlanet: null, told: null, day: null, view: [nowUt() - 60 * YEAR, nowUt() + 60 * YEAR] }); home(); render(); }
function findHere() { // the visitor's own clock, and the greatest city that keeps it
  const canon = z => { try { return new Intl.DateTimeFormat('en', { timeZone: z }).resolvedOptions().timeZone; } catch { return z; } }, tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', kept = store.get(HERE), pack = c => ({ name: c.name, country: c.country, lat: c.lat, lon: c.lon, tz: c.tz }); if (kept?.tz === tz && kept.name) return kept;
  if (/^(Etc\/)?(UTC|GMT|UCT|Universal|Zulu)$/i.test(tz)) { const b = store.get(KEY)?.place, l = b?.tz ? b : cities.find(c => c.name === 'London'); return { ...pack(l), guess: true }; } // a clock set to no country says nothing of where its owner is
  const u = nowUt(), same = c => zoneOffset(c.tz, u) === zoneOffset(tz, u) && zoneOffset(c.tz, u + 182) === zoneOffset(tz, u + 182), c = cities.find(c => c.tz === tz) ?? cities.find(c => canon(c.tz) === canon(tz)) ?? cities.find(same); return c ? { ...pack(c), tz, guess: true } : { name: tz.split('/').pop().replace(/_/g, ' '), country: '', lat: 0, lon: 0, tz };
}

// ---------- hands ----------
function select(id) { const t = byId[id]; S.sel = id; S.cellar = null; S.tab = 'thirty'; S.onlyPlanet = null; if (S.lens !== 'sky') { S.lens = 'sky'; drawCaption(); scene.setLens('sky', true); } music.hush(); closeSheet(); scene.lookAt(t.lat, t.lon, scene.fit(t.cycles ? 8 + t.cycles.length * 2.6 : 14)); render(); toTop(); }
function showTab(t) { music.hush(); S.sel = S.cellar = null; S.erasing = false; S.tab = t; dirty = true; home(); render(); toTop(); }
function home() { if (S.sel) return; setLens(S.cellar ? (S.natal ? cellar.LODGERS.find(x => x.id === S.cellar).lens : 'sky') : { seance: 'sky', thirty: 'descent', moments: S.natal ? 'life' : 'sky', places: 'fortune' }[S.tab]); if (theme()) seek(S.want); } // each page brings its own map
function settleIn(c) { // the city the visitor is in, which every reading of the day is taken from
  S.cityLines = null; S.here = { name: c.name, country: c.country, lat: c.lat, lon: c.lon, tz: c.tz }; if (c.tz === Intl.DateTimeFormat().resolvedOptions().timeZone) store.set(HERE, S.here);
  const el = $('#here-city'); if (el) el.innerHTML = ''; dirty = true; music.hush(); if (S.cellar) setLens(S.lens); if (S.seance) endSeance(); render(true); }
const ACT = { keeper: meet, now: () => travel(nowUt()), erase: () => { S.erasing = true; render(true); }, spare: () => { S.erasing = false; render(true); }, web: () => { setLens(S.lens === 'web' ? 'sky' : 'web'); render(true); if (small()) $('.stage').scrollIntoView(); }, strike: () => { if (music.playing()) music.hush(); else music.perform(cellarRead('casimir'), i => { document.querySelectorAll('.beats i').forEach(x => x.classList.toggle('on', +x.dataset.beat === i)); }); beatOff(); }, list: () => showTab('thirty'), birth: () => { S.which = 'birth'; render(true); }, date: () => { S.which = 'date'; render(true); }, change: () => { S.erasing = false; S.entry = true; drawBorn(); const d = $('#b-date'); d.focus({ preventScroll: true }); d.select(); if (small()) $('#born').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); }, keep: () => { S.entry = false; drawBorn(); }, forget, open: openSeance, hush: () => { endSeance(); render(); },
  'day-now': () => { S.day = null; S.fault = null; render(); travel(nowUt()); }, 'day-map': () => { S.day = S.ut; S.fault = null; render(); }, move: () => { const f = cityFinder($('#here-city'), cities, settleIn); f.input.focus({ preventScroll: true }); f.input.addEventListener('keydown', e => { if (e.key === 'Escape') { $('#here-city').innerHTML = ''; drawBorn(); } }); } };
$('#panel').addEventListener('click', act); $('#born').addEventListener('click', act); $('#sheet').addEventListener('click', act);
function act(e) {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if ((d.go || d.city) && small()) $('.stage').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); if (b.classList.contains('shut') && !d.act) return closeSheet();
  if (d.tab) showTab(d.tab); else if (d.cellar) openCellar(d.cellar); else if (d.trad) select(d.trad); else if (d.go) { closeSheet(); if (d.focus) { if (S.lens !== 'sky') setLens('sky'); S.focus = d.focus; } travel(+d.go); } else if (d.mode) { S.mode = d.mode; render(true); } else if (d.want) { seek(+d.want); render(true); } else if (d.city) { const c = cities[d.city]; S.city = c.i; scene.lookAt(c.lat, c.lon, scene.fit(12)); render(true); }
  else if (d.act) ACT[d.act](); }
$('#panel').addEventListener('pointerover', e => { const h = e.target.closest('[data-hour]'); if (h) sayHour(+h.dataset.hour); else if (e.target.closest('.hours')) sayHour(); }); $('#panel').addEventListener('pointerdown', e => { const h = e.target.closest('[data-hour]'); if (h) sayHour(+h.dataset.hour); });
$('.tabs').innerHTML = TABS.map(([k, n, s]) => `<button role="tab" id="t-${k}" aria-controls="panel" data-tab="${k}">${icon(k)}${n}<small>${s}</small></button>`).join('') + `<button type="button" class="to-sky">${icon('sky')}The sky<small>the map</small></button>`;
$('.to-sky').onclick = () => $('.stage').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); $('.tabs').onclick = e => { const t = e.target.closest('[data-tab]'); if (t && scene) showTab(t.dataset.tab); }; $('.tabs').onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const b = [...document.querySelectorAll('.tabs [data-tab]')], n = b[mod(b.indexOf(document.activeElement) + d, TABS.length)]; n.focus(); n.click(); } };


// ---------- opening ----------
async function reveal(near, far) { // the curtain stays until every picture and letter is in, both views have been drawn, and frames come evenly
  const tick = () => new Promise(requestAnimationFrame), until = async (f, ms) => { const a = performance.now(); while (!f() && performance.now() - a < ms) await tick(); }, waiting = () => S.tab === 'seance' && S.lens === 'sky' && !S.sel, stand = async (cam, n) => { if (waiting()) { scene.goal = null; scene.follow = false; scene.cam = { ...scene.cam, ...cam }; } for (let i = 0; i < n; i++) await tick(); };
  await stand(far, 2); await until(() => scene.whole() && (!S.natal || S.conv), 12000); await stand(near, 5); await stand(far, 5);
  let even = 0, last = performance.now(); await until(() => { const t = performance.now(), gap = t - last; last = t; even = gap < 30 ? even + 1 : 0; return even > 14; }, 2000);
  scene.warm = false; if (waiting()) { scene.cam = { ...scene.cam, zoom: far.zoom - .3, rotationOrbit: far.rotationOrbit - 9 }; scene.fly({ ...far }, 3200); } const veil = $('#veil'); veil.classList.add('gone'); setTimeout(() => veil.remove(), 1200);
}
async function start() {
  const get = u => fetch(u).then(r => { if (!r.ok) throw new Error(`${u} returned ${r.status}`); return r.json(); }), FONTS = [['700 20px "Alegreya Sans"', 'Aé'], ['500 20px "Noto Sans Symbols", "Noto Sans Symbols 2"', '☉☽☿♀♂♃♄♅♆♇♈♉♊♋♌♍♎♏♐♑♒♓'], ['400 40px "Noto Music"', '𝄞♭♯𝄫𝄪'], ['700 20px "Noto Serif TC"', '角亢氐房心尾箕斗牛女虛危室壁奎婁胃昴畢觜參井鬼柳星張翼軫甲乙丙丁戊己庚辛壬癸'], ['700 20px "Grenze Gotisch"', 'A'], ['500 20px "Grenze Gotisch"', 'A']];
  const [sky, raw] = await Promise.all([get('data/sky.json'), get('data/cities.json'), Promise.race([Promise.all(FONTS.map(f => document.fonts.load(...f))), new Promise(r => setTimeout(r, 4000))]).catch(() => {})]), region = new Intl.DisplayNames(['en'], { type: 'region' });
  cities = raw.c.map(([name, cc, lat, lo, tz], i) => { const [k, st] = cc.split('-'); let country = k; try { country = region.of(k); } catch {} return { i, name, country: st ? `${st}, ${country}` : country, lat, lon: lo, tz: raw.tz[tz], key: fold(name) }; }); S.here = findHere();
  shuttle = new Shuttle($('#shuttle'), run); scene = new Scene($('#scene'), prepareSky(sky), { onHover, onPick, onMove: () => { $('#tip').hidden = true; } }); scene.set({ ut: S.ut, spin: spinNow(), now: current(), here: S.here }); scene.warm = true;
  const saved = store.get(KEY); if (saved?.date && saved.place?.tz) cast(saved, false).catch(e => { console.error(e); forget(); }); else render();
  scene.lookAt(S.here.lat, S.here.lon, scene.fit(15)); Object.assign(scene.cam, scene.goal.to); scene.setLens('sky'); globalThis.heavens = { S, scene, travel, select, setLens, render }; requestAnimationFrame(frame); await reveal({ ...scene.cam }, scene.goal.to);
  lore().then(() => { if (S.tab === 'thirty' && S.sel) render(true); }, e => console.error(e));
}
start().catch(e => { console.error(e); for (const l of document.querySelectorAll('.loading')) l.textContent = 'The sky did not load. Check your connection and reload the page.'; });
