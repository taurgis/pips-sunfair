/** @file The names of the settings and what they start at. */

/** The picture qualities, from the lightest to the richest (`Quality` in contracts/picture.js). */
export const QUALITY_PRESETS = Object.freeze(['low', 'middle', 'high']);
/** What a grown-up can choose, in the order shown; 'auto' lets the game pick a preset. */
export const QUALITY_CHOICES = Object.freeze(['auto', ...[...QUALITY_PRESETS].reverse()]);

/**
 * The volume sliders: everything, music, effects (Pip's chirps go with the effects). Each from 0 to 1,
 * in the positions of the other Pip games. The save keeps them as `mix`; audio turns a position into
 * a gain, and holds how loud each bus is at full.
 */
export const DEFAULT_VOLUMES = Object.freeze({ master: 1, music: 1, sfx: 0.8 });
