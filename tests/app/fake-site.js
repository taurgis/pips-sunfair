/**
 * The park under a finger: the real fingers, the real building and the real rules of the park. The picture is a
 * flat projection at half size with nobody in it, and the marks only write down what they would show.
 */
import { createBuilding } from '../../src/app/building.js';
import { createCamera } from '../../src/app/camera.js';
import { createPark } from '../../src/core/park/index.js';
import { createFingers } from '../../src/input/index.js';
import { fromPixel, toPixel, xyOf } from '../../src/shared/iso.js';
import { sizeOf } from '../../src/app/building-find.js';
import { fakeGlass } from '../input/fake-glass.js';
import { RIDES, THINGS } from '../../src/shared/catalog/index.js';

/** As it will be when the painter can draw all four sides: these kinds look four ways, and so have Turn. */
export function fourSides(kinds, run) {
  const facts = kinds.map((kind) => RIDES[kind] ?? THINGS[kind]);
  for (const spec of facts) spec.sides = 4;
  try {
    run();
  } finally {
    for (const spec of facts) delete spec.sides;
  }
}

export function openSite() {
  globalThis.document ??= /** @type {any} */ ({ querySelector: () => null });
  globalThis.window ??= /** @type {any} */ ({ innerWidth: 375, innerHeight: 667 });
  const glass = fakeGlass();
  const camera = createCamera();
  camera.home(375);
  const view = () => [toPixel(camera.value.x, camera.value.y), camera.value.zoom];
  const painter = {
    look() {},
    side: 0,
    seen: (x, y) => [x, y],
    back: (x, y) => [x, y],
    toScreen(x, y, height = 0) {
      const [[cx, cy], zoom] = view();
      const [px, py] = toPixel(x, y, height);
      return [187.5 + (px - cx) * zoom, 333.5 + (py - cy) * zoom];
    },
    toTile(sx, sy) {
      const [[cx, cy], zoom] = view();
      return fromPixel(cx + (sx - 187.5) / zoom, cy + (sy - 333.5) / zoom);
    },
  };

  const site = {
    glass,
    park: createPark(),
    /** What is lit now. @type {any} */
    ghost: null,
    /** What lights up on the paths, asked for on a frame. @type {any} */
    reach: null,
    /** Whether somebody stands under every finger. */
    body: false,
    /** What the park says is under every finger, when it is not the ground or a body. @type {{ kind: string, n: number }|null} */
    hit: null,
    sounds: /** @type {string[]} */ ([]),
    said: /** @type {{ line: any, options: any }[]} */ ([]),
    /** What Pip was asked to show over a red place, and '' where that was taken back. */
    warned: /** @type {string[]} */ ([]),
    sun: { running: false, run(on) { this.running = on; }, hasten() {}, slow() {} },
    marks: {
      shown: { cursor: /** @type {any} */ (null), bin: /** @type {any} */ (null), lot: /** @type {any} */ (null), tools: /** @type {any} */ (null) },
      lot(at, fits, bare, blocked) { this.shown.lot = at ? { at, fits, blocked } : null; },
      cursor(at) { this.shown.cursor = at ?? null; },
      tools(what) { this.shown.tools = what ?? null; },
      sway() { this.shown.swayed = true; },
      bin(what) { this.shown.bin = what ?? null; },
      dispose() {},
    },
    get rides() { return this.park.state.rides.filter((ride) => ride.until === undefined); },
    screen: (x, y) => painter.toScreen(x, y),
    cornerOf: (stay) => ('tile' in stay ? xyOf(stay.tile) : [stay.x, stay.y]),
    /** The middle of a ride or thing on the screen. */
    middle(stay) {
      const [x, y] = this.cornerOf(stay);
      const [w, h] = sizeOf(stay.kind, stay.face);
      return painter.toScreen(x + w / 2, y + h / 2);
    },
    tap(sx, sy) {
      glass.finger(1).down(sx, sy).up();
    },
    /** Whether what is lit is on the tile under this point of the screen, or beside it. */
    under(lit, sx, sy) {
      const [tx, ty] = painter.toTile(sx, sy);
      const [w, h] = sizeOf(lit.kind, lit.face);
      return Math.max(lit.x - tx, tx - lit.x - w, lit.y - ty, ty - lit.y - h) <= 1;
    },
    /** Where a child lets go after sliding until it shows green: the middle of the nearest place to x, y, on the screen. */
    green(kind, x, y) {
      const { lot } = /** @type {any} */ (this.park.can({ do: RIDES[kind] ? 'ride' : 'thing', kind, x, y }));
      return painter.toScreen(lot.x + lot.w / 2, lot.y + lot.h / 2);
    },
    /** The marker walks round and round, ever wider, until what is in the hand shows green. */
    walk() {
      const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'];
      for (let side = 0; side < 40; side++) {
        for (let n = 0; n <= side >> 1; n++) {
          if (this.ghost?.fits) return;
          glass.key(keys[side % 4]);
        }
      }
    },
    /** A tap on one of the buttons of what is selected. */
    button(name) {
      site.marks.shown.tools.tools.find((tool) => tool.name === name).run();
    },
    long(sx, sy) {
      const finger = glass.finger(1).down(sx, sy);
      glass.wait(600);
      finger.up();
    },
  };

  const desk = {
    painter,
    camera,
    plan: null,
    t: 0,
    sun: site.sun,
    seen: 0,
    view: {
      ghost: (what) => { site.ghost = what; },
      reach: (what) => { site.reach = what; },
      changed() {}, hit: () => site.hit ?? { kind: site.body ? 'visitor' : 'ground', n: 0 },
    },
    ui: { root: globalThis.document.body ?? null, strip() {}, bench() {}, say: (line, options) => site.said.push({ line, options }) },
    audio: { sfx: (name) => site.sounds.push(name) },
    say: (event, why) => site.said.push({ line: why ?? event, options: undefined }),
    hush() {},
    warn: (why) => site.warned.push(why ?? ''),
    keep() {},
    replan() {},
    get park() { return site.park; },
  };
  const building = createBuilding(/** @type {any} */ (desk), site.marks);
  const fingers = createFingers(/** @type {any} */ (glass.canvas), /** @type {any} */ ({
    onTap: (sx, sy) => building.tap(sx, sy),
    onHover: (sx, sy, dragged) => building.hover(sx, sy, dragged),
    onPlace: (sx, sy, dragged) => building.place(sx, sy, dragged),
    onHold: (sx, sy) => building.hold(sx, sy),
    onGrab: (sx, sy) => building.grab(sx, sy),
    onCarry: () => building.carry(),
    onKey: (name) => building.key(name),
    onPan: (dx, dy) => camera.pan(dx, dy),
    onZoom: (factor, sx, sy) => camera.zoom(factor, sx - 187.5, sy - 333.5),
    onGlide() {},
    onLine: (points, done) => building.line(points, done),
    onCancel: () => building.cancel(),
  }), { clock: glass.clock, over: () => true, page: /** @type {any} */ (glass.page) });
  /** @type {any} */ (desk).fingers = fingers;

  return Object.assign(site, {
    desk,
    building,
    fingers,
    /** Puts one down with a tap and gives it back. */
    put(tab, kind, x, y) {
      building.tab(tab);
      building.item(kind);
      this.tap(...this.screen(x, y));
      building.close();
      const all = [...this.park.state.rides, ...this.park.state.things].filter((stay) => stay.kind === kind && stay.until === undefined);
      return all[all.length - 1];
    },
  });
}
