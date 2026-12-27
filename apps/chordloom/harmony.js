// Formulae use scale degrees so that e.g. C7♯9 and Cm7 spell their thirds differently.
const groups = {
  Basic: {
    '': '1 3 5',
    m: '1 b3 5',
    5: '1 5',
    dim: '1 b3 b5',
    aug: '1 3 #5',
    sus2: '1 2 5',
    sus4: '1 4 5',
    'sus2♭5': '1 2 b5',
  },
  Sevenths: {
    maj7: '1 3 5 7',
    m7: '1 b3 5 b7',
    7: '1 3 5 b7',
    'm7♭5': '1 b3 b5 b7',
    dim7: '1 b3 b5 bb7',
    mMaj7: '1 b3 5 7',
    '7sus2': '1 2 5 b7',
    '7sus4': '1 4 5 b7',
    maj7sus2: '1 2 5 7',
    maj7sus4: '1 4 5 7',
    aug7: '1 3 #5 b7',
    augMaj7: '1 3 #5 7',
  },
  Added: {
    6: '1 3 5 6',
    m6: '1 b3 5 6',
    '6/9': '1 3 5 6 9',
    'm6/9': '1 b3 5 6 9',
    add9: '1 3 5 9',
    madd9: '1 b3 5 9',
    add11: '1 3 5 11',
    madd11: '1 b3 5 11',
    'add♯11': '1 3 5 #11',
    'madd♭9': '1 b3 5 b9',
    add2: '1 2 3 5',
    madd2: '1 2 b3 5',
  },
  Extended: {
    maj9: '1 3 5 7 9',
    m9: '1 b3 5 b7 9',
    9: '1 3 5 b7 9',
    mMaj9: '1 b3 5 7 9',
    '9sus4': '1 4 5 b7 9',
    11: '1 3 5 b7 9 11',
    m11: '1 b3 5 b7 9 11',
    maj11: '1 3 5 7 9 11',
    13: '1 3 5 b7 9 13',
    maj13: '1 3 5 7 9 13',
    m13: '1 b3 5 b7 9 11 13',
    '13sus4': '1 4 5 b7 9 13',
  },
  Altered: {
    '7♭5': '1 3 b5 b7',
    '7♭9': '1 3 5 b7 b9',
    '7♯9': '1 3 5 b7 #9',
    '7♯11': '1 3 5 b7 #11',
    '7♭13': '1 3 5 b7 b13',
    '7♭5♭9': '1 3 b5 b7 b9',
    '7♯5♯9': '1 3 #5 b7 #9',
    '7♯5♭9': '1 3 #5 b7 b9',
    '9♯5': '1 3 #5 b7 9',
    '9♭5': '1 3 b5 b7 9',
    '9♯11': '1 3 5 b7 9 #11',
    '13♭9': '1 3 5 b7 b9 13',
    '13♯11': '1 3 5 b7 9 #11 13',
    'maj7♯11': '1 3 5 7 #11',
    'maj9♯11': '1 3 5 7 9 #11',
    'maj7♭5': '1 3 b5 7',
    'm9♭5': '1 b3 b5 b7 9',
    'm11♭5': '1 b3 b5 b7 9 11',
  },
};

export const mod = (n) => ((n % 12) + 12) % 12;
const major = [0, 2, 4, 5, 7, 9, 11];
const minor = [0, 2, 3, 5, 7, 8, 10];
const letters = 'CDEFGAB';
const names = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const sharp = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
export const families = Object.keys(groups);
export const shapes = new Map();
for (const [family, qualities] of Object.entries(groups)) {
  for (const [q, formula] of Object.entries(qualities)) {
    const tones = formula.split(' ').map((token) => {
      const step = +token.match(/\d+/)[0] - 1;
      const alteration = token.startsWith('#') ? 1 : -token.indexOf(String(step + 1));
      return { step, pitch: major[step % 7] + 12 * Math.floor(step / 7) + alteration };
    });
    shapes.set(q, { family, tones });
  }
}

function spell(letter, pitch) {
  const d = mod(pitch - major[letter] + 6) - 6;
  return letters[letter] + (d < 0 ? '♭' : '♯').repeat(Math.abs(d));
}

// Keys 0–11 are major, 12–23 minor.
export function tonic(k) {
  return (k >= 12 && [1, 6, 8].includes(k % 12) ? sharp : names)[k % 12];
}
export const keyName = (k) => tonic(k) + (k < 12 ? ' Major' : ' Minor');
export const scale = (k) => (k < 12 ? major : minor);
export function rootName(r, k) {
  const step = scale(k).indexOf(mod(r - k));
  if (step >= 0) return spell((letters.indexOf(tonic(k)[0]) + step) % 7, r);
  return (tonic(k).includes('♯') || [2, 4, 7, 9, 11, 16, 23].includes(k) ? sharp : names)[r];
}
// A root outside the key takes the spelling with fewer accidentals in its chord,
// so E major leads to C♯m rather than D♭m. The key breaks ties.
export function notes({ r, q, k }) {
  const spellFrom = (name) => {
    const letter = letters.indexOf(name[0]);
    return shapes.get(q).tones.map((t) => spell((letter + t.step) % 7, r + t.pitch));
  };
  const usual = spellFrom(rootName(r, k));
  if (scale(k).includes(mod(r - k))) return usual;
  const accidentals = (list) => list.join('').length - list.length;
  return [names[r], sharp[r]]
    .map(spellFrom)
    .reduce((best, other) => (accidentals(other) < accidentals(best) ? other : best), usual);
}
export function symbol(c) {
  const names = notes(c);
  return names[0] + c.q + (c.inv ? '/' + names[c.inv] : '');
}
export function roman({ r, k, q }) {
  const degree = ['I', '♭II', 'II', '♭III', 'III', 'IV', '♯IV', 'V', '♭VI', 'VI', '♭VII', 'VII'][mod(r - k)];
  if (q.startsWith('dim')) return degree.toLowerCase() + '°';
  if (q.startsWith('m') && !q.startsWith('maj')) return degree.toLowerCase() + (q.endsWith('♭5') ? 'ø' : '');
  return degree + (q.startsWith('aug') ? '+' : '');
}
export function midiNotes({ r, q, inv }) {
  const pitches = shapes.get(q).tones.map((t) => t.pitch);
  // Keep extensions high in root position. In inversions put every other voice above the bass.
  const bass = pitches[inv];
  const low = 48 + mod(r + bass + 3) - 3;
  return pitches.map((p) => low + (p < bass ? mod(p - bass) : p - bass)).sort((a, b) => a - b);
}
export const chord = (k, r, q, beats = 4) => ({ k, r: mod(r), q, beats, inv: 0 });

