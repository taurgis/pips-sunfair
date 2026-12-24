/** @file Where a part of an animal is, from where it is on the animal and the way the animal looks. */

export const TAU = Math.PI * 2;

/** A list of live parts that is filled anew for every frame, about a middle in the park. */
export function createPartList() {
  const list = [];
  const self = {
    list,
    count: 0,
    x: 0,
    y: 0,
    start(x, y) {
      self.x = x;
      self.y = y;
      self.count = 0;
    },
    /** A part at [x, y] in the park. @returns {object} the part, to say what else it does */
    add(model, frame, x, y, height, turn) {
      const part = (list[self.count++] ??= { model: '', frame: '', x: 0, y: 0, height: 0, turn: 0, pitch: 0, roll: 0, live: true });
      part.model = model;
      part.frame = frame;
      part.x = x - self.x;
      part.y = y - self.y;
      part.height = height;
      part.turn = turn;
      part.pitch = 0;
      part.roll = 0;
      part.on = undefined;
      return part;
    },
  };
  return self;
}

/**
 * Adds a part to `parts`. `at`: the middle of the animal and how high it stands. `heading`:
 * the way it looks, in turns, 0 to +y. `across`, `ahead`, `up`: from its feet, as in its model.
 */
export function onBody(parts, model, frame, at, heading, across, ahead, up) {
  const sin = Math.sin(heading * TAU);
  const cos = Math.cos(heading * TAU);
  return parts.add(model, frame, at.x + cos * across + sin * ahead, at.y - sin * across + cos * ahead, at.height + up, heading);
}

/** From 0 to 1 and no further, gently at both ends. */
export const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
