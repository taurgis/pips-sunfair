/**
 * @file The small secrets on the screen (docs/lasting.md section 1): things a child finds by accident. Nothing says
 * they are there: no list, no word and no sound.
 */
import { createCat } from './cat.js';
import { createDucklings } from './ducklings.js';
import { createFireflies } from './fireflies.js';
import { createOwl } from './owl.js';
import { createPeacock } from './peacock.js';
import { createSquirrel } from './squirrel.js';
import { FROM } from './when.js';

/** Pictures that did not come are asked for again after this long. */
const AGAIN_MS = 30_000;

/**
 * @param {import('../../contracts.js').Painter} painter
 * @param {{ park: any }} seen the park as it is kept, which knows since when everything stands
 */
export function createSecrets(painter, seen) {
  const ducklings = createDucklings(painter);
  const owl = createOwl(painter);
  const fireflies = createFireflies();
  const cat = createCat(painter);
  const peacock = createPeacock(painter);
  const squirrel = createSquirrel(painter);
  let loaded = false;
  /** Their pictures come when the first of them is near: nothing of it is needed for a new park. */
  function load() {
    if (loaded) return;
    loaded = true;
    painter.load('secrets').catch((error) => {
      console.warn('Some pictures did not come', error);
      window.setTimeout(() => { loaded = false; }, AGAIN_MS);
    });
  }
  return {
    /**
     * In every frame.
     * @param {import('../../contracts.js').DayPlan} plan @param {number} t
     * @param {{ how?: number, calm?: boolean, seconds?: number }} [view]
     */
    put(plan, t, { how = 0, calm = false, seconds = 0 } = {}) {
      const park = seen.park?.state;
      if (!park) return;
      const { day } = plan.input;
      // Sparks of light need no pictures.
      fireflies.put(park, day, t, seconds, calm);
      if (plan.passers || day >= FROM.cat) load();
      if (!loaded) return;
      ducklings.put(plan, t, seconds, calm, how);
      owl.put(park, plan, t, seconds, calm, how);
      cat.put(park, plan, t, seconds, calm, how);
      peacock.put(seen.park.state, plan, t, seconds, calm, how);
      squirrel.put(seen.park.state, plan, t, seconds, calm, how);
    },
    /** Train `id` goes on a lap of honour of at most `seconds`. */
    lap: (id, seconds) => squirrel.lap(id, seconds),
    /** A finger on the screen, at (sx, sy). */
    poke: (sx, sy) => cat.poke(sx, sy),
    /** The specks of light of this frame with those of others. @param {Float32Array|undefined} others */
    sparks: (others) => fireflies.sparks(others),
    changed() {},
    dispose() {},
  };
}
