import {
  shapes,
  families,
  styles,
  mod,
  rootName,
  keyName,
  notes,
  chord,
  symbol,
  roman,
  inKey,
  suggest,
} from './harmony.js';
import { icon, color, label, glyph, circle } from './graphics.js';
import { play, stop, midi, setVolume } from './sound.js';
import { askClaude } from './coach.js';

const $ = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const storage = 'chordloom:session';
const initial = {
  list: [chord(0, 0, 'maj7'), chord(0, 9, 'm7'), chord(0, 5, 'maj7')],
  key: 0,
  style: 'Neo soul',
  bpm: 96,
  meter: 4,
  loop: true,
};
let state = initial;
try {
  const saved = JSON.parse(localStorage.getItem(storage));
  if (
    saved &&
    Object.hasOwn(styles, saved.style) &&
    saved.list.every((c) => valid(c)) &&
    Number.isInteger(saved.key) &&
    saved.key >= 0 &&
    saved.key < 24 &&
    saved.bpm >= 30 &&
    saved.bpm <= 260 &&
    [2, 3, 4, 5, 6, 7].includes(saved.meter)
  )
    state = saved;
} catch {
  /* Storage may be unavailable in private browsing. */
}

function valid(c) {
  return (
    [c.k, c.r, c.inv].every(Number.isInteger) &&
    c.k >= 0 &&
    c.k < 24 &&
    c.r >= 0 &&
    c.r < 12 &&
    shapes.has(c.q) &&
    c.inv >= 0 &&
    c.inv < shapes.get(c.q).tones.length &&
    Number.isSafeInteger(c.bars * 2) &&
    c.bars >= 0.5
  );
}
// The cursor is either a gap between chords or a selection of existing chords.
let cursor = state.list.length,
  extent = null,
  pendingKey = state.key;
let tab = 'next',
  root = '',
  family = '',
  limit = 48,
  candidates = [],
  preview = null;
let lastVolume = 72,
  playing = false,
  toast,
  request,
  zoom = 1,
  anchor,
  playingIndex = -1;
const past = [],
  future = [];
const range = (n) => Array.from({ length: n }, (_, i) => i);
const bars = (n) => (n % 1 ? (Math.floor(n) || '') + '½' : n) + (n <= 1 ? ' bar' : ' bars');
const strip = (s) => s.replaceAll('♭', 'b').replaceAll('♯', '#').replace(/\s+/g, '').toLowerCase();
const same = (a, b) => a && b && a.r === b.r && a.q === b.q;
const gap = () => extent === null;
const start = () => (gap() ? cursor : Math.min(cursor, extent));
const length = () => (gap() ? 0 : Math.abs(extent - cursor) + 1);
const end = () => start() + length();
const key = () => (gap() ? pendingKey : state.list[start()].k);
const current = () => preview ?? (gap() ? candidates[0] : state.list[start()]);
const total = (list) => list.reduce((sum, c) => sum + c.bars, 0);
const snapshot = () => ({ state, cursor, extent, pendingKey });
const ord = ['Root', '1st', '2nd', '3rd', '4th', '5th', '6th'];
function button(action, glyph, name, disabled = false) {
  return (
    '<button data-action="' +
    action +
    '" aria-label="' +
    name +
    '" ' +
    (disabled ? 'disabled' : '') +
    '>' +
    icon(glyph) +
    '</button>'
  );
}
function notify(message) {
  clearTimeout(toast);
  $('#notice').textContent = message;
  $('#notice').hidden = false;
  toast = setTimeout(() => ($('#notice').hidden = true), 3000);
}
function store() {
  try {
    localStorage.setItem(storage, JSON.stringify(state));
  } catch {
    notify('Browser storage unavailable. Changes will last until you leave.');
  }
}
function point(i, j = null, k) {
  cursor = i;
  extent = j;
  pendingKey = k ?? (i === state.list.length ? state.key : (state.list[i]?.k ?? state.key));
  preview = null;
}
function change(transform, i = cursor, j = extent, k) {
  halt();
  closePopup();
  past.push(snapshot());
  if (past.length > 100) past.shift();
  future.length = 0;
  state = structuredClone(state);
  transform(state);
  point(i, j, k);
  store();
  render(true);
}
function historyStep(from, to) {
  if (!from.length) return;
  halt();
  closePopup();
  to.push(snapshot());
  const old = from.pop();
  state = { ...old.state, bpm: state.bpm, meter: state.meter, loop: state.loop };
  point(old.cursor, old.extent, old.pendingKey);
  store();
  render(true);
}
function halt() {
  stop();
  playing = false;
  playingIndex = -1;
  $('#play').innerHTML = icon('play');
  $('#play').ariaLabel = 'Play progression';
  $('.playing')?.classList.remove('playing');
  $('#head')?.remove();
}
function audioFailure() {
  halt();
  notify('Piano unavailable. Check your output and connection.');
}
function audition(c) {
  halt();
  play([c], { preview: true }).catch(audioFailure);
}
function proposed() {
  const list = state.list.slice();
  if (preview) list.splice(start(), length(), preview);
  return list;
}
function transport(from = 0, until = state.list.length, context = false) {
  halt();
  const list = context ? proposed() : state.list.slice(from, until);
  if (!list.length) return;
  playing = true;
  $('#play').innerHTML = icon('stop');
  $('#play').ariaLabel = 'Stop playback';
  $('#lane').insertAdjacentHTML('beforeend', '<i id="head"></i>');
  const clips = all('.clip').filter((el) => context || !el.classList.contains('ghost'));
  if (context && preview && length() > 1) clips.splice(start() + 1, length() - 1);
  play(list, {
    ...state,
    loop: !context && state.loop,
    done: halt,
    tick: (i, p) => {
      const el = clips[i + from];
      if (!el) return;
      if (playingIndex !== i + from) {
        $('.playing')?.classList.remove('playing');
        playingIndex = i + from;
        el.classList.add('playing');
        reveal(el);
      }
      $('#head').style.left = el.offsetLeft + el.offsetWidth * p + 'px';
    },
  }).catch(audioFailure);
}
function setBpm(n) {
  state.bpm = Math.round(Math.max(30, Math.min(260, n || state.bpm)));
  $('#tempo b').textContent = state.bpm;
  if ($('#bpm')) $('#bpm').value = state.bpm;
  store();
  if (playing) transport();
}
function volume(n) {
  $('#volume').value = n;
  $('#volume').style.setProperty('--v', n + '%');
  setVolume(n / 100);
  $('#mute').innerHTML = icon(n ? 'volume' : 'mute');
  $('#mute').ariaLabel = n ? 'Mute' : 'Unmute';
  if (n) lastVolume = n;
}

