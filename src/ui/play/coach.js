/**
 * @file What Pip says, and the picture that says the same in his bubble: a child who does not read sees what is
 * meant (docs/onboarding.md). His hand is coach-hand.js; when he speaks is app/coach.js.
 */
import { registerMessages } from '../../i18n/index.js';
import { pipEmblem } from '../base/brand.js';
import { el } from '../base/dom.js';
import words from './coach-words.js';
import { picture } from './pictures/index.js';

/** @typedef {import('../../contracts.js').Line} Line */

registerMessages('coach', words);

/** The events whose words are kept here. The others (help, refusals of building) are the play screen's own. */
const OWN = new Set(Object.keys(words.nl).filter((name) => name !== 'refuse'));

/**
 * @param {string} event a line of coach-words.js, 'refused', 'point', 'nice' or 'rest'
 * @param {string} [why] the refusal
 * @returns {Line}
 */
export function coachLine(event, why) {
  if (event === 'refused') return { key: why && why in words.nl.refuse ? `coach.refuse.${why}` : `play.refuse.${why}` };
  return { key: OWN.has(event) ? `coach.${event}` : `play.say.${event}` };
}

/** The picture of each line: a name of pictures/, Pip's face, or one of the two drawn here. */
export const ART = Object.freeze({
  hello: 'pip', gate: 'pip', faster: 'faster', back: 'sunrise', photo: 'photo', flowers: 'tulip', ahead: 'faster',
  clouds: 'cloud', trackHow: 'track', thirstyHow: 'drinks', paperHow: 'bin', lettersHow: 'sunrise', warmHow: 'tree',
  rainHow: 'need-wet', toiletHow: 'toilet', themeHow: 'gift', trainHow: 'track', waterHow: 'sea',
  welcome: 'rides', place: 'rides', another: 'rides', onemore: 'cart', coming: 'friend', all: 'smile', balloon: 'balloon',
  hungry: 'need-hungry', stall: 'icecream',
  follow: 'eye', sun: 'sunrise', evening: 'moon', track: 'chest', along: 'along', noride: 'along', wake: 'cloud', thirsty: 'need-thirsty', gift: 'bow',
  paper: 'bin', letters: 'sunrise', warm: 'need-hot', rain: 'need-wet', toilet: 'need-toilet', guest: 'friend', theme: 'gift',
  pause: 'rides', rails: 'track', dream: 'heart', train: 'track', toot: 'smile', water: 'sea',
  'refuse.no-room': 'room', 'refuse.clouds': 'cloud', 'refuse.sea': 'sea', 'refuse.no-friend': 'bench', 'refuse.cart-empty': 'cart',
  'refuse.train-room': 'room', 'refuse.train-offer': 'track', 'refuse.coaster-carry': 'room',
});

/** A chest with its lid up and the ends of rails in it. */
const CHEST = '<path d="M7 24h34v17H7z" fill="#c98a4b"/><path d="M7 24 12 9h24l5 15" fill="#e2a85f"/><path d="M14 24 18 13M26 24l4-13"'
  + ' stroke="#8f9aa3" stroke-width="4"/><path d="M15 20h6M28 19h6" stroke="#8f9aa3"/><path d="M7 30h34M24 30v5"/>';

function chest() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const attributes = {
    viewBox: '0 0 48 48', class: 'play-picture', 'aria-hidden': 'true', focusable: 'false', 'data-picture': 'chest', fill: 'none',
    stroke: '#173f45', 'stroke-width': '2.6', 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
  };
  for (const [key, value] of Object.entries(attributes)) svg.setAttribute(key, value);
  svg.innerHTML = CHEST;
  return svg;
}

/** The picture of a line, or null when the bubble keeps its own. @param {string} key */
export function bubbleArt(key) {
  if (!key.startsWith('coach.')) return null;
  const name = ART[key.slice('coach.'.length)];
  if (!name) return null;
  if (name === 'chest') return chest();
  if (name === 'pip') return el('span', { class: 'play-say-pip' }, [pipEmblem()]);
  // A balloon with an ice cream in it, as it hangs over the park.
  return name === 'balloon' ? el('span', { class: 'play-mini-balloon' }, [picture('need-hungry')]) : picture(name);
}
