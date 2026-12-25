// The door between the park and the music: what the game says about the park (app/around.js) becomes the
// theme of the place and how loud each voice of the tune is. It also knows whether a finger is on the screen,
// because in the park, where something always moves, that is when no notes are built.

import { themeForScene } from './themes.js';
import { VOICES } from './park.js';
import { showOf, underShow } from './show-tune.js';
import { musicVoiceOf } from '../voices/index.js';

/** The scene of the play screen; the start screen says 'menu'. */
const PARK = 'park';
/** The theme of each area (contracts.js, `AreaName`). */
const THEME_OF_AREA = Object.freeze({ meadow: 'meadow', garden: 'garden', beach: 'beach', forest: 'wood', rocks: 'rocks', snow: 'mountain' });
/** How loud the voices stay while the sun is dragged. */
export const DRAGGED = 0.35;

/** @param {any} win the window, for the fingers; null in a test without one */
export function createParkDoor(win) {
  let heard = [];
  let place = {};
  /** The show with a tune of its own that is heard now (show-tune.js). */
  let show = null;
  const fingers = new Set();
  const down = (event) => {
    if (event?.isPrimary) fingers.clear(); // an end that was never told does not stay for ever
    fingers.add(event?.pointerId);
  };
  const up = (event) => fingers.delete(event?.pointerId);
  const away = () => fingers.clear();
  const LISTENERS = [['pointerdown', down], ['pointerup', up], ['pointercancel', up], ['blur', away]];
  for (const [type, listener] of LISTENERS) win?.addEventListener?.(type, listener, true);

  return {
    /**
     * @param {{ kind: string, near: number, playing: boolean }[]} voices
     * @param {{ area?: string, evening?: boolean, dragged?: boolean, feast?: string }} where
     */
    hear(voices = [], where = {}) {
      heard = voices;
      place = where;
      show = showOf(voices, where, show);
    },
    /** The show whose own tune is to be played on this scene, if any. */
    show: (scene) => (scene === PARK ? show : null),
    /** The feast that dresses the place that is looked at, or null. */
    feast: (scene) => (scene === PARK ? place.feast ?? null : null),
    theme(scene) {
      if (scene !== PARK) return themeForScene(scene);
      if (place.evening) return 'evening';
      return THEME_OF_AREA[place.area] ?? 'meadow';
    },
    /** The ground is always there; each other voice is as loud as its nearest ride that turns is near. A show's tune comes over them. */
    levels() {
      const levels = Object.fromEntries(VOICES.map((name) => [name, name === 'ground' ? 1 : 0]));
      for (const { kind, near, playing } of heard) {
        const name = musicVoiceOf(kind);
        if (playing) levels[name] = Math.max(levels[name], Math.min(1, Number(near) || 0));
      }
      const under = underShow(show) * (place.dragged ? DRAGGED : 1);
      for (const name of VOICES) levels[name] *= under;
      return levels;
    },
    /** Whether the building of notes has to wait. */
    busy: (scene, moving) => (scene === PARK ? fingers.size > 0 : moving),
    dispose() {
      for (const [type, listener] of LISTENERS) win?.removeEventListener?.(type, listener, true);
    },
  };
}
