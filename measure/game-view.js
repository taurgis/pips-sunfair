/** The view turned on the measuring page (docs/view.md): does a turn stay smooth, and what does each side hold in memory? */
import { cell, timed } from './game-frames.js';

/** A quarter takes as long as the button takes (app/look-round.js). */
const QUARTER = 800;

/**
 * The park that is on the screen turned a quarter at a time, all the way round, and standing on each side.
 * @param {{ painter: any }} g @param {() => void} draw one picture of the park
 * @param {{ note: (line: string) => Promise<void>|void, short: boolean }} how
 */
export async function turns({ painter }, draw, { note, short }) {
  for (let q = 1; q <= 4; q++) {
    const turning = await timed((elapsed) => {
      painter.look(q - 1 + (short ? 1 : Math.min(1, elapsed / QUARTER)));
      draw();
    }, { ms: short ? 0 : QUARTER, least: short ? 3 : 10 });
    painter.look(q % 4);
    const still = await timed(draw, { ms: short ? 0 : 1100, least: short ? 3 : 10 });
    await note(`  view turned ${q % 4}: turning ${cell(turning)}, standing ${cell(still)}, ${Math.round(painter.stats.bytes / 1e6)} MB of pictures`);
  }
}
