/**
 * The device says that its screen is a tablet's, also after the window changes size
 * (Playwright then makes the screen as large as the window). A low, wide window of this
 * screen is a tablet with the browser's bars; a phone on its side waits (turn.e2e.mjs).
 *
 * @param {import('playwright').BrowserContext} context
 */
export const onATablet = (context) => context.addInitScript(() => {
  Object.defineProperty(window.screen, 'width', { get: () => 768 });
  Object.defineProperty(window.screen, 'height', { get: () => 1024 });
});
