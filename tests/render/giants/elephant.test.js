/** The giant elephant: asleep, waking and as a ride, nothing jumps, sinks into the ground or passes through anybody. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PIECES } from '../../../art/models/giants/elephant.js';
import { group } from '../../../art/kit/index.js';
import { takeApart } from '../../../tools/bake/triangles.mjs';
import { pack, planDay } from '../../../src/core/day/index.js';
import { makePark } from '../../../tools/clip/parks.mjs';
import { rig } from '../../../src/shared/elephant/rig.js';
import { asleep, sleeping, waking, WAKING } from '../../../src/shared/elephant/wake.js';
import { createGiants } from '../../../src/render/giants/index.js';
import { SLIDE, TOWER, elephant, movesOf } from '../../../src/render/rides/elephant.js';
import { lotOf } from '../../../src/render/rides/form.js';
import RIDE from '../../../src/shared/catalog/rides/elephant.js';
import { partOnly } from '../../helpers/part.mjs';

const TAU = Math.PI * 2;
/** Pixels of a tile at normal zoom. */
const ZOOM = 32;
/** Ticks from one look at the stairs and the slide to the next: `npm run quick` looks less often. */
const LOOK = partOnly(import.meta.url) ? 2.5 : 0.5;
const points = new Map();
/** Some points of the skin of a piece, in its own measures. */
function skin(shape) {
  if (!points.has(shape)) {
    const all = takeApart(group(PIECES[shape]())).position;
    const some = [];
    for (let i = 0; i < all.length; i += 3 * 17) some.push([all[i], all[i + 1], all[i + 2]]);
    points.set(shape, some);
  }
  return points.get(shape);
}

/** Where a point of a part is: first roll, then pitch, then turn, then its place (`RidePart`). */
function placed([x, y, z], { pitch, roll, turn }, at) {
  const [cr, sr] = [Math.cos(roll), Math.sin(roll)];
  const [a, b] = [x * cr - y * sr, x * sr + y * cr];
  const [cp, sp] = [Math.cos(pitch), Math.sin(pitch)];
  const [c, d] = [b * cp - z * sp, b * sp + z * cp];
  const [ct, st] = [Math.cos(turn), Math.sin(turn)];
  return [a * ct + d * st + at[0], c + at[1], -a * st + d * ct + at[2]];
}

/** The pieces of her in her own measures, by a name that stays when a shape is swapped for another. */
const pieces = (posture) => new Map(rig(posture).parts.map((p) => [p.shape.replace(/^(eyes|body).*/, '$1'), p]));
const family = (part) => skin(part.shape).map((p) => placed(p, part, [part.x, part.y, part.z]));

test('asleep, waking and awake she never sinks into the ground', () => {
  const postures = [...[0, 1, 2, 3].map(asleep), sleeping(0.4), {}];
  for (let s = 0; s < WAKING; s += 0.25) postures.push(waking(s), waking(s, true));
  for (const posture of postures) {
    for (const [name, part] of pieces(posture)) {
      if (name === 'saddle') continue;
      const low = Math.min(...family(part).map((p) => p[1]));
      assert.ok(low > -0.12, `${name} at ${low.toFixed(2)} (up ${posture.up})`);
    }
  }
});

test('waking and sleeping she never moves more than two pixels from one picture to the next, at 60 a second', () => {
  const run = (from, to, make) => {
    let before = null;
    for (let f = Math.round(from * 60); f <= to * 60; f++) {
      const now = pieces(make(f / 60));
      if (before) {
        for (const [name, part] of now) {
          const last = before.get(name);
          /* A swapped shape (eyes, belly) is another picture, not a movement. */
          if (!last || last.shape !== part.shape) continue;
          const a = family(last);
          const far = Math.max(...family(part).map((p, i) => Math.hypot(p[0] - a[i][0], p[1] - a[i][1], p[2] - a[i][2])));
          assert.ok(far * ZOOM <= 2, `${name} moves ${(far * ZOOM).toFixed(1)} pixels at ${(f / 60).toFixed(2)} s`);
        }
      }
      before = now;
    }
  };
  run(0, WAKING - 0.02, (s) => waking(s));
  run(0, WAKING - 0.02, (s) => waking(s, true));
  run(0, 10, (s) => sleeping(s));
});

/** A round with all fourteen seats taken. */
const full = { from: 0, to: RIDE.round, seats: Int16Array.from({ length: 14 }, (_, n) => n) };
const visible = (n, t) => t >= 2 * n + 1 && t <= full.to + n;

