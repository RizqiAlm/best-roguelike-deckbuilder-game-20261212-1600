// audio-synth.js — WebAudio synthesis: bee buzz, sting, honey chime,
// the queen's low drone. No audio files; everything is oscillators and
// filtered noise, created lazily on first user gesture.

let ac = null;
let muted = false;
let droneNodes = null;

export function setMuted(m) {
  muted = m;
  if (m) stopQueenDrone();
}
export function isMuted() { return muted; }

function ctx() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const a = ctx(); if (!a) return;
  const t0 = a.currentTime + delay;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, freq, gain = 0.1, delay = 0) {
  if (muted) return;
  const a = ctx(); if (!a) return;
  const t0 = a.currentTime + delay;
  const len = Math.floor(a.sampleRate * dur);
  const buffer = a.createBuffer(1, len, a.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource(); src.buffer = buffer;
  const filter = a.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = 1.1;
  const g = a.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(a.destination);
  src.start(t0);
}

// A short angry buzz: sawtooth wobbling around 190 Hz.
export function buzzSting(big = false) {
  if (muted) return;
  const a = ctx(); if (!a) return;
  const t0 = a.currentTime;
  const osc = a.createOscillator();
  const lfo = a.createOscillator();
  const lfoGain = a.createGain();
  const g = a.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(big ? 150 : 205, t0);
  osc.frequency.exponentialRampToValueAtTime(big ? 90 : 130, t0 + 0.28);
  lfo.frequency.value = 32; lfoGain.gain.value = 26;
  lfo.connect(lfoGain).connect(osc.frequency);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(big ? 0.16 : 0.1, t0 + 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.32);
  const filter = a.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 1400;
  osc.connect(filter).connect(g).connect(a.destination);
  osc.start(t0); lfo.start(t0);
  osc.stop(t0 + 0.36); lfo.stop(t0 + 0.36);
  noiseBurst(0.12, 2600, 0.05);
}

// Card played: soft paper snap. Honey cards get a warm chime on top.
export function cardSnap(honey = false) {
  noiseBurst(0.07, 1800, 0.06);
  if (honey) honeyChime();
}

export function honeyChime() {
  tone(880, 0.35, 'sine', 0.07);
  tone(1318, 0.45, 'sine', 0.055, null, 0.07);
  tone(1760, 0.5, 'sine', 0.04, null, 0.14);
}

// HONEY RUSH: rising golden arpeggio.
export function honeyRush() {
  [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, 'triangle', 0.1, null, i * 0.07));
  buzzSting(true);
}

export function blockThud() { tone(140, 0.16, 'sine', 0.14, 80); noiseBurst(0.08, 500, 0.05); }
export function hurtThud() { tone(96, 0.3, 'sine', 0.18, 55); noiseBurst(0.16, 320, 0.1); }
export function coinClink() { tone(1568, 0.12, 'square', 0.035); tone(2093, 0.2, 'square', 0.03, null, 0.05); }
export function uiClick() { tone(660, 0.07, 'triangle', 0.05); }
export function victoryFanfare() {
  [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.55, 'triangle', 0.1, null, i * 0.14));
}
export function defeatDrone() {
  tone(196, 1.4, 'sawtooth', 0.07, 98);
  tone(147, 1.6, 'sine', 0.1, 73, 0.1);
}

// The queen's presence: a low beating drone under boss fights.
export function startQueenDrone() {
  if (muted || droneNodes) return;
  const a = ctx(); if (!a) return;
  const osc1 = a.createOscillator(); osc1.type = 'sawtooth'; osc1.frequency.value = 82;
  const osc2 = a.createOscillator(); osc2.type = 'sawtooth'; osc2.frequency.value = 83.7;
  const filter = a.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 320;
  const g = a.createGain(); g.gain.value = 0.028;
  osc1.connect(filter); osc2.connect(filter);
  filter.connect(g).connect(a.destination);
  osc1.start(); osc2.start();
  droneNodes = { osc1, osc2, g };
}

export function stopQueenDrone() {
  if (!droneNodes) return;
  const { osc1, osc2, g } = droneNodes;
  try {
    g.gain.linearRampToValueAtTime(0.0001, ac.currentTime + 0.4);
    osc1.stop(ac.currentTime + 0.45); osc2.stop(ac.currentTime + 0.45);
  } catch { /* already stopped */ }
  droneNodes = null;
}
