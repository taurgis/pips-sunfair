/**
 * @file A park on the screen: makes the parts of the game, gives them one shared desk, and connects the play
 * screen and the fingers to them. Each part is a small file beside this one.
 */
import { t } from '../i18n/index.js';
import { createDayAir } from './day-air.js';
import { DAY_TICKS, clampTick, isEvening } from '../shared/clock.js';
import { isCalm } from '../ui/base/calm.js';
import { createAlbum } from '../ui/album/index.js';
import { freeOf } from '../ui/play/free.js';
import { createPlayUi } from '../ui/play/index.js';
import { createFingers } from '../input/index.js';
import { createPhotos } from './album.js';
import { createAlongRide } from './along.js';
import { createRideHere } from './ride-here.js';
import { createAround } from './around.js';
import { createBuilding } from './building.js';
import { createCamera } from './camera.js';
import { createCoach } from './coach.js';
import { createDressing } from './dressing.js';
import { createEvening } from './evening.js';
import { createFlight } from './flight.js';
import { openLand } from './framing.js';
import { createFollow } from './follow.js';
import { createGuests } from './guests.js';
import { createHanging } from './hanging.js';
import { guard, report } from './guard.js';
import { createHelp } from './help.js';
import { createIslands } from './islands.js';
import { createLookRound } from './look-round.js';
import { createNoises } from './noises.js';
import { createPast } from './past.js';
import { createPipMark } from './pip-mark.js';
import { createSun } from './sun.js';
import { createVisit, left, wake } from './visit.js';

/**
 * What the parts of the game share. Only `game.js` makes it.
 * @typedef {{
 *   park: import('../contracts.js').Park, plan: import('../contracts.js').DayPlan|null, t: number, seen: number,
 *   island: { n: number, free: boolean, beginning?: import('../contracts.js').Beginning|null },
 *   ui: import('../contracts.js').PlayUi, view: import('../contracts.js').ParkView, painter: import('../contracts.js').Painter,
 *   fingers: import('../contracts.js').Fingers, audio: import('../contracts.js').Audio, album: import('../contracts.js').AlbumUi,
 *   camera: ReturnType<typeof createCamera>, sun: ReturnType<typeof createSun>, building: ReturnType<typeof createBuilding>,
 *   state(): ReturnType<typeof import('./state.js').createState>,
 *   replan(later?: number): Promise<void>|void, keep(extra?: Partial<import('../contracts.js').IslandSave>): void,
 *   say(event: Parameters<ReturnType<typeof createCoach>['say']>[0], why?: string): void, hush(): void, ride?(one?: import('./along-where.js').Aboard): void,
 *   rideSoon?(): void,
 *   read(line: import('../contracts.js').Line): void,
 *   buttons(): void, turned: boolean, round: ReturnType<typeof createLookRound>,
 * }} Desk
 */

/** Every finger call is guarded: one that fails leaves the game going. */
const guarded = (calls) => Object.fromEntries(Object.entries(calls)
  .map(([name, call]) => [name, (...args) => guard(() => call(...args))]));

/**
 * @param {Object} deps
 * @param {HTMLElement} deps.root
 * @param {HTMLCanvasElement} deps.canvas
 * @param {import('../contracts.js').Painter} deps.painter
 * @param {import('../contracts.js').ParkView} deps.view
 * @param {import('../contracts.js').Audio} deps.audio
 * @param {import('../contracts.js').DayMaker} deps.dayMaker
 * @param {Desk['state']} deps.state
 * @param {(kind: string, onBack: () => void) => () => void} deps.onLayer
 * @param {(line: string) => void} deps.onReadAloud
 * @param {(line: string) => void} [deps.onReadAsked] the speaker button: said also when reading aloud is off
 * @param {() => void} deps.onHome
 * @param {(n: number, picture: () => Promise<Blob>, card?: string) => void} [deps.onParkLeft] a park is left: its picture
 * at midday, made only when asked for; `card` for a free island or the park of a beginning
 * @param {() => void} deps.onSettings
 * @param {() => Promise<unknown>} [deps.pause] a turn of its own, so that putting up a park is not one long step
 * @param {{ add(dt: number): boolean, dayDone(): 'limit'|'break'|null }} deps.playTime
 * @param {{ createPlayUi: typeof createPlayUi, createAlbum: typeof createAlbum, createFingers: typeof createFingers }} [deps.screens]
 */
