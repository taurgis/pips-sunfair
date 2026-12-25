/** What a balloon is answered with: only what will really happen, and a new balloon only for a whole new group. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAnswers } from '../../../src/core/day/answer.js';
import { planDay } from '../../../src/core/day/index.js';
import { BALLOON } from '../../../src/core/day/rules.js';
import { createPark, newState } from '../../../src/core/park/index.js';

const planOf = (park) => {
  const maker = planDay(park.dayInput());
  maker.end();
  return maker.result();
};

/** Small parks as a child has them on its second to fourth day, with one ice cream stall. */
const LAYOUTS = [
  [['carousel', 28, 52], ['caterpillar-train', 38, 52], ['teacups', 25, 45], ['carousel', 39, 43], ['caterpillar-train', 32, 56]],
  [['teacups', 28, 52], ['carousel', 38, 52], ['caterpillar-train', 25, 45]],
  [['carousel', 28, 50], ['teacups', 36, 50], ['caterpillar-train', 31, 43], ['teacups', 38, 43]],
];
function* parks() {
  for (const rides of LAYOUTS) {
    for (const day of [2, 3]) {
      const park = createPark({ ...newState(), day, cart: 9, known: ['carousel', 'caterpillar-train', 'teacups'] });
      for (const [kind, x, y] of rides) park.ask({ do: 'ride', kind, x, y }, 0);
      park.ask({ do: 'thing', kind: 'icecream', x: 31, y: 49 }, 0);
      yield park;
    }
  }
}
const same = (one) => (other) => other.need === one.need && other.first === one.first;

test('a stall beside a hungry balloon answers it, with those who really get something there within a minute', () => {
  let tried = 0;
  let answered = 0;
  for (const park of parks()) {
    const before = planOf(park);
    const at = 500;
    const balloon = before.balloons(3).find((one) => one.need === 'hungry' && one.first <= at);
    if (!balloon || !park.ask({ do: 'thing', kind: 'icecream', x: balloon.x, y: balloon.y }, at).ok) continue;
    tried++;
    const { id } = park.state.things.at(-1);
    const plan = planOf(park);
    const { help } = plan.balloons(3).find(same(balloon)) ?? {};
    if (!help) continue;
    answered++;
    assert.deepEqual([help.thing, help.from], [id, at]);
    const served = help.who.map((n) => plan.visitor(n).legs.find((leg) => leg.kind === 'stall' && leg.at === id));
    assert.ok(served.every((leg) => leg && leg.from >= at && leg.from <= at + 100), 'nobody has a heart for nothing');
    assert.equal(help.until, Math.min(...served.map((leg) => leg.to)), 'over when the first has it');
    for (const again of plan.balloons(Infinity).filter((one) => !one.help && one.need === 'hungry' && one.first > at)) {
      if (Math.hypot(again.x - balloon.x, again.y - balloon.y) > 5) continue;
      assert.ok(again.first > at + 100 && again.count >= BALLOON.least, `a new balloon waits a minute for a group: ${again.first}, ${again.count}`);
    }
  }
  assert.ok(tried >= 4 && answered >= tried - 1, `${answered} of ${tried}`);
});

test('a stall where nobody of the balloon comes is no answer, and what stood there in the morning is none either', () => {
  const [park] = parks();
  const plan = planOf(park);
  const balloon = plan.balloons(3).find((one) => one.need === 'hungry' && one.first <= 600);
  assert.ok(plan.balloons(Infinity).every((one) => !one.help));
  assert.equal(plan.answer(balloon), null);
  assert.ok(park.ask({ do: 'thing', kind: 'drinks', x: balloon.x, y: balloon.y }, 600).ok);
  const later = planOf(park);
  assert.equal(later.answer(balloon), null, 'something to drink does nothing against hunger');
});

test('a balloon that was tapped is answered by what is put down before its moment', () => {
  const [park] = parks();
  const plan = planOf(park);
  const balloon = plan.balloons(3).find((one) => one.need === 'hungry' && one.first > 100);
  park.turnedTo(balloon.lead);
  assert.ok(park.ask({ do: 'thing', kind: 'icecream', x: balloon.x, y: balloon.y }, balloon.lead).ok);
  const help = planOf(park).answer(balloon, balloon.lead);
  assert.ok(help && help.from === balloon.lead && help.who.length, JSON.stringify(help));
});

test('shade answers a hot balloon that it reaches, and no other', () => {
  const [park] = parks();
  const troubles = [{ need: 'hot', tick: 500, tile: 49 * 64 + 33, visitor: 0 }];
  const balloon = { need: 'hot', x: 33.5, y: 49.5, count: 1, first: 500, lead: 470, visitors: [0] };
  const answer = (x, y) => createAnswers(/** @type {any} */ ({
    ...planOf(park), troubles, input: { rides: [], things: [{ id: 99, kind: 'tree', tile: y * 64 + x, opens: 550, until: 1200 }] },
  }))(/** @type {any} */ (balloon));
  assert.deepEqual(answer(35, 49), { thing: 99, x: 35.5, y: 49.5, from: 550, until: 555, who: [] });
  assert.equal(answer(39, 49), null);
});

test('the friend stands in a new stall from the next tick on, and nothing is otherwise up to the moment itself', () => {
  const [park] = parks();
  const before = planOf(park);
  assert.ok(park.ask({ do: 'thing', kind: 'icecream', x: 30, y: 55 }, 500).ok);
  const { id } = park.state.things.at(-1);
  const plan = planOf(park);
  const friend = plan.friends.find((one) => one.at === id);
  const spot = /** @type {any} */ ({});
  assert.equal(plan.friendAt(friend.n, 500, spot), null, 'at the moment itself nobody is there yet');
  assert.equal(plan.friendAt(friend.n, 501, spot)?.doing, 'stall');
  for (let n = 0; n < before.count; n++) {
    const [was, is] = [before.where(n, 500, /** @type {any} */ ({})), plan.where(n, 500, /** @type {any} */ ({}))];
    assert.deepEqual([is?.x, is?.y, is?.mood], [was?.x, was?.y, was?.mood]);
  }
});
