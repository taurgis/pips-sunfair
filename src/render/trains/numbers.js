/**
 * @file The measures of the park train (docs/rides/park-train.md and its drawing), in tiles. The movement and the models
 * (art/models/train/) read them. A unit is the kettle or one basket; in its own measures x is to its left, z is ahead
 * and height is counted from the top of the rails.
 */

export const TRAIN = Object.freeze({
  /** Half the space between the rails: the wheels run at this far from the middle. */
  gauge: 0.25,
  /** The kettle: from its middle to its front and back end, and where its big and small wheels are. */
  engine: Object.freeze({ front: 0.72, back: 0.78, big: Object.freeze([0.27, -0.27]), small: Object.freeze([0.53, -0.59]), width: 0.72 }),
  /**
   * A basket: half its length and width, and how much its corners are cut off, so that two never touch in the
   * tightest bend (45 degrees a tile).
   */
  basket: Object.freeze({
    half: 0.51, side: 0.36, cut: Object.freeze([0.14, 0.13]), axles: Object.freeze([0.33, -0.33]),
    floor: 0.2, rim: 0.5, bench: 0.46,
    roof: Object.freeze({ half: 0.5, side: 0.41, cut: 0.1, top: 1.31, edge: 1.17 }),
    posts: Object.freeze([0.31, 0.43]),
  }),
  /** From the middle of the kettle to that of the first basket, and from basket to basket. */
  first: 1.35,
  pitch: 1.2,
  wheel: Object.freeze({ small: 0.1, big: 0.17, pin: 0.095 }),
  /** Where the driver sits: ahead and height. */
  driver: Object.freeze([-0.48, 0.5]),
  /** Where the lid lies. */
  lid: Object.freeze([0.1, 0.9]),
});

/** Seats of one basket: [x, ahead]. Two on each of two benches, one a little ahead of the other: ears are wide. */
export const BENCH = Object.freeze([
  Object.freeze([0.16, 0.26]),
  Object.freeze([-0.16, 0.1]),
  Object.freeze([0.16, -0.12]),
  Object.freeze([-0.16, -0.27]),
]);

/**
 * Points to hang decoration on, for a theme (`RidePart.hang`): [x, ahead, height]. A live part has no baked points, so
 * they stand here. Along both long sides of a basket's cloth, over every head, and along the bow of the kettle; nothing
 * on the face of the kettle.
 */
export const HANG = Object.freeze({
  basket: Object.freeze({
    rim: Object.freeze([0.43, -0.43].map((x) => Object.freeze([Object.freeze([x, -0.4, 1.2]), Object.freeze([x, 0.4, 1.2])]))),
  }),
  engine: Object.freeze({
    rim: Object.freeze([Object.freeze([
      [0, 0.33, 1.2], [0, 0.1, 1.38], [0, -0.23, 1.43], [0, -0.53, 1.38], [0, -0.73, 1.12],
    ].map((point) => Object.freeze(point)))]),
    top: Object.freeze([Object.freeze([0, -0.23, 1.47])]),
  }),
});
