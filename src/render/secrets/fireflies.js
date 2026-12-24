/**
 * @file Fireflies on the screen: at dusk, among green where few lamps stand. A real one (Photinus) is dark most of the
 * time and every six seconds or so lights up while it dips and sweeps up again, so that its light draws a J.
 */
import { N } from '../../shared/iso.js';
import { firefliesOf } from './when.js';

const MANY = 12;
/** Numbers of one speck in `painter.frame`'s sparks. */
const SPECK = 8;
/** Green-yellow. */
const LIGHT = [0.78, 1, 0.36];
/** Seconds that a flash lasts. */
const FLASH = 0.9;

/** A number from 0 to 1 that each firefly keeps. */
const own = (i, k) => (((i * 73 + k * 151 + 37) * 2654435761) % 4294967296) / 4294967296;

export function createFireflies() {
  const data = new Float32Array(MANY * 2 * SPECK);
  let count = 0;
  let together = data;

  function speck(x, height, y, size, much) {
    data.set([x, height, y, size, LIGHT[0], LIGHT[1], LIGHT[2], much], count++ * SPECK);
  }

  return {
    /** @returns {boolean} whether there are any */
    put(park, day, t, seconds, calm) {
      count = 0;
      const found = firefliesOf(park, day);
      if (!found || t < found.from) return false;
      /* They come one after the other. */
      const many = Math.min(MANY, 2 + Math.floor((t - found.from) / 5));
      for (let i = 0; i < many; i++) {
        const home = found.green[i % found.green.length].tile;
        const x = (home % N) + 0.5 + (own(i, 1) - 0.5) * 1.8 + Math.sin(seconds * 0.31 + i * 2.1) * 0.3 + Math.sin(seconds * 0.83 + i) * 0.1;
        const y = Math.floor(home / N) + 0.5 + (own(i, 2) - 0.5) * 1.8 + Math.cos(seconds * 0.27 + i * 1.3) * 0.3 + Math.sin(seconds * 0.71 + i) * 0.1;
        let height = 0.45 + own(i, 3) * 0.55 + Math.sin(seconds * 0.9 + i * 1.7) * 0.06;
        let much = 0.55 + 0.35 * Math.sin(seconds * 0.8 + i * 2.4);
        if (!calm) {
          const k = ((seconds + own(i, 4) * 9) % (5 + own(i, 5) * 2.5)) / FLASH;
          much = k < 1 ? Math.min(1, Math.sin(Math.PI * k) * 1.5) : 0;
          /* Down a little, and up: the J. */
          if (k < 1) height += -0.14 * Math.sin(Math.PI * Math.min(1, k * 1.6)) + 0.34 * k * k;
        }
        /* Dark, it is still a small speck to follow. */
        speck(x, height, y, much > 0.05 ? 3 + much * 2 : 2, Math.max(0.22, much));
        if (much > 0.05) speck(x, height, y, -30, much * 0.5);
      }
      return true;
    },
    /** The sparks of others with those of the fireflies behind them. @param {Float32Array|undefined} others */
    sparks(others) {
      if (!count) return others;
      const mine = count * SPECK;
      const theirs = others?.length ?? 0;
      if (together.length !== theirs + mine) together = new Float32Array(theirs + mine);
      if (others) together.set(others);
      together.set(data.subarray(0, mine), theirs);
      return together;
    },
  };
}
