/**
 * @file The model turned a quarter at a time, drawn by the bake itself, with its points for decoration and hats drawn
 * over it: a plain ball for a point, a string along a rim.
 */
import * as THREE from 'three';
import { picture, project } from '../bake/picture.mjs';
import { hangOf, headOf } from '../bake/points.mjs';
import { takeApart } from '../bake/triangles.mjs';
import { depthByte, screenX, screenY, SIZES } from '../bake/view.mjs';
import { canvasOf } from './paint.js';

function turned(object, quarters) {
  const outer = new THREE.Group();
  outer.add(object);
  outer.rotation.y = (quarters * Math.PI) / 2;
  return outer;
}

/** Dots and strings over a picture. What lies behind the model is faint. */
function mark(canvas, shot, level, mesh) {
  const z = SIZES[level];
  const context = canvas.getContext('2d');
  const place = ([x, y, height]) => [screenX(x, y) * z + shot.ax, screenY(x, height, y) * z + shot.ay];
  const hidden = (point) => {
    const [px, py] = place(point).map(Math.round);
    const i = (py * shot.width + px) * 3;
    return shot.data[i] > 0 && shot.data[i + 2] > depthByte(point[0], point[1]) + 3;
  };
  const dot = (point, colour, radius) => {
    context.globalAlpha = hidden(point) ? 0.25 : 1;
    context.fillStyle = colour;
    context.beginPath();
    context.arc(...place(point), radius, 0, Math.PI * 2);
    context.fill();
  };
  const hang = hangOf(mesh.markers) ?? {};
  for (const row of hang.rim ?? []) {
    context.globalAlpha = 0.9;
    context.strokeStyle = '#111';
    context.lineWidth = 1;
    context.beginPath();
    row.forEach((point, i) => context[i ? 'lineTo' : 'moveTo'](...place(point)));
    context.stroke();
    for (const point of row) dot(point, '#fff', 2);
  }
  for (const point of hang.top ?? []) dot(point, '#ff2020', 4);
  for (const point of hang.post ?? []) dot(point, '#2060ff', 3);
  for (const point of hang.front ?? []) dot(point, '#ffd000', 3);
  for (const point of hang.foot ?? []) dot(point, '#00c040', 3);
  const head = headOf(mesh.markers);
  if (head) dot(head, '#ff00ff', 4);
}

/** The four sides of one frame, as canvases. */
export function sides(model, frame, options) {
  return [0, 1, 2, 3].map((quarters) => {
    const mesh = takeApart(turned(model.frames[frame](), quarters));
    const shot = picture(mesh, project(mesh), 0, { sketch: model.sketch });
    const at = (x, y) => shot.data.subarray((y * shot.width + x) * 3, (y * shot.width + x) * 3 + 3);
    const canvas = canvasOf(shot.width, shot.height, at, options);
    if (options.points) mark(canvas, shot, 0, mesh);
    return canvas;
  });
}
