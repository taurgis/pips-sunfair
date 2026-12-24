/**
 * @file One ride alone on a lawn, drawn by the painter of the game at normal zoom: the still model, what moves through
 * `Painter.live` with the visitors in their seats, and who walks as pictures. tools/ride-sheet/film.mjs drives it.
 */
import { createPainter } from '/src/render/gl/index.js';
import { webSource } from '/src/render/gl/sheets.js';
import { lightAt } from '/src/render/sky/index.js';
import { paintOf, seatShape, walking } from '/src/render/crowd/looks.js';
import { SHOWS } from '/src/render/rides/index.js';
import { movingOf } from '/src/render/rides/form.js';
import { RIDES } from '/src/shared/catalog/index.js';

const ANIMALS = ['rabbit', 'duck', 'hedgehog', 'mouse', 'mole', 'penguin', 'rabbit', 'duck'];
const query = new URLSearchParams(location.search);
const kind = query.get('ride');
/** 0.5 is the normal zoom of the park; 1 is close by. */
const zoom = Number(query.get('zoom') ?? 0.5);
const spec = RIDES[kind];
const show = SHOWS[kind];
/** The lot's corner on the map, and the ride's middle. */
const [LEFT, TOP] = [30, 30];
const [X, Y] = [LEFT + spec.cx, TOP + spec.cy];
const round = { from: 0, to: 2 * spec.seats + spec.round, seats: Int16Array.from({ length: spec.seats }, (_, i) => i) };

const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('scene'));
const painter = createPainter(canvas, { source: webSource('/sheets/') });
const sets = await fetch('/sheets/index.json').then((answer) => answer.json());
const own = Object.keys(sets).find((set) => sets[set].models.includes(kind));
await Promise.all(['common', own, 'visitors'].map((set) => painter.load(set)));
/** How each seat sits, as the still model says. */
const seats = (await fetch(`/sheets/${own}.json`).then((answer) => answer.json())).models[kind].seats?.[show.still];

const ground = new Uint8Array(4096).fill(1);
for (let x = LEFT; x < LEFT + spec.w; x++) for (let y = TOP; y < TOP + spec.h; y++) ground[y * 64 + x] |= 8 | 32;
for (let x = 0; x < 64; x++) ground[(TOP + spec.h) * 64 + x] |= 8;
painter.map(ground);
painter.still(0, new Float32Array([painter.id(kind, show.still), X, 0, Y, 0, 0, 0]), 1);

/** The parts of the ride at tick t with the riders who sit, and the pictures of those who walk. */
function moment(t) {
  const [start, end] = movingOf(round);
  const k = t < round.from || t > round.to ? -1 : show.time(round, t);
  const live = show.parts(k, 0, false, t).map((part) => ({ ...part }));
  const pictures = live.filter((part) => !part.live).map((part) => [painter.id(part.model, part.frame), X + part.x, part.height, Y + part.y]);
  for (let n = 0; n < spec.seats; n++) {
    if (t < round.from + 2 * n + 1 || t > round.to + n) continue;
    const [x, y, height, turn, walks, pitch = 0, roll = 0] = show.rider(n, round, t, 0, false);
    const [animal, look] = [ANIMALS[n % ANIMALS.length], n % 3];
    const paint = paintOf(animal, look, n);
    if (walks) {
      // Half a tile a tick; `walking` turns as the park does, 0 to +x.
      pictures.push([painter.id(animal, walking(animal, look, 0.25 - turn, t * 0.5 + n * 0.3)), X + x, height, Y + y, paint]);
      continue;
    }
    const way = seats?.[n]?.[4] ?? 'sit';
    const on = show.on && t >= start - 1 && t <= end + 0.5 ? show.on(n) : undefined;
    live.push({ model: animal, frame: seatShape(animal, look, way), x, y, height, turn, pitch, roll, live: true, paint, on });
  }
  return { live, pictures };
}

/** One picture of the ride at tick t in the light of the park's tick `clock`, as a data URL. */
function picture(t, clock) {
  painter.resize(window.innerWidth, window.innerHeight, 1);
  const { live, pictures } = moment(t);
  for (const [id, x, height, y, paint = 0] of pictures) painter.put(id, x, height, y, 0, 0, paint);
  painter.live(X, Y, 0, 0, live, live.length);
  // The middle of the picture a little above the ride's middle, so that the roof has room.
  painter.frame({ x: X - 0.95, y: Y - 0.95, zoom }, lightAt(clock), t * 0.6);
  return canvas.toDataURL('image/png');
}

window['film'] = { picture, last: round.to + spec.seats };
window['ready'] = true;
