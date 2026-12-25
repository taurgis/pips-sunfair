/** @file The measures of water that a child draws, for the rules, the land, the bridges and the boats. In tiles. */

/** How high the water lies: a little under the grass, so that one sees a bank. */
export const SURFACE = -0.15;
/** How high a flat bridge is, and an arch over the way of the boats: under it there is 0.77 above the water. */
export const DECK = 0.05;
export const ARCH = 0.62;
/** So many ticks more than its round, at most, do boats stay out after their way or their quay has gone. */
export const HOME = 40;
/** A lake is filled when it has at most so many tiles inside. */
export const LAKE = 150;

/** A child's line that nearly comes round does: it may miss its beginning by this much. */
export const MISS = 1.5;
/** Shorter lines never close by themselves; the miss is looked for this far from the beginning and before the end. */
const [LONG, HEAD, TAIL] = [8, 2, 4];

/**
 * The line of a finger, closed where its end comes back to its beginning, short of it or past it.
 * @param {[number, number][]} spots in tiles
 * @returns {[number, number][]} the same line, or with its way back to the beginning added
 */
export function closedKindly(spots) {
  const gone = [0];
  for (let i = 1; i < spots.length; i++) gone.push(gone[i - 1] + Math.hypot(spots[i][0] - spots[i - 1][0], spots[i][1] - spots[i - 1][1]));
  const long = gone.at(-1) ?? 0;
  if (long < LONG) return spots;
  let near = MISS;
  let join = null;
  for (let j = spots.length - 1; j >= 0 && long - gone[j] <= TAIL; j--) {
    for (let i = 0; i < spots.length && gone[i] <= HEAD; i++) {
      const far = Math.hypot(spots[j][0] - spots[i][0], spots[j][1] - spots[i][1]);
      if (far <= near) [near, join] = [far, spots[i]];
    }
  }
  return join ? [...spots, join] : spots;
}
