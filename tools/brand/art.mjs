/**
 * @file The drawing of the game: the icon, Pip as the sun, the name and the colours. The series rule is Pip's face
 * from the front plus the one thing of this game, on one flat colour: here Pip rides in the front car of the coaster.
 * Change it here and run `npm run images`: that redraws the icons, the launch images and the drawings in
 * index.html (loading screen, name on the start screen, error screen, Pip's button and the sign over him).
 */
import { MAIN, NAME_WIDTH, SUN_AT, TOP } from './name.mjs';
import { at, FUR, head, INK, line, paw, scarf } from './pip.mjs';

/** The one flat colour behind the icon: plum, which no other Pip game uses. */
export const GROUND = '#7a4b9d';
const SUN = '#ffd23e';
const SUN_PALE = '#ffe88a';
/** The yellow line under the name, as in the series. */
const RULE = '#ffc53d';
const PAPER = '#fffbf1';

const CAR_RED = '#e0533d';
const TRACK = '#2f7fd6';
/** The hill of the coaster. It runs on far past the square, so that a smaller drawing of it still reaches the edge. */
const HILL = 'M-100 680C40 440 150 386 256 386S472 440 612 680';
/** His forelegs, up in the air from inside the car. */
const LEGS = 'M150 330C104 300 82 232 88 160M362 330C408 300 430 232 424 160';

/** The picture of the icon, on a square of 512: Pip in the front car of the coaster, paws up, over the top of the hill. */
const PICTURE = [
  `<path d="${HILL}" fill="none" stroke="${INK}" stroke-width="40"/>`,
  `<path d="${HILL}" fill="none" stroke="${TRACK}" stroke-width="22"/>`,
  `<path d="M86 452V700M172 402V700M340 402V700M426 452V700" fill="none" stroke="${PAPER}" stroke-width="15" stroke-linecap="round"/>`,
  `<path d="${LEGS}" fill="none" stroke="${INK}" stroke-width="58" stroke-linecap="round"/>`,
  `<path d="${LEGS}" fill="none" stroke="${FUR}" stroke-width="40" stroke-linecap="round"/>`,
  at(87, 132, 1, paw(9), -8),
  at(425, 132, 1, paw(9), 8),
  at(256, 196, 1.14, scarf(8) + head({ open: true, w: 8 })),
  `<path d="M104 312C150 292 362 292 408 312L384 420C340 440 172 440 128 420z" fill="${CAR_RED}" ${line(9)}/>`,
  `<path d="M112 346C176 364 336 364 400 346" fill="none" stroke="${SUN}" stroke-width="18" stroke-linecap="round"/>`,
  `<circle cx="160" cy="438" r="24" fill="${PAPER}" ${line(9)}/><circle cx="352" cy="438" r="24" fill="${PAPER}" ${line(9)}/>`,
];

/** Pip as the sun, as on the start screen of the series: his head in the disc, in a box of 132 by 136. */
const EMBLEM = [
  `<g fill="${SUN_PALE}" ${line(3)}>`,
  ...Array.from({ length: 8 }, (_, i) => `  <path transform="rotate(${i * 45} 60 58)" d="M54 6 60-10 66 6z"/>`),
  '  <circle cx="60" cy="58" r="50"/>',
  '</g>',
  at(60, 56, 0.36, scarf(10) + head({ w: 10 })),
];

/** Cream letters with ink behind them, for every sky. */
const letters = (d) => `<path fill="${PAPER}" stroke="${INK}" stroke-width="14" stroke-linejoin="round" paint-order="stroke" d="${d}"/>`;

/** The name with the yellow line of the series under it, and a small sun in the U. */
const NAME = [
  letters(TOP),
  `<rect x="0" y="238" width="${NAME_WIDTH}" height="22" rx="11" fill="${RULE}"/>`,
  letters(MAIN),
  `<g transform="translate(${SUN_AT.x} ${SUN_AT.y})" fill="${RULE}" stroke="${INK}" stroke-linejoin="round">`,
  ...Array.from({ length: 8 }, (_, i) => `  <path transform="rotate(${i * 45})" d="M-11-24L0-41L11-24z" stroke-width="5"/>`),
  '  <circle r="23" stroke-width="6"/>',
  '</g>',
];