function render(scroll = false) {
  $('#tempo b').textContent = state.bpm;
  $('#meter').textContent = state.meter + '/4';
  $('#loop').ariaPressed = state.loop;
  $('#style b').textContent = state.style;
  $('#key b').textContent = keyName(key());
  $('#count').textContent = bars(total(state.list));
  $('#undo').disabled = !past.length;
  $('#redo').disabled = !future.length;
  for (const id of ['play', 'start', 'export', 'clear', 'askClaude'])
    $('#' + id).disabled = !state.list.length;
  drawLane();
  if (scroll) reveal($('.selected') ?? $('.slot.active'));
  renderGrid();
  renderFocus();
}
function reveal(el) {
  if (!el) return;
  const track = $('#track');
  const dx = el.offsetLeft - track.scrollLeft;
  if (dx < 0) track.scrollLeft = el.offsetLeft;
  else if (dx + el.offsetWidth > track.clientWidth)
    track.scrollLeft = el.offsetLeft + Math.min(el.offsetWidth, track.clientWidth) - track.clientWidth;
}
function ruler(i, c, b) {
  // Keep bar labels spaced at the timeline zoom even on long, stretched phrases.
  const stride = Math.max(1, Math.ceil(c.bars / 256));
  const ticks = range(Math.ceil((c.bars * 2) / stride))
    .map((n) => {
      const at = b + n * 0.5 * stride;
      return '<span>' + (Number.isInteger(at) ? String(at + 1).padStart(2, '0') : '·') + '</span>';
    })
    .join('');
  return (
    '<button class="ruler" data-from="' +
    i +
    '" aria-label="Play from ' +
    (b + 1) +
    '">' +
    ticks +
    '</button>'
  );
}
function clip(c, i, b, ghost = false) {
  const selected = !gap() && i >= start() && i < end();
  const modulation = c.k !== (state.list[i - 1]?.k ?? state.key);
  return (
    '<div class="clip ' +
    (selected ? 'selected ' : '') +
    (ghost ? 'ghost ' : '') +
    '" data-i="' +
    i +
    '" style="--tone:' +
    color(c) +
    ';--bars:' +
    c.bars +
    '">' +
    (ghost
      ? ''
      : '<button class="splice" aria-label="Insert before ' + symbol(c) + '">' + icon('add') + '</button>') +
    ruler(i, c, b) +
    '<div class="block">' +
    '<button class="listen" aria-label="Select and hear ' +
    symbol(c) +
    '">' +
    '<span class="roman">' +
    roman(c) +
    (modulation ? ' · ' + keyName(c.k) : '') +
    '</span>' +
    '<strong class="symbol">' +
    label(c) +
    '</strong><span class="tones">' +
    notes(c).join('　') +
    '</span></button>' +
    (ghost
      ? button('commit', 'check', 'Lock in chord')
      : '<button class="menu" aria-label="Edit chord ' +
        (i + 1) +
        '">' +
        icon('more') +
        '</button>' +
        '<button class="duration" aria-label="Change duration">' +
        bars(c.bars) +
        '</button>' +
        '<button class="resize" aria-label="Resize chord">' +
        icon('grip') +
        '</button>') +
    '</div></div>'
  );
}
function drawLane() {
  const lane = $('#lane');
  let html = '',
    b = 0;
  for (let i = 0; i <= state.list.length; i++) {
    if (gap() && cursor === i && preview) {
      html += clip(preview, i, b, true);
      b += preview.bars;
    } else if (i === state.list.length || (gap() && cursor === i)) {
      html +=
        '<div class="slot ' +
        (gap() && cursor === i ? 'active' : '') +
        '" data-gap="' +
        i +
        '"><div class="ruler"><span>' +
        String(b + 1).padStart(2, '0') +
        '</span></div><button aria-label="Insert at position ' +
        (i + 1) +
        '">' +
        icon('add') +
        '<span>' +
        (i === state.list.length ? 'Add chord' : 'Insert here') +
        '</span></button></div>';
    }
    const c = state.list[i];
    if (!c) break;
    html += clip(c, i, b);
    b += c.bars;
  }
  lane.innerHTML = html;
  scaleLane();
  const status = $('#context');
  if (gap())
    status.innerHTML =
      cursor === state.list.length
        ? ''
        : 'Insert before ' + symbol(state.list[cursor]) + button('exit', 'x', 'Return to end');
  else if (preview)
    status.innerHTML =
      '<b>' +
      (length() > 1 ? length() + ' chords' : symbol(state.list[start()])) +
      ' → ' +
      symbol(preview) +
      '</b>' +
      button('commit', 'check', 'Lock in replacement') +
      button('discard', 'x', 'Discard preview');
  else
    status.innerHTML =
      '<span>' +
      (length() > 1 ? length() + ' chords' : symbol(state.list[start()])) +
      '</span>' +
      button('left', 'left', 'Move left', start() === 0) +
      button('right', 'right', 'Move right', end() === state.list.length) +
      button('repeat', 'duplicate', 'Duplicate') +
      button('range', 'loop', 'Play selection') +
      button('delete', 'trash', 'Delete selection') +
      button('exit', 'x', 'Return to end');
}
function scaleLane() {
  const w = $('#track').clientWidth;
  const unit = Math.max(140, ((w - 6) / (w < 620 ? 2 : 4)) * zoom);
  $('#lane').style.setProperty('--unit', unit + 'px');
  $('#fit').textContent = Math.round(zoom * 100) + '%';
  $('#out').disabled = zoom <= 0.5;
  $('#in').disabled = zoom >= 2;
}
new ResizeObserver(scaleLane).observe($('#track'));
function library(k) {
  const query = strip($('#query').value);
  const result = [];
  for (const [q, shape] of shapes) {
    if (family && family !== shape.family) continue;
    for (const r of range(12)) {
      if (root !== '' && +root !== r) continue;
      const c = chord(k, r, q);
      const aliases = [
        symbol(c),
        rootName(r, k) + ({ m: 'minor', '': 'major' }[q] ?? q),
        ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][r] + q,
        ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'][r] + q,
      ];
      if (!query || aliases.some((name) => strip(name).includes(query))) {
        result.push({ ...c, exact: aliases.some((name) => strip(name) === query) });
      }
    }
  }
  const rank = (c) => (c.exact ? 0 : c.q === '' ? 1 : c.q === 'm' ? 2 : 3);
  return result.sort((a, b) => rank(a) - rank(b));
}
function renderGrid() {
  for (const el of all('[data-tab]')) el.ariaPressed = el.dataset.tab === tab;
  $('#filters').hidden = tab !== 'all';
  $('#root b').textContent = root === '' ? 'All roots' : rootName(+root, key());
  $('#family b').textContent = family || 'All types';
  // Insert a gap or collapse the range to one slot so suggestions see both neighbors.
  const context = state.list.slice();
  if (gap() && cursor < context.length) context.splice(cursor, 0, null);
  else if (length() > 1) context.splice(start() + 1, length() - 1);
  candidates =
    tab === 'next'
      ? suggest(context, start(), key(), state.style, state.loop)
      : (tab === 'key' ? inKey(key()) : library(key())).map((c) => ({ ...c, hint: notes(c).join(' · ') }));
  $('#more').hidden = candidates.length <= limit;
  $('#grid').innerHTML =
    candidates
      .slice(0, limit)
      .map(
        (c, n) =>
          '<button class="tile" data-n="' +
          n +
          '" style="--tone:' +
          color(c) +
          '">' +
          glyph(c) +
          '<span><strong class="symbol">' +
          label(c) +
          '</strong><small>' +
          c.hint +
          '</small></span>' +
          '<span class="degree">' +
          roman(c) +
          '</span></button>',
      )
      .join('') || '<p>No matching chords</p>';
}
function renderFocus() {
  const c = current();
  for (const el of all('.tile')) el.ariaPressed = !!same(candidates[+el.dataset.n], preview);
  const group = !preview && length() > 1;
  $('.panelTitle h2').textContent = group ? 'Selection' : 'Voicing';
  const action = gap() ? (cursor === state.list.length ? 'add' : 'insert') : 'replace';
  $('#hint').innerHTML =
    icon(preview ? 'check' : 'cursor') +
    (preview ? 'Click ' + symbol(c) + ' again to ' + action : 'Click to preview · Click again to ' + action);
  $('#position').textContent = preview ? 'Preview' : gap() ? 'Suggested' : 'Selection';
  $('#reset').hidden = !preview;
  $('#inspector').style.setProperty('--tone', c ? color(c) : 'var(--gold)');
  if (!group) $('#wheel').innerHTML = circle(c, key());
  const voice = $('#voice');
  if (!c) {
    voice.innerHTML = '<p>Choose a chord</p>';
    return;
  }
  if (group) {
    const selected = state.list.slice(start(), end());
    $('#position').textContent = length() + ' chords · ' + bars(total(selected));
    $('#wheel').innerHTML =
      '<div class="rangeList">' +
      selected
        .map(
          (ch, n) =>
            '<button style="--tone:' +
            color(ch) +
            '" data-select="' +
            (start() + n) +
            '">' +
            glyph(ch) +
            '<strong class="symbol">' +
            label(ch) +
            '</strong><small>' +
            bars(ch.bars) +
            '</small></button>',
        )
        .join('') +
      '</div>';
    voice.innerHTML =
      '<div class="row caption">Transpose <span>Semitones</span></div>' +
      '<div class="row switches"><button data-action="lower">−1</button><button data-action="raise">+1</button></div>' +
      '<div class="row caption">Stretch <span>Duration</span></div><div class="row switches"><button data-action="halve" ' +
      (selected.some((ch) => !Number.isInteger(ch.bars)) ? 'disabled' : '') +
      '>½×</button><button data-action="double">2×</button></div>' +
      '<button class="primary rangePlay" data-action="range">' +
      icon('play') +
      'Play selection</button>';
    return;
  }
  const info = notes(c);
  voice.innerHTML =
    '<div class="row name"><strong class="symbol">' +
    label(c) +
    '</strong>' +
    button('hear', 'volume', 'Hear chord') +
    '</div>' +
    '<div class="sub">' +
    info.join(' · ') +
    '</div>' +
    '<div class="row caption">Bass note <span>' +
    ord[c.inv] +
    (c.inv ? ' inversion' : ' position') +
    '</span></div>' +
    '<div class="row switches">' +
    info
      .map(
        (name, i) =>
          '<button data-bass="' + i + '" aria-pressed="' + (i === c.inv) + '">' + name + '</button>',
      )
      .join('') +
    '</div>' +
    '<div class="row durationRow">Duration <div class="row">' +
    button('shorter', 'minus', 'Shorten', c.bars <= 0.5) +
    '<button data-action="duration">' +
    bars(c.bars) +
    '</button>' +
    button('longer', 'add', 'Lengthen') +
    '</div></div>' +
    '<div class="row audition">' +
    button('hearAll', 'listen', 'Hear in context') +
    '<button class="primary" data-action="' +
    (preview ? 'commit' : gap() ? 'preview' : 'range') +
    '">' +
    icon(preview ? 'check' : gap() ? 'volume' : 'play') +
    (preview ? (gap() ? 'Lock in' : 'Replace') : gap() ? 'Preview' : 'Play selection') +
    '</button></div>';
}
function choose(c) {
  if (same(c, preview)) return commit();
  preview = { ...chord(key(), c.r, c.q, gap() ? 1 : total(state.list.slice(start(), end()))), inv: c.inv };
  audition(preview);
  drawLane();
  renderFocus();
  reveal($('.ghost') ?? $('.selected'));
}
function commit() {
  if (!preview) return;
  const i = start(),
    n = length(),
    c = preview;
  change(
    (s) => {
      s.list.splice(i, n, c);
      if (i === s.list.length - 1 && n === 0) s.key = c.k;
    },
    n || i < state.list.length ? i : i + 1,
    n || i < state.list.length ? i : null,
  );
}
function select(i, j = i, listen = true) {
  halt();
  closePopup();
  point(i, j);
  render();
  if (j !== null && listen) audition(state.list[i]);
}
function adjust(field, value) {
  if (preview || gap()) {
    const { k, r, q, inv, bars } = current();
    preview = { k, r, q, inv, bars, [field]: value };
    halt();
    drawLane();
    renderFocus();
    reveal($('.ghost'));
    audition(preview);
  } else {
    const i = start();
    change((s) => {
      for (const c of s.list.slice(start(), end()))
        c[field] = field === 'inv' ? Math.min(value, notes(c).length - 1) : value;
    });
    audition(state.list[i]);
  }
}

