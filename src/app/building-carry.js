/** @file While a coaster is in the hand (coaster-carry.js) the fingers mean it, and nothing else. */

/** @typedef {ReturnType<typeof import('./coaster-carry.js').createCarry>} Carry */

/**
 * What building does with the fingers goes to the carried coaster while there is one.
 * @template {Record<string, any>} T
 * @param {T} building changed in place, so that what it tells by itself stays live
 * @param {Carry} hand
 * @returns {T}
 */
export function carrying(building, hand) {
  const { hover, place, grab, cancel, hold, carry } = building;
  return Object.assign(building, {
    hover: (sx, sy, dragged = false) => (hand.holds ? hand.hover(sx, sy, dragged) : hover(sx, sy, dragged)),
    place: (sx, sy, dragged = false) => (hand.holds ? hand.place() : place(sx, sy, dragged)),
    grab: (sx, sy) => (hand.holds ? hand.grab(sx, sy) : grab(sx, sy)),
    cancel: () => (hand.holds ? hand.cancel() : cancel()),
    // a long press takes along what is lit, as with a ride; nothing under it is picked up
    hold: (sx, sy) => (hand.holds ? undefined : hold(sx, sy)),
    carry: () => (hand.holds ? undefined : carry()),
  });
}
