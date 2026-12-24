/**
 * @file Pip of the park as a flat drawing: the fox of Pip's Burrow from the front, with his wide white eyes, blush,
 * cheek tufts, pointed muzzle and turquoise scarf, and his paw with its dark sock. Pieces of SVG as text, for
 * `art.mjs`. Every other Pip game draws him flat too, with the same scarf and the same ink line.
 */

export const INK = '#173f45';
export const FUR = '#f4862f';
const CREAM = '#fff6de';
const SOCK = '#4a2a1c';
const SCARF = '#19b8d0';
const BLUSH = '#ff9d90';

/** The ink line of a shape, `w` wide. */
export const line = (w) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

/** A drawing moved to `x y`, made `s` times as large and turned `r` degrees. */
export const at = (x, y, s, body, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${body}</g>`;

const SKULL = 'M0-76C58-76 96-46 98-2C100 14 108 24 122 34C110 36 104 40 104 40C106 46 110 50 116 53C100 56 92 58 92 58'
  + 'C76 82 42 96 0 96S-76 82-92 58C-92 58-100 56-116 53C-110 50-106 46-104 40C-104 40-110 36-122 34'
  + 'C-108 24-100 14-98-2C-96-46-58-76 0-76z';

/** The white of his cheeks and chin, with the orange of his forehead running down between his eyes to his nose. */
const CHEEKS = 'M-98 6C-76 6-52 8-34 20C-20 30-16 12-11-2L11-2C16 12 20 30 34 20C52 8 76 6 98 6C101 18 110 27 122 34'
  + 'C110 36 104 40 104 40C106 46 110 50 116 53C100 56 92 58 92 58C76 82 42 96 0 96S-76 82-92 58'
  + 'C-92 58-100 56-116 53C-110 50-106 46-104 40C-104 40-110 36-122 34C-110 27-101 18-98 6z';

/** One ear, `s` -1 for his right and 1 for his left, with its dark tip. */
const ear = (s, w) => [
  `<path d="M${s * 30}-52C${s * 46}-92 ${s * 72}-122 ${s * 92}-128C${s * 106}-100 ${s * 106}-62 ${s * 94}-24z" fill="${FUR}" ${line(w)}/>`,
  `<path d="M${s * 92}-128C${s * 80}-124 ${s * 66}-110 ${s * 56}-96L${s * 74}-100L${s * 80}-88L${s * 102}-88`
    + `C${s * 101}-103 ${s * 97}-117 ${s * 92}-128z" fill="${INK}"/>`,
  `<path d="M${s * 52}-54C${s * 62}-74 ${s * 74}-88 ${s * 85}-92C${s * 90}-74 ${s * 90}-56 ${s * 84}-38z" fill="${CREAM}"/>`,
].join('');

const eye = (s, w) => [
  `<ellipse cx="${s * 41}" cy="-14" rx="24" ry="28" fill="#fff" ${line(w * 0.55)}/>`,
  `<ellipse cx="${s * 39}" cy="-12" rx="17" ry="22" fill="${INK}"/>`,
  `<circle cx="${s * 39 + 7}" cy="-21" r="7" fill="#fff"/>`,
].join('');

const smile = (w) => `<path d="M0 48v10m0 0c-7 11-20 11-25 1m25-1c7 11 20 11 25 1" fill="none" ${line(w * 0.7)}/>`;
const laugh = (w) => `<path d="M-24 54Q0 62 24 54Q18 84 0 84T-24 54z" fill="#6d2a2b" ${line(w * 0.6)}/>`
  + '<path d="M-12 76Q0 66 12 76Q6 83 0 83T-12 76z" fill="#ff8f86"/>';

/**
 * His head, round 0 0: 244 wide, from -128 (ear tips) to 96 (chin). `w` is the ink line.
 * @param {{ open?: boolean, w?: number }} [look] `open`: he laughs
 */
export const head = ({ open = false, w = 9 } = {}) => [
  ear(-1, w), ear(1, w),
  `<path d="${SKULL}" fill="${FUR}" ${line(w)}/>`,
  `<path d="${CHEEKS}" fill="${CREAM}"/>`,
  `<path d="${SKULL}" fill="none" ${line(w)}/>`,
  eye(-1, w), eye(1, w),
  `<ellipse cx="-70" cy="30" rx="15" ry="10" fill="${BLUSH}"/><ellipse cx="70" cy="30" rx="15" ry="10" fill="${BLUSH}"/>`,
  `<path d="M-17 24C-17 16 17 16 17 24C17 34 7 45 0 46C-7 45-17 34-17 24z" fill="${INK}"/>`,
  '<ellipse cx="-5" cy="24" rx="6" ry="3.5" fill="#fff" opacity="0.8"/>',
  open ? laugh(w) : smile(w),
].join('');

/** His scarf, which goes under his head: a band round the neck and one end hanging, down to 166. */
export const scarf = (w = 9) => `<path d="M-66 74C-30 104 30 104 66 74L80 108C36 140-36 140-80 108z" fill="${SCARF}" ${line(w)}/>`
  + `<path d="M34 114C56 110 72 122 76 142C78 158 66 168 52 160C40 150 30 132 34 114z" fill="${SCARF}" ${line(w)}/>`;

/** A paw with its dark sock, pointing up, round 0 0 at the pads. */
export const paw = (w = 9) => `<path d="M-24 70C-24 40-30 22-30 6C-30-14-16-26 0-26S30-14 30 6C30 22 24 40 24 70z" fill="${SOCK}" ${line(w)}/>`
  + `<path d="M-12-22v14M11-23v14" fill="none" stroke="${CREAM}" stroke-width="5" stroke-linecap="round" opacity="0.85"/>`;
