/**
 * @file The colours of the baked pictures. A picture holds numbers of this list, never colours, so that another row
 * of the list gives other colours for the same pictures (paint, themes). Also here, because a picture and its painter
 * must agree on them: how a picture says which way a point faces, and the suns of the baked shadows.
 *
 * 0: nothing. Then a run of four for each colour with a role. Then the ink lines. Then every other colour. New
 * colours go at the end, so that no picture changes its numbers.
 */

/** What may change colour. A theme or a paint replaces the colour of a role, in every model alike. */
export const ROLES = Object.freeze(['roof1', 'roof2', 'trim', 'post', 'base', 'car1', 'car2', 'cloth', 'leaf', 'bloom']);
/** The four numbers of the run of a role. */
const SHADES = Object.freeze({ base: 0, light: 1, dark: 2, ink: 3 });

/**
 * The number in the list of a role in one of its shades.
 * @param {string} role @param {'base'|'light'|'dark'|'ink'} [shade]
 */
export const roleNumber = (role, shade = 'base') => 1 + ROLES.indexOf(role) * 4 + SHADES[shade];

/** The colours of the roles as the models are made: row 0. */
const ROLE_COLOURS = Object.freeze({
  roof1: '#ff6a55', roof2: '#fff8ea', trim: '#ffd23e', post: '#fff3dc', base: '#e9d3a4',
  car1: '#5fc4ee', car2: '#8bd3a0', cloth: '#ff9dbb', leaf: '#6cc35a', bloom: '#ff8fae',
});

const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hexOf = (values) => `#${values.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

/** A colour, lighter, darker and its ink line. */
function run(hex) {
  const c = channels(hex);
  return [hex, hexOf(c.map((v) => v + (255 - v) * 0.2)), hexOf(c.map((v) => v * 0.88)), hexOf(c.map((v, i) => v * 0.36 + [14, 16, 34][i]))];
}

/** The ink lines round and inside all other colours. */
const INKS = [
  '#16273b', '#273553', '#442f32', '#213d72', '#274545', '#254279', '#20498a', '#68323a', '#574140', '#69383d',
  '#345643', '#265092', '#6a3e55', '#415263', '#305777', '#88373f', '#534978', '#84423f', '#6a4a66', '#665248',
  '#6b5731', '#416b48', '#535d73', '#6a5c3a', '#874a61', '#635e5c', '#396c91', '#685a92', '#696869', '#6a6875',
  '#875b78', '#7f664f', '#676b7e', '#886d2e', '#88743b', '#6a758d', '#81776c', '#87827e', '#87858e', '#878999',
];

/** Every colour without a role: skin, wood, metal, food, water and what a model has of its own. */
const FIXED = [
  '#aab6bd', '#b9c2c6', '#c8d0e2', '#d3dadd', '#e3ecf2', '#e6ecee', '#ffe6ee', '#e9f1f5', '#f2f8fc', '#fff8ea',
  '#fffaf0', '#ffffff', '#3b2417', '#5b3a22', '#6f4122', '#724f41', '#8d563d', '#8a5a34', '#8f5a34', '#b45315',
  '#9e5c3a', '#94643f', '#c35b19', '#c75e1a', '#cb621d', '#d1671f', '#a8744d', '#d16928', '#d66b22', '#db6e23',
  '#ff5a4a', '#df7225', '#e17426', '#df7528', '#d17749', '#e37527', '#df7634', '#c9803f', '#d97a42', '#e87929',
  '#e67b2f', '#ea7a2a', '#ff6a55', '#c08a55', '#ee7d2b', '#e97f38', '#db8253', '#f07f2c', '#ef8031', '#c78d5c',
  '#c98f5a', '#d58964', '#e08a4e', '#e78850', '#f18a49', '#ff8f2e', '#ff8f3e', '#f2955f', '#d9a373', '#ff8f7d',
  '#ff8f86', '#ff9c3a', '#e6a17c', '#e5aa89', '#f4a77c', '#f2ab6c', '#e0b183', '#e0b398', '#f5ae85', '#ffab9a',
  '#f0c1a2', '#f1cdb1', '#fad9bc', '#ffd9c9', '#c9a26a', '#ffb02e', '#e8b36a', '#ffb52e', '#f0b566', '#d9c79a',
  '#ffc928', '#ffd23e', '#f0cf8a', '#e9d3a4', '#ffd84d', '#ffd27a', '#f3d9a8', '#e9dcc3', '#ffe06b', '#f7dda0',
  '#ffe08a', '#f2dfc6', '#ffe1a0', '#f0e7d0', '#ffe6c4', '#fbe7cd', '#ffe9b8', '#ffe9bd', '#f4ecd5', '#fff0cf',
  '#fdf0d8', '#fff3c9', '#fff3dc', '#fff6de', '#b9e28d', '#c4e86f', '#4d9a3f', '#4d9a4a', '#5fa84c', '#5fb552',
  '#6cc35a', '#7acb66', '#8bc46a', '#8bd36f', '#c9ecab', '#3f7a5c', '#3f8f47', '#3f8f5a', '#7cc7a0', '#8bd3a0',
  '#3f9a7c', '#4f9a86', '#5fbf98', '#7fb8a4', '#173f45', '#5b7a8c', '#2f9de0', '#19b8d0', '#8aa4ba', '#5fb7e8',
  '#5fc4ee', '#9fb0ba', '#9db4c6', '#6fd0f0', '#a9bccb', '#8bd3f5', '#8fdcf2', '#c4d6e6', '#c9dae6', '#c6eefb',
  '#2f4767', '#3d5a80', '#2f7de0', '#6a6fc0', '#3d8bf2', '#8595ae', '#a9adf0', '#a9b7cc', '#b9c2d6', '#bfcadb',
  '#c79bf0', '#6d2a2b', '#c9485f', '#ff7a9d', '#ff7d8f', '#ff7f9c', '#e88fa2', '#ff8fae', '#ff9dbb', '#ff9fb4',
  '#ffb1c2', '#ffb9c6', '#ffb9cb', '#ffc3d0', '#ffd9e4',
];

export const FIRST_INK = 1 + ROLES.length * 4;
export const FIRST_FIXED = FIRST_INK + INKS.length;

/** Row 0: `PALETTE[number]`. At most 256, because a picture holds a number in one byte. */
export const PALETTE = Object.freeze(['#000000', ...ROLES.flatMap((role) => run(ROLE_COLOURS[role])), ...INKS, ...FIXED]);

/**
 * Another row of the list: the same colours, but these roles in other ones.
 * @param {Partial<Record<string, string>>} colours role to `#rrggbb`
 */
