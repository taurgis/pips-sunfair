/**
 * @file Where Pip points for a button that is folded away (docs/screen.md): at Build first, then at the kind, then at
 * the thing itself. Whoever points asks again after each tap.
 */
import { RIDES, THINGS } from '../../shared/catalog/index.js';

/** The kind of the tray that a thing is found under, as the key of its button. @param {string} kind */
function tabOf(kind) {
  if (kind === 'coaster' || kind === 'train') return 'tab-track';
  if (RIDES[kind]) return 'tab-rides';
  const spec = THINGS[kind];
  if (!spec) return null;
  return spec.friend ? 'tab-stalls' : 'tab-green';
}

/**
 * The button to tap now on the way to this one; null while there is none to see.
 * @param {any} root the play screen @param {string} key a `data-key`
 * @returns {HTMLElement|null}
 */
export function wayTo(root, key) {
  const seen = (selector) => {
    const node = root?.querySelector?.(selector);
    return node && !node.hidden && node.getBoundingClientRect?.().width ? node : null;
  };
  const there = seen(`[data-key="${key}"]`);
  if (there) return there;
  const item = /^item-(.+)$/.exec(key);
  if (item) {
    const tab = tabOf(item[1]);
    return tab ? wayTo(root, tab) : null;
  }
  if (!key.startsWith('tab-') && key !== 'feast') return null;
  return seen('.play-tab--back') ?? seen('[data-key="build"]') ?? seen('[data-key="hand"]');
}