// Each button selects a real voicing from the library. Higher extensions
// follow the seventh already in the chord, so maj7 → 9 gives maj9.
const chordTypes = {
  Major: {
    plain: '',
    7: '7',
    maj7: 'maj7',
    9: '9',
    11: '11',
    13: '13',
    6: '6',
    add9: 'add9',
    add11: 'add11',
  },
  Minor: {
    plain: 'm',
    7: 'm7',
    maj7: 'mMaj7',
    9: 'm9',
    11: 'm11',
    13: 'm13',
    6: 'm6',
    add9: 'madd9',
    add11: 'madd11',
  },
  Dim: { plain: 'dim', 7: 'dim7', ø7: 'm7♭5', 9: 'm9♭5', 11: 'm11♭5' },
  Aug: { plain: 'aug', 7: 'aug7', maj7: 'augMaj7', 9: '9♯5' },
  Sus2: { plain: 'sus2', 7: '7sus2', maj7: 'maj7sus2' },
  Sus4: { plain: 'sus4', 7: '7sus4', maj7: 'maj7sus4', 9: '9sus4', 13: '13sus4' },
  Power: { plain: '5' },
};
function chordType(q, pitches = shapes.get(q).tones.map((t) => t.pitch)) {
  if (q === '5') return 'Power';
  if (q.includes('sus2')) return 'Sus2';
  if (q.includes('sus4')) return 'Sus4';
  if (pitches.includes(8)) return 'Aug';
  if (pitches.includes(3)) return pitches.includes(6) ? 'Dim' : 'Minor';
  return 'Major';
}
// Remember which seventh a major chord had while trying its other types.
function flatSeventh(c) {
  const pitches = shapes.get(c.q).tones.map((t) => t.pitch);
  if (pitches.includes(11)) return false;
  if (chordType(c.q) === 'Major') return dominant(c) || undefined;
  return c.flatSeventh ?? (dominant(c) || undefined);
}
export function chordOptions(c) {
  const { q } = c;
  const pitches = shapes.get(q).tones.map((t) => t.pitch);
  const type = chordType(q, pitches);
  const extensions = { ...chordTypes[type] };
  if (pitches.includes(11)) {
    if (type === 'Major') Object.assign(extensions, { 9: 'maj9', 11: 'maj11', 13: 'maj13' });
    if (type === 'Minor') extensions[9] = 'mMaj9';
  }
  const level = Object.keys(extensions).find((key) => extensions[key] === q);
  // Keep the extension where possible, using the usual seventh for the new type.
  const key = level === 'maj7' || level === 'ø7' ? '7' : level;
  const types = {};
  for (const [name, options] of Object.entries(chordTypes)) {
    if (name === type) types[name] = q;
    else if (name === 'Major' && ['7', '9', '11', '13'].includes(key))
      types[name] = (flatSeventh(c) ? '' : 'maj') + key;
    else types[name] = options[key] ?? options.plain;
  }
  return { type, types, extensions };
}

export function withQuality(c, q) {
  const bass = shapes.get(c.q).tones[c.inv];
  const target = shapes.get(q).tones;
  // Prefer the same bass note, then the same inversion degree (e.g. E → E♭).
  const pitch = target.findIndex((t) => mod(t.pitch) === mod(bass.pitch));
  const degree = target.findIndex((t) => t.step === bass.step);
  return { ...c, q, inv: pitch >= 0 ? pitch : Math.max(0, degree), flatSeventh: flatSeventh(c) };
}

export function inKey(k) {
  const s = scale(k);
  return [3, 4, 5].flatMap((size) =>
    s
      .map((root, i) => {
        const pitches = Array.from({ length: size }, (_, j) => {
          const n = i + 2 * j;
          return s[n % 7] + 12 * Math.floor(n / 7) - root;
        });
        const q = [...shapes].find(
          ([, shape]) => shape.tones.length === size && shape.tones.every((t, j) => t.pitch === pitches[j]),
        )?.[0];
        return q === undefined ? null : chord(k, k + root, q);
      })
      .filter(Boolean),
  );
}

