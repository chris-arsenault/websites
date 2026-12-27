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
const scale = (k) => (k < 12 ? major : minor);
export function rootName(r, k) {
  const step = scale(k).indexOf(mod(r - k));
  if (step >= 0) return spell((letters.indexOf(tonic(k)[0]) + step) % 7, r);
  return (tonic(k).includes('♯') || [2, 4, 7, 9, 11, 16, 23].includes(k) ? sharp : names)[r];
}
export function notes({ r, q, k }) {
  const letter = letters.indexOf(rootName(r, k)[0]);
  return shapes.get(q).tones.map((t) => spell((letter + t.step) % 7, r + t.pitch));
}
export function symbol(c) {
  return rootName(c.r, c.k) + c.q + (c.inv ? '/' + notes(c)[c.inv] : '');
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
export function reason(c, prev, next) {
  const dist = mod(c.r - c.k);
  if (prev && prev.k !== c.k) {
    if (dist === 0) return 'Establish the new key';
    if (dist === 7) return 'Lead into ' + tonic(c.k);
    if (
      notes(c).every((n) =>
        scale(prev.k)
          .map((d) => rootName(mod(prev.k + d), prev.k))
          .includes(n),
      )
    )
      return 'Bridge both keys';
  }
  if (leads(prev, c) && dominant(prev)) return 'Resolve ' + symbol(prev);
  if (c.q.includes('sus') && dist === 7) return 'Delay resolution';
  if (leads(c, next) && dominant(c)) return 'Lead into ' + symbol(next);
  if (next && dominant(c) && mod(c.r - next.r) === 1) return 'Slide into ' + symbol(next);
  if (dist === 5 && c.k < 12 && /^m(?!aj)/.test(c.q)) return 'Borrow a minor iv';
  if (dist === 0 && !dominant(c)) return prev ? 'Return home' : 'Establish home';
  if (dist === 7 && !c.q.startsWith('m')) return 'Build tension';
  if (dominant(c)) return 'Pull toward ' + rootName(mod(c.r + 5), c.k);
  if (!prev) {
    if (dist === 5) return 'Open on the fourth';
    if (dist === 9 && c.k < 12) return 'Relative minor';
    if (dist === 3 && c.k >= 12) return 'Relative major';
    if (dist === 2) return 'Set up the fifth';
    if (dist === 4) return 'Gentle opening';
    return 'Away from home';
  }
  if (prev.r === c.r) return 'Change the color';
  if (dist === 2) return c.q.includes('9') ? 'Soften the approach' : 'Set up the dominant';
  if (dist === 9 && c.k < 12) return 'Shift to relative minor';
  if (dist === 3 && c.k >= 12) return 'Shift to relative major';
  if (dist === 5) return 'Open up the harmony';
  if (!scale(c.k).includes(dist)) return 'Add outside color';
  if (mod(prev.r - c.r) === 1 || mod(prev.r - c.r) === 2) return 'Step down';
  if (leads(prev, c)) return 'Move by a fifth';
  return 'Keep moving';
}

export function suggest(list, index, k, style, loop, meter = 4) {
  const before = list.slice(0, index);
  const prev = before.at(-1) ?? (loop && list.length > 1 ? list.at(-1) : null);
  const bars = before.reduce((n, c) => n + c.beats, 0) / meter;
  const ending = bars % 4 >= 3 || (index === list.length - 1 && index > 0);
  const next = list[index + 1] ?? (loop && index > 0 && ending ? list[0] : null);
  const jazzy = jazzStyles.includes(style);
  const pool = new Map();
  function add(c, points) {
    const item = pool.get(id(c)) || { c, score: 0 };
    item.score += points;
    pool.set(id(c), item);
  }
  const patterns = k < 12 ? styles[style] : [...styles[style], ...minorMoves];
  patterns.forEach((row, i) => {
    const chain = row.split(' ').map((t) => decode(t, k));
    chain.forEach((c, j) => {
      const left = chain.at(j - 1),
        right = chain[(j + 1) % chain.length];
      let score = 2 + (j === index % chain.length ? 4 : 0);
      if (!prev && !j) score += 18;
      if (prev?.r === left.r) {
        score += prev.q === left.q ? 30 : 17;
        if (before.at(-2)?.r === chain.at(j - 2).r) score += 24;
      }
      if (next?.r === right.r) score += 24;
      if (style === 'Blues' && i === 0 && j === Math.floor(bars) % 12) score += 100;
      add(c, score / (1 + i * 0.09));
    });
  });
  for (const c of inKey(k)) add(c, jazzy === (shapes.get(c.q).tones.length === 4) ? 5 : 1);
  for (const t of ['57', '5sus4', '4m', 'b7M', '37', '27', '67', '1add9', '2m7']) add(decode(t, k), 4);
  if (next) add(chord(k, next.r + 7, '7'), 8);
  for (const item of pool.values()) {
    const { c } = item,
      d = mod(c.r - k);
    if (k >= 12 && !d && c.q.startsWith('m') && !c.q.startsWith('maj')) item.score += 12;
    if (prev && id(c) === id(prev) && style !== 'Blues') item.score -= 65;
    if (prev && dominant(prev) && leads(prev, c)) item.score += 32;
    if (next && leads(c, next)) item.score += dominant(c) ? 28 : 10;
    if (ending && d === 7) item.score += 14;
    if (bars % 4 === 0 && !d) item.score += 22;
    if (prev && prev.k !== k) {
      if (!d || d === 7) item.score += 22;
      if (reason(c, prev, next) === 'Bridge both keys') item.score += 20;
    }
    if (list[index] && id(c) === id(list[index])) item.score -= 120;
  }
  const sorted = [...pool.values()].sort((a, b) => b.score - a.score);
  const chosen = [];
  for (const { c, score } of sorted) {
    if (chosen.filter((x) => x.r === c.r).length >= 2) continue;
    chosen.push({
      ...c,
      fit: Math.max(0, score) / Math.max(1, sorted[0].score),
      hint: reason(c, prev, next),
    });
    if (chosen.length === 8) break;
  }
  return chosen;
}
