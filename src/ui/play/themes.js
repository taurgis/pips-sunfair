/**
 * @file The words and drawings of the button that dresses the park up (docs/themes.md), on the grid of the other
 * drawings of the play screen (pictures/index.js).
 */
import { registerMessages } from '../../i18n/index.js';

registerMessages('feast', {
  nl: { tab: 'Feest', christmas: 'Kerst', undressed: 'Zonder', whole: 'Heel het park' },
  en: { tab: 'Party', christmas: 'Christmas', undressed: 'None', whole: 'Whole park' },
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

export default {
  feast: '<path d="M4 12c10 8 30 8 40 0"/><path d="M9 15l4 11 5-8z" fill="#ff6a55"/><path d="M20 18l4 11 4-11z" fill="#5fc4ee"/>'
    + '<path d="M30 18l5 8 4-11z" fill="#8bd3a0"/>' + STAR(24, 37, 9),
  christmas: FIR + STAR(24, 9, 7) + ball(21, 26, '#ff6a55') + ball(29, 34, '#ffd23e') + ball(18, 37, '#5fc4ee'),
  undressed: '<circle cx="24" cy="24" r="17" fill="#fff8ea"/><path d="M12 36 36 12"/>',
  whole: '<path d="M4 31l20-11 20 11-20 11z" fill="#8bd36f"/><path d="M4 31v3l20 11 20-11v-3" fill="#c9a26a"/>'
    + STAR(12, 15, 7) + STAR(25, 8, 7) + STAR(37, 17, 7),
};
