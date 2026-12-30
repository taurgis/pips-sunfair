/**
 * @file A shape as it is sent ('PSH2', `ShapeHead` in contracts/picture.js) back into the form that the game reads
 * ('PSH1'), where it lies: both are as long. tools/pack/shapes-packed.mjs makes the sent form. No DOM.
 */

const PLAIN = 0x50534831; // 'PSH1'
const PACKED = 0x50534832; // 'PSH2'
const POINT = 12;

/** `count` points: x, height and y as differences in two columns of bytes each, then six columns of one byte. */
function points(bytes, count) {
  // A copy of its own: `slice` of a Node buffer would not be one.
  const from = new Uint8Array(bytes);
  for (let k = 0; k < 3; k++) {
    let value = 0;
    for (let i = 0; i < count; i++) {
      const zigzag = from[2 * k * count + i] | (from[(2 * k + 1) * count + i] << 8);
      value = (value + ((zigzag >>> 1) ^ -(zigzag & 1))) & 0xffff;
      bytes[i * POINT + 2 * k] = value & 255;
      bytes[i * POINT + 2 * k + 1] = value >>> 8;
    }
  }
  for (let k = 6; k < POINT; k++) {
    for (let i = 0; i < count; i++) bytes[i * POINT + k] = from[k * count + i];
  }
}

/** `used` corners of triangles, each as how far it lies under the next new point. */
function corners(bytes, used) {
  const from = new Uint8Array(bytes);
  let next = 0;
  for (let i = 0; i < used; i++) {
    const corner = (next - (from[i] | (from[used + i] << 8))) & 0xffff;
    if (corner >= next) next = corner + 1;
    bytes[2 * i] = corner & 255;
    bytes[2 * i + 1] = corner >>> 8;
  }
}

/**
 * The file of one model, changed in place and given back. One that is not 'PSH2' is left as it is: a copy that was kept
 * for offline by a version from before.
 * @param {Uint8Array} file
 */
export function unpackShape(file) {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  if (view.getUint32(0, false) !== PACKED) return file;
  const length = view.getUint32(4, true);
  const head = JSON.parse(new TextDecoder().decode(file.subarray(8, 8 + length)));
  const data = file.subarray(8 + length);
  // Two sizes may share their points or their corners: each is put back once.
  const ofPoints = new Map(), ofCorners = new Map();
  for (const { lods } of Object.values(head.shapes)) {
    for (const [pointsAt, count, cornersAt, used] of lods) {
      if (count) ofPoints.set(pointsAt, count);
      if (used) ofCorners.set(cornersAt, used);
    }
  }
  for (const [at, count] of ofPoints) points(data.subarray(at, at + count * POINT), count);
  for (const [at, used] of ofCorners) corners(data.subarray(at, at + used * 2), used);
  view.setUint32(0, PLAIN, false);
  return file;
}
