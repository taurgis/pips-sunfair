/**
 * @file The park train on the screen (docs/rides/park-train.md): the rails, stops and crossings of every railway of
 * the park, and on every frame each train where its timetable has it, with its riders, barriers and steam.
 */
import { LENGTH, pointAt, readTrain, timetable, trainAt } from '../../core/train/index.js';
import { DAY_TICKS } from '../../shared/clock.js';
import { N } from '../../shared/iso.js';
import { lampGlow } from '../sky/index.js';
import { addGates, addSteam } from './air.js';
import { TRAIN_MODELS, addTrain, createPartList, crossingTimes, seatOf, whistling } from './parts.js';
import { EDGE, WIDE, gatesOf, layRails, platformOf } from './track.js';
import { createTris } from './tris.js';
import { onLine, unitAt } from './way.js';

export { TRAIN_MODELS };

/** The names under which the painter keeps the rails that lie there and those under the finger. */
const RAILS = 'train-rails';
const GHOST = 'ghost-train';
/** How near a finger must come to the middle of a unit to mean the train, in tiles. */
const NEAR = 0.7;
/** The soft light of the kettle's eyes on the rails: [how far ahead of the train, radius, strength], in tiles. */
const BEAM = [[0.35, 0.7, 0.9], [1.15, 1.05, 0.6]];
const NONE = new Float32Array(0);

