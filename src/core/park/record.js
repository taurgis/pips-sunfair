/**
 * @file One ride or thing as a few characters: `kind,tile` and then only the fields that are not what one would
 * expect, each with a letter of its own. A field with a letter that this version does not know is kept and written
 * back. Numbers are in base 36.
 */

/** @typedef {import('../../contracts.js').Ride & import('../../contracts.js').Thing & { [key: string]: any }} Stay */

const to = (n) => n.toString(36);
/** @returns {number} or NaN */
export const from = (text) => (/^-?[0-9a-z]+$/.test(text) ? parseInt(text, 36) : NaN);

/**
 * A tick as it is written. An earlier version could write one between two ticks: it counts as the tick before, as
 * `ask` takes it now. @returns {number} or NaN
 */
export const tickFrom = (text) => (/^[0-9a-z]+(\.[0-9a-z]+)?$/.test(text) ? parseInt(text, 36) : NaN);

/** The number fields: their letter and their name on a ride or thing. */
const NUMBERS = [['o', 'opens'], ['u', 'until'], ['p', 'paint'], ['g', 'gate'], ['e', 'out'], ['f', 'front'], ['d', 'face'], ['a', 'tale'], ['b', 'was']];

/** `round:low:points:pieces`, and for what is no coaster `sort.shed` after those. Each point is written as its difference from the one before. */
function packTrack(track) {
  const points = track.points.map((value, i) => to(value - (track.points[i - 3] ?? 0)));
  const pieces = track.pieces?.map(encodeURIComponent).join('.') ?? '';
  const sort = track.sort ? [`${track.sort}.${to(track.shed ?? 0)}`] : [];
  return [to(track.round), track.low.map(to).join('.'), points.join('.'), pieces, ...sort].join(':');
}

function readTrack(text) {
  const [round, low, points, pieces, sort] = text.split(':');
  const list = (part) => (part ? part.split('.').map(from) : []);
  const track = { points: /** @type {number[]} */ ([]), round: from(round), low: list(low) };
  list(points).forEach((step, i) => track.points.push(step + (track.points[i - 3] ?? 0)));
  if (pieces) Object.assign(track, { pieces: pieces.split('.').map(decodeURIComponent) });
  if (sort) Object.assign(track, { sort: sort.split('.')[0], shed: from(sort.split('.')[1] ?? '0') });
  return track;
}

/**
 * @param {Stay} stay
 * @param {number} tile the tile of a thing, or of the corner of a ride
 * @param {Partial<Stay>} usual what these fields are when they are not written
 * @param {{ id: number, since: number|undefined }} last the number and day of the record before
 * @returns {string} the fields after the kind
 */
export function packRecord(stay, tile, usual, last) {
  const fields = [to(tile)];
  if (stay.id !== last.id + 1) fields.push(`i${to(stay.id)}`);
  if (stay.since !== last.since) fields.push(`s${stay.since === undefined ? '' : to(stay.since)}`);
  for (const [letter, name] of NUMBERS) if (stay[name] !== usual[name] && stay[name] !== undefined) fields.push(letter + to(stay[name]));
  if (stay.theme !== undefined) fields.push(`t${encodeURIComponent(stay.theme)}`);
  if (stay.shut) fields.push('x');
  if (stay.grew?.length) fields.push(`j${stay.grew.map(to).join('.')}`);
  if (stay.track) fields.push(`c${packTrack(stay.track)}`);
  fields.push(...(stay.kept ?? []));
  return fields.join(',');
}

/**
 * @returns {{ tile: number, fields: Partial<Stay> }} what is written, with `id` and `since` always; NaN for nonsense
 */
export function readRecord(text, last) {
  const [at, ...rest] = text.split(',');
  const fields = /** @type {Partial<Stay>} */ ({ id: last.id + 1, since: last.since });
  for (const field of rest) {
    const [letter, value] = [field[0], field.slice(1)];
    const number = NUMBERS.find(([name]) => name === letter);
    if (number) fields[number[1]] = (letter === 'o' || letter === 'u' ? tickFrom : from)(value);
    else if (letter === 'i') fields.id = from(value);
    else if (letter === 's') fields.since = value ? from(value) : undefined;
    else if (letter === 't') fields.theme = decodeURIComponent(value);
    else if (field === 'x') fields.shut = true;
    else if (letter === 'j') fields.grew = value.split('.').map(from);
    else if (letter === 'c') fields.track = readTrack(value);
    else (fields.kept ??= []).push(field);
  }
  last.id = fields.id;
  last.since = fields.since;
  return { tile: from(at), fields };
}