function move(to) {
  const i = start(),
    n = length();
  if (!n || to < 0 || to + n > state.list.length || to === i) return;
  change((s) => s.list.splice(to, 0, ...s.list.splice(i, n)), to, to + n - 1);
}
function execute(action, el) {
  const i = start(),
    n = length(),
    j = end(),
    c = current();
  switch (action) {
    case 'halve':
    case 'double':
      change((s) => {
        for (const ch of s.list.slice(i, j)) ch.bars *= action === 'double' ? 2 : 0.5;
      });
      break;
    case 'lower':
    case 'raise':
      change((s) => {
        for (const ch of s.list.slice(i, j)) ch.r = mod(ch.r + (action === 'lower' ? -1 : 1));
      });
      break;
    case 'exit':
      select(state.list.length, null);
      break;
    case 'left':
      move(i - 1);
      break;
    case 'right':
      move(i + 1);
      break;
    case 'repeat':
      change((s) => s.list.splice(j, 0, ...structuredClone(s.list.slice(i, j))), j, j + n - 1);
      break;
    case 'delete':
      change((s) => s.list.splice(i, n), i, null);
      break;
    case 'split': {
      const half = Math.floor(c.bars) / 2;
      change((s) => s.list.splice(i, 1, { ...c, bars: half }, { ...c, bars: c.bars - half }), i + 1, i + 1);
      break;
    }
    case 'before':
      select(i, null);
      reveal($('.slot.active'));
      break;
    case 'after':
      select(j, null);
      reveal($('.slot.active'));
      break;
    case 'range':
      closePopup();
      transport(i, j);
      break;
    case 'from':
      closePopup();
      transport(i);
      break;
    case 'shorter':
      adjust('bars', c.bars - 0.5);
      break;
    case 'longer':
      adjust('bars', c.bars + 0.5);
      break;
    case 'duration':
      durationMenu(el);
      break;
    case 'hear':
      audition(c);
      break;
    case 'hearAll':
      if (!preview && gap()) {
        preview = c;
        drawLane();
        renderFocus();
      }
      transport(0, 0, true);
      break;
    case 'preview':
      choose(c);
      break;
    case 'discard':
      $('#reset').click();
      break;
    case 'commit':
      commit();
      break;
  }
}
$('#context').onclick = (e) => execute(e.target.closest('button')?.dataset.action);
$('#voice').onclick = (e) => {
  const el = e.target.closest('button');
  if (!el) return;
  if (el.hasAttribute('data-bass')) adjust('inv', +el.dataset.bass);
  else execute(el.dataset.action, el);
};
$('#wheel').onclick = (e) => {
  const row = e.target.closest('[data-select]');
  if (row) return select(+row.dataset.select);
  const el = e.target.closest('[data-pitch]');
  if (el) {
    const r = +el.dataset.pitch;
    choose(chord(key(), r, current()?.q ?? ''));
    if (e.detail === 0) $('[data-pitch="' + r + '"]').focus({ preventScroll: true });
  }
};
$('#reset').onclick = () => {
  halt();
  preview = null;
  drawLane();
  renderFocus();
};
$('#grid').onclick = (e) => {
  const el = e.target.closest('.tile');
  if (!el) return;
  const n = +el.dataset.n;
  choose(candidates[n]);
  if (e.detail === 0) (all('.tile')[n] ?? $('.tile'))?.focus({ preventScroll: true });
};
function showTab(next) {
  tab = next;
  limit = 48;
  $('#choices').scrollTop = 0;
  if (preview) {
    halt();
    preview = null;
    drawLane();
  }
  renderGrid();
  renderFocus();
}
$('nav').onclick = (e) => {
  const el = e.target.closest('button');
  if (!el) return;
  showTab(el.dataset.tab ?? 'all');
  if (el.id === 'search') $('#query').focus();
};
$('#query').oninput = () => showTab('all');
$('#more').onclick = () => {
  limit += 48;
  renderGrid();
  renderFocus();
};

