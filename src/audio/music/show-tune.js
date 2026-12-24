// A ride whose show has a tune of its own (the Moonflower's waltz): which show is heard, and playing its tune in step
// with it, at the music's volume. The park's own tune steps back under it (park-door.js).

import { waltz } from './moonflower-waltz.js';

/** A line for each such ride: its notes `{ at, voice, layer, midi, dur, vel }`, `at` in seconds from the start of the show. */
export const SHOW_TUNES = Object.freeze({ moonflower: waltz });

/** Farther than this a show is not heard. */
const FAINT = 0.1;
/** How much of the park's tune goes away under a show right in front of you. */
const HIDDEN = 0.9;
/** The show and the sound may run this far apart before the tune is set again, and beyond this it starts anew (s). */
const SLACK_S = 0.15;
const JUMP_S = 1;
const GLIDE_S = 0.15;

/**
 * The nearest show with a tune, or null. `still`: it has not moved since `before`, as when the sun stands, and is silent.
 * @returns {{ kind: string, at: number, near: number, still: boolean }|null}
 */
export function showOf(voices, { dragged = false } = {}, before = null) {
  if (dragged) return null;
  let found = null;
  for (const { kind, show, near } of voices) {
    if (!SHOW_TUNES[kind] || !(show >= 0) || !(near > FAINT) || (found && found.near >= near)) continue;
    found = { kind, at: show, near: Math.min(1, near), still: false };
  }
  if (found) found.still = before?.kind === found.kind && before.at === found.at;
  return found;
}

/** How loud the park's tune stays under this show, 0 to 1. */
export const underShow = (show) => (show && !show.still ? 1 - HIDDEN * show.near : 1);

/** @param {{ ctx: any, aside(): any, note(way: any, note: any, at: number): void }} engine music/engine.js */
export function createShowTune(engine) {
  let way = null;
  /** The tune that plays: the moment on the audio clock at which its show began, and the next note. */
  let on = null;

  return {
    /** @param {ReturnType<typeof showOf>} show */
    hear(show) {
      const now = engine.ctx.currentTime;
      if (!show || show.still) {
        if (on) way.out.gain.setTargetAtTime(0, now, GLIDE_S);
        on = null;
        return;
      }
      way ??= engine.aside();
      const start = now - show.at;
      const off = on?.kind === show.kind ? Math.abs(start - on.start) : Infinity;
      if (off > JUMP_S) {
        const next = SHOW_TUNES[show.kind].findIndex((note) => note.at >= show.at - 0.05);
        on = { kind: show.kind, start, next: next < 0 ? Infinity : next };
      } else if (off > SLACK_S) on.start = start;
      way.out.gain.setTargetAtTime(show.near * show.near, now, GLIDE_S);
    },
    /** Put down what starts before `until`. */
    step(until) {
      if (!on) return;
      const notes = SHOW_TUNES[on.kind];
      for (; on.next < notes.length && on.start + notes[on.next].at < until; on.next++) {
        const at = on.start + notes[on.next].at;
        if (at > engine.ctx.currentTime - 0.1) engine.note(way, notes[on.next], Math.max(at, engine.ctx.currentTime));
      }
    },
  };
}
