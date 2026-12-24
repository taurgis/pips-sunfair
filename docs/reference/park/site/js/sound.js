// Small sounds made on the spot. Off until somebody asks for them.
let audio = null; let loud = false;
function note(f, t0 = 0, d = 0.2, type = 'triangle', gain = 0.11, to = f) {
  if (!loud || !audio) return; const o = audio.createOscillator(); const g = audio.createGain(); const t = audio.currentTime + t0;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + d + 0.05);
}
export const sfx = {
  pick() { note(520, 0, 0.09, 'triangle', 0.1, 640); }, no() { note(300, 0, 0.16, 'triangle', 0.1, 240); }, back() { note(700, 0, 0.14, 'triangle', 0.1, 420); },
  hop(n = 1) { for (let i = 0; i < n; i++) note(380 + i * 70, i * 0.16, 0.14, 'triangle', 0.1, 560 + i * 70); }, shove() { [0, 0.12, 0.24, 0.36].forEach((t, i) => note(170 + i * 24, t, 0.13, 'sine', 0.16, 130 + i * 24)); },
  pop() { note(240, 0, 0.16, 'sine', 0.2, 900); }, plop() { note(260, 0, 0.14, 'sine', 0.2, 110); }, home() { [523, 659, 784].forEach((f, i) => note(f, i * 0.09, 0.28)); },
  pour(n) { for (let i = 0; i < n * 6; i++) note(420 + i * 26, i * 0.07, 0.08, 'sine', 0.09, 560 + i * 26); }, slurp(n) { for (let i = 0; i < n * 5; i++) note(170 + (i % 2) * 40, i * 0.1, 0.09, 'sawtooth', 0.035, 260); },
  spray() { note(330, 0, 0.18, 'sawtooth', 0.05, 520); note(520, 0.2, 0.45, 'sawtooth', 0.05, 610); }, buzz(n) { note(190 + n * 22, 0, 0.8, 'sawtooth', 0.025, 240 + n * 22); }, land() { note(620, 0, 0.08, 'triangle', 0.09, 480); },
  /** A big slow yawn, down and out, after some seconds. */
  yawn(t0 = 0) { note(150, t0, 1.6, 'sawtooth', 0.045, 230); note(230, t0 + 1.6, 1.5, 'sawtooth', 0.05, 82); },
  win() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => note(f, i * 0.12, 0.3)); },
};
export function toggle() { loud = !loud; if (loud) { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); sfx.home(); } return loud; }
