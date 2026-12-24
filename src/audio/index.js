/** @file All sound. A stand-in until package A2: silence. */

/** @returns {import('../contracts.js').Audio & Record<string, Function>} */
export function createAudio() {
  return {
    sfx() {},
    scene() {},
    around() {},
    day() {},
    along() {},
    setMix() {},
    setVolumes() {},
    setMuted() {},
    unlock() {},
    suspend() {},
    resume() {},
    dispose() {},
  };
}
