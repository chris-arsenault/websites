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
import { icon, color, wave } from './graphics.js';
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
    [0.5, 1, 2, 3, 4, 8].includes(c.bars)
  );
}
let selected = -1,
  tab = 'next',
  preview = null,
  candidates = [],
  limit = 48;
let playing = false,
  toast,
  lastVolume = 72,
  request;
const past = [],
  future = [];
const key = () => state.list[selected]?.k ?? state.key;
const target = () => (selected < 0 ? state.list.length : selected);
const options = (values, label = (x) => x) =>
  values.map((v) => '<option value="' + v + '">' + label(v) + '</option>').join('');
const range = (length) => Array.from({ length }, (_, i) => i);
const bars = (n) => (n === 0.5 ? '½' : n) + (n <= 1 ? ' bar' : ' bars');
const strip = (s) => s.replaceAll('♭', 'b').replaceAll('♯', '#').replace(/\s+/g, '').toLowerCase();
const same = (a, b) => a && b && a.r === b.r && a.q === b.q;
function notify(message) {
  clearTimeout(toast);
  $('#notice').textContent = message;
  $('#notice').hidden = false;
  toast = setTimeout(() => ($('#notice').hidden = true), 3000);
}
function button(action, glyph, name) {
  return (
    '<button class="icon" data-action="' +
    action +
    '" aria-label="' +
    name +
    '" title="' +
    name +
    '">' +
    icon(glyph) +
    '</button>'
  );
}
function showSelect(node, value) {
  node.value = value;
  node.parentElement.querySelector('b').textContent = node.selectedOptions[0].textContent;
}
function store() {
  try {
    localStorage.setItem(storage, JSON.stringify(state));
  } catch {
    notify('Browser storage unavailable. Changes will last until you leave.');
  }
}
function change(transform, selection = -1) {
  halt();
  past.push(state);
  if (past.length > 100) past.shift();
  future.length = 0;
  state = structuredClone(state);
  transform(state);
  selected = selection;
  preview = null;
  store();
  render();
}
function historyStep(from, to) {
  if (!from.length) return;
  halt();
  to.push(state);
  state = from.pop();
  preview = null;
  selected = -1;
  store();
  render();
}

