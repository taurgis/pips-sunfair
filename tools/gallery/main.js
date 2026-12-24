/**
 * @file The gallery (tools/gallery.html): one model large from four sides, all its frames, its shapes as the park draws
 * them live and as the ride shows them, and old beside new.
 */
import { BAKED, bytesOf, models, SETS, stillOf } from './data.js';
import { compareAll } from './old.js';
import { cutCanvas, legend, pixelsOf, show } from './paint.js';
import { createParkView } from './park.js';
import { createRideView, fetchShapes } from './ride.js';
import { sides } from './turn.js';

const $ = (id) => document.getElementById(id);
const options = () => ({ grey: $('grey').checked, loud: $('loud').checked, points: $('points').checked });
const strips = new Map();
const stripOf = (name) => {
  if (!strips.has(name)) strips.set(name, pixelsOf(BAKED.get(name).strip));
  return strips.get(name);
};
const cutOf = async (name, cut, more) => cutCanvas(await stripOf(name), cut, { ...options(), ...more });
const ride = createRideView($('ride'));
const park = createParkView([[$('parkSmall'), 2], [$('parkLarge'), 7]]);
let shapes = null;
let made;
let timer = 0;

function numbers(name) {
  const { json } = BAKED.get(name);
  const { pictures, shadows } = bytesOf(json);
  const mb = (n) => (n / 1048576).toFixed(2);
  $('numbers').textContent =
    `${name} · set ${json.set} · ${json.triangles ?? 0} triangles · ${Object.keys(json.frames).length} frames · ` +
    `in memory: pictures ${mb(pictures)} MB, shadows ${mb(shadows)} MB`;
}

async function large(name, frame) {
  const { json } = BAKED.get(name);
  made ??= await models();
  const model = made.get(name);
  const box = $('sides');
  if (model.flat) {
    box.replaceChildren(show(await cutOf(name, json.frames[frame][0]), 4, 'flat drawing: one side only'));
    return;
  }
  const zoom = Math.min(3, Math.max(1, Math.floor(260 / json.frames[frame][0].w)));
  box.replaceChildren(...sides(model, frame, options()).map((canvas, i) => show(canvas, zoom, `turned ${i * 90}°`)));
}

async function all(name) {
  const { json } = BAKED.get(name);
  const entries = [];
  for (const [frame, cuts] of Object.entries(json.frames)) entries.push(show(await cutOf(name, cuts[0]), 1, frame));
  if (json.floor) entries.push(show(await cutOf(name, json.floor[0]), 1, 'floor'));
  for (const [k, cut] of (json.casts ?? []).entries()) entries.push(show(await cutOf(name, cut, { shadow: true }), 0.5, `shadow ${k}`));
  entries.push(
    ...(await Promise.all(json.frames[stillOf(json)].map(async (cut, level) => show(await cutOf(name, cut), 1, `size ${level}`)))),
  );
  $('frames').replaceChildren(...entries);
}

/** The numbered frames one after the other. */
function play(name) {
  clearInterval(timer);
  const { json } = BAKED.get(name);
  const run = Object.keys(json.frames).filter((f) => /^\d+$/.test(f));
  const box = $('playing');
  box.replaceChildren();
  if (!$('play').checked || run.length < 2) return;
  let k = 0;
  timer = setInterval(async () => {
    const frame = run[k++ % run.length];
    box.replaceChildren(show(await cutOf(name, json.frames[frame][0]), 2, frame));
  }, 160);
}

async function riding(name) {
  const { shape } = BAKED.get(name);
  $('rideBox').hidden = $('parkBox').hidden = !shape;
  if (!shape) return park.stop();
  shapes = await fetchShapes(shape);
  const names = ride.load(shapes);
  const select = $('shape');
  select.replaceChildren(...names.map((n) => new Option(n)));
  drawRide(names[0]);
}

function drawRide(shape = $('shape').value) {
  const { grey, loud } = options();
  const size = Number($('size').value);
  const triangles = ride.set({ name: shape, size, grey, loud });
  park.show(shapes, shape, size, { grey, loud });
  $('rideNumbers').textContent = `${triangles} triangles · drag to turn`;
}

async function refresh() {
  const name = $('model').value;
  const compare = $('compare').checked;
  $('one').hidden = compare;
  $('all').hidden = !compare;
  $('legend').replaceChildren(
    ...($('loud').checked
      ? legend().map(({ role, colour }) =>
          Object.assign(document.createElement('span'), { textContent: role, style: `background:${colour}` }),
        )
      : []),
  );
  location.hash = new URLSearchParams({ model: name, ...options(), compare }).toString();
  if (compare) {
    await compareAll($('all'), (n, frame) => cutOf(n, BAKED.get(n).json.frames[frame][0]), options());
  } else {
    numbers(name);
    const { json } = BAKED.get(name);
    $('sidesBox').hidden = $('framesBox').hidden = Boolean(json.live);
    clearInterval(timer);
    if (!json.live) {
      const frame = $('frame').value || stillOf(json);
      await large(name, frame);
      await all(name);
      play(name);
    }
    await riding(name);
  }
  document.body.dataset.ready = '1';
}

function pick() {
  const { json } = BAKED.get($('model').value);
  $('frame').replaceChildren(...Object.keys(json.frames).map((f) => new Option(f)));
  $('frame').value = stillOf(json) ?? '';
  // a live part is looked at as the park draws it
  $('size').value = json.live ? '1' : '0';
  refresh();
}

for (const [set, names] of [...SETS].sort(([a], [b]) => a.localeCompare(b))) {
  const group = Object.assign(document.createElement('optgroup'), { label: set });
  group.append(...names.map((n) => new Option(n)));
  $('model').append(group);
}
const asked = new URLSearchParams(location.hash.slice(1));
$('model').value = BAKED.has(asked.get('model')) ? asked.get('model') : 'carousel';
for (const id of ['grey', 'loud', 'points', 'compare']) $(id).checked = asked.get(id) === 'true';
$('model').addEventListener('change', pick);
for (const id of ['frame', 'grey', 'loud', 'points', 'compare', 'play']) $(id).addEventListener('change', refresh);
for (const id of ['shape', 'size']) $(id).addEventListener('change', () => drawRide());
pick();
