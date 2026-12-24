/**
 * Whether `npm run quick` asks this long test file for a part of its cases only. It does so when nothing that the
 * file measures has changed (`LONG` in tools/quick.mjs). `npm run verify` and GitHub always get all of them.
 */
export const partOnly = (url) => (process.env.PIP_PART ?? '').split(',').some((file) => file !== '' && url.endsWith(`/${file}`));
