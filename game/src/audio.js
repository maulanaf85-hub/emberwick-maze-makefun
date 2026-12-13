// Procedural WebAudio: dripping water, a low bell toll on each floor, and
// small bright sounds for gems, keys, flares and warden hits. No audio files.

let ctx = null;
let muted = false;
let dripTimer = null;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, seconds, { type = 'sine', gain = 0.12, slide = 0, delay = 0 } = {}) {
  if (muted || !ensure()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + seconds);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

export const sfx = {
  step() { tone(140 + Math.random() * 40, 0.05, { type: 'triangle', gain: 0.015 }); },
  gem(n) { tone(880 + n * 60, 0.16, { gain: 0.07 }); tone(1320 + n * 60, 0.2, { gain: 0.04, delay: 0.05 }); },
  key() { tone(1560, 0.12, { type: 'square', gain: 0.035 }); tone(2090, 0.22, { gain: 0.05, delay: 0.09 }); },
  door() { tone(110, 0.5, { type: 'sawtooth', gain: 0.05, slide: -50 }); tone(330, 0.3, { gain: 0.04, delay: 0.18 }); },
  flare() { tone(500, 0.45, { type: 'sawtooth', gain: 0.045, slide: 900 }); },
  hurt() { tone(220, 0.3, { type: 'sawtooth', gain: 0.09, slide: -140 }); },
  trap() { tone(1900, 0.08, { type: 'square', gain: 0.05 }); tone(160, 0.25, { gain: 0.08, delay: 0.04 }); },
  relic() { [660, 880, 1100, 1320].forEach((f, i) => tone(f, 0.35, { gain: 0.06, delay: i * 0.09 })); },
  bell(deep = 1) {
    const base = 196 / deep;
    tone(base, 2.4, { gain: 0.14 });
    tone(base * 2.76, 1.6, { gain: 0.05 });
    tone(base * 5.4, 0.8, { gain: 0.02 });
  },
  victory() { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.7, { gain: 0.08, delay: i * 0.16 })); },
  defeat() { [330, 262, 196, 131].forEach((f, i) => tone(f, 0.8, { gain: 0.08, delay: i * 0.22 })); },
};

export function startAmbience() {
  if (dripTimer || !ensure()) return;
  const drip = () => {
    if (!muted) tone(900 + Math.random() * 700, 0.09, { gain: 0.012, slide: -500 });
    dripTimer = setTimeout(drip, 1400 + Math.random() * 3200);
  };
  dripTimer = setTimeout(drip, 900);
}
