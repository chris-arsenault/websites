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
  warning:
    '<path d="M10.4 4.5a1.8 1.8 0 0 1 3.2 0l8 14a1.7 1.7 0 0 1-1.6 2.5H4a1.7 1.7 0 0 1-1.6-2.5zM12 9v5m0 3v.2"/>',
  info: '<circle cx="12" cy="12" r="9.5"/><path d="M12 11v5m0-8h.01"/>',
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
  guitar:
    '<path d="m14.8 9.2 4.8-4.8m-2-1.4 3.4 3.4-1.4 1.4-3.4-3.4zm-6.1 7.3a4.3 4.3 0 0 1 4.1 4.1c0 2.3-1.8 4.4-4.7 4.4S3.5 18 3.5 15c0-2.6 1.8-4.6 4.4-4.6 1 0 1.8.3 2.5.7.4-.9 1.2-1.6 2.3-1.6 1.6 0 2.8 1.2 2.8 2.8 0 1.1-.7 1.9-1.6 2.3"/><circle cx="8.8" cy="15.2" r="1.4"/>',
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

Object.assign(icons, {
  grip: [5, 12, 19]
    .map((y) => [9, 15].map((x) => '<circle cx="' + x + '" cy="' + y + '" r=".7"/>').join(''))
    .join(''),
  duplicate: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M4 16V5q0-2 2-2h10"/>',
  cut: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8 8l12 12M8 16 20 4"/>',
  insert: '<path d="M4 5v14M20 5v14M8 12h8m-4-4v8"/>',
  bars: '<path d="M3 7v10M21 7v10M3 12h18m-6-3 3 3-3 3"/>',
  style: '<path d="M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4"/>',
  key: '<path d="M9 4 6 21m12-18-3 17M4 10l17-3M3 17l17-3"/>',
  track: '<path d="M3 5h7v5H3zm11 0h7v5h-7zM3 14h18v5H3z"/>',
  minus: '<path d="M5 12h14"/>',
  listen:
    '<path d="M4 16v-4a8 8 0 0 1 16 0v4"/><rect x="4" y="13" width="4" height="7" rx="1.5"/><rect x="16" y="13" width="4" height="7" rx="1.5"/>',
  before: '<path d="M12 6v12h8V6zM3 12h6m-3-3v6"/>',
  after: '<path d="M4 6v12h8V6zM15 12h6m-3-3v6"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/>',
  zoomIn: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6M10 7v6"/>',
  zoomOut: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6"/>',
});

import { mod, rootName, shapes, notes } from './harmony.js';
const pigments = [
  '#ad9ce3',
  '#cf928b',
  '#88b4e5',
  '#dbac78',
  '#c48caf',
  '#6fc7af',
  '#a8bf83',
  '#e5bd77',
  '#d3a0b7',
  '#83b5d9',
  '#c78e79',
  '#a7adce',
];
export const color = (c) => pigments[mod(c.r - c.k)];
export function label(c) {
  const names = notes(c);
  const quality = c.q.replace(/^m(?!aj)/, '<span>m</span>');
  return names[0] + '<sup>' + quality + '</sup>' + (c.inv ? '<sub>/' + names[c.inv] + '</sub>' : '');
}

// Pitch classes are clockwise from C. Small glyphs use the same map as the instrument.
function point(i, r) {
  const a = (i * Math.PI) / 6;
  return [r * Math.sin(a), -r * Math.cos(a)].map((v) => +v.toFixed(2));
}
function line(i, start, end) {
  const [a, b] = point(i, start),
    [x, y] = point(i, end);
  return '<path d="M' + a + ' ' + b + 'L' + x + ' ' + y + '"/>';
}
const pitches = (c) => shapes.get(c.q).tones.map((t) => mod(t.pitch + c.r));
const twelve = Array.from({ length: 12 }, (_, i) => i);
function dot(i, r, size, cls = '') {
  const [x, y] = point(i, r);
  return '<circle class="' + cls + '" cx="' + x + '" cy="' + y + '" r="' + size + '"/>';
}
export function glyph(c) {
  const tones = pitches(c);
  const polygon = tones
    .slice()
    .sort((a, b) => a - b)
    .map((i) => point(i, 15))
    .join(' ');
  return (
    '<svg class="glyph" aria-hidden="true" viewBox="-20 -20 40 40"><circle r="15" fill="none" stroke="currentColor" opacity=".38"/>' +
    '<polygon points="' +
    polygon +
    '" fill="currentColor" fill-opacity=".14" stroke="currentColor" stroke-width="1.4"/>' +
    twelve.map((i) => dot(i, 15, tones.includes(i) ? 2.4 : 1, tones.includes(i) ? 'lit' : 'dim')).join('') +
    '</svg>'
  );
}

const ticks = Array.from({ length: 120 }, (_, i) =>
  line(i / 10, i % 10 ? (i % 5 ? 135 : 132) : 128, 138),
).join('');
export function circle(c, k) {
  const tones = c ? pitches(c) : [],
    names = c ? notes(c) : [];
  const points = tones.slice().sort((a, b) => a - b);
  const links = points
    .map((a, i) =>
      points
        .slice(i + 1)
        .map((b) => {
          const start = point(a, 91),
            end = point(b, 91);
          return '<path d="M' + start + 'L' + end + '"/>';
        })
        .join(''),
    )
    .join('');
  const strings = points
    .map((a, i) => {
      const b = points[(i + 1) % points.length];
      return Array.from({ length: 16 }, (_, j) => {
        const v = (j + 1) / 17;
        const p = point(a, 91),
          q = point(b, 91);
        const control = point(a + mod(b - a) / 2, -60 + v * 165);
        return '<path d="M' + p + 'Q' + control + ' ' + q + '"/>';
      }).join('');
    })
    .join('');
  return (
    '<svg class="circle" viewBox="-144 -144 288 288" aria-hidden="true">' +
    '<g class="etch">' +
    ticks +
    '<circle r="130"/><circle r="98"/><circle r="91"/><circle r="68" stroke-dasharray="1 4"/><circle r="42" stroke-dasharray="1 4"/>' +
    twelve.map((i) => line(i, 8, 91)).join('') +
    '</g>' +
    '<g class="strings">' +
    strings +
    '</g><g class="links">' +
    links +
    '</g>' +
    twelve
      .map((i) => {
        const n = tones.indexOf(i);
        return (
          dot(i, 91, n < 0 ? 2 : 4.2, n < 0 ? 'off' : 'on') + (n === c?.inv ? dot(i, 91, 8.4, 'bass') : '')
        );
      })
      .join('') +
    '<path class="ticks" d="M-4 0H4M0 -4V4"/></svg>' +
    twelve
      .map((i) => {
        const [x, y] = point(i, 39.5),
          n = tones.indexOf(i);
        const name = names[n] ?? rootName(i, k);
        return (
          '<button data-pitch="' +
          i +
          '" class="pitch ' +
          (n < 0 ? '' : 'tone') +
          '" style="left:' +
          (50 + x) +
          '%;top:' +
          (50 + y) +
          '%" aria-label="Preview on ' +
          name +
          '">' +
          name +
          '</button>'
        );
      })
      .join('')
  );
}
