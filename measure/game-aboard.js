/**
 * Getting on the coaster of the fullest island, as the game does it: the park comes closer while the ride is made ready, then the flight to
 * the seat, then the ride itself. The renderer is the game's (src/render/along), the ride button is not.
 */
import { createAlong } from '../src/render/along/index.js';
import { lightAt } from '../src/render/sky/index.js';
import { ms, nextFrame, withChip } from './frames.js';
import { cell, sec, timed, watch } from './game-frames.js';

/** The flight to the seat takes this long on the screen. */
const FLIGHT = 3400;
/** A ride that is not ready by then is written down as such, so that the page goes on. */
const LATE = 60_000;

/** As the game while the ride is made ready: the park comes closer to the station, so that the tap is seen to have worked. */
function approach(camera, ride, zoom, dt) {
  const near = 1 - Math.exp(-Math.min(dt, 100) / 2000);
  camera.x += (ride.x + 2 - camera.x) * near;
  camera.y += (ride.y + 1.5 - camera.y) * near;
  camera.zoom += (zoom * 1.5 - camera.zoom) * near;
}

/**
 * `paint` draws the park at tick `t`; `beside` calls with the page's base where the game has its pictures.
 */
export async function getOn({ note, short, painter, gl, park, plan, camera, paint, beside, t }) {
  const ride = park.state.rides.find((one) => one.track);
  if (!ride) return note('getting on the coaster: there is no coaster in this park');
  const along = createAlong(painter);
  try {
    let gap = watch(), from = performance.now(), last = from;
    const zoom = camera.value.zoom;
    const asked = { done: false, ready: false, failed: null };
    beside(() => along.ready(ride.id, { park, plan, t })).then((ready) => {
      asked.ready = ready;
      asked.done = true;
    }, (error) => {
      asked.failed = error;
      asked.done = true;
    });
    while (!asked.done && performance.now() - from < LATE) {
      const now = await nextFrame();
      approach(camera.value, ride, zoom, now - last);
      last = now;
      paint(t);
    }
    if (asked.failed) throw asked.failed;
    if (!asked.ready) return note(`getting on the coaster: ${asked.done ? 'the game says no' : `not ready after ${sec(LATE)}`}`);
    await note(`getting on the coaster: ready after ${sec(performance.now() - from)}, longest wait while the park is followed ${ms(gap())}`);

    const light = lightAt(t);
    const flew = { there: false };
    gap = watch();
    from = performance.now();
    along.enter(ride.id, t, camera.value, false).then(() => {
      flew.there = true;
    });
    const flight = await timed(() => along.draw(t, light), { ms: FLIGHT, most: 240, least: 5 });
    while (!flew.there && performance.now() - from < LATE) {
      along.draw(t, light);
      await nextFrame();
    }
    await note(`  flight to the seat: ${cell(flight)}, longest wait ${ms(gap())}, seated after ${sec(performance.now() - from)}`);

    along.go();
    const { course, seconds } = along;
    // The train of a round of the day goes with the clock of the day, one that goes by itself with that of the screen.
    const at = (elapsed) => (course ? course.from + Math.min(1, elapsed / (seconds * 1000)) * (course.to - course.from) : t);
    const run = await timed((elapsed) => along.draw(at(elapsed), light), { ms: short ? 0 : 2500, most: 150, least: short ? 3 : 10 });
    const chip = await withChip(gl, () => along.draw(at(2500), light), short ? { batches: 1, size: 2 } : { batches: 3, size: 4 });
    const { calls, triangles, bytes } = along.stats;
    await note(`  on the ride: ${cell(run)}, chip ${ms(chip)}, ${calls} drawings, ${Math.round(triangles / 1000)}k triangles; `
      + `${Math.round(bytes / 1e6)} MB for the ride beside ${Math.round(painter.stats.bytes / 1e6)} MB of pictures`);
  } finally {
    along.dispose();
  }
}
