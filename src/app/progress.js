/**
 * @file What the grown-ups corner says about the playing: what stands in the park that was played last, and
 * an invitation to let the child show it. No score and no day to reach (docs/research/parents.md of pips-engine).
 */

import { THINGS } from '../shared/catalog/index.js';
import { readPark } from '../core/park/index.js';
import { liveRides, liveThings } from '../core/park/stays.js';
import { getLocale, registerMessages, t } from '../i18n/index.js';
import { nameKey } from '../ui/names/index.js';
import messages from './progress.messages.js';
import names from './progress.names.js';

registerMessages('progress', messages);
registerMessages('progressNames', names);

/** The name of a kind: the game's own, or this page's where the game has none in this language yet. */
export const nameOf = (kind) => t(getLocale() in names ? `progressNames.${kind}` : nameKey(kind));

/** "Carousel", and "Bench (3)" when there are more of them. */
function named(stays) {
  const counts = new Map();
  for (const { kind } of stays) counts.set(kind, (counts.get(kind) ?? 0) + 1);
  return [...counts].map(([kind, many]) => (many > 1 ? `${nameOf(kind)} (${many})` : nameOf(kind)));
}

/** @param {import('../platform/store.js').Save} save @returns {import('pips-engine/ui/settings/corner-progress.js').Progress} */
export function progressOf(save) {
  const island = save.islands[save.last] ?? save.islands.find(Boolean);
  const park = island ? readPark(island.park) : null;
  const rides = park ? liveRides(park) : [];
  const things = park ? liveThings(park) : [];
  const stalls = things.filter(({ kind }) => THINGS[kind]?.friend);
  const green = things.filter(({ kind }) => THINGS[kind] && !THINGS[kind].friend);
  const stands = { help: t('progress.stands') };
  return {
    tiles: [
      ...(rides.length ? [{
        id: 'rides', drawing: /** @type {const} */ ('spark'), figure: String(rides.length), text: t('progress.rides'),
        details: [{ chips: named(rides) }, stands],
      }] : []),
      ...(stalls.length + green.length ? [{
        id: 'stalls', drawing: /** @type {any} */ ('balloon'), figure: String(stalls.length), text: t('progress.stalls'),
        details: [
          ...(stalls.length ? [{ chips: named(stalls) }] : []),
          ...(green.length ? [{ title: t('progress.green'), chips: named(green) }] : []),
          stands,
        ],
      }] : []),
    ],
    ask: { text: t('progress.ask'), more: t('progress.more') },
  };
}
