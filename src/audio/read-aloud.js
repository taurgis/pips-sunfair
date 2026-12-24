/** @file Reading Pip's words aloud. A stand-in until package A2: there is no voice. */

/** @param {{ getLocale(): string, isEnabled(): boolean, isMuted(): boolean }} [_options] */
export function createReader(_options) {
  return {
    speak(_text) {},
    stop() {},
    canSpeak: () => false,
    hasVoice: () => false,
    silenced: () => false,
    /** @param {() => void} _listener */
    onVoices(_listener) {},
  };
}
