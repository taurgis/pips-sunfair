// Pure music theory + seeded randomness for the procedural score.
// No Web Audio and no unseeded randomness: every function is deterministic in its inputs,
// so `node --test` can verify scales, chords and seed behaviour.

/** FNV-1a over numbers/strings -> unsigned 32-bit seed. */
export function hashSeed(...parts) {
  let h = 0x811c9dc5;
  for (const part of parts) {
    const text = String(part);
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    h ^= 0x2f;
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32: tiny, fast, good-enough PRNG. Returns a () => [0,1) function. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const midiToFrequency = (note) => 440 * 2 ** ((note - 69) / 12);

/** Semitone offsets from the tonic. All are "kid-friendly": no minor-second clusters over the tonic. */
export const SCALES = Object.freeze({
  major: Object.freeze([0, 2, 4, 5, 7, 9, 11]),
  lydian: Object.freeze([0, 2, 4, 6, 7, 9, 11]),
  mixolydian: Object.freeze([0, 2, 4, 5, 7, 9, 10]),
  pentatonic: Object.freeze([0, 2, 4, 7, 9]),
});

const mod = (n, m) => ((n % m) + m) % m;

/** MIDI note for scale index `index` (may be negative or exceed the scale length: wraps by octave). */
export function scaleNote(scaleName, tonic, index) {
  const scale = SCALES[scaleName];
  const octave = Math.floor(index / scale.length);
  return tonic + octave * 12 + scale[mod(index, scale.length)];
}

/** Scale index whose note is closest to `midi` (ties resolve downwards). */
export function nearestScaleIndex(scaleName, tonic, midi) {
  const len = SCALES[scaleName].length;
  const guess = Math.round(((midi - tonic) / 12) * len);
  let best = guess;
  let bestDist = Infinity;
  for (let i = guess - len; i <= guess + len; i++) {
    const dist = Math.abs(scaleNote(scaleName, tonic, i) - midi);
    if (dist < bestDist) { best = i; bestDist = dist; }
  }
  return best;
}

/** Diatonic triad on 0-based `degree` of a 7-note scale (stacked thirds inside the scale). */
export function triad(scaleName, tonic, degree) {
  return [scaleNote(scaleName, tonic, degree), scaleNote(scaleName, tonic, degree + 2), scaleNote(scaleName, tonic, degree + 4)];
}
