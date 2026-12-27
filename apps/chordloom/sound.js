import { midiNotes } from './harmony.js';

const files = ['C3', 'Ds3', 'Fs3', 'A3', 'C4', 'Ds4', 'Fs4', 'A4', 'C5', 'Ds5', 'Fs5', 'A5', 'C6'];
let context,
  master,
  volume = 0.72,
  timer,
  run = 0;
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

export function stop() {
  run++;
  clearInterval(timer);
  for (const { source, envelope } of active) {
    const now = context.currentTime;
    envelope.gain.cancelScheduledValues(now);
    envelope.gain.setTargetAtTime(0, now, 0.012);
    source.stop(now + 0.07);
  }
  active.clear();
}

// Schedule against the audio clock. UI frames merely follow it.
export async function play(
  list,
  { bpm = 96, loop = false, preview = false, tick = () => {}, done = () => {} } = {},
) {
  stop();
  const current = run;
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
  const events = list.map((c, i) => ({
    pitches: midiNotes(c),
    // Only the candidate gets the solo audition length. Time its lead-in in beats.
    duration:
      typeof preview === 'number' ? preview : preview && i === list.length - 1 ? 1.55 : (c.beats * 60) / bpm,
  }));
  const buffers = new Map();
  const indices = new Set(events.flatMap((e) => e.pitches.map(sampleIndex)));
  await Promise.all([...indices].map(async (i) => buffers.set(i, await load(i))));
  if (run !== current) return;

  function strike({ pitches, duration }, time) {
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
      envelope.gain.value = 0.85 / Math.sqrt(pitches.length);
      envelope.gain.setTargetAtTime(0, time + duration * 0.96, 0.085);
      source.start(time + j * 0.003);
      source.stop(time + duration + 0.55);
    });
  }
  let at = context.currentTime + 0.025,
    index = 0;
  const scheduled = [];
  function pump() {
    const now = context.currentTime;
    while (at <= now + 0.14 && index < events.length) {
      const event = events[index];
      if (at + event.duration > now) {
        strike(event, at);
        scheduled.push({ index, at, duration: event.duration });
      }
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

export function midi(list, bpm, meter) {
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
  for (const c of list) {
    const pitches = midiNotes(c);
    pitches.forEach((n) => track.push(0, 144, n, 82));
    pitches.forEach((n, i) => {
      delay(i ? 0 : 480 * c.beats);
      track.push(128, n, 0);
    });
  }
  track.push(0, 255, 47, 0);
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