test('a round leaves time to get on by the stairs and off by the slide', () => {
  const [start, end] = movesOf(full);
  assert.ok(end - start >= 16, `she moves for only ${(end - start).toFixed(1)} ticks`);
  const lot = lotOf(RIDE);
  for (let n = 0; n < 14; n++) {
    const first = elephant.rider(n, full, 2 * n + 1).slice(0, 3);
    assert.ok(Math.hypot(first[0] - lot.door[0], first[1] - lot.door[1]) < 0.1, `${n} starts at the door`);
    const last = elephant.rider(n, full, full.to + n).slice(0, 3);
    assert.ok(Math.hypot(last[0] - lot.exit[0], last[1] - lot.exit[1]) < 0.1, `${n} ends at the exit`);
  }
});

test('nobody walks or sits through anybody on the way up, on her back or on the way down', () => {
  for (let t = 0; t <= full.to + 13; t += 0.1) {
    const who = [];
    for (let n = 0; n < 14; n++) if (visible(n, t)) who.push([n, ...elephant.rider(n, full, t).slice(0, 3)]);
    for (let i = 0; i < who.length; i++) {
      for (let j = i + 1; j < who.length; j++) {
        const [a, ax, ay, ah] = who[i];
        const [b, bx, by, bh] = who[j];
        if (Math.abs(ah - bh) > 0.5) continue;
        const far = Math.hypot(ax - bx, ay - by);
        assert.ok(far > 0.27, `${a} and ${b} are ${far.toFixed(2)} apart at tick ${t.toFixed(1)}`);
      }
    }
  }
});

/** Every point of her skin as she is at tick t of the full round, in the measures of the ride: x, height, y. */
function herAt(t) {
  const [start, end] = movesOf(full);
  const k = t < start || t > end ? -1 : (t - start) / (end - start);
  return elephant.parts(k, 0, false, t).filter((p) => p.live && !['saddle', 'bridge', 'drop', 'spray'].includes(p.frame))
    .flatMap((p) => family({ shape: p.frame, x: p.x, y: p.height, z: p.y, turn: p.turn * TAU, pitch: p.pitch * TAU, roll: p.roll * TAU }));
}

test('nobody who walks, sits or slides goes through her', () => {
  for (let t = 0; t <= full.to + 13; t += 0.5) {
    const her = herAt(t);
    for (let n = 0; n < 14; n++) {
      if (!visible(n, t)) continue;
      const [x, y, height] = elephant.rider(n, full, t);
      /* An animal is up to 0.38 deep. */
      const inside = her.find((p) => Math.hypot(p[0] - x, p[2] - y) < 0.19 && p[1] > height + 0.05 && p[1] < height + 0.75);
      assert.equal(inside, undefined, `${n} at ${[x, y, height].map((v) => v.toFixed(2))} goes through her at tick ${t}`);
    }
  }
});

test('the stairs and the slide stand clear of her, also while she sways', () => {
  const lines = [SLIDE, [[TOWER.x, TOWER.foot, 0], [TOWER.x, TOWER.top, TOWER.floor]]].flatMap((line) => line.slice(1).flatMap((to, i) =>
    Array.from({ length: 12 }, (_, j) => to.map((v, k) => line[i][k] + (v - line[i][k]) * (j / 11)))));
  for (let t = 0; t <= full.to; t += LOOK) {
    const near = herAt(t).find(([px, ph, py]) => lines.some(([x, y, h]) => Math.hypot(px - x, py - y) < 0.29 && Math.abs(ph - h) < 0.2));
    assert.equal(near, undefined, `she is at ${near?.map((v) => v.toFixed(2))} at tick ${t}`);
  }
});

test('nobody who walks or rides moves in jumps', () => {
  /* 0.6 s a tick: 36 pictures a tick. Sliding is the fastest. */
  const step = 1 / 36;
  for (let n = 0; n < 14; n++) {
    let last = null;
    for (let t = 2 * n + 1; t <= full.to + n; t += step) {
      const now = elephant.rider(n, full, t).slice(0, 3);
      if (last) {
        const far = Math.hypot(now[0] - last[0], now[1] - last[1], now[2] - last[2]);
        assert.ok(far * ZOOM <= 2, `${n} jumps ${(far * ZOOM).toFixed(1)} pixels at tick ${t.toFixed(2)}`);
      }
      last = now;
    }
  }
});

