/**
 * @file The park on the screen. A stand-in until package PK: coloured diamonds for the land and coloured dots
 * for everybody, on a canvas of its own above the park's canvas.
 */
import { RIDES } from '../../shared/catalog/index.js';
import { N, xyOf } from '../../shared/iso.js';
import { GHOST_FITS, GHOST_FULL, GROUND, INK, PATH, RIDE, STALL, TROUBLE, VISITOR, YARD } from './colours.js';

/** @typedef {import('../../contracts.js').DayPlan} DayPlan */

/**
 * @param {import('../../contracts.js').Painter} painter
 * @returns {import('../../contracts.js').ParkView}
 */
export function createParkView(painter) {
  const under = /** @type {HTMLCanvasElement|null} */ (document.getElementById('scene'));
  const canvas = document.createElement('canvas');
  canvas.className = 'park-stub';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none';
  under?.after(canvas);
  const ctx = canvas.getContext('2d');
  let park = null;
  /** @type {DayPlan|null} */
  let plan = null;
  let ghost = null;
  let followed = null;
  let now = 0;
  const where = /** @type {import('../../contracts.js').Whereabouts} */ ({});

  function fit() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      painter.resize(width, height, ratio);
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    return [width, height];
  }

  function diamond(x, y, w, h, colour) {
    const corners = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([u, v]) => painter.toScreen(u, v));
    ctx.beginPath();
    corners.forEach(([sx, sy], i) => (i ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy)));
    ctx.closePath();
    ctx.fillStyle = colour;
    ctx.fill();
  }

  function dot(x, y, radius, colour, height = 0.3) {
    const [sx, sy] = painter.toScreen(x, y, height);
    ctx.beginPath();
    ctx.arc(sx, sy, radius, 0, 7);
    ctx.fillStyle = colour;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }

  function land() {
    const { ground, road } = park.world;
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) diamond(x, y, 1.02, 1.02, road[y * N + x] ? PATH : GROUND[ground[y * N + x]] ?? GROUND[0]);
    }
    for (const tile of park.state.paths.keys()) diamond(...xyOf(tile), 1.02, 1.02, PATH);
  }

  function standing(zoom) {
    for (const ride of park.state.rides) {
      const spec = RIDES[ride.kind];
      if (!spec || ride.opens > now || (ride.until ?? 1201) <= now) continue;
      diamond(ride.x, ride.y, spec.w, spec.h, YARD);
      diamond(ride.x + 0.2, ride.y + 0.2, spec.w - 0.4, spec.front - 0.4, RIDE);
      dot(ride.x + spec.cx, ride.y + spec.cy, 14 * zoom, VISITOR, spec.tall);
    }
    for (const thing of park.state.things) {
      if (thing.opens > now || (thing.until ?? 1201) <= now) continue;
      const [x, y] = xyOf(thing.tile);
      diamond(x + 0.1, y + 0.1, 0.8, 0.8, STALL);
      dot(x + 0.5, y + 0.5, 6 * zoom, STALL, 1);
    }
  }

  function crowd(t, zoom) {
    const count = plan?.count ?? 0;
    for (let n = 0; n < count; n++) {
      if (!plan.where(n, t, where)) continue;
      dot(where.x, where.y, (n === followed ? 12 : 8) * zoom + 2, where.mood ? TROUBLE : VISITOR);
    }
  }

  function outline() {
    if (!ghost || 'line' in ghost) return;
    const spec = RIDES[ghost.kind];
    diamond(ghost.x, ghost.y, spec?.w ?? 1, spec?.h ?? 2, ghost.fits ? GHOST_FITS : GHOST_FULL);
  }

  const view = /** @type {import('../../contracts.js').ParkView} */ ({
    async setPark(next) {
      park = next;
    },
    changed() {},
    show(next) {
      plan = next;
    },
    draw(t, camera) {
      if (!park) return;
      now = t;
      const [width, height] = fit();
      painter.frame(camera, /** @type {any} */ (null), 0);
      ctx.fillStyle = GROUND[0];
      ctx.fillRect(0, 0, width, height);
      land();
      standing(camera.zoom);
      outline();
      crowd(t, camera.zoom);
    },
    ghost(what) {
      ghost = what;
    },
    hit(sx, sy) {
      const [x, y] = painter.toTile(sx, sy);
      const count = plan?.count ?? 0;
      for (let n = 0; n < count; n++) {
        if (plan.where(n, now, where) && Math.abs(where.x - x) < 0.8 && Math.abs(where.y - y) < 0.8) {
          return { kind: 'visitor', n, x: where.x, y: where.y };
        }
      }
      const ride = park?.state.rides.find((other) => {
        const spec = RIDES[other.kind];
        return x >= other.x && x < other.x + spec.w && y >= other.y && y < other.y + spec.h;
      });
      return ride ? { kind: 'ride', n: ride.id, x, y } : { kind: 'ground', x, y };
    },
    spotOf: (n, t) => (plan?.where(n, t, where) ? [where.x, where.y] : null),
    follow(n) {
      followed = n;
    },
    blow() {},
    picture: () => new Promise((resolve) => canvas.toBlob((blob) => resolve(blob ?? new Blob()), 'image/png')),
    stir() {},
    dispose() {
      canvas.remove();
    },
  });
  return view;
}
