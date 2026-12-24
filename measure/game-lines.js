/**
 * Laying a coaster and a train under a moving finger, as the game does it: the coaster's line only lights until the finger lets go; the
 * train's rails are worked out in small steps while the line grows (app/building-lines.js).
 */
import { createSteps } from '../src/app/building-lines.js';
import { thinned } from '../src/input/line.js';
import { nextFrame } from './frames.js';
import { cell, sec, timed, watch } from './game-frames.js';
import { COASTER_LINES, TRAIN_LINES } from './game-parks.js';

/** A finger draws `line` in about this many pictures. */
const PICTURES = 30;

const grown = (line, n, of) => thinned(line.slice(0, Math.max(2, Math.ceil(((n + 1) / of) * line.length))));

async function coaster({ view, park, draw, short }) {
  const of = short ? 5 : PICTURES;
  for (const line of COASTER_LINES) {
    const run = await timed((elapsed, n) => {
      view.ghost({ line: grown(line, n, of) });
      draw();
    }, { ms: 0, least: of });
    const gap = watch();
    const from = performance.now();
    const answer = park.ask({ do: 'track', line: thinned(line) }, 0);
    view.ghost(null);
    if (answer.ok) view.changed();
    draw();
    const freeze = performance.now() - from;
    await nextFrame();
    gap();
    if (answer.ok) return `coaster under a finger: ${cell(run)}; letting go freezes ${sec(freeze)}`;
  }
  return 'coaster under a finger: it did not fit anywhere';
}

async function train({ view, park, draw, short }) {
  const of = short ? 5 : PICTURES;
  for (const line of TRAIN_LINES) {
    const steps = createSteps(/** @type {any} */ ({ park }));
    let rails = null;
    const rough = ({ way, closed }) => {
      rails ??= { way, closed, stops: [] };
    };
    const lit = (answer) => {
      rails = answer.ok ? answer.train ?? null : null;
    };
    let what = null;
    const run = await timed((elapsed, n) => {
      const drawn = grown(line, n, of);
      what = { do: 'train', line: drawn };
      view.ghost(rails ? { line: drawn, train: rails } : { line: drawn });
      steps.want(what, lit, rough);
      draw();
    }, { ms: 0, least: of });
    // The finger lets go: the rails are lit to the end in steps, and then laid at once.
    what = { do: 'train', line: thinned(line) };
    const from = performance.now();
    const released = { done: false };
    steps.finish(what, (answer) => {
      lit(answer);
      released.done = true;
    }, rough);
    while (!released.done) {
      draw();
      await nextFrame();
    }
    const wait = performance.now() - from;
    const laid = performance.now();
    const answer = park.ask(what, 0);
    view.ghost(null);
    if (answer.ok) view.changed();
    draw();
    const freeze = performance.now() - laid;
    await nextFrame();
    if (answer.ok) return `train under a finger: ${cell(run)}; letting go: lit after ${sec(wait)}, then freezes ${sec(freeze)}`;
  }
  return 'train under a finger: it did not fit anywhere';
}

export async function layLines(given) {
  await given.note(await coaster(given));
  await given.note(await train(given));
}