const pop = $('#popup');
function closePopup(focus = false) {
  pop.hidden = true;
  if (focus) anchor?.focus({ preventScroll: true });
  anchor = null;
}
function locate() {
  if (!anchor?.isConnected) return closePopup();
  const r = anchor.getBoundingClientRect(),
    w = pop.offsetWidth,
    h = pop.offsetHeight;
  const clamp = (v, max) => Math.max(10, Math.min(v, max - 10));
  pop.style.left = clamp(r.left + r.width / 2 - w / 2, innerWidth - w) + 'px';
  pop.style.top =
    clamp(r.bottom + 7 + h <= innerHeight ? r.bottom + 7 : r.top - h - 7, innerHeight - h) + 'px';
}
function popup(el, title, content, onPick) {
  if (anchor === el) {
    closePopup();
    return;
  }
  $('#tip').hidden = true;
  anchor = el;
  pop.ariaLabel = title;
  pop.innerHTML = '<div class="row poptitle">' + title + button('dismiss', 'x', 'Close') + '</div>' + content;
  pop.hidden = false;
  locate();
  pop.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.action === 'dismiss') return closePopup(true);
    onPick(b);
  };
  pop.querySelector('button:not(.poptitle button):not(:disabled)')?.focus({ preventScroll: true });
}
document.addEventListener('pointerdown', (e) => {
  if (!pop.hidden && !pop.contains(e.target) && !anchor?.contains(e.target)) closePopup();
});
window.addEventListener('resize', () => {
  if (anchor) locate();
});
document.addEventListener(
  'scroll',
  () => {
    if (anchor) locate();
    $('#tip').hidden = true;
  },
  true,
);
function switches(values, picked, format = (v) => v, field = 'value') {
  return values
    .map(
      (v) =>
        '<button data-' +
        field +
        '="' +
        v +
        '" aria-pressed="' +
        (v === picked) +
        '">' +
        format(v) +
        '</button>',
    )
    .join('');
}
function picker(el, title, values, currentValue, format, onchange) {
  popup(el, title, '<div class="picker">' + switches(values, currentValue, format) + '</div>', (b) => {
    closePopup(true);
    onchange(b.dataset.value);
  });
}
$('#style').onclick = () =>
  picker(
    $('#style'),
    'Musical style',
    Object.keys(styles),
    state.style,
    (x) => x,
    (v) => change((s) => (s.style = v), cursor, extent, pendingKey),
  );
