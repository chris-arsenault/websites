import { midiNotes } from './harmony.js';

const files = ['C3', 'Ds3', 'Fs3', 'A3', 'C4', 'Ds4', 'Fs4', 'A4', 'C5', 'Ds5', 'Fs5', 'A5', 'C6'];
let context,
  master,
  compressor,
  buses,
  volume = 0.72,
  timer,
  run = 0,
  retime = () => {};
const pianoSamples = new Map();
const guitarCache = new Map();
const active = new Set();

export const instruments = {
  piano: { name: 'Piano', program: 0 },
  acoustic: { name: 'Acoustic', program: 25 },
  electric: { name: 'Electric', program: 27 },
};

export function setVolume(value) {
  volume = value;
  if (master) master.gain.setTargetAtTime(value, context.currentTime, 0.015);
}

function sampleIndex(n) {
  return Math.max(0, Math.min(files.length - 1, Math.round((n - 48) / 3)));
}

function loadPiano(i) {
  if (!pianoSamples.has(i)) {
    pianoSamples.set(
      i,
      fetch('piano/' + files[i] + '.mp3')
        .then((response) => {
          if (!response.ok) throw Error('Sample unavailable');
          return response.arrayBuffer();
        })
        .then((bytes) => context.decodeAudioData(bytes))
        .catch((error) => {
          pianoSamples.delete(i);
          throw error;
        }),
    );
  }
  return pianoSamples.get(i);
}

// Warm stereo room impulse response so notes breathe instead of dropping to dead silence.
function createReverbIR(ctx) {
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * 1.35);
  const buffer = ctx.createBuffer(2, len, sr);
  let seed = 0x51a7c3;
  const next = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 0xffffffff) * 2 - 1;
  };
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const env = Math.exp(-t * 4.4) * Math.min(1, t / 0.012);
      lp = lp * 0.62 + next() * 0.38;
      data[i] = lp * env * 0.32;
    }
    // Subtle early reflections for natural room depth.
    const taps = ch === 0 ? [0.013, 0.026, 0.041, 0.059] : [0.017, 0.031, 0.047, 0.064];
    taps.forEach((sec, idx) => {
      const pos = Math.floor(sec * sr);
      if (pos < len) data[pos] += (idx % 2 ? -1 : 1) * (0.28 / (idx + 1));
    });
  }
  return buffer;
}

function makeTubeCurve() {
  const n = 512;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = Math.tanh(x * 1.65) / Math.tanh(1.65);
  }
  return curve;
}

function initAudio() {
  if (context) return;
  context = new AudioContext();
  master = context.createGain();
  master.gain.value = volume;

  compressor = context.createDynamicsCompressor();
  compressor.threshold.value = -10;
  compressor.knee.value = 18;
  compressor.ratio.value = 3;
  compressor.attack.value = 0.006;
  compressor.release.value = 0.14;
  compressor.connect(master);
  master.connect(context.destination);

  const reverb = context.createConvolver();
  reverb.buffer = createReverbIR(context);
  const reverbFilter = context.createBiquadFilter();
  reverbFilter.type = 'lowpass';
  reverbFilter.frequency.value = 3600;
  reverb.connect(reverbFilter);
  reverbFilter.connect(compressor);

  function makeBus(chain, dryLevel, wetLevel) {
    const input = context.createGain();
    let tail = input;
    for (const node of chain) {
      tail.connect(node);
      tail = node;
    }
    const dry = context.createGain();
    dry.gain.value = dryLevel;
    const wet = context.createGain();
    wet.gain.value = wetLevel;
    tail.connect(dry).connect(compressor);
    tail.connect(wet).connect(reverb);
    return input;
  }

  function eq(type, frequency, gain = 0, Q = 1) {
    const f = context.createBiquadFilter();
    f.type = type;
    f.frequency.value = frequency;
    if (gain) f.gain.value = gain;
    f.Q.value = Q;
    return f;
  }

  // Piano: clean studio warmth with gentle room ambiance.
  const pianoBus = makeBus([eq('highshelf', 4800, -1.2), eq('lowshelf', 160, 1.2)], 0.96, 0.17);

  // Acoustic guitar: wooden body Helmholtz & top-plate resonances + silky top.
  const acousticBus = makeBus(
    [
      eq('highpass', 72, 0, 0.7),
      eq('peaking', 105, 3.6, 2.3),
      eq('peaking', 215, 3.0, 2.6),
      eq('peaking', 430, 1.5, 2.0),
      eq('peaking', 780, -2.6, 1.7),
      eq('peaking', 2800, 2.2, 1.2),
      eq('highshelf', 5600, -3.5),
    ],
    0.94,
    0.22,
  );

  // Clean electric guitar: warm neck-pickup tube preamp + 12" speaker cabinet rolloff.
  const shaper = context.createWaveShaper();
  shaper.curve = makeTubeCurve();
  shaper.oversample = '2x';
  const electricBus = makeBus(
    [
      eq('highpass', 78, 0, 0.7),
      shaper,
      eq('peaking', 175, 2.8, 1.3),
      eq('peaking', 520, -2.2, 1.4),
      eq('peaking', 2100, 2.4, 1.2),
      eq('lowpass', 4300, 0, 0.78),
    ],
    0.92,
    0.28,
  );

  buses = { piano: pianoBus, acoustic: acousticBus, electric: electricBus };
}