// Each row is an ordered set of familiar moves, expressed in scale degrees.
// A suffix overrides the diatonic triad. M means a major triad.
export const styles = {
  'Neo soul': [
    '1maj7 6m7 4maj7 2m9 57sus4',
    '4maj7 3m7 6m9 2m7 59',
    '2m9 513 1maj9 67',
    '4maj7 4m6 1maj7',
    '6m7 2m7 57 1maj7',
  ],
  Pop: ['1 5 6 4', '6 4 1 5', '1 4 6 5', '1 6 4 5', '4 5sus4 5 1'],
  Jazz: ['2m7 57 1maj7 67', '1maj7 67 2m7 59', '3m7 67♭9 2m9 513', '4maj7 4m7 b77 1maj7', '2m7 b27 1maj7'],
  Rock: ['1 b7M 4 1', '1 4 5 4', '6 5 4 5', '1 5 b7M 4', '15 45 55'],
  'R&B': ['4maj7 57 3m7 6m7', '2m7 59 1maj7 17', '6m9 4maj7 2m7 37', '1maj9 3m7 4maj9 57sus4'],
  Blues: ['17 47 17 17 47 47 17 17 57 47 17 57', '19 49 17 57', '17 67 27 57'],
  Folk: ['1 4 1 5', '1 5 4 1', '6 4 1 5', '1add9 4 5sus4 5', '1 2 4 1'],
  Cinematic: ['1 b6M b3M b7M', '6madd9 4maj7 1add9 5sus4', '1 3M 4 4m', '4add9 6 5 1'],
  Electronic: ['6 4 1 5', '4 5 6 1', '1sus2 b7M b6M b7M', '6m7 4maj7 1add9 5'],
  'Bossa nova': ['1maj7 1dim7 2m7 57', '2m9 513 16/9 67', '4maj7 4m6 3m7 67', '1maj7 27 2m7 59'],
};
const minorMoves = ['1 6 3 7', '1 4 7 3', '1 7 6 5M', '4 57 1', '2m7♭5 57♭9 1m7'];
const jazzStyles = ['Jazz', 'Neo soul', 'R&B', 'Bossa nova'];

function decode(token, k) {
  const [, flat, digit, suffix] = token.match(/^(b?)(\d)(.*)$/);
  const d = +digit - 1;
  const r = (flat ? major[d] - 1 : scale(k)[d]) + k;
  let q = suffix || (k < 12 ? ['', 'm', 'm', '', '', 'm', 'dim'] : ['m', 'dim', '', 'm', 'm', '', ''])[d];
  if (q === 'M') q = '';
  if (k >= 12 && d === 1 && ['m7', 'm9'].includes(q)) q += '♭5';
  if (
    k >= 12 &&
    !flat &&
    [0, 2, 3, 5].includes(d) &&
    ['maj7', 'maj9', 'm7', 'm9', 'add9', 'madd9'].includes(q)
  ) {
    q = [0, 3].includes(d)
      ? q.replace(/^maj/, 'm').replace(/^add/, 'madd')
      : q.replace(/^m(?!aj)/, 'maj').replace('majadd', 'add');
  }
  return chord(k, r, q);
}
const id = (c) => c.r + '_' + c.q;
const dominant = (c) => c && /^(7|9|11|13|aug7)/.test(c.q);
const leads = (from, to) => from && to && mod(from.r - to.r) === 7;
// Offsets are relative to the local key. A mood colors the opening, the
// journey away from it and the approach to the first chord separately.
export const moods = {
  'Any mood': { description: 'Follow the sound of the style.' },
  Triumphant: {
    description: 'Open wide, climb, then make a bold return.',
    start: ['1M', '1add9', '4M'],
    away: ['4M', 'b7M', '5sus4', '6'],
    close: ['5M', '57', '4M'],
    color: /^(|add9|sus4|5)$/,
  },
  Dark: {
    description: 'Start with tension. Let a strange note linger.',
    start: ['1m', '6m', '4m'],
    away: ['b2M', '4m', 'b6M', '1m', '2dim'],
    close: ['57♭9', '5M', '4m'],
    color: /^(m(?!aj)|dim|7♭)/,
  },
  Moody: {
    description: 'Move between warm and melancholy sounds.',
    start: ['6m7', '1maj7', '2m9'],
    away: ['2m9', '3m7', '4maj7', '4m6', '6m7'],
    close: ['57sus4', '4m6', '59'],
    color: /^(m[79]|maj7|m6|9|7sus)/,
  },
  Dreamy: {
    description: 'Keep notes floating through soft changes.',
    start: ['1maj9', '4maj7', '1sus2'],
    away: ['4maj9', '6m9', '1add9', '2m7', '5sus2'],
    close: ['4maj7', '5sus4', '1add9'],
    color: /add9|sus|maj[79]|m9/,
  },
  Bittersweet: {
    description: 'Mix a bright beginning with a tender turn.',
    start: ['1maj7', '4add9', '6m'],
    away: ['6m', '4M', '4m', '3m7'],
    close: ['4m', '4m6', '57'],
    color: /^(m|maj7|add9|m6)$/,
  },
};
export const lengths = [1, 2, 3, 4, 6, 8, 12, 16];
export const familiesOfMoves = ['Familiar', 'Detour', 'Surprise'];
export function position(list, index, meter, bars, duration) {
  const elapsed = list.slice(0, index).reduce((sum, c) => sum + c.beats, 0);
  const cycle = bars * meter,
    offset = elapsed % cycle,
    left = cycle - offset;
  const bar = Math.floor(offset / meter) + 1;
  const boundary = elapsed > 0 && offset === 0;
  const phase = !elapsed
    ? 'start'
    : boundary
      ? 'return'
      : duration >= left || left <= meter
        ? 'close'
        : left - duration <= meter
          ? 'approach'
          : 'away';
  return { meter, elapsed, offset, left, bar, phase, cycle, duration, home: index ? list[0] : null };
}

