/**
 * @file The sets that stay out of the download: nothing of them can stand in the park of this version
 * (docs/architecture.md section 8). They are the rides of the areas that do not open yet and their giants awake. The
 * sleeping giants are not among them: their heads show above the clouds.
 */
import { AREAS, GIANTS, VERSION_AREAS } from '../../src/shared/catalog/land.js';
import { LATER_RIDE_SETS } from '../../src/shared/later-sets.js';

const opens = (area) => VERSION_AREAS.includes(area);

export const LATER_SETS = Object.freeze([
  ...AREAS.map((area) => area.name).filter((name) => !opens(name)),
  ...GIANTS.filter((giant) => !opens(giant.area)).map((giant) => `${giant.kind}-awake`),
]);

/** The sets that are not in the first download but are fetched and kept for offline when their ride comes near. */
export const ON_DEMAND = LATER_RIDE_SETS;

/**
 * Sets whose shapes are also sent the way they were before 'PSH2' (tools/pack/shapes-packed.mjs). A version from before
 * may still run when a new one is on the server, and it asks the server for these, which were never part of its
 * download: it must find files that it can read. A later set that is new after that needs no line here, and the list can
 * go once nobody has that version any more.
 */
export const OLD_FORM = Object.freeze(['chair-swing', 'lily-boats', 'moon-ferry', 'story-corner', 'swing-boat']);
