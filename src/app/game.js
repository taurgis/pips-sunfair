/**
 * @file A park on the screen: makes the parts of the game, gives them one shared desk, and connects the play
 * screen and the fingers to them. Each part is a small file beside this one.
 */
import { t } from '../i18n/index.js';
import { createDayAir } from './day-air.js';
import { DAY_TICKS, clampTick, isEvening } from '../shared/clock.js';
import { isCalm } from '../ui/base/calm.js';
import { createAlbum } from '../ui/album/index.js';
import { createPlayUi } from '../ui/play/index.js';
import { createFingers } from '../input/index.js';
import { createPhotos } from './album.js';
import { createAlongRide } from './along.js';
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
import { guard, report } from './guard.js';
import { createHelp } from './help.js';
import { createIslands } from './islands.js';
import { createLookRound } from './look-round.js';
import { createNoises } from './noises.js';
import { createPipMark } from './pip-mark.js';
import { createSun } from './sun.js';
import { createVisit } from './visit.js';

/**
 * What the parts of the game share. Only `game.js` makes it.
 * @typedef {{
 *   park: import('../contracts.js').Park, plan: import('../contracts.js').DayPlan|null, t: number, seen: number,
 *   island: { n: number, free: boolean },
 *   ui: import('../contracts.js').PlayUi, view: import('../contracts.js').ParkView, painter: import('../contracts.js').Painter,
 *   fingers: import('../contracts.js').Fingers, audio: import('../contracts.js').Audio, album: import('../contracts.js').AlbumUi,
 *   camera: ReturnType<typeof createCamera>, sun: ReturnType<typeof createSun>, building: ReturnType<typeof createBuilding>,
 *   state(): ReturnType<typeof import('./state.js').createState>,
 *   replan(later?: number): Promise<void>|void, keep(extra?: Partial<import('../contracts.js').IslandSave>): void,
 *   say(event: Parameters<ReturnType<typeof createCoach>['say']>[0], why?: string): void, hush(): void,
 *   read(line: import('../contracts.js').Line): void,
 *   buttons(): void,
 * }} Desk
 */

/** Balloons at once: fewer on a phone. */
const mostBalloons = () => (Math.min(window.innerWidth, window.innerHeight) < 600 ? 2 : 3);
/** Room a balloon keeps from the edges of the screen, in pixels: left and right, top, bottom. */
const EDGE = { side: 48, top: 150, bottom: 190 };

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
 * @param {(n: number, picture: () => Promise<Blob>) => void} [deps.onParkLeft] a park is left: its picture at midday,
 * made only when asked for
 * @param {() => void} deps.onSettings
 * @param {{ add(dt: number): boolean, dayDone(): 'limit'|'break'|null }} deps.playTime
 * @param {{ createPlayUi: typeof createPlayUi, createAlbum: typeof createAlbum, createFingers: typeof createFingers }} [deps.screens]
 */
