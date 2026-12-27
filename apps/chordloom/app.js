import { splitLines, analyze } from './lines.js';
import { landscape, voiceTrace, transition } from './landscape.js';
import { lockMotion } from './flow.js';
import {
  shapes,
  families,
  styles,
  moods,
  describe,
  moodFor,
  familiesOfMoves,
  tones,
  lengths,
  position,
  mod,
  rootName,
  keyName,
  notes,
  chord,
  chordOptions,
  withQuality,
  symbol,
  roman,
  inKey,
  suggest,
  suggestKey,
} from './harmony.js';
import { icon, color, label, glyph, circle } from './graphics.js';
import {
  play,
  stop,
  midi,
  setTempo,
  setVolume,
  instruments,
  patterns,
  patternForStyle,
  patternFeel,
  patternGroup,
} from './sound.js';
import { askClaude } from './coach.js';

const $ = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const storage = 'chordloom:session';
const initial = {
  list: [],
  key: 0,
  style: 'Neo soul',
  pattern: 'Neo-soul',
  instrument: 'piano',
  mood: 'Any mood',
  bars: 4,
  bpm: 96,
  meter: 4,
  loop: true,
};
let state = initial,
  savedWork = null,
  nextBeats = initial.meter;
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
    savedWork = {
      ...saved,
      pattern: Object.hasOwn(patterns, saved.pattern) ? saved.pattern : patternForStyle(saved.style),
      instrument: Object.hasOwn(instruments, saved.instrument) ? saved.instrument : 'piano',
      mood: Object.hasOwn(moods, saved.mood) ? saved.mood : initial.mood,
      bars: lengths.includes(saved.bars) ? saved.bars : initial.bars,
    };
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
let lens = 'guided';
let tab = 'next',
  root = '',
  family = '',
  limit = 48,
  candidates = [],
  preview = null,
  previewSide = 'solo',
  previewFollowsMeter = false;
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
// A gap inserts. A selection patches the clicked chord, even at either end.
const branch = () => extent ?? cursor;
const span = () => (gap() ? 0 : 1);
const appending = () => gap() && cursor === state.list.length;
const focusIndex = () => extent;
const origin = () => state.list[branch() - 1];
const destination = () => (span() ? state.list[branch()] : null);
const phrase = () =>
  position(
    state.list,
    branch(),
    state.meter,
    state.bars,
    preview?.beats ?? destination()?.beats ?? nextBeats,
  );
function following() {
  const plan = phrase();
  return state.list[branch() + span()] ?? (state.loop && plan.left === plan.duration ? plan.home : null);
}
const commitName = () => (span() ? 'Replace' : branch() < state.list.length ? 'Insert' : 'Lock in');
const branchKey = () => destination()?.k ?? pendingKey;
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
function change(transform, i = cursor, j = extent, k, trial = null) {
  halt();
  closePopup();
  past.push(snapshot());
  if (past.length > 100) past.shift();
  future.length = 0;
  state = structuredClone(state);
  transform(state);
  point(i, j, k);
  preview = trial;
  store();
  render();
}
function historyStep(from, to) {
  if (!from.length) return;
  halt();
  closePopup();
  to.push(snapshot());
  const old = from.pop();
  state = {
    ...old.state,
    bpm: state.bpm,
    meter: state.meter,
    loop: state.loop,
    pattern: state.pattern,
    instrument: state.instrument,
  };
  point(old.cursor, old.extent, old.pendingKey);
  store();
  render();
}
function halt() {
  stop();
  if (playing && preview) drawMap(preview, true);
  for (const b of all('#compare button')) b.ariaPressed = false;
  playing = false;
  playingIndex = -1;
  $('#play').innerHTML = icon('play');
  $('#play').ariaLabel = 'Play progression';
  $('.playing')?.classList.remove('playing');
  $('.sounding')?.classList.remove('sounding');
}
function audioFailure() {
  halt();
  notify('Audio unavailable. Check your output and connection.');
}
function audition(c) {
  halt();
  play([c], { preview: true, instrument: state.instrument }).catch(audioFailure);
}
function proposed() {
  const list = state.list.slice();
  if (preview) list.splice(branch(), span(), preview);
  return list;
}
function showNote(index, p) {
  if (playingIndex !== index || !$('.playing')) {
    $('.playing')?.classList.remove('playing');
    $('.sounding')?.classList.remove('sounding');
    playingIndex = index;
    const el =
      index === -1 ? ($('.tile[aria-pressed=true]') ?? $('#voice')) : $('.clip[data-i="' + index + '"]');
    el.classList.add('playing');
    if (index !== -1) reveal(el);
    const link = index === -1 ? $('#map [data-trial]') : $('#map [data-jump="' + index + '"]');
    link?.classList.add('sounding');
    reveal(link);
  }
  $('.playing').style.setProperty('--progress', p * 100 + '%');
}
function transport(from = 0, until = state.list.length, context = false, once = false) {
  halt();
  const list = context ? proposed() : state.list.slice(from, until);
  if (!list.length) return;
  playing = true;
  drawMap(context ? preview : null);
  if (preview) $(context ? '#alternate' : '#original').ariaPressed = true;
  $('#play').innerHTML = icon('stop');
  $('#play').ariaLabel = 'Stop playback';
  const path = state.list.map((c, i) => i);
  if (context && preview) path.splice(branch(), span(), -1);
  play(list, {
    ...state,
    offset: total(state.list.slice(0, from)),
    loop: !once && state.loop,
    done: halt,
    tick: (i, p) => showNote(path[i + from], p),
  }).catch(audioFailure);
}
function setBpm(n) {
  state.bpm = Math.round(Math.max(30, Math.min(260, n || state.bpm)));
  $('#tempo b').textContent = state.bpm;
  if ($('#bpm')) $('#bpm').value = state.bpm;
  store();
  if (playing) setTempo(state.bpm);
}
function volume(n) {
  $('#volume').value = n;
  $('#volume').style.setProperty('--v', n + '%');
  setVolume(n / 100);
  $('#mute').innerHTML = icon(n ? 'volume' : 'mute');
  $('#mute').ariaLabel = n ? 'Mute' : 'Unmute';
  if (n) lastVolume = n;
}

function render() {
  $('#tempo b').textContent = state.bpm;
  $('#introMeter b').textContent = $('#meter').textContent = state.meter + '/4';
  $('#introMeter').ariaLabel = 'Time signature ' + state.meter + '/4';
  $('#loop').ariaPressed = state.loop;
  $('#style b').textContent = state.style;
  $('#style').ariaLabel = 'Chord style · ' + state.style;
  const soundIcon = state.instrument === 'piano' ? 'piano' : 'guitar';
  $('#pattern .patIcon').innerHTML = icon(soundIcon);
  $('#pattern b').textContent = state.pattern;
  $('#pattern').ariaLabel =
    'Play pattern · ' +
    instruments[state.instrument].name +
    ' · ' +
    state.pattern +
    ' (' +
    patternFeel(state.pattern) +
    ')';
  $('#return b').textContent = state.bars + (state.bars === 1 ? ' bar' : ' bars') + ' / line';
  $('#introKey b').textContent = $('#key b').textContent = keyName(key());
  $('#count').textContent =
    state.list.length + ' chord' + (state.list.length === 1 ? '' : 's') + ' · ' + beats(total(state.list));
  $('#resume').hidden = !!state.list.length || !savedWork;
  if (!$('#resume').hidden) $('#resume').textContent = 'Resume · ' + savedWork.list.length;
  $('.overview').hidden = !state.list.length;
  $('#undo').disabled = !past.length;
  $('#redo').disabled = !future.length;
  for (const id of ['play', 'start', 'export', 'clear', 'askClaude'])
    $('#' + id).disabled = !state.list.length;
  drawLane();
  renderGrid();
  renderFocus();
  renderKeyHint();
  reveal(activeSlot());
  drawBridge();
}
function reveal(el) {
  if (!el || !el.offsetWidth) return;
  const track = el.closest('.linePath,#map');
  if (!track) return;
  const row = el.closest('.scoreLine,.nextLine');
  if (row) {
    const panel = $('#track'),
      bounds = panel.getBoundingClientRect(),
      rect = row.getBoundingClientRect();
    if (rect.top < bounds.top) panel.scrollTop += rect.top - bounds.top;
    else if (rect.bottom > bounds.bottom) panel.scrollTop += rect.bottom - bounds.bottom;
  }
  const box = el.getBoundingClientRect(),
    view = track.getBoundingClientRect();
  if (box.left < view.left) track.scrollLeft += box.left - view.left - 2;
  else if (box.right > view.right) track.scrollLeft += box.right - view.right + 2;
}
function clip(c, i, part, flag) {
  const focus = i === focusIndex();
  const chosen = !gap() && i >= start() && i < end();
  const changed = c.k !== (state.list[i - 1]?.k ?? state.key);
  const badge =
    flag === 'warn'
      ? '<span class="flag warn" aria-label="Check this chord">' + icon('warning') + '</span>'
      : flag === 'note'
        ? '<span class="flag note" aria-label="Uses notes outside the key">' + icon('info') + '</span>'
        : '';
  return `<div class="clip ${chosen ? 'selected' : ''} ${focus ? 'focus' : ''}" data-i="${i}" style="--tone:${color(c)};--length:${Math.min(12, c.beats)}">
    <div class="row meta">${badge}<button class="ruler" aria-label="Play from chord ${i + 1}">${String(i + 1).padStart(2, '0')}</button>
      <button class="menu" aria-label="Edit chord ${i + 1}">${icon('more')}</button></div>
    <button class="listen" aria-pressed="${chosen}" aria-label="Hear and edit ${symbol(c)}" aria-description="Drag up or down to change inversion, left or right to move">
      <small>${roman(c)}</small><strong class="symbol">${label(c)}</strong>
      <span>${changed ? keyName(c.k) : notes(c).join(' ')}</span>
    </button>
    <div class="row timing"><button class="duration" aria-label="Change length of ${symbol(c)}">${part.continues ? beats(part.duration) + ' +' : beats(c.beats)}</button>
    <button class="resize" aria-label="Drag to change beats">${icon('grip')}</button></div>
    <button class="splice" aria-label="Insert before ${symbol(c)}">${icon('add')}</button></div>`;
}
function drawMap(trial = preview, scroll = false, at = branch(), n = span(), showLabel = true) {
  const map = $('#map');
  const replaced = n ? state.list[at] : null;
  const seq = state.list.map((c, i) => ({ c, i }));
  if (trial) seq.splice(at, n, { c: trial, i: n ? at : null, trial: true });
  const widths = seq.map(({ c, trial }) =>
    Math.max(
      58,
      Math.min(136, 22 * c.beats),
      trial && showLabel
        ? 18 + symbol(c).length * 7.5 + (replaced ? symbol(replaced).length * 7.5 + 18 : 0)
        : 0,
    ),
  );
  const row = seq
    .map(({ c, i, trial }, j) => {
      const orig = trial && showLabel && replaced ? '<s>' + symbol(replaced) + '</s>' : '';
      const jump =
        i === null
          ? 'disabled'
          : 'data-jump="' + i + '" aria-label="Chord ' + (i + 1) + ' · ' + symbol(c) + '"';
      const extra = trial ? 'data-trial' : i === at && n ? 'data-next' : '';
      return (
        '<button ' +
        jump +
        ' ' +
        extra +
        ' aria-pressed="' +
        (i !== null && i === focusIndex()) +
        '" style="--tone:' +
        color(c) +
        ';width:' +
        widths[j] +
        'px">' +
        (trial && showLabel ? orig + symbol(c) : '') +
        '</button>'
      );
    })
    .join('');
  map.innerHTML =
    '<div class="sequence">' +
    voiceTrace(state.list, widths, trial, at, n) +
    '<div class="row">' +
    row +
    '</div></div>';
  if (scroll) {
    reveal(
      appending() ? map.querySelector('[data-jump]:last-child') : map.querySelector('[aria-pressed=true]'),
    );
    reveal(map.querySelector('[data-trial],[data-next]'));
  }
}
let score = [],
  reportTimer;