// Physically modeled Karplus-Strong plucked string with exact all-pass fractional delay tuning,
// pick-position comb filtering, and frequency-calibrated decay.
function synthGuitarBuffer(midi, type, muted = false) {
  const key = type + ':' + midi + (muted ? ':m' : '');
  if (guitarCache.has(key)) return guitarCache.get(key);

  const sr = context.sampleRate;
  const freq = 440 * 2 ** ((midi - 69) / 12);
  const acoustic = type === 'acoustic';

  // Loop filter stiffness S (0 = bright, 0.5 = warm) and decay time T60.
  const S = muted ? 0.48 : acoustic ? 0.34 : 0.41;
  const pitchNorm = Math.max(0, Math.min(1, (midi - 40) / 36));
  const t60 = muted
    ? 0.085
    : acoustic
      ? 3.3 - pitchNorm * 1.45
      : 4.2 - pitchNorm * 1.5;
  const duration = muted ? 0.2 : Math.min(3.8, t60 * 0.92);
  const length = Math.ceil(sr * duration);

  // Exact delay compensation: D = sr / freq = N + frac + S (group delay of 2-point LP is S).
  const targetDelay = sr / freq - S;
  let N = Math.floor(targetDelay);
  let frac = targetDelay - N;
  if (frac < 0.15) {
    N -= 1;
    frac += 1;
  }
  N = Math.max(4, N);
  const apCoef = (1 - frac) / (1 + frac);

  // Deterministic excitation burst shaped by pick softness and pick-position comb.
  let seed = (midi * 2654435761 + (acoustic ? 17 : 89) + (muted ? 313 : 0)) >>> 0;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 0xffffffff) * 2 - 1;
  };

  const ring = new Float32Array(N);
  const pickSmooth = muted ? 0.42 : acoustic ? 0.54 : 0.68;
  let prev = 0;
  for (let i = 0; i < N; i++) {
    prev = prev * pickSmooth + rand() * (1 - pickSmooth);
    ring[i] = prev;
  }

  // Pick-position comb filter gives authentic plucked string harmonic notches.
  const pickPos = muted ? 0.12 : acoustic ? 0.18 : 0.27;
  const combDelay = Math.max(1, Math.min(N - 1, Math.round(N * pickPos)));
  const raw = ring.slice();
  let mean = 0;
  for (let i = 0; i < N; i++) {
    const delayed = i >= combDelay ? raw[i - combDelay] : 0;
    ring[i] = raw[i] - (muted ? 0.55 : 0.72) * delayed;
    mean += ring[i];
  }
  mean /= N;
  let energy = 0;
  for (let i = 0; i < N; i++) {
    ring[i] -= mean;
    energy += ring[i] * ring[i];
  }
  const norm = energy > 1e-9 ? 0.34 / Math.sqrt(energy / N) : 1;
  for (let i = 0; i < N; i++) ring[i] = Math.max(-0.92, Math.min(0.92, ring[i] * norm));

  // Per-period loss factor calibrated for target T60.
  const decay = Math.min(0.9993, Math.pow(0.001, 1 / Math.max(1, freq * t60)));
  const buffer = context.createBuffer(1, length, sr);
  const out = buffer.getChannelData(0);

  let idx = 0;
  let lpPrev = 0;
  let apPrevIn = 0;
  let apPrevOut = 0;
  const attackSamples = Math.min(length, Math.round(sr * (muted ? 0.002 : 0.0018)));
  const tailSamples = Math.min(length, Math.round(sr * 0.04));

  for (let i = 0; i < length; i++) {
    const x = ring[idx];
    const lp = decay * ((1 - S) * x + S * lpPrev);
    lpPrev = x;
    // 1st-order all-pass fractional delay for accurate intonation.
    const y = apCoef * lp + apPrevIn - apCoef * apPrevOut;
    apPrevIn = lp;
    apPrevOut = y;
    ring[idx] = y;
    if (++idx === N) idx = 0;

    let sample = y;
    if (i < attackSamples) sample *= i / attackSamples;
    else if (i > length - tailSamples) sample *= (length - i) / tailSamples;
    out[i] = sample;
  }

  // Slight loudness balance across fretboard so high strings don't pierce.
  const tilt = 1.0 - pitchNorm * 0.16;
  for (let i = 0; i < length; i++) out[i] *= tilt;

  if (guitarCache.size > 110) guitarCache.delete(guitarCache.keys().next().value);
  guitarCache.set(key, buffer);
  return buffer;
}

