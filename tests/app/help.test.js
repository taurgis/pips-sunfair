import test from 'node:test';
import assert from 'node:assert/strict';
import { createHelp, remedies } from '../../src/app/help.js';
import words from '../../src/app/help-words.js';
import { planDay } from '../../src/core/day/index.js';
import { createPark } from '../../src/core/park/index.js';
import { LOCALE_IDS } from '../../src/i18n/index.js';
import { THINGS } from '../../src/shared/catalog/index.js';
import { chance, randomAsk, richState } from '../core/park/parks.js';

const PARKS = 200;

/** A park thrown together, with its day: late enough that every need there is can come, in all weathers. */
function thrown(seed) {
  const park = createPark({ ...richState(), day: 9, kind: ['plain', 'warm', 'rain'][seed % 3] });
  const pick = chance(seed);
  for (let i = 0; i < 25; i++) {
    const what = randomAsk(park, pick);
    if (what.do !== 'track') park.ask(what, 0); // what a coaster takes is for its own tests
  }
  return { park, plan: planDay(park.dayInput()).result() };
}

/** What help asks of the game, on the real park, without a screen. */
function deskOf({ park, plan }) {
  const desk = {
    park, plan, t: 1200, seen: 1200, lines: [], ghost: null, offer: null, put: [],
    camera: { centre() {}, show() {} },
    sun: {
      turn(t) {
        desk.t = t;
        park.turnedTo(t);
      },
    },
    building: {
      tab() {},
      ask(what) {
        const { ok } = park.ask(what, desk.t);
        desk.put.push({ kind: what.kind, ok });
        return ok;
      },
    },
    view: { ghost(what) { desk.ghost = what; } },
    audio: { sfx() {} },
    ui: {
      say(line, options) {
        if (line) desk.lines.push(line.key);
        desk.offer = options?.offer ?? desk.offer;
      },
    },
    say: (event) => desk.lines.push(`play.say.${event}`),
    hush() {},
    read() {},
  };
  return desk;
}

const live = (park) => park.state.things.filter((thing) => thing.until === undefined && !thing.shut);

/** Whether a finger could put something down against this balloon, tried on every tile near it. */
function couldHelp(park, balloon) {
  const lenders = [undefined, ...live(park).filter((thing) => THINGS[thing.kind].friend).map((thing) => thing.id)];
  return remedies(balloon.need).some((spec) => {
    const round = spec.friend ? 6 : spec.reach;
    for (let dy = -round; dy <= round; dy++) {
      for (let dx = -round; dx <= round; dx++) {
        for (const from of lenders) {
          const answer = park.can({ do: 'thing', kind: spec.kind, x: balloon.x + dx, y: balloon.y + dy, from });
          if (answer.ok && (spec.friend || Math.hypot(answer.lot.x + 0.5 - balloon.x, answer.lot.y + 0.5 - balloon.y) <= spec.reach)) return true;
        }
      }
    }
    return false;
  });
}

test('help always gives a step that is possible, on 200 parks', () => {
  const seen = { helped: 0, nothing: 0, offered: 0, needs: new Set() };
  for (let seed = 1; seed <= PARKS; seed++) {
    const made = thrown(seed);
    const desk = deskOf(made);
    const help = createHelp(desk, () => []);
    const balloons = made.plan.balloons(Infinity);

    help.tap();
    // Without anything to help with: nice with a balloon up, and without one the way to the book in the backpack.
    if (['play.say.nice', 'pip.lost'].includes(desk.lines.at(-1))) {
      for (const balloon of balloons) assert.ok(!couldHelp(made.park, balloon), `park ${seed}: ${balloon.need} could be helped`);
      assert.equal(desk.lines.at(-1) === 'pip.lost', !balloons.some((one) => !one.help && one.first <= desk.seen), `park ${seed}`);
      seen.nothing++;
      continue;
    }
    assert.equal(desk.lines.at(-1), 'play.say.balloon', `park ${seed}`);

    help.tap();
    assert.ok(desk.ghost, `park ${seed}: nothing lit`);
    const { kind, x, y } = desk.ghost;
    const from = live(made.park).find((thing) => THINGS[thing.kind].friend)?.id;
    assert.ok(made.park.can({ do: 'thing', kind, x: x + 0.5, y: y + 0.5, from }).ok, `park ${seed}: ${kind} cannot go where it is lit`);

    desk.offer = null;
    help.tap();
    if (desk.offer) {
      seen.offered++;
      desk.offer.onYes();
    }
    assert.deepEqual(desk.put.map((done) => done.ok), [true], `park ${seed}: Pip did not put it down (${kind})`);
    seen.helped++;
    seen.needs.add(desk.put[0].kind);
  }
  assert.ok(seen.helped >= PARKS / 2, `only ${seen.helped} of ${PARKS} parks had something to help with`);
  // Not only one kind of trouble: stalls and things beside them.
  assert.ok(seen.needs.size >= 3, [...seen.needs].join(' '));
});

test('another balloon starts again with the first step', () => {
  const desk = deskOf(thrown(3));
  const help = createHelp(desk, () => []);
  help.tap();
  help.tap();
  help.reset();
  help.tap();
  assert.equal(desk.lines.at(-1), 'play.say.balloon');
});

test('the line for what is not a stall is there in all sixteen languages', () => {
  assert.deepEqual(Object.keys(words).sort(), [...LOCALE_IDS].sort());
  for (const [locale, lines] of Object.entries(words)) assert.ok(lines.point.trim(), locale);
});
