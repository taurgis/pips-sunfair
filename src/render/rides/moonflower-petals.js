/**
 * @file The petals of the Moonflower (docs/rides/moonflower.md): ten, each of six stiff pieces that turn about each
 * other in the upright plane through the middle of the flower. Pure numbers, so that the model in art/, the movement
 * and the test of nothing through anything all read the same. Places are in tiles from the middle of the flower,
 * angles in radians.
 *
 * Shut, the pieces make a round bud: every cross-section of a petal is an arc round the middle of the flower. The
 * petals lie in two rings, the outer one `LAYER` further out, so that where two lie over each other none goes
 * through the other. Open, each piece has turned outward into a wide bowl: the petals toward the child lie low and
 * curl down over the edge, so that the riders are seen and the flower stays inside its lot, and those behind stand up.
 */

export const PETALS = 10;
export const PIECES = 6;
/** How long a petal is, how far from the middle and how high its hinge is. */
const LENGTH = 2.85;
const PIECE = LENGTH / PIECES;
const HINGE = 1.91;
const RIM = 0.98;
/** The outer ring of petals lies this much further out than the inner one. */
const LAYER = 0.07;
/** As the petals open the two rings make room for each other, the outer one more. */
const ROOM = Object.freeze([-0.05, 0.1]);

/** How far each piece leans outward from upright: shut; open in front, where it curls; open behind, a bowl. */
const SHUT = Object.freeze([-0.15, -0.49, -0.8, -1.05, -1.24, -1.42]);
const CURL = Object.freeze([0.5, 0.66, 0.92, 1.32, 1.9, 2.6]);
const BOWL = Object.freeze([0.4, 0.45, 0.55, 0.7, 0.92, 1.2]);
/**
 * The two right in front of the child lie lower still and long: the one that points into the corner of the lot has the
 * most room, the one beside the bridge a little less.
 */
const LOW = Object.freeze([0.55, 0.72, 0.98, 1.35, 1.75, 2.2]);
const LOWEST = Object.freeze([0.72, 0.92, 1.15, 1.42, 1.7, 1.98]);

/**
 * When in the opening of a petal each piece sets off: the tip first and the foot last, as a moonflower unfurls from its
 * edge; shut again, the foot goes first and the tip folds last over everybody.
 */
