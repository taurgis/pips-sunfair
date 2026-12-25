/** @file An empty bench: the stall whose friend may move over to a new one, and Pip who offers it. */

/** @typedef {import('./game.js').Desk} Desk */

/**
 * @param {Desk} desk
 * @param {ReturnType<typeof import('./building-find.js').createFind>} find
 */
export function createFriend(desk, find) {
  /** What `what` would do with the friend of the least busy stall moving over, when the bench is empty. */
  function moving(what) {
    const from = what.do === 'thing' ? find.lender() : undefined;
    return from === undefined ? null : { ...what, from };
  }

  return {
    moving,
    /** Pip offers the friend with the least to do, with a yes beside his words. @param {(moved: any) => void} yes */
    offer(what, yes) {
      const moved = moving(what);
      const from = moved && desk.park.state.things.find((thing) => thing.id === moved.from);
      if (!from || desk.park.can(what).ok || !desk.park.can(moved).ok) return;
      desk.ui.say({ key: 'play.refuse.no-friend' }, { offer: { kind: from.kind, onYes: () => yes(moved) } });
    },
  };
}
