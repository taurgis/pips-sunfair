/** A lake that a child of seven draws: it closes also when the finger misses its beginning a little. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { insideOf } from '../../src/core/park/water.js';
import { tilesAlong } from '../../src/input/line.js';
import { tileOf } from '../../src/shared/iso.js';
import { closedKindly, MISS } from '../../src/shared/water.js';

/** Numbers from 0 to 1 that are the same in every run. */
function dice(seed) {
  let at = seed >>> 0;
  return () => {
    at = (Math.imul(at, 1664525) + 1013904223) >>> 0;
    return at / 2 ** 32;
  };
}

/** A shaky arc of `turn` radians round a middle, a spot every half tile or nearer. */
function arc(die, [cx, cy], r, turn) {
  const from = die() * Math.PI * 2;
  const way = die() < 0.5 ? -1 : 1;
  const count = Math.ceil((r * Math.abs(turn)) / 0.4);
  return Array.from({ length: count + 1 }, (_, i) => {
    const angle = from + way * turn * (i / count);
    const far = r + (die() - 0.5) * 0.4;
    return /** @type {[number, number]} */ ([cx + Math.cos(angle) * far, cy + Math.sin(angle) * far]);
  });
}

const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

test('200 shaky rounds that miss their beginning by up to 1.5 tiles close, short of it or past it', () => {
  const die = dice(1);
  let rounds = 0;
  while (rounds < 200) {
    const r = 2.5 + die() * 3.5;
    const miss = die() * MISS;
    const gap = 2 * Math.asin(miss / (2 * r));
    const spots = arc(die, [32, 32], r, Math.PI * 2 + (die() < 0.5 ? -gap : gap));
    if (apart(spots[0], spots.at(-1)) > MISS) continue;
    rounds += 1;
    const inside = insideOf(tilesAlong(closedKindly(spots)));
    assert.ok(inside.includes(tileOf(32, 32)), `round ${rounds}: r ${r.toFixed(1)}, missed by ${apart(spots[0], spots.at(-1)).toFixed(2)}`);
  }
});

test('200 lines that stay open are left as they are', () => {
  const die = dice(2);
  for (let n = 0; n < 200; n++) {
    let spots;
    if (n % 2) {
      // a bow, and also nearly a round, with a mouth of three tiles or more
      const r = 2.5 + die() * 4;
      const mouth = Math.min(3 + die() * 4, r * 1.9);
      spots = arc(die, [32, 32], r, Math.PI * 2 - 2 * Math.asin(mouth / (2 * r)));
    } else {
      // a wavy line across the grass, for a stream
      const long = 3 + die() * 14;
      spots = Array.from({ length: Math.ceil(long * 2) + 1 }, (_, i) => /** @type {[number, number]} */ ([20 + i / 2, 30 + Math.sin(i / 4) * die()]));
    }
    assert.equal(closedKindly(spots), spots, `line ${n}`);
  }
});

test('a dab and a short line never close by themselves', () => {
  const dab = /** @type {[number, number][]} */ ([[20, 20], [20.2, 20.1]]);
  const hairpin = /** @type {[number, number][]} */ ([[20, 20], [23, 20], [23, 21], [20, 21]]);
  assert.equal(closedKindly(dab), dab);
  assert.equal(closedKindly(hairpin), hairpin);
  assert.deepEqual(closedKindly([]), []);
});
