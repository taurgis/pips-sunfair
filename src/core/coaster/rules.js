/**
 * @file The numbers of a coaster (docs/rides/coaster.md). Lengths and heights in tiles, time in seconds.
 * A limit is what every track keeps; a design number is what the planner aims at, with room to spare,
 * because a saved track is rounded to sixteenths of a tile.
 */

export const SIZE = 64; // tiles along one side of the island, as in core/world/
export const TICK = 0.6; // one tick of the day
export const WAIT = 3; // ticks in the station before the train leaves
export const HOME = 5; // ticks in the station after it came home

/* --------------------------------------------------------------- the station */

export const LOT_W = 4;
export const STATION_HIGH = 2.8; // the roof over the platform, 1.35 above the rail
export const LOT_H = 3; // two rows of station and the yard in front
export const STATION = 4; // length of rail in the station; the rail lies one tile into the lot
export const RAIL = 23 / 16; // the rail in the station, on a raised deck with stairs: visitors pass under it
export const BRAKE = 3; // the last tiles before the station are level, with brake fins
export const LEVEL_IN = 4; // designed level, so that the rounded track is level over BRAKE

/* --------------------------------------------------------------------- slopes */

export const TAN28 = 0.53171; // the lift
export const TAN40 = 0.8391; // the steepest anywhere
export const DROP = 0.7265; // design: 36 degrees
export const LIFT_ROUND = 1.2; // the lift is rounded over this much at both ends
export const LOWEST = 0.75; // design height of a valley
export const TOP_MIN = 2.6;
export const TOP_MAX = 7.2;
export const CEILING = 8.5; // no hill is ever pulled higher than this

/* ---------------------------------------------------------------------- bends */

export const RADIUS_LOW = 1.5;
export const RADIUS_HIGH = 2;
export const HIGH = 3; // above this height the wider bend
export const BEND_LOW = 1.85; // design
export const BEND_HIGH = 2.3; // design

/* ----------------------------------------------------------------------- room */

export const APART = 1.4; // track above track
export const NEAR = 0.9; // closer than this, one track has to be above the other
export const SIDE = 0.6; // free to each side of the middle
export const ABOVE = 1.2; // free above the rail
export const BELOW = 0.3; // ties and spine under the rail
export const WALK = 23 / 16; // lowest rail over a path or a yard: the brakes cross at station height
export const RAIL_WIDE = 0.26; // half the width of the ties

/* ------------------------------------------------------------- bank and speed */

export const GRAVITY = 8.2; // the real one, in tiles
export const BANK_PART = 0.8; // of the lean that the speed asks for
export const BANK_MAX = TAN40;
export const ROLL_MAX = 15; // degrees in a tile
export const LIFT_SPEED = 1.1;
export const FAST = 5;
export const ROLL_GRAVITY = 3.2; // slower than a real fall, so that a child can follow
export const DRAG = 0.03; // of speed squared lost for every tile rolled

/* ---------------------------------------------------------------------- train */

export const CARS = 6;
export const CAR_GAP = 0.62; // from one car to the next
export const HEAD = 3.575; // where the first car stands in the station
export const MIDDLE = (CARS - 1) * CAR_GAP / 2; // from the first car to the middle of the train

/* ------------------------------------------------------------------- supports */

export const BLOCKS_UNDER = 0.6; // lower than this the ties lie on blocks
export const AFRAME_OVER = 2.5;
export const POST_EVERY = 1.5;
export const POST_GAP = 3; // never further apart than this
export const BRIDGE = 5.5; // over a path or a yard only, as a bridge with a heavier spine
export const SPINE = 0.13; // the third tube, under the rails
export const FOOT = 0.1; // a foot keeps this far from what stands there

/* --------------------------------------------------------------------- stroke */

export const STEP = 0.25; // between two samples of a track
export const SPACING = 1; // between two saved points
export const SHORTEST_STROKE = 6; // less than this was a tap, not a line
export const SHORTEST_LINE = 38; // a shorter stroke is made bigger first
