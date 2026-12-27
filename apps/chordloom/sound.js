import { midiNotes } from './harmony.js';

const files = ['C3', 'Ds3', 'Fs3', 'A3', 'C4', 'Ds4', 'Fs4', 'A4', 'C5', 'Ds5', 'Fs5', 'A5', 'C6'];
let context,
  master,
  volume = 0.72,
  timer,
  run = 0,
  retime = () => {};
const samples = new Map();
const active = new Set();

export function setVolume(value) {
  volume = value;
  if (master) master.gain.setTargetAtTime(value, context.currentTime, 0.01);
}
function sampleIndex(n) {
  return Math.max(0, Math.min(files.length - 1, Math.round((n - 48) / 3)));
}
function load(i) {
  if (!samples.has(i)) {
    samples.set(
      i,
      fetch('piano/' + files[i] + '.mp3')
        .then((response) => {
          if (!response.ok) throw Error('Sample unavailable');
          return response.arrayBuffer();
        })
        .then((bytes) => context.decodeAudioData(bytes))
        .catch((error) => {
          samples.delete(i);
          throw error;
        }),
    );
  }
  return samples.get(i);
}

// Change the speed of the current playback without losing its place.
export const setTempo = (bpm) => retime(bpm);
export function stop() {
  run++;
  retime = () => {};
  clearInterval(timer);
  for (const { source, envelope } of active) {
    const now = context.currentTime;
    envelope.gain.cancelScheduledValues(now);
    envelope.gain.setTargetAtTime(0, now, 0.012);
    source.stop(now + 0.07);
  }
  active.clear();
}

// Each pattern plays only the current voicing. Times and holds are quarter-note beats.
// A bar of 5, 6 or 7 has a second, lighter group of beats.
const groups = { 2: [2], 3: [3], 4: [4], 5: [3, 2], 6: [3, 3], 7: [4, 3] };
const patterns = {
  'Neo soul': {
    name: 'Laid-back chords',
    play(hit, { bass, upper, all }) {
      hit(0, bass, 1.35, 84);
      hit(0.08, upper, 1.15, 77);
      hit(1.75, upper, 0.17, 49);
      hit(2.05, all, 0.86, 74);
      hit(3.55, upper, 0.28, 61);
    },
  },
  Pop: {
    name: 'Steady piano',
    play(hit, { all, upper }) {
      hit(0, all, 1.36, 88);
      hit(1.5, upper, 0.37, 62);
      hit(2, all, 0.89, 80);
      hit(3, upper, 0.78, 68);
    },
  },
  Jazz: {
    name: 'Swing comping',
    play(hit, { bass, upper, all }) {
      hit(0, bass, 0.88, 76);
      hit(2 / 3, upper, 0.27, 76);
      hit(1, upper, 0.49, 56);
      hit(2, bass, 0.59, 69);
      hit(2 + 2 / 3, all, 0.88, 82);
    },
  },
  Rock: {
    name: 'Driving eighths',
    play(hit, { all, bass, upper }, size) {
      for (let i = 0; i < size; i++) {
        hit(i, all, 0.41, i % 2 ? 101 : 90);
        hit(i + 0.5, i % 2 ? upper : bass, 0.32, 68);
      }
    },
  },
  'R&B': {
    name: 'Syncopated keys',
    play(hit, { all, upper, top, bass }) {
      hit(0, all, 0.65, 80);
      hit(0.75, top, 0.32, 56);
      hit(1.25, upper, 0.98, 73);
      hit(1.75, bass, 1.05, 76);
      hit(2.5, top, 0.38, 64);
      hit(3.25, upper, 0.58, 66);
    },
  },
  Blues: {
    name: 'Shuffle',
    play(hit, { all, upper }, size) {
      for (let i = 0; i < size; i++) {
        hit(i, all, 0.54, i % 2 ? 89 : 83);
        hit(i + 2 / 3, upper, 0.23, 61);
      }
    },
  },
  Folk: {
    name: 'Bass & chords',
    play(hit, { bass, upper }, size) {
      hit(0, bass, 1.44, 81);
      for (let i = 1; i < size; i++) {
        const low = size === 4 && i === 2;
        hit(i, low ? bass : upper, low ? 1.34 : 0.61, low ? 74 : 66);
      }
    },
  },
  Cinematic: {
    name: 'Open arpeggios',
    play(hit, { all }, size) {
      const step = Math.min(0.5, (size - 0.5) / (all.length - 1));
      all.forEach((n, i) => hit(i * step, [n], size - i * step, i ? 58 + i * 2 : 72));
    },
  },
  Electronic: {
    name: 'Offbeat pulses',
    play(hit, { bass, upper }, size) {
      for (let i = 0; i < size; i++) {
        hit(i, bass, 0.28, i ? 68 : 84);
        hit(i + 0.5, upper, 0.25, 83);
      }
    },
  },
  'Bossa nova': {
    name: 'Bossa comping',
    play(hit, { bass, upper }) {
      hit(0, bass, 1.42, 77);
      hit(0, upper, 0.58, 65);
      hit(1.5, bass, 0.36, 56);
      hit(1.5, upper, 0.33, 75);
      hit(2, bass, 1.4, 71);
      hit(2.5, upper, 0.62, 67);
      hit(3.5, bass, 0.32, 56);
    },
  },
};
export const pianoFeel = (style) => patterns[style].name;