const minorQuality = (c) => /^m(?!aj)/.test(c.q);
// A listening cue, not a property of the chord name. Leave ambiguous
// moves unmarked, and weigh the way a chord is approached in its local key.
export function moodFor(c, prev) {
  const d = mod(c.r - c.k);
  if (/dim|♭5|♭9|mMaj/.test(c.q)) return 'Dark';
  if (minorQuality(c)) {
    if (c.k < 12 && (d === 5 || (d === 9 && (!prev || atHome(prev) || dominant(prev))))) return 'Bittersweet';
    if (!d && c.q === 'm') return 'Dark';
    return 'Moody';
  }
  if (c.q === '' && [1, 6, 8].includes(d)) return 'Dark';
  if (c.q === '5' || (c.q === '' && (!d || d === 5 || d === 10 || leads(prev, c)))) return 'Triumphant';
  if (c.q === 'maj7' && prev && minorQuality(prev)) return 'Bittersweet';
  if (/^7sus|^9$/.test(c.q)) return 'Moody';
  if (/^maj|add9|sus|6\/9/.test(c.q)) return 'Dreamy';
  return null;
}
export const tones = (c) => shapes.get(c.q).tones.map((t) => mod(t.pitch + c.r));
export function atHome(c) {
  return (
    c.r === mod(c.k) &&
    !dominant(c) &&
    !c.q.includes('aug') &&
    tones(c).includes(mod(c.r + (c.k < 12 ? 4 : 3)))
  );
}
const inScale = (c, k) => tones(c).every((p) => scale(k).includes(mod(p - k)));

function harmonicMinorTone(c, k, pitch) {
  if (k < 12) return false;
  const d = mod(c.r - k);
  if (pitch !== mod(k + 11)) return false;
  const type = chordType(c.q);
  return (d === 7 && (type === 'Major' || dominant(c))) || (d === 11 && type === 'Dim');
}

function evaluateKey(list, cand, style) {
  const s = scale(cand);
  let totalTones = 0,
    inTones = 0,
    functionalTones = 0,
    outChords = 0,
    score = 0;
  list.forEach((c, i) => {
    const unique = [...new Set(tones(c))];
    const d = mod(c.r - cand);
    const type = chordType(c.q);
    const bluesTonic = style === 'Blues' && d === 0 && dominant(c);
    let chordOut = 0;
    for (const p of unique) {
      totalTones++;
      if (s.includes(mod(p - cand))) {
        inTones++;
        functionalTones++;
        score += 1;
      } else if (harmonicMinorTone(c, cand, p) || (bluesTonic && p === mod(cand + 10))) {
        functionalTones++;
        score += 0.75;
      } else {
        chordOut++;
        score -= 1.35;
      }
    }
    if (chordOut > 0) outChords++;
    const rel = { ...c, k: cand };
    const first = i === 0;
    const last = list.length > 1 && i === list.length - 1;
    if (atHome(rel)) {
      score += first ? 2.6 : last ? 1.6 : 0.6;
    } else if (d === 0) {
      if (bluesTonic) score += first ? 3.2 : 1.2;
      else if ((type === 'Power' || type === 'Sus2' || type === 'Sus4') && first) score += 1.8;
      else if (dominant(c) && first) score += 0.8;
    }
    if (first) {
      if (dominant(c) && d === 7) score += cand < 12 ? 1.5 : 1.25;
      else if (type === 'Dim' && d === 11) score += 1.3;
      else if (c.q.endsWith('♭5') && d === 2 && cand >= 12) score += 1.5;
    }
    if (i > 0) {
      const prev = list[i - 1];
      if (leads(prev, c) && atHome(rel)) score += 1.8;
      else if (leads(prev, c) && mod(prev.r - cand) === 2 && d === 7) score += 0.8;
    }
  });
  if (cand < 12) score += 0.08;
  return {
    key: cand,
    score,
    totalTones,
    inTones,
    functionalTones,
    outTones: totalTones - inTones,
    functionalOut: totalTones - functionalTones,
    outChords,
    fit: totalTones ? functionalTones / totalTones : 1,
  };
}

