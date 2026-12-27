import {
  chord,
  keyName,
  midiNotes,
  mod,
  notes,
  tones,
  symbol,
  atHome,
  scale,
  suggestKey,
} from './harmony.js';

// A sustained chord can occupy parts of two lines. All fragments point to
// one editable event, so a visual break never adds a piano attack.
export function splitLines(list, capacity) {
  const lines = [];
  let line;
  for (const [index, c] of list.entries()) {
    let left = c.beats;
    while (left > 0) {
      if (!line || line.used === capacity) {
        line = { index: lines.length, used: 0, parts: [] };
        lines.push(line);
      }
      const duration = Math.min(left, capacity - line.used);
      line.parts.push({
        index,
        c,
        duration,
        carry: left < c.beats,
        continues: left > duration,
        start: line.used,
      });
      line.used += duration;
      left -= duration;
    }
  }
  return lines;
}

const tension = (c) => /^(7|9|11|13|dim|aug)/.test(c.q) || c.q.includes('sus') || c.q.includes('♭5');
const resolves = (c, next) => next && mod(c.r - next.r) === 7;
const tonic = (c) => chord(c.k, c.k, c.k < 12 ? '' : 'm');
export function analyze(line, list, loop, meter, style = '') {
  const parts = line.parts,
    last = parts.at(-1),
    end = last.c;
  const after = list[last.index + 1] ?? (loop ? list[0] : null);
  const prior = parts.at(-2)?.c;
  const warnings = [];
  const outOfKey = [];
  const changes = [];
  let smooth;
  const held = last.continues;
  const home = symbol(tonic(end));
  let label = 'Open ending',
    summary;
  if (held) {
    label = 'Sustained';
    summary = symbol(end) + ' rings into the next line without a new attack.';
  } else if (atHome(end)) {
    label = 'Resolved';
    summary =
      prior && resolves(prior, end)
        ? symbol(prior) + ' releases into ' + symbol(end) + ', giving the line a clear finish.'
        : symbol(end) + ' rests on the home chord of ' + keyName(end.k) + '.';
  } else if (resolves(end, after) && !/^m(?!aj)/.test(end.q)) {
    label = 'Turnaround';
    summary =
      symbol(end) +
      ' leaves tension that ' +
      symbol(after) +
      ' answers ' +
      (list[last.index + 1] ? 'on the next line.' : 'when the loop repeats.');
  } else if (tension(end) || mod(end.r - end.k) === 7) {
    label = 'Unresolved';
    summary = symbol(end) + ' leaves the ending hanging.';
    warnings.push({
      index: last.index,
      text: 'Try ending on ' + home + ' for a firmer finish, or keep the tension to invite another line.',
    });
  } else {
    summary =
      symbol(end) + ' stops away from home. Compare it with ' + home + ' if you want a stronger finish.';
  }
  for (const part of parts) {
    const { c, index, carry, start } = part;
    if (carry) continue;
    const previous = list[index - 1];
    const pitches = tones(c);
    const where = 'Bar ' + (1 + Math.floor(start / meter)) + ' · ';
    const outside = notes(c).filter((_, i) => !scale(c.k).includes(mod(pitches[i] - c.k)));
    if (outside.length && !(tension(c) && resolves(c, list[index + 1] ?? (loop ? list[0] : null)))) {
      const wistful = mod(c.r - c.k) === 5 && /^m(?!aj)/.test(c.q);
      outOfKey.push({
        index,
        notes: outside,
        text:
          where +
          symbol(c) +
          (wistful ? ' borrows ' : ' uses ') +
          outside.join(', ') +
          ' outside ' +
          keyName(c.k) +
          (wistful ? ' — a wistful dip.' : '.'),
      });
    }
    if (!previous) continue;
    if (c.k !== previous.k) changes.push(where + 'The key moves to ' + keyName(c.k) + '.');
    const jump = midiNotes(c)[0] - midiNotes(previous)[0];
    if (start > 0 && Math.abs(jump) < 8 && symbol(previous) !== symbol(c)) {
      const shared = tones(previous).filter((value) => pitches.includes(value));
      if (shared.length >= 2 && (!smooth || shared.length > smooth.count)) {
        smooth = {
          count: shared.length,
          text:
            symbol(previous) +
            ' and ' +
            symbol(c) +
            ' share ' +
            shared.length +
            ' notes. Listen for how smoothly they connect.',
        };
      }
    }
    if (Math.abs(jump) >= 8) {
      warnings.push({
        index,
        text:
          where +
          symbol(previous) +
          ' to ' +
          symbol(c) +
          ' jumps ' +
          Math.abs(jump) +
          ' semitones in the bass. Try a different bass note for a smoother move.',
      });
    }
  }
  if (smooth) changes.push(smooth.text);
  if (parts.length === 1 && !held)
    changes.push('One chord fills the line. A shorter chord would leave room for a change.');
  const lineChords = parts.filter((p) => !p.carry).map((p) => p.c);
  const sameKey = lineChords.length && lineChords.every((c) => c.k === lineChords[0].k);
  const keyHint = sameKey ? suggestKey(lineChords, lineChords[0].k, style) : null;
  return { label, summary, changes, warnings, outOfKey, keyHint };
}
