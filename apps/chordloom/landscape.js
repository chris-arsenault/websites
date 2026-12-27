import { familiesOfMoves, chord, midiNotes, mod, notes, rootName, symbol, keyName, shapes } from './harmony.js';

// Match the notes that actually sound, low to high, without voice crossings.
// Match all voices of the smaller chord. Extra notes enter or leave independently.
function motion(a, b) {
  const left = midiNotes(a),
    right = midiNotes(b);
  const reverse = left.length > right.length;
  const [short, long] = reverse ? [right, left] : [left, right];
  const memo = new Map();
  function match(i, j) {
    if (i === short.length) return { cost: 0, pairs: [] };
    const key = i + '-' + j;
    if (memo.has(key)) return memo.get(key);
    const tail = match(i + 1, j + 1);
    const pair = reverse ? [long[j], short[i]] : [short[i], long[j]];
    let best = { cost: Math.abs(pair[0] - pair[1]) + tail.cost, pairs: [pair, ...tail.pairs] };
    if (short.length - i < long.length - j) {
      const skip = match(i, j + 1);
      if (skip.cost < best.cost) best = skip;
    }
    memo.set(key, best);
    return best;
  }
  const path = match(0, 0);
  return {
    ...path,
    bass: right[0] - left[0],
    common: left.filter((p) => right.some((q) => mod(p - q) === 0)).length,
  };
}
const roles = ['Tonic', 'Predominant', 'Dominant'];
function role(c) {
  const degree = mod(c.r - c.k),
    minor = c.k >= 12;
  const intervals = shapes.get(c.q).tones.map((t) => t.pitch);
  if (intervals.includes(4) && intervals.includes(10)) return 2;
  if (degree === 0) return 0;
  if (degree === 7 || degree === 11) return 2;
  if ([2, 5, 1].includes(degree)) return 1;
  if (degree === (minor ? 3 : 4) || degree === 9) return 0;
  if (degree === 8) return 1;
  return null;
}
const polar = (cx, cy, r, a) => [cx + r * Math.sin(a), cy - r * Math.cos(a)];
const sign = (v) => (v > 0 ? '+' + v : String(v));
function text(x, y, value, cls = '') {
  return `<text x="${x}" y="${y}" class="${cls}">${value}</text>`;
}
function reference(from, k) {
  return from ?? chord(k, k, k < 12 ? '' : 'm');
}

// Points have exact musical coordinates. When two labels would collide the
// labels move apart, with a leader back to each point.
function separate(points, w, h, size) {
  for (const node of points) {
    node.x = node.tx;
    node.y = node.ty;
  }
  for (let pass = 0; pass < 96; pass++) {
    const spring = 0.11 * Math.max(0, 1 - pass / 66);
    for (const a of points) {
      a.x += spring * (a.tx - a.x);
      a.y += spring * (a.ty - a.y);
      for (const b of points) {
        if (a === b) continue;
        let dx = a.x - b.x,
          dy = a.y - b.y;
        if (Math.abs(dx) + Math.abs(dy) < 0.01) {
          dx = a.i < b.i ? -1 : 1;
          dy = dx * 0.7;
        }
        const d = Math.hypot(dx, dy),
          gap = (a.d + b.d) / 2 + Math.max(12, size * 0.24);
        if (d < gap) {
          const push = ((gap - d) / d) * 0.51;
          a.x += dx * push;
          a.y += dy * push;
          b.x -= dx * push;
          b.y -= dy * push;
        }
      }
      const pad = a.d / 2 + 11;
      a.x = Math.max(pad + 5, Math.min(w - pad - 5, a.x));
      a.y = Math.max(pad + 12, Math.min(h - pad - 15, a.y));
    }
  }
}

