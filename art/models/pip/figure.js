/**
 * @file Pip's fox comes from pips-engine, at its finest: the bake draws and simplifies from it, and draws its own ink
 * line, so the engine's is left out. His shape is made once and worn by every Pip.
 */
import { createFigure as fox } from 'pips-engine/fox/figure.js';
import { pipGeometry } from 'pips-engine/fox/shape.js';

export { SIZE } from 'pips-engine/fox/shape.js';

let worn = null;

export function createFigure() {
  const figure = fox({ preset: 'high', geometry: (worn ??= pipGeometry('high')) });
  figure.group.remove(figure.group.getObjectByName('pip ink'));
  return figure;
}
