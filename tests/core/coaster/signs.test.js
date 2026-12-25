/** Each sign is read as its piece however it is turned, to whichever side it sticks out, and small or large. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readSigns } from '../../../src/core/coaster/signs.js';
import { withSigns } from '../../../tools/coaster/signs.mjs';

/** The sizes of each sign: half as wide as a curl, or how high a point is, in tiles. */
const SIZES = /** @type {const} */ ({
  loop: [{ r: 1 }, { r: 1.5 }, { r: 2.4 }],
  eee: [{ r: 0.9 }, { r: 1.3 }, { r: 1.7 }],
  snail: [{ r: 1.6 }, { r: 2 }, { r: 2.6 }],
  peak: [{ h: 2.4 }, { h: 3 }, { h: 4 }],
  zig: [{ h: 1.5 }, { h: 2 }, { h: 2.8 }],
});
const PIECE = /** @type {const} */ ({ loop: 'loop', eee: 'corkscrew', snail: 'helix', peak: 'drop', zig: 'hops' });

/** A drawing turned by `angle` about (32, 32), mirrored first when `side` is -1: the sign then sticks out the other way. */
function turned(line, angle, side) {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return line.map(([x, y]) => [32 + x * c - y * side * s, 32 + x * s + y * side * c]);
}

for (const [kind, sizes] of Object.entries(SIZES)) {
  test(`${kind}: eight angles, both sides, three sizes`, () => {
    const wrong = [];
    for (const size of sizes) {
      const drawn = withSigns(0, 0, 11, 7, [{ t: 0.5, kind: /** @type {any} */ (kind), ...size }], { from: Math.PI * 0.75 });
      for (const side of [1, -1]) {
        for (let k = 0; k < 8; k++) {
          const read = readSigns(turned(drawn, k * Math.PI / 4, side)).signs.map((one) => one.kind);
          if (read.join() !== PIECE[kind]) wrong.push(`${JSON.stringify(size)} side ${side} angle ${k * 45}: ${read.join() || 'nothing'}`);
        }
      }
    }
    assert.deepEqual(wrong, []);
  });
}