const LATE = Object.freeze([0.07, 0.06, 0.045, 0.03, 0.015, 0]);
/** A shut bud is twisted, as that of a real moonflower is, and untwists before it opens. */
const TWIST = 0.5;
/** The direction of the child's eye: the near corner of the lot. */
const EYE = Math.PI / 4;
const smooth = (a, b, x) => {
  const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

/** Is petal `i` in the outer ring? */
export const outer = (i) => i % 2 === 1;
/** The two petals on both sides of the bridge: narrow at the foot, so that there is a way in between them. */
const door = (i) => i === 0 || i === PETALS - 1;
/** Where petal `i` points when it is open: 0 to +y (the front), a quarter turn to +x. The bridge lies at 0. */
export const bearing = (i) => ((i + 0.5) / PETALS) * Math.PI * 2;

/**
 * How much petal `i` lies as those in front, 0 to 1. An inner petal never more than the two outer ones beside it, so
 * that it stays inside them.
 */
export function inFront(i) {
  const own = (n) => smooth(-0.35, 0.65, Math.cos(bearing((n + PETALS) % PETALS) - EYE));
  return outer(i) ? own(i) : Math.min(own(i - 1), own(i + 1));
}

/** How petal `i` lies when it is one of the two in front, or null. */
const ahead = (i) => (i === 0 ? LOW : i === 1 ? LOWEST : null);

/**
 * Half the angle a petal spans as seen from the middle, at `s` of its length: widest at a third, and round to a soft
 * point. A petal of the door is so narrow on that side, in its lower part, that somebody can walk between the two.
 */
function spread(s, narrow = false) {
  const at = narrow ? [0.18, 0.2, 0.24, 0.56, 0.55, 0.46, 0.34] : [0.34, 0.5, 0.6, 0.6, 0.55, 0.46, 0.34];
  const k = Math.min(PIECES - 1, Math.floor(s * PIECES));
  const f = s * PIECES - k;
  return at[k] + (at[k + 1] - at[k]) * f;
}

/** The joints of the shut bud, inner ring first: [distance from the middle, height] of the foot, the joints and the tip. */
const BUD = (() => {
  const inner = [[HINGE, RIM]];
  for (let k = 0; k < PIECES; k++) {
    inner.push([inner[k][0] + Math.sin(SHUT[k]) * PIECE, inner[k][1] + Math.cos(SHUT[k]) * PIECE]);
  }
  // The outer ring lies `LAYER` away, square to the petal: beside it at the foot, above it at the top.
  const out = inner.map(([r, h], k) => {
    const a = (SHUT[Math.max(0, k - 1)] + SHUT[Math.min(PIECES - 1, k)]) / 2;
    return [r + Math.cos(a) * LAYER, h - Math.sin(a) * LAYER];
  });
  return [inner, out];
})();
/** For each ring and piece: how far it leans in the bud, and how long it is. */
const RINGS = BUD.map((joints) => ({
  foot: joints[0],
  shut: SHUT.map((_, k) => Math.atan2(joints[k + 1][0] - joints[k][0], joints[k + 1][1] - joints[k][1])),
  length: SHUT.map((_, k) => Math.hypot(joints[k + 1][0] - joints[k][0], joints[k + 1][1] - joints[k][1])),
}));

/** The hinges of the pieces and the tip of a petal of `ring` (0 inner, 1 outer), as [distance from the middle, height]. */
function hinges(lean, ring, into = Array.from({ length: PIECES + 1 }, () => [0, 0])) {
  const { foot, length } = RINGS[ring];
  into[0][0] = foot[0];
  into[0][1] = foot[1];
  for (let k = 0; k < PIECES; k++) {
    into[k + 1][0] = into[k][0] + Math.sin(lean[k]) * length[k];
    into[k + 1][1] = into[k][1] + Math.cos(lean[k]) * length[k];
  }
  return into;
}

/** The leans of petal `i` when it is `open` of the way from shut (0) to open (1). */
function leans(i, open, into = Array(PIECES).fill(0)) {
  const last = Math.max(...LATE);
  const { shut } = RINGS[outer(i) ? 1 : 0];
  const front = inFront(i);
  const low = ahead(i);
  for (let k = 0; k < PIECES; k++) {
    const own = Math.max(0, Math.min(1, (open - LATE[k]) / (1 - last)));
    const f = own * own * (3 - 2 * own);
    const wide = low ? low[k] : BOWL[k] + (CURL[k] - BOWL[k]) * front;
    into[k] = shut[k] + (wide - shut[k]) * f;
  }
  return into;
}

/** Which way petal `i` points while the whole flower is `open` of the way: twisted in the bud. */
export function heading(i, open) {
  return bearing(i) + TWIST * (1 - smooth(0.03, 0.4, open));
}

const lean = Array(PIECES).fill(0);
const joint = hinges(SHUT, 0);

/**
 * Where the pieces of petal `i` are when it is `open` of the way: for each its hinge (x, height, y), which way it
 * points (turn) and how far it leans (pitch), both 0 to 1 round, as `RidePart` wants them.
 * @returns {{ x: number, y: number, height: number, turn: number, pitch: number }[]} the list and what is in it are used again;
 * `twist`: how open the whole flower is, which all petals share
 */
export function petalPose(i, open, into, twist = open) {
  const way = heading(i, twist);
  const [dx, dy] = [Math.sin(way), Math.cos(way)];
  const ring = outer(i) ? 1 : 0;
  leans(i, open, lean);
  hinges(lean, ring, joint);
  const room = ROOM[ring] * smooth(0.05, 0.35, open);
  for (let k = 0; k < PIECES; k++) {
    const part = into[k];
    part.x = dx * (joint[k][0] + room);
    part.y = dy * (joint[k][0] + room);
    part.height = joint[k][1];
    part.turn = way / (Math.PI * 2);
    part.pitch = lean[k] / (Math.PI * 2);
  }
  return into;
}

/**
 * How far each piece turns against the one below it when the flower opens, from the foot on. Its edges lie off the
 * line of the joint, so they would part there: the shapes of a piece meet the next at the middle of that turn, all of
 * it in the open flower and half of it on the way there, so that the change of shape is too small to be seen.
 */
export const BENT = Object.freeze(SHUT.slice(1).map((_, k) => {
  const turned = (wide) => wide[k + 1] - SHUT[k + 1] - (wide[k] - SHUT[k]);
  return (turned(CURL) + turned(BOWL)) / 2;
}));
/** The shapes of a piece: the end of their name, how much of that turn they have, and from how far open they serve. */
export const BENDS = Object.freeze([
  Object.freeze({ end: '', bend: 0, from: 0 }),
  Object.freeze({ end: 'h', bend: 0.5, from: 0.33 }),
  Object.freeze({ end: 'o', bend: 1, from: 0.67 }),
]);

/** At the end of the name of a shape: the vein along the middle of its outside is lit. */
export const VEIN = 'v';
/**
 * The shape of piece `k` of petal `i`: `p` inner and `q` outer ring, `d` and `e` the narrow ones of the door, and
 * behind that the end of its bend.
 */
export const pieceShape = (i, k, open = 0, vein = false) => {
  const kind = door(i) && k < PIECES / 2 ? (outer(i) ? 'e' : 'd') : outer(i) ? 'q' : 'p';
  return `${kind}${k}${BENDS[open > BENDS[2].from ? 2 : open > BENDS[1].from ? 1 : 0].end}${vein ? VEIN : ''}`;
};

/** How long piece `k` of a petal of `ring` is. */
export const pieceLength = (k, ring) => RINGS[ring].length[k];

/**
 * A point of piece `k`, at `t` 0 to 1 along it and at `a` -1 to 1 across it, as the piece is modelled: x across, up
 * along the piece when it stands upright, z out. `deep` moves it toward the middle of the flower, for the inside.
 */
export function piecePoint(k, ring, narrow, t, a, deep = 0) {
  // Only the side toward the door is narrow: that of an inner petal is the one of `a` below 0, of an outer one above.
  const thin = narrow && (ring ? a > 0 : a < 0);
  const [r0, h0] = BUD[ring][k];
  const along = RINGS[ring].shut[k];
  const far = RINGS[ring].length[k] * t;
  // The middle line of the shut piece, and the arc round the middle of the flower that the cross-section follows.
  const radius = Math.max(0, r0 + Math.sin(along) * far - deep);
  const psi = a * spread((k + t) / PIECES, thin);
  const out = radius * Math.cos(psi) - r0;
  const up = h0 + Math.cos(along) * far - h0;
  return [radius * Math.sin(psi), up * Math.cos(along) + out * Math.sin(along), -up * Math.sin(along) + out * Math.cos(along)];
}

/**
 * Which way the petal faces at `a` across it, as piece `k` is modelled. Not the flat face of the piece: the round of
 * the whole petal, leaning the same way from foot to tip, so that light and shade run along the bands and no piece
 * stands out. `bend`: of the shape, 0 shut to 1 open.
 */
export function pieceNormal(k, ring, narrow, t, a, bend) {
  const psi = a * spread(Math.min(1, (k + t) / PIECES), narrow && (ring ? a > 0 : a < 0));
  // How the piece stands when it is seen, and how the whole petal leans as the light finds it.
  const { shut } = RINGS[ring];
  const tipped = shut[k] + ((CURL[k] + BOWL[k]) / 2 - shut[k]) * bend;
  const face = -0.4 + 0.75 * bend;
  const [x, y, z] = [Math.sin(psi) * Math.cos(face), -Math.sin(face), Math.cos(psi) * Math.cos(face)];
  const [c, q] = [Math.cos(tipped), Math.sin(tipped)];
  return [x, y * c + z * q, z * c - y * q];
}