// Change the speed of the current playback without losing its place.
export const setTempo = (bpm) => retime(bpm);

export function stop() {
  run++;
  retime = () => {};
  clearInterval(timer);
  for (const voice of active) {
    try {
      const now = context.currentTime;
      voice.envelope.gain.cancelScheduledValues(now);
      voice.envelope.gain.setTargetAtTime(0, now, 0.012);
      voice.source.stop(now + 0.07);
    } catch {
      /* Already ended. */
    }
  }
  active.clear();
}

// Build balanced, idiomatic chord voicings while respecting the user's bass/inversion note.
function voicePiano(c) {
  const raw = midiNotes(c);
  const bassNote = raw[0] >= 53 ? raw[0] - 12 : raw[0]; // F2..E3 (41..52)
  const pcs = [...new Set(raw.map((n) => n % 12))];
  const fifthPc = (c.r + 7) % 12;
  let alt = bassNote + 7;
  if (!pcs.includes(fifthPc) || fifthPc === bassNote % 12) {
    alt = raw[1] ? (raw[1] >= 55 ? raw[1] - 12 : raw[1]) : bassNote + 12;
  } else if (alt > 54) {
    alt -= 12;
  }

  let upper;
  if (raw.length <= 2) {
    upper = [raw[0] + 12, raw[1] ? raw[1] + 12 : raw[0] + 19];
  } else if (raw.length === 3) {
    // Center triads smoothly around middle C (A3..C5) for natural voice leading.
    upper = raw.map((n) => (n < 57 ? n + 12 : n)).sort((a, b) => a - b);
  } else {
    const rest = raw.slice(1);
    if (rest[0] < 53 && rest.at(-1) + 12 <= 76) upper = rest.map((n) => n + 12);
    else upper = rest.map((n) => (n > 77 ? n - 12 : n));
    upper = [...new Set(upper)].sort((a, b) => a - b);
  }

  const all = [bassNote, ...upper.filter((n) => n !== bassNote)].sort((a, b) => a - b);
  return {
    bass: [bassNote],
    altBass: [alt],
    low: all.slice(0, Math.min(3, all.length)),
    upper,
    high: upper.slice(-Math.min(3, upper.length)),
    top: [upper.at(-1)],
    all,
  };
}

function voiceGuitar(c) {
  const raw = midiNotes(c);
  const bassPc = raw[0] % 12;
  const bass = 40 + ((bassPc - 4 + 12) % 12); // E2..Eb3 (40..51)
  const pcs = [...new Set(raw.map((n) => n % 12))];
  const fifthPc = (c.r + 7) % 12;
  const strings = [bass];

  // Supporting lower string (open fifth or octave, avoiding muddy low 3rds below B2).
  let second = null;
  if (pcs.includes(fifthPc) && fifthPc !== bassPc) {
    let cand = bass + ((fifthPc - bassPc + 12) % 12);
    if (cand < 47) cand += 12;
    if (cand <= 57) second = cand;
  }
  if (second === null) {
    const others = pcs
      .filter((pc) => pc !== bassPc)
      .map((pc) => {
        let n = bass + ((pc - bassPc + 12) % 12);
        if (n < 48) n += 12;
        return n;
      })
      .sort((a, b) => a - b);
    second = others[0] ?? bass + 12;
  }
  strings.push(second);

  // Place remaining chord tones in the warm treble guitar zone (E3..A4).
  const placedPcs = new Set(strings.map((n) => n % 12));
  const missing = pcs.filter((pc) => !placedPcs.has(pc));
  const trebleFloor = Math.max(52, strings[1] + 2);
  const trebleCandidates = [];
  for (const pc of missing) {
    let n = trebleFloor + ((pc - (trebleFloor % 12) + 12) % 12);
    if (n > 70) n -= 12;
    trebleCandidates.push(n);
  }
  trebleCandidates.sort((a, b) => a - b);
  for (const n of trebleCandidates) {
    if (strings.length < 6 && n > strings.at(-1) + 1) strings.push(n);
    else if (strings.length < 6 && n + 12 <= 74 && n + 12 > strings.at(-1)) strings.push(n + 12);
  }

  // Fill out triads/4-note chords to a lush 5-6 string open/barre voicing.
  const doubles = [c.r, fifthPc, ...pcs];
  for (const pc of doubles) {
    if (strings.length >= 5) break;
    const minNext = Math.max(55, strings.at(-1) + 2);
    const n = minNext + ((pc - (minNext % 12) + 12) % 12);
    if (n <= 71 && !strings.includes(n)) strings.push(n);
  }
  if (strings.length < 6 && strings.at(-1) <= 64) {
    const topPc = pcs[1] ?? c.r;
    const minNext = strings.at(-1) + 3;
    const n = minNext + ((topPc - (minNext % 12) + 12) % 12);
    if (n <= 72) strings.push(n);
  }

  strings.sort((a, b) => a - b);
  const upper = strings.slice(1);
  return {
    bass: [strings[0]],
    altBass: [strings[1] ?? strings[0]],
    low: strings.slice(0, Math.min(3, strings.length)),
    upper,
    high: strings.slice(-Math.min(3, strings.length)),
    top: [strings.at(-1)],
    all: strings,
  };
}

