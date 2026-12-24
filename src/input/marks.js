/**
 * @file What fingers and keys need to see on top of the park: the tiles that a place will take, the marker of the
 * keyboard, and the bin that asks for the second tap. All stay on their place in the park while the view moves.
 */

const SVG = 'http://www.w3.org/2000/svg';
/** A bin with its lid off the rim: readable from its shape. */
const BIN = 'M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5';
/** The bin stays this far from the edges: left and right, top, bottom. */
const EDGE = { side: 36, top: 100, bottom: 200 };

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

function drawing(path) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const line = document.createElementNS(SVG, 'path');
  line.setAttribute('d', path);
  svg.append(line);
  return svg;
}

const joined = (points) => points.map((point) => point.join(',')).join(' ');

/** A point on the way from one to the other. */
const between = ([x1, y1], [x2, y2], k) => [x1 + (x2 - x1) * k, y1 + (y2 - y1) * k];

/** The edge twice, dark under light, and the cross of a place where it does not fit. */
function outline(node, [a, b, c, d]) {
  // A slanting cross along the tiles: from corner to corner it would be an upright plus, like arrows to push with.
  const [ab, bc, cd, da] = [between(a, b, 0.5), between(b, c, 0.5), between(c, d, 0.5), between(d, a, 0.5)];
  const cross = [[ab, cd], [bc, da]].map(([from, to]) => `M${between(from, to, 0.22)}L${between(from, to, 0.78)}`).join('');
  for (const part of node.children) {
    if (part.tagName === 'path') part.setAttribute('d', cross);
    else part.setAttribute('points', joined([a, b, c, d]));
  }
}

/** A part of a mark: a shape with a class. */
function shape(tag, name) {
  const node = document.createElementNS(SVG, tag);
  node.setAttribute('class', name);
  return node;
}

/**
 * @param {() => HTMLElement|null|undefined} parent where the marks go: the play screen
 */
export function createMarks(parent) {
  /** @type {{ node: Element, at: () => [number, number][] }|null} */
  let cursor = null;
  /** @type {{ node: Element, at: () => [number, number][] }|null} */
  let lot = null;
  /** @type {{ node: Element, at: () => [number, number][] }|null} */
  let over = null;
  /** @type {{ node: HTMLElement, at: () => [number, number] }|null} */
  let bin = null;
  let frame = 0;

  /** Every frame while something shows: the view may be pushed or may follow somebody. */
  function follow() {
    frame = 0;
    if (cursor) cursor.node.firstElementChild?.setAttribute('points', joined(cursor.at()));
    if (lot) outline(lot.node, lot.at());
    if (over) outline(over.node, over.at());
    if (bin) {
      const [x, y] = bin.at();
      const left = clamp(x, EDGE.side, window.innerWidth - EDGE.side);
      const top = clamp(y, EDGE.top, window.innerHeight - EDGE.bottom);
      bin.node.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px) translate(-50%, -100%)`;
    }
    if (cursor || lot || over || bin) frame = window.requestAnimationFrame(follow);
  }

  function add(node) {
    parent()?.append?.(node);
  }

  function start() {
    if (!frame) follow();
  }

  /** An edge round four corners on the screen: whole where it fits, broken and crossed where not. */
  function edge(at, fits) {
    if (!at || !parent()?.prepend) return null;
    const node = shape('svg', fits ? 'mark-lot' : 'mark-lot mark-lot--full');
    node.setAttribute('aria-hidden', 'true');
    for (const name of ['mark-lot-under', 'mark-lot-edge']) {
      node.append(shape('polygon', name));
      if (!fits) node.append(shape('path', name));
    }
    parent().prepend(node);
    return { node, at };
  }

  return {
    /**
     * The edge of the tiles that a ride or thing would take: whole where it fits, broken and crossed where not.
     * Behind the buttons of the screen.
     * @param {() => [number, number][]} [at] the four corners on the screen
     * @param {boolean} [fits]
     */
    lot(at, fits = true) {
      lot?.node.remove();
      over?.node.remove();
      over = null;
      lot = edge(at, fits);
      if (lot) start();
    },
    /**
     * What is in the way up there, such as a low rail: a tile's worth of it is crossed where it hangs, until the next
     * `lot`. @param {[number, number, number?]|undefined} where x, y and height, in tiles
     * @param {(x: number, y: number, height: number) => [number, number]} toScreen
     */
    over(where, toScreen) {
      over?.node.remove();
      over = null;
      if (where?.[2] === undefined) return;
      const [x, y, high] = where;
      over = edge(() => [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([a, b]) => toScreen(x + a, y + b, high)), false);
      if (over) start();
    },
    /** The keyboard stands on this tile, given by its corners on the screen. @param {() => [number, number][]} [at] */
    cursor(at) {
      cursor?.node.remove();
      cursor = null;
      if (!at || !parent()?.append) return;
      const node = document.createElementNS(SVG, 'svg');
      node.setAttribute('class', 'mark-cursor');
      node.setAttribute('aria-hidden', 'true');
      node.append(document.createElementNS(SVG, 'polygon'));
      cursor = { node, at };
      add(node);
      start();
    },
    /**
     * The bin over what may be thrown away.
     * @param {{ at: () => [number, number], label: string, onRemove: () => void }} [what]
     */
    bin(what) {
      bin?.node.remove();
      bin = null;
      if (!what || !parent()?.append) return;
      const node = document.createElement('button');
      node.setAttribute('class', 'mark-bin');
      node.setAttribute('type', 'button');
      node.setAttribute('data-key', 'bin-it');
      node.setAttribute('aria-label', what.label);
      node.setAttribute('title', what.label);
      node.append(drawing(BIN));
      node.addEventListener('click', what.onRemove);
      bin = { node, at: what.at };
      add(node);
      start();
    },
    dispose() {
      this.lot();
      this.cursor();
      this.bin();
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
    },
  };
}