// Keep the pattern anchored to bar lines even when changes fall between beats.
// An off-grid chord gets its own attack so it's audible even in a rest.
function arrange(list, style, meter, offset = 0) {
  const pattern = patterns[style];
  return list.map((c) => {
    const all = midiNotes(c);
    const parts = { all, bass: all.slice(0, 1), upper: all.slice(1), top: all.slice(-1) };
    const hits = [];
    for (let bar = -(offset % meter); bar < c.beats; bar += meter) {
      let start = bar;
      for (const size of groups[meter]) {
        const end = Math.min(start + size, c.beats);
        if (end > 0 && start < end) {
          const hit = (beat, pitches, hold, velocity) => {
            const at = start + beat;
            if (at >= end || (start < 0 && at < 0.25)) return;
            hits.push({
              at,
              pitches,
              hold: Math.min(end - at, hold),
              velocity: velocity - (start === bar ? 0 : 6),
            });
          };
          pattern.play(hit, parts, size);
          if (start < 0) {
            const hold = Math.min(0.86, hits[0]?.at ?? end);
            hits.unshift({ at: 0, pitches: all, hold, velocity: 76 });
          }
        }
        start += size;
      }
    }
    // If a quick change cuts off the answer to the bass, include those notes at onset.
    const missing = all.filter((note) => !hits.some((h) => h.pitches.includes(note)));
    if (missing.length) hits[0].pitches = [...hits[0].pitches, ...missing].sort((a, b) => a - b);
    offset += c.beats;
    return hits;
  });
}

