/**
 * @file The fireworks seen from a seat. The park lays its bursts out on the screen (sky/fireworks.js); here the same
 * evening is laid out on a screen that hangs far off in the sky, upright, in front of the child. So the bursts are as
 * large and as round as in the park, the land and the clouds stand before them, and they keep their place over the
 * horizon when the car climbs or drops.
 */
import { fireworks } from '../sky/fireworks.js';
import { HEIGHT_PX, TILE_W } from '../../shared/iso.js';

/** How far off the bursts hang, in tiles from the eyes. */
const FAR = 50;
/** Where the horizon lies on that screen, as a part of its height from the top. */
const HORIZON = 0.46;
/** The sparks are a little larger than in the park: there they stand on large pixels, here they are round. */
const LARGER = 1.35;
/** A soft light wider than this part of the screen lights the park below in the park's view: there is none here. */
const LIT = 0.3;
const SPECK = 8;
const MOST = 6000;

export function createRideFireworks() {
  const data = new Float32Array(MOST * SPECK);
  let count = 0;
  /** The screen in the sky: its size in pixels of the park, and where its pixels lie in the ride. */
  const seen = { x: 0, y: 0, zoom: 1, width: 0, height: 0, under: 0, buttons: 0 };
  const eye = [0, 0, 0];
  const ahead = [0, 0, 0];
  const right = [0, 0, 0];
  let tile = 0;
  let pixel = 0;

  /** Takes one square as fireworks.js gives it: a place in the park as `seen` shows it, and a size in its pixels. */
  function add(x, height, y, size, c, much) {
    if (count >= MOST || much <= 0) return;
    const wide = Math.abs(size);
    if (size < 0 && wide > seen.height * LIT) return;
    // Back from the park's places to the screen: its middle across, and up from the middle.
    const across = ((x - y) / 2) * TILE_W + (size < 0 ? 0 : wide / 2);
    const up = height * HEIGHT_PX - (size < 0 ? 0 : wide / 2);
    const a = across * tile;
    const h = (up + seen.height * (HORIZON - 0.5)) * tile;
    const i = count++ * SPECK;
    for (let k = 0; k < 3; k++) data[i + k] = eye[k] + ahead[k] * FAR + right[k] * a + (k === 1 ? h : 0);
    data[i + 3] = size * pixel;
    data[i + 4] = c[0];
    data[i + 5] = c[1];
    data[i + 6] = c[2];
    data[i + 7] = much;
  }
  const specks = /** @type {any} */ ({ add, right: [1, -1] });

  /**
   * The squares of tick `t` for the eyes of `view`, in the eight numbers of the sparks, the size in pixels of the
   * picture that is drawn.
   * @param {number} t @param {import('./camera.js').View} view @param {{ width: number, height: number }} screen CSS pixels
   * @param {number} drawn height of the picture that is drawn @param {boolean} calm @param {any} feast
   */
  return function lay(t, view, screen, drawn, calm, feast) {
    count = 0;
    // Without an eye there is no sky to hang them in: on the way to the seat they come with it.
    if (view.p < 0.3) return data.subarray(0, 0);
    Object.assign(seen, { width: screen.width, height: screen.height });
    for (let k = 0; k < 3; k++) eye[k] = view.c[k] - view.f[k] / view.p;
    ahead[0] = Math.sin(view.yaw);
    ahead[2] = Math.cos(view.yaw);
    right[0] = view.r[0];
    right[2] = view.r[2];
    tile = (2 * FAR * view.half * view.p) / screen.height;
    pixel = (LARGER * drawn) / screen.height;
    fireworks(specks, t, seen, calm, feast);
    return data.subarray(0, count * SPECK);
  };
}
