/**
 * @file A `.shape.bin` as it is sent (`ShapeHead` in src/contracts/picture.js, docs/architecture.md section 8): the same
 * numbers in another order, which packs far shorter, and a size that is there twice is written once.
 * src/shared/shapes-packed.js puts the order back.
 */
import { readShape } from '../bake/shapes.mjs';

const POINT = 12;

function points(from) {
  const count = from.length / POINT;
  const out = Buffer.alloc(from.length);
  for (let k = 0; k < 3; k++) {
    let last = 0;
    for (let i = 0; i < count; i++) {
      const value = from.readUInt16LE(i * POINT + 2 * k);
      const step = ((value - last) << 16) >> 16;
      const zigzag = ((step << 1) ^ (step >> 15)) & 0xffff;
      out[2 * k * count + i] = zigzag & 255;
      out[(2 * k + 1) * count + i] = zigzag >> 8;
      last = value;
    }
  }
  for (let k = 6; k < POINT; k++) {
    for (let i = 0; i < count; i++) out[k * count + i] = from[i * POINT + k];
  }
  return out;
}

function corners(from) {
  const used = from.length / 2;
  const out = Buffer.alloc(from.length);
  let next = 0;
  for (let i = 0; i < used; i++) {
    const corner = from.readUInt16LE(2 * i);
    const under = (next - corner) & 0xffff;
    out[i] = under & 255;
    out[used + i] = under >> 8;
    if (corner >= next) next = corner + 1;
  }
  return out;
}

/** @param {Buffer} file one `.shape.bin` @returns {Buffer} the same model as 'PSH2', a whole number of fours long */
export function packShape(file) {
  const { head, data } = readShape(file);
  const parts = [];
  let size = 0;
  const written = new Map();
  /** Where these bytes lie, in the order that `order` puts them in; the same bytes of the same kind once. */
  const put = (order, bytes) => {
    const key = `${order.name} ${bytes.toString('latin1')}`;
    let at = written.get(key);
    if (at === undefined) {
      written.set(key, (at = size));
      const pad = (4 - (bytes.length % 4)) % 4;
      parts.push(order(bytes), Buffer.alloc(pad));
      size += bytes.length + pad;
    }
    return at;
  };
  for (const shape of Object.values(head.shapes)) {
    shape.lods = shape.lods.map(([pointsAt, count, cornersAt, used]) => [
      put(points, data.subarray(pointsAt, pointsAt + count * POINT)), count,
      put(corners, data.subarray(cornersAt, cornersAt + used * 2)), used,
    ]);
  }
  const text = JSON.stringify(head);
  const json = Buffer.from(text.padEnd(Math.ceil(text.length / 4) * 4, ' '));
  const start = Buffer.alloc(8);
  start.write('PSH2');
  start.writeUInt32LE(json.length, 4);
  return Buffer.concat([start, json, ...parts]);
}
