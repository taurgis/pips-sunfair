/**
 * @file Everything you hear: music, effects, the park round you and Pip's voice, all made by code.
 *
 * The sound itself is the engine's (`pips-engine/audio/sound.js`): the context, muting and waking, how the
 * effects and Pip take turns, and the timer of the music. Sunfair's own is what it hands in:
 * - the music of the place that is looked at, with its feast, the voices of its rides and a show's tune;
 * - no notes are built in the park while a finger is on the screen (music/park-door.js);
 * - 24 voices for the effects and the park round you together, every step of an effect one (budget.js);
 * - the park round you beside the effects (round/). What the game says about the park (`around`, `day`,
 *   `along`) is only remembered until there is an audio context.
 */

import { createSound } from 'pips-engine/audio/sound.js';
import { DEFAULT_VOLUMES } from '../shared/settings.js';
import { createBudget } from './budget.js';
import { SOUNDS } from './effects.js';
import { MusicEngine } from './music/engine.js';
import { createParkDoor } from './music/park-door.js';
import { hashSeed, mulberry32 } from './music/theory.js';
import { THEMES } from './music/themes.js';
import { createHeard, createRound } from './round/index.js';

/** A button, or a step back or forward, ends what Pip was about to say. */
const HUSHES = ['button', 'undo', 'redo'];
/** Sounds of something that moves on by itself: they do not hold up the building of notes. */
const STILL_SOUNDS = ['button', 'heart'];
/** How loud the park round you stays while a line is read aloud. */
const ROUND_UNDER_SPEECH = 0.35;

/**
 * @param {{ window?: any, document?: any, seed?: number, now?: () => number }} [env] injectable for
 *   tests; `now` is a clock in milliseconds that runs while the audio clock does not
 * @returns {import('../contracts.js').Audio}
 */
export function createAudio(env = {}) {
  /** What the game said about the park, also before there is a context. */
  const heard = createHeard();
  const door = createParkDoor(env.window ?? (typeof window !== 'undefined' ? window : null));
  const sound = createSound({
    themes: THEMES,
    themeForScene: door.theme,
    // Each sound also says its `target` and `limits` of loudness, which only the measuring reads.
    sounds: /** @type {Readonly<Record<string, any>>} */ (SOUNDS),
    volumes: DEFAULT_VOLUMES,
    env,
    hushes: HUSHES,
    still: STILL_SOUNDS,
    createMusic: (ctx, graph, { seed, now }) => new MusicEngine(ctx, graph, { seed, now }),
    tune(music, scene) {
      music.setFeast(door.feast(scene));
      music.setTheme(door.theme(scene));
      music.setVoices(door.levels());
      music.show.hear(door.show(scene));
    },
    busy: door.busy,
    createBudget,
    beside(ctx, output, budget, seed) {
      const { bus, tick, stop } = createRound(ctx, output, budget, mulberry32(hashSeed(seed, 'round')), heard);
      return { gain: bus.gain, underSpeech: ROUND_UNDER_SPEECH, tick, stop };
    },
  });

  return {
    ...sound,
    /** The three sliders, each 0 to 1. */
    setMix: sound.setVolumes,
    /** The rides at the place the child looks at, and what else is near (contracts/screens.js). */
    around(voices, place = {}) {
      Object.assign(heard, { voices, place });
      door.hear(voices, place);
      sound.retune();
    },
    day(t, kind, { rain = 0 } = {}) {
      Object.assign(heard, { t, rain: kind === 'rain' ? rain : 0 });
    },
    along(speed, how = {}) {
      Object.assign(heard, { speed, along: how });
    },
    scene(name) {
      if (name !== 'park') Object.assign(heard, { voices: [], place: {} }); // nobody tells of the park any more
      sound.scene(name);
    },
    /** For good: nothing sounds after it. */
    dispose() {
      sound.close();
      door.dispose();
    },
  };
}
