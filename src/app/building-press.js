/**
 * @file A long press, and the key that takes away: what stands there is chosen, so that it can come along or go. A tile
 * of path gets the bin (building-scrap.js).
 */

/** @typedef {import('./game.js').Desk} Desk */

/**
 * @param {Desk} desk
 * @param {{ find: ReturnType<typeof import('./building-find.js').createFind>, pick: ReturnType<typeof import('./building-pick.js').createPick>,
 *   scrap: ReturnType<typeof import('./building-scrap.js').createScrap>, lines: ReturnType<typeof import('./building-lines.js').createLines>,
 *   inHand: () => boolean, tapped: (what: any) => boolean, pause: () => void, setMode: () => void }} hands
 *   `inHand`: a kind or a thing is in the hand; `tapped`: chooses what stands there
 */
export function createPress(desk, { find, pick, scrap, lines, inHand, tapped, pause, setMode }) {
  /** A long press chooses what stands there, so that it comes along when the finger goes on. */
  function hold(sx, sy) {
    // What is in the hand holds on to this finger: it comes along when the finger goes on, and is put down when it leaves.
    if (inHand()) desk.audio.sfx('pick');
    if (inHand() || scrap.open || lines.holds(sx, sy)) return;
    const at = find.under(sx, sy);
    if (at && 'body' in at) return;
    if (at) {
      tapped(at);
      return;
    }
    const path = find.pathAt(...desk.painter.toTile(sx, sy));
    if (!path) return;
    pause();
    desk.audio.sfx('pick');
    scrap.show(path.tile);
    setMode();
  }

  return {
    hold,
    /** The key that takes away: what is chosen goes, and else what is under the marker is chosen. @param {[number, number]|null} point */
    away(point) {
      if (pick.id !== null) {
        pick.remove();
        return;
      }
      if (!point) return;
      const at = find.under(...point);
      if (at && 'body' in at) return;
      if (at) tapped(at);
      else hold(...point);
    },
  };
}