// Keep root markers fixed and fan their labels around an outer ellipse.
// Relax neighboring labels along the perimeter without changing their order.
function orbit(points, w, h, size) {
  const cx = w / 2,
    cy = h / 2,
    rx = cx - size * 0.55 - 10,
    ry = cy - size * 0.55 - 10;
  const ordered = points.slice().sort((a, b) => a.angle - b.angle);
  for (const node of ordered) node.target = node.angle;
  const position = (a) => [cx + rx * Math.sin(a), cy - ry * Math.cos(a)];
  for (let pass = 0; pass < 120; pass++) {
    for (const [j, a] of ordered.entries()) {
      const b = ordered[(j + 1) % ordered.length];
      if (a === b) break;
      a.angle += (a.target - a.angle) * Math.max(0, 1 - pass / 90) * 0.08;
      const [x, y] = position(a.angle),
        [u, v] = position(b.angle);
      const mid = (a.angle + b.angle) / 2;
      const speed = Math.hypot(rx * Math.cos(mid), ry * Math.sin(mid));
      const distance = Math.hypot(x - u, y - v);
      const missing = (a.d + b.d) / 2 + (w < 430 ? 11 : 18) - distance;
      if (missing > 0) {
        const delta = (0.48 * missing) / speed;
        a.angle -= delta;
        b.angle += delta;
      }
    }
  }
  for (const node of ordered) [node.x, node.y] = position(node.angle);
}

