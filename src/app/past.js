/**
 * @file Back to the moment of a photo: the park as it was then, on the same screen, to look at. The park of today
 * stays in `desk.park` all the while, untouched and never saved over, so coming home changes nothing of it. Nothing
 * can be put down and the sun cannot be turned: there is the view, which a finger moves, and the way home.
 */
import { showerOf, weatherAt } from '../render/sky/index.js';
import { DAY_TICKS, TICKS_PER_SECOND } from '../shared/clock.js';
import { aim } from './follow.js';
import { guard, report } from 'pips-engine/app/guard.js';
import { markOf, momentOf } from './moment.js';

/** @typedef {import('./game.js').Desk} Desk */
/** @typedef {import('../contracts.js').Snapshot} Snapshot */

/**
 * @param {Desk} desk
 * @param {{
 *   dayMaker: import('../contracts.js').DayMaker,
 *   follow: { readonly who: number|null, readonly from: number|null, follow(n: number|null, from?: number|null): void },
 *   dressing: { close(): void },
 * }} parts
 */
export function createPast(desk, { dayMaker, follow, dressing }) {
  /** @type {{ park: import('../contracts.js').Park, plan: import('../contracts.js').DayPlan|null, t: number,
   *   who: number|null, back: { camera: import('../contracts.js').Camera, side: number, who: number|null, from: number|null } } | null} */
  let visit = null;
  const shower = /** @type {{ for: object|null, ticks: [number, number]|null }} */ ({ for: null, ticks: null });
  const weather = weatherAt(null, 0);

  /** Puts the view where it is asked to be, at once. */
  function look(camera) {
    // Ends a flight that was under way.
    desk.camera.pan(0, 0);
    Object.assign(desk.camera.value, camera);
  }

  /**
   * @param {Snapshot} photo @param {string} picture its picture, for the card when the day looks different now
   * @returns {boolean} false when its park cannot be read
   */
  function start(photo, picture) {
    if (visit) return true;
    const moment = momentOf(photo);
    if (!moment) return false;
    const back = { camera: { ...desk.camera.value }, side: desk.painter.side ?? 0, who: follow.who, from: follow.from };
    desk.sun.run(false);
    follow.follow(null);
    desk.building.close();
    dressing.close();
    desk.hush();
    const mine = { park: moment.park, plan: null, t: moment.t, who: null, back };
    visit = mine;
    desk.ui.root.hidden = true;
    look(photo.camera);
    desk.round?.to(photo.side);
    const card = { day: photo.day, t: photo.t, changed: false, picture };
    desk.album.past?.(card);
    // Asked before anything else: a day of today that is still being worked out gives way to this one.
    const asked = dayMaker.ask(moment.input);
    Promise.all([desk.view.setPark(moment.park), asked]).then(([, plan]) => {
      if (visit !== mine) return;
      mine.plan = plan;
      desk.view.show(plan);
      const changed = Boolean(photo.mark) && markOf(plan, moment.t) !== photo.mark;
      if (changed) desk.album.past?.({ ...card, changed });
      // Walks along with the same one again; a day that came out another way has no such one.
      else if (photo.visitor !== undefined && photo.visitor < plan.count) {
        mine.who = photo.visitor;
        desk.view.follow(mine.who);
      }
    }, report);
    return true;
  }

  /** @param {{ leaving?: boolean }} [how] `leaving`: the park is left anyway, so nothing is put back */
  function end({ leaving = false } = {}) {
    // Whoever is walked along with is let go of when the park is left, and their arrow goes.
    if (leaving && follow.who !== null) follow.follow(null);
    if (!visit) return;
    const { back } = visit;
    visit = null;
    desk.view.follow(null);
    desk.album.past?.(null);
    desk.ui.root.hidden = false;
    look(back.camera);
    if (leaving) return;
    desk.round?.to(back.side);
    desk.view.setPark(desk.park).then(() => guard(() => {
      if (visit) return;
      if (desk.plan) desk.view.show(desk.plan);
      follow.follow(back.who, back.from);
      // The day of today may have given way to that of the photo.
      desk.replan();
    }), report);
  }

  return {
    start,
    end,
    get active() { return visit !== null; },
    get park() { return visit?.park ?? null; },
    get plan() { return visit?.plan ?? null; },
    get t() { return visit?.t ?? 0; },
    /** On every frame while there: that day goes by, and whoever was walked along with stays in the middle. */
    step(dt) {
      if (!visit?.plan) return;
      visit.t = Math.min(DAY_TICKS, visit.t + dt * TICKS_PER_SECOND);
      if (visit.who !== null) {
        const spot = desk.view.spotOf(visit.who, visit.t);
        if (spot) desk.camera.centre(...aim(desk.camera.value, spot));
      }
      if (shower.for !== visit.plan) Object.assign(shower, { for: visit.plan, ticks: showerOf(visit.plan.input) });
      desk.audio.day(visit.t, visit.park.state.kind, { rain: weatherAt(shower.ticks, visit.t, weather).rain });
    },
    /**
     * The fingers there: push, zoom and turn the view, nothing else. Outside a visit they do what they did.
     * @param {Record<string, (...args: any[]) => void>} calls
     */
    fingers(calls) {
      return Object.fromEntries(Object.entries(calls).map(([name, call]) => [name, (...args) => {
        if (!visit) return call(...args);
        if (name === 'onZoom' || name === 'onTwist' || (name === 'onKey' && String(args[0]).endsWith('round'))) return call(...args);
        if (name === 'onPan') {
          visit.who = null;
          desk.view.follow(null);
          return call(...args);
        }
        if (name === 'onKey' && args[0] === 'escape') end();
        return undefined;
      }]));
    },
  };
}