export function suggestKey(list, currentKey, style = '') {
  const chords = list.filter(Boolean);
  if (!chords.length) return null;
  const results = Array.from({ length: 24 }, (_, cand) => evaluateKey(chords, cand, style));
  const cur = results[currentKey];
  if (!cur || cur.functionalOut === 0) return null;
  const ranked = results.slice().sort((a, b) => b.score - a.score);
  const best = ranked[0];
  if (best.key === currentKey || best.functionalOut >= cur.functionalOut || best.fit < 0.75) return null;
  if (chords.length === 1) {
    const rootInKey = scale(currentKey).includes(mod(chords[0].r - currentKey));
    if (cur.fit >= 0.7 && rootInKey) return null;
  } else {
    const clearsTwo = best.functionalOut <= cur.functionalOut - 2;
    const cleanPair = chords.length === 2 && best.functionalOut === 0 && cur.fit < 0.75;
    if (best.fit - cur.fit < 0.14 || (!clearsTwo && !cleanPair) || best.score - cur.score < 2.2) return null;
  }
  const keys = [best.key];
  const second = ranked[1];
  if (
    second &&
    second.key !== currentKey &&
    second.fit >= 0.75 &&
    second.functionalOut < cur.functionalOut &&
    best.score - second.score <= 0.75
  )
    keys.push(second.key);
  const roleOf = (c, k) => {
    const rel = { ...c, k };
    if (atHome(rel)) return 'tonic';
    if (dominant(c) && mod(c.r - k) === 7) return 'V7';
    if (dominant(c) && mod(c.r - k) === 0 && style === 'Blues') return 'I7';
    return null;
  };
  const first = chords[0];
  const role = chords.length === 1 ? roleOf(first, best.key) : null;
  const lead =
    chords.length === 1
      ? symbol(first) + ' sits outside ' + keyName(currentKey)
      : 'These chords fit better outside ' + keyName(currentKey);
  const detail =
    keys.length > 1
      ? keyName(keys[0]) + ' or ' + keyName(keys[1]) + ' would fit better'
      : keyName(keys[0]) + (role === 'V7' ? ' (as V7)' : '') + ' would fit better';
  return { key: best.key, keys, from: currentKey, lead, detail };
}
export function describe(c, prev, next, plan, style, matched) {
  const d = mod(c.r - c.k),
    names = notes(c),
    root = names[0],
    minor = minorQuality(c),
    major = chordType(c.q) === 'Major';
  const home = plan.home;
  const name = next && symbol(next);
  const shared = prev ? names.filter((_, i) => tones(prev).includes(tones(c)[i])) : [];
  const outside = names.filter((_, i) => !scale(c.k).includes(mod(tones(c)[i] - c.k)));
  const movement = prev ? mod(c.r - prev.r) : 0;
  const reason = (hint, why) => ({ hint, why });
  if (plan.phase === 'return' && home && id(home) === id(c))
    return reason('Come home', 'Repeat the opening sound so the whole phrase feels connected.');
  if (prev && prev.k !== c.k && inScale(c, prev.k) && inScale(c, c.k))
    return reason('Link the keys', 'These notes belong to both keys, so the change can slip by gently.');
  if (next && leads(c, next)) {
    if (c.q.includes('♭9'))
      return reason(
        'Sharpen the pull',
        'One extra note adds a sting just before the relief of ' + name + '.',
      );
    if (c.q.includes('sus'))
      return reason('Hold your breath', 'Leave a note hanging so ' + name + ' can release the tension.');
    if (dominant(c) || !minor)
      return reason(
        'Pull to ' + name,
        'This sets up a strong pull. Listen for the relief when ' + name + ' arrives.',
      );
    return reason(
      'Ease into ' + name,
      'The softer minor sound leads into ' + name + ' without a sharp push.',
    );
  }
  if (next && mod(c.r - next.r) === 1)
    return reason(
      'Slide to ' + name,
      'The roots are one small step apart. A strange sound can fall right into place.',
    );
  if (next && mod(c.r - next.r) === 5 && minor)
    return reason(
      'Sigh into ' + name,
      'A darker chord just before ' + name + ' gives the return a wistful sound.',
    );
  if (prev && leads(prev, c) && dominant(prev))
    return reason(
      'Release tension',
      'The pull in ' + symbol(prev) + ' lands here. Try it for a sense of arrival.',
    );
  if (home && id(home) === id(c))
    return reason('Recall the start', 'Bring back the opening sound early for a moment of rest.');
  if (d === 0 && (c.k < 12 ? minor : major))
    return minor
      ? reason(
          'Turn darker',
          'Keep the home note ' + root + ' but lower the note that gives the chord its brightness.',
        )
      : reason('Let light in', 'A major chord on the home note brings a flash of brightness.');
  if (d === 5 && minor && c.k < 12)
    return reason('Add a sigh', 'A familiar bright chord turns minor. Try it for a bittersweet dip.');
  if (c.q.includes('sus'))
    return reason(
      'Leave it open',
      'This chord keeps you guessing whether the next sound will be bright or sad.',
    );
  if (dominant(c)) {
    const target = rootName(mod(c.r + 5), c.k);
    if (d === 7)
      return reason('Build tension', 'Leave a question hanging that a chord on ' + target + ' can answer.');
    if (!d)
      return reason('Push outward', 'Changing one note makes the home chord lean toward ' + target + '.');
    return reason(
      'Point to ' + target,
      (outside.length ? outside[0] + ' adds an unexpected twist. ' : '') +
        'Follow with a chord on ' +
        target +
        ' to hear it settle.',
    );
  }
  if (prev && !inScale(prev, c.k) && outside.length) {
    if (mod(prev.r - c.r) === 7)
      return reason(
        'Move up a fourth',
        'A classic move from ' + symbol(prev) + ' that keeps the harmony grounded.',
      );
    if (mod(c.r - prev.r) === 7)
      return reason(
        'Lift a fifth',
        'Stepping up a fifth from ' + symbol(prev) + ' adds forward pull.',
      );
    if (shared.length >= 2)
      return reason(
        'Keep ' + shared.slice(0, 2).join(' & '),
        'Hold ' + shared.slice(0, 2).join(' and ') + ' from ' + symbol(prev) + ' as the chord shifts.',
      );
  }
  if (outside.length) {
    if (d === 1)
      return reason(
        'Startle the ear',
        'Moving just above the home note makes the return feel much more dramatic.',
      );
    if (d === 10)
      return reason('Go wider', 'The lowered note ' + outside[0] + ' gives this move a broad, open sound.');
    if (d === 8 && major)
      return reason(
        'Cast a shadow',
        'A bright chord in an unexpected place can make the whole phrase feel darker.',
      );
    if (d === 6)
      return reason('Break away', 'This root sits far from home. Try it for a sudden change of scene.');
    return reason(
      minor ? 'Darken the mood' : 'Change the light',
      outside[0] + ' comes from outside ' + keyName(c.k) + '. Listen for the change in color.',
    );
  }
  if (c.q.includes('add9'))
    return reason('Add sparkle', 'The high note rings over a simple chord, making it feel more open.');
  if (c.q === 'maj9') return reason('Let it float', 'Extra high notes soften the edges of a bright chord.');
  if (c.q === 'm9')
    return reason('Soften the edges', 'High notes add a little brightness above a darker minor sound.');
  if (prev && movement === 0)
    return reason('Change the shade', 'Keep the same root and listen for the new notes above it.');
  if (d === 0)
    return reason(
      prev ? 'Settle down' : minor ? 'Start softly' : 'Start at home',
      prev
        ? 'The key’s home chord gives the ear a place to rest.'
        : 'This gives the other chords a clear place to come back to.',
    );
  if (d === 9 && minor)
    return reason(
      'Turn inward',
      'A minor chord with notes from the home chord adds sadness without a big jump.',
    );
  if (d === 5 && !minor)
    return reason(
      'Open up',
      'This is a gentle way to move away from home and make room for a bigger change.',
    );
  if (d === 7) return reason('Build suspense', 'This makes the home chord sound like a natural next step.');
  if (c.q.includes('dim') || c.q.includes('♭5'))
    return reason('Add unease', 'The notes rub against each other. Use it briefly before a calmer chord.');
  if (shared.length >= 2)
    return reason(
      'Keep ' + shared.slice(0, 2).join(' & '),
      'Keep ' + shared.slice(0, 2).join(' and ') + ' in your ear as the other notes change.',
    );
  if (movement === 10 || movement === 11)
    return reason('Step down', 'A small move down from ' + symbol(prev) + ' can help the phrase unwind.');
  if (movement === 1 || movement === 2)
    return reason(
      'Step up',
      'The root rises a small step from ' + symbol(prev) + ', giving the phrase momentum.',
    );
  if (d === 2)
    return reason(
      'Get moving',
      'This soft sound leaves room to build tension on a chord rooted on ' +
        rootName(mod(c.k + 7), c.k) +
        '.',
    );
  if (minor) return reason('Soften the mood', 'Use this minor sound for a quieter, more reflective turn.');
  return reason(
    'Bring in light',
    matched
      ? 'A familiar move in ' + style + ' gives the phrase a lift.'
      : 'The bright notes offer a little breathing room.',
  );
}