function voiceChord(c, instrument) {
  return instrument === 'piano' ? voicePiano(c) : voiceGuitar(c);
}

// Each pattern schedules musical hits relative to a bar group (size = 2, 3, or 4 beats).
// Notes ring smoothly by default (ring: true) until chord change or re-strike, eliminating choppy gaps.
const groups = { 2: [2], 3: [3], 4: [4], 5: [3, 2], 6: [3, 3], 7: [4, 3] };

function arpOrder(notes) {
  if (notes.length <= 2) return notes;
  return [...notes, ...notes.slice(1, -1).reverse()];
}

export const patterns = {
  // --- Keys & Comp ---
  'Whole chords': {
    group: 'keys',
    feel: 'Sustained chords',
    play(hit, v, size) {
      hit(0, v.all, { vel: 82, ring: true, strum: 0.018, choke: true });
      if (size === 4) hit(2, v.upper, { vel: 44, ring: true, strum: 0.014 });
    },
  },
  Ballad: {
    group: 'keys',
    feel: 'Warm pulse',
    play(hit, v, size) {
      hit(0, v.bass, { vel: 82, ring: true });
      hit(0.02, v.upper, { vel: 72, ring: true, strum: 0.014 });
      for (let b = 1; b < size; b++) {
        const accent = size === 4 && b === 2;
        hit(b, v.upper, { vel: accent ? 66 : 54, ring: true, strum: 0.01 });
        if (accent) hit(b, v.bass, { vel: 64, ring: true });
      }
      if (size >= 3) hit(size - 0.5, v.top, { vel: 48, ring: true });
    },
  },
  'Pop groove': {
    group: 'keys',
    feel: 'Steady pop comp',
    play(hit, v, size) {
      hit(0, v.bass, { vel: 86, ring: true });
      hit(0, v.upper, { vel: 80, ring: true, strum: 0.008 });
      if (size === 4) {
        hit(1, v.upper, { vel: 60, hold: 0.65, ring: false, strum: 0.006 });
        hit(1.5, v.bass, { vel: 66, ring: true });
        hit(2, v.upper, { vel: 74, ring: true, strum: 0.008 });
        hit(2.5, v.upper, { vel: 58, ring: true, strum: 0.006 });
        hit(3, v.bass, { vel: 70, ring: true });
        hit(3.5, v.upper, { vel: 64, ring: true, strum: 0.008 });
      } else {
        for (let b = 1; b < size; b++) hit(b, v.upper, { vel: 64, ring: true, strum: 0.008 });
        hit(size - 0.5, v.upper, { vel: 56, ring: true });
      }
    },
  },
  'Neo-soul': {
    group: 'keys',
    feel: 'Laid-back roll',
    play(hit, v, size) {
      hit(0, v.bass, { vel: 82, ring: true });
      hit(0.03, v.upper, { vel: 75, ring: true, strum: 0.032 });
      if (size === 4) {
        hit(1.5, v.high, { vel: 52, ring: true, strum: 0.018 });
        hit(2.04, v.all, { vel: 70, ring: true, strum: 0.024 });
        hit(3.5, v.high, { vel: 58, ring: true, strum: 0.015 });
      } else if (size === 3) {
        hit(1.5, v.high, { vel: 54, ring: true, strum: 0.018 });
        hit(2.03, v.upper, { vel: 66, ring: true, strum: 0.02 });
      } else {
        hit(1.5, v.high, { vel: 56, ring: true, strum: 0.016 });
      }
    },
  },
  'Jazz comp': {
    group: 'keys',
    feel: 'Swing comping',
    play(hit, v, size) {
      // Warm sustained bass anchor + classic Charleston swung comping.
      hit(0, v.bass, { vel: 78, ring: true });
      hit(0.01, v.upper, { vel: 74, hold: 1.25, ring: false, strum: 0.014 });
      if (size >= 3) {
        hit(1 + 2 / 3, v.upper, { vel: 66, ring: true, strum: 0.012 });
      }
      if (size === 4) {
        hit(2, v.altBass, { vel: 68, ring: true });
        hit(3 + 2 / 3, v.high, { vel: 56, hold: 0.4, ring: false, strum: 0.008 });
      } else if (size === 2) {
        hit(1 + 2 / 3, v.upper, { vel: 62, ring: true, strum: 0.01 });
      }
    },
  },
  'Bossa nova': {
    group: 'keys',
    feel: 'Bossa comp',
    play(hit, v, size) {
      // Classic Jobim bass pulse (1, 1.75/2, 2.5, 3) beneath clave-inspired upper chords.
      hit(0, v.bass, { vel: 80, ring: true });
      hit(0, v.upper, { vel: 68, ring: true, strum: 0.01 });
      if (size === 4) {
        hit(1.5, v.upper, { vel: 66, ring: true, strum: 0.01 });
        hit(1.5, v.bass, { vel: 58, ring: true });
        hit(2, v.altBass, { vel: 74, ring: true });
        hit(2.5, v.upper, { vel: 64, ring: true, strum: 0.01 });
        hit(3.5, v.altBass, { vel: 58, ring: true });
        hit(3.5, v.high, { vel: 56, ring: true, strum: 0.008 });
      } else {
        hit(1.5, v.upper, { vel: 64, ring: true, strum: 0.01 });
        if (size === 3) hit(2, v.altBass, { vel: 70, ring: true });
      }
    },
  },
  'R&B keys': {
    group: 'keys',
    feel: 'Smooth keys',
    play(hit, v, size) {
      hit(0, v.bass, { vel: 82, ring: true });
      hit(0.02, v.upper, { vel: 76, ring: true, strum: 0.028 });
      if (size === 4) {
        hit(1.5, v.top, { vel: 58, ring: true });
        hit(2.5, v.upper, { vel: 68, ring: true, strum: 0.02 });
        hit(3, v.bass, { vel: 66, ring: true });
        hit(3.5, v.high, { vel: 56, ring: true, strum: 0.014 });
      } else {
        hit(1.5, v.high, { vel: 60, ring: true, strum: 0.016 });
      }
    },
  },
  Arpeggio: {
    group: 'keys',
    feel: 'Flowing arpeggio',
    play(hit, v, size) {
      const seq = arpOrder(v.all);
      const steps = size * 2;
      hit(0, v.bass, { vel: 78, ring: true });
      for (let i = 0; i < steps; i++) {
        const note = seq[i % seq.length];
        const vel = i === 0 ? 74 : i % 2 === 0 ? 64 : 55;
        hit(i * 0.5, [note], { vel, ring: true });
      }
    },
  },
  'Blues shuffle': {
    group: 'keys',
    feel: 'Rolling shuffle',
    play(hit, v, size) {
      for (let b = 0; b < size; b++) {
        const strong = b % 2 === 0;
        hit(b, strong ? v.all : v.upper, { vel: strong ? 82 : 70, hold: 0.72, ring: false, strum: 0.01 });
        if (strong) hit(b, v.bass, { vel: 78, ring: true });
        hit(b + 2 / 3, v.upper, { vel: 58, hold: 0.36, ring: false, strum: 0.008 });
      }
    },
  },
  'Driving eighths': {
    group: 'keys',
    feel: 'Rock pulse',
    play(hit, v, size) {
      hit(0, v.bass, { vel: 88, ring: true });
      for (let i = 0; i < size * 2; i++) {
        const b = i * 0.5;
        const accent = i === 0 || i === 3 || i === 6;
        if (i > 0 && i % 4 === 0) hit(b, v.bass, { vel: 82, ring: true });
        hit(b, accent ? v.all : v.upper, {
          vel: accent ? 84 : i % 2 === 0 ? 68 : 60,
          hold: 0.52,
          ring: false,
          strum: 0.008,
        });
      }
    },
  },

  // --- Guitar & Strum ---
  'Campfire strum': {
    group: 'guitar',
    feel: 'D · D U · U D U',
    play(hit, v, size) {
      if (size === 4) {
        hit(0, v.all, { vel: 86, ring: true, strum: 0.026, choke: true });
        hit(1, v.all, { vel: 78, ring: true, strum: 0.022, choke: true });
        hit(1.5, v.high, { vel: 64, ring: true, strum: -0.018 });
        hit(2.5, v.high, { vel: 68, ring: true, strum: -0.018 });
        hit(3, v.all, { vel: 80, ring: true, strum: 0.022, choke: true });
        hit(3.5, v.high, { vel: 62, ring: true, strum: -0.016 });
      } else if (size === 3) {
        hit(0, v.all, { vel: 86, ring: true, strum: 0.026, choke: true });
        hit(1, v.all, { vel: 74, ring: true, strum: 0.02, choke: true });
        hit(1.5, v.high, { vel: 62, ring: true, strum: -0.016 });
        hit(2, v.all, { vel: 76, ring: true, strum: 0.02, choke: true });
        hit(2.5, v.high, { vel: 60, ring: true, strum: -0.016 });
      } else {
        hit(0, v.all, { vel: 84, ring: true, strum: 0.024, choke: true });
        hit(1, v.all, { vel: 74, ring: true, strum: 0.02, choke: true });
        hit(1.5, v.high, { vel: 62, ring: true, strum: -0.016 });
      }
    },
  },
  'Easy strum': {
    group: 'guitar',
    feel: 'Open folk strum',
    play(hit, v, size) {
      hit(0, v.all, { vel: 84, ring: true, strum: 0.032, choke: true });
      if (size >= 3) {
        hit(1.5, v.high, { vel: 60, ring: true, strum: -0.02 });
        hit(2, v.all, { vel: 76, ring: true, strum: 0.026, choke: true });
      }
      if (size === 4) {
        hit(3, v.upper, { vel: 68, ring: true, strum: 0.022 });
        hit(3.5, v.high, { vel: 58, ring: true, strum: -0.018 });
      } else if (size === 2) {
        hit(1, v.upper, { vel: 70, ring: true, strum: 0.022, choke: true });
      }
    },
  },
  'Percussive strum': {
    group: 'guitar',
    feel: 'Muted groove strum',
    play(hit, v, size) {
      if (size === 4) {
        hit(0, v.all, { vel: 88, ring: true, strum: 0.022, choke: true });
        hit(1, v.upper, { vel: 76, hold: 0.16, ring: false, strum: 0.014, mute: true, choke: true });
        hit(1.5, v.high, { vel: 68, ring: true, strum: -0.016 });
        hit(2.5, v.high, { vel: 72, ring: true, strum: -0.018 });
        hit(3, v.upper, { vel: 78, hold: 0.16, ring: false, strum: 0.014, mute: true, choke: true });
        hit(3.5, v.high, { vel: 64, ring: true, strum: -0.016 });
      } else {
        hit(0, v.all, { vel: 86, ring: true, strum: 0.022, choke: true });
        hit(1, v.upper, { vel: 74, hold: 0.16, ring: false, strum: 0.014, mute: true, choke: true });
        if (size === 3) {
          hit(1.5, v.high, { vel: 64, ring: true, strum: -0.016 });
          hit(2, v.all, { vel: 76, ring: true, strum: 0.02, choke: true });
        }
      }
    },
  },
  'Travis picking': {
    group: 'guitar',
    feel: 'Alternating thumb',
    play(hit, v, size) {
      const hi = v.high;
      const g = hi[0];
      const bStr = hi[Math.min(1, hi.length - 1)];
      const e = hi.at(-1);
      // Alternating thumb bass + syncopated ringing treble strings.
      hit(0, v.bass, { vel: 82, ring: true });
      hit(0, [e], { vel: 70, ring: true });
      hit(0.5, [g], { vel: 58, ring: true });
      if (size >= 2) {
        hit(1, v.altBass, { vel: 74, ring: true });
        hit(1.5, [bStr], { vel: 64, ring: true });
      }
      if (size >= 3) {
        hit(2, v.bass, { vel: 78, ring: true });
        hit(2.5, [e], { vel: 66, ring: true });
      }
      if (size === 4) {
        hit(3, v.altBass, { vel: 72, ring: true });
        hit(3.5, [g], { vel: 58, ring: true });
      }
    },
  },
  'Fingerpick arp': {
    group: 'guitar',
    feel: 'Rolling fingerstyle',
    play(hit, v, size) {
      const s = v.all;
      const pick = (idx) => [s[Math.min(s.length - 1, Math.max(0, idx))]];
      const top = s.length - 1;
      const order = [0, 1, top - 1, top, top - 2, top - 1, 1, top];
      const steps = size * 2;
      for (let i = 0; i < steps; i++) {
        const strIdx = order[i % order.length];
        hit(i * 0.5, pick(strIdx), { vel: i === 0 ? 80 : strIdx === 0 ? 74 : 60 + (i % 2 ? -4 : 4), ring: true });
      }
    },
  },
  'Bossa pluck': {
    group: 'guitar',
    feel: 'Fingerstyle bossa',
    play(hit, v, size) {
      hit(0, v.bass, { vel: 80, ring: true });
      hit(0, v.high, { vel: 68, ring: true, strum: 0.008 });
      if (size === 4) {
        hit(1.5, v.high, { vel: 66, ring: true, strum: 0.008 });
        hit(2, v.altBass, { vel: 74, ring: true });
        hit(2.5, v.high, { vel: 64, hold: 0.8, ring: false, strum: 0.008 });
        hit(3.5, v.altBass, { vel: 58, ring: true });
        hit(3.5, v.high, { vel: 60, ring: true, strum: 0.006 });
      } else {
        hit(1.5, v.high, { vel: 64, ring: true, strum: 0.008 });
        if (size === 3) hit(2, v.altBass, { vel: 72, ring: true });
      }
    },
  },
  'Reggae skank': {
    group: 'guitar',
    feel: 'Offbeat skank',
    play(hit, v, size) {
      hit(0, v.bass, { vel: 82, ring: true });
      for (let b = 0; b < size; b++) {
        if (b === 2) hit(b, v.altBass, { vel: 74, ring: true });
        hit(b + 0.5, v.high, { vel: 78, hold: 0.2, ring: false, strum: -0.015 });
      }
    },
  },
  'Slow strum': {
    group: 'guitar',
    feel: 'Lush slow swell',
    play(hit, v, size) {
      hit(0, v.all, { vel: 80, ring: true, strum: 0.062, choke: true });
      if (size >= 3) {
        hit(size === 4 ? 2.5 : 2, v.high, { vel: 54, ring: true, strum: -0.032 });
      }
    },
  },
};

