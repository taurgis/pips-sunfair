/**
 * @file What is drawn for a thing when the view was turned (docs/turning.md). Who walks, sits or grows in a row has pictures
 * for every way already: another one is taken. What is built is drawn from its shape. What is round stays as it is.
 */
import { RIDES } from '../../shared/catalog/index.js';

/** Built things that are no ride: from every side they look different. */
const BUILT = new Set(['chips', 'drinks', 'icecream', 'toilet', 'bandstand', 'castle', 'birdhouse', 'shelter', 'signpost', 'snowman', 'planter',
  'gate', 'arch', 'lighthouse', 'mountain', 'station', 'moonflower-booth', 'moonflower-fence', 'fountain', 'parasol']);
const LYING = new Set(['elephant-asleep', 'giraffe-asleep', 'goat-asleep', 'octopus-asleep', 'turtle-asleep']);

/** @param {string} model */
export const isBuilt = (model) => BUILT.has(model) || LYING.has(model) || Boolean(RIDES[model]);
/** Of these only the thing itself: what moves on them has no shape yet. */
export const isStall = (model) => BUILT.has(model);

const ROWS = ['fence', 'hedge'];
const CORNERS = ['ne', 'se', 'sw', 'nw'];
const BENCH = ['e', 'w1', 'w2', 'w3'];
const QUARTERS = /(^|\.)(stand|walk|wait|look|blink|point|bin)\.(\d)/;

/** The frame that shows the same thing after `v` quarters of the view. @param {string} model @param {string} frame @param {number} v */
export function frameSeen(model, frame, v) {
  if (!v) return frame;
  if (ROWS.includes(model)) {
    if (frame === 'e' || frame === 'n') return v % 2 ? (frame === 'e' ? 'n' : 'e') : frame;
    const at = CORNERS.indexOf(frame);
    return at < 0 ? frame : CORNERS[(at + v) % 4];
  }
  if (model === 'bench') return BENCH[(BENCH.indexOf(frame) + v) % 4] ?? frame;
  if (model === 'car') return frame.replace(/^(\d+)\.(\d+)\./, (_, a, d) => `${a}.${(Number(d) + 4 * v) % 16}.`);
  if (model.startsWith('friend-') && /^(serve|yawn|wave|look|sweep)/.test(frame)) return `stand.${(1 + v) % 4}`;
  if (model === 'pip' || model === 'pip-low') return frame.replace(/^(sit|blink|point|walk|bin)\.(\d)/, (_, kind, q) => `${kind}.${(Number(q) + v) % 4}`);
  return frame
    .replace(QUARTERS, (_, before, kind, q) => `${before}${kind}.${(Number(q) + v) % 4}`)
    .replace(/\.sit\.(\d+)/, (_, n) => `.sit.${(Number(n) + 16 - 2 * v) % 8}`)
    .replace(/\.straddle\.(\d+)/, (_, n) => `.straddle.${(Number(n) + 32 - 4 * v) % 16}`);
}
