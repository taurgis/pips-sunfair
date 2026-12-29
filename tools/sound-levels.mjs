/**
 * How loud the game sounds, measured on its own mix in Chromium: `buildGraph`, `MusicEngine`,
 * `playEffect`, `createRound` and `playPipPlan` rendered with an `OfflineAudioContext` at the default
 * volumes.
 *
 * Run: node tools/sound-levels.mjs   (ends with status 1 when a target is missed)
 *
 * - Loudness is K-weighted as in ITU-R BS.1770, in LUFS; 10 lower sounds about half as loud. The
 *   bed is the gated loudness of 24 s of music over 4 seeds, the punch is the loudest 0.1 s of an
 *   effect or a line of Pip. The park round you is the gated loudness of 12 s, which leaves out the
 *   silences between two birds.
 * - "Small" is the same after a steep cut below 500 Hz, a rough stand-in for a phone speaker. Every
 *   effect and every part of the park has to get through it.
 * - Effects are pitched in the key of the place, so each is also measured in every theme. A sound
 *   with `forms` (a heart more, another animal) is measured in each of them.
 * - What an effect has to measure stands with the sound itself (`target` in `src/audio/sounds/`).
 *   The targets of the park stand below; all of it stays under the music.
 * - `node tools/sound-levels.mjs --trim` also prints, for each sound that is off, the `trim` that
 *   would bring its forms to the target.
 * - With names (`node tools/sound-levels.mjs bin rain`) only those are measured, without the music
 *   and the places: for tuning.
 * - Figures say what is loud. Whether it sounds good, only an ear can tell.
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { effectForms, soundLevels } from 'pips-engine/sound/levels.mjs';
import { integrated, mean, smallSpeaker, weigh } from 'pips-engine/sound/loudness.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
/** The park round you is made of chance: a little more room. */
const PARK_TOLERANCE = 2.5;
/** What a part of the park may lose on a phone's small speaker, in LUFS below its target. */
const SMALL_LOSS = 7;
/**
 * Pip's voice is the one of every Pip game. How loud a line is depends on its words, by several LUFS,
 * so these three are fixed: they show when the voice or the mix changes.
 */
const PIP_LINES = [
  { name: 'pip line', text: 'Kies een attractie. Waar mag hij staan?', mood: 'talk', target: -21 },
  { name: 'pip cheer', text: 'Wat een mooi park!', mood: 'cheer', target: -21.5 },
  { name: 'pip oops', text: 'Daar is geen plek. Hier wel!', mood: 'oops', target: -19.5 },
];

const RIDES = ['carousel', 'caterpillar-train', 'teacups', 'sunflower-wheel', 'swan-pond', 'giraffe-slide', 'coaster', 'elephant'];
const near = (...kinds) => ({ voices: kinds.map((kind) => ({ kind, near: 1, side: 0, playing: true })) });
/** A tick at which there are no birds and no crickets, so that a part is heard by itself. */
const QUIET = 900;
/**
 * The park round you, part by part: what the game says (round/index.js), and how loud it should be.
 * The music lies at -21 to -25; an empty corner of it at -28.
 */
const PARK = [
  ...RIDES.map((kind) => ({ name: kind, heard: { t: QUIET, ...near(kind) }, target: -33 })),
  { name: 'three rides', heard: { t: QUIET, ...near('carousel', 'coaster', 'teacups') }, target: -29 },
  { name: 'birds', heard: { t: 0 }, target: -36 },
  { name: 'crickets', heard: { t: 1200 }, target: -40 },
  { name: 'rain', heard: { t: QUIET, rain: 1 }, target: -32 },
  { name: 'sea', heard: { t: QUIET, place: { sea: 1 } }, target: -33 },
  { name: 'water', heard: { t: QUIET, place: { water: 1 } }, target: -38 },
  { name: 'animals', heard: { t: QUIET, place: { animals: { rabbit: 200, duck: 120, mouse: 100 } } }, target: -36 },
  { name: 'along', heard: { t: QUIET, speed: 1 }, target: -27 },
  { name: 'along lift', heard: { t: QUIET, speed: 0.2, along: { lift: true } }, target: -31 },
];
const PARK_SECONDS = 12;

const { THEMES } = await import('../src/audio/music/themes.js');
const { SOUNDS } = await import('../src/audio/effects.js');
const only = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
const wanted = (name) => !only.length || only.includes(name);

/** What would bring each effect that is off to its target. */
function printTrims(levels, row) {
  const off = new Map();
  for (const { target, level, options } of levels) {
    if (options.effect) off.set(options.effect, [...(off.get(options.effect) ?? []), target - level]);
  }
  console.log('');
  row('sound', 'trim');
  for (const [name, misses] of off) {
    const miss = (Math.min(...misses) + Math.max(...misses)) / 2;
    if (Math.abs(miss) > 0.5) row(name, (SOUNDS[name].trim * 10 ** (miss / 20)).toFixed(2));
  }
}

const missed = await soundLevels({
  root: ROOT,
  // Sunfair has a mix, effects and a composer of its own.
  modules: {
    mixer: '/src/audio/mixer.js',
    player: '/src/audio/effects.js',
    engine: '/src/audio/music/engine.js',
    sequencer: '/src/audio/music/sequencer.js',
    theory: '/src/audio/music/theory.js',
    voice: '/src/audio/pip-voice.js',
  },
  extra: '/tools/sound-park.js',
  themes: only.length ? [] : Object.keys(THEMES),
  effects: effectForms(Object.fromEntries(Object.entries(SOUNDS).filter(([name]) => wanted(name)))),
  lines: only.length ? [] : PIP_LINES,
  spread: only.length ? 0 : 4,
  async more({ take, row, verdict, seeds, levels }) {
    if (process.argv.includes('--trim')) printTrims(levels, row);
    console.log('');
    row('the park', 'loud', 'target', '', 'small');
    for (const { name, heard, target } of PARK.filter((part) => wanted(part.name))) {
      const loud = [];
      const small = [];
      for (const seed of seeds) {
        const taken = await take({ seconds: PARK_SECONDS, seed, park: heard });
        loud.push(integrated(weigh(taken)));
        small.push(integrated(smallSpeaker(taken)));
      }
      const level = mean(loud);
      const phone = mean(small);
      const ok = Math.abs(level - target) <= PARK_TOLERANCE && phone >= target - SMALL_LOSS;
      row(name, level.toFixed(1), target, verdict(ok), phone.toFixed(1));
    }
  },
});
process.exitCode = missed ? 1 : 0;
