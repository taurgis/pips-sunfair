/** @file The light of a moment of the day. A stand-in until package GL. */

/**
 * @param {import('../../contracts.js').Tick} t
 * @param {import('../../contracts.js').DayKind} [kind]
 * @returns {import('../../contracts.js').Light}
 */
export function lightAt(t, kind = 'plain') {
  const night = Math.max(0, Math.min(1, (t - 1050) / 150));
  const sun = Math.sin((t / 1200) * Math.PI);
  return {
    sky: [0.55 - 0.4 * night, 0.78 - 0.55 * night, 0.95 - 0.5 * night], sun: [1, 0.95 - 0.1 * (1 - sun), 0.85 - 0.3 * (1 - sun)],
    dir: [Math.cos((t / 1200) * Math.PI), 0.3 + sun, 0.5], night, along: t / 1200, wet: kind === 'rain' ? 1 : 0,
  };
}
