/**
 * The table of docs/rides/coaster.md, measured again on the samples of a track, apart from the checks that the
 * planner makes itself. Gives the lines of the table that a track breaks.
 */
const degrees = (slope) => Math.atan(slope) * 180 / Math.PI;

function circle(ax, ay, bx, by, cx, cy) {
  const twice = Math.abs((bx - ax) * (cy - ay) - (by - ay) * (cx - ax));
  if (twice < 1e-9) return Infinity;
  return Math.hypot(bx - ax, by - ay) * Math.hypot(cx - bx, cy - by) * Math.hypot(ax - cx, ay - cy) / (2 * twice);
}

function shape(track, faults) {
  const { n, step, x, y, h, bank, lift, brakes } = track;
  for (let i = 0; i < n; i++) {
    const s = i * step;
    const j = (i + 1) % n;
    const flat = Math.hypot(x[j] - x[i], y[j] - y[i]) || 1e-9;
    const slope = degrees((h[j] - h[i]) / flat);
    if (Math.abs(slope) > 41) faults.add('a slope steeper than 40 degrees');
    if (s > lift.from + 1.5 && s < lift.to - 2 && Math.abs(slope - 28) > 3) faults.add('the lift is not even');
    if (s <= lift.from - 0.6 && Math.abs(h[i] - h[0]) > 0.03) faults.add('the station is not level');
    if (s >= brakes.from && Math.abs(h[i] - h[0]) > 0.03) faults.add('the brakes are not level');
    const a = (i - 4 + n) % n;
    const b = (i + 4) % n;
    const radius = circle(x[a], y[a], x[i], y[i], x[b], y[b]);
    if (radius < (h[i] > 3.2 ? 1.85 : 1.4)) faults.add('a bend too tight');
    const lean = Math.atan(bank[i]) * 180 / Math.PI;
    if (Math.abs(lean) > 40.5) faults.add('more lean than 40 degrees');
    if (Math.abs(lean - Math.atan(bank[j]) * 180 / Math.PI) / step > 15) faults.add('rolls faster than 15 degrees a tile');
  }
}

function itself(track, faults) {
  const { n, step, x, y, h } = track;
  for (let i = 0; i < n; i += 2) {
    for (let j = i + 2; j < n; j += 1) {
      const along = Math.min(j - i, n - (j - i)) * step;
      if (along < 4 || Math.hypot(x[i] - x[j], y[i] - y[j]) > 0.5) continue;
      if (Math.abs(h[i] - h[j]) < 1.35) faults.add('track too close above track');
    }
  }
}

function ground(track, site, faults) {
  const { n, x, y, h } = track;
  for (let i = 0; i < n; i++) {
    const tx = Math.floor(x[i]);
    const ty = Math.floor(y[i]);
    if (!site.open(tx, ty)) faults.add('over the sea or under clouds');
    if (site.walk(tx, ty) && h[i] < 1.4) faults.add('too low over a path');
    for (const box of site.solid) {
      if (Math.abs(x[i] - box.x) < box.w + 0.5 && Math.abs(y[i] - box.y) < box.h + 0.5 && h[i] < box.top + 0.25) {
        faults.add('through something that stands there');
      }
    }
  }
}

export function broken(track, site) {
  const faults = new Set();
  shape(track, faults);
  itself(track, faults);
  ground(track, site, faults);
  if (track.stalls) faults.add('the train nearly stops');
  if (track.hills.some((hill, i) => i && hill.height > track.hills[i - 1].height + 0.02)) faults.add('a later hill higher than an earlier one');
  return [...faults];
}
