/** @file The drawings on the cards of water and grass, on the grid of the play screen. */
const card = (inside) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none"
 stroke="#173f45" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${inside}</svg>`)}`;

/** A pool with two waves on it. */
export const WATER_CARD = card('<path d="M5 24c0-13 14-15 22-12s17 1 16 13-10 15-20 15S5 37 5 24z" fill="#5fc4ee"/>'
  + '<path d="M13 23c3-3 6-3 9 0s6 3 9 0M17 31c3-3 6-3 9 0s6 3 9 0" stroke="#fff"/>');
/** The same patch with tufts of grass on it. */
export const GRASS_CARD = card('<path d="M5 28c0-9 14-12 22-10s17 1 16 10-10 13-20 13S5 38 5 28z" fill="#8bd36b"/>'
  + '<path d="M15 32l-3-8M17 32v-10M19 32l3-8M30 35l-3-7M32 35v-9M34 35l3-7"/>');
