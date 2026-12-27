import { compact, coordinates, threads, lockMotion } from './flow.js';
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
  list: [],
  key: 0,
  style: 'Neo soul',
  bpm: 96,
  meter: 4,
  loop: true,
};
let state = initial,
  savedWork = null,
  nextBeats = 4;
try {
  const saved = JSON.parse(localStorage.getItem(storage));
  // Earlier saves used bars. Keep their sounding length across meter changes.
  if (saved?.list)
    saved.list = saved.list.map(({ bars, ...c }) => ({ ...c, beats: c.beats ?? bars * saved.meter }));
  if (
    saved?.list.length &&
    Object.hasOwn(styles, saved.style) &&
    saved.list.every((c) => valid(c)) &&
    Number.isInteger(saved.key) &&
    saved.key >= 0 &&
    saved.key < 24 &&
    saved.bpm >= 30 &&
    saved.bpm <= 260 &&
    [2, 3, 4, 5, 6, 7].includes(saved.meter)
  )
    savedWork = saved;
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
    Number.isSafeInteger(c.beats * 2) &&
    c.beats >= 0.5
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
  anchor,
  playingIndex = -1;
const past = [],
  future = [];
const range = (n) => Array.from({ length: n }, (_, i) => i);
const beats = (n) => (n % 1 ? (Math.floor(n) || '') + '½' : n) + (n > 0 && n <= 1 ? ' beat' : ' beats');
const strip = (s) => s.replaceAll('♭', 'b').replaceAll('♯', '#').replace(/\s+/g, '').toLowerCase();
const same = (a, b) => a && b && a.r === b.r && a.q === b.q;
const gap = () => extent === null;
const start = () => (gap() ? cursor : Math.min(cursor, extent));
const length = () => (gap() ? 0 : Math.abs(extent - cursor) + 1);
const end = () => start() + length();
const key = () => (gap() ? pendingKey : state.list[start()].k);
const current = () => preview ?? (gap() ? null : state.list[start()]);
const total = (list) => list.reduce((sum, c) => sum + c.beats, 0);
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
  if (!state.list.length) return;
  savedWork = state;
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
  $('.sounding')?.classList.remove('sounding');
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
  const path = state.list.map((c, i) => i);
  if (context && preview) path.splice(start(), length(), -1);
  play(list, {
    ...state,
    loop: !context && state.loop,
    done: halt,
    tick: (i, p) => {
      const index = path[i + from];
      if (playingIndex !== index || !$('.playing')) {
        $('.playing')?.classList.remove('playing');
        $('.sounding')?.classList.remove('sounding');
        playingIndex = index;
        const el =
          index === -1 ? ($('.tile[aria-pressed=true]') ?? $('#voice')) : $('.clip[data-i="' + index + '"]');
        el.classList.add('playing');
        if (index !== -1) {
          reveal(el);
          const link = $('#map [data-jump="' + index + '"]');
          link.classList.add('sounding');
          reveal(link);
        }
      }
      $('.playing').style.setProperty('--progress', p * 100 + '%');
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
  $('#count').textContent =
    state.list.length + ' chord' + (state.list.length === 1 ? '' : 's') + ' · ' + beats(total(state.list));
  $('#resume').hidden = !!state.list.length || !savedWork;
  if (!$('#resume').hidden) $('#resume').textContent = 'Resume · ' + savedWork.list.length;
  $('#append').hidden = gap() && cursor === state.list.length;
  $('#undo').disabled = !past.length;
  $('#redo').disabled = !future.length;
  for (const id of ['play', 'start', 'export', 'clear', 'askClaude'])
    $('#' + id).disabled = !state.list.length;
  drawLane();
  renderGrid();
  renderFocus();
  if (scroll || gap()) reveal($('.clip.focus'));
}
function reveal(el) {
  if (!el) return;
  const track = el.closest('#track,#map');
  const box = el.getBoundingClientRect(),
    view = track.getBoundingClientRect();
  if (box.left < view.left) track.scrollLeft += box.left - view.left - 2;
  else if (box.right > view.right) track.scrollLeft += box.right - view.right + 2;
}
function clip(c, i) {
  const focus = i === (gap() ? Math.max(0, cursor - 1) : end() - 1);
  const chosen = !gap() && i >= start() && i < end();
  const changed = c.k !== (state.list[i - 1]?.k ?? state.key);
  return `<div class="clip ${chosen ? 'selected' : ''} ${focus ? 'focus' : ''}" data-i="${i}" style="--tone:${color(c)};--length:${Math.min(12, c.beats)}">
    <div class="row meta"><button class="ruler" aria-label="Play from chord ${i + 1}">${String(i + 1).padStart(2, '0')}</button>
      <button class="menu" aria-label="Edit chord ${i + 1}">${icon('more')}</button></div>
    <button class="listen" aria-label="Select and hear ${symbol(c)}">
      <small>${roman(c)}</small><strong class="symbol">${label(c)}</strong>
      <span>${changed ? keyName(c.k) : notes(c).join(' ')}</span>
    </button>
    <div class="row timing"><button class="duration" aria-label="Change length of ${symbol(c)}">${beats(c.beats)}</button>
    <button class="resize" aria-label="Drag to change beats">${icon('grip')}</button></div>
    <button class="splice" aria-label="Insert before ${symbol(c)}">${icon('add')}</button></div>`;
}
function drawLane() {
  const empty = !state.list.length;
  $('#intro').hidden = !empty;
  $('#track').hidden = empty;
  $('#lane').innerHTML = state.list.map(clip).join('');
  $('#map').innerHTML = state.list
    .map(
      (c, i) =>
        `<button data-jump="${i}" style="--tone:${color(c)};width:${Math.min(200, Math.max(62, 32 * c.beats))}px" aria-label="Jump to ${i + 1}, ${symbol(c)}">${symbol(c)}</button>`,
    )
    .join('');
  const n = gap() ? Math.max(0, cursor - 1) : end() - 1;
  if (!empty) {
    const link = all('#map button')[n];
    link.ariaPressed = true;
    reveal(link);
    const focused = $('.clip.focus');
    $('#track').scrollLeft = focused.offsetLeft + focused.offsetWidth - $('#track').clientWidth;
  }
  const status = $('#context');
  if (gap())
    status.innerHTML =
      cursor === state.list.length
        ? ''
        : 'Insert before ' + symbol(state.list[cursor]) + button('exit', 'x', 'Return to end');
  else
    status.innerHTML =
      button('left', 'left', 'Move left', start() === 0) +
      button('right', 'right', 'Move right', end() === state.list.length) +
      button('repeat', 'duplicate', 'Duplicate') +
      button('range', 'loop', 'Play selection') +
      button('delete', 'trash', 'Delete selection') +
      button('exit', 'x', 'Return to end');
}
$('#map').onclick = (e) => {
  const b = e.target.closest('button');
  if (b) {
    const i = +b.dataset.jump;
    select(e.shiftKey && !gap() ? cursor : i, i);
  }
};
$('#append').onclick = () => select(state.list.length, null);
$('#resume').onclick = () => {
  if (!savedWork) return;
  halt();
  state = structuredClone(savedWork);
  past.length = future.length = 0;
  point(state.list.length);
  render(true);
};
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
      ? suggest(context, start(), key(), state.style, state.loop, state.meter)
      : (tab === 'key' ? inKey(key()) : library(key())).map((c) => ({ ...c, hint: notes(c).join(' · ') }));
  $('#more').hidden = candidates.length <= limit;
  const cloud = tab === 'next';
  $('#palette').classList.toggle('cloud', cloud);
  $('#fork').hidden = !cloud;
  $('#grid').innerHTML =
    (cloud ? threads(candidates.map(color)) : '') +
      candidates
        .slice(0, limit)
        .map(
          (c, i) =>
            `<button class="tile" data-n="${i}" style="--tone:${color(c)};${cloud ? coordinates(i) : ''}" aria-label="${symbol(c)}, ${c.hint}">
    <span class="orb">${glyph(c)}<strong class="symbol">${label(c)}</strong><span class="degree">${roman(c)}</span></span>
    <small>${c.hint}</small></button>`,
        )
        .join('') || '<p>No matching chords</p>';
}
compact.addEventListener('change', () => {
  renderGrid();
  renderFocus();
});
function light(el) {
  const active = el ?? $('.tile[aria-pressed=true]');
  const hover = el && candidates[+el.dataset.n];
  if (hover && !current() && tab === 'next') {
    const previous = state.list[start() - 1];
    const shared = previous ? notes(hover).filter((t) => notes(previous).includes(t)) : [];
    $('#hint').innerHTML =
      '<strong class="symbol" style="color:' +
      color(hover) +
      '">' +
      label(hover) +
      '</strong><span>' +
      notes(hover).join(' · ') +
      (shared.length ? '　Keeps ' + shared.join(', ') : '') +
      '</span>';
  } else if (!current() && !el) $('#hint').innerHTML = idleHint();
  for (const path of all('[data-branch]'))
    path.classList.toggle('lit', path.dataset.branch === active?.dataset.n);
  $('#palette').classList.toggle('highlight', !!active);
}
function idleHint() {
  const text =
    state.list.length || compact.matches || tab !== 'next'
      ? 'Click to preview · Click again to lock in'
      : 'Hold and sweep across chords to compare';
  return icon('cursor') + '<span>' + text + '</span>';
}
function renderFocus() {
  const c = current(),
    group = !preview && length() > 1;
  for (const el of all('.tile')) el.ariaPressed = !!same(candidates[+el.dataset.n], preview);
  light();
  const action = gap() ? (cursor === state.list.length ? 'Lock in' : 'Insert') : 'Replace';
  $('#reset').hidden = !preview;
  $('#intro p').textContent = preview
    ? 'Click ' + symbol(preview) + ' again to lock it in.'
    : 'Click to listen. Click again to lock it in.';
  $('#inspector').style.setProperty('--tone', c ? color(c) : 'var(--gold)');
  const size = group ? null : (c?.beats ?? nextBeats);
  $('#length').innerHTML = group
    ? '<b>' + length() + ' chords · ' + beats(total(state.list.slice(start(), end()))) + '</b>'
    : '<span>' +
      (gap() && !preview ? 'Next chord' : 'Length') +
      '</span><div class="row step">' +
      button('shorter', 'minus', 'One beat shorter', size <= 0.5) +
      '<button data-action="duration">' +
      beats(size) +
      '</button>' +
      button('longer', 'add', 'One beat longer') +
      '</div>';
  const voice = $('#voice'),
    hint = $('#hint');
  if (group) {
    hint.innerHTML =
      'Transpose ' + button('lower', 'minus', 'Down a semitone') + button('raise', 'add', 'Up a semitone');
    voice.innerHTML =
      '<button data-action="halve" ' +
      (state.list.slice(start(), end()).some((c) => !Number.isInteger(c.beats)) ? 'disabled' : '') +
      '>½×</button><button data-action="double">2×</button><button class="primary" data-action="range">Play selection</button>';
  } else if (!c) {
    hint.innerHTML = idleHint();
    voice.innerHTML = icon('piano') + 'Grand piano';
  } else {
    hint.innerHTML =
      '<strong class="symbol">' + label(c) + '</strong><span>' + notes(c).join(' · ') + '</span>';
    voice.innerHTML =
      button('rootWheel', 'scale', 'Change root') +
      '<button data-action="bass">Bass ' +
      notes(c)[c.inv] +
      icon('down') +
      '</button>' +
      button('hearAll', 'listen', 'Hear in context') +
      (preview
        ? '<button class="primary" data-action="commit">' + icon('check') + action + '</button>'
        : '<button class="primary" data-action="exit">Continue ' + icon('arrow') + '</button>');
  }
}
function choose(c, forcePreview = false) {
  if (!forcePreview && same(c, preview)) return commit();
  const size = preview?.beats ?? (gap() ? nextBeats : total(state.list.slice(start(), end())));
  preview = { ...chord(key(), c.r, c.q, size), inv: c.inv };
  audition(preview);
  renderFocus();
}
function commit() {
  if (!preview) return;
  const i = start(),
    n = length(),
    c = preview;
  const source = ($('#grid .tile[aria-pressed=true] .orb') ?? $('#hint')).getBoundingClientRect();
  tab = 'next';
  limit = 48;
  $('#choices').scrollTop = 0;
  change(
    (s) => {
      s.list.splice(i, n, c);
      if (i === s.list.length - 1 && !n) s.key = c.k;
    },
    n || i < state.list.length ? i : i + 1,
    n || i < state.list.length ? i : null,
  );
  const target = all('.listen')[i];
  lockMotion(source, target);
}
function select(i, j = i, listen = true) {
  halt();
  closePopup();
  point(i, j);
  render();
  if (j !== null && listen) audition(state.list[i]);
}
function adjust(field, value) {
  if (preview) {
    preview = { ...preview, [field]: value };
    renderFocus();
    if (field === 'inv') audition(preview);
  } else if (gap()) {
    nextBeats = value;
    renderFocus();
  } else {
    change((s) => {
      for (const c of s.list.slice(start(), end()))
        c[field] = field === 'inv' ? Math.min(value, notes(c).length - 1) : value;
    });
    if (field === 'inv') audition(state.list[start()]);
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
        for (const ch of s.list.slice(i, j)) ch.beats *= action === 'double' ? 2 : 0.5;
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
      const half = Math.floor(c.beats) / 2;
      change(
        (s) => s.list.splice(i, 1, { ...c, beats: half }, { ...c, beats: c.beats - half }),
        i + 1,
        i + 1,
      );
      break;
    }
    case 'before':
      select(i, null);
      break;
    case 'after':
      select(j, null);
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
      adjust('beats', Math.max(0.5, (c?.beats ?? nextBeats) - 1));
      break;
    case 'longer':
      adjust('beats', (c?.beats ?? nextBeats) + 1);
      break;
    case 'duration':
      durationMenu(el);
      break;
    case 'bass':
      picker(
        el,
        'Bass note',
        range(notes(c).length),
        c.inv,
        (j) => notes(c)[j] + ' · ' + ord[j],
        (v) => adjust('inv', +v),
      );
      break;
    case 'rootWheel':
      popup(
        el,
        'Change root',
        '<div id="wheel" style="--tone:' + color(c) + '">' + circle(c, key()) + '</div>',
        (b) => {
          const r = +b.dataset.pitch;
          closePopup();
          choose({ ...c, r }, true);
        },
      );
      break;
    case 'hearAll':
      transport(0, 0, true);
      break;
    case 'commit':
      commit();
      break;
  }
}
$('#context').onclick = (e) => execute(e.target.closest('button')?.dataset.action);
$('#inspector').onclick = (e) => {
  const el = e.target.closest('[data-action]');
  if (el) execute(el.dataset.action, el);
};
$('#reset').onclick = () => {
  halt();
  preview = null;
  renderFocus();
};
const grid = $('#grid');
let sweep = null,
  hovered = null;
grid.onpointerdown = (e) => {
  const el = e.target.closest('.tile');
  if (tab !== 'next' || !el || e.button !== 0) return;
  const index = +el.dataset.n;
  sweep = { x: e.clientX, y: e.clientY, index, moved: false };
  grid.setPointerCapture(e.pointerId);
};
grid.onpointermove = (e) => {
  const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('.tile');
  if (!sweep) {
    if (el !== hovered) {
      hovered = el;
      light(el);
    }
    return;
  }
  if (Math.hypot(e.clientX - sweep.x, e.clientY - sweep.y) < 8 && !sweep.moved) return;
  if (!sweep.moved || (el && +el.dataset.n !== sweep.index)) {
    sweep.moved = true;
    if (el) sweep.index = +el.dataset.n;
    choose(candidates[sweep.index], true);
  }
  $('#origin').classList.toggle('drop', e.clientX < grid.getBoundingClientRect().left);
};
grid.onpointerleave = () => {
  hovered = null;
  light();
};
grid.onfocusin = (e) => light(e.target.closest('.tile'));
grid.onfocusout = () => light();
grid.onkeydown = (e) => {
  const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  const tile = e.target.closest('.tile');
  if (!tile || !dir) return;
  e.stopPropagation();
  e.preventDefault();
  const origin = tile.getBoundingClientRect();
  let best,
    score = Infinity;
  for (const el of all('.tile')) {
    if (el === tile) continue;
    const box = el.getBoundingClientRect();
    const dx = box.x - origin.x + (box.width - origin.width) / 2,
      dy = box.y - origin.y + (box.height - origin.height) / 2;
    const along = dx * dir[0] + dy * dir[1],
      across = Math.abs(dx * dir[1] - dy * dir[0]);
    if (along > 1 && along + 2 * across < score) {
      score = along + 2 * across;
      best = el;
    }
  }
  best?.focus();
};
grid.onpointercancel = () => {
  sweep = null;
  $('#origin').classList.remove('drop');
};
grid.onpointerup = (e) => {
  if (!sweep) return;
  const { index, moved } = sweep;
  sweep = null;
  $('#origin').classList.remove('drop');
  if (moved) {
    const bounds = $('#origin').getBoundingClientRect();
    if (
      e.clientX >= bounds.left &&
      e.clientX <= bounds.right &&
      e.clientY >= bounds.top &&
      e.clientY <= bounds.bottom
    )
      commit();
  } else choose(candidates[index]);
};
grid.onclick = (e) => {
  const el = e.target.closest('.tile');
  if (!el || (tab === 'next' && e.detail !== 0)) return;
  const i = +el.dataset.n;
  choose(candidates[i]);
  if (!e.detail) (all('.tile')[i] ?? $('.tile'))?.focus({ preventScroll: true });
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
  picker(
    el,
    'Length in beats',
    [0.5, 1, 1.5, 2, 3, 4, 5, 6, 7, 8, 12, 16],
    current()?.beats ?? nextBeats,
    beats,
    (v) => adjust('beats', +v),
  );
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
  const el = all('.clip')[i].querySelector(part);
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
      (length() > 1 ? 'Beats per chord' : 'Beats') +
      '</small><div class="row switches">' +
      switches([1, 2, 3, 4, 6, 8], c.beats, (n) => (n === 0.5 ? '½' : n), 'length') +
      '</div>' +
      '<div class="ops">' +
      op('before', 'before', 'Insert before') +
      op('after', 'after', 'Insert after') +
      op('repeat', 'duplicate', 'Duplicate') +
      op('split', 'cut', 'Split', length() > 1 || c.beats < 1) +
      op('from', 'play', 'Play from here') +
      op('delete', 'trash', 'Remove') +
      '</div>',
    (b) => {
      closePopup();
      if (b.hasAttribute('data-bass')) adjust('inv', +b.dataset.bass);
      else if (b.hasAttribute('data-length')) adjust('beats', +b.dataset.length);
      else execute(b.dataset.action);
    },
  );
}

