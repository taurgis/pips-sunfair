/**
 * @file Turning the view in quarters: two fingers that twist, the button with the island, and the keys. While fingers twist,
 * the park goes along under them; let go, and it glides on to the nearest side. In calm motion the park fades in on the
 * other side. Only the picture turns: the park, the day and what is saved know nothing of it.
 */

/** Seconds for a whole quarter, and the least that a small rest takes. */
const QUARTER = 0.8;
const LEAST = 0.25;
/** A twist of so much of a quarter is meant: it goes on to the next side. */
const MEANT = 0.28;

const ease = (k) => k * k * (3 - 2 * k);

/**
 * @param {Pick<import('../contracts.js').Painter, 'look'>} painter
 * @param {{ around(sx: number, sy: number, run: () => void): void }} camera keeps what lies under a point of the screen there
 * @param {{ calm: () => boolean, fade: () => void, onSide?: (side: number, quarters: number) => void }} hooks
 */
export function createLookRound(painter, camera, { calm, fade, onSide = () => {} }) {
  /** Quarters, not brought back to 0 to 3, so that it never turns the long way round. */
  let now = 0;
  let goal = 0;
  /** The glide: from where, how long, and how far in seconds. @type {{ from: number, long: number, done: number }|null} */
  let glide = null;
  let twisting = false;
  /** How far the fingers of this twist have turned on the screen, in quarters. */
  let shown = 0;
  /** The side that the last twist began from, and the point of the screen that stays. */
  let began = 0;
  let pivot = [0, 0];

  function set(next) {
    now = next;
    camera.around(pivot[0], pivot[1], () => painter.look?.(next));
    onSide(((goal % 4) + 4) % 4, next);
  }

  function go(side) {
    goal = side;
    if (calm()) {
      glide = null;
      if (now !== goal) fade();
      set(goal);
      return;
    }
    glide = { from: now, long: Math.max(LEAST, QUARTER * Math.min(1.5, Math.abs(goal - now))), done: 0 };
  }

  return {
    get side() { return ((goal % 4) + 4) % 4; },
    /** Another quarter, about the middle of the screen. @param {number} quarters 1 or -1 */
    by(quarters) {
      if (twisting) return;
      pivot = [0, 0];
      go(Math.round(goal) + quarters);
    },
    /** This side, at once: that of a photo. @param {number} [side] 0 to 3; without it that with the gate in front */
    to(side = 0) {
      glide = null;
      twisting = false;
      pivot = [0, 0];
      goal = side;
      if (now !== side) set(side);
    },
    /** A park opens with the gate in front. */
    reset() {
      this.to(0);
    },
    /** A key of input/keys.js; true when it was one of these. @param {string} name */
    key(name) {
      const quarters = { round: 1, 'back-round': -1 }[name];
      if (quarters) this.by(quarters);
      return Boolean(quarters);
    },
    /**
     * Two fingers twist, or let go.
     * @param {number|null} angle radians on the ground since the last time, null when they let go
     * @param {number} sx from the middle of the screen @param {number} sy
     * @param {number} [seen] how far they have turned on the screen since they landed, in radians
     */
    twist(angle, sx, sy, seen) {
      if (angle === null) {
        this.rest();
        return;
      }
      if (!twisting) {
        twisting = true;
        began = Math.round(now);
        glide = null;
        shown = 0;
      }
      shown = seen === undefined ? shown + angle / (Math.PI / 2) : seen / (Math.PI / 2);
      pivot = [sx, sy];
      // In calm motion nothing turns under the fingers: the side changes when they let go.
      if (calm()) now += angle / (Math.PI / 2);
      else set(now + angle / (Math.PI / 2));
    },
    /** The fingers let go. */
    rest() {
      if (!twisting) return;
      twisting = false;
      const much = now - began;
      const whole = Math.trunc(much);
      /* Under a quarter it is judged as the fingers turned on the screen: the park lies tilted, so the same twist is up to
         half or double on the ground, by how the hand stands. */
      const part = whole ? much - whole : shown;
      go(began + whole + (Math.abs(part) > MEANT ? Math.sign(part) : 0));
    },
    /** @param {number} dt seconds */
    step(dt) {
      if (!glide) return;
      glide.done += dt;
      const k = Math.min(1, glide.done / glide.long);
      const { from } = glide;
      if (k === 1) glide = null;
      set(k === 1 ? goal : from + (goal - from) * ease(k));
    },
  };
}