function lineHtml(line, capacity) {
  const full = line.used === capacity;
  const report = full ? analyze(line, state.list, state.loop, state.meter, state.style) : null;
  line.report = report;
  const warnings = report?.warnings ?? [];
  const outOfKey = report?.outOfKey ?? [];
  const badge = full
    ? '<button class="lineBadge ' +
      (warnings.length ? 'warn' : '') +
      '" data-report="' +
      line.index +
      '">' +
      (warnings.length ? '<b>' + icon('warning') + ' ' + warnings.length + '</b>' : icon('check')) +
      (outOfKey.length ? '<span class="outCount">' + icon('info') + ' ' + outOfKey.length + '</span>' : '') +
      report.label +
      icon('help') +
      '</button>'
    : '<span>' + beats(line.used) + ' / ' + capacity + '</span>';
  const path = line.parts
    .map((part) => {
      const { index, c, duration, carry } = part;
      if (carry)
        return (
          '<button class="tie" data-tie="' +
          index +
          '" style="--tone:' +
          color(c) +
          '"><b>' +
          symbol(c) +
          '</b><small>Held · ' +
          beats(duration) +
          '</small></button>'
        );
      const insert =
        gap() && index === cursor
          ? '<button class="slot" id="insertSlot" aria-pressed="true" aria-label="Insert chord here"></button>'
          : '';
      const flag = warnings.some((w) => w.index === index)
        ? 'warn'
        : outOfKey.some((n) => n.index === index)
          ? 'note'
          : null;
      return insert + clip(c, index, part, flag);
    })
    .join('');
  return (
    '<section class="scoreLine ' +
    (full ? 'complete' : '') +
    '" data-line="' +
    line.index +
    '"><div class="lineHead"><b>Line ' +
    String(line.index + 1).padStart(2, '0') +
    '</b><span class="rule"></span>' +
    badge +
    '</div><div class="linePath">' +
    path +
    '</div></section>'
  );
}
function rekey(newKey, indices = null, fromKey = branchKey()) {
  change(
    (s) => {
      if (indices) {
        for (const i of indices) if (s.list[i]) s.list[i].k = newKey;
        if (indices.includes(s.list.length - 1)) s.key = newKey;
      } else {
        for (const c of s.list) if (c.k === fromKey) c.k = newKey;
        if (s.key === fromKey) s.key = newKey;
      }
    },
    cursor,
    extent,
    pendingKey === fromKey ? newKey : pendingKey,
  );
  notify('Key set to ' + keyName(newKey));
}
function activeKeySuggestion() {
  if (!state.list.length) return null;
  const k = branchKey();
  const matching = state.list.map((c, i) => (c.k === k ? i : -1)).filter((i) => i >= 0);
  if (matching.length) {
    const whole = suggestKey(
      matching.map((i) => state.list[i]),
      k,
      state.style,
    );
    if (whole) return { ...whole, indices: null };
  }
  if (score.length > 1) {
    const lineIndex = Math.min(score.length - 1, Math.floor(phrase().elapsed / phrase().cycle));
    const lineIndices = score[lineIndex].parts
      .filter((p) => !p.carry && p.c.k === k)
      .map((p) => p.index);
    if (lineIndices.length && lineIndices.length < matching.length) {
      const local = suggestKey(
        lineIndices.map((i) => state.list[i]),
        k,
        state.style,
      );
      if (local) return { ...local, indices: lineIndices, lineIndex };
    }
  }
  return null;
}
function renderKeyHint() {
  const el = $('#keyHint');
  const suggestion = activeKeySuggestion();
  el.hidden = !suggestion;
  if (!suggestion) {
    el.innerHTML = '';
    return;
  }
  const scope = suggestion.indices ? ' for line ' + (suggestion.lineIndex + 1) : '';
  const buttons = suggestion.keys
    .map(
      (k, i) =>
        '<button data-switch-key="' +
        k +
        '" data-from-key="' +
        suggestion.from +
        '"' +
        (suggestion.indices ? ' data-switch-line="' + suggestion.lineIndex + '"' : '') +
        '>' +
        (i === 0 ? 'Use ' : 'or ') +
        keyName(k) +
        '</button>',
    )
    .join('');
  el.innerHTML = '<span>' + suggestion.lead + scope + ' ·</span>' + buttons;
}
function handleKeySwitch(b) {
  const newKey = +b.dataset.switchKey;
  const fromKey = b.hasAttribute('data-from-key') ? +b.dataset.fromKey : branchKey();
  if (b.hasAttribute('data-switch-line')) {
    const line = score[+b.dataset.switchLine];
    const indices = line ? [...new Set(line.parts.filter((p) => !p.carry).map((p) => p.index))] : null;
    rekey(newKey, indices, fromKey);
  } else {
    rekey(newKey, null, fromKey);
  }
}
$('#keyHint').onclick = (e) => {
  const b = e.target.closest('[data-switch-key]');
  if (b) handleKeySwitch(b);
};
function reportContent(line, compact = false) {
  const { summary, warnings, outOfKey, changes, keyHint } = line.report;
  const path = line.parts.map((part) => symbol(part.c)).join(' → ');
  const visibleWarn = compact ? warnings.slice(0, 2) : warnings;
  const outLimit = compact ? (visibleWarn.length ? 1 : 2) : outOfKey.length;
  const visibleOut = outOfKey.slice(0, outLimit);
  const keyBlock = keyHint
    ? '<div class="keyNote"><span>' +
      keyHint.detail +
      '.</span>' +
      (compact
        ? ''
        : '<div class="row">' +
          keyHint.keys
            .map(
              (k) =>
                '<button data-switch-key="' +
                k +
                '" data-from-key="' +
                keyHint.from +
                '" data-switch-line="' +
                line.index +
                '">Switch to ' +
                keyName(k) +
                '</button>',
            )
            .join('') +
          '</div>') +
      '</div>'
    : '';
  const outsideBlock = visibleOut.length
    ? (compact ? '' : '<small class="outsideHead">Out of key · chromatic color</small>') +
      visibleOut.map((n) => '<p class="outside">' + icon('info') + n.text + '</p>').join('') +
      (visibleOut.length < outOfKey.length
        ? '<p class="outsideMore">Click the line label for all ' + outOfKey.length + ' out-of-key chords.</p>'
        : '')
    : '';
  return (
    '<div class="analysis"><b>' +
    path +
    '</b><p>' +
    summary +
    '</p>' +
    changes.map((text) => '<p>' + text + '</p>').join('') +
    keyBlock +
    visibleWarn.map((w) => '<p class="warning">' + icon('warning') + w.text + '</p>').join('') +
    (visibleWarn.length < warnings.length
      ? '<p>Click the line label for all ' + warnings.length + ' warnings.</p>'
      : '') +
    outsideBlock +
    '</div>'
  );
}
const report = $('#report');
const dock = window.matchMedia('(max-width: 680px), (hover: none)');
function hideReport() {
  clearTimeout(reportTimer);
  report.hidden = true;
}
function showInfo(el, content, tone = 'var(--gold)') {
  if (!el?.isConnected || anchor || $('#modal').open) return;
  clearTimeout(reportTimer);
  report.setAttribute('role', dock.matches ? 'region' : 'tooltip');
  report.style.setProperty('--tone', tone);
  report.innerHTML = (dock.matches ? button('dismiss', 'x', 'Close details') : '') + content;
  report.hidden = false;
  report.scrollTop = 0;
  report.classList.remove('high');
  if (dock.matches) {
    // Keep the page still and the tapped chord uncovered, so a second tap lands on it.
    const target = el.getBoundingClientRect();
    const covered = target.bottom + 12 > report.getBoundingClientRect().top;
    report.classList.toggle('high', covered && target.top > report.offsetHeight + 20);
    return;
  }
  const box = el.getBoundingClientRect();
  const w = report.offsetWidth;
  const h = report.offsetHeight;
  const above = box.top - h - 14;
  const below = box.bottom + (el.matches('.cloud .tile') && lens === 'guided' ? 35 : 14);
  const y = above >= 8 && (below + h + 8 > innerHeight || box.top < innerHeight / 2) ? above : below;
  const x = box.left + (box.width - w) / 2;
  report.style.left = Math.max(8, Math.min(x, innerWidth - w - 8)) + 'px';
  report.style.top = Math.max(8, Math.min(y, innerHeight - h - 8)) + 'px';
}
report.onclick = (e) => {
  const sw = e.target.closest('[data-switch-key]');
  if (sw) return handleKeySwitch(sw);
  if (e.target.closest('.dockLock')) return commit();
  if (e.target.closest('button')) hideReport();
};
function infoHeading(c, title) {
  return `<div class="infoHead"><strong class="symbol">${label(c)}</strong>
    <div><b>${title}</b><small>${roman(c)} · ${keyName(c.k)} · ${notes(c).join(' ')}</small></div></div>`;
}
function chordInfo(el, i) {
  const c = state.list[i],
    prev = state.list[i - 1];
  const next = state.list[i + 1] ?? (state.loop && state.list.length > 1 ? state.list[0] : null);
  const plan = position(state.list, i, state.meter, state.bars, c.beats);
  const line = score[Math.floor(plan.elapsed / plan.cycle)];
  const chordWarnings = line?.report?.warnings.filter((w) => w.index === i) ?? [];
  const chordOutside = line?.report?.outOfKey.filter((n) => n.index === i) ?? [];
  const reason = describe(c, prev, next, plan, state.style);
  const before = prev && tones(prev);
  const pitches = tones(c);
  const shared = prev && notes(c).filter((_, j) => before.includes(pitches[j]));
  const link = shared?.length
    ? symbol(prev) + ' shares ' + shared.join(', ') + ' with ' + symbol(c) + '.'
    : '';
  const where = 'Chord ' + (i + 1) + ' · Bar ' + plan.bar + ' · ' + beats(c.beats);
  const details =
    chordWarnings.map((w) => '<p class="warning">' + icon('warning') + w.text + '</p>').join('') +
    chordOutside.map((n) => '<p class="outside">' + icon('info') + n.text + '</p>').join('') +
    (!chordWarnings.length && !chordOutside.length && link ? '<p>' + link + '</p>' : '');
  showInfo(
    el,
    infoHeading(c, where) +
      '<p>' +
      reason.why +
      '</p>' +
      details +
      '<div class="infoFoot"><span>↕ Invert</span><span>↔ Move</span><span>••• Edit</span></div>',
    color(c),
  );
}
function choiceInfo(el, item) {
  const c = same(item, preview) ? preview : item;
  const from = origin(),
    to = following(),
    old = destination();
  const reason = item.why ? item : describe(c, from, to, phrase(), state.style);
  const mood = item.mood ?? moodFor(c, from);
  const route = [from, c, to]
    .filter(Boolean)
    .map((ch) => (ch === c ? '<b>' + symbol(ch) + '</b>' : symbol(ch)))
    .join(' → ');
  const group = item.ending ? 'Ending' : familiesOfMoves[item.group];
  const title = [same(c, preview) ? 'Draft' : group, reason.hint].filter(Boolean).join(' · ');
  const detail = lens !== 'guided' && tab === 'next' ? transition(from, c, to, old) : '';
  showInfo(
    el,
    (dock.matches && c === preview
      ? '<button class="primary dockLock" aria-label="' +
        commitName() +
        ' ' +
        symbol(c) +
        '">' +
        commitName() +
        '</button>'
      : '') +
      infoHeading(c, title) +
      '<p>' +
      reason.why +
      '</p>' +
      (detail ? '<small>' + detail + '</small>' : '') +
      '<div class="infoFoot"><span>' +
      (old ? 'In place of ' + symbol(old) + ' · ' : '') +
      route +
      '</span>' +
      (mood ? moodLabel(mood) : '') +
      '</div>',
    color(c),
  );
}
function lineInfo(row, compact) {
  const line = score[+row.dataset.line];
  showInfo(
    row,
    '<strong>Line ' +
      (line.index + 1) +
      ' · ' +
      line.report.label +
      '</strong>' +
      reportContent(line, compact),
  );
}
// Only the part under the pointer owns the popover. Chords take priority over their line.
const infoTarget = (node) => node?.closest?.('.tile,.slot.draft,.listen,.tie,.lineHead,.scoreLine.complete');
function inspect(el) {
  if (!el?.isConnected || dragged || sweep) return;
  if (el.matches('.tile')) choiceInfo(el, candidates[+el.dataset.n]);
  else if (preview && (el.matches('.slot.draft') || el.querySelector('.patch')))
    choiceInfo(el, candidates.find((c) => same(c, preview)) ?? preview);
  else if (el.matches('.listen,.tie')) chordInfo(el, +(el.dataset.tie ?? el.closest('.clip').dataset.i));
  else if (el.closest('.complete')) lineInfo(el.closest('.complete'), true);
}
document.addEventListener('pointerover', (e) => {
  if (dock.matches || e.pointerType === 'touch') return;
  const el = infoTarget(e.target);
  if (!el || el === infoTarget(e.relatedTarget)) return;
  hideReport();
  if (el.matches('.scoreLine') && e.target.closest('.clip')) return;
  reportTimer = setTimeout(() => inspect(el), el.matches('.tile,.slot,.listen,.tie') ? 160 : 340);
});
document.addEventListener('pointerout', (e) => {
  if (!dock.matches && infoTarget(e.target) !== infoTarget(e.relatedTarget)) hideReport();
});
document.addEventListener('focusin', (e) => {
  if (!dock.matches && e.target.matches(':focus-visible')) inspect(infoTarget(e.target));
});
document.addEventListener('focusout', () => {
  if (!dock.matches) hideReport();
});
document.addEventListener('pointerdown', () => {
  if (!dock.matches) hideReport();
});
document.addEventListener(
  'click',
  (e) => {
    if (dock.matches && !e.target.closest('#report,#canvas')) hideReport();
  },
  true,
);
document.addEventListener('keydown', hideReport);
window.addEventListener('resize', hideReport);
function drawBridge() {
  const bridge = $('#bridge'),
    source = gap() ? activeSlot() : $('.clip.focus .listen');
  bridge.innerHTML = '';
  if (!state.list.length || !source || $('#fork').hidden || innerWidth <= 680) return;
  const box = $('#origin').getBoundingClientRect(),
    target = source.getBoundingClientRect();
  const x = target.right - box.left + 3,
    y = target.top - box.top + target.height / 2,
    w = box.width,
    h = box.height;
  if (y < 0 || y > h || x > w) return;
  const bend = activeSlot().nextElementSibling ? target.height / 2 + 18 : 0;
  bridge.innerHTML =
    '<path d="M' +
    x +
    ' ' +
    y +
    ' Q' +
    (x + 18) +
    ' ' +
    (y + bend) +
    ' ' +
    (x + w - 15) / 2 +
    ' ' +
    (y + bend) +
    ' T' +
    (w - 14) +
    ' ' +
    (y + bend) +
    ' Q' +
    w +
    ' ' +
    (y + bend) +
    ' ' +
    w +
    ' ' +
    h / 2 +
    '"/>';
}
$('#track').addEventListener(
  'scroll',
  () => {
    drawBridge();
    if (!dock.matches) hideReport();
  },
  true,
);
// Placeholders are view-only. They never enter the score, timing, or exports.
const appendSlot = $('#appendSlot');
const activeSlot = () => (gap() ? (appending() ? appendSlot : $('#insertSlot')) : $('.clip.focus'));
function addAtEnd() {
  select(state.list.length, null);
  appendSlot.focus({ preventScroll: true });
}
appendSlot.onclick = $('#jumpEnd').onclick = addAtEnd;
// Keep the end reachable when another line or a dense row scrolls it out of view.
new IntersectionObserver(
  ([entry]) => {
    $('#jumpEnd').hidden = !state.list.length || entry.intersectionRatio >= 0.9;
  },
  { root: $('#track'), threshold: 0.9 },
).observe(appendSlot);
function renderDraft() {
  const currentSlot = activeSlot();
  for (const slot of all('.slot')) {
    const active = slot === currentSlot;
    const draft = active && preview;
    slot.ariaPressed = active;
    slot.classList.toggle('draft', !!draft);
    slot.innerHTML = draft
      ? draftSymbol(draft)
      : icon('add') + '<span>' + (slot === appendSlot ? 'Next' : 'Insert') + '</span>';
    slot.ariaLabel = draft
      ? 'Clear draft ' + symbol(draft)
      : slot === appendSlot
        ? 'Add a chord at the end'
        : 'Insert chord here';
  }
  const target = $('.clip.focus .listen');
  if (target) {
    target.querySelector('.patch')?.remove();
    if (preview)
      target.insertAdjacentHTML('beforeend', '<span class="patch">' + draftSymbol(preview) + '</span>');
  }
}
function draftSymbol(c) {
  return '<strong class="symbol">' + label(c) + '</strong><span class="draftTag">Draft</span>';
}
function drawLane() {
  const empty = !state.list.length;
  $('#intro').hidden = !empty;

  $('#track').hidden = empty;
  hideReport();
  const capacity = state.meter * state.bars;
  score = splitLines(state.list, capacity);
  $('#lane').innerHTML = score.map((line) => lineHtml(line, capacity)).join('');
  if (empty) $('#intro').prepend(appendSlot);
  else {
    const lane = $('#lane');
    if (score.at(-1).used === capacity) {
      lane.insertAdjacentHTML(
        'beforeend',
        '<div class="nextLine"><div class="lineHead"><b>Line ' +
          String(score.length + 1).padStart(2, '0') +
          '</b><span class="rule"></span></div><div class="linePath"></div></div>',
      );
    }
    lane.lastElementChild.querySelector('.linePath').append(appendSlot);
    if ($('#insertSlot')) $('#insertSlot').onclick = () => preview && $('#reset').click();
  }
  const status = $('#context');
  status.innerHTML = '';
  if (!gap())
    status.innerHTML =
      (length() === 1 ? qualityControls(destination(), true) : '') +
      '<div class="row arrange">' +
      button('left', 'left', 'Move left', start() === 0) +
      button('right', 'right', 'Move right', end() === state.list.length) +
      button('repeat', 'duplicate', 'Duplicate') +
      button('range', 'loop', 'Play selection') +
      button('delete', 'trash', 'Delete selection') +
      '</div>';
}
$('#map').onclick = (e) => {
  const b = e.target.closest('button');
  if (b) {
    const i = +b.dataset.jump;
    select(e.shiftKey && !gap() ? cursor : i, i);
  }
};
$('#original').onclick = () => transport(0, state.list.length, false, true);
$('#alternate').onclick = () => transport(0, 0, true, true);
$('#resume').onclick = () => {
  if (!savedWork) return;
  halt();
  state = structuredClone(savedWork);
  nextBeats = state.meter;
  past.length = future.length = 0;
  point(state.list.length);
  render();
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
  hideReport();
  for (const el of all('[data-tab]')) el.ariaPressed = el.dataset.tab === tab;
  $('#filters').hidden = tab !== 'all';
  $('#root b').textContent = root === '' ? 'All roots' : rootName(+root, branchKey());
  $('#family b').textContent = family || 'All types';
  const context = state.list.slice();
  if (!span() && branch() < context.length) context.splice(branch(), 0, null);
  const k = branchKey();
  candidates =
    tab === 'next'
      ? suggest(context, branch(), k, state.style, phrase(), state.mood, preview)
      : (tab === 'key' ? inKey(k) : library(k)).map((c) => ({ ...c, hint: notes(c).join(' · ') }));
  $('#more').hidden = candidates.length <= limit;
  const cloud = tab === 'next';
  $('#palette').classList.toggle('cloud', cloud);
  if (!cloud) delete grid.dataset.lens;
  $('#fork').hidden = !cloud;
  const rejoin = $('#rejoin'),
    right = following();
  rejoin.hidden = !cloud || !right || branch() === state.list.length;
  if (!rejoin.hidden) {
    rejoin.style.setProperty('--tone', color(right));
    rejoin.innerHTML =
      '<small>' +
      (branch() + span() === state.list.length ? 'Loop to' : 'Rejoin') +
      '</small><strong class="symbol">' +
      label(right) +
      '</strong><small>' +
      roman(right) +
      '</small>';
  }
  $('#views').hidden = $('#legend').hidden = $('#advice').hidden = !cloud;
  grid.innerHTML =
    candidates
      .slice(0, limit)
      .map(
        (c, i) =>
          `<button class="tile" data-n="${i}" style="--tone:${color(c)};--rank:${i}" aria-label="${symbol(c)}, ${c.hint}">
      <span class="orb">${moodMark(c.mood)}${glyph(c)}<strong class="symbol">${label(c)}</strong><span class="degree">${roman(c)}</span></span>
      <span class="draftTag" aria-hidden="true">Draft</span><small>${c.hint}</small></button>`,
      )
      .join('') || '<p>No matching chords</p>';
  layout();
}
function layout() {
  if (tab !== 'next' || !grid.clientWidth || !grid.clientHeight) return;
  for (const el of all('[data-view]')) el.ariaPressed = el.dataset.view === lens;
  grid.dataset.lens = lens;
  const list = candidates.map((c) => (same(c, preview) ? { ...c, inv: preview.inv } : c));
  const rejoin = $('#rejoin');
  const exitX = rejoin.offsetWidth ? rejoin.offsetLeft + rejoin.offsetWidth / 2 : null;
  const { points, svg, caption } = landscape(
    list,
    lens,
    origin(),
    branchKey(),
    grid.clientWidth,
    grid.clientHeight,
    exitX,
  );
  grid.querySelector('.threads')?.remove();
  grid.insertAdjacentHTML('afterbegin', svg);
  const tiles = all('.tile'),
    paths = all('[data-branch]');
  for (const { i, x, y, d, tag } of points) {
    const tile = tiles[i],
      c = list[i];
    tile.style.setProperty('--x', x + 'px');
    tile.style.setProperty('--y', y + 'px');
    tile.style.setProperty('--d', d + 'px');
    tile.querySelector('.degree').textContent = roman(c) + (lens === 'motion' ? ' · ' + tag : '');
    tile.querySelector('.symbol').innerHTML = label(c);
    const recommended = i === list.findIndex((choice) => choice.fit === 1);
    tile.ariaLabel =
      [symbol(c), c.mood, tag, c.hint, c.why].filter(Boolean).join(', ') +
      (recommended ? ' Suggested for this phrase.' : '');
    tile.ariaDescription = origin()
      ? 'Enter for this chord, Shift plus Enter for the transition. Repeat to lock in.'
      : 'Press Enter to preview, then again to lock in.';
    tile.dataset.group = c.group;
    tile.classList.toggle('ending', !!c.ending);
    tile.classList.toggle('best', recommended);
    paths[i].setAttribute('stroke', color(c));
    paths[i].classList.toggle('lit', same(c, preview));
  }
  $('#caption').textContent = lens === 'guided' ? guidance() : caption;
}
function updateProgress(trial) {
  const { bar, offset, left, duration, home, phase } = phrase();
  const target = home ? symbol(home) : 'the start';
  const complete = phase === 'return' && !trial && appending();
  const label = phase === 'return' ? 'New line · opening ' + target : beats(left) + ' left in this line';
  $('#place').textContent = complete
    ? 'Line ' + score.length + ' complete · ' + score.at(-1).report.label
    : 'Bar ' + bar + ' of ' + state.bars + ' · ' + label;
  $('#measure').innerHTML = range(state.bars)
    .map((i) => {
      const filled = (n) => (complete ? 100 : Math.min(100, Math.max(0, 100 * (n / state.meter - i))));
      return '<i style="--done:' + filled(offset) + '%;--next:' + filled(offset + duration) + '%"></i>';
    })
    .join('');
}
function guidance() {
  const { phase, home, left, duration } = phrase();
  const best = candidates.find((c) => c.fit === 1) ?? candidates[0];
  const tryIt = 'Try ' + symbol(best) + ' to ' + best.hint[0].toLowerCase() + best.hint.slice(1) + '.';
  if (duration > left) {
    if (phase === 'close' && !destination() && !preview)
      return (
        'Choose an ending to fit the last ' + beats(left) + ', or let another chord ring into the next line.'
      );
    return 'This chord continues into the next line. Set it to ' + beats(left) + ' to finish here.';
  }
  if (phase === 'close') {
    const resolve = candidates.find((c) => c.landing) ?? best;
    const turn = candidates.find((c) => c.turnaround);
    return (
      'Closing bar · Resolve on ' +
      symbol(resolve) +
      (turn
        ? ' or use ' + symbol(turn) + ' to lead into ' + symbol(state.list[branch() + span()] ?? home)
        : ' for a settled ending') +
      '.'
    );
  }
  const right = state.list[branch() + span()];
  if (destination())
    return 'Replacing ' + symbol(destination()) + (right ? ' before ' + symbol(right) : '') + '. ' + tryIt;
  if (right) return 'Listen for the change into ' + symbol(right) + '. ' + tryIt;
  if (phase === 'return' && best.resolution)
    return 'Resolve the last line on ' + symbol(best) + ' or take the new line in a different direction.';
  if (phase === 'return')
    return branch() === state.list.length
      ? 'Your phrase is complete. Play it back or start the next phrase on ' + symbol(home) + '.'
      : 'This is the return. ' + tryIt;
  if (phase === 'start')
    return state.mood === 'Any mood'
      ? 'Try ' + symbol(best) + ' for a familiar start. The little symbols suggest how each chord might feel.'
      : moods[state.mood].description + ' Try ' + symbol(best) + ' first.';

  if (phase === 'approach') return 'One bar left after this. ' + tryIt;
  return (
    (state.mood === 'Any mood'
      ? 'Explore a little farther from the opening.'
      : moods[state.mood].description) +
    ' ' +
    tryIt
  );
}
function routeLabel(c) {
  const left = origin(),
    old = destination(),
    right = following();
  const action = old
    ? 'Replace ' + symbol(old)
    : branch() < state.list.length
      ? 'Insert'
      : left
        ? 'Next chord'
        : 'First chord';
  const next = c ? symbol(c) : !old && phrase().phase === 'close' ? 'Choose an ending' : action;
  const tail = right ? (branch() + span() === state.list.length ? ' · loop to ' : ' → ') + symbol(right) : '';
  $('#branchLabel').textContent =
    (left ? symbol(left) + ' → ' : '') +
    next +
    tail +
    (branchKey() !== key() ? ' · ' + keyName(branchKey()) : '');
}
function light(el) {
  const active = el ?? $('.tile[aria-pressed=true]');
  const hover = el && candidates[+el.dataset.n];
  for (const path of all('[data-branch]'))
    path.classList.toggle('lit', path.dataset.branch === active?.dataset.n);
  $('#palette').classList.toggle('highlight', !!active);
  const c = hover && !same(hover, preview) ? hover : preview;
  routeLabel(c);
  updateProgress(c);
  if (
    !playing &&
    state.list.length &&
    (c !== preview || $('#map [data-trial]')?.hasAttribute('data-hover'))
  ) {
    drawMap(c ? { ...c, beats: preview?.beats ?? destination()?.beats ?? nextBeats } : null, !!c);
    if (c !== preview) $('#map [data-trial]')?.setAttribute('data-hover', '');
  }
  listeningGuide(active, c);
}
function listeningGuide(active, c) {
  const from = origin();
  const guide = $('#listening');
  guide.hidden = tab !== 'next' || !from;
  if (guide.hidden) return;
  const selected = same(c, preview);
  const name = c ? symbol(c) : 'chord';
  const lock = destination() ? 'Use ' + name : 'Lock in ' + name;
  // On touchscreens these are buttons that replay the draft either way.
  const locks = selected && !dock.matches;
  $('#solo').textContent = locks && previewSide === 'solo' ? lock : (c ? name : 'Chord') + ' alone';
  $('#pair').textContent = locks && previewSide === 'pair' ? lock : symbol(from) + ' (1 beat) → ' + name;
  $('#solo').disabled = $('#pair').disabled = !preview;
  guide.dataset.side = active?.dataset.side ?? (dock.matches && preview ? previewSide : '');
}
function idleHint() {
  return (
    icon('cursor') +
    (tab === 'next' && origin() && !dock.matches
      ? '<span>Try either half · Same half again to lock in</span>'
      : dock.matches
        ? '<span>Tap to preview · Tap again to lock in</span>'
        : '<span>Click to preview · Click again to lock in</span>')
  );
}
function renderFocus() {
  const c = current(),
    group = !preview && length() > 1;
  // Keep the cloud stationary between a draft and the second tap to place it.
  const comparison = $('#context .comparison');
  if (comparison) {
    comparison.hidden = !preview;
    if (preview) comparison.innerHTML = symbol(destination()) + ' → <b>' + symbol(preview) + '</b>';
  }
  for (const el of all('.tile')) el.ariaPressed = !!same(candidates[+el.dataset.n], preview);
  renderDraft();
  $('#compare').hidden = !preview || !state.list.length;
  if (!playing) drawMap(preview, true);
  light();
  const action = commitName();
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
    voice.innerHTML =
      '<button data-action="pattern">' +
      icon(state.instrument === 'piano' ? 'piano' : 'guitar') +
      instruments[state.instrument].name +
      ' · ' +
      state.pattern +
      icon('down') +
      '</button>';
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
      (preview ? '<button class="primary" data-action="commit">' + icon('check') + action + '</button>' : '');
  }
  const mood = preview && candidates.find((x) => same(x, preview))?.mood;
  if (state.mood !== 'Any mood' || mood) {
    const clear = state.mood !== 'Any mood';
    const name = clear ? state.mood : mood;
    const toggle = document.createElement('button');
    toggle.className = 'favor';
    toggle.ariaLabel = clear ? 'Stop favoring ' + name + ' chords' : 'Favor ' + name + ' suggestions';
    toggle.innerHTML = clear ? moodLabel(name) + icon('x') : 'Favor ' + moodLabel(name);
    toggle.onclick = () => {
      state = { ...state, mood: clear ? 'Any mood' : name };
      store();
      renderGrid();
      renderFocus();
    };
    hint.append(toggle);
  }
  if (dock.matches) {
    const tile = $('.tile[aria-pressed=true]');
    if (tile) choiceInfo(tile, candidates[+tile.dataset.n]);
    else if (!preview && length() === 1) chordInfo($('.clip.selected .listen'), start());
  }
}
function inspectPreview() {
  const tile = $('.tile[aria-pressed=true]');
  if (tile && (tile.matches(':hover') || tile.matches(':focus-visible')))
    choiceInfo(tile, candidates[+tile.dataset.n]);
}
function choose(c, side = 'solo', forcePreview = false) {
  if (!forcePreview && same(c, preview) && side === previewSide) return commit();
  halt();
  const revoice = preview?.inv || c.inv;
  if (!same(c, preview)) {
    const size =
      preview?.beats ?? destination()?.beats ?? (c.ending ? Math.min(nextBeats, phrase().left) : nextBeats);
    if (!preview) previewFollowsMeter = !destination() && size === state.meter;
    preview = { ...chord(branchKey(), c.r, c.q, size), inv: c.inv };
  }
  previewSide = side;
  if (revoice || c.ending) layout();
  renderFocus();
  if (!dock.matches && !forcePreview) inspectPreview();
  if (tab !== 'next') {
    const snippet = [origin(), preview, following()].filter(Boolean);
    play(snippet, {
      preview: snippet.length === 1 ? true : Math.min(0.7, 60 / state.bpm),
      instrument: state.instrument,
    }).catch(audioFailure);
    return;
  }
  const pair = side === 'pair';
  const list = pair ? [{ ...origin(), beats: 1 }, preview] : [preview];
  const source = branch() - 1;
  play(list, {
    preview: true,
    bpm: state.bpm,
    instrument: state.instrument,
    tick: (i, p) => showNote(pair && i === 0 ? source : -1, p),
    done: halt,
  }).catch(audioFailure);
}
function commit() {
  if (!preview) return;
  const i = branch(),
    n = span(),
    c = preview;
  const source = ($('#grid .tile[aria-pressed=true] .orb') ?? $('#hint')).getBoundingClientRect();
  tab = 'next';
  limit = 48;
  $('#choices').scrollTop = 0;
  change(
    (s) => {
      s.list.splice(i, n, c);
      if (i === s.list.length - 1) s.key = c.k;
    },
    state.list.length + 1 - n,
    null,
  );
  audition(c);
  const target = all('.clip .listen')[i];
  lockMotion(source, target);
}
function select(i, j = i, listen = true) {
  halt();
  closePopup();
  point(i, j);
  tab = 'next';
  render();
  if (j !== null && listen) {
    audition(state.list[j]);
  }
}
function adjust(field, value) {
  if (preview) {
    halt();
    preview = { ...preview, [field]: value };
    if (field === 'beats') {
      previewFollowsMeter = false;
      renderGrid();
    }
    renderFocus();
    if (field !== 'beats') {
      layout();
      audition(preview);
    }
  } else if (gap()) {
    nextBeats = value;
    renderGrid();
    renderFocus();
  } else {
    change((s) => {
      for (const c of s.list.slice(start(), end()))
        c[field] = field === 'inv' ? Math.min(value, notes(c).length - 1) : value;
    });
    if (field !== 'beats') audition(state.list[start()]);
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
    case 'replace':
      select(i, i, false);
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
        '<div id="wheel" style="--tone:' + color(c) + '">' + circle(c, c.k) + '</div>',
        (b) => {
          const r = +b.dataset.pitch;
          closePopup();
          adjust('r', r);
        },
      );
      break;
    case 'hearAll':
      transport(0, 0, true, true);
      break;
    case 'pattern':
      openPatternPopup(el);
      break;
    case 'commit':
      commit();
      break;
  }
}
$('#context').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.action === 'quality') return qualityPopup();
  if (b.hasAttribute('data-quality')) return setQuality(b);
  execute(b.dataset.action);
};
$('#inspector').onclick = (e) => {
  const el = e.target.closest('[data-action]');
  if (el) execute(el.dataset.action, el);
};
$('#reset').onclick = () => {
  halt();
  preview = null;
  renderGrid();
  renderFocus();
};
const grid = $('#grid');
new ResizeObserver(layout).observe(grid);
new ResizeObserver(() => {
  reveal(activeSlot());
  reveal($('#map [aria-pressed=true]'));
  drawBridge();
}).observe($('#track'));
$('#rejoin').onclick = () => select((branch() + span()) % state.list.length);
$('#views').onclick = (e) => {
  const next = e.target.closest('[data-view]');
  if (!next) return;
  lens = next.dataset.view;
  layout();
  light();
};
let sweep = null,
  hovered = null,
  settled = 0;
