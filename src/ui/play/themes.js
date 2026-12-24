/**
 * @file The words and drawings of the button that dresses the park up (docs/themes.md), on the grid of the other
 * drawings of the play screen (pictures/index.js).
 */
import { registerMessages } from '../../i18n/index.js';

registerMessages('feast', {
  nl: { tab: 'Feest', christmas: 'Kerst', lunar: 'Chinees Nieuwjaar', halloween: 'Halloween', undressed: 'Zonder', whole: 'Heel het park' },
  en: { tab: 'Party', christmas: 'Christmas', lunar: 'Chinese New Year', halloween: 'Halloween', undressed: 'None', whole: 'Whole park' },
});

const STAR = (x, y, r) => {
  const points = Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI) / 5;
    const far = i % 2 ? r * 0.45 : r;
    return `${(x + Math.sin(a) * far).toFixed(1)} ${(y - Math.cos(a) * far).toFixed(1)}`;
  });
  return `<path d="M${points.join('L')}z" fill="#ffd23e"/>`;
};
const FIR = '<path d="M21 40h6v5h-6z" fill="#a8744d"/><path d="M24 10l9 11h-4l8 10h-5l8 10H8l8-10h-5l8-10h-4z" fill="#3f9a63"/>';
const ball = (x, y, fill) => `<circle cx="${x}" cy="${y}" r="2.6" fill="${fill}" stroke-width="1.6"/>`;

/* A round red lantern with gold ribs and a tassel, and a small blossom. */
const LANTERN = '<path d="M24 4v7" /><ellipse cx="24" cy="24" rx="15" ry="13" fill="#e8343c"/>'
  + '<path d="M24 11c-9 6-9 20 0 26c9-6 9-20 0-26" fill="none" stroke="#ffc928"/>'
  + '<path d="M17 9h14v4H17zM17 35h14v4H17z" fill="#ffc928"/><path d="M24 39v6M21 45h6" stroke="#ffc928"/>';
const PETALS = [0, 1, 2, 3, 4].map((i) => {
  const a = (i * Math.PI * 2) / 5;
  return `<circle cx="${(39 + Math.sin(a) * 4).toFixed(1)}" cy="${(12 - Math.cos(a) * 4).toFixed(1)}" r="3.4" fill="#ff9dbb" stroke-width="1.4"/>`;
}).join('') + '<circle cx="39" cy="12" r="2" fill="#ffd23e" stroke-width="1"/>';
/* A pumpkin that laughs, with a pointed hat. */
const PUMPKIN = '<ellipse cx="24" cy="31" rx="18" ry="13" fill="#ff8f2e"/><path d="M15 21c-5 6-5 15 0 21M33 21c5 6 5 15 0 21" fill="none"/>'
  + '<path d="M13 20h22l-3-3H16z" fill="#8a5fd0"/><path d="M17 17 25 3l3 5-1 9z" fill="#8a5fd0"/>'
  + '<path d="M14 29q4-5 8 0M26 29q4-5 8 0" fill="none"/><path d="M15 34q9 11 18 0q-9 4-18 0z" fill="#ffd84d"/>';

export default {
  feast: '<path d="M4 12c10 8 30 8 40 0"/><path d="M9 15l4 11 5-8z" fill="#ff6a55"/><path d="M20 18l4 11 4-11z" fill="#5fc4ee"/>'
    + '<path d="M30 18l5 8 4-11z" fill="#8bd3a0"/>' + STAR(24, 37, 9),
  christmas: FIR + STAR(24, 9, 7) + ball(21, 26, '#ff6a55') + ball(29, 34, '#ffd23e') + ball(18, 37, '#5fc4ee'),
  lunar: LANTERN + PETALS,
  halloween: PUMPKIN,
  undressed: '<circle cx="24" cy="24" r="17" fill="#fff8ea"/><path d="M12 36 36 12"/>',
  whole: '<path d="M4 31l20-11 20 11-20 11z" fill="#8bd36f"/><path d="M4 31v3l20 11 20-11v-3" fill="#c9a26a"/>'
    + STAR(12, 15, 7) + STAR(25, 8, 7) + STAR(37, 17, 7),
};
