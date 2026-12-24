/** Reads a `.shape.bin` of the bake in the browser (tools/bake/shapes.mjs writes them). No DOM. */

/** A point is 12 bytes: x, y, z in 2000ths of a tile, its part, its colour number, its normal, and whether it is a lamp. */
export const POINT = 12;

/** Every shape of the file by its name, each with its middle and its three sizes (points, and the corners of its triangles). */
export function readShapes(buffer) {
  const bytes = new Uint8Array(buffer);
  if (String.fromCharCode(...bytes.subarray(0, 4)) !== 'PSH1') throw new Error('not a shape');
  const length = new DataView(buffer).getUint32(4, true);
  const head = JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + length)));
  const start = 8 + length;
  const size = ([pointsAt, pointCount, cornersAt, cornerCount]) => ({
    points: bytes.subarray(start + pointsAt, start + pointsAt + pointCount * POINT),
    corners: new Uint16Array(buffer.slice(start + cornersAt, start + cornersAt + cornerCount * 2)),
  });
  return Object.fromEntries(Object.entries(head.shapes).map(([key, shape]) => [key, { centre: shape.centre, lods: shape.lods.map(size) }]));
}
