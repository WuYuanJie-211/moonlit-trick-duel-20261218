// Tiny generated table sounds (WebAudio, no files): card taps, trick wins, and a moonlit flourish.

let ctx = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type = "sine", gain = 0.08) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, ac.currentTime + start);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(ac.currentTime + start);
  osc.stop(ac.currentTime + start + dur + 0.02);
}

export function setMuted(value) {
  muted = value;
  return muted;
}

export function isMuted() {
  return muted;
}

export function playCardSound(golden = false) {
  tone(golden ? 880 : 520, 0, 0.09, "triangle", 0.06);
  if (golden) tone(1320, 0.07, 0.16, "sine", 0.07);
}

export function playTrickSound(won) {
  if (won) {
    tone(659, 0, 0.12, "triangle", 0.07);
    tone(988, 0.09, 0.18, "triangle", 0.07);
  } else {
    tone(392, 0, 0.14, "sine", 0.06);
    tone(294, 0.1, 0.2, "sine", 0.06);
  }
}

export function playDealSound() {
  for (let i = 0; i < 4; i++) tone(440 + i * 60, i * 0.05, 0.07, "triangle", 0.04);
}

export function playFlourishSound(won) {
  const notes = won ? [523, 659, 784, 1047, 1319] : [440, 392, 330, 262];
  notes.forEach((n, i) => tone(n, i * 0.11, 0.24, "triangle", 0.07));
}
