/**
 * @file A page that draws a park with the land of the game and its rides and things standing still, for look.mjs and film.mjs.
 * The park view of the game (render/park/) does this for real.
 */
import { createGiants } from '/src/render/giants/index.js';
import { createPainter } from '/src/render/gl/index.js';
import { webSource } from '/src/render/gl/sheets.js';
import { createLand } from '/src/render/land/index.js';
import { lightAt } from '/src/render/sky/index.js';
import { RIDES, THINGS } from '/src/shared/catalog/index.js';
import { xyOf } from '/src/shared/iso.js';
import { sketchPark } from '/tests/core/park/parks.js';
import { giantPlace } from '/src/render/land/scenery.js';
import { createPark } from '/src/core/park/index.js';

const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('scene'));
const painter = createPainter(canvas, { source: webSource('/sheets/') });
const land = createLand(painter);
let park = sketchPark();
/** The clock of the last frame, so that a film shows her waking at its own pace. */
let now = 0;
const newGiants = () => createGiants(painter, { clock: () => now });
let giants = newGiants();
/** What the park view will draw itself. */
let own = [];
/** Giants whose clouds were blown away: asleep until render/giants/ wakes them, which this page does not show. */
let uncovered = [];

function buildOwn() {
  own = [];
  const add = (model, x, y) => own.push([painter.id(model), x, 0, y]);
  for (const ride of park.state.rides) {
    if (ride.until === undefined) add(ride.kind === 'elephant' ? 'elephant-awake' : ride.kind, ride.x + RIDES[ride.kind].cx, ride.y + RIDES[ride.kind].cy);
  }
  for (const thing of park.state.things) {
    const [x, y] = xyOf(thing.tile);
    if (THINGS[thing.kind] && thing.until === undefined) add(thing.kind, x + 0.5, y + 0.5);
  }
  for (const giant of uncovered.filter((other) => other.kind !== 'elephant')) add(`${giant.kind}-asleep`, ...giantPlace(giant));
}

function still(mask) {
  for (let block = 0; block < 16; block++) {
    if (!(mask & (1 << block))) continue;
    const items = Array.from(land.standing(block));
    for (const [id, x, height, y] of own) {
      if (id && Math.min(3, Math.floor(y / 16)) * 4 + Math.min(3, Math.floor(x / 16)) === block) items.push(id, x, height, y, 0, 0, 0);
    }
    painter.still(block, new Float32Array(items), items.length / 7);
  }
}

async function load() {
  await Promise.all(['meadow', 'garden', 'common', 'land', 'elephant-awake', 'elephant-asleep'].map((set) => painter.load(set)));
  await land.setPark(park);
  giants = newGiants();
  uncovered = [];
  buildOwn();
}

await load();
window['land'] = {
  land,
  painter,
  get park() {
    return park;
  },
  /** Another park: `sketch`, or `new` with only the meadow open. */
  async use(kind) {
    park = kind === 'new' ? createPark() : sketchPark();
    await load();
  },
  /** An area opens and its clouds blow away, from the second of the last frame. */
  blow(name) {
    park.state.open.push(name);
    uncovered.push(...park.world.giants.filter((giant) => giant.area === name));
    land.changed();
    land.blow(name);
  },
  /** One frame: the tick, where to look, and the clock in seconds. */
  draw({ t, camera, seconds = 0, calm = false }) {
    painter.resize(window.innerWidth, window.innerHeight, 1);
    now = seconds;
    const mask = land.frame(t, seconds, calm);
    buildOwn();
    // All blocks: this page does not keep track of which of its own things moved.
    if (mask || own.length) still(65535);
    giants.put({ input: { open: park.state.open, deeds: [] } }, t, { calm });
    const { sparks, glows } = land.extra();
    painter.frame(camera, lightAt(t), seconds, { sparks, glows });
  },
  picture: () => canvas.toDataURL('image/png'),
};
window['ready'] = true;
