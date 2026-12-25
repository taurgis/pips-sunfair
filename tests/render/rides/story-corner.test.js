/**
 * @file The story corners, measured: nobody walks through anybody or anything on the stage, the friends keep hold of
 * the turnip, nobody leaves the stage or jumps, and the watchers stand before it and look at it. The real triangles
 * of the models, at the places the stories give them.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { musiciansStory } from '../../../src/render/rides/story-musicians.js';
import { pigsStory } from '../../../src/render/rides/story-pigs.js';
import { turnipStory } from '../../../src/render/rides/story-turnip.js';
import { STAGE } from '../../../src/render/rides/story-corner-stage.js';
import corner from '../../../src/render/rides/story-corner.js';
import { partOnly } from '../../helpers/part.mjs';
import { cut, solid, triangles } from './sunflower-wheel-shapes.js';

const TAU = Math.PI * 2;
const STORIES = { turnip: turnipStory, musicians: musiciansStory, pigs: pigsStory };
/** Seconds from one look to the next. `npm run quick` looks less often. */
const LOOK = partOnly(import.meta.url) ? 0.5 : 0.1;
/** Who stands on somebody presses into the hood below, or into the donkey's back, by this much. */
const PRESS = 0.05;
/** A hair above the boards: standing on them is not cutting them. */
const LIFT = 0.004;
/** What is light or sound, or hangs flat on the board. */
const FLAT = /^(glow|note|puff|straws|mound|window|shutters\d)$/;

const cache = new Map();
function local({ model, frame }) {
  const key = `${model} ${frame}`;
  if (!cache.has(key)) cache.set(key, triangles(model, frame));
  return cache.get(key);
}

/** The triangles of a part where it is put: rolled, leant, turned, and moved there, `up` higher. */
function placed(part, up = 0) {
  const [ct, st] = [Math.cos(part.turn * TAU), Math.sin(part.turn * TAU)];
  const [cp, sp] = [Math.cos((part.pitch ?? 0) * TAU), Math.sin((part.pitch ?? 0) * TAU)];
  const [cr, sr] = [Math.cos((part.roll ?? 0) * TAU), Math.sin((part.roll ?? 0) * TAU)];
  return local(part).map((t) => {
    const out = new Array(9);
    for (let i = 0; i < 9; i += 3) {
      const [x, y] = [t[i] * cr - t[i + 1] * sr, t[i] * sr + t[i + 1] * cr];
      const [h, z] = [y * cp - t[i + 2] * sp, y * sp + t[i + 2] * cp];
      out[i] = x * ct + z * st + part.x;
      out[i + 1] = h + part.height + LIFT + up;
      out[i + 2] = -x * st + z * ct + part.y;
    }
    return out;
  });
}

/**
 * Every moment of a round: the parts of the story, copied, without what is flat.
 * @yields {[number, any[]]} the second and the parts
 */
function* round(story, calm, look = LOOK) {
  for (let i = 0; i * look <= 24; i++) {
    yield [i * look, story(i * look, calm).map((part) => ({ ...part })).filter((part) => !FLAT.test(part.frame))];
  }
}

/** Whether b stands on a: a climber on the one below, or on the donkey. */
const under = (a, b) => b.model === 'tale-musicians' && b.height > a.height + 0.2;

for (const [name, story] of Object.entries(STORIES)) {
  test(`${name}: nobody is in anybody or anything, calm or not`, () => {
    for (const calm of [false, true]) {
      for (const [sec, parts] of round(story, calm)) {
        const shapes = parts.map((part) => placed(part));
        for (let i = 0; i < parts.length; i++) {
          const against = solid(shapes[i]);
          for (let j = 0; j < parts.length; j++) {
            if (i === j || (j < i && !under(parts[i], parts[j])) || under(parts[j], parts[i])) continue;
            const other = under(parts[i], parts[j]) ? placed(parts[j], PRESS) : shapes[j];
            assert.equal(cut(other, against), null, `${parts[i].frame} and ${parts[j].frame} at ${sec.toFixed(1)}${calm ? ', calm' : ''}`);
          }
        }
      }
    }
  });

  test(`${name}: everybody stays on the stage and nobody jumps`, () => {
    for (const calm of [false, true]) {
      let before = [];
      for (const [sec, parts] of round(story, calm, 1 / 60)) {
        for (const part of parts) {
          assert.ok(Math.abs(part.x) <= STAGE.half && Math.abs(part.y) <= STAGE.deep, `${part.frame} is off the stage at ${sec.toFixed(2)}`);
        }
        const players = parts.filter((part) => part.model !== 'tale-props');
        for (const [i, part] of players.entries()) {
          const last = before[i];
          if (!last) continue;
          const step = Math.hypot(part.x - last.x, part.y - last.y, part.height - last.height);
          // 2 pixels at 32 a tile
          assert.ok(step <= 2 / 32, `${part.frame} jumps ${step.toFixed(3)} at ${sec.toFixed(2)}${calm ? ', calm' : ''}`);
        }
        before = players;
      }
    }
  });
}

test('the first of the friends keeps hold of the turnip while they pull', () => {
  for (const calm of [false, true]) {
    for (const [sec, parts] of round(turnipStory, calm)) {
      const mole = parts.find((part) => part.frame === 'mole.pull');
      if (!mole || sec > 10.5) continue;
      const turnip = parts.find((part) => part.frame === 'turnip');
      // one hand's width nearer it would be inside: so near is it
      assert.ok(cut(placed({ ...mole, x: mole.x + 0.14 }), solid(placed(turnip))), `let go at ${sec.toFixed(1)}`);
    }
  }
});

test('the watchers stand before the stage and look at it', () => {
  for (let tale = 0; tale < 3; tale++) {
    const show = corner.of({ tale });
    for (let n = 0; n < 8; n++) {
      const [, y, , turn] = show.carry(n, 0, 0);
      assert.ok(y > STAGE.deep, `seat ${n} is at ${y}`);
      assert.ok(Math.cos(turn * TAU) < -0.9, `seat ${n} looks ${turn}`);
    }
  }
});
