/** Reads a `.shape.bin` of the bake in the browser (tools/bake/shapes.mjs writes them). No DOM. */

/** A point is 12 bytes: x, y, z in 2000ths of a tile, its part, its colour number, its normal, and whether it is a lamp. */
export const POINT = 12;

/** The finest size of the first shape in the file: its points, its corners, and the middle round which it turns. */
export function readShape(buffer) {
  const bytes = new Uint8Array(buffer);
  if (String.fromCharCode(...bytes.subarray(0, 4)) !== 'PSH1') throw new Error('not a shape');
  const length = new DataView(buffer).getUint32(4, true);
  const head = JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + length)));
  const shape = Object.values(head.shapes)[0];
  const [pointsAt, pointCount, cornersAt, cornerCount] = shape.lods[0];
  const start = 8 + length;
  return {
    name: head.name,
    centre: shape.centre,
    points: bytes.subarray(start + pointsAt, start + pointsAt + pointCount * POINT),
    corners: new Uint16Array(buffer.slice(start + cornersAt, start + cornersAt + cornerCount * 2)),
  };
}
