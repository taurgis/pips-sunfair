/**
 * @file Riding along on a coaster. The 3D code is loaded only when somebody gets on. While the child rides, the park
 * is not drawn and nothing else takes the finger: there is one cross to get off, and dragging looks round. The day goes
 * by as long as the ride takes and never back.
 */
import './along.css';
import { registerMessages, t as words } from '../i18n/index.js';
import { lightAt } from '../render/sky/index.js';
import { DAY_TICKS } from '../shared/clock.js';
import { isCalm } from '../ui/base/calm.js';
import { el } from '../ui/base/dom.js';
import { icon } from '../ui/base/icons.js';
import messages from './along.messages.js';

registerMessages('along', messages);

/** With calm motion: so long each view is shown, and so long the veil takes to come or go, in seconds. */
const VIEW = 4.5;
const VEIL = 0.45;
/** As many calm views as render/along/ shows. */
const VIEWS = 7;
/** So long the child stays in their seat after the train is back, in seconds. */
const STAY = 1.5;
/** How far a finger turns the eyes: radians for a pixel, to the side and up. */
const TURN = 0.005;
const TIP = 0.004;

const soft = (u) => u * u * (3 - 2 * u);
const wait = (seconds) => new Promise((done) => { window.setTimeout(done, seconds * 1000); });

/** @typedef {import('./game.js').Desk} Desk */

/**
 * @param {Desk} desk
 * @param {{ onLayer?: (kind: string, onBack: () => void) => () => void }} [more] the device's back button
 */
