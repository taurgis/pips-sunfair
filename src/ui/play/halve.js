/**
 * @file A row of cards that goes on ends half way through one of them. On an upright phone the tray is as wide as the
 * screen, so where its edge falls between two cards they grow until it does; elsewhere the tray is as wide as what is
 * in it, and is cut short instead.
 */

/** Between these shares of a card in sight, it is plainly half a card. */
const HALF = [0.35, 0.7];
/** The tray is pinned to both sides of the screen (dock.css). */
const PINNED = '(max-width: 599px) and (orientation: portrait)';
export const pinned = () => Boolean(globalThis.matchMedia?.(PINNED).matches);

/**
 * How much wider each card gets, so that the edge of the row goes through the middle of one; 0 where it goes through
 * about half a card as it is.
 * @param {{ middle: number, width: number }[]} cards from the left, as they stand @param {number} room
 */
export function share(cards, room) {
  const seen = (card) => (room - (card.middle - card.width / 2)) / card.width;
  if (cards.some((card) => seen(card) >= HALF[0] && seen(card) <= HALF[1])) return 0;
  let i = 0;
  while (i + 1 < cards.length && cards[i + 1].middle <= room) i += 1;
  // A card gains its share, and those before it push its middle along.
  return Math.max(0, (room - cards[i].middle) / (i + 0.5));
}

/** @param {HTMLElement} list the row, cut at its end @param {HTMLElement[]} cards */
export function halve(list, cards) {
  const room = list.clientWidth;
  const at = cards.map((card) => ({ middle: card.offsetLeft - list.offsetLeft + card.offsetWidth / 2, width: card.offsetWidth }));
  if (!pinned()) {
    const middle = at.map((card) => card.middle).filter((x) => x <= room).pop();
    if (middle) list.style.maxWidth = `${Math.floor(middle)}px`;
    return;
  }
  const more = at.length ? share(at, room) : 0;
  if (!more) return;
  for (const [i, card] of cards.entries()) card.style.minWidth = `${at[i].width + more}px`;
}
