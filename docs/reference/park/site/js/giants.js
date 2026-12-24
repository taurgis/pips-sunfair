// What a giant does when it carries nobody: sleep, yawn, blink, move its ears. Only the elephant can do all of it so far.
// The yawn follows the real one: slowly open, still for a moment, shut in a snap. Pictures come from bake/elephant.js.
export const LIVES = new Set(['gelephant']);
/** The seconds of waking up: which picture until when. */
const WAKE = [[1.5, null], [2.6, 'w0'], [3.2, 'w1'], [3.9, 'w2'], [4.7, 'w3'], [5.5, 'w4'], [7.2, 'w5'], [7.5, 'w6'], [8.1, 'e'], [8.25, 'b'], [8.7, 'e'], [8.9, 'i1'], [9.2, 'i2'], [9.4, 'i1'], [9.7, 'e'], [9.95, 'i3'], [10.3, 'e']];
export const WAKES = WAKE.at(-1)[0];
/** Asleep: about ten breaths a minute. now is 0 when somebody wants no movement. */
export const sleeping = (now) => `s${Math.round(1.5 - Math.cos(now / 6 * 6.283) * 1.5)}`;
export const waking = (s, now, calm) => { if (calm) return s < 3 ? 's0' : s < 6 ? 'w0' : 'e'; for (const [to, f] of WAKE) if (s < to) return f ?? sleeping(now); return 'e'; };
/** Awake and waiting: a blink now and then, and the ears wave to stay cool. */
export const idling = (now) => { const u = now % 7.3; return u > 3 && u < 3.15 ? 'b' : u > 5 && u < 6.6 ? ['i1', 'i2', 'i1', 'i3'][Math.floor((u - 5) / 0.4)] : 'e'; };
const UP = 6, DOWN = 1196, RATE = 1.7; // it wakes in the first hour and goes to sleep after the last visitor
/** By the hour of the day, so with the sun it goes to sleep and wakes again. */
export const byDay = (t, now, calm) => (t >= DOWN + 9 || t < UP ? sleeping(now) : t >= DOWN ? (t < DOWN + 3 ? 'w1' : 'w0') : t < UP + (WAKES - 1.5) * RATE ? waking(1.5 + (t - UP) / RATE, now, calm) : idling(now));