export function paletteRow(colours) {
  const row = [...PALETTE];
  for (const [role, hex] of Object.entries(colours)) row.splice(roleNumber(role), 4, ...run(hex));
  return row;
}

/** The paints that a child can choose, in the order of the picker. Paint 0 is how the thing was made. */
export const PAINTS = Object.freeze([
  {},
  { roof1: '#3d8bf2', cloth: '#5fc4ee', car1: '#3d8bf2', car2: '#ffd23e' },
  { roof1: '#5fb07a', cloth: '#8bd3a0', car1: '#5fb07a', car2: '#fff3c9' },
  { roof1: '#b06be0', cloth: '#c79bf0', car1: '#b06be0', car2: '#ff9dbb' },
  { roof1: '#ffb02e', cloth: '#ffd23e', car1: '#ff8f3e', car2: '#5fc4ee', trim: '#ff6a55' },
  { roof1: '#ff7a9d', cloth: '#ffb9c6', car1: '#ff7a9d', car2: '#c79bf0' },
]);

/* -------------------------------------------------------- which way a point faces (the green of a picture) */

/** A light by itself, and an ink line. All other codes are directions. */
export const CODE_LAMP = 0;
export const CODE_INK = 1;

/** Towards the child, who looks from the south and from 30 degrees above. */
const VIEW = Object.freeze([0.6124, 0.5, 0.6124]);

/** 254 directions that can be seen: up, the two visible sides, straight at the child, then spread evenly. */
function directions() {
  const out = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [...VIEW]];
  // points spread over the part of a ball that faces the child, a little past its edge
  const [ux, uy, uz] = VIEW;
  const right = [Math.SQRT1_2, 0, -Math.SQRT1_2];
  const up = [uy * right[2] - uz * right[1], uz * right[0] - ux * right[2], ux * right[1] - uy * right[0]];
  const n = 254 - out.length;
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const h = 1 - (1.2 * (i + 0.5)) / n; // 1: at the child; -0.2: just past the edge
    const r = Math.sqrt(1 - h * h);
    const a = i * golden;
    out.push(VIEW.map((v, k) => v * h + right[k] * r * Math.cos(a) + up[k] * r * Math.sin(a)));
  }
  return Object.freeze(out.map((d) => Object.freeze(d)));
}

/** `DIRECTIONS[code - 2]` is the direction of a code from 2 to 255, as [x, up, y]. */
export const DIRECTIONS = directions();

/* ------------------------------------------------------------------ the suns of the 13 baked shadows */

export const SHADOW_SUNS = 13;

/** The direction to the sun, as [x, up, y], for shadow `k`: 0 the first light of the day, 12 the last. */
export function shadowSun(k) {
  const a = (k / (SHADOW_SUNS - 1)) * Math.PI;
  const side = Math.cos(a) * 0.95;
  const height = 0.42 + 0.95 * Math.sin(a);
  const front = 0.42;
  const v = [(side + front) * Math.SQRT1_2, height, (-side + front) * Math.SQRT1_2];
  const length = Math.hypot(...v);
  return v.map((x) => x / length);
}
