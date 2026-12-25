/**
 * @file The feasts in the ride (docs/themes.md section 6). The park view of the ride is dressed by the very code that
 * dresses the park (render/themes/), into the ride's recorder: rows of colours, pieces hung on what stands, hats and
 * lanterns, the light, and what falls. Only the strings are made otherwise: their cords and lights are too many and too
 * small to be drawn one by one, so they are taken out and made into one mesh (feast-strings.js).
 *
 * In the park a string may hang over the rails, and a lamp may stand beside them: the way that is ridden says which room
 * it takes (feast-room.js), and what of a feast would come into it is left out of the ride.
 */
import { paletteRow } from '../../shared/palette.js';
import { THEMES } from '../../shared/themes/index.js';
import { createThemes } from '../themes/index.js';
import { ITEM } from './record.js';
import { ghostMesh, hauntsOf } from './feast-ghosts.js';
import { isWorn, reachOf } from './feast-room.js';
import { createMesh, stringsOf } from './feast-strings.js';

/** Every piece of a theme, and the pieces of a string. */
const PIECE = new RegExp(`^(${Object.keys(THEMES).join('|')})-`);
const STRUNG = new RegExp(`^(${Object.keys(THEMES).join('|')})-(cord|light\\d)$`);
/** So many frames are recorded at least before the ride's park is taken to be whole, so many without a change, and at most. */
const LEAST = 4;
const QUIET = 2;
const MOST = 40;
/** The names of the meshes among the triangles of the park: the strings, and what floats about in the evening. */
const MESH = 'feast';
const GHOSTS = 'feast-ghosts';
/** Ghosts float round what of these stands on the ground, from this much night on as in the park. */
const PUMPKINS = /^halloween-foot\d$/;
const DARK = 0.35;

/**
 * The colour and thickness of a small piece, from its own shape: of a light those of what shines.
 * @param {{ data: Uint8Array, lods: number[][] }} entry @param {string[]} row the colours that its theme wears
 */
export function pieceLook(entry, row) {
  const [at, count] = entry.lods[0];
  const view = new DataView(entry.data.buffer, entry.data.byteOffset + at, count * 12);
  const found = new Map();
  let shines = false;
  let radius = 0;
  for (let i = 0; i < count; i++) {
    radius = Math.max(radius, Math.abs(view.getInt16(i * 12, true)) / 2000);
    const lamp = view.getUint8(i * 12 + 11) !== 0;
    if (shines && !lamp) continue;
    if (lamp && !shines) {
      shines = true;
      found.clear();
    }
    const code = view.getUint8(i * 12 + 7);
    found.set(code, (found.get(code) ?? 0) + 1);
  }
  const [code] = [...found].sort((a, b) => b[1] - a[1])[0];
  const n = parseInt(row[code].slice(1), 16);
  return { radius, colour: [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255] };
}

/** Whether a light at `p` hangs on this string: within a step of a garland of it. */
function hangsOn(p, string) {
  for (let i = 1; i < string.length; i++) {
    const [a, b] = [string[i - 1], string[i]];
    const way = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const long = way[0] ** 2 + way[1] ** 2 + way[2] ** 2 || 1;
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * way[0] + (p[1] - a[1]) * way[1] + (p[2] - a[2]) * way[2]) / long));
    if (Math.hypot(p[0] - a[0] - way[0] * t, p[1] - a[1] - way[1] * t, p[2] - a[2] - way[2] * t) < 0.12) return true;
  }
  return false;
}