test('her parts on the ride move smoothly, and her trunk goes up once a round', () => {
  const [start, end] = movesOf(full);
  let lifted = 0;
  let before = null;
  for (let t = start - 2; t <= end + 2; t += 1 / 36) {
    const k = t < start || t > end ? -1 : (t - start) / (end - start);
    const now = elephant.parts(k, 0, false, t).filter((p) => p.live && !['drop', 'spray'].includes(p.frame))
      .map((p) => ({ name: p.frame.replace(/^eyes.*/, 'eyes'), shape: p.frame, x: p.x, y: p.height, z: p.y,
        turn: p.turn * TAU, pitch: p.pitch * TAU, roll: p.roll * TAU }));
    if (before) {
      for (const [i, part] of now.entries()) {
        const last = before[i];
        if (part.shape === 'bridge' || last.shape !== part.shape) continue;
        const a = family(last);
        const far = Math.max(...family(part).map((p, j) => Math.hypot(p[0] - a[j][0], p[1] - a[j][1], p[2] - a[j][2])));
        assert.ok(far * ZOOM <= 2, `${part.name} moves ${(far * ZOOM).toFixed(1)} pixels at tick ${t.toFixed(2)}`);
      }
    }
    before = now;
    lifted = Math.max(lifted, now.find((p) => p.name === 'trunk7').y);
  }
  assert.ok(lifted > 3.5, `the tip of her trunk gets to ${lifted.toFixed(1)}`);
});

test('in the morning, while the day stands still, her eyes are open', () => {
  const eyes = elephant.parts(-1, 0, false, 0).filter((p) => p.live && p.frame.startsWith('eyes')).map((p) => p.frame);
  assert.deepEqual(eyes, ['eyesOpen']);
});

/** What `giants` puts in the picture, over looks at parks: `look` says whether it named her ride and whether she was drawn. */
function watched() {
  let now = 0;
  let drawn = 0;
  const painter = /** @type {any} */ ({ live: () => { drawn++; }, load: async () => {} });
  const giants = createGiants(painter, { clock: () => now });
  return {
    look(input, at) {
      now = at;
      const away = giants.waking() === 'elephant';
      const had = drawn;
      giants.put(/** @type {any} */ ({ input: { deeds: [], ...input } }), 0);
      return { away, drawn: drawn > had, wakes: giants.waking() === 'elephant' };
    },
  };
}
const shut = { island: 'home', day: 6, open: ['meadow'], rides: [{ id: 1, kind: 'carousel' }] };
const opened = { island: 'home', day: 7, open: ['meadow', 'garden'], rides: [{ id: 1, kind: 'carousel' }, { id: 2, kind: 'elephant' }] };

test('from asleep to her ride she is in every frame, and never twice', () => {
  const park = watched();
  park.look(shut, 0);
  /* The first frame of the open garden: her ride is left out while she is drawn lying down. */
  assert.deepEqual(park.look(opened, 1), { away: true, drawn: true, wakes: true });
  for (let at = 1 + WAKING - 0.1; at < 1 + WAKING + 0.2; at += 0.016) {
    const frame = park.look(opened, at);
    assert.equal(frame.drawn, frame.away, `at ${at.toFixed(2)} s her ride is ${frame.away ? '' : 'not '}left out and she is ${frame.drawn ? '' : 'not '}drawn`);
  }
  assert.equal(park.look(opened, 2 + WAKING).away, false);
});

test('she wakes the morning after a ride was taken away, too', () => {
  const park = watched();
  park.look({ ...shut, rides: [...shut.rides, { id: 3, kind: 'teacups', until: 400 }] }, 0);
  assert.equal(park.look(opened, 1).wakes, true);
});

test('another park with an open garden does not wake her', () => {
  for (const other of [{ ...opened, island: 'free', day: 1 }, { ...opened, day: 12 }, { ...opened, rides: [{ id: 5, kind: 'teacups' }] }]) {
    const park = watched();
    park.look(shut, 0);
    assert.equal(park.look(other, 1).wakes, false, JSON.stringify(other));
  }
});

test('a day with her trick is planned, the same every time', () => {
  const park = () => {
    const input = makePark({ rides: 4, things: { icecream: 3 }, day: 1 });
    input.deeds = [{ kind: 'elephant', x: 24, y: 29, at: 500 }];
    return input;
  };
  const plan = planDay(park()).result();
  assert.ok(plan.count >= 60);
  assert.deepEqual(pack(planDay(park()).result()), pack(plan));
});