export function landscape(list, lens, from, k, w, h, exitX) {
  const ref = reference(from, k);
  const size = Math.min(
    82,
    Math.max(51, w * 0.114),
    h * 0.196,
    lens === 'fifths' ? Math.min(w, h) * 0.206 : Infinity,
  );
  const cx = w * 0.5,
    cy = h * 0.5;
  const small = w < 425;
  let guide = '',
    caption = '';
  const metrics = list.map((c) => motion(ref, c));
  const maxTravel = Math.max(10, ...metrics.map((m) => m.cost));
  const maxBass = Math.max(5, ...metrics.map((m) => Math.abs(m.bass)));
  const ring = Math.min(w, h) * 0.19;
  const poles = [
    [0.21, 0.5],
    [0.75, 0.2],
    [0.75, 0.8],
  ].map(([x, y]) => [w * x, h * y]);
  const tiers = list.some((c) => c.ending) ? ['Endings', 'Detour', 'Surprise'] : familiesOfMoves;
  if (lens === 'guided') {
    for (const [j, title] of tiers.entries()) {
      const x = w * [0.17, 0.505, 0.836][j];
      guide += text(x, 15, title.toUpperCase(), 'tier tier' + j);
      guide +=
        '<path class="band" d="M' +
        (x - w * 0.045) +
        ' 29 Q' +
        (x + w * 0.16) +
        ' ' +
        cy +
        ' ' +
        (x - w * 0.045) +
        ' ' +
        (h - 6) +
        '"/>';
    }
  } else if (lens === 'function') {
    // Affinity combines the chord's role and common pitch classes with I, IV and V7.
    guide += '<polygon points="' + poles.join(' ') + '"/>';
    guide += '<path d="M' + poles[0][0] + ' 23V' + cy + '"/>';
    for (const [i, [x, y]] of poles.entries()) {
      for (const r of [1, 1.5, 2])
        guide += '<circle cx="' + x + '" cy="' + y + '" r="' + size * r * 0.62 + '"/>';
      guide += text(
        x,
        [15, 15, h - 6][i],
        roles[i].toUpperCase() + (small ? '' : [' · HOME', ' · DEPARTURE', ' · PULL'][i]),
      );
    }
    caption = 'Chords gather near the function they most closely match.';
  } else if (lens === 'fifths') {
    const r = ring;
    for (const factor of [0.65, 1])
      guide += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r * factor + '"/>';
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6,
        [x, y] = polar(cx, cy, r, a),
        root = mod(k + 7 * j);
      const cls = from?.r === root ? 'source' : j === 0 ? 'tonic' : '';
      guide +=
        '<path d="M' +
        cx +
        ' ' +
        cy +
        'L' +
        x +
        ' ' +
        y +
        '"/><circle class="marker ' +
        cls +
        '" cx="' +
        x +
        '" cy="' +
        y +
        '" r="' +
        (small ? 9 : 12) +
        '"/>' +
        text(x, y + 4, rootName(root, k), cls);
    }
    caption = 'Clockwise by fifths from ' + keyName(k).split(' ')[0] + '. Each chord connects to its root.';
  } else {
    guide += '<path d="M16 ' + cy + 'H' + (w - 12) + 'M25 24V' + (h - 24) + '"/>';
    guide +=
      text(w * 0.34, 15, '↑ HIGHER BASS') +
      text(w * 0.31, h - 6, '↓ LOWER BASS') +
      text(w * 0.8, h - 6, small ? 'MOVE →' : 'MORE MOTION →');
    caption = 'From ' + symbol(ref) + ' · right means more semitones moved, height follows the bass.';
  }
  const exemplars = [
    chord(k, k, k < 12 ? '' : 'm'),
    chord(k, k + 5, k < 12 ? '' : 'm'),
    chord(k, k + 7, '7'),
  ];
  const points = list.map((c, i) => {
    const move = metrics[i],
      functionIndex = role(c);
    let tx, ty, tag;
    if (lens === 'guided') {
      const group = c.group,
        peers = list.filter((other) => other.group === group);
      const row = peers.indexOf(c);
      const dy = peers.length === 3 ? [0, -1, 1][row] : peers.length === 2 ? [-0.58, 0.58][row] : 0;
      const spread = Math.min(h * 0.31, 166);
      tx = w * ([0.17, 0.505, 0.836][group] + (0.55 - dy * dy) * (small ? 0.043 : 0.087));
      ty = cy + spread * dy + (group === 1 ? -h * 0.042 : group === 0 ? h * 0.025 : 0);
      tag = tiers[group];
    } else if (lens === 'function') {
      const weights = exemplars.map(
        (example, j) => (functionIndex === j ? 11 : 0) + motion(example, c).common,
      );
      const sum = weights.reduce((a, b) => a + b, 0) || 1;
      [tx, ty] = [0, 1].map((axis) => poles.reduce((n, p, j) => n + (p[axis] * weights[j]) / sum, 0));
      if (!weights.some(Boolean)) {
        tx = cx;
        ty = cy;
      }
      tag = roles[functionIndex] ?? 'Color';
    } else if (lens === 'fifths') {
      const steps = mod((c.r - k) * 7),
        r = ring;
      [tx, ty] = polar(cx, cy, r, (steps * Math.PI) / 6);
      tag = notes(c)[0];
    } else {
      tx = 40 + ((w - 80) * move.cost) / maxTravel;
      ty = cy - ((h * 0.5 - 38) * move.bass) / maxBass;
      tag = move.cost + ' st';
    }
    const base = lens === 'guided' ? Math.min(80, Math.max(51, w * 0.127), h * 0.172) : size;
    const d = Math.max(42, base * (0.77 + 0.26 * Math.sqrt(c.fit ?? 0)));
    return { i, tx, ty, d, tag, angle: (mod((c.r - k) * 7) * Math.PI) / 6 };
  });
  if (lens === 'fifths') orbit(points, w, h, size);
  else if (lens === 'guided')
    for (const node of points) {
      node.x = node.tx;
      node.y = node.ty;
    }
  else separate(points, w, h, size);
  const paths = points.map(({ i, x, y, tx, ty, d }) => {
    const c = list[i],
      fit = c.fit ?? 0;
    const arc = h * 0.5;
    const exit = exitX
      ? '<path class="exit" d="M' +
        x +
        ' ' +
        y +
        ' C' +
        (x + (exitX - x) * 0.55) +
        ' ' +
        y +
        ' ' +
        (exitX - 85) +
        ' ' +
        arc +
        ' ' +
        exitX +
        ' ' +
        arc +
        '"/>'
      : '';
    if (lens === 'fifths') {
      const start = from ? polar(cx, cy, ring, (mod((from.r - k) * 7) * Math.PI) / 6) : [cx, cy - ring];
      return (
        '<g data-branch="' +
        i +
        '" style="--weight:' +
        (1 + fit * 2) +
        ';--strength:' +
        (0.48 + fit * 0.35) +
        '"><path d="M0 ' +
        cy +
        ' Q' +
        cx * 0.65 +
        ' ' +
        cy +
        ' ' +
        start.join(' ') +
        '"/><path class="interval" d="M' +
        start.join(' ') +
        ' Q' +
        cx +
        ' ' +
        cy +
        ' ' +
        tx +
        ' ' +
        ty +
        '"/><path class="spoke" d="M' +
        tx +
        ' ' +
        ty +
        ' L' +
        x +
        ' ' +
        y +
        '"/>' +
        exit +
        '</g>'
      );
    }
    const bundle = Array.from({ length: 3 }, (_, j) => {
      const s = (j - 1) * (3 + 7 * fit);
      return (
        '<path d="M0 ' +
        arc +
        ' C' +
        x * 0.35 +
        ' ' +
        (arc + s) +
        ' ' +
        x * 0.38 +
        ' ' +
        (y + s) +
        ' ' +
        x +
        ' ' +
        y +
        '"/>'
      );
    }).join('');
    const line =
      Math.hypot(tx - x, ty - y) > d * 0.5
        ? '<line x1="' +
          tx +
          '" y1="' +
          ty +
          '" x2="' +
          x +
          '" y2="' +
          y +
          '"/><circle cx="' +
          tx +
          '" cy="' +
          ty +
          '" r="3"/>'
        : '';
    return (
      '<g data-branch="' +
      i +
      '" style="--weight:' +
      (0.5 + 1.25 * fit) +
      ';--strength:' +
      (0.28 + fit * 0.4) +
      '">' +
      bundle +
      line +
      exit +
      '</g>'
    );
  });
  const background = '<g class="guides">' + guide + '</g>';
  return {
    points,
    caption,
    svg:
      '<svg class="threads" aria-hidden="true" viewBox="0 0 ' +
      w +
      ' ' +
      h +
      '">' +
      (lens === 'fifths' ? paths.join('') + background : background + paths.join('')) +
      '</svg>',
  };
}

