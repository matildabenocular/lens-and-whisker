// Tiny WebAudio synth: no audio assets, every sound is generated.
let ctx = null;
let muted = false;

function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, dur, type = "sine", vol = 0.16, slideTo = null, delay = 0) {
  if (muted) return;
  try {
    const a = ac(), t = a.currentTime + delay;
    const osc = a.createOscillator(), gain = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(a.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  } catch { /* audio is decoration */ }
}
export const sfx = {
  get muted() { return muted; },
  toggle() { muted = !muted; return muted; },
  deal()  { tone(620, 0.09, "triangle", 0.10, 940); },
  pick()  { tone(880, 0.07, "sine", 0.10, 1180); },
  play()  { tone(392, 0.14, "triangle", 0.16, 587); tone(784, 0.16, "sine", 0.10, null, 0.05); },
  hit()   { tone(190, 0.16, "square", 0.13, 80); tone(1200, 0.06, "sawtooth", 0.05, 500); },
  hurt()  { tone(320, 0.22, "sawtooth", 0.12, 140); },
  heal()  { tone(659, 0.18, "sine", 0.11); tone(880, 0.24, "sine", 0.11, null, 0.1); },
  draw()  { tone(1046, 0.1, "triangle", 0.09, 1568); },
  combo() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, "triangle", 0.14, null, i * 0.07)); },
  win()   { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, 0.34, "triangle", 0.15, null, i * 0.13)); },
  lose()  { [440, 392, 330, 262].forEach((f, i) => tone(f, 0.4, "sine", 0.14, null, i * 0.18)); },
  click() { tone(740, 0.05, "sine", 0.08); },
};
