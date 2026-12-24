/**
 * The pictures of the sketch in the format of docs/architecture.md section 4: one picture of three channels. Red is the number of a colour,
 * green how it takes light, blue how far to the front it is. The same rules as docs/reference/park/tools/index-colours.py.
 */
export const INK = 1, LAMP = 0, FIRST_NORMAL = 3, STEPS = 15;

/** The light code of one pixel of the sketch's second picture. */
export function codeOf(r, g) {
  if (r === 128 && g === 128) return INK;
  if (r + g < 3) return LAMP;
  const step = (v) => Math.min(14, Math.max(0, Math.round((v / 255) * 14)));
  return FIRST_NORMAL + step(r) * STEPS + step(g);
}

/** The 255 most used colours; number 0 means nothing there. */
export function paletteOf(park) {
  const used = new Map();
  for (let i = 0; i < park.length; i += 4) {
    if (park[i + 3] < 128) continue;
    const key = (park[i] << 16) | (park[i + 1] << 8) | park[i + 2];
    used.set(key, (used.get(key) ?? 0) + 1);
  }
  const colours = [...used].sort((a, b) => b[1] - a[1]).slice(0, 255).map(([key]) => [key >> 16, (key >> 8) & 255, key & 255]);
  return { colours, used: used.size };
}

/** park, face: RGBA bytes of the same size. */
export function convert(park, face) {
  const { colours, used } = paletteOf(park);
  const palette = new Uint8Array(256 * 4);
  colours.forEach((c, i) => palette.set([c[0], c[1], c[2], 255], (i + 1) * 4));
  const nearest = new Map();
  const numberOf = (r, g, b) => {
    const key = (r << 16) | (g << 8) | b;
    let found = nearest.get(key);
    if (found === undefined) {
      let best = Infinity;
      colours.forEach((c, i) => {
        const d = (c[0] - r) ** 2 + (c[1] - g) ** 2 + (c[2] - b) ** 2;
        if (d < best) {
          best = d;
          found = i + 1;
        }
      });
      nearest.set(key, found);
    }
    return found;
  };
  const data = new Uint8Array((park.length / 4) * 3);
  let wrong = 0, solid = 0;
  for (let i = 0, o = 0; i < park.length; i += 4, o += 3) {
    if (park[i + 3] < 128) continue;
    const n = numberOf(park[i], park[i + 1], park[i + 2]);
    data[o] = n;
    data[o + 1] = codeOf(face[i], face[i + 1]);
    data[o + 2] = face[i + 2];
    wrong += Math.max(...[0, 1, 2].map((c) => Math.abs(palette[n * 4 + c] - park[i + c])));
    solid++;
  }
  return { data, palette, colours: used, meanError: solid ? wrong / solid : 0 };
}
