// Tiny WebAudio synth for Kepulauan Senja: no audio files, everything is
// generated with oscillators, so the game ships zero network requests.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    return null;
  }
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, dur, type = 'sine', vol = 0.12, when = 0, slideTo = 0) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function sfxCoin() {
  tone(880, 0.09, 'sine', 0.1);
  tone(1318, 0.14, 'sine', 0.09, 0.07);
}

export function sfxShell() {
  tone(660, 0.12, 'triangle', 0.1);
  tone(990, 0.16, 'triangle', 0.08, 0.08);
}

export function sfxLantern() {
  tone(523, 0.18, 'sine', 0.11);
  tone(659, 0.18, 'sine', 0.11, 0.1);
  tone(784, 0.3, 'sine', 0.11, 0.2);
}

export function sfxQuest() {
  tone(392, 0.14, 'triangle', 0.11);
  tone(523, 0.14, 'triangle', 0.11, 0.1);
  tone(659, 0.22, 'triangle', 0.11, 0.2);
}

export function sfxSplash() {
  tone(300, 0.18, 'sine', 0.07, 0, 140);
}

export function sfxTalk() {
  tone(440, 0.08, 'square', 0.04);
}

export function sfxWin() {
  const notes = [523, 659, 784, 1046, 784, 1046];
  notes.forEach((n, i) => tone(n, 0.25, 'triangle', 0.11, i * 0.13));
}

export function sfxStep() {
  tone(180, 0.05, 'sine', 0.02);
}