$('#meter').onclick = () =>
  picker(
    $('#meter'),
    'Time signature',
    [2, 3, 4, 5, 6, 7],
    state.meter,
    (n) => n + '/4',
    (v) => {
      const restart = playing;
      halt();
      state.meter = +v;
      store();
      render();
      if (restart) transport();
    },
  );
$('#family').onclick = () =>
  picker(
    $('#family'),
    'Chord type',
    ['', ...families],
    family,
    (v) => v || 'All types',
    (v) => {
      family = v;
      showTab('all');
    },
  );
$('#root').onclick = () =>
  picker(
    $('#root'),
    'Root note',
    ['', ...range(12)],
    root === '' ? '' : +root,
    (v) => (v === '' ? 'All roots' : rootName(v, key())),
    (v) => {
      root = v;
      showTab('all');
    },
  );
function durationMenu(el) {
  picker(el, 'Duration', [0.5, 1, 1.5, 2, 3, 4, 6, 8], current().bars, bars, (v) => adjust('bars', +v));
}
$('#tempo').onclick = () => {
  if (dragged) return;
  popup(
    $('#tempo'),
    'Tempo · BPM',
    '<div class="row tempoEdit">' +
      button('slower', 'minus', 'Slower') +
      '<input id="bpm" type="number" min="30" max="260" aria-label="Tempo" value="' +
      state.bpm +
      '">' +
      button('faster', 'add', 'Faster') +
      '</div>' +
      '<input id="speed" type="range" min="30" max="260" aria-label="Tempo slider" value="' +
      state.bpm +
      '">',
    (b) => {
      setBpm(state.bpm + (b.dataset.action === 'faster' ? 1 : -1));
      $('#speed').value = state.bpm;
    },
  );
  if (!anchor) return;
  $('#bpm').select();
  $('#bpm').onchange = (e) => {
    setBpm(+e.target.value);
    $('#speed').value = state.bpm;
  };
  $('#bpm').onkeydown = (e) => {
    if (e.key === 'Enter') {
      setBpm(+e.target.value);
      closePopup(true);
    }
  };
  $('#speed').oninput = (e) => setBpm(+e.target.value);
};
$('#key').onclick = () => {
  let k = key();
  const scope = gap()
    ? cursor === state.list.length
      ? 'next chords'
      : 'insertion'
    : length() === 1
      ? 'chord ' + (start() + 1)
      : 'selection';
  popup(
    $('#key'),
    'Key · ' + scope,
    '<div class="row switches modes"></div><div class="roots"></div>' +
      '<button class="dark" id="changeKey">Set for ' +
      scope +
      '</button><button id="transpose"></button>',
    (b) => {
      if (b.hasAttribute('data-mode')) {
        k = (k % 12) + +b.dataset.mode;
        update();
        return;
      }
      if (b.hasAttribute('data-value')) {
        k = +b.dataset.value;
        update();
        return;
      }
      if (b.id === 'changeKey') {
        change(
          (s) => {
            if (gap() && cursor === s.list.length) s.key = k;
            else for (const c of s.list.slice(start(), end())) c.k = k;
          },
          cursor,
          extent,
          k,
        );
      } else if (b.id === 'transpose') {
        const offset = mod(k - key());
        const shift = (v) => mod(v + offset) + (v >= 12 ? 12 : 0);
        change(
          (s) => {
            for (const c of s.list) {
              c.r = mod(c.r + offset);
              c.k = shift(c.k);
            }
            s.key = shift(s.key);
          },
          cursor,
          extent,
          shift(pendingKey),
        );
      }
    },
  );
  if (!anchor) return;
  function update() {
    const mode = k >= 12 ? 12 : 0;
    $('.modes').innerHTML = switches([0, 12], mode, (v) => (v ? 'Minor' : 'Major'), 'mode');
    $('.roots').innerHTML = switches(
      range(12).map((n) => mode + n),
      k,
      (v) => keyName(v).split(' ')[0],
    );
    const delta = mod(k - key() + 6) - 6;
    $('#transpose').textContent = 'Transpose all · ' + (delta > 0 ? '+' : '') + delta + ' st';
    $('#transpose').disabled = !state.list.length || !delta || Math.floor(k / 12) !== Math.floor(key() / 12);
    locate();
  }
  update();
};
function editor(i, part) {
  const alreadyInside = !gap() && i >= start() && i < end();
  if (preview || !alreadyInside) select(i, i, false);
  const el = all('.clip:not(.ghost)')[i].querySelector(part);
  if (part === '.duration') return durationMenu(el);
  const c = current();
  const op = (name, glyph, title, disabled = false) =>
    '<button data-action="' +
    name +
    '" ' +
    (disabled ? 'disabled' : '') +
    '>' +
    icon(glyph) +
    title +
    '</button>';
  popup(
    el,
    length() > 1 ? length() + ' chords' : symbol(c) + ' · ' + keyName(c.k),
    (length() === 1
      ? '<small>Bass note</small><div class="row switches">' +
        switches(range(notes(c).length), c.inv, (n) => notes(c)[n], 'bass') +
        '</div>'
      : '') +
      '<small>' +
      (length() > 1 ? 'Bars per chord' : 'Bars') +
      '</small><div class="row switches">' +
      switches([0.5, 1, 2, 3, 4, 8], c.bars, (n) => (n === 0.5 ? '½' : n), 'length') +
      '</div>' +
      '<div class="ops">' +
      op('before', 'before', 'Insert before') +
      op('after', 'after', 'Insert after') +
      op('repeat', 'duplicate', 'Duplicate') +
      op('split', 'cut', 'Split', length() > 1 || c.bars < 1) +
      op('from', 'play', 'Play from here') +
      op('delete', 'trash', 'Remove') +
      '</div>',
    (b) => {
      closePopup();
      if (b.hasAttribute('data-bass')) adjust('inv', +b.dataset.bass);
      else if (b.hasAttribute('data-length')) adjust('bars', +b.dataset.length);
      else execute(b.dataset.action);
    },
  );
}

