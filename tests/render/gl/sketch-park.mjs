/**
 * @file The park of the first pixel park as a list of what there is to draw, and its own picture of it: for comparing the
 * painter with it (compare.mjs). It plays the sketch in docs/reference/park/site and writes down what it gives its painter.
 */

/**
 * In the page of the sketch: draws the park at tick `t` with the camera, and writes down every item.
 * `camera`: the tile in the middle and the zoom. Rides are shown empty and standing still, because the sketch baked its
 * riders into the pictures of the rides and this game seats the real visitors.
 */
export async function takeMoment({ t, camera }) {
  // The sketch's own modules, asked for by a name that no tool of this repository follows.
  const its = (name) => import(/* @vite-ignore */ `/js/${name}.js`);
  const { lightAt } = await its('light');
  const test = window['big'].test;
  test.stop();
  const { D, scene, W } = test;
  const rec = { still: Array.from({ length: D.blocks.length }, () => []), live: [], glows: [], sparks: [], map: null };
  const wrap = (list, into) => {
    if (!list.raw) list.raw = list.add;
    list.add = (...args) => {
      into(args);
      list.raw(...args);
    };
  };
  const item = (into) => ([x, height, y, front, id, how = 0]) => into.push([x, height, y, front, id, how]);
  const glow = ([x, height, y, radius, power]) => rec.glows.push(x, height, y, radius, power);
  D.blocks.forEach((block, i) => {
    wrap(block.s, item(rec.still[i]));
    wrap(block.l, glow);
    wrap(block.d, () => {});
    wrap(block.c, () => {});
  });
  wrap(D.live.s, item(rec.live));
  wrap(D.live.l, glow);
  wrap(D.live.c, () => {});
  wrap(D.live.d, () => {});
  if (!D.dots.raw) D.dots.raw = D.dots.add;
  D.dots.add = (x, height, y, size, colour, much = 1) => {
    rec.sparks.push(x, height, y, size, colour[0], colour[1], colour[2], much);
    D.dots.raw(x, height, y, size, colour, much);
  };
  if (!D.rawMap) D.rawMap = D.setMap;
  D.setMap = (data) => {
    rec.map = Array.from(data);
    D.rawMap(data);
  };
  W.t = t;
  const day = { res: { ...W.day.res }, riders: W.day.riders.map(() => new Map()) };
  scene.rebuild();
  scene.moving(day, t, [-1e5, -1e5, 1e5, 1e5], 0, 0, {});

  const light = lightAt(t);
  const tracks = [...scene.tracks.values()];
  const cam = { x: (camera.x - camera.y) * 32, y: (camera.x + camera.y) * 16, z: camera.zoom };
  const canvas = document.querySelector('canvas');
  D.frame({ cam, cssW: window.innerWidth, cssH: window.innerHeight, dpr: 1, light, time: 0, tracks: tracks.map((track) => track.gl) });
  const picture = canvas.toDataURL('image/png');
  const names = Object.keys((await its('sheet')).SHEET);
  const named = (items) => items.map(([x, height, y, front, id, how]) => [x, height, y, front, names[id], how]);
  return {
    picture,
    calls: D.stat.calls,
    still: rec.still.map(named),
    live: named(rec.live),
    glows: rec.glows,
    sparks: rec.sparks,
    map: rec.map,
    tracks: tracks.map((track) => Array.from(track.data)),
  };
}
