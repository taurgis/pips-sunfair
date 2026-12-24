/** @file Foxgloves: tall spikes hung with bells on the side of the light, broad leaves at the foot. */
import { cone, group, mesh, rod } from '../../kit/index.js';
import { TAU, dot, jitter, seeded } from './leaf.js';

/** A stem with bells from half way up, smaller towards the tip. */
function spike(x, z, tall, [bell, inner], rnd) {
  const bells = Array.from({ length: 8 }, (_, i) => {
    const t = i / 8;
    const a = TAU / 8 + (i % 3 - 1) * 0.9 + jitter(rnd, 0.2);
    const size = 0.075 - 0.042 * t;
    const y = tall * (0.45 + 0.55 * t);
    const at = [x + Math.sin(a) * size, y, z + Math.cos(a) * size];
    const flower = cone(size * 0.82, size * 1.6, bell, [0, 0, 0], 8);
    flower.rotateX(-0.45).rotateY(a).translate(...at);
    return [flower, dot([at[0] + Math.sin(a) * size * 0.3, y - size * 0.75, at[2] + Math.cos(a) * size * 0.3], [size * 0.42, size * 0.2, size * 0.42], inner)];
  }).flat();
  return [rod([[x, 0, z], [x, tall * 0.5, z], [x, tall, z]], 0.018, '#4d9a3f', 5), dot([x, tall + 0.02, z], [0.022, 0.05, 0.022], '#8bc46a'), ...bells];
}

function make() {
  const rnd = seeded(3);
  return group(
    mesh([
      ...spike(-0.04, -0.12, 1.04, ['#ff7a9d', '#ffd9e4'], rnd),
      ...spike(0.19, 0.03, 0.78, ['#c79bf0', '#fff8ea'], rnd),
      ...spike(-0.19, 0.1, 0.68, ['#fff8ea', '#ffc3d0'], rnd),
      ...Array.from({ length: 11 }, (_, i) => {
        const a = (i / 11) * TAU;
        return dot([Math.sin(a) * 0.2, 0.09, Math.cos(a) * 0.2], [0.07, 0.025, 0.16], i % 2 ? '#5fa84c' : '#4d9a3f', [-0.4, a, 0]);
      }),
    ]),
  );
}

export default {
  name: 'foxglove',
  set: 'common',
  frames: { e: make },
};
