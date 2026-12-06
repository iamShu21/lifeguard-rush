// Sound effects and music made by code with the Web Audio API, so the game
// has sound without any audio files. Each effect is a small recipe of
// beeps (oscillators) and hisses (filtered noise). Real audio files listed
// in src/audio-list.js always take priority over these.

let ctx = null;
let master = null;
let sfxBus = null;
let musicBus = null;
let noiseBuf = null;

// Set up the audio graph once, reusing Phaser's audio context if it has one.
function init(scene) {
  if (ctx) return ctx;
  ctx = scene?.sound?.context ?? new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain();
  master.gain.value = 0.8;
  master.connect(ctx.destination);
  sfxBus = ctx.createGain();
  musicBus = ctx.createGain();
  sfxBus.connect(master);
  musicBus.connect(master);
  // Two seconds of white noise, used for splashes, whooshes, waves and drums.
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = noiseBuf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  // Browsers keep audio paused until the player clicks or presses a key.
  const resume = () => { if (ctx.state === 'suspended') ctx.resume(); };
  window.addEventListener('pointerdown', resume);
  window.addEventListener('keydown', resume);
  window.addEventListener('touchstart', resume);
  return ctx;
}

// One note. f: frequency in Hz, at: start time, d: length in seconds.
function tone(bus, { f, to = null, at = 0, d = 0.15, type = 'sine', vol = 0.3, attack = 0.005, vibrato = 0 }) {
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + d);
  if (vibrato) {
    const lfo = ctx.createOscillator();
    const lg = ctx.createGain();
    lfo.frequency.value = vibrato;
    lg.gain.value = f * 0.03;
    lfo.connect(lg).connect(osc.frequency);
    lfo.start(t);
    lfo.stop(t + d + 0.05);
  }
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  osc.connect(g).connect(bus);
  osc.start(t);
  osc.stop(t + d + 0.05);
}

// A burst of filtered noise. filter: 'lowpass' | 'highpass' | 'bandpass'.
function noise(bus, { at = 0, d = 0.2, vol = 0.3, filter = 'lowpass', f = 1200, to = null, attack = 0.005 }) {
  const t = ctx.currentTime + at;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.playbackRate.value = 0.8 + Math.random() * 0.4;
  const flt = ctx.createBiquadFilter();
  flt.type = filter;
  flt.frequency.setValueAtTime(f, t);
  if (to) flt.frequency.exponentialRampToValueAtTime(to, t + d);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  src.connect(flt).connect(g).connect(bus);
  src.start(t, Math.random());
  src.stop(t + d + 0.05);
}

const N = (semis) => 440 * 2 ** ((semis - 9) / 12); // semitones from C4 → Hz (0 = C4)

// Every sound effect the game asks for. r: pitch multiplier, v: volume.
const RECIPES = {
  click: (r, v) => tone(sfxBus, { f: 700 * r, to: 900 * r, d: 0.06, type: 'square', vol: 0.12 * v }),
  fix: (r, v) => {
    tone(sfxBus, { f: N(12) * r, d: 0.12, type: 'triangle', vol: 0.3 * v });
    tone(sfxBus, { f: N(19) * r, at: 0.07, d: 0.2, type: 'triangle', vol: 0.3 * v });
    tone(sfxBus, { f: N(24) * r, at: 0.07, d: 0.25, type: 'sine', vol: 0.12 * v });
  },
  combo: (r, v) => tone(sfxBus, { f: N(24) * r, d: 0.18, type: 'sine', vol: 0.25 * v }),
  miss: (r, v) => {
    tone(sfxBus, { f: 330 * r, to: 110 * r, d: 0.35, type: 'square', vol: 0.15 * v });
    noise(sfxBus, { d: 0.2, vol: 0.12 * v, f: 600 });
  },
  splash: (r, v) => {
    noise(sfxBus, { d: 0.45, vol: 0.35 * v, f: 3000 * r, to: 300, attack: 0.01 });
    tone(sfxBus, { f: 500 * r, to: 180 * r, d: 0.15, vol: 0.12 * v });
  },
  grab: (r, v) => tone(sfxBus, { f: 300 * r, to: 700 * r, d: 0.14, type: 'triangle', vol: 0.3 * v }),
  dash: (r, v) => noise(sfxBus, { d: 0.18, vol: 0.25 * v, filter: 'bandpass', f: 800 * r, to: 3000 * r, attack: 0.03 }),
  whistle: (r, v) => {
    tone(sfxBus, { f: 2300 * r, d: 0.22, vol: 0.2 * v, vibrato: 28 });
    tone(sfxBus, { f: 2300 * r, at: 0.26, d: 0.4, vol: 0.2 * v, vibrato: 28 });
    noise(sfxBus, { d: 0.66, vol: 0.05 * v, filter: 'highpass', f: 4000 });
  },
  gull: (r, v) => {
    tone(sfxBus, { f: 1100 * r, to: 700 * r, d: 0.18, type: 'sawtooth', vol: 0.08 * v, vibrato: 40 });
    tone(sfxBus, { f: 1200 * r, to: 650 * r, at: 0.22, d: 0.22, type: 'sawtooth', vol: 0.08 * v, vibrato: 40 });
  },
  reunite: (r, v) => [0, 4, 7, 12].forEach((s, i) => tone(sfxBus, {
    f: N(12 + s) * r, at: i * 0.08, d: 0.3, type: 'triangle', vol: 0.25 * v,
  })),
  flag: (r, v) => {
    tone(sfxBus, { f: 160 * r, to: 70 * r, d: 0.2, vol: 0.4 * v });
    noise(sfxBus, { at: 0.05, d: 0.25, vol: 0.15 * v, filter: 'bandpass', f: 1500 });
    tone(sfxBus, { f: N(19) * r, at: 0.12, d: 0.2, type: 'triangle', vol: 0.15 * v });
  },
  countdown: (r, v) => tone(sfxBus, { f: 523 * r, d: 0.16, type: 'square', vol: 0.12 * v }),
  go: (r, v) => {
    tone(sfxBus, { f: 1046 * r, d: 0.4, type: 'square', vol: 0.12 * v });
    tone(sfxBus, { f: 1568 * r, d: 0.4, type: 'triangle', vol: 0.12 * v });
  },
  rush: (r, v) => [0, 4, 7, 12, 16, 19].forEach((s, i) => tone(sfxBus, {
    f: N(12 + s) * r, at: i * 0.05, d: 0.18, type: 'square', vol: 0.09 * v,
  })),
  win: (r, v) => [[0, 0], [4, 0.12], [7, 0.24], [12, 0.36]].forEach(([s, at], i) => {
    tone(sfxBus, { f: N(12 + s) * r, at, d: i === 3 ? 0.8 : 0.2, type: 'triangle', vol: 0.28 * v });
    if (i === 3) tone(sfxBus, { f: N(16) * r, at, d: 0.8, type: 'triangle', vol: 0.18 * v });
  }),
  lose: (r, v) => [7, 4, 0, -5].forEach((s, i) => tone(sfxBus, {
    f: N(s) * r, at: i * 0.18, d: i === 3 ? 0.7 : 0.22, type: 'square', vol: 0.12 * v,
  })),
  star: (r, v) => {
    tone(sfxBus, { f: 1320 * r, d: 0.6, vol: 0.22 * v });
    tone(sfxBus, { f: 2640 * r, d: 0.3, vol: 0.08 * v });
  },
};

