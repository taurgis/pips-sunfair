/**
 * @file What Pip says. A stand-in until package ON: a line for each thing that happens, and no pointing yet.
 */

/** @typedef {import('../../contracts.js').Line} Line */

/**
 * @param {'welcome'|'refused'|'balloon'|'point'|'nice'|'rest'} event
 * @param {string} [why] the refusal
 * @returns {Line}
 */
export function coachLine(event, why) {
  return event === 'refused' ? { key: `play.refuse.${why}` } : { key: `play.say.${event}` };
}
