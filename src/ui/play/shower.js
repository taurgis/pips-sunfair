/**
 * @file The shower on the arc of the sun: a small cloud with drops over the hours in which it will rain, and that
 * stretch of the curve drawn solid, so that a child sees it coming. It takes no touches, lies under the sun and
 * the marks, and has words of its own for a screen reader.
 */
import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';

const SVG = 'http://www.w3.org/2000/svg';
/** The cloud, on 24 by 20: its body and its drops. */
const CLOUD = 'M6 12a4.5 4.5 0 0 1 .6-9 6 6 0 0 1 11 .8 4.2 4.2 0 0 1-.6 8.2z';
const DROPS = 'M8 14l-1.6 4M13 14l-1.6 4M18 14l-1.6 4';
const svg = (name, attributes) => {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  return node;
};
/** Half the width and half the height of the cloud (shower.css), for each pixel that a mark is wide. */
const WIDE = 0.46;
const HIGH = 0.37;

/**
 * Where the middle of the cloud stands: right on the dark stretch, above the marks of the day, inside the band.
 * Where the sun is, it stands beside the sun.
 * @param {number} home the middle of the stretch @param {number} sun the middle of the sun
 * @param {{ width: number, sun: number, mark?: number }} sizes of the arc, the sun and a mark
 */
export function beside(home, sun, { width, sun: size, mark = 24 }) {
  const half = mark * WIDE;
  const [lowest, highest] = [half + 1, width - half - 1];
  const keep = size / 2 + half + 1;
  const at = Math.max(lowest, Math.min(highest, home));
  if (Math.abs(at - sun) >= keep) return at;
  const side = at >= sun ? 1 : -1;
  const near = sun + side * keep;
  return near >= lowest && near <= highest ? near : sun - side * keep;
}

/** @param {string} id of the words, for the slider that they describe */
export function createShowerMark(id = 'play-shower-words') {
  const span = svg('path', {});
  const track = svg('svg', { class: 'play-shower-track', 'aria-hidden': 'true' });
  track.append(span);
  const cloud = svg('svg', { class: 'play-shower-cloud', viewBox: '0 0 24 20', 'aria-hidden': 'true' });
  cloud.append(svg('path', { class: 'play-shower-body', d: CLOUD }), svg('path', { class: 'play-shower-drops', d: DROPS }));
  const words = el('span', { class: 'play-unseen', id });
  const nodes = [track, cloud, words];
  /** @type {[number, number] | null} */
  let shower = null;
  let sizes = { width: 0, sun: 40, mark: 24 };
  let point = /** @type {(tick: number) => number[]} */ (() => [0, 0]);
  let sunAt = 0;

  /** The cloud alone moves as the sun goes by. */
  function hang() {
    if (!shower || !sizes.width) return;
    const x = beside(point((shower[0] + shower[1]) / 2)[0], sunAt, sizes);
    const y = Math.max(sizes.mark * HIGH + 1, point((shower[0] + shower[1]) / 2)[1] - sizes.mark * (0.5 + HIGH));
    const to = `translate(${x}px, ${y}px)`;
    if (cloud.style.transform !== to) cloud.style.transform = to;
  }

  function draw() {
    for (const node of [track, cloud]) node.style.display = shower && sizes.width ? '' : 'none';
    if (!shower) {
      words.textContent = '';
      return;
    }
    const [from, to] = shower;
    words.textContent = t('play.shower', { from: String(Math.floor(from / 100) + 8), to: String(Math.ceil(to / 100) + 8) });
    if (!sizes.width) return;
    const points = Array.from({ length: 9 }, (_, i) => point(from + ((to - from) * i) / 8));
    span.setAttribute('d', `M${points.map(([x, y]) => `${x} ${y}`).join('L')}`);
    hang();
  }

  return {
    nodes,
    id,
    /**
     * @param {{ width: number, sun: number, mark: number }} next sizes of the arc, the sun and a mark
     * @param {(tick: number) => number[]} on where the sun is at a tick
     */
    layout(next, on) {
      sizes = next;
      point = on;
      draw();
    },
    /** The sun moved. @param {number} x */
    sun(x) {
      sunAt = x;
      hang();
    },
    /** @param {[number, number] | null} next the ticks between which it rains */
    set(next) {
      if (next?.[0] === shower?.[0] && next?.[1] === shower?.[1]) return;
      shower = next ? [next[0], next[1]] : null;
      draw();
    },
    label: draw,
  };
}
