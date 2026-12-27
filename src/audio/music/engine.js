// The engine's MusicEngine with what is Sunfair's own: feasts that dress a place, the voices of the rides in a
// park theme, the tune that goes on from one place to the next, and the tune of a ride's show beside the song.

import { MusicEngine as SharedEngine } from 'pips-engine/audio/music/engine.js';
import { stepSecondsFor } from 'pips-engine/audio/music/sequencer.js';
import { soundingLength, playVoice } from 'pips-engine/audio/music/voices.js';
import { midiToFrequency } from 'pips-engine/audio/music/theory.js';
import { THEMES } from './themes.js';
import { voiced } from './feast.js';
import { FEAST_INSTRUMENTS } from './feast-instruments.js';
import { composeBar, stepsPerBar } from './composer.js';
import { VOICES, VOICE_OF } from './park.js';
import { BARS_PER_PHRASE, TURN } from './lines.js';
import { createShowTune } from './show-tune.js';

/** The voices of a park theme go to a new loudness in about this time, so nobody bursts in. */
const VOICE_GLIDE_S = 0.5;
/** Softer than this a voice of the park is not played at all, which also costs nothing. */
const UNHEARD = 0.04;
/** A show's notes that are not built yet play as loudly as those of the song. */
const LIVE_TRIM = 0.45;

/** The notes of all places stay built, after those of the one that plays: they share most, and the child goes to and fro. */
const otherPlaces = (theme) => (theme.parts
  // Of a dressed park the other places are dressed too, so the undressed notes are not held beside them.
  ? Object.values(THEMES).filter((other) => other.parts).map((other) => voiced(other, theme.feast))
  : []);

export class MusicEngine extends SharedEngine {
  /**
   * @param {any} ctx AudioContext / OfflineAudioContext
   * @param {{ music: AudioNode, musicIn?: AudioNode, reverbSend?: GainNode }} graph destination for song buses
   * @param {{ seed?: number, now?: () => number }} [options] `now` (ms) measures the building
   */
  constructor(ctx, graph, { seed = 1, now } = {}) {
    super(ctx, graph, {
      themes: THEMES,
      seed,
      now,
      instruments: FEAST_INSTRUMENTS,
      dress: (theme) => voiced(theme, this.feast),
      beside: otherPlaces,
    });
    /** The feast that dresses the place, or null (feast.js). */
    this.feast = null;
    /** The tune of a ride's own show, beside the song (show-tune.js). */
    this.show = createShowTune(this);
    // How loud each voice of a park theme is now, and where it is going.
    this.voices = Object.fromEntries(VOICES.map((name) => [name, { now: 1, to: 1 }]));
  }

  /**
   * How loud each voice of a park theme is, 0 to 1 (`VOICES` in park.js); what is
   * not named keeps its loudness. A voice that joins starts with its next note, and
   * the last note of one that leaves rings out, so there is never a cut or a click.
   * @param {Partial<Record<'ground' | 'carousel' | 'coaster' | 'calm' | 'stall', number>>} levels
   */
  setVoices(levels) {
    for (const name of VOICES) {
      const level = levels[name];
      if (!Number.isFinite(level)) continue;
      this.voices[name].to = Math.min(1, Math.max(0, level));
      if (!this.song) this.voices[name].now = this.voices[name].to; // nothing sounds yet, nothing to glide from
    }
  }

  /** Whose voices play the park's tunes from the next bar line on. */
  setFeast(name) {
    this.feast = name ?? null;
  }

  levelOf(layer) {
    if (!this.song.theme.parts) return 1;
    const level = this.voices[VOICE_OF[layer]].now;
    return level < UNHEARD ? 0 : level;
  }

  /**
   * The bar on which a song that takes over begins. From one place in the park to
   * the next the tune goes on where it was: all have the question in the same bars.
   * Where a feast begins it is the turn of the feast's own tune.
   */
  startBar(theme, step) {
    const old = this.song;
    if (this.restarting || !old?.theme.parts || !theme.parts) return 0;
    const bar = Math.ceil((step - old.startStep) / stepsPerBar(old.theme));
    return theme.feast && theme.feast !== old.theme.feast ? bar % (TURN * BARS_PER_PHRASE) : bar;
  }

  everyStep(theme, songStep, time) {
    const stepSeconds = stepSecondsFor(theme.bpm);
    const glide = 1 - Math.exp(-stepSeconds / VOICE_GLIDE_S);
    for (const name of VOICES) this.voices[name].now += (this.voices[name].to - this.voices[name].now) * glide;
    // Writing the four bars of a park theme takes a slow device a moment, so it is done on a step of its own, a bar ahead.
    const perBar = stepsPerBar(theme);
    const bar = Math.floor(songStep / perBar);
    if (theme.parts && songStep % perBar === 1 && bar % BARS_PER_PHRASE === BARS_PER_PHRASE - 1) {
      composeBar(theme, this.song.seed, bar + 1, this.song.planCache);
    }
    this.show.step(time + stepSeconds);
  }

  /** A way beside the song to the music's volume, for a show's tune: `out` is how loud it is, `live` for notes not built yet. */
  aside() {
    const out = this.ctx.createGain();
    out.gain.value = 0;
    out.connect(this.graph.musicIn || this.graph.music);
    const live = this.ctx.createGain();
    live.gain.value = LIVE_TRIM;
    live.connect(out);
    return { out, live };
  }

  /** One note of that tune at `at`, built or, until then, live. */
  note({ out, live }, { voice, layer, midi, dur, vel }, at) {
    if (this._sample({ voice, layer, side: 0 }, midi, at, dur, vel, 0, true, out)) return;
    if (!this.budget.acquire(at, at + soundingLength(voice, dur), true)) return;
    playVoice(this.ctx, voice, live, midiToFrequency(midi), at, dur, vel, { detune: 0, bright: 1 });
  }
}