export function createAlongRide(desk, { onLayer = () => () => {} } = {}) {
  /** The ride that can be ridden along on: a coaster that stands there now. */
  const ride = () => desk.park?.state.rides.find((other) => other.track && other.opens <= desk.t) ?? null;
  /** From the tap on the button until the park is back. */
  let now = /** @type {any} */ (null);

  /** The cross, and the fingers that look round. */
  function cover(press) {
    const cross = el('button', { class: 'btn along-off', 'data-key': 'along-off', 'aria-label': words('along.off'), onClick: press }, [
      icon('close', 'along'),
    ]);
    const node = el('div', { class: 'along along--coming' }, [el('div', { class: 'along-veil' }), cross]);
    let last = null;
    node.addEventListener('pointerdown', (event) => {
      if (cross.contains(/** @type {Node} */ (event.target))) return;
      last = { id: event.pointerId, x: event.clientX, y: event.clientY };
      node.setPointerCapture?.(event.pointerId);
    });
    node.addEventListener('pointermove', (event) => {
      if (last?.id !== event.pointerId) return;
      // The park is taken along: a finger to the right turns the eyes to the left.
      now?.along?.look((event.clientX - last.x) * TURN, (event.clientY - last.y) * TIP);
      Object.assign(last, { x: event.clientX, y: event.clientY });
    });
    const lift = () => { last = null; };
    node.addEventListener('pointerup', lift);
    node.addEventListener('pointercancel', lift);
    return node;
  }

  /** Wind and rails that go with the speed, the clack of the lift, and a cheer at each drop. */
  function sound(session) {
    const motion = session.phase === 'ride' ? session.along.motion : null;
    desk.audio.along(motion ? motion.speed : null, motion ?? {});
    if (motion?.drop && !session.dropping) desk.audio.sfx('cheer');
    session.dropping = Boolean(motion?.drop);
  }

  /** Everything is the park's again. */
  function end(session) {
    if (now !== session) return;
    now = null;
    desk.audio.along(null);
    // The park looks where the flight back ends: there, where the child got on. Off before that, where it looked.
    Object.assign(desk.camera.value, session.entered ?? session.home);
    session.along?.dispose();
    session.node.remove();
    session.leaveLayer();
    desk.ui.root.hidden = false;
    desk.fingers.setEnabled(true);
  }

  /** What was seen has happened: the sun stands where the ride ended. */
  function reached(session) {
    const tick = Math.min(DAY_TICKS, session.tick);
    if (now === session && tick > session.from) desk.sun.turn(tick);
    end(session);
  }

  /** Back to the park, over a few seconds. At once while the ride is not yet there, or when the park itself goes. */
  function off({ atOnce = false } = {}) {
    const session = now;
    if (!session || (session.phase === 'out' && !atOnce)) return;
    if (atOnce || session.phase === 'coming') {
      end(session);
      return;
    }
    session.phase = 'out';
    desk.audio.along(null);
    if (session.calm) {
      session.node.classList.add('along--veiled');
      wait(VEIL).then(() => reached(session));
    } else session.along.leave().then(() => reached(session));
  }

  async function start() {
    const found = ride();
    if (!found || now || !desk.plan) return;
    desk.sun.run(false);
    const session = {
      phase: /** @type {'coming'|'in'|'ride'|'out'} */ ('coming'), from: desk.t, tick: desk.t, since: 0, along: null, calm: isCalm(),
      node: /** @type {HTMLElement} */ (/** @type {unknown} */ (null)), leaveLayer: () => {}, dropping: false,
      home: { ...desk.camera.value }, entered: /** @type {any} */ (null), station: { x: found.x + 2, y: found.y + 1.5 },
    };
    now = session;
    session.node = cover(() => off());
    desk.ui.root.parentElement.append(session.node);
    session.leaveLayer = onLayer('along', () => off());
    desk.fingers.setEnabled(false);
    try {
      const { createAlong } = await import('../render/along/index.js');
      if (now !== session) return;
      const along = /** @type {any} */ (createAlong(desk.painter));
      const ready = await along.ready(found.id, { park: desk.park, plan: desk.plan, t: desk.t });
      if (now !== session || !ready) {
        along.dispose();
        end(session);
        return;
      }
      session.node.classList.remove('along--coming');
      // Calm: no flight, but a veil over the park that lifts from the first view.
      if (session.calm) {
        session.node.classList.add('along--veiled');
        await wait(VEIL);
        if (now !== session) {
          along.dispose();
          return;
        }
      }
      session.along = along;
      session.phase = 'in';
      desk.audio.sfx('aboard');
      desk.ui.root.hidden = true;
      session.entered = { ...desk.camera.value };
      along.enter(found.id, desk.t, desk.camera.value, session.calm).then(() => {
        if (now !== session || session.phase !== 'in') return;
        session.phase = 'ride';
        session.since = 0;
        along.go();
        desk.audio.sfx('bell');
      });
    } catch (error) {
      end(session);
      throw error;
    }
  }

  /** A frame of the calm ride: one view after another, each with the veil over its change. */
  function views(session) {
    const { along } = session;
    const k = Math.min(VIEWS - 1, Math.floor(session.since / VIEW));
    const share = along.view(k);
    if (along.course) session.tick = along.course.from + share * (along.course.to - along.course.from);
    const left = (k + 1) * VIEW - session.since;
    if (session.phase !== 'out') session.node.classList.toggle('along--veiled', left < VEIL);
    if (session.since > VIEWS * VIEW - VEIL) off();
  }

  /** While the ride is made ready the park comes closer to the station, so that the tap is seen to have worked. */
  function approach(session, dt) {
    if (session.calm) return;
    const camera = desk.camera.value;
    const near = 1 - Math.exp(-Math.min(dt, 0.1) * 0.5);
    camera.x += (session.station.x - camera.x) * near;
    camera.y += (session.station.y - camera.y) * near;
    camera.zoom += (session.home.zoom * 1.5 - camera.zoom) * near;
  }

  return {
    get possible() { return Boolean(ride()); },
    get riding() { return now !== null && now.phase !== 'coming'; },
    start,
    /** The park is left or another one comes. */
    stop() { off({ atOnce: true }); },
    /**
     * A frame of the ride instead of one of the park; false when nobody rides.
     * @param {number} dt seconds since the last one
     */
    draw(dt) {
      const session = now;
      if (session?.phase === 'coming') approach(session, dt);
      if (!session?.along || session.phase === 'coming') return false;
      const { along } = session;
      session.since += Math.min(dt, 0.1);
      const { course, seconds } = along;
      if (session.calm) views(session);
      else if (session.phase === 'in') {
        // The day goes on to the moment that the train leaves, as when the sun is turned.
        const leaves = Math.max(session.from, course?.from ?? session.from);
        session.tick = session.from + (leaves - session.from) * soft(Math.min(1, session.since / 3));
      } else if (session.phase === 'ride') {
        if (course) session.tick = course.from + (session.since / seconds) * (course.to - course.from);
        if (session.since > seconds + STAY) off();
      }
      along.draw(session.tick, lightAt(Math.min(DAY_TICKS, session.tick)));
      sound(session);
      return true;
    },
  };
}
