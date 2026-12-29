/**
 * The words of the start screen: the ones the Pip games share are pips-engine's, the islands are this game's.
 * Dutch and English; package TR adds the rest.
 */
import shared from 'pips-engine/ui/home/messages.js';
import { mergeMessages } from '../../i18n/index.js';

export default mergeMessages({ nl: shared.nl, en: shared.en }, {
  nl: {
    island: 'Eiland {n}',
    islandNew: 'Eiland {n}, nieuw',
    empty: 'Nieuw',
    free: 'Vrij eiland',
    freeNew: 'Vrij eiland, nieuw',
    pip: 'Pip',
  },
  en: {
    island: 'Island {n}',
    islandNew: 'Island {n}, new',
    empty: 'New',
    free: 'Free island',
    freeNew: 'Free island, new',
    pip: 'Pip',
  },
});
