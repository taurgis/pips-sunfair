/**
 * @file The rails and lights of the tracks, brought to the graphics chip. Their rods are made round first (rods.js): in
 * slices while there is still time, before the ride, and at once when a track changes during it.
 */
import { roundRods, roundRodsSlowly } from './rods.js';

/** Numbers of a corner: place, offset, colour, the way it faces. */
export const LINE = 12;
/** And how they lie in the buffer. @type {[number, number, number][]} */
export const CORNERS = [[0, 3, 0], [1, 3, 3], [2, 3, 6], [3, 3, 9]];

/**
 * @param {WebGL2RenderingContext} gl @param {ReturnType<typeof import('./buffers.js').createBuffers>} buffers
 */
export function createLines(gl, buffers) {
  /** name → its buffer */
  const list = new Map();
  /** The rods of the park's triangles, made round before they are asked for. */
  const rounded = new WeakMap();

  return {
    list,
    /**
     * @param {import('./record.js').Recorder} recorder @param {() => Promise<unknown>} next
     */
    async ready(recorder, next) {
      for (const data of [...recorder.lines.values()]) if (!rounded.has(data)) rounded.set(data, await roundRodsSlowly(data, next));
    },
    /** Takes over what changed since the last frame. @param {import('./record.js').Recorder} recorder */
    take(recorder) {
      for (const name of recorder.newLines) {
        const before = list.get(name);
        if (before) buffers.free(before);
        list.delete(name);
        const given = recorder.lines.get(name);
        if (!given) continue;
        const data = rounded.get(given) ?? roundRods(given);
        const made = buffers.buffer(LINE, CORNERS, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, made.buffer);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        list.set(name, { ...made, corners: data.length / LINE, bytes: data.byteLength });
      }
      recorder.newLines.clear();
    },
    get bytes() {
      let sum = 0;
      for (const entry of list.values()) sum += entry.bytes;
      return sum;
    },
    free() {
      for (const made of list.values()) buffers.free(made);
      list.clear();
    },
  };
}
