/**
 * @file A broken animation or sound never stops the game: what throws is reported,
 * so that crash reports still see it, and the game goes on.
 */

/** Throw it again outside the game's own steps. */
export function report(error) {
  globalThis.setTimeout(() => {
    throw error;
  });
}

/** @param {() => any} action @returns {any} its answer, or nothing when it failed */
export function guard(action) {
  try {
    return action();
  } catch (error) {
    report(error);
    return undefined;
  }
}

/** Wait for an animation that may fail or be missing. @param {() => unknown} action */
export async function waited(action) {
  try {
    await action();
  } catch (error) {
    report(error);
  }
}
