// A ride that turns slower takes longer over its phrase: 1 at full speed, twice as long at a standstill.

export const stretch = (speed = 1) => 1 / (0.5 + 0.5 * Math.min(1, Math.max(0, speed)));