// A triad and its extensions can play the same role in a style pattern.
// A dominant seventh has a different pull from a major seventh on the same root.
function matchesPattern(c, model) {
  return c && c.r === model.r && dominant(c) === dominant(model) && chordType(c.q) === chordType(model.q);
}

function continuations(prev, k, jazzy, offer) {
  const type = chordType(prev.q);
  const root = prev.r;
  const target = (r, minor = inScale(chord(k, r, 'm'), k)) => {
    const triad = chord(k, r, minor ? 'm' : '');
    const seventh = chord(k, r, minor ? 'm7' : 'maj7');
    return jazzy && inScale(seventh, k) ? seventh : triad;
  };
  const name = symbol(prev);
  if (type === 'Dim') {
    const up = target(root + 1);
    offer(
      up,
      84,
      'Rise a half step',
      'The root of ' +
        name +
        ' is one half step below ' +
        symbol(up) +
        '. Listen for the tension to release as it rises.',
    );
    if (prev.q.endsWith('♭5')) {
      const fifth = chord(k, root + 5, '7');
      offer(
        fifth,
        92,
        'Set up a minor turn',
        name +
          ' and ' +
          symbol(fifth) +
          ' often lead into a minor chord on ' +
          rootName(mod(root + 10), k) +
          '.',
      );
    } else {
      offer(
        chord(k, root, ''),
        49,
        'Open the chord',
        'Keep the root of ' + name + ' and lift the third and fifth a half step each.',
        false,
      );
    }
  } else if (type === 'Aug') {
    const raised = notes(prev)[2];
    const fourth = target(root + 5);
    offer(
      fourth,
      85,
      'Settle the fifth',
      'The raised fifth in ' +
        name +
        ' (' +
        raised +
        ') ' +
        (minorQuality(fourth) ? 'stays in place as the third of ' : 'rises a half step into the third of ') +
        symbol(fourth) +
        '.',
    );
    offer(
      target(root + 9, true),
      63,
      'Lift one note',
      'Keep the root and third of ' +
        name +
        '. Raise ' +
        raised +
        ' a half step to hear the new minor chord.',
    );
  } else if (type === 'Sus2' || type === 'Sus4') {
    const plain = chord(k, root, inScale(chord(k, root, 'm'), k) ? 'm' : '');
    if (dominant(prev)) plain.q = '7';
    offer(
      plain,
      82,
      'Release the suspension',
      'Keep the root of ' + name + ' and let ' + notes(prev)[1] + ' move to ' + notes(plain)[1] + '.',
    );
  } else if (dominant(prev)) {
    offer(
      target(root + 5),
      42,
      'Release tension',
      'The third of ' + name + ' rises a half step to the new root, giving the ear a landing point.',
    );
  } else if (type === 'Major' || type === 'Minor') {
    const minor = type === 'Minor';
    const relative = chord(k, root + (minor ? 3 : 9), minor ? (jazzy ? 'maj7' : '') : jazzy ? 'm7' : 'm');
    // Name the held notes only when both chords spell them alike.
    const shared = notes(prev)
      .filter((note) => notes(relative).includes(note))
      .slice(0, 2);
    offer(
      relative,
      inScale(prev, k) ? 20 : 55,
      minor ? 'Brighten the mood' : 'Turn inward',
      'Keep ' +
        (shared.length === 2 ? shared.join(' and ') : 'two notes') +
        ' from ' +
        name +
        ' while switching to a ' +
        (minor ? 'major' : 'minor') +
        ' sound.',
    );
  }
}

