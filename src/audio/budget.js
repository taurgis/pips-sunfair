// How many voices sound at once. Everything that is not music shares one budget: effects,
// the noises of rides, birds, rain, the wind of a ride along. The music has its own (music/engine.js).

/** Never more than this at once. */
export const VOICE_CAP = 24;
/** The park round you stops here, so that an effect always finds a voice. */
export const ROUND_CAP = 16;

/** @param {() => number} now the audio clock: what has ended by then is forgotten */
export function createBudget(now = () => 0, cap = VOICE_CAP, roundCap = ROUND_CAP) {
  let spans = [];
  const held = new Set();

  /** The most voices that are planned at any moment from `start` to `end`. */
  function peak(start, end) {
    const clock = now();
    spans = spans.filter((span) => span.end > clock);
    const moments = [start, ...spans.map((span) => span.start).filter((at) => at > start && at < end)];
    return held.size + Math.max(...moments.map((at) => spans.filter((span) => span.start <= at && span.end > at).length));
  }

  return {
    /** Every step of an effect takes a voice, not only its notes (the engine's `playEffect`). */
    everyStep: true,
    peak,
    /**
     * Reserve one voice from `start` to `end`; false when there is no room. `important` is for effects.
     * @param {number} start @param {number} end @param {boolean} [important]
     */
    acquire(start, end, important = false) {
      if (peak(start, end) >= (important ? cap : roundCap)) return false;
      spans.push({ start, end });
      return true;
    },
    /** A voice that sounds until `release`, such as rain. @param {string} key */
    hold(key) {
      if (held.has(key)) return true;
      if (peak(now(), Infinity) >= roundCap) return false;
      held.add(key);
      return true;
    },
    release: (key) => held.delete(key),
    clear() {
      spans = [];
      held.clear();
    },
  };
}
