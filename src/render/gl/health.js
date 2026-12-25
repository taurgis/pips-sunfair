/**
 * @file What the painter does when a chip cannot draw the park: which programs it can do without, how it sees that the
 * screen stays empty, and whom it tells (`paintfailed` on the canvas; app/recovery.js shows it to a grown-up).
 */

/** Without these there is no park. Each of the others adds something: without it that part is left out. */
export const NEEDED = ['sprite', 'floor', 'land', 'show'];

/** So many lost contexts within this long: the first of these is drawn the lighter way, the second is told. */
const LOSSES = { lighter: 2, told: 3, within: 120_000 };
/** Drawings in a row that threw, after which somebody is told. */
const THROWN = 30;

/** The name of the graphics chip, for the line that a grown-up can read out. Nothing else of the device. */
export function chipName(gl) {
  const info = gl.getExtension?.('WEBGL_debug_renderer_info');
  return String((info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) || 'unknown chip');
}

/** Whether the screen is one colour from corner to corner. To be asked right after a picture was drawn. */
export function isFlat(gl) {
  const first = new Uint8Array(4);
  const pixel = new Uint8Array(4);
  for (let i = 0; i < 25; i++) {
    const x = Math.floor(((i % 5) + 0.5) * gl.drawingBufferWidth / 5);
    const y = Math.floor((Math.floor(i / 5) + 0.5) * gl.drawingBufferHeight / 5);
    gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, i ? pixel : first);
    if (i && pixel.some((value, k) => value !== first[k])) return false;
  }
  return true;
}

/**
 * @param {WebGL2RenderingContext} gl @param {EventTarget} canvas
 * @param {() => number} [now] milliseconds
 */
export function createHealth(gl, canvas, now = () => performance.now()) {
  /** The programs that the chip would not make. */
  const failed = new Set();
  let told = false;
  let thrown = 0;
  let losses = /** @type {number[]} */ ([]);

  function tell(why) {
    if (told) return;
    told = true;
    const detail = `${why.replace(/\s+/g, ' ').slice(0, 160)} · ${chipName(gl)}`;
    console.warn('The park cannot be drawn:', detail);
    canvas.dispatchEvent(new CustomEvent('paintfailed', { detail }));
  }

  return {
    failed,
    tell,
    /** Whether a program is missing without which there is no park. */
    get dead() {
      return NEEDED.some((name) => failed.has(name));
    },
    /**
     * Makes one program, with a second try. Null when the chip will not have it.
     * @template T @param {string} name @param {() => T} make @returns {T|null}
     */
    build(name, make) {
      let why = '';
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          return make();
        } catch (error) {
          why = String(error?.message ?? error);
        }
        if (gl.isContextLost()) return null;
      }
      failed.add(name);
      console.warn(why);
      if (NEEDED.includes(name)) tell(why);
      return null;
    },
    /** Draws; a drawing that throws again and again leaves the screen empty, so then somebody is told. */
    watch(draw) {
      try {
        draw();
        thrown = 0;
      } catch (error) {
        thrown += 1;
        if (thrown === THROWN) tell(`drawing: ${error?.message ?? error}`);
        throw error;
      }
    },
    /** The context came back. @returns {boolean} whether it is time to draw the lighter way */
    lost() {
      const at = now();
      losses = [...losses.filter((then) => at - then < LOSSES.within), at];
      failed.clear();
      if (losses.length >= LOSSES.told) tell(`the picture was lost ${losses.length} times`);
      return losses.length >= LOSSES.lighter;
    },
  };
}