// ------------------------------------------------------------------ music
// A bright, looping beach tune: ukulele-style chords, a bouncy bass, a
// simple melody and soft shaker, played by a small step sequencer.
const BPM = 118;
const STEP = 60 / BPM / 2;                 // eighth notes
// I - vi - IV - V in C major, two bars each, as semitones from C3.
const CHORDS = [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]];
// Melody over 4 chords x 8 steps; null = rest. Semitones from C5.
const MELODY = [
  [7, null, 9, 7, 4, null, 2, null], [0, null, 2, 4, null, null, 0, null],
  [5, null, 4, 5, 9, null, 7, null], [7, 5, 4, 2, null, null, null, null],
  [7, null, 9, 7, 4, null, 7, null], [12, null, 9, 7, null, null, 4, null],
  [5, null, 4, 2, 0, null, 2, null], [4, null, 2, null, 0, null, null, null],
];
let music = null;

function startMusic() {
  if (music) return;
  music = { step: 0, next: ctx.currentTime + 0.1 };
  const schedule = () => {
    while (music.next < ctx.currentTime + 0.25) {
      playStep(music.step, music.next - ctx.currentTime);
      music.step = (music.step + 1) % 64;
      music.next += STEP;
    }
  };
  music.timer = setInterval(schedule, 60);
  schedule();
}

function playStep(step, at) {
  const bar = Math.floor(step / 8);          // 0..7
  const beat = step % 8;
  const chord = CHORDS[Math.floor(bar / 2) % 4];
  const c3 = N(-12);
  const f = (s, base) => base * 2 ** (s / 12);
  // Bass on beats 1 and 3, with a little pickup.
  if (beat === 0 || beat === 4) tone(musicBus, { f: f(chord[0], c3) / 2, at, d: STEP * 1.8, type: 'triangle', vol: 0.32 });
  if (beat === 7) tone(musicBus, { f: f(chord[2], c3) / 2, at, d: STEP * 0.9, type: 'triangle', vol: 0.2 });
  // Ukulele strums on the off-beats.
  if (beat % 2 === 1) {
    chord.forEach((s, i) => tone(musicBus, {
      f: f(s, c3) * 2, at: at + i * 0.012, d: STEP * 0.9, type: 'square', vol: 0.025,
    }));
  }
  // Melody.
  const m = MELODY[bar][beat];
  if (m !== null) tone(musicBus, { f: f(m, N(12)), at, d: STEP * 1.6, type: 'triangle', vol: 0.11 });
  // Shaker on every eighth, louder on the off-beats.
  noise(musicBus, { at, d: 0.05, vol: beat % 2 ? 0.05 : 0.025, filter: 'highpass', f: 7000 });
}

// ---------------------------------------------------------------- waves
let waves = null;

function startWaves() {
  if (waves) return;
  // Looping noise through a soft filter, swelling in and out like surf.
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const flt = ctx.createBiquadFilter();
  flt.type = 'lowpass';
  flt.frequency.value = 500;
  const swell = ctx.createGain();
  swell.gain.value = 0.12;
  const lfo = ctx.createOscillator();
  const depth = ctx.createGain();
  lfo.frequency.value = 0.13;
  depth.gain.value = 0.09;
  lfo.connect(depth).connect(swell.gain);
  const out = ctx.createGain();
  src.connect(flt).connect(swell).connect(out).connect(sfxBus);
  src.start();
  lfo.start();
  waves = { out };
}

export const Synth = {
  has: (key) => key in RECIPES || key === 'music' || key === 'waves',

  play(scene, key, rate = 1, volume = 1) {
    if (!init(scene) || !RECIPES[key]) return;
    RECIPES[key](rate, volume);
  },

  loop(scene, key, base = 1) {
    if (!init(scene)) return;
    if (key === 'music') startMusic();
    if (key === 'waves') { startWaves(); waves.out.gain.value = base; }
  },

  // Volumes from the Settings menu (0..1).
  setVolumes(sfx, musicVol) {
    if (!ctx) return;
    sfxBus.gain.value = sfx;
    musicBus.gain.value = musicVol;
  },
};