/** @param {ReturnType<typeof import('./record.js').createRecorder>} recorder of the ride */
export function dressRide(recorder) {
  /** For each block what was taken out of it: the places of its cords, and its lights by name. */
  const blocks = new Map();
  const rows = new Map();
  let changed = false;
  let sent = 0;
  /** What the way that is ridden takes up, and the steps that work it out, while there are some left. */
  let room = /** @type {import('./feast-room.js').Room|null} */ (null);
  let making = /** @type {import('./feast-room.js').Making|null} */ (null);
  let given = /** @type {unknown} */ (null);
  /** The shapes of the pieces, once known. */
  let known = /** @type {{ find(model: string, name: string): any }|null} */ (null);
  const reaches = new Map();
  let strings = createMesh();
  /** Where ghosts may float, and whether some are there now. */
  let haunts = /** @type {ReturnType<typeof hauntsOf>|null} */ (null);
  let haunted = false;

  /** Takes one block: the strings are kept here, the rest goes on to the recorder. */
  function sort(block, items, count) {
    const rest = new Float32Array(count * ITEM);
    let kept = 0;
    const cords = new Map();
    const lights = [];
    const pumpkins = [];
    for (let i = 0; i < count * ITEM; i += ITEM) {
      const name = recorder.names.get(items[i])?.[0] ?? '';
      const place = [items[i + 1], items[i + 2], items[i + 3]];
      const strung = STRUNG.exec(name);
      if (PUMPKINS.test(name)) pumpkins.push(place);
      if (!strung) rest.set(items.subarray(i, i + ITEM), kept++ * ITEM);
      else if (strung[2] === 'cord') {
        let list = cords.get(name);
        if (!list) cords.set(name, (list = []));
        list.push(place);
      } else lights.push({ name, place });
    }
    changed ||= blocks.has(block);
    if (cords.size || lights.length || pumpkins.length) blocks.set(block, { cords, lights, pumpkins });
    else blocks.delete(block);
    changed ||= blocks.has(block);
    haunts = null;
    recorder.painter.still(block, rest, kept);
  }

  const painter = /** @type {import('../../contracts.js').Painter} */ (Object.create(recorder.painter));
  // The park's ghosts are pictures over the whole screen: the ride has its own (feast-ghosts.js).
  painter.frame = (camera, light, seconds, extra) => {
    let own = extra;
    haunted = (extra?.fall?.[8] ?? 0) > 1.5;
    if (haunted) {
      own = { ...extra, fall: extra.fall.slice() };
      own.fall[8] = 0;
    }
    recorder.painter.frame(camera, light, seconds, own);
  };
  painter.still = (block, items, count) => {
    sent++;
    sort(block, items, count);
  };

  const themes = createThemes(painter);

  /** The row of colours that the pieces of a theme wear (shared/themes/, `ROW.land`). */
  function rowOf(theme) {
    if (!rows.has(theme)) rows.set(theme, paletteRow(THEMES[theme].built[0]));
    return rows.get(theme);
  }

  /** How far this piece reaches, or null while its shape is on its way. */
  function reach(model) {
    let of = reaches.get(model);
    if (of === undefined) {
      const entry = known?.find(model, 'e');
      if (!entry) return null;
      reaches.set(model, (of = reachOf(entry)));
    }
    return of;
  }

  function step() {
    const made = /** @type {import('./feast-room.js').Making} */ (making).next();
    if (!made.done) return;
    room = made.value;
    making = null;
  }

  /** The room of the way that is ridden, worked out now if it is not yet; null before the child got on. */
  function taken() {
    while (making) step();
    return room;
  }

  /** Whether this piece, standing at [x, h, y], would come into the room of the way that is ridden. */
  function hides(model, x, h, y) {
    // A hat goes with who wears it (the vehicle), and Pip's own with him.
    if (!given || !PIECE.test(model) || isWorn(model) || model.endsWith('-pip')) return false;
    const of = reach(model);
    return of !== null && /** @type {import('./feast-room.js').Room} */ (taken()).meets(x, h, y, of.half, of.lo, of.hi);
  }

  let afloat = false;
  /** The ghosts of this frame, when it is dark enough. */
  function float() {
    const { light, seconds } = recorder.frame;
    const dark = haunted && /** @type {any} */ (light)?.night > DARK;
    if (dark) {
      haunts ??= hauntsOf([...blocks.values()].flatMap((block) => block.pumpkins), taken());
      recorder.painter.lines?.(GHOSTS, ghostMesh(haunts, seconds));
    } else if (afloat) recorder.painter.lines?.(GHOSTS, null);
    afloat = dark;
  }

  /** The mesh of all strings, once the shapes of their pieces are here. @param {{ find(model: string, name: string): any }} shapes */
  function build(shapes) {
    known = shapes;
    float();
    if (!changed) return;
    const looks = new Map();
    const lookOf = (name) => {
      if (!looks.has(name)) {
        const entry = shapes.find(name, 'e');
        looks.set(name, entry ? pieceLook(entry, rowOf(name.slice(0, name.lastIndexOf('-')))) : null);
      }
      return looks.get(name);
    };
    const mesh = createMesh();
    // With no string up there is nothing to keep out of the way, and the room takes long to work out.
    const way = blocks.size ? taken() : null;
    for (const { cords, lights } of blocks.values()) {
      /** The pieces of cord of the strings that are left out: their lights go with them. */
      const gone = [];
      for (const [name, places] of cords) {
        const look = lookOf(name);
        if (!look) return; // a shape is on its way: the next frame
        for (const string of stringsOf(places)) {
          if (way && string.some((p, i) => i > 0 && way.crosses(string[i - 1], p))) gone.push(string);
          else mesh.rod(string, look.radius * 0.62, look.colour);
        }
      }
      for (const { name, place } of lights) {
        const look = lookOf(name);
        if (!look) return;
        if (hides(name, place[0], place[1], place[2]) || gone.some((string) => hangsOn(place, string))) continue;
        mesh.light(place, look.radius, look.colour);
      }
    }
    changed = false;
    strings = mesh;
    recorder.painter.lines?.(MESH, mesh.data);
  }

  return {
    /** The painter that the park view of the ride draws with. */
    painter: themes.painter,
    /** @param {import('../../contracts.js').ParkView} inner that view */
    view: (inner) => themes.view(inner),
    build,
    hides,
    /** How many triangles the strings take. */
    get triangles() { return strings.triangles; },
    /**
     * The way that is ridden takes this room: what of a feast comes into it is left out. The steps of a room that is
     * still to be made are done when it is first asked for, or in slices by `roomReady`.
     * @param {import('./feast-room.js').Room|import('./feast-room.js').Making} what
     */
    keepOut(what) {
      if (what === given) return;
      given = what;
      making = 'next' in what ? what : null;
      room = 'next' in what ? null : what;
      haunts = null;
      changed = true;
    },
    /**
     * Works out the room in slices, while there is still time, if a feast is up at all.
     * @param {() => Promise<unknown>} next a turn of its own
     */
    async roomReady(next) {
      let from = window.performance.now();
      while (making && blocks.size) {
        step();
        if (window.performance.now() - from < 20) continue;
        await next();
        from = window.performance.now();
      }
    },
    /**
     * Records frames until the park of the ride is whole: a dressed one sends one block of the island a frame.
     * @param {(n: number) => void} record a frame @param {() => Promise<unknown>} next a turn of its own
     */
    async settle(record, next) {
      for (let n = 0, quiet = 0; n < MOST && (n < LEAST || quiet < QUIET); n++) {
        const before = sent;
        record(n);
        quiet = sent === before ? quiet + 1 : 0;
        await next();
      }
    },
  };
}