function halt() {
  stop();
  playing = false;
  $('#play').innerHTML = icon('play');
  $('#play').ariaLabel = 'Play progression';
  for (const el of all('.playing')) {
    el.classList.remove('playing');
    el.style.removeProperty('--played');
  }
}
function audioFailure() {
  halt();
  notify('Piano playback failed. Check your audio output and connection.');
}
function audition(c) {
  halt();
  play([c], { preview: true }).catch(audioFailure);
}
function transport() {
  halt();
  if (!state.list.length) return;
  playing = true;
  $('#play').innerHTML = icon('stop');
  $('#play').ariaLabel = 'Stop playback';
  const cards = all('.chord');
  let last;
  play(state.list, {
    ...state,
    done: halt,
    tick: (index, progress) => {
      const current = cards[index];
      if (last !== current) {
        last?.classList.remove('playing');
        last?.style.removeProperty('--played');
        current.classList.add('playing');
        reveal(index);
        last = current;
      }
      current.style.setProperty('--played', progress);
    },
  }).catch(audioFailure);
}
function setBpm(n) {
  const bpm = Math.round(Math.max(30, Math.min(260, n || state.bpm)));
  $('#bpm').value = bpm;
  if (bpm === state.bpm) return;
  state.bpm = bpm;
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

function render() {
  const { list } = state;
  $('#count').textContent = bars(list.reduce((n, c) => n + c.bars, 0));
  $('#key b').textContent = keyName(key());
  $('#key').ariaLabel = 'Change key, ' + keyName(key());
  showSelect($('#style'), state.style);
  showSelect($('#meter'), state.meter);
  $('#bpm').value = state.bpm;
  $('#loop').ariaPressed = state.loop;
  $('#undo').disabled = !past.length;
  $('#redo').disabled = !future.length;
  for (const id of ['clear', 'export', 'play', 'start', 'askClaude']) $('#' + id).disabled = !list.length;
  $('#track').innerHTML =
    list
      .map((c, i) => {
        const label = symbol(c);
        const modulation = i ? c.k !== list[i - 1].k : c.k !== state.key;
        return (
          '<div class="chord' +
          (selected === i ? ' selected' : '') +
          '" style="--tint:' +
          color(c.r) +
          '" data-i="' +
          i +
          '">' +
          wave(c.r) +
          '<div class="meta row"><span>' +
          String(i + 1).padStart(2, '0') +
          '</span>' +
          (modulation ? '<span>' + keyName(c.k) + '</span>' : '') +
          '<span class="length">' +
          bars(c.bars) +
          '</span>' +
          button('edit', 'more', 'Edit chord ' + (i + 1)) +
          '</div>' +
          '<button class="listen ' +
          (label.length > 7 ? 'long extra' : label.length > 5 ? 'long' : '') +
          '" aria-label="Hear and edit ' +
          label +
          '">' +
          '<strong>' +
          label +
          '</strong><small>' +
          roman(c) +
          '</small></button><div class="progress"></div></div>'
        );
      })
      .join('') +
    (!list.length || list.length % 4
      ? '<button class="slot" id="append">' + icon('add') + 'Add chord</button>'
      : '');
  reveal(selected < 0 ? list.length - 1 : selected);
  renderEdit();
  renderGrid();
}
function reveal(index) {
  const track = $('#track'),
    card = track.children[index];
  if (!card) return;
  const box = card.getBoundingClientRect(),
    view = track.getBoundingClientRect();
  if (box.top < view.top + 5) track.scrollTop += box.top - view.top - 5;
  else if (box.bottom > view.bottom - 5) track.scrollTop += box.bottom - view.bottom + 5;
}
function renderEdit() {
  const c = state.list[selected];
  $('#edit').hidden = !c;
  if (!c) return;
  const names = notes(c);
  const bass = (i) =>
    (i === 0 ? 'Root position' : ['', '1st', '2nd', '3rd', '4th', '5th', '6th'][i] + ' inversion') +
    ' · ' +
    names[i] +
    ' bass';
  $('#edit').innerHTML =
    '<strong>' +
    symbol(c) +
    '</strong>' +
    '<label class="outline"><b></b>' +
    icon('down') +
    '<select id="inv" aria-label="Inversion">' +
    options(range(names.length), bass) +
    '</select></label>' +
    '<label class="outline"><b></b>' +
    icon('down') +
    '<select id="length" aria-label="Chord length">' +
    options([0.5, 1, 2, 3, 4, 8], bars) +
    '</select></label>' +
    button('left', 'left', 'Move left') +
    button('right', 'right', 'Move right') +
    button('delete', 'trash', 'Remove chord') +
    '<button class="dark done" data-action="done">Done</button>';
  showSelect($('#inv'), c.inv);
  showSelect($('#length'), c.bars);
  $('[data-action=left]').disabled = selected === 0;
  $('[data-action=right]').disabled = selected === state.list.length - 1;
}
function paintPreview() {
  for (const tile of all('.tile')) {
    const c = candidates[+tile.dataset.n],
      active = !!same(preview, c);
    tile.ariaPressed = active;
    tile.querySelector('.description').textContent = active ? notes(c).join(' · ') : c.hint;
  }
  $('#hint').innerHTML =
    icon(preview ? 'check' : 'cursor') +
    '<span>' +
    (preview
      ? 'Click <b>' +
        symbol(preview) +
        '</b> again to ' +
        (selected < 0 ? 'add it' : 'replace ' + symbol(state.list[selected]))
      : 'Click to preview, click again to ' +
        (selected < 0 ? 'add' : 'replace ' + symbol(state.list[selected]))) +
    '</span>';
}
function library(k) {
  const root = $('#root').value,
    family = $('#family').value,
    query = strip($('.search input').value);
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
  const k = key();
  for (const item of all('[data-tab]')) {
    item.ariaPressed = item.dataset.tab === tab;
    if (item.dataset.tab === 'next')
      item.lastChild.textContent = selected < 0 ? 'Next chords' : 'Alternatives';
  }
  $('.filters').hidden = tab !== 'all';
  if (tab === 'all') {
    const root = $('#root').value;
    $('#root').innerHTML = '<option value="">All roots</option>' + options(range(12), (r) => rootName(r, k));
    showSelect($('#root'), root);
    showSelect($('#family'), $('#family').value);
  }
  candidates =
    tab === 'next'
      ? suggest(state.list, target(), k, state.style, state.loop)
      : (tab === 'key' ? inKey(k) : library(k)).map((c) => ({ ...c, hint: notes(c).join(' · ') }));
  $('#matches').textContent = candidates.length + ' chords';
  $('#more').hidden = candidates.length <= limit;
  $('#grid').innerHTML =
    candidates
      .slice(0, limit)
      .map((c, n) => {
        const label = symbol(c);
        return (
          '<button class="tile ' +
          (label.length >= 5 ? 'wide' : '') +
          '" data-n="' +
          n +
          '" style="--tint:' +
          color(c.r) +
          '">' +
          '<span><strong>' +
          label +
          '</strong><small>' +
          roman(c) +
          '</small></span><span class="description"></span>' +
          wave(c.r, true) +
          '</button>'
        );
      })
      .join('') || '<p>No matching chords. Try another root or family.</p>';
  paintPreview();
}

function choose(index) {
  const c = candidates[index];
  if (same(preview, c)) {
    const i = target();
    const next = chord(c.k, c.r, c.q, state.list[i]?.bars);
    const keyboard = document.activeElement.matches('.tile:focus-visible');
    change((s) => (s.list[i] = next));
    if (keyboard) (all('.tile')[index] ?? $('.tile'))?.focus({ preventScroll: true });
    $('#hint').innerHTML =
      icon('check') + '<span><b>' + symbol(next) + '</b> locked in · Click another chord to preview</span>';
  } else {
    preview = c;
    paintPreview();
    audition(c);
  }
}
function select(i) {
  selected = i;
  preview = null;
  halt();
  render();
}
$('#track').onclick = (e) => {
  const el = e.target.closest('.chord');
  if (el) {
    const i = +el.dataset.i;
    select(i);
    audition(state.list[i]);
  } else if (e.target.closest('#append')) {
    select(-1);
    $('#palette').scrollIntoView({ block: 'nearest' });
    $('.tile')?.focus({ preventScroll: true });
  }
};
$('#edit').onclick = (e) => {
  const action = e.target.closest('button')?.dataset.action;
  if (action === 'done') select(-1);
  if (action === 'delete') change((s) => s.list.splice(selected, 1));
  if (action === 'left' || action === 'right') {
    const i = selected + (action === 'left' ? -1 : 1);
    change((s) => s.list.splice(i, 0, s.list.splice(selected, 1)[0]), i);
  }
};
$('#edit').onchange = (e) => {
  const inv = e.target.id === 'inv';
  change((s) => (s.list[selected][inv ? 'inv' : 'bars'] = +e.target.value), selected);
  if (inv) audition(state.list[selected]);
};
$('#grid').onclick = (e) => {
  const tile = e.target.closest('.tile');
  if (tile) choose(+tile.dataset.n);
};
$('nav').onclick = (e) => {
  const item = e.target.closest('button');
  if (!item) return;
  preview = null;
  tab = item.dataset.tab;
  limit = 48;
  renderGrid();
};
$('.filters').oninput = () => {
  limit = 48;
  preview = null;
  renderGrid();
};
$('#more').onclick = () => {
  limit += 48;
  renderGrid();
};
$('#style').onchange = (e) => change((s) => (s.style = e.target.value), selected);
$('#undo').onclick = () => historyStep(past, future);
$('#redo').onclick = () => historyStep(future, past);
$('#clear').onclick = () => {
  change((s) => (s.list = []));
  notify('Cleared progression · Undo to restore');
};
$('#play').onclick = () => (playing ? halt() : transport());
$('#start').onclick = transport;
$('#loop').onclick = () => {
  state.loop = !state.loop;
  $('#loop').ariaPressed = state.loop;
  preview = null;
  store();
  renderGrid();
  if (playing) transport();
};
$('#meter').onchange = (e) => {
  state.meter = +e.target.value;
  showSelect(e.target, state.meter);
  store();
  if (playing) transport();
};
$('#bpm').onchange = (e) => setBpm(+e.target.value);
$('#bpm').onkeydown = (e) => {
  if (e.key === 'Enter') e.target.blur();
};
$('#faster').onclick = () => setBpm(state.bpm + 1);
$('#slower').onclick = () => setBpm(state.bpm - 1);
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
$('#key').onclick = () => {
  const scope = selected < 0 ? 'next chords' : 'chord ' + (selected + 1);
  modal(
    'Change key',
    '<p>Choose the key for ' +
      scope +
      '. Chord symbols already on the track keep their pitches.</p>' +
      '<select id="keyChoice" aria-label="New key">' +
      options(range(24), keyName) +
      '</select>' +
      '<div class="row"><button class="dark" id="changeKey">Set for ' +
      scope +
      '</button>' +
      '<button class="outline" id="transpose">Transpose all</button></div><p id="transposeInfo"></p>',
  );
  const picker = $('#keyChoice');
  picker.value = key();
  picker.onchange = () => {
    const delta = mod(+picker.value - key() + 6) - 6;
    $('#transpose').disabled = !state.list.length || !delta;
    $('#transposeInfo').textContent =
      'Transpose all shifts every chord and key by ' +
      delta +
      ' semitone' +
      (Math.abs(delta) === 1 ? '' : 's') +
      ' and preserves major and minor modes.';
  };
  picker.onchange();
  $('#changeKey').onclick = () => {
    change((s) => {
      if (selected < 0) s.key = +picker.value;
      else s.list[selected].k = +picker.value;
    }, selected);
    $('#modal').close();
  };
  $('#transpose').onclick = () => {
    const offset = mod(+picker.value - key());
    const shift = (k) => mod(k + offset) + (k >= 12 ? 12 : 0);
    change((s) => {
      for (const c of s.list) {
        c.r = mod(c.r + offset);
        c.k = shift(c.k);
      }
      s.key = shift(s.key);
    }, selected);
    $('#modal').close();
  };
};
$('#help').onclick = () =>
  modal(
    'How to use Chordloom',
    `
  <p><b>Build by ear.</b> Click a chord below the player to hear its notes. Click it again to add it. Start with the example or clear it with the trash button. Undo restores an edit.</p>
  <p><b>Choose a direction.</b> Next chords uses your style, neighbors and position in a four-bar phrase. Blues also follows a twelve-bar form. The Roman numerals show roots relative to the major scale. Lowercase indicates minor or diminished.</p>
  <p><b>Edit the track.</b> Click a colored chord to set its length, choose an inversion, move or replace it. Done returns to adding chords. Change Key to start a new section or transpose the whole progression.</p>
  <p><b>Listen.</b> Space starts or stops playback. Set the tempo from 30 to 260 BPM. Each chord sounds once for its chosen length. Your work saves automatically in this browser.</p>
  <p class="muted"><a href="https://github.com/Tonejs/audio/tree/master/salamander">Salamander Grand Piano</a> by Alexander Holm · <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>. Samples repitched and shaped for playback.</p>`,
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
          change((s) => (s.list[i] = c));
          $('#modal').close();
          notify('Replaced chord ' + (i + 1) + ' with ' + symbol(c));
        },
      });
    };
};
document.addEventListener('keydown', (e) => {
  if ($('#modal').open || e.target.matches('input,select')) return;
  if (e.key === 'Escape') select(-1);
  if (e.code === 'Space' && !e.repeat && !e.target.matches('button:focus-visible')) {
    e.preventDefault();
    $('#play').click();
  }
  if (e.key.toLowerCase() === 'z' && (e.metaKey || e.ctrlKey)) {
    e.preventDefault();
    $(e.shiftKey ? '#redo' : '#undo').click();
  }
});

for (const el of all('[data-icon]')) {
  el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon));
  if (el.ariaLabel && el.classList.contains('icon')) el.title = el.ariaLabel;
}
$('#style').innerHTML = options(Object.keys(styles));
$('#meter').innerHTML = options([2, 3, 4, 5, 6, 7], (n) => n + '/4');
$('#family').innerHTML = '<option value="">All types</option>' + options(families);
render();
