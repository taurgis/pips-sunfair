/**
 * @file How a figure sits on a ride: the numbers that the ride models and the animal models both keep to, so that
 * nobody sits in the air and no nose or paw goes through a pole. In tiles, at the size of a seated figure (0.95
 * of the model). `aside`: to each side of the middle; `up`: above the floor of the figure, which is where it
 * sits; `ahead`: the way it looks.
 */

/**
 * Astride. Its legs go round something at most `2 * girth` wide and end in the feet. Both paws hold a pole that
 * stands `reach` ahead, at the height of the chest, so that the arms do not cross the face. Everything of the head,
 * muzzle included, stays behind `reach - pole`.
 */
export const STRADDLE = Object.freeze({
  girth: 0.1,
  foot: Object.freeze({ aside: 0.135, up: -0.17, ahead: 0.04 }),
  paw: Object.freeze({ aside: 0.054, up: 0.15, ahead: 0.215 }),
  reach: 0.22,
  pole: 0.022,
});

/** Side by side on a bench: this far between the middles of two. */
export const BESIDE = 0.37;

/**
 * On a round bench, facing a wheel: nothing of the figure (tail and back pack too) further than `back` behind, below
 * 0.3 up; both paws rest on the wheel.
 */
export const ROUND = Object.freeze({ back: 0.2, paw: Object.freeze({ aside: 0.035, up: 0.26, ahead: 0.18 }) });
