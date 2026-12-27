const icons = {
  help: '<circle cx="12" cy="12" r="9.5"/><path d="M9.4 9a2.7 2.7 0 1 1 4.3 2.1c-1.1.8-1.7 1-1.7 2.4M12 17h.01"/>',
  download: '<path d="M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4M12 3v12m-5-5 5 5 5-5"/>',
  claude:
    '<g stroke="#ff916a" stroke-width="2.2">' +
    Array.from(
      { length: 12 },
      (_, i) => '<path transform="rotate(' + i * 30 + ' 12 12)" d="M12 12 11 2"/>',
    ).join('') +
    '</g>',
  down: '<path d="m6 9 6 6 6-6"/>',
  up: '<path d="m6 15 6-6 6 6"/>',
  undo: '<path d="m8 4-5 5 5 5M3 9h11a6 6 0 0 1 0 12h-2" transform="translate(0 -1)"/>',
  redo: '<path d="m16 4 5 5-5 5m5-5H10a6 6 0 0 0 0 12h2" transform="translate(0 -1)"/>',
  trash: '<path d="M3 6h18M5.5 6l1 14a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1l1-14M9 6V3h6v3m-5 4v7m4-7v7"/>',
  add: '<path d="M5 12h14M12 5v14"/>',
  more: '<g fill="currentColor" stroke="none"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></g>',
  start: '<path fill="currentColor" d="M6 5v14M18 5v14L8 12z"/>',
  play: '<path fill="currentColor" d="M7 5.5q0-1.8 1.6-.9L20 11q1.6 1 0 2L8.6 19.4Q7 20.3 7 18.5z"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="1" fill="currentColor"/>',
  loop: '<path d="m15 2 4 4-4 4m4-4H7a4 4 0 0 0-4 4v2m6 10-4-4 4-4m-4 4h12a4 4 0 0 0 4-4v-2"/>',
  tempo: '<path d="M4 20 9 4h5l5 16zM7 15h10M12 15l8-10M10 8h2"/>',
  piano:
    '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M9 20V6m6 14V6"/><path stroke-width="3" d="M9 6v7m6-7v7"/>',
  volume: '<path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5"/>',
  route: '<path d="M4 19h2c5 0 5-14 11-14h3m-3-3 3 3-3 3M4 5h2c5 0 5 14 11 14h3m-3-3 3 3-3 3"/>',
  scale:
    '<path d="M9 16V5l11-2v11M9 9l11-2"/><ellipse cx="6" cy="17" rx="3" ry="2.5"/><ellipse cx="17" cy="15" rx="3" ry="2.5"/>',
  library: '<path d="M4 4v16M8 4v16m4-16v16m3-15 5 15"/>',
  cursor: '<path d="M5 4l15 7-7 2-2 7zM14 14l6 6"/>',
  x: '<path d="m6 6 12 12M6 18 18 6"/>',
  left: '<path d="m14 6-6 6 6 6"/>',
  right: '<path d="m10 6 6 6-6 6"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
};
export function icon(name) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">' +
    icons[name] +
    '</svg>'
  );
}

const colors = [
  '#ffab82',
  '#f1aabb',
  '#f2ce70',
  '#9ec8ee',
  '#f1979b',
  '#9ed9bc',
  '#c7d784',
  '#9abff4',
  '#e9a6d1',
  '#bfb1f2',
  '#7ed3cd',
  '#e4b68b',
];
export const color = (r) => colors[r];

// A different contour for each root, printed at both full size and stamp size.
const prints = new Map();
export function wave(root, stamp = false) {
  const key = root + ':' + stamp;
  if (prints.has(key)) return prints.get(key);
  let paths = '';
  const count = stamp ? 13 : 36;
  const phase = root * 1.69;
  for (let n = 0; n < count; n++) {
    const t = n / (count - 1);
    let line = '';
    for (let x = -2; x <= 302; x += 2) {
      const u = x / 300;
      const y = stamp
        ? 112 + 225 * t + 34 * Math.sin(u * 5 + phase + 3 * t) + 20 * Math.cos(u * 8 - 2 * t)
        : 108 +
          95 * t +
          (26 - 11 * t) * Math.sin(u * 5.8 + phase + 2.7 * t) +
          (15 + 5 * t) * Math.cos(u * 9 + phase * 0.44 - 3 * t) -
          25 * u;
      line += (x === -2 ? 'M' : 'L') + x + ' ' + y.toFixed(1);
    }
    paths += '<path d="' + line + '"/>';
  }
  const art =
    '<svg class="' +
    (stamp ? 'stamp' : 'wave') +
    '" aria-hidden="true" viewBox="0 0 300 ' +
    (stamp ? 300 : 180) +
    '" preserveAspectRatio="none" fill="none" stroke="currentColor" stroke-width="' +
    (stamp ? 7 : 1.18) +
    '">' +
    paths +
    '</svg>';
  prints.set(key, art);
  return art;
}
