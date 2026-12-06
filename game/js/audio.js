// audio.js — every sound in the game is synthesised with WebAudio.
// No audio files, no network: oscillators and filtered noise buffers only.

let audioCtx = null;
let rainNodes = null;

export function ensureAudio() {
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') void audioCtx.resume();
    return audioCtx;
  } catch {
    return null;
  }
}

function tone(freq, dur, type, gain, when = 0, slideTo = null) {
  const ctx = ensureAudio();
  if (!ctx) return;
  try {
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch {
    // Sound is garnish; a failed beep must never break the game.
  }
}

// Soft two-note chime when Mira picks something up.
export function playChime() {
  tone(880, 0.22, 'sine', 0.12);
  tone(1318, 0.34, 'sine', 0.09, 0.09);
}

// Short wooden click when a hotspot is used.
export function playClick() {
  tone(220, 0.07, 'triangle', 0.14);
  tone(165, 0.09, 'triangle', 0.08, 0.02);
}

// Low warm hum when the lamp is lit and on the win screen.
export function playLampHum() {
  tone(110, 1.6, 'sine', 0.1);
  tone(165, 1.6, 'sine', 0.06, 0.05);
  tone(220, 1.2, 'sine', 0.05, 0.1);
}

// A dull thunk for the chest lid and the shutter slamming shut.
export function playThud() {
  tone(90, 0.18, 'sine', 0.22, 0, 55);
  tone(140, 0.1, 'triangle', 0.1);
}

// Rain ambience: looped filtered noise, quiet, started on first gesture.
export function playRainAmbience() {
  const ctx = ensureAudio();
  if (!ctx || rainNodes) return;
  try {
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    const gain = ctx.createGain();
    gain.gain.value = 0.035;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
    rainNodes = { src, gain };
  } catch {
    rainNodes = null;
  }
}

// The rain eases as the storm breaks: lower the ambience gain per stage.
export function setRainLevel(stage) {
  if (!rainNodes) return;
  try {
    const level = [0.035, 0.022, 0.01, 0.0][stage] ?? 0.035;
    rainNodes.gain.gain.linearRampToValueAtTime(level, (audioCtx?.currentTime ?? 0) + 1.5);
  } catch {
    // Never break the game over a fader.
  }
}