export function createGame({
  root, canvas, painter, view, audio, dayMaker, state, onLayer, onReadAloud, onReadAsked = onReadAloud, onHome,
  onSettings, playTime, onParkLeft = () => {},
  screens = { createPlayUi, createAlbum, createFingers },
}) {
  const desk = /** @type {Desk} */ (/** @type {unknown} */ ({ painter, view, audio, state, t: 0, seen: 0, plan: null }));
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
  const round = createLookRound(painter, camera, { calm: isCalm, fade, onSide: (side, quarters) => desk.ui.side(side, quarters) });
  // MU takes what it needs of these: the rides near the middle of the picture are heard.
  const heard = { audio, park: () => desk.park, plan: () => desk.plan };
  const around = createAround(heard);
  desk.camera = camera;
  desk.sun = createSun(desk, { onEvening: () => evening.reach(), onDay: () => evening.hide(true) });
  desk.building = createBuilding(desk);
  const dressing = createDressing(desk);
  const coach = createCoach(desk);
  const help = createHelp(desk);
  const evening = createEvening(desk, {
    dayDone: () => playTime.dayDone(), onLimit: () => onHome(),
    // Who is walking along when the day ends lets go: their card would lie over the letters.
    onCard: () => follow.follow(null),
  });
  const follow = createFollow(desk);
  const along = createAlongRide(desk);
  const photos = createPhotos(desk);
  const guests = createGuests(desk);
  const noises = createNoises(desk);
  const air = createDayAir(desk);

  desk.say = (event, why) => coach.say(event, why);
  desk.hush = () => coach.hush();
  desk.read = (line) => {
    const words = t(line.key, line.vars);
    // The device's voice when it is wanted and there is one, else Pip's own chirps (audio/ keeps them apart).
    if (state().save.readAloud) onReadAloud(words);
    audio.pipSay?.(words);
  };
  const store = (extra) => {
    if (!looking) islands.keep(desk.island.n, desk.island.free, desk.park, extra);
  };
  const visit = createVisit(desk, { keep: store });
  desk.keep = (extra) => {
    store({ ...visit.now(), ...extra });
    desk.buttons();
  };
  desk.buttons = () => desk.ui.buttons([
    // What of this is there on which day, the coach knows.
    'help', 'photo', 'tab-green', 'tab-path', 'tab-track', 'feast', ...(desk.park.canUndo ? ['undo'] : []), ...(photos.any ? ['album'] : []),
    ...(follow.who === null ? [] : ['follow']), ...(along.possible ? ['along'] : []),
  ]);
  desk.replan = (later) => {
    const input = desk.park.dayInput();
    input.guests = guests.today();
    asked += 1;
    const mine = asked;
    return dayMaker.ask(input, later).then((plan) => {
      if (mine !== asked || !isOpen) return;
      desk.plan = plan;
      view.show(plan);
    }, report);
  };

  desk.ui = coach.dress(screens.createPlayUi(root, {
    onSun: (at, phase) => desk.sun.drag(at, phase),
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
    onUndo: () => {
      desk.building.undo();
      dressing.draw();
    },
    onHelp: () => {
      if (!coach.help()) help.tap();
    },
    onLetter: (kind) => evening.letter(kind),
    onOpen: (area) => evening.open(area),
    onFollow: (n) => follow.follow(n),
    onPhoto: () => photos.photo(),
    onSide: () => round.by(1),
    onAlong: () => along.start(),
    onAlbum: () => photos.open(),
    onRead: (line) => onReadAsked(t(line.key, line.vars)),
    onHome,
    onSettings,
  }));
  desk.ui.root.hidden = true;
  const mark = createPipMark(desk);
  desk.album = screens.createAlbum(root, {
    onShow: (id) => photos.show(id),
    onRemove: (id) => photos.remove(id),
    onLayer,
    onClose: () => photos.closed(),
  });
  desk.fingers = screens.createFingers(canvas, /** @type {any} */ (guarded({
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
      camera.pan(dx, dy);
    },
    onZoom: (factor, sx, sy) => camera.zoom(factor, sx - window.innerWidth / 2, sy - window.innerHeight / 2),
    onTwist: (angle, sx, sy) => round.twist(angle, sx - window.innerWidth / 2, sy - window.innerHeight / 2),
    onGlide: () => {},
    onLine: (points, done) => desk.building.line(points, done),
    onCancel: () => desk.building.cancel(),
  })), { calm: isCalm });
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

  /** The balloons of the plan, gathered once for each plan and size of screen: gathering them goes through every trouble. */
  const gathered = { plan: /** @type {Desk['plan']} */ (null), most: 0, list: /** @type {import('../contracts.js').Balloon[]} */ ([]) };
  function hanging() {
    const most = mostBalloons();
    if (gathered.plan !== desk.plan || gathered.most !== most) {
      Object.assign(gathered, { plan: desk.plan, most, list: desk.plan?.balloons(most) ?? [] });
    }
    return gathered.list;
  }

  /** A grown-up can switch the balloons off; on the free island they are off until switched on. */
  const wanted = () => (desk.island.free ? state().save.freeBalloons === true : state().save.balloons !== false);

  /** The balloons of this park that have been heard coming up. @type {Set<string>} */
  const heardBalloons = new Set();

  /** A new one that comes up while the day goes by is heard. */
  function sound(list) {
    for (const balloon of list) {
      const key = `${balloon.need} ${balloon.first}`;
      if (!heardBalloons.has(key) && desk.sun.running) audio.sfx('balloon');
      heardBalloons.add(key);
    }
  }

  /** Each balloon over its place, or at the edge with a hand pointing to it. */
  function drawBalloons() {
    const quiet = !wanted() || evening.showing || Boolean(desk.building.chosen || dressing.chosen) || desk.sun.dragging;
    const list = quiet ? [] : hanging().filter((balloon) => balloon.first <= desk.t);
    const shown = coach.balloons(list, quiet);
    sound(shown);
    desk.ui.balloons(shown.map((balloon) => {
      const [x, y] = painter.toScreen(balloon.x, balloon.y, 1.5);
      const inside = [
        Math.max(EDGE.side, Math.min(window.innerWidth - EDGE.side, x)),
        Math.max(EDGE.top, Math.min(window.innerHeight - EDGE.bottom, y)),
      ];
      return { balloon, at: /** @type {[number, number]} */ (inside), edge: inside[0] !== x || inside[1] !== y };
    }));
  }

  /** Put a park on the screen, the sun where it stood. @param {import('../contracts.js').Park} park @param {number} at */
  function load(park, at) {
    desk.park = park;
    desk.plan = null;
    shownSun.plan = undefined;
    evening.hide();
    follow.follow(null);
    help.reset();
    coach.reset();
    desk.sun.restart();
    desk.t = at;
    desk.seen = at;
    heardBalloons.clear();
    desk.building.close();
    dressing.close();
    return view.setPark(park).then(async () => {
      if (!isOpen) return;
      await desk.replan();
      // A day that was left at its end shows its card again.
      if (isOpen && desk.t >= DAY_TICKS) evening.reach();
    }, report);
  }

  /** Show the play screen with a park. @param {Desk['island']} island @param {() => import('../contracts.js').Park} park */
  function enter(island, park) {
    isOpen = true;
    desk.island = island;
    desk.ui.root.hidden = false;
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
    if (desk.plan) onParkLeft(desk.island.n, () => desk.view.picture(window.innerWidth, window.innerHeight, true));
  }

  return {
    get isOpen() { return isOpen; },
    /** @param {number} n which island @param {boolean} [free] its free one */
    open(n, free = false) {
      looking = false;
      enter({ n, free }, () => islands.load(n, free));
      desk.keep();
      coach.open();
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
      stow();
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
      load(islands.load(desk.island.n, desk.island.free), visit.sun(desk.island));
      coach.open({ quiet: true });
    },
    /** On every frame of the screen. @param {number} dt seconds */
    update(dt) {
      if (!isOpen) return;
      playTime.add(dt);
      desk.sun.step(dt);
      visit.step(dt);
      follow.step();
      evening.step(dt);
      camera.step(dt);
      round.step(dt);
      noises.step();
      coach.step(dt);
      drawSun();
      drawBalloons();
      mark.step(evening.showing || Boolean(desk.building.chosen) || follow.who !== null);
      air.sound();
      around.update(camera.value, desk.t);
    },
    /** When the park is drawn. @param {number} dt seconds since the last time */
    draw(dt) {
      if (!isOpen) return;
      seconds += dt;
      view.draw(desk.t, camera.value, seconds, isCalm());
    },
    /** For the browser tests. */
    peek: () => ({
      island: isOpen ? desk.island : null, t: desk.t, rides: desk.park?.state.rides.length ?? 0,
      things: desk.park?.state.things.length ?? 0, ready: Boolean(desk.plan), stats: painter.stats,
      screenOf: (x, y) => painter.toScreen(x, y), lookFrom: (quarters) => painter.look(quarters), round,
      // For the films of the park that is only looked at.
      look: looking ? {
        turn: (tick) => desk.sun.turn(tick), run: (on) => desk.sun.run(on), camera: camera.value, stats: painter.stats,
      } : null,
    }),
  };
}