/** What each drawing fills; the screens use the same numbers. */
export const BOXES = { pip: '-6 -12 132 136', name: `-10 -14 ${NAME_WIDTH + 20} 284` };

/**
 * The square icon, 512 wide. A maskable icon keeps Pip and his car inside the circle that every launcher keeps (four
 * fifths of the width), so it is drawn smaller.
 * @param {{ rounded?: boolean, maskable?: boolean }} [look]
 */
export function iconSvg({ rounded = false, maskable = false } = {}) {
  const picture = maskable ? ['  <g transform="translate(256 256) scale(0.8) translate(-256 -256)">', ...PICTURE, '  </g>'] : PICTURE;
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">',
    `  <clipPath id="edge"><rect width="512" height="512"${rounded ? ' rx="112"' : ''}/></clipPath>`,
    '  <g clip-path="url(#edge)">',
    `  <rect width="512" height="512" fill="${GROUND}"/>`,
    ...picture.map((part) => `  ${part}`),
    '  </g>',
    '</svg>',
    '',
  ].join('\n');
}

/** Where a line of SVG may be broken: at a space, between two tags, and in a path before its next command. */
const BREAK = / |(?<=>)(?=<)|(?<=[\dz])(?=[MCSLHVQZ])/g;

/** A long line of SVG as several of at most `width`, which draw the same (no line of the game is longer than 160). */
function fold(text, width = 150) {
  if (text.length <= width) return [text];
  const fits = [...text.matchAll(BREAK)].filter((found) => found.index > 20 && found.index <= width);
  if (!fits.length) return [text];
  const { index, 0: space } = fits[fits.length - 1];
  return [text.slice(0, index), ...fold(`          ${text.slice(index + space.length)}`, width)];
}

/** The drawings as index.html holds them, once, for every screen to use. */
export function drawings() {
  const group = (id, lines) => [`      <g id="${id}">`, ...lines.flatMap((part) => fold(`        ${part}`)), '      </g>'];
  return [
    '  <svg width="0" height="0" style="position:absolute" aria-hidden="true">',
    '    <defs>',
    ...group('pip-emblem', EMBLEM),
    ...group('pip-name', NAME),
    '    </defs>',
    '  </svg>',
  ].join('\n');
}

/** Screens of iPhones and iPads: width and height in points, upright, and pixels per point. */
const DEVICES = [
  [320, 568, 2], [375, 667, 2], [414, 736, 3], [375, 812, 3], [414, 896, 2], [414, 896, 3],
  [390, 844, 3], [428, 926, 3], [393, 852, 3], [430, 932, 3], [402, 874, 3], [420, 912, 3], [440, 956, 3],
  // iPhone Duo, closed and open.
  [466, 678, 3], [669, 951, 3],
  [744, 1133, 2], [768, 1024, 2], [810, 1080, 2], [834, 1112, 2], [820, 1180, 2], [834, 1194, 2],
  [834, 1210, 2], [1024, 1366, 2], [1032, 1376, 2],
];

/** Each device upright and on its side, because a child often holds an iPad sideways. */
export const LAUNCH = DEVICES.flatMap(([width, height, ratio]) => ['portrait', 'landscape'].map((orientation) => {
  const [w, h] = orientation === 'portrait' ? [width, height] : [height, width];
  return { width, height, ratio, orientation, view: { width: w, height: h }, file: `splash/splash-${w * ratio}x${h * ratio}.png` };
}));

/** iOS shows a launch image only if one of these fits the device exactly. */
const launchLinks = () => LAUNCH.map(({ width, height, ratio, orientation, file }) =>
  `  <link rel="apple-touch-startup-image" href="./${file}"\n    media="(device-width: ${width}px) and (device-height: ${height}px)`
  + ` and (-webkit-device-pixel-ratio: ${ratio}) and (orientation: ${orientation})">`).join('\n');

/** Put `text` between the lines `<!-- name -->` and `<!-- /name -->`. */
function between(html, name, text) {
  const pattern = new RegExp(`(<!-- ${name} -->\\n)(?:[\\s\\S]*?\\n)??([ \\t]*<!-- /${name} -->)`);
  if (!pattern.test(html)) throw new Error(`index.html: the ${name} marks are missing`);
  return html.replace(pattern, (_, open, close) => `${open}${text}\n${close}`);
}

export const withDrawings = (html) => between(between(html, 'launch-images', launchLinks()), 'drawings', drawings());
