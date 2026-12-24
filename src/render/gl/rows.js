/**
 * @file The rows of colours, on the graphics chip: for what stands and moves (shared/palette.js, paint) and for the land.
 * Row 0 is how things were made. Rows 1 to 5 are the paints a child can choose. A theme adds rows of its own.
 *
 * The alpha of a row of the palette says whether snow lies on what wears it: 255 none, 1 along the top of its outline
 * (what is built, sprite-shaders.js), 2 on whatever looks up enough (what grows, `SNOW` in glsl.js).
 */
import { paletteRow, PAINTS } from '../../shared/palette.js';
import { createTexture } from './device.js';
import { LAND_COLOURS, LAND_NAMES } from './land-colours.js';

export const ROWS = 256;

const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** @param {string[]} colours `#rrggbb` @param {Uint8Array} into @param {number} row @param {number} width of a row */
function writeRow(into, row, width, colours, alpha = 255) {
  colours.forEach((hex, i) => into.set([...channels(hex), alpha], (row * width + i) * 4));
}

/** @param {WebGL2RenderingContext} gl */
export function createColourRows(gl) {
  const palette = new Uint8Array(256 * ROWS * 4);
  const land = new Uint8Array(LAND_NAMES.length * ROWS * 4);
  const plainLand = LAND_NAMES.map((name) => LAND_COLOURS[name]);
  for (let row = 0; row < ROWS; row++) {
    writeRow(palette, row, 256, paletteRow(PAINTS[row] ?? {}));
    writeRow(land, row, LAND_NAMES.length, plainLand);
  }
  let textures = null;

  function send() {
    for (const [texture, data, width] of [[textures.palette, palette, 256], [textures.land, land, LAND_NAMES.length]]) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, /** @type {WebGLTexture} */ (texture));
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, Number(width), ROWS, gl.RGBA, gl.UNSIGNED_BYTE, /** @type {Uint8Array} */ (data));
    }
  }

  function make() {
    textures = { palette: createTexture(gl, 256, ROWS, gl.RGBA8), land: createTexture(gl, LAND_NAMES.length, ROWS, gl.RGBA8) };
    send();
  }

  /** Brings one row over again: a theme or a light that rises changes one row in every frame. */
  function sendRow(texture, data, width, row) {
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, row, width, 1, gl.RGBA, gl.UNSIGNED_BYTE, data.subarray(row * width * 4, (row + 1) * width * 4));
  }

  make();

  return {
    get palette() {
      return textures.palette;
    },
    get land() {
      return textures.land;
    },
    /**
     * Other colours for one row. `palette`: a whole list as `paletteRow` gives it, with `snow` for whether snow lies on it.
     * `land`: some colours of the land by name.
     * @param {number} row 0 to 255 @param {{ palette?: string[], land?: Record<string, string>, snow?: number }} colours
     */
    set(row, colours) {
      if (colours.palette) {
        writeRow(palette, row, 256, colours.palette, colours.snow || 255);
        sendRow(textures.palette, palette, 256, row);
      }
      if (colours.land) {
        writeRow(land, row, LAND_NAMES.length, LAND_NAMES.map((name) => colours.land[name] ?? LAND_COLOURS[name]));
        sendRow(textures.land, land, LAND_NAMES.length, row);
      }
    },
    restore: make,
    bytes: (256 + LAND_NAMES.length) * ROWS * 4,
  };
}