const styleDefaults = {
  'Neo soul': 'Neo-soul',
  Pop: 'Pop groove',
  Jazz: 'Jazz comp',
  Rock: 'Driving eighths',
  'R&B': 'R&B keys',
  Blues: 'Blues shuffle',
  Folk: 'Easy strum',
  Cinematic: 'Arpeggio',
  Electronic: 'Pop groove',
  'Bossa nova': 'Bossa nova',
};

export const patternForStyle = (style) => styleDefaults[style] ?? 'Ballad';
export const patternFeel = (name) => patterns[name]?.feel ?? '';
export const patternGroup = (name) => patterns[name]?.group ?? 'keys';

// Keep patterns anchored to bar lines even when chord changes fall mid-bar.
function arrange(list, patternName, meter, offset = 0, instrument = 'piano') {
  const pattern = patterns[patternName] ?? patterns.Ballad;
  return list.map((c) => {
    const v = voiceChord(c, instrument);
    const hits = [];
    for (let bar = -(offset % meter); bar < c.beats; bar += meter) {
      let start = bar;
      for (const size of groups[meter]) {
        const end = Math.min(start + size, c.beats);
        if (end > 0 && start < end) {
          const hit = (beat, pitches, opts = {}) => {
            const at = start + beat;
            if (at >= end - 0.001 || (start < 0 && at < 0.25)) return;
            const ring = opts.ring !== false;
            const rawHold = ring ? c.beats - at : (opts.hold ?? 0.65);
            hits.push({
              at,
              pitches,
              hold: Math.max(0.08, Math.min(c.beats - at, rawHold)),
              velocity: Math.max(24, Math.min(120, (opts.vel ?? 76) - (start === bar ? 0 : 5))),
              ring,
              strum: opts.strum ?? (instrument === 'piano' ? 0.007 : 0.022),
              mute: !!opts.mute,
              choke: !!opts.choke,
            });
          };
          pattern.play(hit, v, size, c.beats);
          if (start < 0) {
            hits.unshift({
              at: 0,
              pitches: v.all,
              hold: Math.max(0.25, c.beats),
              velocity: 78,
              ring: true,
              strum: instrument === 'piano' ? 0.01 : 0.024,
              mute: false,
              choke: true,
            });
          }
        }
        start += size;
      }
    }
    hits.sort((a, b) => a.at - b.at);
    if (!hits.length) {
      hits.push({
        at: 0,
        pitches: v.all,
        hold: c.beats,
        velocity: 80,
        ring: true,
        strum: instrument === 'piano' ? 0.01 : 0.024,
        mute: false,
        choke: true,
      });
    }
    // Guarantee every chord tone is heard on very short chords (e.g. half-beat passing chords).
    const missing = v.all.filter((note) => !hits.some((h) => h.pitches.includes(note)));
    if (missing.length && c.beats <= 1.5) {
      hits[0].pitches = [...new Set([...hits[0].pitches, ...missing])].sort((a, b) => a - b);
    }

    // Trim ringing notes cleanly at the next choke strum or re-strike of the same pitch
    // so notes never pile up or phase, while keeping zero silent gaps.
    for (let i = 0; i < hits.length; i++) {
      const h = hits[i];
      if (!h.ring) continue;
      for (let j = i + 1; j < hits.length; j++) {
        const next = hits[j];
        if (next.at <= h.at + 0.01) continue;
        if (next.choke) {
          h.hold = Math.min(h.hold, next.at - h.at);
          break;
        }
      }
    }

    offset += c.beats;
    return hits;
  });
}

