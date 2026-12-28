/**
 * The start screen, the settings and the park, opened on the built game on a
 * phone and a tablet, shared with the other games (pips-engine,
 * tools/check/screens.mjs). Sunfair has no map of levels.
 * Run: npm run screens [-- webkit]
 */
import axe from 'axe-core';
import playwright from 'playwright';
import * as vite from 'vite';
import { screensCli } from 'pips-engine/check/screens.mjs';

const screens = { start: null, settings: 'settings', play: 'play' };
await screensCli({ root: new URL('..', import.meta.url), playwright, vite, axe, screens });
