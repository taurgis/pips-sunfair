/**
 * @file The line of a finger that draws water, or grass over it (docs/water.md section 1). The line itself is white, as
 * for a path; the tiles that would fill or go dry are lit under it, so that what stays dry is seen before letting go.
 */
import { N } from '../shared/iso.js';
import { closedKindly } from '../shared/water.js';
import { tilesAlong } from '../input/line.js';
import { announce, createWaterLight, wordAt } from './water-light.js';

/** @typedef {import('./game.js').Desk} Desk */

/** How long the crossed tile of a line that gave nothing stays, in ms. */
const CROSSED = 1500;

const middle = (tile) => /** @type {[number, number]} */ ([(tile % N) + 0.5, Math.floor(tile / N) + 0.5]);
const square = (desk, [x, y]) => [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]
  .map(([a, b]) => desk.painter.toScreen(x + a, y + b));

/**
 * @param {Desk} desk
 * @param {{ steps: ReturnType<typeof import('./building-lines.js').createSteps>,
 *   marks: ReturnType<typeof import('../input/marks.js').createMarks>,
 *   ask: (what: import('../contracts.js').Ask, sound?: any, heard?: object) => boolean,
 *   pause: () => void, resume: () => void, dark: () => void }} hands
 */
export function createWaterLine(desk, { steps, marks, ask, pause, resume, dark }) {
  const light = createWaterLight(desk);
  /** The line that the light was last asked for. */
  let asked = '';
  /** Takes the cross away again. */
  let crossed = 0;

  function uncross() {
    if (!crossed) return;
    window.clearTimeout(crossed);
    crossed = 0;
    marks.lot();
  }

  function unlight() {
    asked = '';
    light.hide();
  }

  /** A line that gives nothing: its first tile is crossed, or the place that is in the way. */
  function cross(answer, tiles) {
    const at = answer.where ? /** @type {[number, number]} */ ([answer.where[0], answer.where[1]]) : middle(tiles[0]);
    marks.lot(() => square(desk, at), false);
    marks.sway?.();
    crossed = window.setTimeout(() => {
      crossed = 0;
      marks.lot();
    }, CROSSED);
  }

  /** Whether this line would change anything. */
  function idle(what) {
    if (what.do === 'water') return Boolean(/** @type {any} */ (desk.park.can(what)).same);
    return !what.tiles.some((tile) => wordAt(desk.park.state, tile));
  }

  return {
    forget() {
      uncross();
      unlight();
    },
    /**
     * @param {[number, number][]} spots in tiles @param {boolean} done whether the finger let go
     * @param {'water'|'dry'} kind
     */
    stroke(spots, done, kind) {
      uncross();
      const tiles = tilesAlong(closedKindly(spots));
      const what = /** @type {const} */ ({ do: kind, tiles });
      if (!done) {
        pause();
        desk.view.ghost({ line: tiles.map(middle) });
        const line = `${kind} ${tiles.join()}`;
        if (line === asked) return;
        asked = line;
        steps.want(what, (answer) => light.show(answer.ok ? answer.wet ?? [] : [], kind));
        return;
      }
      steps.stop();
      unlight();
      dark();
      // Water where there is water, grass where there is none: nothing happens, and nothing is said.
      if (tiles.length && !idle(what)) {
        const answer = desk.park.can(what);
        if (ask(what, kind === 'water' ? 'water' : 'remove', { count: answer.ok ? answer.wet?.length ?? 1 : 1 })) {
          announce(desk, kind === 'water' ? 'water' : 'grass');
        } else cross(answer, tiles);
      }
      resume();
    },
    /** A path was laid: over water it is a bridge, and that is said. @param {number[]} tiles */
    bridged(tiles) {
      if (tiles.some((tile) => wordAt(desk.park.state, tile) === 'bridge')) announce(desk, 'bridge');
    },
  };
}