export function createGame({
  root, canvas, painter, view, audio, dayMaker, state, onLayer, onReadAloud, onReadAsked = onReadAloud, onHome,
  onSettings, playTime, onParkLeft = () => {}, pause = () => Promise.resolve(),
  screens = { createPlayUi, createAlbum, createFingers },
}) {
  const desk = /** @type {Desk} */ (/** @type {unknown} */ ({ painter, view, audio, state, t: 0, seen: 0, plan: null, turned: false }));
  let isOpen = false;
  let seconds = 0;
  /** What the arc showed last. A plan of `undefined` is none that there can be: draw it again. */
  const shownSun = { tick: -1, seen: 0, words: '', plan: /** @type {Desk['plan']|undefined} */ (undefined) };
  /** A park that is only looked at (`#look`) is never saved. */
  let looking = false;
  let asked = 0; // the questions to the day maker: only the answer to the last one is taken

  const islands = createIslands(state);
  const fade = () => canvas.animate?.([{ opacity: 0.2 }, { opacity: 1 }], 400); // in calm motion, instead of a flight or a turn
  const camera = createFlight(createCamera(openLand(() => desk.park), painter), { calm: isCalm, fade });
  /** The button with the island follows the view, and is there on any day once the view is turned. */
  const onSide = (side, quarters) => {
    desk.ui.side?.(side, quarters);
    if (Boolean(side) === desk.turned) return;
    desk.turned = Boolean(side);
    if (desk.park) desk.buttons();
  };
  const round = createLookRound(painter, camera, { calm: isCalm, fade, onSide });
  desk.round = round;
  // MU takes what it needs of these: the rides near the middle of the picture are heard.
  const heard = { audio, seen: painter.seen, park: () => past.park ?? desk.park, plan: () => (past.active ? past.plan : desk.plan) };
  const around = createAround(heard);
  desk.camera = camera;
  desk.sun = createSun(desk, { onEvening: () => evening.reach(), onDay: () => evening.hide(true) });
  desk.building = createBuilding(desk);
  const dressing = createDressing(desk);
  const coach = createCoach(desk);
  const help = createHelp(desk);
  const evening = createEvening(desk, {
    dayDone: () => playTime.dayDone(), onLimit: () => onHome(),
    // When the day ends, who walks along lets go and what was chosen is let go: nothing may lie over the letters.
    onCard: () => { follow.leave(); desk.building.close(); dressing.close(); },
  });
  const follow = createFollow(desk);
  const along = createAlongRide(desk, { onLayer });
  desk.ride = (one) => { follow.follow(null); along.start(one); };
  desk.rideSoon = along.soon;
  const rideHere = createRideHere(desk, { quiet: () => along.riding || Boolean(desk.building.chosen || dressing.open), ridden: () => coach.learnt('along') });
  const past = createPast(desk, { dayMaker, follow, dressing });
  const photos = createPhotos(desk, { follow, past });
  const guests = createGuests(desk, follow, photos);
  const noises = createNoises(desk);
  const air = createDayAir(desk);
  const balloons = createHanging(desk, {
    quiet: () => evening.showing || Boolean(desk.building.chosen || dressing.chosen) || desk.sun.dragging,
    pick: (list, hidden) => coach.balloons(list, hidden),
  });

  desk.say = (event, why) => coach.say(event, why);
  desk.hush = () => coach.hush();
  desk.read = (line) => {
    const words = t(line.key, line.vars);
    // The device's voice when it is wanted and there is one, else Pip's own chirps (audio/ keeps them apart).
    if (state().save.readAloud) onReadAloud(words);
    audio.pipSay?.(words);
  };
  const store = (extra) => {
    if (!looking) islands.keep(desk.island.n, desk.island.free, desk.park, extra, desk.island.beginning);
  };
  const visit = createVisit(desk, { keep: store });
  desk.keep = (extra) => {
    store({ ...visit.now(), ...extra });
    desk.buttons();
  };
  desk.buttons = () => desk.ui.buttons([
    // What of this is there on which day, the coach knows.
    'help', 'photo', 'round', 'tab-green', 'tab-path', 'tab-track', 'feast', ...(desk.park.canUndo ? ['undo'] : []), ...(desk.park.canRedo ? ['redo'] : []),
    ...(photos.any ? ['album'] : []), ...(follow.who === null ? [] : ['follow']), ...(along.possible ? ['along'] : []),
  ]);
  desk.replan = (later) => {
    const input = desk.park.dayInput();
    input.guests = guests.today();
    asked += 1;
    const mine = asked;
    return dayMaker.ask(input, later).then((plan) => {
      if (mine !== asked || !isOpen) return;
      desk.plan = plan;
      if (!past.active) view.show(plan);
    }, report);
  };

  desk.ui = guests.dress(coach.dress(screens.createPlayUi(root, {
    onSun: (at, phase) => { desk.building.tidy(); desk.sun.drag(at, phase); },
    onRun: (on) => desk.sun.run(on),
    onBalloon: (balloon) => {
      follow.follow(null);
      help.balloon(balloon);
      coach.tapped(balloon);
    },
    onTab: (tab) => {
      dressing.close();
      desk.building.tab(tab === 'feast' ? null : tab);
      if (tab === 'feast') dressing.show();
    },
    onItem: (kind) => (dressing.open ? dressing.item(kind) : desk.building.item(kind)),
    onStep: (way) => {
      desk.building[way]();
      dressing.draw();
    },
    onHelp: () => {
      if (!coach.help()) help.tap();
    },
    onLetter: (kind) => coach.wake(evening.letter(kind)),
    onOpen: (area) => evening.open(area),
    onFollow: (n) => follow.follow(n),
    onPhoto: () => photos.photo(),
    onSide: () => round.by(1),
    onAlong: () => desk.ride(),
    onAlbum: () => photos.open(),
    onRead: (line) => onReadAsked(t(line.key, line.vars)),
    onHome,
    onSettings,
  })));
  desk.ui.root.hidden = true;
  const mark = createPipMark(desk);
  desk.album = screens.createAlbum(root, {
    onShow: (id) => photos.show(id),
    onRemove: (id) => photos.remove(id),
    onLayer, onBack: () => past.end(),
    onClose: () => photos.closed(),
  });
  desk.fingers = screens.createFingers(canvas, /** @type {any} */ (guarded(past.fingers({
    onTap: (sx, sy) => {
      if (follow.who !== null || !(dressing.open ? dressing : desk.building).tap(sx, sy)) {
        const before = follow.who;
        follow.tap(sx, sy);
        // Who is tapped says hello in their own voice.
        if (follow.who !== null && follow.who !== before && desk.plan) audio.sfx('animal', { animal: desk.plan.visitor(follow.who).animal });
      }
    },
    onHover: (sx, sy, dragged) => desk.building.hover(sx, sy, dragged),
    onPlace: (sx, sy, dragged) => desk.building.place(sx, sy, dragged),
    onHold: (sx, sy) => {
      if (follow.who !== null) follow.follow(null);
      // With the party strip open a long press is a slow tap, not the bin.
      if (dressing.open) dressing.tap(sx, sy);
      else desk.building.hold(sx, sy);
    },
    onGrab: (sx, sy) => !dressing.open && desk.building.grab(sx, sy),
    onCarry: () => desk.building.carry(),
    onKey: (name) => round.key(name) || desk.building.key(name),
    onPan: (dx, dy) => {
      if (follow.who !== null) follow.follow(null);
      desk.building.tidy();
      return camera.pan(dx, dy);
    },
    onZoom: (factor, sx, sy) => camera.zoom(factor, sx - window.innerWidth / 2, sy - window.innerHeight / 2),
    onTwist: (angle, sx, sy, seen) => round.twist(angle, sx - window.innerWidth / 2, sy - window.innerHeight / 2, seen),
    onGlide: () => {},
    onLine: (points, done) => desk.building.line(points, done),
    onCancel: () => desk.building.cancel(),
  }))), { calm: isCalm });
  desk.fingers.setEnabled(false);

  /** What hangs on the arc, made again only when another one has come. */
  const onArc = { plan: /** @type {Desk['plan']|undefined} */ (undefined), seen: -1, list: /** @type {{ tick: number, need: string }[]} */ ([]) };

  /** The arc with its marks, only when something on it changed. It is asked each frame, so nothing is made unless it did. */
  function drawSun() {
    const tick = clampTick(desk.t);
    const troubles = desk.plan?.troubles ?? [];
    // The troubles are in order of time, so those that have been are the first so many.
    let seen = 0;
    while (seen < troubles.length && troubles[seen].tick <= desk.seen) seen++;
    const words = t('play.sun');
    if (tick === shownSun.tick && seen === shownSun.seen && words === shownSun.words && desk.plan === shownSun.plan) return;
    Object.assign(shownSun, { tick, seen, words, plan: desk.plan });
    if (onArc.plan !== desk.plan || onArc.seen !== seen) {
      Object.assign(onArc, { plan: desk.plan, seen, list: troubles.slice(0, seen).map((trouble) => ({ tick: trouble.tick, need: trouble.need })) });
    }
    desk.ui.sun(tick, onArc.list, isEvening(tick), air.shower);
  }

  /** Counts the parks that were put up: one that was overtaken is dropped. */
  let loads = 0;

  /**
   * Put a park on the screen, the sun where it stood. The promise is kept once its land is there to be seen.
   * @param {import('../contracts.js').Park} park @param {number} at
   */
  function load(park, at) {
    desk.park = park;
    desk.plan = null;
    shownSun.plan = undefined;
    along.stop(); past.end({ leaving: true }); evening.hide();
    follow.follow(null);
    help.reset();
    coach.reset();
    desk.sun.restart();
    desk.t = at;
    desk.seen = at;
    balloons.forget();
    desk.building.close();
    dressing.close();
    const mine = ++loads;
    const placed = pause().then(() => (mine === loads && isOpen ? view.setPark(park) : undefined));
    placed.then(async () => {
      if (mine !== loads || !isOpen) return;
      await desk.replan();
      // A day that was left at its end shows its card again.
      if (isOpen && desk.t >= DAY_TICKS) evening.reach();
    }, report);
    return placed.catch(() => {});
  }

  /** Show the play screen with a park. @param {Desk['island']} island @param {() => import('../contracts.js').Park} park */
  function enter(island, park) {
    isOpen = true;
    desk.island = island;
    desk.ui.root.hidden = false;
    round.reset();
    camera.home(window.innerWidth, window.innerHeight);
    const shown = load(park(), looking ? 0 : visit.sun(island));
    desk.fingers.setEnabled(true);
    audio.scene('park');
    return shown;
  }

  function stow() {
    if (!isOpen || looking) return;
    visit.keep();
    // How the park looks, for the start screen to show. Nothing is drawn unless somebody asks for it.
    if (desk.plan && !past.active) left(desk, islands, onParkLeft);
  }

  return {
    get isOpen() { return isOpen; },
    /** @param {number} n which island @param {boolean} [free] its free one @param {import('../contracts.js').Beginning|null} [beginning] */
    open(n, free = false, beginning = null) {
      looking = false;
      const away = visit.away(n);
      const shown = wake(desk, islands, enter({ n, free, beginning }, () => islands.load(n, free, beginning)));
      desk.keep();
      coach.open({ away });
      // With the buttons of this day there, the first view is the middle of what they leave free.
      camera.within(freeOf(desk.ui.root).box());
      return shown;
    },
    /**
     * A park to look at, of which nothing is saved. @param {import('../contracts.js').Park} park
     * @param {{ x: number, y: number, tick: number }} at
     */
    look(park, at) {
      looking = true;
      enter({ n: 0, free: false }, () => park);
      Object.assign(camera.value, { x: at.x, y: at.y });
      desk.buttons();
      desk.hush();
      desk.sun.turn(at.tick);
    },
    /** The game is left or hidden: what a later visit needs is kept. */
    stow,
    close() {
      if (!isOpen) return;
      along.stop(); round.reset(); stow(); past.end({ leaving: true });
      isOpen = false;
      asked += 1;
      desk.sun.restart();
      desk.building.close();
      dressing.close();
      coach.hush();
      desk.album.close();
      desk.fingers.setEnabled(false);
      desk.ui.root.hidden = true;
    },
    /** Another tab, a restore or a reset changed the save: show what it holds now. */
    reload() {
      if (!isOpen || looking) return;
      load(islands.load(desk.island.n, desk.island.free, desk.island.beginning), visit.sun(desk.island));
      coach.open({ quiet: true });
    },
    /** On every frame of the screen. @param {number} dt seconds */
    update(dt) {
      if (!isOpen) return;
      playTime.add(dt);
      // While the child rides along the park stands still under the ride, which keeps its own time.
      if (along.riding) return;
      if (past.active) { past.step(dt); camera.step(dt); round.step(dt); around.update(camera.value, past.t); return; }
      desk.sun.step(dt);
      desk.building.tidy(dt);
      visit.step(dt);
      follow.step(dt);
      along.ahead(follow.who !== null, dt);
      guests.step(dt);
      evening.step(dt);
      camera.step(dt);
      round.step(dt);
      noises.step();
      coach.step(dt);
      drawSun();
      balloons.draw();
      rideHere.draw();
      mark.step(evening.showing || Boolean(desk.building.chosen) || follow.who !== null);
      air.sound();
      around.update(camera.value, desk.t);
    },
    /** When the park is drawn. @param {number} dt seconds since the last time */
    draw(dt) {
      if (!isOpen) return;
      seconds += dt;
      // The ride is drawn instead of the park.
      if (along.draw(dt)) return;
      view.draw(past.active ? past.t : desk.t, camera.value, seconds, isCalm());
    },
    /** For the browser tests. */
    peek: () => ({
      island: isOpen ? desk.island : null, day: desk.park?.state.day, t: desk.t, rides: desk.park?.state.rides.length ?? 0,
      things: desk.park?.state.things.length ?? 0, ready: Boolean(desk.plan), stats: painter.stats,
      screenOf: (x, y) => painter.toScreen(x, y), spotOf: (n) => view.spotOf(n, desk.t),
      // For the films of the park that is only looked at.
      look: looking ? {
        turn: (tick) => desk.sun.turn(tick), run: (on) => desk.sun.run(on), camera: camera.value, stats: painter.stats,
      } : null,
    }),
  };
}
