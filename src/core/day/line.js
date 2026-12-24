/**
 * @file The line in the yard of a ride: first come, first on. Everybody has a place of their own, and the
 * line moves up like a real one: somebody starts only when there is a free place between them and the
 * one in front. So nobody is ever closer than a place, and nobody passes anybody.
 */
import { key } from './trail.js';

/** `places`: head first. `door`: where the head steps onto the ride. */
export function createLine(places, door) {
  const length = places.length;
  /** Head first: { pos, target, leg }. A target of -1 is the ride. */
  let members = [];
  let clock = 0;
  const pending = [];
  let closed = false;
  const at = (p) => (p < 0 ? door : places[p]);

  /** Moves everybody on, tick by tick, up to tick t. */
  function advance(t) {
    while (clock < t && members.length) {
      let ahead = -9;
      let left = 0;
      for (const m of members) {
        const before = m.pos;
        if (m.pos > m.target && ahead <= m.pos - 2) {
          const [ax, ay] = at(m.pos);
          m.pos -= 1;
          const [bx, by] = at(m.pos);
          key(m.leg, clock, ax, ay);
          key(m.leg, clock + 1, bx, by);
          if (m.pos < 0) left++;
        }
        ahead = before;
      }
      if (left) members = members.filter((m) => m.pos >= 0);
      clock++;
    }
    if (clock < t) clock = t;
  }

  const waiting = () => members.filter((m) => m.target >= 0);

  /**
   * Would everybody still find the last place free who is expected, with one more at tick t? Somebody comes
   * up to it during the tick before, so it has to be free then already.
   */
  function feasible(t) {
    const copy = members.map((m) => ({ pos: m.pos, target: m.target }));
    const due = [...pending, t].sort((a, b) => a - b);
    let count = copy.reduce((n, m) => n + (m.target >= 0 ? 1 : 0), 0);
    let taken = false;
    for (let tick = clock, next = 0; next < due.length; tick++) {
      const now = copy.some((m) => m.pos === length - 1);
      if (tick >= due[next]) {
        if (due[next] >= t && (now || taken)) return false;
        copy.push({ pos: length - 1, target: count++ });
        next++;
      }
      taken = now;
      let ahead = -9;
      for (const m of copy) {
        const before = m.pos;
        if (m.pos >= 0 && m.pos > m.target && ahead <= m.pos - 2) m.pos -= 1;
        ahead = before;
      }
    }
    return true;
  }

  return {
    length,
    places,
    advance,
    waiting,
    get closed() { return closed; },
    close() { closed = true; },
    /** How many have a place: those who stand in the line and those on the way to it. */
    get count() { return waiting().length + pending.length; },
    /** May somebody arrive at tick t: is there a place for them, and is the way up free? */
    may(t, apart) {
      if (this.count >= length || t <= clock) return false;
      for (const p of pending) if (p - t < apart && t - p < apart) return false;
      return feasible(t);
    },
    expect(t) {
      pending.push(t);
      pending.sort((a, b) => a - b);
    },
    /** Somebody who was expected does not come after all. */
    drop(t) {
      const i = pending.indexOf(t);
      if (i >= 0) pending.splice(i, 1);
    },
    /** The tick of the last one who is still expected. */
    get last() { return pending.length ? pending[pending.length - 1] : 0; },
    /** Arrives at the last place at tick t. Gives the place that is theirs. */
    join(t, leg) {
      advance(t);
      this.drop(t);
      const target = waiting().length;
      const [x, y] = places[length - 1];
      key(leg, t, x, y);
      members.push({ pos: length - 1, target, leg });
      leg.place = target;
      leg.steps = [[t, target]];
      return target;
    },
    /** At tick t, as many as `seats` of those who stand at the front get on. They reach the door 1, 3, 5 … ticks later. */
    board(t, seats) {
      advance(t);
      const line = waiting();
      let n = 0;
      if (closed) return [];
      while (n < line.length && n < seats && line[n].pos === n) line[n++].target = -1;
      for (let i = n; i < line.length; i++) {
        line[i].target = i - n;
        line[i].leg.steps.push([t, i - n]);
      }
      return line.slice(0, n).map((m, j) => ({ leg: m.leg, seat: j, at: t + 2 * j + 1 }));
    },
    /** Where somebody with this leg stands in the line now, or -1. */
    posOf: (leg) => members.find((m) => m.leg === leg)?.pos ?? -1,
    /** The ride goes: those who wait leave the line, the last one first. */
    empty(t) {
      advance(t);
      const out = waiting().reverse();
      members = members.filter((m) => m.target < 0);
      return out.map((m) => ({ leg: m.leg, pos: m.pos }));
    },
  };
}
