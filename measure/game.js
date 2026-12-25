/**
 * The game itself on the measuring page (`?only=game`): the real painter, park view, day maker, rules and music from src/, never the sketch.
 * The saved game is not touched: the parks are made here (game-parks.js) and nothing is kept of them.
 */
import { createAudio } from '../src/audio/index.js';
import { createCamera } from '../src/app/camera.js';
import { warmUp } from '../src/app/warm-up.js';
import { planDay } from '../src/core/day/index.js';
import { createPainter } from '../src/render/gl/index.js';
import { createParkView } from '../src/render/park/index.js';
import { createThemes } from '../src/render/themes/index.js';
import { TICKS_PER_SECOND, tickOf } from '../src/shared/clock.js';
import { createDayMaker } from '../src/worker/index.js';
import { ms, nextFrame, wait, withChip } from './frames.js';
import { getOn } from './game-aboard.js';
import { cell, sec, timed, watch } from './game-frames.js';
import { layLines } from './game-lines.js';
import { liveSteps, watchLive } from './game-live.js';
import { dayOf, fullPark, lakePark, layingPark, quietPark } from './game-parks.js';
import { turns } from './game-view.js';

const NOON = tickOf(12), EVENING = tickOf(19.5);
/** Where the sun is dragged from and to. */
const DRAG = [tickOf(8.5), tickOf(19.9)];
const CENTRE = { quiet: [32, 43], full: [32, 40] };
/** Zooms of the game's own camera: a factor this large or small stops at its closest and farthest. */
const ZOOMS = [['normal', 1], ['close', 100], ['far', 0.001]];

let game = null;
let tapped = null;

/** The first tap of the page, as in the game: the music starts in it. Must be called inside the tap. */
export function tap() {
  const audio = createAudio();
  audio.scene('park');
  const from = performance.now();
  audio.unlock();
  tapped = { took: performance.now() - from, at: performance.now(), gap: watch() };
}

/** The game looks for its pictures beside its own page, one folder above this one: so the page's base is there while the game is made. */
function besideTheGame(make) {
  const base = document.createElement('base');
  base.href = '../';
  document.head.appendChild(base);
  try {
    return make();
  } finally {
    base.remove();
  }
}

/** The painter, park view and day maker, wired as main.js does, with the sets of the first day in. Made once. */
async function open({ stage }) {
  if (game) return game;
  const canvas = document.createElement('canvas');
  stage.replaceChildren(canvas);
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'default' });
  const spy = watchLive(gl);
  const { painter, view } = besideTheGame(() => {
    const own = createPainter(canvas);
    const themes = createThemes(own);
    return { painter: own, view: themes.view(createParkView(themes.painter)) };
  });
  const loads = [];
  warmUp({ painter: /** @type {any} */ ({ load: (set) => loads[loads.push(painter.load(set)) - 1] }) });
  // It asks for one set after the other, the first a moment from now: done when no further one has come for a while.
  const late = performance.now() + 20_000;
  for (let seen = -1; (!loads.length || seen !== loads.length) && performance.now() < late;) {
    seen = loads.length;
    await loads[seen - 1];
    await wait(200);
  }
  game = { canvas, gl, spy, painter, view, days: null, worker: false, parks: {}, seconds: () => performance.now() / 1000 };
  // As the game's day maker does it, and it is written down that there is a worker: without one the day is worked out between the pictures.
  game.days = createDayMaker({
    spawn: async () => {
      try {
        const { default: DayWorker } = await import('../src/worker/day.worker.js?worker');
        const made = new DayWorker();
        game.worker = true;
        return made;
      } catch {
        return null;
      }
    },
  });
  return game;
}

/** This park with its day on the screen, as after Play. */
async function show(g, park) {
  await g.view.setPark(park);
  const plan = await g.days.ask(dayOf(park));
  g.view.show(plan);
  return plan;
}

function cameraOn([x, y], factor = 1) {
  const camera = createCamera();
  camera.home(window.innerWidth);
  camera.centre(x, y);
  if (factor !== 1) camera.zoom(factor);
  return camera;
}

