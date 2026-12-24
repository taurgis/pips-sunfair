/** The cloud of the shower on the arc: over its hours, beside the sun when the sun is there, inside the band. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pointOn } from '../../../src/ui/play/arc.js';
import { beside } from '../../../src/ui/play/shower.js';

test('the cloud keeps its place until the sun comes there, then stands beside it, always on the arc', () => {
  for (const [width, sun, mark] of [[170, 40, 24], [248, 40, 24], [640, 52, 32]]) {
    for (let home = 0; home <= width; home += 5) {
      for (let tick = 0; tick <= 1200; tick += 20) {
        const at = pointOn(tick, width, 60, true)[0];
        const x = beside(home, at, { width, sun, mark });
        assert.ok(x >= mark * 0.46 && x <= width - mark * 0.46, `on the arc: ${x} of ${width}`);
        assert.ok(Math.abs(x - at) >= sun / 2 + mark * 0.46, `beside the sun: ${x}, sun at ${at}`);
        if (Math.abs(home - at) > 60 && home >= 16 && home <= width - 16) assert.equal(x, home);
      }
    }
  }
});

test('on a day with a shower the curve lies lower and leaves room above it', () => {
  assert.ok(pointOn(600, 300, 60, true)[1] > pointOn(600, 300, 60)[1] + 6);
  assert.equal(pointOn(0, 300, 60, true)[0], pointOn(0, 300, 60)[0]);
});
