// All sound is synthesised live with WebAudio: no audio files, no
// network, just oscillators and filtered noise shaped into a whistle,
// a boot on the ball and a crowd that roars for a goal.

export function createSoundBank() {
  return { ctx: null, muted: false, cheerNodes: null };
}

function ensureContext(bank) {
  if (!bank.ctx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    bank.ctx = new AudioContext();
  }
  if (bank.ctx.state === 'suspended') bank.ctx.resume();
  return bank.ctx;
}

// Unlock audio on the first user gesture; browsers block it before that.
export function unlockAudio(bank) {
  ensureContext(bank);
}

export function toggleMute(bank) {
  bank.muted = !bank.muted;
  if (bank.muted) stopCheer(bank);
  return bank.muted;
}

// A short low thump: a sine that drops in pitch, like a boot on leather.
export function playKick(bank, hard = false) {
  const ctx = ensureContext(bank);
  if (!ctx || bank.muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(hard ? 150 : 110, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(42, ctx.currentTime + 0.1);
  gain.gain.setValueAtTime(hard ? 0.5 : 0.3, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.13);
}

// The referee's whistle: two quick blasts, or one long blast for full time.
export function playWhistle(bank, blasts = 2) {
  const ctx = ensureContext(bank);
  if (!ctx || bank.muted) return;
  for (let i = 0; i < blasts; i++) {
    const start = ctx.currentTime + i * 0.28;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(2350, start);
    osc.frequency.setValueAtTime(2450, start + 0.05);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.12, start + 0.02);
    gain.gain.setValueAtTime(0.12, start + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.24);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.25);
  }
}

// A rising roar made of filtered noise, held for a couple of seconds.
export function playCheer(bank) {
  const ctx = ensureContext(bank);
  if (!ctx || bank.muted) return;
  stopCheer(bank);
  const length = ctx.sampleRate * 2.4;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 900;
  filter.Q.value = 0.6;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.32, ctx.currentTime + 0.25);
  gain.gain.setValueAtTime(0.32, ctx.currentTime + 1.2);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 2.4);
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
  bank.cheerNodes = { source, gain };
}

export function stopCheer(bank) {
  if (!bank.cheerNodes) return;
  try {
    bank.cheerNodes.source.stop();
  } catch (e) {
    // Already stopped; nothing to silence.
  }
  bank.cheerNodes = null;
}
