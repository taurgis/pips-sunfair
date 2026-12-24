/**
 * @file Dresses the park up (docs/themes.md). It stands between the park view and the painter: what the view puts and
 * stands gets the colours of the theme of its tile, the pieces of the theme are hung on it, and visitors get hats. No
 * ride, thing or visitor knows of it, and the day does not either.
 *
 * `const themes = createThemes(painter)`: draw with `themes.painter`, and give the view made with it to `themes.view`.
 */
import { paletteRow } from '../../shared/palette.js';
import { PIECES, ROW, ROWS_A_THEME, THEME_ROW, THEMES } from '../../shared/themes/index.js';
import * as dress from './dress.js';
import { createKinds } from './kinds.js';
import { createWorn } from './worn.js';
import { createSpread } from './spread.js';
import { fillTiles, NAMES } from './tiles.js';

/** Items of `still` and `put` are seven numbers. */
const ITEM = 7;
/** Tiles along one side of a block, and blocks across the island (render/park/blocks.js). */
const BLOCK = 16;
const ACROSS = 4;
/** Bits of `how`: a ghost, or half away. */
const SHEER = 16;
/** Drawn the other way round: its pieces hang the other way round too. */
const ROUND = 256;
/** Light of a whole park in a theme: the tint of the day goes over to that of the evening with `light.night`. */
const DUSK = 1.6;

/** @typedef {import('../../contracts.js').Park} Park */

