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

// The start screen stays up while the park loads: `until` waits until it has gone.
const screens = { start: null, settings: 'settings', play: { open: 'play', until: '.home[hidden]' } };
await screensCli({ root: new URL('..', import.meta.url), playwright, vite, axe, screens });