// Schedule against the audio clock. UI frames merely follow it.
export async function play(
  list,
  {
    bpm = 96,
    style,
    meter = 4,
    offset = 0,
    loop = false,
    preview = false,
    tick = () => {},
    done = () => {},
  } = {},
) {
  stop();
  const current = run;
  const scheduled = [];
  let seconds = 60 / bpm,
    events = [],
    at = 0;
  retime = (next) => {
    const ratio = 60 / next / seconds;
    seconds *= ratio;
    if (!events.length) return;
    const now = context.currentTime;
    at = now + (at - now) * ratio;
    for (const e of scheduled) {
      e.at = now + (e.at - now) * ratio;
      e.duration *= ratio;
    }
    for (const e of events) e.duration *= ratio;
  };
  if (!context) {
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = volume;
    master.connect(context.destination);
  }
  if (context.state !== 'running') {
    // Some browsers leave resume pending when no audio output is available.
    let timeout;
    try {
      await Promise.race([
        context.resume(),
        new Promise((_, reject) => {
          timeout = setTimeout(() => reject(new Error('Audio output unavailable')), 4000);
        }),
      ]);
    } catch (error) {
      if (run !== current) return;
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }
  if (run !== current) return;
  const parts = preview ? null : arrange(list, style, meter, offset);
  events = list.map((c, i) => {
    const duration =
      typeof preview === 'number' ? preview : preview && i === list.length - 1 ? 1.55 : c.beats * seconds;
    const hits = parts
      ? parts[i]
      : [{ at: 0, pitches: midiNotes(c), hold: duration / seconds, velocity: 82 }];
    return { duration, hits };
  });
  const buffers = new Map();
  const indices = new Set(list.flatMap(midiNotes).map(sampleIndex));
  await Promise.all([...indices].map(async (i) => buffers.set(i, await load(i))));
  if (run !== current) return;

  function strike({ pitches, hold, velocity }, time) {
    const duration = hold * seconds;
    pitches.forEach((note, j) => {
      const i = sampleIndex(note);
      const source = context.createBufferSource();
      const envelope = context.createGain();
      source.buffer = buffers.get(i);
      source.playbackRate.value = 2 ** ((note - (48 + i * 3)) / 12);
      source.connect(envelope).connect(master);
      const voice = { source, envelope };
      active.add(voice);
      source.onended = () => active.delete(voice);
      envelope.gain.value = (0.85 * velocity) / (82 * Math.sqrt(Math.max(2, pitches.length)));
      envelope.gain.setTargetAtTime(0, time + duration * 0.96, Math.min(0.085, duration * 0.2));
      source.start(time + j * 0.003);
      source.stop(time + duration + 0.55);
    });
  }
  at = context.currentTime + 0.025;
  let index = 0,
    stroke = 0;
  function pump() {
    const now = context.currentTime;
    while (at <= now + 0.14 && index < events.length) {
      const event = events[index];
      const hit = event.hits[stroke];
      const time = at + hit.at * seconds;
      if (time > now + 0.14) break;
      if (!stroke) scheduled.push({ index, at, duration: event.duration });
      if (time + hit.hold * seconds > now) strike(hit, time);
      if (++stroke < event.hits.length) continue;
      stroke = 0;
      at += event.duration;
      if (++index === events.length && loop) index = 0;
    }
    while (scheduled.length && scheduled[0].at + scheduled[0].duration <= now) scheduled.shift();
    if (scheduled[0]) {
      const e = scheduled[0];
      tick(e.index, Math.max(0, (now - e.at) / e.duration));
    } else if (index === events.length) {
      clearInterval(timer);
      done();
    }
  }
  timer = setInterval(pump, 25);
  pump();
}

export function midi(list, bpm, meter, style) {
  const track = [];
  function delay(ticks) {
    const data = [ticks & 127];
    while ((ticks >>= 7)) data.unshift((ticks & 127) | 128);
    track.push(...data);
  }
  const tempo = Math.round(60000000 / bpm);
  track.push(
    0,
    255,
    81,
    3,
    tempo >> 16,
    (tempo >> 8) & 255,
    tempo & 255,
    0,
    255,
    88,
    4,
    meter,
    2,
    24,
    8,
    0,
    192,
    0,
  );
  const notes = [];
  let start = 0;
  arrange(list, style, meter).forEach((hits, i) => {
    for (const { at, pitches, hold, velocity } of hits) {
      for (const n of pitches) {
        notes.push({ time: Math.round((start + at) * 480), n, velocity });
        notes.push({ time: Math.round((start + at + hold) * 480), n, velocity: 0 });
      }
    }
    start += list[i].beats;
  });
  // Release notes before a repeated attack on the same tick. Include trailing rests.
  notes.sort((a, b) => a.time - b.time || a.velocity - b.velocity);
  let last = 0;
  for (const { time, n, velocity } of notes) {
    delay(time - last);
    track.push(velocity ? 144 : 128, n, velocity);
    last = time;
  }
  delay(start * 480 - last);
  track.push(255, 47, 0);
  const length = track.length;
  return new Uint8Array([
    77,
    84,
    104,
    100,
    0,
    0,
    0,
    6,
    0,
    0,
    0,
    1,
    1,
    224,
    77,
    84,
    114,
    107,
    length >>> 24,
    length >>> 16,
    length >>> 8,
    length,
    ...track,
  ]);
}