// Schedule against the audio clock. UI frames merely follow it.
export async function play(
  list,
  {
    bpm = 96,
    pattern = 'Ballad',
    instrument = 'piano',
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
  const inst = instruments[instrument] ? instrument : 'piano';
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

  initAudio();
  if (context.state !== 'running') {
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

  const parts = preview ? null : arrange(list, pattern, meter, offset, inst);
  events = list.map((c, i) => {
    const duration =
      typeof preview === 'number' ? preview : preview && i === list.length - 1 ? 1.65 : c.beats * seconds;
    const hits = parts
      ? parts[i]
      : [
          {
            at: 0,
            pitches: voiceChord(c, inst).all,
            hold: duration / seconds,
            velocity: 82,
            ring: true,
            strum: inst === 'piano' ? 0.012 : 0.028,
            mute: false,
            choke: true,
          },
        ];
    return { duration, hits };
  });

  const buffers = new Map();
  if (inst === 'piano') {
    const allNotes = events.flatMap((e) => e.hits.flatMap((h) => h.pitches));
    const indices = new Set(allNotes.map(sampleIndex));
    await Promise.all([...indices].map(async (i) => buffers.set(i, await loadPiano(i))));
  } else {
    // Pre-warm guitar strings needed for this progression.
    for (const e of events) {
      for (const h of e.hits) {
        for (const n of h.pitches) synthGuitarBuffer(n, inst, h.mute);
      }
    }
  }
  if (run !== current) return;

  const bus = buses[inst];
  // Track sounding voices by pitch so re-striking the same note damps cleanly.
  const byPitch = new Map();

  function strike(hit, time, chordEnd) {
    const { pitches, hold, velocity, strum, mute, ring } = hit;
    const duration = hold * seconds;
    const count = pitches.length;
    const ordered = strum < 0 ? pitches.slice().reverse() : pitches;
    const step = count > 1 ? Math.abs(strum) / (count - 1) : 0;

    ordered.forEach((note, j) => {
      const startTime = Math.max(context.currentTime + 0.002, time + j * step);
      const source = context.createBufferSource();
      const envelope = context.createGain();

      if (inst === 'piano') {
        const i = sampleIndex(note);
        source.buffer = buffers.get(i);
        source.playbackRate.value = 2 ** ((note - (48 + i * 3)) / 12);
      } else {
        source.buffer = synthGuitarBuffer(note, inst, mute);
      }

      // Gently damp an earlier identical pitch right as it is re-struck.
      const prev = byPitch.get(note);
      if (prev && prev.end > startTime) {
        try {
          prev.envelope.gain.cancelScheduledValues(startTime);
          prev.envelope.gain.setTargetAtTime(0, startTime, 0.016);
          prev.source.stop(startTime + 0.09);
        } catch {
          /* Ignore already-stopped voices. */
        }
      }

      source.connect(envelope).connect(bus);

      // Subtle velocity contour across a chord: warm bass + singing top voice.
      const voiceShade = count > 2 && j === count - 1 ? 1.06 : j === 0 ? 1.03 : 0.94;
      const baseScale = inst === 'piano' ? 0.86 : inst === 'acoustic' ? 0.96 : 0.78;
      const muteScale = mute ? 0.65 : 1;
      const gain = (baseScale * muteScale * voiceShade * velocity) / (86 * Math.sqrt(Math.max(2.2, count)));

      envelope.gain.setValueAtTime(gain, startTime);

      // Natural pedal-lift / string-damp release rather than abrupt mid-bar gate cutoffs.
      const releaseAt = ring ? Math.min(startTime + duration, chordEnd) : startTime + duration;
      const releaseTau = mute ? 0.022 : ring ? (inst === 'piano' ? 0.075 : 0.055) : 0.055;
      const stopTail = mute ? 0.12 : 0.42;

      envelope.gain.setTargetAtTime(0, Math.max(startTime + 0.02, releaseAt), releaseTau);

      const voice = { source, envelope, end: releaseAt + stopTail };
      active.add(voice);
      byPitch.set(note, voice);
      source.onended = () => {
        active.delete(voice);
        if (byPitch.get(note) === voice) byPitch.delete(note);
      };

      source.start(startTime);
      source.stop(Math.max(startTime + 0.05, releaseAt + stopTail));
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
      if (time + hit.hold * seconds > now) strike(hit, time, at + event.duration);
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

export function midi(list, bpm, meter, pattern = 'Ballad', instrument = 'piano') {
  const inst = instruments[instrument] ? instrument : 'piano';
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
    instruments[inst].program,
  );
  const notes = [];
  let start = 0;
  const ticksPerSec = (bpm / 60) * 480;
  arrange(list, pattern, meter, 0, inst).forEach((hits, i) => {
    for (const { at, pitches, hold, velocity, strum, mute } of hits) {
      const ordered = strum < 0 ? pitches.slice().reverse() : pitches;
      const stepTicks = ordered.length > 1 ? Math.round((Math.abs(strum) * ticksPerSec) / (ordered.length - 1)) : 0;
      ordered.forEach((n, j) => {
        const on = Math.round((start + at) * 480) + j * stepTicks;
        const off = Math.max(on + 24, Math.round((start + at + (mute ? Math.min(hold, 0.16) : hold)) * 480));
        notes.push({ time: on, n, velocity: mute ? Math.round(velocity * 0.7) : velocity });
        notes.push({ time: off, n, velocity: 0 });
      });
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
  delay(Math.max(0, start * 480 - last));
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
