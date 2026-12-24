/** Pictures and time. Safari rounds its clock to a millisecond, so everything short is timed over many pictures at once. */

export const nextFrame = () => new Promise((done) => requestAnimationFrame(done));
export const wait = async (ms) => {
  const until = performance.now() + ms;
  while (performance.now() < until) await nextFrame();
};

/** The value that a part `q` (0 to 1) of the list stays under. */
export function quantile(list, q) {
  if (!list.length) return 0;
  const sorted = [...list].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
}

export const ms = (value) => `${value < 10 ? value.toFixed(1) : Math.round(value)} ms`;

/** Waits until the graphics chip is done with everything, by reading one pixel of the screen. */
const pixel = new Uint8Array(4);
export function finish(gl) {
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
}

/** Pictures as fast as the screen asks: how many a second, the longest gap, and our own work for one. */
export async function paced(count, draw) {
  await nextFrame();
  let last = await nextFrame(), work = 0, longest = 0;
  const first = last;
  for (let i = 0; i < count; i++) {
    const before = performance.now();
    draw(i);
    work += performance.now() - before;
    const now = await nextFrame();
    longest = Math.max(longest, now - last);
    last = now;
  }
  return { fps: (count * 1000) / (last - first), longest, work: work / count };
}

/**
 * The time of one picture with the chip's part: `batches` times `size` pictures one straight after the other, each followed by a read of one
 * pixel. Gives the middle batch, for one picture.
 */
export async function withChip(gl, draw, { batches = 3, size = 10 } = {}) {
  const times = [];
  for (let i = 0; i < 3; i++) draw();
  finish(gl);
  for (let b = 0; b < batches; b++) {
    await nextFrame();
    const before = performance.now();
    for (let i = 0; i < size; i++) {
      draw();
      finish(gl);
    }
    times.push((performance.now() - before) / size);
  }
  return quantile(times, 0.5);
}
