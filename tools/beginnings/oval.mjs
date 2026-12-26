/**
 * The line of a train as a child draws it round a lake: an oval with flat sides.
 * @param {number} cx @param {number} cy of its middle @param {number} rx @param {number} ry @returns {[number, number][]}
 */
export const oval = (cx, cy, rx, ry) => Array.from({ length: 72 }, (_, i) => {
  const a = (i / 70) * Math.PI * 2;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return [cx + Math.sign(c) * Math.sqrt(Math.abs(c)) * rx, cy + Math.sign(s) * Math.sqrt(Math.abs(s)) * ry];
});