/** @param {import('../../contracts.js').Painter} painter */
export function createTrains(painter) {
  /** id → one railway with all that is known of it */
  const all = new Map();
  let park = null;
  let shown = '';
  let ghost = null;
  /** The seat of one rider, and what `rider` gives the crowd; both used again and again. */
  const seat = [0, 0, 0, 0, 0];
  const answer = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  const unit = { x: 0, y: 0, dx: 1, dy: 0, s: 0 };
  const middle = { x: 0, y: 0 };
  /** The lights for `painter.frame`, with those of others before them: x, height, y, radius, strength. */
  let shine = NONE;

  /** Writes the pools of light ahead of a train, if the lamps are on. */
  function beam(entry, t) {
    const { line } = entry.rails;
    for (let i = 0; i < BEAM.length; i++) {
      const [ahead, radius, strength] = BEAM[i];
      onLine(line, entry.at.head + ahead, unit);
      entry.beam.set([unit.x, 0.12, unit.y, radius, strength * lampGlow(unit.x, unit.y, t)], 5 * i);
    }
  }

  const read = (train) => readTrain(train, park.state.paths);

  function lay(next) {
    park = next;
    all.clear();
    for (const train of park?.state.trains ?? []) {
      const rails = read(train);
      all.set(train.id, {
        rails, at: {}, there: false, day: null, times: [], own: null, units: [0, 0, 0, 0],
        cars: createPartList(), air: createPartList(), beam: new Float32Array(5 * BEAM.length),
        // Each crossing by itself: the painter draws what was given together in one picture.
        arms: rails.crossings.map((_, n) => ({ gates: gatesOf(rails).filter((gate) => gate.crossing === n), list: createPartList() })),
      });
    }
    shown = 'anew';
  }

  /** The rails of the trains that are there at this moment, laid again only when that changes. */
  function track() {
    let key = '';
    for (const [id, entry] of all) if (entry.there) key += `${id} `;
    if (key === shown) return;
    shown = key;
    const list = [];
    for (const entry of all.values()) if (entry.there) list.push(entry.rails);
    painter.lines(RAILS, list.length ? layRails(list, park.world?.ground ?? null, createTris()).data() : null);
  }

  /** The timetable of a train in this day, with the times on its crossings, worked out once for each. */
  function dayOf(entry, plan, id) {
    let day = plan.train ? plan.train(id) : null;
    // A plan that knows no trains yet: it drives all day.
    if (!plan.train) day = entry.own ??= timetable(entry.rails, 0, DAY_TICKS);
    if (day !== entry.day) {
      entry.day = day;
      entry.times = day ? crossingTimes(entry.rails, day) : [];
    }
    return day;
  }

  /** The sign and the two lamps of a platform: still pictures. */
  function stops(rails) {
    for (const stop of rails.stops) {
      const platform = platformOf(rails, stop);
      const gate = [(stop.gate % N) + 0.5, Math.floor(stop.gate / N) + 0.5];
      const far = (along) => {
        const [x, , y] = platform.at(along, EDGE);
        return Math.hypot(x - gate[0], y - gate[1]);
      };
      // The sign stands by the gate.
      const sign = far(0) < far(platform.long) ? 0.7 : platform.long - 0.7;
      const put = (frame, along) => {
        const [x, height, y] = platform.at(along, EDGE + WIDE - 0.14);
        const id = painter.id('train-stop', frame);
        if (id) painter.put(id, x, height, y, 0, 0, 0);
      };
      put('e', sign);
      put('lamp', 0.2);
      put('lamp', platform.long - 0.2);
    }
  }

  return {
    setPark: lay,
    changed: lay,
    /**
     * Gathers every train at tick t. Call it before the crowd, and `flush` after it.
     * @param {import('../../contracts.js').DayPlan} plan @param {number} t @param {number} seconds
     * @param {boolean} calm
     */
    put(plan, t, seconds, calm) {
      for (const [id, entry] of all) {
        entry.cars.count = entry.air.count = 0;
        for (const arms of entry.arms) arms.list.count = 0;
        const day = dayOf(entry, plan, id);
        const at = day ? trainAt(entry.rails, day, t, entry.at) : null;
        entry.there = Boolean(at);
        if (!at) continue;
        const { rails } = entry;
        pointAt(rails.line, at.head - LENGTH / 2, middle);
        entry.cars.start(middle.x, middle.y);
        entry.air.start(middle.x, middle.y);
        addTrain(entry.cars, rails, at, seconds, calm ? -1 : whistling(entry.times, t), calm, entry.units);
        addSteam(entry.air, rails, day, entry.times, t, calm);
        for (const { gates, list } of entry.arms) {
          list.start(gates[0].x, gates[0].y);
          addGates(list, gates, entry.times, t, seconds, calm);
        }
        beam(entry, t);
        stops(rails);
      }
      track();
    },
    /**
     * Where the rider of `where` is, in the form that the crowd takes from a ride; undefined for who is not in a
     * train. `who`: draws them with the train.
     * @param {import('../../contracts.js').Whereabouts} where
     * @param {{ model: string, sit: string, paint: number }|null} [who]
     */
    rider(where, who) {
      const entry = all.get(where.ride);
      if (!entry) return undefined;
      if (!entry.there) return null;
      seatOf(entry.rails, entry.at.head, where.seat, seat);
      answer[0] = seat[0] - where.x;
      answer[1] = seat[1] - where.y;
      answer[2] = seat[2];
      answer[3] = seat[3];
      answer[6] = who && painter.live ? 1 : 0;
      if (answer[6]) {
        const part = entry.cars.add(`train-${who.model}`, who.sit[0], seat[0], seat[1], seat[2], seat[3]);
        part.paint = who.paint;
        part.on = entry.units[seat[4]];
      }
      return answer;
    },
    /** Sends what was gathered. Call it after everybody who rides has had `rider`. */
    flush() {
      const send = (parts) => {
        if (parts.count) painter.live?.(parts.x, parts.y, 0, 0, parts.list, parts.count);
      };
      for (const entry of all.values()) {
        send(entry.cars);
        send(entry.air);
        for (const { list } of entry.arms) send(list);
      }
    },
    /**
     * The lights of the evening: `others`, and the beam of every train that is there.
     * @param {Float32Array} others
     */
    glows(others) {
      let there = 0;
      for (const entry of all.values()) if (entry.there) there += entry.beam.length;
      if (!there) return others;
      if (shine.length !== others.length + there) shine = new Float32Array(others.length + there);
      shine.set(others);
      let at = others.length;
      for (const entry of all.values()) {
        if (!entry.there) continue;
        shine.set(entry.beam, at);
        at += entry.beam.length;
      }
      return shine;
    },
    /** The rails under the finger, or none. @param {import('../../contracts.js').Train|null} train */
    ghost(train) {
      if (train === ghost) return;
      ghost = train;
      painter.lines(GHOST, train && park ? layRails([read(train)], park.world?.ground ?? null, createTris()).data() : null);
    },
    /** The id of the train at [x, y], or null. */
    hit(x, y) {
      for (const [id, entry] of all) {
        if (!entry.there) continue;
        for (let n = 0; n < 4; n++) {
          unitAt(entry.rails.line, entry.at.head, n, unit);
          if (Math.hypot(unit.x - x, unit.y - y) < NEAR) return id;
        }
      }
      return null;
    },
    dispose() {
      all.clear();
      painter.lines(RAILS, null);
      painter.lines(GHOST, null);
    },
  };
}