export function suggest(list, index, k, style, plan, mood, pinned) {
  const before = list.slice(0, index),
    prev = before.at(-1);
  const { home, phase, elapsed } = plan;
  const next = list[index + 1] ?? (phase === 'close' ? home : null);
  const jazzy = jazzStyles.includes(style);
  const prevOutside = !!(prev && !inScale(prev, k));
  const implied =
    suggestKey(before, k, style)?.key ??
    (prevOutside ? suggestKey([prev], k, style)?.key : null) ??
    null;
  const pool = new Map();
  function add(c, points, matched = false) {
    const item = pool.get(id(c)) ?? { c, score: 0, matched: false };
    item.score += points;
    item.matched ||= matched;
    pool.set(id(c), item);
    return item;
  }
  const patterns = k < 12 ? styles[style] : [...styles[style], ...minorMoves];
  patterns.forEach((row, i) => {
    const chain = row.split(' ').map((t) => decode(t, k));
    chain.forEach((c, j) => {
      const left = chain.at(j - 1),
        right = chain[(j + 1) % chain.length];
      const matched = prev ? matchesPattern(prev, left) : j === 0;
      let score = 2 + (j === index % chain.length ? 4 : 0);
      if (!prev && !j) score += 18;
      if (prev && matched) {
        score += prev.q === left.q ? 30 : 23;
        if (matchesPattern(before.at(-2), chain.at(j - 2))) score += 24;
      }
      if (matchesPattern(next, right)) score += 24;
      if (style === 'Blues' && i === 0 && j === Math.floor(elapsed / plan.meter) % 12) score += 100;
      add(c, score / (1 + i * 0.09), matched);
    });
  });
  // When the previous chord sits outside the current key, style patterns in k
  // fail to match it. Pull coherent continuations from its implied key too.
  if (prev && implied !== null && implied !== k) {
    const localPatterns = implied < 12 ? styles[style] : [...styles[style], ...minorMoves];
    localPatterns.forEach((row, i) => {
      const chain = row.split(' ').map((t) => decode(t, implied));
      chain.forEach((raw, j) => {
        const left = chain.at(j - 1),
          right = chain[(j + 1) % chain.length];
        const matched = matchesPattern(prev, left);
        const leadsNext = matchesPattern(next, right);
        if (!matched && !leadsNext) return;
        const c = { ...raw, k };
        let score = 0;
        if (matched) {
          score += prev.q === left.q ? 34 : 26;
          if (matchesPattern(before.at(-2), chain.at(j - 2))) score += 22;
        }
        if (leadsNext) score += 20;
        const item = add(c, score / (1 + i * 0.09), matched);
        item.implied = true;
      });
    });
  }
  if (prev) {
    continuations(prev, k, jazzy, (c, score, hint, why, familiar = true) => {
      Object.assign(add(c, score), { cue: { hint, why }, familiar });
    });
  }
  for (const c of inKey(k)) add(c, jazzy === (shapes.get(c.q).tones.length === 4) ? 5 : 1);
  for (const t of ['57', '5sus4', '4m', 'b7M', 'b6M', 'b2M', 'b5M', '37', '27', '67', '1add9', '2m7'])
    add(decode(t, k), 4);
  const feel = moods[mood];
  const colors = feel[phase === 'return' ? 'start' : phase === 'approach' ? 'away' : phase] ?? [];
  colors.forEach((token, i) => {
    const color = decode(token, k);
    // Closing colors aim at the actual first chord, even if it isn't the tonic.
    if (phase === 'close' && !list[index + 1]) color.r = mod(color.r + home.r - k);
    add(color, [128, 94, 73, 54, 38][i] + (phase === 'close' ? 85 : 0));
  });
  if (next) {
    add(chord(k, next.r + 7, '7'), phase === 'close' ? 136 : 34);
    add(chord(k, next.r + 5, 'm'), phase === 'close' ? 52 : 11);
    add(chord(k, next.r + 1, '7'), phase === 'close' ? 44 : 12);
  }
  // Resolve inside the line. A chord that points back to the opening is a
  // different ending and should never crowd the tonic out of the choices.
  if (phase === 'close') {
    const resolution = chord(k, k, k < 12 ? '' : 'm');
    const returning = list[index + 1] ?? home;
    const turnaround = chord(k, returning.r + 7, '7');
    if (id(turnaround) === id(prev)) turnaround.q = '7sus4';
    const soft = chord(k, k, k < 12 ? 'maj7' : 'm7');
    const endings = [
      [resolution, 'Resolve now', 'Land on the home chord of ' + keyName(k) + ' for a clear finish.'],
      [
        turnaround,
        'Lead to ' + symbol(returning),
        'Leave tension here so ' + symbol(returning) + ' feels like the answer.',
      ],
      [
        { ...home, k },
        'Return to start',
        'Repeat the opening chord to tie the end of the line to its beginning.',
      ],
      [soft, 'Soft landing', 'Keep the home note with a softer, less final color.'],
      [
        chord(k, k + 5, k < 12 ? '' : 'm'),
        'Leave it open',
        'Pause away from home so another line feels welcome.',
      ],
    ];
    let priority = 0;
    if (list[index] && id(list[index]) === id(resolution))
      endings[0] = [
        soft,
        'Resolve softly',
        'Rest on the home note with one extra note for a gentler finish.',
      ];
    for (const [c, hint, why] of endings) {
      if (priority === 3) break;
      if (list[index] && id(c) === id(list[index])) continue;
      add(c, 0);
      const item = pool.get(id(c));
      if (item.ending) continue;
      item.ending = { hint, why, landing: c === resolution || c === soft, turnaround: c === turnaround };
      item.score = 600 - priority++ * 130;
      item.c = c;
    }
  }
  if (phase === 'approach') {
    // Offer a cadence in the last two slots, not only a turnaround on repeat.
    add(chord(k, k + 7, '7'), 240);
    add(chord(k, k + 5, k < 12 ? '' : 'm'), 135);
    const homeTwo = add(chord(k, home.r + 2, minorQuality(home) ? 'm7♭5' : jazzy ? 'm7' : 'm'), 94);
    const homeFour = add(chord(k, home.r + 5, minorQuality(home) ? 'm' : jazzy ? 'maj7' : ''), 71);
    if (!inScale(home, k)) {
      homeTwo.implied = true;
      homeFour.implied = true;
    }
  }
  if (phase === 'return') {
    // After an open line, also offer the tonic as the next downbeat.
    const resolve = chord(k, k, k < 12 ? '' : 'm');
    add(resolve, !atHome(prev) ? 560 : 230, true);
    add({ ...home, k }, 500, true);
    pool.get(id(home)).c = { ...home, k };
  }
  if (pinned) add(pinned, 0);
  const previousNotes = prev ? tones(prev) : [];
  for (const item of pool.values()) {
    const { c } = item,
      d = mod(c.r - k);
    const inside = inScale(c, k);
    const landing = next && leads(c, next);
    const resolve = prev && dominant(prev) && leads(prev, c);
    if (feel.color?.test(c.q)) item.score += 25;
    if (!d && inside && phase === 'start') item.score += 42;
    const shared = tones(c).filter((p) => previousNotes.includes(p)).length;
    if (prev && prev.r !== c.r) item.score += (prevOutside ? 8 : 4) * Math.min(2, shared);
    if (prevOutside && inside && prev.r !== c.r) {
      const step = mod(c.r - prev.r);
      if (step === 1 || step === 11) {
        item.score += d === 0 ? 32 : 18;
        if (!item.cue) {
          item.cue = {
            hint: 'Bridge to ' + keyName(k).split(' ')[0],
            why: 'Steps smoothly from ' + symbol(prev) + ' back into ' + keyName(k) + '.',
          };
        }
      } else if (shared >= 2 && tones(c).length <= 4) {
        item.score += 12;
      }
    }

    if (resolve) item.score += 60;
    if (landing) item.score += dominant(c) ? 40 : 15;
    if (prev && prev.k !== k && (!d || inScale(c, prev.k))) item.score += 24;
    if (item.ending) {
      item.group = 0;
      item.reason = item.ending;
      continue;
    }
    if (list[index] && id(c) === id(list[index])) continue;
    const repeat = prev && id(c) === id(prev);
    const pull = landing && dominant(c);
    const natural = inside || item.matched || resolve || pull || item.familiar;
    // A new note can be a familiar stylistic move. Reserve "surprise" for
    // departures without that support, even if the chosen mood favors them.
    const gentle =
      item.implied ||
      (tones(c).filter((p) => !scale(k).includes(mod(p - k))).length === 1 &&
        (prev ? shared > 0 : [5, 7, 10].includes(d)));
    item.group = natural ? 0 : gentle ? 1 : 2;
    if (repeat && style !== 'Blues' && phase !== 'return' && !(pinned && id(c) === id(pinned))) continue;
    item.reason = item.cue ?? describe(c, prev, next, plan, style, item.matched);
    if (phase === 'return' && d === 0 && c.q === (k < 12 ? '' : 'm') && !atHome(prev)) {
      item.reason = {
        resolution: true,
        hint: 'Resolve now',
        why:
          'Let ' + symbol(prev) + ' settle on the home chord of ' + keyName(k) + ' as the new line begins.',
      };
    }
    if (phase === 'approach' && d === 7 && c.q === '7') {
      item.group = 0;
      item.reason = {
        hint: 'Set up the ending',
        why:
          'Build tension here, then resolve to ' +
          symbol(chord(k, k, k < 12 ? '' : 'm')) +
          ' in the last bar.',
      };
    }
  }
  const sorted = [...pool.values()].filter((x) => x.reason).sort((a, b) => b.score - a.score);
  // Pick distinct moves within each family. Prefer a new root or a different
  // musical effect over three voicings that would all do the same thing.
  const picked = [];
  function chooseGroup(group, count) {
    for (let i = 0; i < count; i++) {
      let winner,
        top = -Infinity;
      for (const item of sorted) {
        if (group === 1 ? item.group === 2 : item.group !== group) continue;
        if (
          picked.some(
            (p) => p.item === item || (!item.ending && p.group === group && p.item.c.r === item.c.r),
          )
        )
          continue;
        let value = item.score;
        if (group === 1 && item.group === 1) value += 35;
        if (picked.some((p) => p.item.c.r === item.c.r)) value -= 33;
        if (picked.some((p) => p.item.reason.hint === item.reason.hint)) value -= 75;
        if (value > top) {
          winner = item;
          top = value;
        }
      }
      if (winner) picked.push({ group, item: winner });
    }
  }
  chooseGroup(0, 3);
  chooseGroup(1, 3);
  chooseGroup(2, 2);
  // Changing the preview's duration can move the return. Keep that chord
  // available for the second click even when the other suggestions change.
  if (pinned && !picked.some((p) => id(p.item.c) === id(pinned))) {
    const choice = sorted.find((item) => id(item.c) === id(pinned));
    if (choice) {
      const last = picked.findLast((p) => p.group === choice.group);
      if (last) last.item = choice;
    }
  }
  const best = Math.max(1, ...picked.map((p) => p.item.score));
  return picked.map(({ item, group }) => ({
    ...item.c,
    ...item.reason,
    mood: moodFor(item.c, prev),
    group,
    ending: !!item.ending,
    fit: Math.max(0, item.score) / best,
  }));
}
