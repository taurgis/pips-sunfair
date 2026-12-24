/** @file What `Painter.live` gives for one frame: the rides and their parts that move, copied, because the caller uses its
 * list again. The same objects are used in every frame. */

/** A ride has at most so many parts that move: a pixel of the small picture says which in one byte. */
export const PARTS = 254;

const newPart = () => ({ model: '', frame: '', x: 0, y: 0, height: 0, turn: 0, pitch: 0, roll: 0, paint: 0, on: -1, joins: -1, shape: null });

export function createLiveList() {
  const rides = [];
  const parts = [];
  let rideCount = 0;
  let partCount = 0;

  /** What `Painter.live` gives: kept until the frame is drawn, because the caller uses its list again. */
  function add(x, y, how, paint, list, count) {
    const ride = (rides[rideCount] ??= { x: 0, y: 0, how: 0, paint: 0, from: 0, count: 0, seen: [] });
    ride.x = x;
    ride.y = y;
    ride.how = how;
    ride.paint = paint;
    ride.from = partCount;
    ride.count = 0;
    const seen = ride.seen;
    seen.length = 0;
    for (let i = 0; i < count && ride.count < PARTS; i++) {
      const given = list[i];
      seen.push(-1);
      if (!given.live) continue;
      const part = (parts[partCount] ??= newPart());
      // The shape is looked for again only when this place holds another one than in the last frame.
      if (part.model !== given.model || part.frame !== given.frame) {
        part.model = given.model;
        part.frame = given.frame;
        part.shape = null;
      }
      part.x = given.x;
      part.y = given.y;
      part.height = given.height;
      part.turn = given.turn;
      part.pitch = given.pitch ?? 0;
      part.roll = given.roll ?? 0;
      part.paint = given.paint ?? paint;
      part.on = given.on ?? -1;
      part.joins = given.joins ?? -1;
      seen[i] = ride.count++;
      partCount++;
    }
    for (let k = ride.from; k < partCount; k++) {
      const part = parts[k];
      part.on = seen[part.on] ?? -1;
      part.joins = seen[part.joins] ?? -1;
    }
    if (ride.count) rideCount++;
    else partCount = ride.from;
  }

  return {
    rides,
    parts,
    /** How many of `rides` are of this frame. */
    get count() {
      return rideCount;
    },
    add,
    clear() {
      rideCount = 0;
      partCount = 0;
    },
  };
}
