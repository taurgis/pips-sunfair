/** @file What the tray and the Build button are told, and when the tray stays open by itself (docs/screen.md). */

/** @typedef {import('./game.js').Desk} Desk */

/**
 * The strip of the open tab, who is free for a stall, and what is on the cart.
 * @param {Desk} desk
 * @param {{ tab: import('../contracts.js').Tab|null, items: import('../contracts.js').StripItem[], picked: string|null, folded: boolean }} now
 */
export function showTray(desk, { tab, items, picked, folded }) {
  desk.ui.strip(tab, items, picked, folded);
  const { all, free } = desk.park.friends();
  desk.ui.bench(free, all);
  desk.ui.cart?.(desk.park.state.island === 'home' ? desk.park.state.cart : null);
}

/** While the first cart is being emptied, the rides come back by themselves. @param {Desk} desk @param {string|null} tab */
export const firstCart = (desk, tab) => tab === 'rides' && desk.park.state.island === 'home' && desk.park.state.day === 1 && desk.park.state.cart > 0;
