/** Writes a picture without alpha as PNG and as lossless WebP, byte for byte what was asked. Used by the build only. */
import { crc32, deflateSync } from 'node:zlib';

export function png(width, height, valueAt) {
  const raw = Buffer.alloc(height * (width * 3 + 1));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      for (let c = 0; c < 3; c++) raw[y * (width * 3 + 1) + 1 + x * 3 + c] = valueAt(x, y, c);
    }
  }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2, 0, 0, 0], 8); // eight bits, RGB
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([signature, chunk('IHDR', header), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

/** The simplest lossless WebP there is: no transforms, every value written in eight bits (the WebP lossless bitstream specification). */
export function webp(width, height, valueAt) {
  const bytes = [];
  let held = 0, bits = 0;
  const put = (value, count) => {
    for (let i = 0; i < count; i++) {
      held |= ((value >> i) & 1) << bits;
      if (++bits === 8) {
        bytes.push(held);
        held = 0;
        bits = 0;
      }
    }
  };
  put(0x2f, 8);
  put(width - 1, 14);
  put(height - 1, 14);
  put(0, 1 + 3); // no alpha, version 0
  put(0, 3); // no transform, no colour cache, one set of codes
  /** A code in which the first 256 symbols all take eight bits. */
  const eightBits = (size) => {
    put(0, 1);
    put(12 - 4, 4);
    // The lengths that occur are 0 and 8: in the order of the specification they are the third and the twelfth.
    for (let i = 0; i < 12; i++) put(i === 2 || i === 11 ? 1 : 0, 3);
    put(0, 1);
    for (let symbol = 0; symbol < size; symbol++) put(symbol < 256 ? 1 : 0, 1);
  };
  /** A code with one symbol, which then takes no bits at all. */
  const only = (symbol) => {
    put(1, 1);
    put(0, 1);
    put(1, 1);
    put(symbol, 8);
  };
  eightBits(256 + 24); // green
  eightBits(256); // red
  eightBits(256); // blue
  only(255); // alpha
  only(0); // distances, never used
  const code = (value) => {
    for (let i = 7; i >= 0; i--) put((value >> i) & 1, 1);
  };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      code(valueAt(x, y, 1));
      code(valueAt(x, y, 0));
      code(valueAt(x, y, 2));
    }
  }
  if (bits) bytes.push(held);
  const data = Buffer.from(bytes);
  const out = Buffer.alloc(20 + data.length + (data.length % 2));
  out.write('RIFF', 0, 'latin1');
  out.writeUInt32LE(out.length - 8, 4);
  out.write('WEBPVP8L', 8, 'latin1');
  out.writeUInt32LE(data.length, 16);
  data.copy(out, 20);
  return out;
}
