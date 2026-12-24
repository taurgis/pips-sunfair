/** What the halo takes from the text of the two sketches. */

/** The lines of the sketch's enlarging after which the halo comes. */
export const AFTER = 'r += r * g * 2.3 * uNight * (1.0 - c.a) + g * 0.10 * uNight;';
/** The two programs of the halo and its lines in the enlarging, cut out of the text of the themes sketch. */
export function haloSources(text) {
  const program = (name) => {
    const found = text.match(new RegExp(`\\n  ${name}: \\['([^']*)',\\s*\`([^\`]*)\`\\]`));
    if (!found) throw new Error(`the themes sketch has no program "${name}"`);
    return [found[1], found[2]];
  };
  const lines = text.match(/if \(uNight > 0\.02\) \{ vec3 l = texture\(uHalo,[^\n]*?\* uNight; \}/);
  if (!lines) throw new Error('the themes sketch no longer adds its halo as it did');
  return { lamps: program('lamps'), soft: program('soft'), lines: lines[0] };
}

/** The enlarging of the park sketch with the halo lines in it. */
export function withHalo(show, lines) {
  if (!show.includes(AFTER)) throw new Error('the enlarging shader of the sketch changed');
  return show.replace('uniform sampler2D uWorld, uGlow;', 'uniform sampler2D uWorld, uGlow, uHalo;').replace(AFTER, `${AFTER} ${lines}`);
}