for (const side of ['solo', 'pair']) $('#' + side).onclick = () => preview && choose(preview, side, true);
function sideAt(el, x) {
  if (tab !== 'next' || !origin()) return undefined;
  const box = el.querySelector('.orb').getBoundingClientRect();
  // Keep subpixel rounding at the center from flipping the second click.
  return x > box.left + box.width / 2 + 1 ? 'pair' : 'solo';
}
function hoverTile(el, x) {
  const side = el && sideAt(el, x);
  if (el === hovered && (!el || el.dataset.side === side)) return;
  if (hovered) delete hovered.dataset.side;
  hovered = el;
  if (side) el.dataset.side = side;
  light(el);
}
grid.onpointerdown = (e) => {
  const el = e.target.closest('.tile');
  if (tab !== 'next' || !el || e.button !== 0) return;
  const touch = e.pointerType === 'touch';
  // The map has just changed under the finger. Ignore the tail of a rapid tap.
  if (touch && performance.now() < settled) return;
  const index = +el.dataset.n;
  // An already auditioned chord can be carried across other options.
  // Starting on a fresh chord sweeps through the intervening sounds.
  sweep = {
    x: e.clientX,
    y: e.clientY,
    index,
    side: sideAt(el, e.clientX),
    moved: false,
    touch,
    carried: same(candidates[index], preview) ? el : null,
  };
  grid.setPointerCapture(e.pointerId);
};
grid.onpointermove = (e) => {
  const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('.tile');
  if (!sweep) return hoverTile(el, e.clientX);
  // A thumb rolls as it presses. Allow more travel before a tap becomes a drag.
  const slop = sweep.touch ? 18 : 8;
  const dx = Math.abs(e.clientX - sweep.x),
    dy = Math.abs(e.clientY - sweep.y);
  if (sweep.scrolling || (Math.hypot(dx, dy) < slop && !sweep.moved)) return;
  // An upright swipe scrolls the page. Sweep sideways to hear the map.
  if (sweep.touch && !sweep.carried && !sweep.moved && dy > dx) {
    sweep.scrolling = true;
    return;
  }
  if (sweep.carried) {
    sweep.moved = true;
    sweep.carried.style.translate = e.clientX - sweep.x + 'px ' + (e.clientY - sweep.y) + 'px';
    sweep.carried.style.zIndex = '3';
  } else if (!sweep.moved || (el && +el.dataset.n !== sweep.index)) {
    sweep.moved = true;
    if (el) sweep.index = +el.dataset.n;
    choose(candidates[sweep.index], 'solo', true);
  }
  $('#origin').classList.toggle('drop', droppable() && overOrigin(e));
};
// The chords sit above the map on a phone, so only a chosen draft can be dropped there.
const droppable = () => sweep.carried || !sweep.touch;
function overOrigin(e) {
  const box = $('#origin').getBoundingClientRect();
  return e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom;
}
grid.onpointerleave = () => hoverTile(null);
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
function endSweep() {
  if (sweep?.carried) {
    sweep.carried.style.removeProperty('translate');
    sweep.carried.style.removeProperty('z-index');
  }
  sweep = null;
  $('#origin').classList.remove('drop');
}
grid.onpointercancel = endSweep;
// Pointer-up already handles the cloud. A synthesized touch click could land on
// a different chord or the new slot after placement reflows the workspace.
// Listen on the touched node, which may leave the page before the touch ends.
grid.addEventListener(
  'touchstart',
  (e) => {
    if (tab !== 'next' || !e.target.closest('.tile')) return;
    e.target.addEventListener('touchend', (end) => end.cancelable && end.preventDefault(), {
      once: true,
      passive: false,
    });
  },
  { passive: true },
);
grid.onpointerup = (e) => {
  if (!sweep) return;
  const { index, moved, side, touch, scrolling } = sweep;
  if (scrolling) return endSweep();
  const placed = state;
  if (moved) {
    if (droppable() && overOrigin(e)) commit();
  } else if ((touch || dock.matches) && same(candidates[index], preview)) commit();
  else choose(candidates[index], side);
  if (touch && state !== placed) settled = performance.now() + 350;
  endSweep();
};
grid.onclick = (e) => {
  const el = e.target.closest('.tile');
  if (!el || (tab === 'next' && e.detail !== 0)) return;
  const i = +el.dataset.n;
  choose(candidates[i], e.shiftKey && origin() && tab === 'next' ? 'pair' : 'solo');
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
  if (pop.querySelector('.chordEdit') && anchor.closest('.clip') && !dock.matches) {
    const clip = anchor.closest('.clip').getBoundingClientRect();
    pop.style.left = clamp(clip.right + 10, innerWidth - w) + 'px';
    pop.style.top = clamp(clip.top - 20, innerHeight - h) + 'px';
    return;
  }
  pop.style.left = clamp(r.left + r.width / 2 - w / 2, innerWidth - w) + 'px';
  pop.style.top =
    clamp(r.bottom + 7 + h <= innerHeight ? r.bottom + 7 : r.top - h - 7, innerHeight - h) + 'px';
}
function popup(el, title, content, onPick) {
  if (anchor === el) {
    closePopup();
    return;
  }
  hideReport();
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
    if (!dock.matches) hideReport();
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
const moodMarks = {
  Triumphant: ['#f7c56e', '<path d="M3 6l5 5 4-8 4 8 5-5-2 11H5zM6 21h12"/>'],
  Dark: ['#bb9aff', '<path d="M19 16A9 9 0 0 1 8 4a9 9 0 1 0 11 12Z"/><path d="M17 3v6m-3-3h6"/>'],
  Moody: ['#88bded', '<path d="M2 8q5-5 10 0t10 0M2 13q5-5 10 0t10 0M2 18q5-5 10 0t10 0"/>'],
  Dreamy: ['#7adaae', '<path d="M10 3q0 9 8 10-8 1-8 9 0-8-8-9 8-1 8-10ZM19 2v6m-3-3h6"/>'],
  Bittersweet: ['#f59bb2', '<path d="M12 21 4 13C-2 6 7 0 12 7c5-7 14-1 8 6zM12 7l-2 5 4 1-2 8"/>'],
};
function moodMark(mood) {
  if (!mood) return '';
  const [tone, mark] = moodMarks[mood];
  return `<svg class="moodMark" aria-hidden="true" viewBox="0 0 24 24" style="--mood:${tone}">${mark}</svg>`;
}
function moodLabel(mood) {
  return `<span class="moodLabel" style="color:${moodMarks[mood][0]}">${moodMark(mood)}${mood}</span>`;
}
$('#return').onclick = () =>
  popup(
    $('#return'),
    'Bars per line',
    '<div class="picker">' +
      switches(lengths, state.bars, (n) => n + (n === 1 ? ' bar' : ' bars')) +
      '</div><p class="returnNote">Each bar holds ' +
      state.meter +
      ' beats. The closing bar offers a resolution or a lead-in to the next line.</p>',
    (b) => change((s) => (s.bars = +b.dataset.value), cursor, extent, pendingKey),
  );
$('#style').onclick = () =>
  popup(
    $('#style'),
    'Chord style',
    '<div class="picker">' +
      switches(Object.keys(styles), state.style) +
      '</div><p class="returnNote">Shapes chord suggestions only. Use Play pattern to change rhythm and instrument.</p>',
    (b) => {
      const v = b.dataset.value;
      closePopup(true);
      if (v === state.style) return;
      state = { ...state, style: v };
      store();
      render();
    },
  );
function samplePattern() {
  if (playing) return playPhrase();
  halt();
  const sample = current() ?? state.list[0] ?? chord(state.key, state.key, state.key < 12 ? '' : 'm', state.meter);
  play([{ ...sample, beats: state.meter }], {
    bpm: state.bpm,
    pattern: state.pattern,
    instrument: state.instrument,
    meter: state.meter,
    loop: false,
  }).catch(audioFailure);
}
function openPatternPopup(el) {
  const keys = Object.keys(patterns).filter((k) => patternGroup(k) === 'keys');
  const guitar = Object.keys(patterns).filter((k) => patternGroup(k) === 'guitar');
  const patButton = (name) =>
    '<button data-pattern="' +
    name +
    '" aria-pressed="' +
    (name === state.pattern) +
    '"><b>' +
    name +
    '</b><span>' +
    patternFeel(name) +
    '</span></button>';
  const soundButtons = Object.entries(instruments)
    .map(
      ([id, info]) =>
        '<button data-inst="' +
        id +
        '" aria-pressed="' +
        (id === state.instrument) +
        '">' +
        icon(id === 'piano' ? 'piano' : 'guitar') +
        info.name +
        '</button>',
    )
    .join('');
  popup(
    el,
    'Play pattern',
    '<div class="patternPop"><small>Sound</small><div class="switches sounds" role="group" aria-label="Sound">' +
      soundButtons +
      '</div><small>Keys &amp; Comp</small><div class="picker">' +
      keys.map(patButton).join('') +
      '</div><small>Guitar &amp; Strum</small><div class="picker">' +
      guitar.map(patButton).join('') +
      '</div></div>',
    (b) => {
      if (b.hasAttribute('data-inst')) {
        const inst = b.dataset.inst;
        if (inst !== state.instrument) {
          state = { ...state, instrument: inst };
          store();
        }
      } else if (b.hasAttribute('data-pattern')) {
        const pat = b.dataset.pattern;
        const autoGuitar = patternGroup(pat) === 'guitar' && state.instrument === 'piano';
        state = {
          ...state,
          pattern: pat,
          instrument: autoGuitar ? 'acoustic' : state.instrument,
        };
        store();
      } else return;
      for (const btn of all('#popup [data-inst]')) btn.ariaPressed = btn.dataset.inst === state.instrument;
      for (const btn of all('#popup [data-pattern]')) btn.ariaPressed = btn.dataset.pattern === state.pattern;
      render();
      if (anchor && !anchor.isConnected) anchor = $('#voice [data-action=pattern]') ?? $('#pattern');
      samplePattern();
    },
  );
}
$('#pattern').onclick = () => openPatternPopup($('#pattern'));
$('#meter').onclick = $('#introMeter').onclick = (event) =>
  picker(
    event.currentTarget,
    'Time signature',
    [2, 3, 4, 5, 6, 7],
    state.meter,
    (n) => n + '/4',
    (v) => {
      if (+v === state.meter) return;
      const restart = playing;
      halt();
      state.meter = +v;
      nextBeats = state.meter;
      if (preview && previewFollowsMeter) preview.beats = nextBeats;
      store();
      render();
      if (restart) playPhrase();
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
    (v) => (v === '' ? 'All roots' : rootName(v, branchKey())),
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
$('#key').onclick = $('#introKey').onclick = (event) => {
  let k = key();
  const scope = gap()
    ? cursor === state.list.length
      ? 'next chords'
      : 'insertion'
    : length() === 1
      ? 'chord ' + (start() + 1)
      : 'selection';
  popup(
    event.currentTarget,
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
function qualityControls(c, quick) {
  const { type, types, extensions } = chordOptions(c);
  function option(name, q, toggle) {
    if (q === undefined) return '<button disabled>' + name + '</button>';
    const active = q === c.q;
    const next = withQuality(c, active && toggle ? extensions.plain : q);
    const hint =
      (active && toggle ? 'Remove ' : '') + name + ' · ' + symbol(next) + ' · ' + notes(next).join(' ');
    return `<button data-quality="${next.q}" aria-label="${hint}" aria-pressed="${active}">${name}</button>`;
  }
  const seventh = type === 'Dim' ? 'ø7' : 'maj7';
  const choices = (names) => names.map((name) => option(name, extensions[name], true)).join('');
  const stack = choices(['7', seventh, '9', '11', '13']);
  if (quick)
    return `<div class="chordTools"><div class="row quality" style="--tone:${color(c)}">
    <button data-action="quality" aria-label="Change chord type · ${type}" aria-haspopup="dialog">${type}${icon('down')}</button>
    <div class="switches" role="group" aria-label="Extensions">${stack}</div></div>
    <span class="comparison" hidden></span></div>`;
  const buttons = Object.entries(types)
    .map(([name, q]) => option(name, q, false))
    .join('');
  // The cloud still replaces this chord. Show what the empty slot will offer
  // without moving the selection out of the editor.
  let after = '';
  if (end() === state.list.length) {
    const plan = position(state.list, end(), state.meter, state.bars, nextBeats);
    const next = suggest(state.list, end(), state.key, state.style, plan, state.mood);
    after = `<div class="infoFoot" aria-live="polite"><span>Next chords</span><b>${next.slice(0, 3).map(symbol).join(' · ')}</b></div>`;
  }
  return `<small>Chord type</small><div class="switches types">${buttons}</div>
    <small>Extensions</small><div class="switches">${option('Plain', extensions.plain, false)}${stack}</div>
    <div class="switches added">${choices(['6', 'add9', 'add11'])}</div>${after}`;
}
function qualityPopup() {
  const c = destination();
  const controls = `<div class="chordEdit" style="--tone:${color(c)}">
    ${infoHeading(c, 'Chord ' + (start() + 1) + ' · ' + beats(c.beats))}
    ${qualityControls(c, false)}</div>`;
  popup($('#context [data-action=quality]'), 'Chord type and extensions', controls, (b) =>
    setQuality(b, qualityPopup),
  );
}
function setQuality(button, reopen) {
  const keyboard = button.matches(':focus-visible');
  const i = start();
  const c = state.list[i];
  const q = button.dataset.quality;
  closePopup();
  if (q !== c.q) change((s) => (s.list[i] = withQuality(c, q)), i, i);
  audition(state.list[i]);
  reopen?.();
  if (keyboard) {
    const buttons = all(reopen ? '#popup [data-quality]' : '#context [data-quality]');
    buttons.find((b) => b.textContent === button.textContent)?.focus({ preventScroll: true });
  }
}
function editor(i, part) {
  const alreadyInside = !gap() && i >= start() && i < end();
  if (preview || !alreadyInside) select(i, i, false);
  const el = all('.clip')[i].querySelector(part);
  if (part === '.duration') return durationMenu(el);
  const c = current(),
    single = length() === 1;
  const selected = state.list.slice(start(), end());
  const duration = selected.every((x) => x.beats === c.beats) ? c.beats : null;
  const sizes = [...new Set([0.5, 1, 2, 3, 4, state.meter, 6, 8, ...(duration ? [duration] : [])])].sort(
    (a, b) => a - b,
  );
  const op = (name, glyph, text, disabled = false) =>
    `<button data-action="${name}" ${disabled ? 'disabled' : ''}>${icon(glyph)}${text}</button>`;
  const head = single
    ? infoHeading(c, 'Chord ' + (i + 1) + ' · ' + beats(c.beats))
    : `<div class="infoHead"><div><b>${length()} chords</b><small>${beats(total(selected))} · ${start() + 1}–${end()}</small></div></div>`;
  const root = `<div class="editRoot"><small>Root</small>
      <div class="switches">${button('lower', 'minus', 'Root down one semitone')}<b>${notes(c)[0]}</b>${button('raise', 'add', 'Root up one semitone')}</div></div>`;
  const bass = `<div class="editBass"><small>Bass note</small><div class="switches">${switches(range(notes(c).length), c.inv, (n) => notes(c)[n], 'bass')}</div></div>`;
  const controls = `<div class="chordEdit" style="--tone:${color(c)}">
      ${head}
      ${single ? qualityControls(c, false) : ''}
      ${single ? '<div class="editPitch">' + root + bass + '</div>' : ''}
      <small>${single ? 'Length in beats' : 'Beats per chord'}</small>
      <div class="switches">${switches(sizes, duration, (n) => (n === 0.5 ? '½' : n), 'length')}</div>
      <div class="ops">
        ${op('from', 'play', 'Play from here')}
        ${single ? op('replace', 'route', 'Replace chord') : op('range', 'loop', 'Play selection')}
        ${op('before', 'before', 'Insert before')}
        ${op('after', 'after', 'Insert after')}
        ${op('repeat', 'duplicate', 'Duplicate')}
        ${op('split', 'cut', 'Split', !single || c.beats < 1)}
      </div>
      ${op('delete', 'trash', single ? 'Remove chord' : 'Remove selection')}
    </div>`;
  popup(el, single ? 'Edit ' + symbol(c) : 'Edit selection', controls, (b) => {
    if (b.hasAttribute('data-quality')) return setQuality(b, () => editor(i, part));
    closePopup();
    if (b.hasAttribute('data-bass')) adjust('inv', +b.dataset.bass);
    else if (b.hasAttribute('data-length')) adjust('beats', +b.dataset.length);
    else if (['lower', 'raise'].includes(b.dataset.action)) {
      adjust('r', mod(c.r + (b.dataset.action === 'raise' ? 1 : -1)));
      editor(i, part);
    } else execute(b.dataset.action);
  });
}

let dragged = false;
$('#track').onclick = (e) => {
  if (dragged || e.target.closest('.slot')) return;
  const badge = e.target.closest('[data-report]');
  if (badge) {
    if (dock.matches) return lineInfo(badge.closest('.scoreLine'), false);
    const line = score[+badge.dataset.report];
    return popup(
      badge,
      'Line ' + (line.index + 1) + ' · ' + line.report.label,
      reportContent(line),
      (b) => {
        if (b.hasAttribute('data-switch-key')) handleKeySwitch(b);
      },
    );
  }
  const tie = e.target.closest('[data-tie]');
  if (tie) return select(+tie.dataset.tie);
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
  if (!dock.matches && e.detail && !e.shiftKey) chordInfo(all('.clip .listen')[i], i);
  if (!e.detail) all('.clip .listen')[i]?.focus({ preventScroll: true });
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
  const slop = event.pointerType === 'touch' ? 12 : 5;
  el.setPointerCapture(event.pointerId);
  el.onpointermove = (e) => {
    if (!active && Math.hypot(e.clientX - x, e.clientY - y) < slop) return;
    active = true;
    dragged = true;
    $('#tip').hidden = true;
    onMove(e, e.clientX - x, e.clientY - y);
  };
  let cancelled = false;
  const escape = (e) => {
    if (e.key !== 'Escape') return;
    e.stopImmediatePropagation();
    cancelled = true;
    el.releasePointerCapture(event.pointerId);
  };
  document.addEventListener('keydown', escape, true);
  el.onpointercancel = () => (cancelled = true);
  el.onlostpointercapture = (e) => {
    document.removeEventListener('keydown', escape, true);
    el.onpointercancel = null;
    el.onpointermove = null;
    el.onlostpointercapture = null;
    if (active) {
      if (cancelled) {
        halt();
        render();
      } else onEnd(e);
    }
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
        drawMap({ ...state.list[i], beats: size }, false, i, 1, false);
      },
      () => {
        if (size !== original) change((s) => (s.list[i].beats = size), i, i);
      },
    );
    return;
  }
  const nodes = all('.clip');
  const original = state.list[i];
  const bassNotes = notes(original);
  let drop = i,
    axis,
    inv = original.inv;
  const listen = el.querySelector('.listen');
  // On touchscreens select a chord first, so a swipe over the others can scroll.
  const touch = e.pointerType === 'touch';
  const tunable = !touch || el.classList.contains('focus');
  drag(
    listen,
    e,
    (event, dx, dy) => {
      axis ??= Math.abs(dy) > Math.abs(dx) ? 'inversion' : 'move';
      if (axis === 'inversion' && !tunable) return;
      if (axis === 'inversion') {
        // Cycle in the same order as the editor’s Bass note choices.
        const count = bassNotes.length;
        const next = (original.inv + (Math.round(-dy / 18) % count) + count) % count;
        if (next === inv) return;
        inv = next;
        const c = { ...original, inv };
        el.classList.add('tuning');
        listen.querySelector('.symbol').innerHTML = label(c);
        const position = inv ? ord[inv] + ' inversion' : 'Root position';
        showInfo(listen, infoHeading(c, 'Bass ' + bassNotes[inv] + ' · ' + position), color(c));
        audition(c);
        drawMap(c, false, i, 1, false);
        return;
      }
      const panel = $('#track'),
        area = panel.getBoundingClientRect();
      if (event.clientY < area.top + 22) panel.scrollTop -= 14;
      if (event.clientY > area.bottom - 22) panel.scrollTop += 14;
      const rows = all('.linePath');
      const tr = rows.find((row) => event.clientY <= row.getBoundingClientRect().bottom) ?? rows.at(-1);
      const bounds = tr.getBoundingClientRect();
      if (event.clientX < bounds.left + 24) tr.scrollLeft -= 15;
      if (event.clientX > bounds.right - 24) tr.scrollLeft += 15;
      el.classList.add('dragging');
      for (const item of nodes) item.classList.remove('after', 'before');
      const targets = [...tr.querySelectorAll('.clip')];
      if (!targets.length) return;
      const right = targets.find(
        (node) => event.clientX < node.getBoundingClientRect().left + node.offsetWidth / 2,
      );
      drop = right ? +right.dataset.i : +targets.at(-1).dataset.i + 1;
      (right ?? targets.at(-1)).classList.add(right ? 'before' : 'after');
    },
    () => {
      if (axis === 'inversion') {
        if (inv !== original.inv) change((s) => (s.list[i].inv = inv), i, i);
        else if (touch) select(i);
        else render();
        return;
      }
      if (gap() || i < start() || i >= end()) point(i, i);
      if (drop < start() || drop > end()) move(drop < start() ? drop : drop - length());
      else {
        halt();
        render();
      }
    },
  );
};
// Keep the chord editor open so changes can be stepped through by ear.
function undoFromKeyboard(redo) {
  const [from, to] = redo ? [future, past] : [past, future];
  if (!from.length) return;
  const editing = anchor && pop.querySelector('.chordEdit');
  const inClip = anchor?.closest('.clip');
  historyStep(from, to);
  if (!editing || gap()) return;
  if (inClip) editor(start(), '.menu');
  else if (length() === 1) qualityPopup();
}
$('#undo').onclick = () => historyStep(past, future);
$('#redo').onclick = () => historyStep(future, past);
$('#clear').onclick = () => {
  tab = 'next';
  change((s) => (s.list = []), 0, null);
  notify('Progression reset · Undo to restore');
};
function playPhrase() {
  transport(0, state.list.length, !!preview);
}
$('#play').onclick = () => (playing ? halt() : playPhrase());
$('#start').onclick = playPhrase;
$('#loop').onclick = () => {
  const restart = playing;
  halt();
  state.loop = !state.loop;
  store();
  render();
  if (restart) playPhrase();
};
$('#volume').oninput = (e) => volume(+e.target.value);
$('#mute').onclick = () => volume(+$('#volume').value ? 0 : lastVolume);
$('#export').onclick = () => {
  const url = URL.createObjectURL(
    new Blob([midi(state.list, state.bpm, state.meter, state.pattern, state.instrument)], {
      type: 'audio/midi',
    }),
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
$('#legend').onclick = () =>
  modal(
    'Reading the map',
    `
<p><b>Guided</b> · Familiar moves follow the key or common patterns in your style. Detours change the color while keeping a connection. Surprises introduce less expected notes. The star marks a strong fit for your goal. Try other directions by ear.</p>
<p><b>Mood</b> · The marks on the circles suggest a feeling based on the chord, the key and the move into it. Hover or preview to read the name. Some chords are open to several readings and have no mark. Use Favor under a preview to steer the next suggestions.</p>
<p><b>Return</b> · Choose the bars per line. In the last bar, resolve on the key’s home chord or lead into another line. Hover a chord to see its notes and how it fits. On touchscreens, tap it to see those details at the bottom. Hover a finished line’s heading or tap its ending label for the full line. An amber triangle marks a harmonic or voice-leading issue worth checking. A blue info mark notes chords that borrow tones from outside the current key. The bright part of the bar strip shows the chord you’re choosing. Adjust its beats to change how much time remains.</p>
<p><b>Size and line weight</b> show relative fit for the mood, style, key, phrase position and neighboring chords. These are rules of thumb based on chord patterns. They don’t represent measured probabilities.</p>
<p><b>Function</b> places chords between home, departure and pull. Position blends a typical role with shared tones from the tonic, subdominant and dominant seventh. A chord can serve other roles in context.</p>
<p><b>Circle of fifths</b> puts the key at twelve o’clock. Follow the spokes clockwise in perfect fifths. Thin lines lead displaced chords back to their positions.</p>
<p><b>Voice leading</b> compares the piano notes with the chord before the slot you’re editing, or the tonic at the start. Moving right increases total motion in semitones (st). Height tracks the change in bass. Extra voices enter or leave freely.</p>
<p><b>Phrase</b> connects notes between chords, low to high. Gold traces the proposed change and dashed lines show the old connections. When replacing a chord, the two motion totals compare the original and proposed transitions on either side. A loop brings you back to the first chord.</p>`,
  );
$('#help').onclick = () =>
  modal(
    'Playing Chordloom',
    `
  <p><b>Build by ear</b> · On a circle, the left half plays the chord alone. The right half plays the previous chord for one beat, then this chord. Switch halves to compare. Repeat the same half to lock it in. On a touchscreen, tap a circle to hear it and tap it again to lock it in. Use the two buttons above the map to compare. With a keyboard, use Enter or Shift + Enter. Hold and sweep sideways through the map to hear individual chords. Drag a previewed chord onto the left to lock it in.</p>
  <p><b>Play pattern &amp; sound</b> · Style guides chord suggestions only. Use Play pattern to choose Piano, Acoustic guitar or Electric guitar and pick a rhythm, comp or strumming pattern. Change sound or pattern during playback to hear it live. The circles audition plain chords with your chosen instrument. Changing the time signature sets new chords to one bar and keeps existing lengths.</p>
  <p><b>Explore another route</b> · Click a chord to try replacements in its place. Select the empty + slot or press Escape to add at the end. A gold Draft marks the chord you’re trying and where it will go. Use Insert before or Insert after to open a gap. Compare Original and Variation to hear each phrase once. The main Play button loops the preview when looping is on. Escape cancels a preview.</p>
  <p><b>Chord color</b> · Select a chord and click its type to try major, minor, diminished or suspended sounds. The numbered buttons change the chord immediately. Click the active number again for the plain chord. Try 7 then 9 for a dominant ninth, or maj7 then 9 for a major ninth. Use add9 or add11 in the editor to add just that note. Undo steps back through what you heard.</p>
  <p><b>Arrange</b> · Drag a chord up or down to cycle through its inversions. You’ll hear each chord tone take a turn in the bass. On a touchscreen, tap the chord first. Start a drag sideways to move the chord. Drag the grip beside its beat count to change its length. Use its ••• menu or right-click to replace that chord, insert, split or duplicate. Click a chord number to play from there.</p>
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
  const cmd = e.ctrlKey || e.metaKey;
  if (cmd && e.code === 'KeyZ' && !e.target.matches('input')) {
    e.preventDefault();
    return undoFromKeyboard(e.shiftKey);
  }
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
  if (e.key === 'Escape') return preview ? $('#reset').click() : select(state.list.length, null);
  if (e.code === 'Space' && !e.repeat && !e.target.matches('button:focus-visible')) {
    e.preventDefault();
    $('#play').click();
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
    if (!e.shiftKey && dir === 1 && branch() === state.list.length - 1) return addAtEnd();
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
  if (
    e.pointerType === 'touch' ||
    !el ||
    el.closest('.scoreLine.complete') ||
    el.matches('.listen,.pitch,.tile') ||
    anchor ||
    $('#modal').open
  )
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