const painted = (g, camera, t) => g.view.draw(t, camera.value, g.seconds(), false);
const megabytes = (g) => `${Math.round(g.painter.stats.bytes / 1e6)} MB of pictures`;
const counted = (park, plan) => `${plan.count} visitors, ${park.state.rides.length} rides, ${park.state.things.length} other things`;

/** The park that is on the screen at three zooms: standing still, pushed, and the sun dragged; by day and by evening. */
async function pictures(g, centre, { note, short }) {
  const run = { ms: short ? 0 : 1100, least: short ? 3 : 10 };
  const chips = short ? { batches: 1, size: 2 } : { batches: 3, size: 4 };
  await note('for each: pictures a second, then our own work/slowest in ms; chip = one picture with the chip');
  for (const [name, factor] of ZOOMS) {
    const camera = cameraOn(centre, factor);
    const still = (tick) => timed((elapsed) => painted(g, camera, tick + (elapsed * TICKS_PER_SECOND) / 1000), run);
    const push = async (tick) => {
      const result = await timed((elapsed, n) => {
        camera.pan(14 * Math.cos(n / 10), 8 * Math.sin(n / 10));
        painted(g, camera, tick + (elapsed * TICKS_PER_SECOND) / 1000);
      }, run);
      camera.centre(...centre);
      return result;
    };
    await timed(() => painted(g, camera, NOON), { ms: short ? 0 : 250, least: 3 });
    const noon = await still(NOON), pushed = await push(NOON);
    const chip = await withChip(g.gl, () => painted(g, camera, NOON), chips);
    const calls = g.painter.stats.calls;
    // What the evening brings the first time is in the dragged sun below, not in these.
    await timed(() => painted(g, camera, EVENING), { ms: short ? 0 : 250, least: 3 });
    const eve = await still(EVENING), evePushed = await push(EVENING);
    const eveChip = await withChip(g.gl, () => painted(g, camera, EVENING), chips);
    const sun = await timed((elapsed) => {
      const part = Math.min(1, elapsed / (short ? 100 : 1100));
      painted(g, camera, DRAG[0] + part * (DRAG[1] - DRAG[0]));
    }, run);
    await note(`${name} (zoom ${camera.value.zoom.toFixed(1)}, ${calls} drawings)`);
    await note(`  noon: still ${cell(noon)}, pushing ${cell(pushed)}, chip ${ms(chip)}`);
    await note(`  evening: still ${cell(eve)}, pushing ${cell(evePushed)}, chip ${ms(eveChip)}`);
    await note(`  sun dragged: ${cell(sun)}`);
  }
}

/** The start: the music of the first tap, what is made behind the start screen, and the step after Play. */
export async function startSection(given) {
  const { note } = given;
  if (tapped) {
    while (performance.now() - tapped.at < (given.short ? 300 : 2000)) await nextFrame();
    await note(`first tap: music started in ${ms(tapped.took)}, slowest picture in the 2 s after ${ms(tapped.gap())}`);
  }
  let gap = watch(), from = performance.now();
  const g = await open(given);
  await note(`behind the start screen (programs and first pictures): ${sec(performance.now() - from)}, slowest picture ${ms(gap())}`);
  const park = quietPark();
  gap = watch();
  from = performance.now();
  // As the game does it: the park is seen first, its visitors when the day is worked out.
  await g.view.setPark(park);
  const camera = cameraOn(CENTRE.quiet);
  painted(g, camera, NOON);
  await nextFrame();
  const seen = performance.now() - from;
  const plan = await g.days.ask(dayOf(park));
  g.view.show(plan);
  painted(g, camera, NOON);
  await nextFrame();
  await note(`after Play: park seen after ${sec(seen)}, visitors after ${sec(performance.now() - from)}, slowest wait ${ms(gap())}; ${megabytes(g)}`);
  g.parks.quiet = { park, plan };
}

export async function quietSection(given) {
  const g = await open(given);
  g.parks.quiet ??= { park: quietPark() };
  const { park } = g.parks.quiet;
  const plan = await show(g, park);
  await given.note(`first day: ${counted(park, plan)}, ${megabytes(g)}, ${g.canvas.width}x${g.canvas.height} on the screen`);
  await pictures(g, CENTRE.quiet, given);
}

