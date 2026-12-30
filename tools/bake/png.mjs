/** @file PNG, as far as the pictures need it: 8 bits, grey or three channels, no interlacing. */
import { deflateSync, inflateSync } from 'node:zlib';

const TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc(bytes) {
  let c = 0xffffffff;
  for (const b of bytes) c = TABLE[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

const paeth = (a, b, c) => {
  const p = a + b - c;
  const da = Math.abs(p - a), db = Math.abs(p - b), dc = Math.abs(p - c);
  return da <= db && da <= dc ? a : db <= dc ? b : c;
};
const FILTERS = [() => 0, (a) => a, (a, b) => b, (a, b) => (a + b) >> 1, paeth];

/**
 * The rows of a page, each with the number of its filter in front.
 * @param {number} [every] one filter for every row; without it the one that looks best for each row
 */
function filtered(data, width, height, channels, every) {
  const stride = width * channels;
  const out = Buffer.alloc((stride + 1) * height);
  const rows = FILTERS.map(() => Buffer.alloc(stride));
  for (let y = 0; y < height; y++) {
    let best = 0, lowest = Infinity;
    FILTERS.forEach((guess, f) => {
      if (every !== undefined && f !== every) return;
      let cost = 0;
      for (let x = 0; x < stride; x++) {
        const i = y * stride + x;
        const a = x >= channels ? data[i - channels] : 0;
        const b = y ? data[i - stride] : 0;
        const c = y && x >= channels ? data[i - stride - channels] : 0;
        const value = (data[i] - guess(a, b, c)) & 255;
        rows[f][x] = value;
        cost += value < 128 ? value : 256 - value;
      }
      if (cost < lowest) [best, lowest] = [f, cost];
    });
    out[y * (stride + 1)] = best;
    rows[best].copy(out, y * (stride + 1) + 1);
  }
  return out;
}

/**
 * The rows with the filter that packs shortest. Pictures in pixels have flat fields and hard edges, so one filter for
 * the whole page often beats the best guess row by row: none, left or above. A quick pass tells which.
 */
function shortest(data, width, height, channels) {
  let rows = null, length = Infinity;
  for (const every of [0, 1, 2]) {
    const tried = filtered(data, width, height, channels, every);
    const quick = deflateSync(tried, { level: 4 }).length;
    if (quick < length) [rows, length] = [tried, quick];
  }
  return rows;
}

/** @param {boolean} [small] choose one filter for the page, for pages that are downloaded: not a pixel is other */
export function encode(data, width, height, channels = 3, small = false) {
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head.set([8, channels === 1 ? 0 : 2, 0, 0, 0], 8);
  const rows = small ? shortest(data, width, height, channels) : filtered(data, width, height, channels);
  const body = deflateSync(rows, { level: 9, memLevel: 9 });
  const magic = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([magic, chunk('IHDR', head), chunk('IDAT', body), chunk('IEND', Buffer.alloc(0))]);
}

/** Reads what `encode` wrote. */
export function decode(bytes) {
  let at = 8, width = 0, height = 0, channels = 3;
  const parts = [];
  while (at < bytes.length) {
    const length = bytes.readUInt32BE(at);
    const type = bytes.toString('ascii', at + 4, at + 8);
    const data = bytes.subarray(at + 8, at + 8 + length);
    if (type === 'IHDR') [width, height, channels] = [data.readUInt32BE(0), data.readUInt32BE(4), data[9] === 0 ? 1 : 3];
    if (type === 'IDAT') parts.push(data);
    at += 12 + length;
  }
  const raw = inflateSync(Buffer.concat(parts));
  const stride = width * channels;
  const data = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    const guess = FILTERS[raw[y * (stride + 1)]];
    for (let x = 0; x < stride; x++) {
      const i = y * stride + x;
      const a = x >= channels ? data[i - channels] : 0;
      const b = y ? data[i - stride] : 0;
      const c = y && x >= channels ? data[i - stride - channels] : 0;
      data[i] = (raw[y * (stride + 1) + 1 + x] + guess(a, b, c)) & 255;
    }
  }
  return { width, height, channels, data };
}
