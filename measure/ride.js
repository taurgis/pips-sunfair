/** Riding along on the three coasters of the sketch, with its own code. Each picture is timed with the chip's part. */
import { createRide } from '../docs/reference/park/site/ride/ride.js';
import { finish, ms, nextFrame, quantile } from './frames.js';
import { NOON } from './sketch.js';

/** The sketch's ride looks for its box and its words in the page. */
function box(stage) {
  const root = document.createElement('div');
  root.hidden = true;
  root.innerHTML = '<div class="gp-ride"><p></p><button type="button"></button></div>';
  stage.appendChild(root);
  return root;
}

export async function rideSection({ sketch, stage, short, note }) {
  const S = await sketch();
  const root = box(stage);
  const problem = { refused: false };
  const pixels = (dt) => S.picture(dt);
  const ride = createRide({
    D: S.draw, W: S.world, cam: S.cam, scene: S.scene, root, calm: { matches: false }, p: S.park, size: S.size, dpr: S.dpr,
    speed: S.speed, now: S.now, setSun: () => {}, setPlay: () => {}, pixels, rain: () => 0, wet: () => 0, light: S.light,
    hush: () => {}, resume: () => {}, ride: 'sketch/ride/',
    line: () => {
      problem.refused = true;
    },
  });
  const before = performance.now();
  await ride.ready();
  note(`fetching and preparing the ride the first time: ${ms(performance.now() - before)}`);
  const coasters = S.park.rides.filter((r) => r.k === 'coaster');
  for (const [i, coaster] of coasters.entries()) {
    if (short && i) break;
    S.world.t = NOON;
    S.look(S.views()[1]);
    const times = [], calls = [], tris = [], shadow = [];
    let getting = 0, memory = 0, frames = 0, riding = 0, rideStart = 0;
    ride.board(coaster.id);
    while (ride.state && !problem.refused && frames < 900) {
      const now = await nextFrame();
      const stageNow = ride.state?.stage;
      const from = performance.now();
      // From the seat bigger steps of the day, so that the whole round goes by in fewer pictures.
      if (!ride.step(stageNow === 'ride' ? (short ? 2 : 0.25) : short ? 0.3 : 1 / 30)) pixels(1 / 30);
      finish(S.gl);
      const took = performance.now() - from;
      frames++;
      if (stageNow === 'load' || stageNow === 'go' || stageNow === 'in') getting = Math.max(getting, took);
      if (stageNow === 'ride' && ride.D3) {
        rideStart ||= now;
        riding = now - rideStart;
        times.push(took);
        const { stat } = ride.D3;
        calls.push(stat.calls);
        tris.push(stat.tris);
        shadow.push(stat.shadow);
        memory = Math.max(memory, ride.D3.memory + S.draw.stat.memory);
      }
    }
    if (ride.state) ride.out();
    for (let k = 0; ride.state && k < 300; k++) {
      await nextFrame();
      if (!ride.step(0.3)) pixels(1 / 30);
    }
    if (problem.refused || !times.length) {
      note(`coaster ${i + 1}: the ride did not start`);
      continue;
    }
    const rate = riding ? Math.round(((times.length - 1) * 1000) / riding) : 0;
    note(`coaster ${i + 1}: longest picture while getting on ${ms(getting)}`);
    note(`  riding, one picture with the chip: middle ${ms(quantile(times, 0.5))}, 95 of 100 under ${ms(quantile(times, 0.95))}, `
      + `slowest ${ms(quantile(times, 1))} (${rate}/s over ${times.length} pictures)`);
    note(`  ${quantile(calls, 0.5)} drawings (most ${quantile(calls, 1)}), ${Math.round(quantile(tris, 0.5) / 1000)}k triangles `
      + `+ ${Math.round(quantile(shadow, 0.5) / 1000)}k for shadows, memory counted ${Math.round(memory / 1e6)} MB`);
  }
  note('the park and the ride stayed open together');
  root.remove();
}