export async function fullSection(given) {
  const { note } = given;
  const g = await open(given);
  const camera = cameraOn(CENTRE.full);
  // The rails are laid on another island, with room for them.
  const room = layingPark();
  await show(g, room);
  // What this park brings is made in its first pictures: those are not the finger's.
  await timed(() => painted(g, camera, NOON), { ms: given.short ? 0 : 500, least: 5 });
  await layLines({ ...given, view: g.view, park: room, draw: () => painted(g, camera, NOON) });
  const park = fullPark();
  const gap = watch(), from = performance.now();
  const plan = await show(g, park);
  painted(g, camera, NOON);
  await nextFrame();
  await note(`full island: shown after ${sec(performance.now() - from)}, slowest wait ${ms(gap())}`);
  // What was not there yet is loaded behind the first pictures.
  await timed(() => painted(g, camera, NOON), { ms: given.short ? 0 : 1000, least: 5 });
  await note(`full: ${counted(park, plan)}, ${park.state.trains?.length ?? 0} trains, ${megabytes(g)}`);
  g.parks.full = { park, plan };
  // At normal zoom, as a child sees it, and far out, where every ride is in view.
  for (const [name, factor] of [ZOOMS[0], ZOOMS[2]]) {
    const seen = cameraOn(CENTRE.full, factor);
    await liveSteps({ ...given, name, gl: g.gl, spy: g.spy, draw: () => painted(g, seen, NOON) });
  }
  await pictures(g, CENTRE.full, given);
  const around = cameraOn(CENTRE.full);
  await turns(g, () => painted(g, around, NOON), given);
  await lake(g, given);
}

/** A lake that fills the screen: by day, and in the evening with the lamps in it. Under 25 a second, the light in it goes. */
async function lake(g, { note, short }) {
  const { park, middle, water } = lakePark();
  await show(g, park);
  const camera = cameraOn(middle, ZOOMS[1][1]);
  const run = { ms: short ? 0 : 1100, least: short ? 3 : 10 };
  const noon = await timed(() => painted(g, camera, NOON), run);
  const evening = await timed(() => painted(g, camera, EVENING), run);
  await note(`a lake of ${water} tiles, close: noon ${cell(noon)}, evening ${cell(evening)}`);
}

/** A new day of the full island: in the worker while the page draws on, and on the page itself. */
export async function newDaySection(given) {
  const { note } = given;
  const g = await open(given);
  if (!g.parks.full) {
    const park = fullPark();
    g.parks.full = { park, plan: await show(g, park) };
  }
  const { park } = g.parks.full;
  const input = dayOf(park);
  const camera = cameraOn(CENTRE.full);
  const asked = { plan: null };
  const gap = watch();
  let from = performance.now();
  g.days.ask(input).then((made) => {
    asked.plan = made;
  });
  while (!asked.plan) {
    painted(g, camera, NOON);
    await nextFrame();
  }
  const where = g.worker ? 'in the worker' : 'NO worker, between the pictures';
  await note(`new day, ${asked.plan.count} visitors: ${where} ${sec(performance.now() - from)}, slowest picture ${ms(gap())}`);
  const maker = planDay(input);
  let work = 0, longest = 0, since = 0;
  for (let ready = false; !ready;) {
    from = performance.now();
    ready = maker.step();
    const took = performance.now() - from;
    work += took;
    since += took;
    longest = Math.max(longest, took);
    if (since > 100) {
      await nextFrame();
      since = 0;
    }
  }
  await note(`  on the page: ${sec(work)} of work, longest step ${ms(longest)}`);
}

/** Last, and on its own: if the ride's memory closes the page on an old device, everything else is already kept. */
export async function aboardSection(given) {
  const g = await open(given);
  g.parks.full ??= { park: fullPark() };
  const { park } = g.parks.full;
  const plan = await show(g, park);
  const camera = cameraOn(CENTRE.full);
  await timed(() => painted(g, camera, NOON), { ms: given.short ? 0 : 500, least: 5 });
  await getOn({ ...given, painter: g.painter, gl: g.gl, park, plan, camera, paint: (t) => painted(g, camera, t), beside: besideTheGame, t: NOON });
}
