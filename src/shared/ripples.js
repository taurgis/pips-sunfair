/** @file The measures of the rings of a tap on water, for where they are kept (render/land/) and where they are drawn (render/gl/). */

/** So many taps show their rings at once; the oldest makes way. */
export const TAPS = 4;
/** One tap gives so many rings, each opening for `RING` seconds and starting `LATER` than the one before. */
export const RINGS = 3;
export const RING = 1.4;
export const LATER = 0.22;
/** After this the rings of a tap are gone. */
export const LIFE = RING + (RINGS - 1) * LATER;
/** A ring is this far from the finger when it begins and when it is gone, in tiles. */
export const FROM = 0.1;
export const TO = 1.3;
