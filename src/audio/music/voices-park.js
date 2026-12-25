// The two other voices of a park theme, written against the tune that plays: a
// coaster that climbs and dives, and a calm one in long notes. Both must be worth
// hearing alone, and none may rub against the tune or against each other, so each
// line is searched: of all lines on its rhythm, the one with the lowest cost.
// Pure: a line depends only on the theme, the seed and the number of the phrase.

import { SCALES, hashSeed, mulberry32 } from './theory.js';
import { BARS_PER_PHRASE } from './lines.js';

const MAJOR = SCALES.major;
const mod = (n, m) => ((n % m) + m) % m;
/** A semitone, in any octave. */
const rub = (a, b) => [1, 11].includes(mod(a - b, 12));

/** How far up its range a voice wants to be, 0 to 1, on each moment of a phrase. */
const SHAPES = {
  // Two hills: a slow climb with the chain, a quick dive.
  coaster: (at) => {
    const hill = (at * 2) % 1;
    return hill < 0.66 ? 0.15 + (hill / 0.66) * 0.75 : 0.9 - ((hill - 0.66) / 0.34) * 0.7;
  },
  // One slow breath.
  calm: (at) => 0.35 + 0.35 * Math.sin(Math.PI * at),
};
/** What a voice pays for a move of so many steps of the scale: the coaster rolls, the calm voice walks. */
const MOVES = {
  coaster: [3, 0.2, 0, 0.5, 1.2, 2.6, 5, 5],
  calm: [1.4, 0, 0.5, 1.6, 2.6, 4, 7, 7],
};

/** How much of it is left to chance, so that a line does not come back too soon. */
const CHANCE = { coaster: 1.7, calm: 1.2 };
/** And for turning round: a coaster goes on up, or on down. */
const TURN = { coaster: 1.8, calm: 0.2 };

/**
 * Notes `[step from the start of the phrase, midi, length]` for one voice.
 * @param theme a theme with `parts`
 * @param {'coaster' | 'calm'} name
 * @param {{ half: number, seed: number, index: number, tune: number[][], before: number[][], others?: number[][][] }} with
 *   `before`: the last notes of the tune before this phrase, counted from its start
 */
export function parkLine(theme, name, { half, seed, index, tune, before, others = [] }) {
  const s = theme.song.beats * 4;
  const { steps, range: [low, high] } = theme.parts[name];
  const total = BARS_PER_PHRASE * s;
  const rng = mulberry32(hashSeed(seed, theme.id, name, index));
  const onsets = Array.from({ length: BARS_PER_PHRASE }, (_, bar) => steps[bar % 2].map((step) => bar * s + step)).flat();
  const notes = [];
  for (let midi = low; midi <= high; midi++) if (MAJOR.includes(mod(midi - theme.tonic, 12))) notes.push(midi);
  const degrees = notes.map((midi) => Math.floor((midi - theme.tonic) / 12) * 7 + MAJOR.indexOf(mod(midi - theme.tonic, 12)));
  const chordAt = (step) => theme.song.chords[half * BARS_PER_PHRASE + Math.floor(step / s)][step % s < 8 ? 0 : 1];
  /** Which notes belong to the chord that sounds on `step`. */
  const inChord = (step) => degrees.map((degree) => [0, 2, 4].includes(mod(degree - chordAt(step), 7)));
  const near = [...before, ...tune];
  const other = others.flat();
  const fits = onsets.map(inChord);

  /** What each note costs by itself on onset `i`; Infinity: never. */
  const own = onsets.map((step, i) => {
    const length = (onsets[i + 1] ?? total) - step;
    const strong = step % s === 0 || step % s === 8 || length >= 4;
    const meets = ([at, , dur]) => at < step + Math.max(2, length) && at + dur > step;
    const sounding = near.filter(meets);
    const under = other.filter(meets);
    const want = low + (high - low) * SHAPES[name](step / total);
    // The ends stay near the middle, where the next phrase can join.
    const end = i === 0 || i === onsets.length - 1 ? 0.3 : 0;
    // A long note over a change of chord should fit both.
    const later = length > 4 ? inChord(Math.min(total - 1, step + length - 1)) : null;
    return notes.map((midi, j) => {
      const chance = rng() * CHANCE[name];
      if (strong && !fits[i][j]) return Infinity;
      let cost = Math.abs(midi - want) * (name === 'coaster' ? 0.3 : 0.12) + (fits[i][j] ? 0 : 0.6) + chance + Math.abs(midi - (low + high) / 2) * end;
      for (const [at, pitch] of sounding) {
        if (rub(pitch, midi)) cost += at <= step + 2 ? Infinity : 12;
        if (pitch === midi) cost += 1.5;
      }
      for (const [, pitch] of under) {
        if (rub(pitch, midi)) cost += Infinity;
        if (pitch === midi) cost += 1.5;
      }
      if (later && !later[j]) cost += 2;
      return cost;
    });
  });

  // The cheapest way to each note, coming from below or from above, one onset after
  // the other: a way has the number `note * 2 + (from above ? 1 : 0)`.
  const count = notes.length;
  const costs = [new Float64Array(count * 2).fill(Infinity)];
  const from = [new Int16Array(count * 2)];
  own[0].forEach((cost, j) => { costs[0][j * 2] = cost; });
  const tuneAt = onsets.map((step) => near.filter(([at]) => at <= step).at(-1)?.[1] ?? null);
  for (let i = 1; i < onsets.length; i++) {
    const [was, now, back] = [costs[i - 1], new Float64Array(count * 2).fill(Infinity), new Int16Array(count * 2)];
    const [u, v] = [tuneAt[i - 1], tuneAt[i]];
    for (let j = 0; j < count; j++) {
      const cost = own[i][j];
      if (cost === Infinity) continue;
      // Eighths and fifths with the tune, one after the other, make two voices sound like one.
      const apart = u !== null && u !== v ? mod(v - notes[j], 12) : -1;
      const parallel = apart === 0 || apart === 7;
      for (let k = 0; k < count; k++) {
        const far = Math.abs(j - k);
        let move = cost + MOVES[name][Math.min(7, far)];
        // A note outside the chord is passed through, or stepped off.
        if (far !== 1 && !(fits[i][j] && fits[i - 1][k])) move += 6;
        if (parallel && far && mod(u - notes[k], 12) === apart) move += 3;
        const down = j < k ? 1 : 0;
        for (let way = k * 2; way < k * 2 + 2; way++) {
          const sum = was[way] + move + (far && i > 1 && way % 2 !== down ? TURN[name] : 0);
          if (sum < now[j * 2 + down]) {
            now[j * 2 + down] = sum;
            back[j * 2 + down] = way;
          }
        }
      }
    }
    costs.push(now);
    from.push(back);
  }
  const last = costs[onsets.length - 1];
  let way = last.indexOf(Math.min(...last));
  if (last[way] === Infinity) return [];
  const line = [];
  for (let i = onsets.length - 1; i >= 0; way = from[i--][way]) line.unshift([onsets[i], notes[way >> 1], (onsets[i + 1] ?? total) - onsets[i]]);
  return line;
}
