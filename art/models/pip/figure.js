/**
 * @file Pip's fox comes from pips-engine, at its finest: the bake draws and simplifies from it, and draws its own ink
 * line, so the engine's is left out. His shape is made once and worn by every Pip; his face is painted into it for the
 * face that he pulls (face.js). Seen far off, in the park of a ride, the engine's lighter shape does.
 */
import { createFigure as fox } from 'pips-engine/fox/figure.js';
import { pipGeometry } from 'pips-engine/fox/shape.js';
import { PAINT, paintedFace } from './face.js';

export { SIZE } from 'pips-engine/fox/shape.js';

/** His shape at each detail that is used, made once. */
const worn = new Map();
const shapeAt = (preset) => worn.get(preset) ?? worn.set(preset, pipGeometry(preset)).get(preset);
/** His shape with each face painted on, made once. */
const faces = new Map();

export function createFigure() {
  const figure = fox({ preset: 'high', geometry: shapeAt('high') });
  figure.group.remove(figure.group.getObjectByName('pip ink'));
  const { skin } = figure;
  return {
    ...figure,
    /** Brings him to a posture and a face, and paints that face on him. @param {keyof typeof PAINT} [how] */
    apply(sheet, face, how = 'picture') {
      figure.apply(sheet, face);
      // What the engine's material would paint with: its second material holds it.
      const { uLid, uMouth } = /** @type {any} */ (skin.material)[1].userData.uniforms;
      const key = JSON.stringify([how, uLid.value, uMouth.value], (_, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v));
      const shape = shapeAt(how === 'far' ? 'balanced' : 'high');
      if (!faces.has(key)) faces.set(key, paintedFace(shape, skin.skeleton.bones, uLid.value, uMouth.value, PAINT[how]));
      skin.geometry = faces.get(key);
    },
  };
}
