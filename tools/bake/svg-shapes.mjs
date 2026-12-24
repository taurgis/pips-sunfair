/** @file Reads the small part of SVG that the flat drawings use: g, path and circle, and makes polylines of them. */

const NUMBER = /-?(?:\d*\.\d+|\d+)(?:e-?\d+)?/g;
const STEPS = 12;

const attributes = (text) => Object.fromEntries([...text.matchAll(/([a-z-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));

function cubic(out, [x0, y0], a, b, [x1, y1]) {
  for (let i = 1; i <= STEPS; i++) {
    const t = i / STEPS, u = 1 - t;
    const k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
    out.push([k[0] * x0 + k[1] * a[0] + k[2] * b[0] + k[3] * x1, k[0] * y0 + k[1] * a[1] + k[2] * b[1] + k[3] * y1]);
  }
}

/** The arc of SVG, from its two ends and radius (the SVG specification, appendix F.6). */
function arc(out, [x0, y0], [rx, ry, turn, large, sweep], [x1, y1]) {
  const f = (turn * Math.PI) / 180, cos = Math.cos(f), sin = Math.sin(f);
  const px = (cos * (x0 - x1) + sin * (y0 - y1)) / 2, py = (-sin * (x0 - x1) + cos * (y0 - y1)) / 2;
  let a = Math.abs(rx), b = Math.abs(ry);
  const big = Math.sqrt(Math.max(1, (px / a) ** 2 + (py / b) ** 2));
  [a, b] = [a * big, b * big];
  const under = (a * py) ** 2 + (b * px) ** 2;
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, ((a * b) ** 2 - under) / under || 0));
  const cx = (k * a * py) / b, cy = (-k * b * px) / a;
  const mx = cos * cx - sin * cy + (x0 + x1) / 2, my = sin * cx + cos * cy + (y0 + y1) / 2;
  const from = Math.atan2((py - cy) / b, (px - cx) / a);
  let span = Math.atan2((-py - cy) / b, (-px - cx) / a) - from;
  if (sweep && span < 0) span += 2 * Math.PI;
  if (!sweep && span > 0) span -= 2 * Math.PI;
  for (let i = 1; i <= STEPS * 2; i++) {
    const t = from + (span * i) / (STEPS * 2);
    out.push([mx + a * Math.cos(t) * cos - b * Math.sin(t) * sin, my + a * Math.cos(t) * sin + b * Math.sin(t) * cos]);
  }
}

const COUNTS = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, a: 7, z: 0 };

/** @returns lines of points, each closed or not */
function pathLines(d) {
  const lines = [];
  let line = null, at = [0, 0], control = null;
  for (const [, letter, rest] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const kind = letter.toLowerCase();
    if (!(kind in COUNTS)) throw new Error(`path command ${letter} is not read`);
    const numbers = (rest.match(NUMBER) ?? []).map(Number);
    if (kind === 'z') {
      if (line) line.closed = true;
      at = line?.points[0] ?? at;
      line = null;
      continue;
    }
    for (let i = 0; i < numbers.length; i += COUNTS[kind]) {
      const n = numbers.slice(i, i + COUNTS[kind]);
      const rel = letter === kind ? at : [0, 0];
      const to = kind === 'h' ? [rel[0] + n[0], at[1]] : kind === 'v' ? [at[0], rel[1] + n[0]] : [rel[0] + n.at(-2), rel[1] + n.at(-1)];
      if (kind === 'm' && i === 0) {
        line = { points: [to], closed: false };
        lines.push(line);
      } else {
        if (!line) lines.push((line = { points: [at], closed: false }));
        const mirrored = control ? [2 * at[0] - control[0], 2 * at[1] - control[1]] : at;
        if (kind === 'c') cubic(line.points, at, [rel[0] + n[0], rel[1] + n[1]], [rel[0] + n[2], rel[1] + n[3]], to);
        else if (kind === 's') cubic(line.points, at, mirrored, [rel[0] + n[0], rel[1] + n[1]], to);
        else if (kind === 'a') arc(line.points, at, n, to);
        else line.points.push(to);
      }
      control = kind === 'c' ? [rel[0] + n[2], rel[1] + n[3]] : kind === 's' ? [rel[0] + n[0], rel[1] + n[1]] : null;
      at = to;
    }
  }
  return lines;
}

const circleLines = ({ cx = 0, cy = 0, r }) => [
  {
    closed: true,
    points: Array.from({ length: 32 }, (_, i) => {
      const a = (i / 32) * Math.PI * 2;
      return [Number(cx) + Math.cos(a) * Number(r), Number(cy) + Math.sin(a) * Number(r)];
    }),
  },
];

/** `translate(a b)` and `scale(s)`, as a move and a size. */
function moved(transform, [dx, dy, s]) {
  if (!transform) return [dx, dy, s];
  const [tx = 0, ty = 0] = (/translate\(([^)]*)\)/.exec(transform)?.[1].match(NUMBER) ?? []).map(Number);
  const size = Number(/scale\(([^)]*)\)/.exec(transform)?.[1] ?? 1);
  return [dx + tx * s, dy + ty * s, s * size];
}

/** @returns what to draw, from the bottom up: lines in the measures of the whole drawing, fill, stroke and its width */
export function shapesOf(svg) {
  const stack = [{ fill: 'none', stroke: 'none', width: 1, place: [0, 0, 1] }];
  const out = [];
  for (const [, closing, tag, text] of svg.matchAll(/<(\/?)([a-z]+)([^>]*?)\/?>/g)) {
    if (closing) {
      if (tag === 'g') stack.pop();
      continue;
    }
    const a = attributes(text);
    const top = stack.at(-1);
    const style = {
      fill: a.fill ?? top.fill,
      stroke: a.stroke ?? top.stroke,
      width: a['stroke-width'] ? Number(a['stroke-width']) : top.width,
      place: moved(a.transform, top.place),
    };
    if (tag === 'g') stack.push(style);
    else {
      const [dx, dy, s] = style.place;
      const lines = (tag === 'circle' ? circleLines(a) : pathLines(a.d)).map(({ points, closed }) => ({
        closed,
        points: points.map(([x, y]) => [dx + x * s, dy + y * s]),
      }));
      out.push({ lines, fill: style.fill, stroke: style.stroke, width: style.width * s });
    }
  }
  return out;
}