let dragged = false;
$('#track').onclick = (e) => {
  if (dragged) return;
  const el = e.target.closest('.clip');
  if (!el) return;
  const i = +el.dataset.i;
  if (e.target.closest('.splice')) {
    select(i, null);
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
  const el = e.target.closest('.clip');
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
  const el = e.target.closest('.clip');
  if (!el || e.target.closest('.menu,.duration,.ruler,.splice')) return;
  const i = +el.dataset.i;
  if (e.target.closest('.resize')) {
    const original = state.list[i].beats;
    let size = original;
    const unit = 28;
    drag(
      e.target.closest('.resize'),
      e,
      (_, dx) => {
        size = Math.max(0.5, original + Math.round(dx / unit));
        el.style.setProperty('--length', Math.min(12, size));
        el.querySelector('.duration').textContent = beats(size);
      },
      () => {
        if (size !== original) change((s) => (s.list[i].beats = size), i, i);
      },
    );
    return;
  }
  const nodes = all('.clip');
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
$('#undo').onclick = () => historyStep(past, future);
$('#redo').onclick = () => historyStep(future, past);
$('#clear').onclick = () => {
  tab = 'next';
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
  <p><b>Build by ear</b> · Start on the right. Click once to hear a chord and again to lock it on the left. Hold and sweep between choices to compare them. Drag one to the left to lock it in. Use the bass menu for inversions and the headphones to hear a change in context.</p>
  <p><b>Arrange</b> · Drag a chord to move it or the grip beside its beat count to change its length. Click a locked chord to find replacements. Continue returns to the end. Use its ••• menu or right-click to insert, split or duplicate. Click a chord number to play from there.</p>
  <p><b>Shape a phrase</b> · Shift-click to select a range. Audition, duplicate, move, transpose or stretch the entire phrase. Halving requires whole beats. Escape returns to the end. Space controls playback. Drag the tempo up or down.</p>
  <p><b>Shortcuts</b> · Arrow keys select chords. Shift extends the selection. Alt + arrows move it. Delete removes it. Ctrl or ⌘ with D duplicates, Z undoes, Shift + Z redoes. Press / to search.</p>
  <p>Suggestions use style, neighboring chords, key and phrase position. Roman numerals refer to the major scale. Use Resume on the empty canvas to reopen the last progression saved in this browser.</p>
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
  if (e.pointerType === 'touch' || !el || el.matches('.listen,.pitch,.tile') || anchor || $('#modal').open)
    return;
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