let dragged = false;
$('#track').onclick = (e) => {
  if (dragged) return;
  const el = e.target.closest('.clip');
  if (!el) {
    const slot = e.target.closest('.slot');
    if (slot) {
      select(+slot.dataset.gap, null);
      $('.tile')?.focus({ preventScroll: true });
    }
    return;
  }
  const i = +el.dataset.i;
  if (el.classList.contains('ghost')) return commit();
  if (e.target.closest('.splice')) {
    select(i, null);
    reveal($('.slot.active'));
    return;
  }
  if (e.target.closest('.menu')) return editor(i, '.menu');
  if (e.target.closest('.duration,.resize')) {
    if (!gap() && length() > 1 && i >= start() && i < end()) return editor(i, '.menu');
    return editor(i, '.duration');
  }
  if (e.target.closest('.ruler')) return transport(i);
  if (e.shiftKey && !gap()) select(cursor, i, false);
  else select(i);
  if (!e.detail) all('.listen')[i]?.focus({ preventScroll: true });
};
$('#track').oncontextmenu = (e) => {
  const el = e.target.closest('.clip:not(.ghost)');
  if (el) {
    e.preventDefault();
    editor(+el.dataset.i, '.menu');
  }
};
function drag(el, event, onMove, onEnd) {
  const x = event.clientX,
    y = event.clientY;
  let active = false;
  el.setPointerCapture(event.pointerId);
  el.onpointermove = (e) => {
    if (!active && Math.hypot(e.clientX - x, e.clientY - y) < 5) return;
    active = true;
    dragged = true;
    $('#tip').hidden = true;
    onMove(e, e.clientX - x, e.clientY - y);
  };
  el.onlostpointercapture = (e) => {
    el.onpointermove = null;
    el.onlostpointercapture = null;
    if (active) onEnd(e);
    setTimeout(() => (dragged = false), 0);
  };
}
$('#tempo').onpointerdown = (e) => {
  const bpm = state.bpm;
  drag(
    $('#tempo'),
    e,
    (_, dx, dy) => setBpm(bpm - Math.round(dy / 2)),
    () => {},
  );
};