// The whole phrase in the same register as the piano. Draw old motion behind
// the changed connections so a replacement keeps its surrounding context.
export function voiceTrace(list, widths, candidate, index, span) {
  if (!list.length && !candidate) return '';
  const next = list.slice();
  if (candidate) next.splice(index, span, candidate);
  const x = [];
  let w = 0;
  for (const size of widths) {
    x.push(w + size / 2);
    w += size;
  }
  const pitches = next.flatMap(midiNotes).concat(list.flatMap(midiNotes));
  const low = Math.min(...pitches) - 1,
    high = Math.max(...pitches) + 1;
  const H = 68;
  const y = (p) => 9 + ((H - 18) * (high - p)) / (high - low);
  function paths(seq, old) {
    let lines = '';
    const at = (i) => x[i + (old && i >= index && !span ? 1 : 0)];
    seq.forEach((c, i) => {
      const changed = candidate && (i === index || (!(old && !span) && i === index + 1));
      if (i && (!old || changed)) {
        const a = at(i - 1),
          b = at(i),
          mid = (a + b) / 2;
        for (const [p, q] of motion(seq[i - 1], c).pairs) {
          lines +=
            '<path class="' +
            (old ? 'old' : changed ? 'new' : '') +
            '" d="M' +
            a +
            ' ' +
            y(p) +
            ' C' +
            mid +
            ' ' +
            y(p) +
            ' ' +
            mid +
            ' ' +
            y(q) +
            ' ' +
            b +
            ' ' +
            y(q) +
            '"/>';
        }
      }
      if (!old)
        for (const p of midiNotes(c))
          lines +=
            '<circle cx="' +
            at(i) +
            '" cy="' +
            y(p) +
            '" r="' +
            (candidate && i === index ? '3.8' : '3.3') +
            '" class="' +
            (candidate && i === index ? 'new' : '') +
            '"/>';
    });
    return lines;
  }
  return (
    '<svg aria-hidden="true" class="trace" viewBox="0 0 ' +
    w +
    ' ' +
    H +
    '" width="' +
    w +
    '" height="' +
    H +
    '">' +
    (candidate ? paths(list, true) : '') +
    paths(next, false) +
    '</svg>'
  );
}
export function transition(from, c, to, original) {
  const info = [];
  const incoming = from && motion(from, c);
  const outgoing = to && motion(c, to);
  if (incoming) {
    const { bass, common } = incoming;
    info.push(common + ' shared ' + (common === 1 ? 'tone' : 'tones'), 'bass ' + sign(bass) + ' st');
  }
  if (original && (from || to)) {
    const before = (from ? motion(from, original).cost : 0) + (to ? motion(original, to).cost : 0);
    const after = (incoming?.cost ?? 0) + (outgoing?.cost ?? 0);
    info.push('motion ' + before + ' → ' + after + ' st');
  } else {
    if (incoming) info.push(incoming.cost + ' st in');
    if (outgoing) info.push(outgoing.cost + ' st to ' + symbol(to));
  }
  return info.join(' · ');
}