/** @param {import('../../contracts.js').Painter} painter */
export function createThemes(painter) {
  const n = 64;
  /** The theme that each tile shows now; `spread` takes it to what the park says. */
  const tiles = new Uint8Array(n * n);
  const wanted = new Uint8Array(n * n);
  const lots = new Uint8Array(n * n);
  const kinds = createKinds();
  /** What the view gave for each block, to dress it again. */
  const raw = new Map();
  /** The glows of each block's pieces. */
  const glowing = new Map();
  let ground = /** @type {Uint8Array|null} */ (null);
  let paints = /** @type {Uint8Array|undefined} */ (undefined);
  let park = /** @type {Park|null} */ (null);
  let whole = 0;
  let dressed = false;
  let calm = false;
  let wet = 0;
  /** The rides that the view has put since the park last changed, by place: [number, x, y]. */
  const rides = /** @type {Map<number, [number, number, number, number]>} */ (new Map());
  const rowOf = new Set();
  /** Blocks to send again: one a frame, so that no frame has the work of the whole island. */
  const stale = /** @type {Set<number>} */ (new Set());
  const spread = createSpread(tiles, wanted, (tile) => stale.add(blockOf(tile % n, (tile / n) | 0)));
  let seenAt = /** @type {{ x: number, y: number, zoom: number }|null} */ (null);

  const themeAt = (x, y) => (x >= 0 && y >= 0 && x < n && y < n ? tiles[(y | 0) * n + (x | 0)] : 0);
  const blockOf = (x, y) => Math.min(ACROSS - 1, (y / BLOCK) | 0) * ACROSS + Math.min(ACROSS - 1, (x / BLOCK) | 0);

  const themeOfNumber = (t) => THEMES[NAMES[t - 1]];
  const baseOf = (t) => THEME_ROW + (t - 1) * ROWS_A_THEME;
  /** Which rows of its theme a model wears ('tree', 'bed', 'green'), or '' if it is built. */
  const grown = (t, model) => kinds.grows(model, themeOfNumber(t).snow);

  /** The row of theme `t` (from 1) for what stands at [x, y], `as` from `grown`: one colour for all that stands on one lot. */
  function rowFor(t, as, x, y) {
    const base = baseOf(t);
    const checker = ((x | 0) * 7 + (y | 0) * 3) & 1;
    if (as === 'tree') return base + ROW.trees + ((((x | 0) * 5) ^ ((y | 0) * 11)) >> 1 & 1);
    if (as === 'bed') return base + ROW.bed;
    if (as === 'green') return base + ROW.plant;
    const lot = lots[(y | 0) * n + (x | 0)];
    return base + ROW.built + (lot ? lot - 1 : checker);
  }

  /** The colours of a theme go onto its rows the first time that it is worn. */
  function colour(t) {
    if (rowOf.has(t)) return;
    rowOf.add(t);
    const theme = themeOfNumber(t);
    const base = baseOf(t);
    const row = (i, roles, snow) => painter.colours?.(base + i, { palette: paletteRow(roles), snow: theme.snow ? snow : 0 });
    theme.built.forEach((roles, i) => row(ROW.built + i, roles, 1));
    theme.trees.forEach((roles, i) => row(ROW.trees + i, roles, 2));
    row(ROW.plant, theme.plant, 2);
    row(ROW.bed, theme.bed, 1);
    // The last: the land, and for pieces and hats the colours of the first row of what is built, which catch no snow.
    painter.colours?.(base + ROW.land, { palette: paletteRow(theme.built[0]), land: theme.land });
  }

  const worn = createWorn(painter, { kinds, dry: () => wet < 0.2 });

  /** The pieces of a theme that its set holds, by name. */
  const pieceIds = new Map();
  function pieceId(t, piece) {
    const name = `${NAMES[t - 1]}-${piece}`;
    let id = pieceIds.get(name);
    if (!id) pieceIds.set(name, (id = painter.id(name, 'e')));
    return id;
  }

  /* -------------------------------------------------------------- what stands */

  function dressItem(into, kind, model, x, y, garland) {
    const facts = painter.facts?.(model) ?? null;
    if (kind === 'roofed') dress.roofed(into, facts, x, y, garland);
    else if (kind === 'edged') dress.edged(into, facts, x, y, garland);
    else if (kind === 'tree') dress.tree(into, facts, x, y, garland);
    else if (kind === 'gate') dress.gate(into, facts, x, y, garland);
    else if (kind === 'bed') dress.bed(into, x, y);
    else if (kind === 'lamp') dress.lamp(into, facts, x, y);
    else if (kind === 'wonder') dress.wonder(into, x, y);
  }

  /** Hangs what `hang` hangs, with x and y changed places round [x, y] when the thing itself looks that way. */
  function dressRound(into, round, x, y, hang) {
    const [first, lamp] = [into.pieces.length, into.glows.length];
    hang(into);
    if (!round) return;
    for (let i = first; i < into.pieces.length; i++) {
      const [piece, px, height, py, front, how] = into.pieces[i];
      into.pieces[i] = [piece, x + py - y, height, y + px - x, front, how | ROUND];
    }
    for (let i = lamp; i < into.glows.length; i += 5) {
      const px = into.glows[i];
      into.glows[i] = x + into.glows[i + 2] - y;
      into.glows[i + 2] = y + px - x;
    }
  }

  let buffer = new Float32Array(1024 * ITEM);

  /** Sends one block again: what the view gave, dressed, and the pieces on it. */
  function send(block) {
    const given = raw.get(block);
    glowsOld = true;
    if (!given) return;
    if (!dressed) {
      glowing.delete(block);
      painter.still(block, given.items, given.count);
      return;
    }
    const items = given.items.slice(0, given.count * ITEM);
    const byTheme = new Map();
    const dressing = (t) => {
      if (!byTheme.has(t)) byTheme.set(t, dress.newDressing());
      return byTheme.get(t);
    };
    for (let i = 0; i < given.count * ITEM; i += ITEM) {
      const x = items[i + 1], y = items[i + 3];
      const t = themeAt(x, y);
      if (!t || items[i + 5] & SHEER) continue;
      const model = kinds.modelOf(items[i]);
      const kind = kinds.kindOf(model);
      if (!kind || kind === 'ride') continue;
      const swapped = kind === 'wonder' && painter.has(`theme-${NAMES[t - 1]}`);
      if (swapped) items[i] = pieceId(t, 'wonder');
      // The great piece in the middle always wears the first row of what is built, so that it looks the same everywhere.
      if (items[i + 6] < 16 && kind !== 'lamp') items[i + 6] = swapped ? baseOf(t) + ROW.built : rowFor(t, grown(t, model), x, y);
      dressRound(dressing(t), items[i + 5] & ROUND, x, y, (into) => dressItem(into, kind, model, x, y, THEMES[NAMES[t - 1]].string));
    }
    for (const [id, x, y, round] of rides.values()) {
      const t = themeAt(x, y);
      if (!t || blockOf(x, y) !== block) continue;
      const model = kinds.modelOf(id);
      const stands = { x, y, lot: kinds.lot(model), garland: THEMES[NAMES[t - 1]].string };
      dressRound(dressing(t), round, x, y, (into) => dress.ride(into, painter.facts?.(model) ?? null, stands));
    }
    let count = given.count;
    for (const { pieces } of byTheme.values()) count += pieces.length;
    if (buffer.length < count * ITEM) buffer = new Float32Array(Math.ceil(count * 1.5) * ITEM);
    buffer.set(items);
    let at = given.count * ITEM;
    const glows = [];
    for (const [t, into] of byTheme) {
      for (const [piece, x, height, y, front, how] of into.pieces) {
        const id = pieceId(t, piece);
        if (!id) continue;
        const paint = dress.GROWN.has(piece) ? rowFor(t, 'green', x, y) : baseOf(t) + ROW.land;
        buffer[at] = id;
        buffer[at + 1] = x;
        buffer[at + 2] = height;
        buffer[at + 3] = y;
        buffer[at + 4] = front;
        buffer[at + 5] = how;
        buffer[at + 6] = paint;
        at += ITEM;
      }
      const [reach, strong] = THEMES[NAMES[t - 1]].glow;
      for (let i = 0; i < into.glows.length; i += 5) {
        const [gx, high, gy, r, power] = into.glows.slice(i, i + 5);
        glows.push(gx, high, gy, r * reach, Math.min(1, power * strong));
      }
    }
    glowing.set(block, glows);
    painter.still(block, buffer, at / ITEM);
  }

  let glowList = new Float32Array(0);
  let glowsOld = true;

  function sendMap() {
    if (!ground) return;
    if (!dressed) {
      painter.map(ground, paints);
      return;
    }
    const mixed = new Uint8Array(n * n);
    for (let tile = 0; tile < n * n; tile++) mixed[tile] = paints?.[tile] || (tiles[tile] ? baseOf(tiles[tile]) + ROW.land : 0);
    painter.map(ground, mixed);
  }

  /** The tiles have changed: what is dressed now, and the ground under it. */
  function changedTiles() {
    dressed = tiles.some((t) => t > 0);
    sendMap();
  }

  /** Reads the park again, loads what it wears, and dresses what changed: a whole area or park from the middle out. */
  function refresh() {
    whole = fillTiles(park, wanted, lots) ? NAMES.indexOf(park?.state.theme ?? '') + 1 : 0;
    const inUse = new Set(wanted);
    inUse.delete(0);
    wrapped.feast = whole ? /** @type {any} */ (THEMES[NAMES[whole - 1]].fireworks) : undefined;
    for (const t of inUse) {
      colour(t);
      const set = `theme-${NAMES[t - 1]}`;
      if (!painter.has(set)) painter.load(set).then(() => raw.forEach((_, block) => stale.add(block)), () => {});
    }
    // A ride may have gone: its pieces go with it, and come again when the view puts it.
    for (const [, x, y] of rides.values()) stale.add(blockOf(x, y));
    rides.clear();
    if (spread.start(calm ? null : seenAt)) changedTiles();
  }

  /** Once a frame: the next step of what spreads, and one block. */
  function step(seconds) {
    if (spread.step(seconds)) changedTiles();
    const [block] = stale;
    if (block === undefined) return;
    stale.delete(block);
    send(block);
  }

  /* -------------------------------------------------------------- the painter that the view gets */

  const wrapped = /** @type {import('../../contracts.js').Painter} */ (Object.create(painter));
  Object.assign(wrapped, {
    id(model, frame) {
      const id = painter.id(model, frame);
      if (id) kinds.note(id, model, frame);
      return id;
    },
    still(block, items, count) {
      const before = raw.get(block);
      // The same again: the painter has it, dressed.
      if (before?.count === count && before.items.every((v, i) => v === items[i])) return;
      if (count) raw.set(block, { items: items.slice(0, count * ITEM), count });
      else {
        raw.delete(block);
        glowing.delete(block);
        glowsOld = true;
      }
      if (count && dressed) send(block);
      else painter.still(block, items, count);
    },
    put(id, x, height, y, front, how, paint) {
      const t = dressed ? themeAt(x, y) : 0;
      if (!t || how & SHEER) {
        painter.put(id, x, height, y, front, how, paint);
        return;
      }
      const model = kinds.modelOf(id);
      const kind = kinds.kindOf(model);
      if (kind === 'ride' && !rides.has(y * n + x)) {
        rides.set(y * n + x, [id, x, y, how & ROUND]);
        stale.add(blockOf(x, y));
      }
      if (kind === 'wonder' && painter.has(`theme-${NAMES[t - 1]}`)) painter.put(pieceId(t, 'wonder'), x, height, y, front, how, baseOf(t) + ROW.built);
      else painter.put(id, x, height, y, front, how, kind && paint < 16 && kind !== 'lamp' ? rowFor(t, grown(t, model), x, y) : paint);
      if (!kind) worn.onFoot(t, id, x, height, y, how, paint);
    },
    live(x, y, how, paint, parts, count) {
      const [px, py] = x || y || !count ? [x, y] : [parts[0].x, parts[0].y];
      const t = dressed && !(how & SHEER) ? themeAt(px, py) : 0;
      if (!t) painter.live?.(x, y, how, paint, parts, count);
      else worn.live(t, x, y, how, paint < 16 ? rowFor(t, '', px, py) : paint, parts, count);
    },
    map(nextGround, nextPaint) {
      ground = nextGround.slice();
      paints = nextPaint?.slice();
      sendMap();
    },
    frame(camera, light, seconds, extra) {
      seenAt = camera;
      step(seconds);
      wet = light?.wet ?? 0;
      if (!dressed || !light) {
        painter.frame(camera, light, seconds, extra);
        return;
      }
      const theme = whole ? themeOfNumber(whole) : null;
      painter.frame(camera, theme ? tinted(light, theme.tint) : light, seconds, {
        ...extra, glows: withGlows(extra?.glows), pool: theme?.pool, fall: theme && !calm ? fallOf(theme) : undefined,
      });
    },
  });

  /** What comes down and rises, as the painter takes it. */
  const falls = new Map();
  function fallOf(theme) {
    let fall = falls.get(theme);
    if (!fall) {
      const { shape, colours, much } = theme.fall;
      const rise = [null, 'lanterns', 'ghosts'].indexOf(theme.rise);
      falls.set(theme, (fall = [...colours[0], much, ['flakes', 'petals', 'leaves'].indexOf(shape), ...colours[1], rise]));
    }
    return fall;
  }

  const lit = { sky: [0, 0, 0], sun: [0, 0, 0], dir: [0, 1, 0], night: 0, along: 0, wet: 0 };
  /** A breath of colour in the light of the park. */
  function tinted(light, { day, dusk }) {
    const late = Math.min(1, light.night * DUSK);
    Object.assign(lit, { dir: light.dir, night: light.night, along: light.along, wet: light.wet });
    for (let k = 0; k < 3; k++) {
      const breath = day[k] + (dusk[k] - day[k]) * late;
      lit.sky[k] = light.sky[k] * breath;
      lit.sun[k] = light.sun[k] * breath;
    }
    return lit;
  }

  let own = 0;
  /** The glows of the pieces, and after them those of the view. */
  function withGlows(others) {
    if (glowsOld) {
      const all = [...glowing.values()].flat();
      own = all.length;
      if (glowList.length < own + 640) glowList = new Float32Array(own * 2 + 1280);
      glowList.set(all);
      glowsOld = false;
    }
    const more = others?.length ?? 0;
    if (glowList.length < own + more) {
      const wider = new Float32Array((own + more) * 2);
      wider.set(glowList.subarray(0, own));
      glowList = wider;
    }
    if (more) glowList.set(others, own);
    return glowList.subarray(0, own + more);
  }

  /** @param {import('../../contracts.js').ParkView} inner the view that draws with `painter` of these themes */
  function view(inner) {
    return {
      ...inner,
      setPark(next) {
        park = next;
        raw.clear();
        rides.clear();
        seenAt = null; // Another park is as it is, at once.
        refresh();
        return inner.setPark(next);
      },
      changed(ids) {
        refresh();
        inner.changed(ids);
      },
      draw(t, camera, seconds, still) {
        calm = still;
        inner.draw(t, camera, seconds, still);
      },
    };
  }

  return { painter: wrapped, view, pieces: PIECES };
}