$('#track').onpointerdown = (e) => {
  if (e.button !== 0) return;
  const el = e.target.closest('.clip:not(.ghost)');
  if (!el || e.target.closest('.menu,.duration,.ruler,.splice')) return;
  const i = +el.dataset.i;
  if (e.target.closest('.resize')) {
    const original = state.list[i].bars;
    let size = original;
    const unit = el.offsetWidth / original;
    drag(
      e.target.closest('.resize'),
      e,
      (_, dx) => {
        size = Math.max(0.5, original + Math.round((2 * dx) / unit) / 2);
        el.style.setProperty('--bars', size);
        el.querySelector('.duration').textContent = bars(size);
      },
      () => {
        if (size !== original) change((s) => (s.list[i].bars = size), i, i);
      },
    );
    return;
  }
  const nodes = all('.clip:not(.ghost)');
  let drop = i;
  drag(
    el.querySelector('.listen'),
    e,
    (event) => {
      const tr = $('#track'),
        bounds = tr.getBoundingClientRect();
      if (event.clientX < bounds.left + 24) tr.scrollLeft -= 15;
      if (event.clientX > bounds.right - 24) tr.scrollLeft += 15;
      el.classList.add('dragging');
      for (const item of nodes) item.classList.remove('after', 'before');
      drop = nodes.findIndex(
        (node) => event.clientX < node.getBoundingClientRect().left + node.offsetWidth / 2,
      );
      if (drop < 0) {
        drop = nodes.length;
        nodes.at(-1).classList.add('after');
      } else nodes[drop].classList.add('before');
    },
    () => {
      if (gap() || i < start() || i >= end()) point(i, i);
      if (drop < start() || drop > end()) move(drop < start() ? drop : drop - length());
      else {
        halt();
        render();
      }
    },
  );
};
$('#out').onclick = () => {
  zoom -= 0.25;
  scaleLane();
};
$('#in').onclick = () => {
  zoom += 0.25;
  scaleLane();
};
$('#fit').onclick = () => {
  zoom = 1;
  scaleLane();
};
$('#undo').onclick = () => historyStep(past, future);
$('#redo').onclick = () => historyStep(future, past);
$('#clear').onclick = () => {
  change((s) => (s.list = []), 0, null);
  notify('Cleared · Undo to restore');
};
$('#play').onclick = () => (playing ? halt() : transport());
$('#start').onclick = () => transport();
$('#loop').onclick = () => {
  const restart = playing;
  halt();
  state.loop = !state.loop;
  store();
  render();
  if (restart) transport();
};
$('#volume').oninput = (e) => volume(+e.target.value);
$('#mute').onclick = () => volume(+$('#volume').value ? 0 : lastVolume);
$('#export').onclick = () => {
  const url = URL.createObjectURL(
    new Blob([midi(state.list, state.bpm, state.meter)], { type: 'audio/midi' }),
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Chordloom-' + keyName(state.list[0].k) + '-' + state.bpm + '.mid';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
};

function modal(title, html) {
  halt();
  $('#modalTitle').textContent = title;
  $('#body').innerHTML = html;
  $('#modal').showModal();
}
$('#close').onclick = () => $('#modal').close();
$('#modal').onclose = () => {
  request?.abort();
  halt();
};
$('#help').onclick = () =>
  modal(
    'Playing Chordloom',
    `
  <p><b>Build by ear</b> · Click any suggestion to hear it, then click again to commit. Use the circle to change its root, or choose a bass note to invert it. The headphones play your change in context.</p>
  <p><b>Arrange</b> · Drag a chord to move it or its right edge to resize in half bars. Click a chord to replace it. Use its ••• menu or right-click to insert, split or duplicate. The ruler plays from any chord.</p>
  <p><b>Shape a phrase</b> · Shift-click to select a range. Audition, duplicate, move, transpose or stretch the entire phrase. Halving requires whole bars. Escape returns to the end. Space controls playback. Drag the tempo up or down.</p>
  <p><b>Shortcuts</b> · Arrow keys select chords. Shift extends the selection. Alt + arrows move it. Delete removes it. Ctrl or ⌘ with D duplicates, Z undoes, Shift + Z redoes. Press / to search.</p>
  <p>Suggestions use style, neighboring chords, key and phrase position. Roman numerals refer to the major scale. Edits save in this browser.</p>
  <p><a href="https://github.com/Tonejs/audio/tree/master/salamander">Salamander Grand Piano</a> by Alexander Holm · <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>. Repitched with playback envelopes.</p>`,
  );
$('#askClaude').onclick = () => {
  modal(
    'Ask Claude',
    '<p>' +
      state.style +
      ' · ' +
      state.list.map(symbol).join(' → ') +
      '</p>' +
      '<p>Send this progression, style and playback settings to Claude for feedback.</p>' +
      '<div class="row"><button id="critique" class="dark">Critique chords</button><button id="improve" class="outline">Suggest improvements</button></div>' +
      '<div id="answer" aria-live="polite"></div>',
  );
  for (const mode of ['critique', 'improve'])
    $('#' + mode).onclick = () => {
      request?.abort();
      request = new AbortController();
      askClaude(mode, state, request.signal, $('#answer'), {
        hear: (list) =>
          play(list, { ...state, loop: false }).catch(
            () => ($('#answer').textContent = 'Could not load the piano.'),
          ),
        apply: (i, c) => {
          change((s) => (s.list[i] = c), i, i);
          $('#modal').close();
          notify('Replaced chord ' + (i + 1) + ' with ' + symbol(c));
        },
      });
    };
};
document.addEventListener('keydown', (e) => {
  if ($('#modal').open) return;
  if (anchor) {
    if (e.key === 'Escape') {
      e.preventDefault();
      closePopup(true);
    }
    if (
      ['ArrowDown', 'ArrowUp', 'Tab'].includes(e.key) &&
      !e.target.matches('input[type=number],input[type=range]')
    ) {
      const els = all('#popup button:enabled,#popup input');
      const dir = e.key === 'ArrowUp' || e.shiftKey ? -1 : 1;
      e.preventDefault();
      els[(els.indexOf(document.activeElement) + dir + els.length) % els.length].focus();
    }
    return;
  }
  if (e.target.matches('input')) {
    if (e.key === 'Escape') e.target.blur();
    return;
  }
  const cmd = e.ctrlKey || e.metaKey;
  if (e.key === 'Escape') return preview ? $('#reset').click() : select(state.list.length, null);
  if (e.code === 'Space' && !e.repeat && !e.target.matches('button:focus-visible')) {
    e.preventDefault();
    $('#play').click();
  }
  if (cmd && e.code === 'KeyZ') {
    e.preventDefault();
    $(e.shiftKey ? '#redo' : '#undo').click();
  }
  if (e.key === '/') {
    e.preventDefault();
    $('#search').click();
  }
  if (!gap()) {
    if (cmd && e.code === 'KeyD') {
      e.preventDefault();
      execute('repeat');
    }
    if (['Backspace', 'Delete'].includes(e.key)) {
      e.preventDefault();
      execute('delete');
    }
  }
  if (['ArrowLeft', 'ArrowRight'].includes(e.key) && state.list.length) {
    e.preventDefault();
    const dir = e.key === 'ArrowLeft' ? -1 : 1;
    if (e.altKey && !gap()) return move(start() + dir);
    const i = Math.min(state.list.length - 1, Math.max(0, (extent ?? cursor) + dir));
    select(e.shiftKey && !gap() ? cursor : i, i, false);
    reveal(all('.clip')[i]);
  }
});
for (const el of all('[data-icon]')) el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon));
const tip = $('#tip');
let tipTimer;
function hideTip() {
  clearTimeout(tipTimer);
  tip.hidden = true;
}
document.addEventListener('pointerover', (e) => {
  hideTip();
  const el = e.target.closest('button[aria-label]');
  if (e.pointerType === 'touch' || !el || el.matches('.listen,.pitch') || anchor || $('#modal').open) return;
  tipTimer = setTimeout(() => {
    if (!el.isConnected) return;
    tip.textContent = el.ariaLabel;
    tip.hidden = false;
    const b = el.getBoundingClientRect();
    tip.style.left =
      Math.max(6, Math.min(innerWidth - tip.offsetWidth - 6, b.left + b.width / 2 - tip.offsetWidth / 2)) +
      'px';
    tip.style.top = (b.bottom + 38 > innerHeight ? b.top - 36 : b.bottom + 7) + 'px';
  }, 450);
});
document.addEventListener('pointerout', hideTip);
document.addEventListener('pointerdown', hideTip);
render();
