/**
 * @file The page and the service worker are of the same version, except for a moment during an update: the new worker takes
 * over while the page of before still runs. An old iPad that was put away may stand still in that moment and go on with it
 * when it is taken up again. Such a page then gets files of a version that it does not know, so it makes room for the new
 * one before it opens a park. The engine reloads it while it is hidden; this is for when it is seen again.
 */

/** A page that was taken up again less than this ago may still be reloaded: nobody has begun anything. */
const JUST_BACK_MS = 5000;

/**
 * @param {{ canReload: () => boolean }} options `canReload` is false while a park or a dialog is open
 * @param {{ nav?: any, doc?: any, location?: { reload(): void }, now?: () => number }} [platform] the browser, or stand-ins in a test
 * @returns {{ reload(): boolean }} `reload` starts the new version if there is one that took over, and says whether it does
 */
export function watchReplaced({ canReload }, {
  nav = window.navigator, doc = document, location = window.location, now = () => performance.now(),
} = {}) {
  const workers = nav.serviceWorker;
  // The first worker of all takes over a page that came straight from the server: that is the same version.
  let had = Boolean(workers?.controller);
  let replaced = false;
  let back = -Infinity;

  function reload() {
    if (replaced) location.reload();
    return replaced;
  }
  const seenAgain = () => {
    if (doc.visibilityState !== 'hidden' && now() - back < JUST_BACK_MS && canReload()) reload();
  };

  workers?.addEventListener('controllerchange', () => {
    replaced = had;
    had = true;
    seenAgain();
  });
  doc.addEventListener('visibilitychange', () => {
    if (doc.visibilityState === 'hidden') return;
    back = now();
    seenAgain();
  });

  return { reload };
}
