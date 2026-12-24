/** The full park of the sketch in docs/reference/park/, built from its own files, with its day of 420 visitors. */
import { bigPark, forPlan } from '../docs/reference/park/site/js/park.js';
import { place, settle, track } from '../docs/reference/park/site/js/coaster.js';
import { keepFree } from '../docs/reference/park/site/js/rail-room.js';
import { COASTERS } from '../docs/reference/park/site/js/play.js';
import { plan } from '../docs/reference/park/site/js/big-rules.js';
import { arrange } from '../docs/reference/park/site/js/crowd.js';
import { createDraw } from '../docs/reference/park/site/js/draw.js';
import { createScene } from '../docs/reference/park/site/js/scene.js';
import { lightAt } from '../docs/reference/park/site/js/light.js';
import { spy } from './spy.js';

export const NOON = 330, DUSK = 1050, NIGHT = 1130;
const SPEED = 1.7; // ticks a second, as in the sketch

export const makePark = () => bigPark((park) => {
  for (const [line, colour] of COASTERS) {
    const placed = place(park, line, colour);
    if (placed) settle(park, placed);
  }
});
export const dayInput = (park) => ({ input: forPlan(park), options: { day: park.day } });

export async function openSketch(stage) {
  const canvas = document.createElement('canvas');
  stage.appendChild(canvas);
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'default' });
  if (!gl) throw new Error('no WebGL2');
  const hook = spy(gl);
  const draw = await createDraw(canvas, 'sketch/img/');
  hook.ready();
  const park = makePark();
  const scene = createScene(draw, park);
  for (const ride of park.rides) {
    if (ride.k !== 'coaster') continue;
    const rails = track(park, ride);
    rails.gl = draw.track(rails.data);
    scene.tracks.set(ride.id, rails);
    keepFree(park, ride, rails);
  }
  scene.rebuild();
  const { input, options } = dayInput(park);
  const result = plan(input, options).end();
  const world = { t: NOON, day: { res: result, riders: arrange(park, result) }, calc: null, sweep: null, sky: { rain: null, heat: 0 } };
  const cam = { x: 0, y: 1024, z: 0.5, vx: 0, vy: 0, to: null };
  const size = () => [stage.clientWidth || innerWidth, stage.clientHeight || innerHeight];
  const dpr = Math.min(2, devicePixelRatio || 1);
  let now = 0;

  /** One picture of the park; dt in seconds, 0 keeps the same moment. */
  function picture(dt = 1 / 60) {
    const [w, h] = size();
    now += dt;
    world.t = Math.min(1199, world.t + dt * SPEED);
    const view = [cam.x - w / 2 / cam.z, cam.y - h / 2 / cam.z, cam.x + w / 2 / cam.z, cam.y + h / 2 / cam.z];
    scene.moving(world.day, world.t, view, now, dt, {});
    draw.frame({ cam, cssW: w, cssH: h, dpr, light: lightAt(world.t), time: now, tracks: [...scene.tracks.values()].map((t) => t.gl) });
  }

  /** The three zooms: close (the largest pictures, and the most pixels), middle, and the whole island. */
  function views() {
    const [w, h] = size();
    const whole = Math.min(0.34, Math.max(0.17, Math.min(w / 4200, h / 2300)));
    return [{ name: 'close', x: -144, y: 1144, z: 0.75 }, { name: 'middle', x: -144, y: 1144, z: 0.5 }, { name: 'whole', x: 0, y: 1024, z: whole }];
  }
  const look = (view) => Object.assign(cam, { x: view.x, y: view.y, z: view.z });

  return {
    canvas, gl, hook, draw, park, scene, world, cam, size, dpr, picture, views, look, light: () => lightAt(world.t), now: () => now, speed: SPEED,
    close() {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
    },
  };
}
