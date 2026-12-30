/** @file The sound as the buttons that read aloud need it (contracts/screens.js, `Speaker`). */

/**
 * @param {Object} deps
 * @param {Pick<import('../contracts.js').Reader, 'canSpeak'|'silenced'|'onVoices'>} deps.reader the one that reads on a tap
 * @param {() => { save: { muted: boolean }, change(patch: Object): void }|null} deps.state the park's screen is made before
 *   the save is read: until then the sound is off, and there is nothing to offer
 * @param {Pick<import('../contracts.js').Audio, 'unlock'|'pipSay'>} deps.audio
 * @returns {import('../contracts.js').Speaker & { changed(): void }} `changed`: the sound may be on or off now
 */
export function createVoice({ reader, state, audio }) {
  let heard = () => {};
  reader.onVoices(() => heard());
  return {
    canReadAloud: () => Boolean(state()) && reader.canSpeak(),
    readingSilenced: () => Boolean(state()) && reader.silenced(),
    muted: () => state()?.save.muted ?? true,
    onSoundOn() {
      state().change({ muted: false, soundChosen: true });
      // Inside the tap, where the sound may wake.
      audio.unlock();
    },
    onPipSay: (words) => audio.pipSay?.(words),
    onChange(listener) {
      heard = listener;
    },
    changed: () => heard(),
  };
}
