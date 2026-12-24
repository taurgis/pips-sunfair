/**
 * How long making the notes of the park's music takes, with the park running. The notes are those of docs/reference/music/, played by the
 * instruments of the game's sound engine.
 */
import { createBank } from '../docs/reference/music/bank.js';
import { THEMES } from '../docs/reference/music/themes.js';
import { ms, nextFrame, paced } from './frames.js';
import { NOON } from './sketch.js';

export async function musicSection({ sketch, short, note }) {
  const S = await sketch();
  const Context = self.OfflineAudioContext || self.webkitOfflineAudioContext;
  const bank = createBank(new Context(1, 1, 44100));
  bank.use(THEMES.meadow);
  S.world.t = NOON;
  S.look(S.views()[1]);
  let work = 0, longest = 0, pictures = 0, slowest = 0;
  // The first pictures after the ride make the park's own pictures again: they are not the music's.
  await paced(5, () => S.picture());
  const start = await nextFrame();
  let last = start;
  while (bank.pending && pictures < 6000) {
    S.picture();
    const from = performance.now();
    bank.work();
    const took = performance.now() - from;
    work += took;
    longest = Math.max(longest, took);
    const now = await nextFrame();
    slowest = Math.max(slowest, now - last);
    last = now;
    pictures++;
    if (short && pictures >= 5) break;
  }
  const took = last - start;
  note(bank.pending ? `not finished after ${Math.round(took / 1000)} s` : `notes of the whole park ready after ${(took / 1000).toFixed(1)} s`);
  note(`${ms(work)} of work in ${pictures} pictures, longest piece of work ${ms(longest)}`);
  note(`park meanwhile ${Math.round((pictures * 1000) / took)}/s, slowest picture ${ms(slowest)}; notes ${(bank.bytes() / 1e6).toFixed(1)} MB`);
}
