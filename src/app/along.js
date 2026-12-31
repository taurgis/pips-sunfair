/**
 * @file Riding along: on a coaster, in the Moonflower, the Sun Clock or the little train. The 3D code is loaded only
 * when somebody gets on. While the child rides, the park is not drawn and nothing else takes the finger: there is one
 * cross to get off, and dragging looks round. The sun goes to the moment that the ride leaves and goes by as long as it
 * takes. Getting off leaves the sun where the ride was, unless that was a round that had already been.
 */
import { report } from 'pips-engine/app/guard.js';
import './along.css';
import { createAhead, pipWay } from './along-ahead.js';
import { FLOW, layOver } from './along-flow.js';
import { aboard, nearest } from './along-where.js';
import { createAround } from './around.js';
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
/** So close is the park heard around a seat (zoom). */
const HEARD = 1.6;

const soft = (u) => u * u * (3 - 2 * u);
const wait = (seconds) => new Promise((done) => { window.setTimeout(done, seconds * 1000); });

/** @typedef {import('./game.js').Desk} Desk */

/**
 * @param {Desk} desk
 * @param {{ onLayer?: (kind: string, onBack: () => void) => () => void }} [more] the device's back button
 */
export function createAlongRide(desk, { onLayer = () => () => {} } = {}) {
  /** The park round a seat that carries or a train: their music, their chimes and their rattle. */
  const around = createAround({ audio: desk.audio, park: () => desk.park, plan: () => desk.plan });
  /** From the tap on the button until the park is back. */
  let now = /** @type {any} */ (null);
  /** The ride made ready before the tap, and Pip's way into the car. */
  const ahead = createAhead(desk);

  /** The cross, and the fingers that look round. */
  function cover(press) {
    const cross = el('button', { class: 'btn along-off', 'data-key': 'along-off', 'aria-label': words('along.off'), onClick: press }, [
      icon('close', 'along', 'line-art'),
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

  /** On a coaster wind and rails that go with the speed, the clack of the lift, and a cheer at each drop. */
  function sound(session) {
    if (session.kind !== 'coaster') {
      // Elsewhere the child hears the park from where they sit: the waltz of the flower, the chimes, the train.
      const spot = session.along.spot;
      if (spot) around.update({ x: spot.x, y: spot.y, zoom: HEARD }, session.tick);
      return;
    }
    const motion = session.phase === 'ride' ? session.along.motion : null;
    desk.audio.along(motion ? motion.speed : null, motion ?? {});
    if (motion?.drop && !session.dropping) desk.audio.sfx('cheer');
    session.dropping = Boolean(motion?.drop);
  }

  /** Everything is the park's again. `lift`: a veil is over the picture, which then comes off the park. */
  function end(session, lift = false) {
    if (now !== session) return;
    now = null;
    // Whoever waits for the park to be drawn is let go, and sees that the ride is over.
    session.drawn?.();
    session.flow?.drop();
    desk.view.pipGo?.(null);
    desk.audio.along(null);
    // The park looks where the flight back ends: there, where the child got on. Off before that, where it looked.
    Object.assign(desk.camera.value, session.entered ?? session.home);
    session.along?.dispose();
    window.removeEventListener('keydown', session.key);
    // After riding along the day goes by itself again.
    desk.sun.slow();
    if (lift) {
      session.node.classList.add('along--over');
      session.node.classList.remove('along--veiled');
      wait(VEIL).then(() => session.node.remove());
    } else session.node.remove();
    session.leaveLayer();
    desk.ui.root.hidden = false;
    desk.fingers.setEnabled(true);
  }

  /** What was seen has happened: the sun stands where the ride was. */
  function reached(session, lift) {
    if (now !== session) return;
    const tick = Math.min(DAY_TICKS, session.tick);
    // Flown back: the ride's last picture is still on the canvas, and the park comes through it.
    const last = lift || !session.along || session.calm ? null : layOver(canvas());
    if (tick > session.from) desk.sun.turn(tick);
    end(session, lift);
    last?.go();
  }

  /**
   * Back to the park: from a coaster it flies back over a few seconds, from a seat or a train, which it would fly
   * through, a veil comes over the picture and off again within a second. At once while the ride is not yet there, or
   * when the park itself goes.
   */
  function off({ atOnce = false } = {}) {
    const session = now;
    if (!session || (session.phase === 'out' && !atOnce)) return;
    if (atOnce || session.phase === 'coming') {
      end(session);
      return;
    }
    session.phase = 'out';
    desk.audio.along(null);
    if (session.calm || session.kind !== 'coaster') {
      session.node.classList.add('along--veiled');
      wait(VEIL).then(() => reached(session, true));
    } else session.along.leave().then(() => reached(session, false));
  }

  /**
   * The picture was taken away and is back (app/recovery.js). What the ride had made of it is gone with it, and there is
   * no way back through it: a veil comes over the black, and off again over the park. The sun is where the ride was.
   */
  function restored() {
    ahead.drop();
    const session = now;
    if (!session) return;
    if (session.phase === 'coming') {
      end(session);
      return;
    }
    session.phase = 'out';
    session.along?.dispose();
    session.along = null;
    desk.audio.along(null);
    session.node.classList.add('along--veiled');
    wait(VEIL).then(() => reached(session, true));
  }

  const canvas = () => /** @type {HTMLCanvasElement} */ (desk.painter.gl.canvas);

  /** The ride cannot be made, such as when its code did not come over: the park is back, and Pip says so. */
  function failed(session) {
    end(session);
    desk.say('noride');
  }

  /** Right after the next picture of the park, which the canvas still holds then. */
  const parkDrawn = (session) => new Promise((done) => { session.drawn = () => done(undefined); });

  /** @param {import('./along-where.js').Aboard} [one] which; else the nearest to the middle of the screen */
  async function start(one) {
    if (now) return;
    const found = one ?? nearest(aboard(desk), desk.camera.value);
    if (!found) return;
    desk.sun.run(false);
    const session = {
      phase: /** @type {'coming'|'in'|'ride'|'out'} */ ('coming'), from: desk.t, tick: desk.t, since: 0, along: null, calm: isCalm(),
      node: /** @type {HTMLElement} */ (/** @type {unknown} */ (null)), leaveLayer: () => {}, dropping: false,
      home: { ...desk.camera.value }, entered: /** @type {any} */ (null), kind: found.kind,
      // A train is got on where it stops next, which is not known yet: the picture only comes a little closer.
      station: found.kind === 'train' ? { x: desk.camera.value.x, y: desk.camera.value.y } : { x: found.x, y: found.y },
      drawn: /** @type {(() => void)|null} */ (null), flow: /** @type {ReturnType<typeof layOver>|null} */ (null),
      key: (/** @type {KeyboardEvent} */ event) => { if (event.key === 'Escape') off(); },
    };
    now = session;
    window.addEventListener('keydown', session.key);
    session.node = cover(() => off());
    desk.ui.root.parentElement.append(session.node);
    session.leaveLayer = onLayer('along', () => off());
    desk.fingers.setEnabled(false);
    // From the tap on nothing of the play screen is left but the cross: not the button, Pip's hand or his words.
    desk.hush();
    desk.ui.root.hidden = true;
    const early = ahead.take();
    try {
      const { createAlong } = await import('../render/along/index.js');
      if (now !== session) {
        early?.dispose();
        return;
      }
      const along = early ?? /** @type {any} */ (createAlong(desk.painter));
      // While the ride is made ready Pip sets out for the front car, so the child sees something happen.
      const car = found.kind === 'coaster' && !session.calm ? along.boarding(found.id, ahead.of()) : null;
      if (car) desk.view.pipGo?.({ ...pipWay(car), ride: found.id });
      const ready = await along.ready(found.id, { ...ahead.of(), train: found.kind === 'train' });
      if (now !== session || !ready) {
        along.dispose();
        if (now === session) failed(session);
        return;
      }
      session.node.classList.remove('along--coming');
      // Calm: no flight, but a veil over the park that lifts from the first view. Else the park's picture stays on top
      // of the ride's first one and fades.
      if (session.calm) {
        session.node.classList.add('along--veiled');
        await wait(VEIL);
      } else await parkDrawn(session);
      if (now !== session) {
        along.dispose();
        return;
      }
      if (!session.calm) session.flow = layOver(canvas());
      session.along = along;
      session.phase = 'in';
      desk.audio.sfx('aboard');
      session.entered = { ...desk.camera.value };
      along.enter(found.id, desk.t, desk.camera.value, session.calm, session.calm ? 0 : FLOW).then(() => {
        if (now !== session || session.phase !== 'in') return;
        session.phase = 'ride';
        session.since = 0;
        along.go();
        desk.audio.sfx('bell');
      });
    } catch (error) {
      report(error);
      if (now === session) failed(session);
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
    get possible() { return aboard(desk).length > 0; },
    /** From the tap on: the park's buttons, words and hand wait until the child is back. */
    get riding() { return now !== null; },
    start,
    restored,
    /** The park is left or another one comes. */
    stop() {
      off({ atOnce: true });
      ahead.drop();
    },
    /** On every frame of the park: while the child walks along with somebody, the ride is made ready. */
    ahead: (following, dt) => ahead.step(following, dt),
    /** The child may be about to ride: a ride with a seat was chosen. */
    soon: () => ahead.soon(),
    /**
     * A frame of the ride instead of one of the park; false when nobody rides.
     * @param {number} dt seconds since the last one
     */
    draw(dt) {
      const session = now;
      if (session?.phase === 'coming') {
        approach(session, dt);
        // The park is drawn right after this, and then who waits for it goes on: once Pip is in his seat.
        if (session.drawn && !desk.view.pipOnWay?.()) {
          session.drawn();
          session.drawn = null;
        }
      }
      if (!session?.along || session.phase === 'coming') return false;
      const { along } = session;
      session.since += Math.min(dt, 0.1);
      const { course, seconds } = along;
      if (session.calm) views(session);
      else if (session.phase === 'in') {
        // The sun goes to the moment that the ride leaves, as when it is turned by hand. A coaster never goes back.
        const next = course?.from ?? session.from;
        const leaves = session.kind === 'coaster' ? Math.max(session.from, next) : next;
        session.tick = session.from + (leaves - session.from) * soft(Math.max(0, Math.min(1, (session.since - FLOW) / 3)));
      } else if (session.phase === 'ride') {
        if (course) session.tick = course.from + (session.since / seconds) * (course.to - course.from);
        if (session.since > seconds + STAY) off();
      }
      along.draw(session.tick, lightAt(Math.min(DAY_TICKS, session.tick)));
      // The ride has its first picture under the park's, which may go.
      session.flow?.go();
      session.flow = null;
      sound(session);
      return true;
    },
  };
}
