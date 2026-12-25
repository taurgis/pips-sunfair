/** The state of one measurement and the text that is made of it. No DOM. */
export const SECTIONS = ['device', 'day', 'park', 'steps', 'turning', 'format', 'ride', 'music', 'memory'];
/** The second round, the game itself (game.js): `?only=game`. */
export const GAME = ['device', 'start', 'quiet', 'full', 'newday', 'aboard'];

/** `?only=turning` in the address measures the device and that section alone, `?only=game` the game. */
export function chosen(only) {
  if (only === 'game') return GAME;
  return SECTIONS.includes(only) ? [...new Set(['device', only])] : SECTIONS;
}

export const fresh = (build, sections = SECTIONS) => ({ seq: 0, build, sections, done: {}, partial: {}, running: null, hidden: false });
const sectionsOf = (state) => state.sections ?? SECTIONS;

/**
 * A state that was kept while a section ran: the page was closed. That section is not tried again, so that going on never loops, unless the page
 * was in the background then: that says nothing about the device.
 */
export function recover(state) {
  const name = state.running;
  if (!name) return false;
  const lines = state.partial[name] ?? [];
  if (state.hidden) delete state.partial[name];
  else state.done[name] = [...lines, `PAGE CLOSED while measuring "${name}" (iOS does this when memory runs out)`];
  state.running = null;
  state.hidden = false;
  return true;
}

export const finished = (state) => sectionsOf(state).every((name) => state.done[name]);

export function textOf(state) {
  const out = [`Pip's Sunfair measuring page, build ${state.build}`];
  for (const name of sectionsOf(state)) {
    const lines = state.done[name] ?? (state.running === name ? state.partial[name] : null);
    if (!lines) continue;
    out.push('', `[${name}]`, ...lines);
  }
  if (finished(state)) out.push('', 'END');
  return out.join('\n');
}
