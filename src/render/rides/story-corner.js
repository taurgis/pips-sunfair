/**
 * @file The story corner (docs/rides/story-corner.md): a story on its little stage, which every corner chooses for
 * itself (`Ride.tale`), and eight who stand and watch it. It plays while somebody watches, and a tap on the corner
 * shows its funny moment at once.
 */
import { RIDES } from '../../shared/catalog/rides/index.js';
import { lotOf, rideShow } from './form.js';
import { musiciansStory } from './story-musicians.js';
import { pigsStory } from './story-pigs.js';
import { ROWS, STRIP } from './story-corner-stage.js';
import { SECONDS } from './story-corner-tools.js';
import { turnipStory } from './story-turnip.js';

const spec = RIDES['story-corner'];
/** The stories, in the order in which the button gives them, each with its funny moment in seconds. */
const TALES = [
  { play: turnipStory, funny: [13.4, 19] },
  { play: musiciansStory, funny: [13, 18.5] },
  { play: pigsStory, funny: [3.6, 8.6] },
];
/** Seconds of the funny moment on the screen. */
const FUNNY = 5.5;

/** Seat n: the front row first, from the left, which is farthest from the way in. */
const places = ROWS.flatMap((row) => row.x.map((x) => [x, row.y]));
const at = [0, 0, 0, 0.5, 0, 0];
function seat(n) {
  [at[0], at[1]] = places[n];
  return at;
}

/** A way along corners [x, y]: from the gate along the strip behind the watchers and straight up to the place. */
function path(side, to) {
  const lot = lotOf(spec);
  const [gx, gy] = side === 'in' ? lot.door : lot.exit;
  const points = [[gx, gy], [gx, STRIP], [to[0], STRIP], [to[0], to[1]]];
  const lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  const length = lengths.reduce((sum, l) => sum + l, 0);
  return {
    length,
    at(u, out) {
      let far = Math.max(0, Math.min(1, u)) * length;
      let i = 0;
      while (i < lengths.length - 1 && far > lengths[i]) far -= lengths[i++];
      const s = lengths[i] ? Math.min(1, far / lengths[i]) : 1;
      const [a, b] = [points[i], points[i + 1]];
      out[0] = a[0] + (b[0] - a[0]) * s;
      out[1] = a[1] + (b[1] - a[1]) * s;
      out[2] = 0;
      out[3] = i === lengths.length - 1 && s >= 1 ? 0.5 : ((Math.atan2(b[0] - a[0], b[1] - a[1]) / (Math.PI * 2)) + 1) % 1;
      return out;
    },
  };
}

const shows = TALES.map(({ play, funny }) => ({
  ...rideShow({
    kind: 'story-corner',
    speed: () => 0.6,
    parts: (k, _round, calm) => play(k < 0 ? -1 : k * SECONDS, calm),
    seat,
    way: { spec, path },
  }),
  sits: /** @type {const} */ ('stand'),
  lap: FUNNY,
  /** A tap shows the funny moment: the share of the round at the share `u` of the lap. */
  lapK: (u) => (funny[0] + (funny[1] - funny[0]) * u) / SECONDS,
}));

export default { ...shows[0], of: (ride) => shows[ride.tale ?? 0] ?? shows[0] };
