/**
 * The quick check (`npm run quick`, run by the pre-commit hook): lint, types, dead code and the tests that
 * belong to what changed since origin/develop. Of a long test file whose own code did not change it runs a part
 * (`LONG`). GitHub runs everything. How it chooses is the engine's (`pips-engine/check/quick.mjs`).
 */
import { fileURLToPath } from 'node:url';
import { quickCli } from 'pips-engine/check/quick.mjs';

/**
 * The test files that take more than ten seconds, each with the starts of the paths it measures. When none of
 * those changed, it gets only a part of its cases here (`partOnly` in the file). `npm run verify` and GitHub
 * always run all of them.
 */
const PARK = ['src/core/park/', 'src/core/coaster/', 'src/core/train/'];
const DAY = ['src/core/day/', 'src/core/train/', 'tools/clip/', 'tools/train/'];
const GUESTS = ['src/core/wishes/', 'src/core/day/guests.js', 'tools/clip/'];
const RIDE = ['src/render/rides/form', 'art/kit/', 'art/models/rides/form', 'tools/bake/'];
const BAKE = ['tools/bake/', 'art/kit/', 'art/models/animals/'];
const FLOWER = [...RIDE, 'src/render/rides/moonflower', 'src/shared/catalog/rides/moonflower', 'art/models/rides/mo', 'art/baked/garden/mo'];
export const LONG = [
  ['tests/app/first-day.test.js', ['src/app/coach', 'src/app/sun.js']],
  ['tests/app/free-island.test.js', ['tools/clip/', 'src/core/world/']],
  ['tests/core/park/random.test.js', PARK],
  ['tests/core/park/gifts.test.js', PARK],
  ['tests/core/park/water.test.js', PARK],
  ['tests/core/train/day.test.js', DAY],
  ['tests/core/wishes/clip.test.js', GUESTS],
  ['tests/core/wishes/wishes.test.js', GUESTS],
  ['tests/core/train/park.test.js', PARK],
  ['tests/render/rides/carousel.test.js', [...RIDE, 'src/render/rides/carousel', 'src/shared/catalog/rides/carousel', 'src/shared/seats',
    'art/models/rides/carousel', 'art/models/animals/', 'tools/ride-sheet/']],
  ['tests/render/rides/moonflower-fit.test.js', FLOWER],
  ['tests/render/rides/moonflower-smooth.test.js', FLOWER],
  ['tests/render/rides/sunflower-wheel.test.js', [...RIDE, 'src/render/rides/sunflower-wheel', 'src/render/crowd/looks',
    'src/shared/catalog/rides/sunflower', 'art/models/rides/sunflower', 'art/models/animals/']],
  ['tests/render/rides/sun-clock.test.js', [...RIDE, 'src/render/rides/sun-clock', 'src/shared/catalog/rides/sun-clock', 'src/app/noises.js',
    'src/audio/noises/', 'art/models/rides/sun-clock', 'art/models/rides/hours/', 'art/models/animals/', 'tools/ride-sheet/']],
  ['tests/render/rides/swing-boat.test.js', [...RIDE, 'src/render/rides/swing-boat', 'src/render/crowd/looks', 'src/render/along/',
    'src/shared/catalog/rides/swing-boat', 'art/models/rides/swing-boat', 'art/models/rides/faces', 'art/models/animals/']],
  ['tests/render/rides/chair-swing.test.js', [...RIDE, 'src/render/rides/chair-swing', 'src/render/crowd/looks', 'src/render/along/',
    'src/shared/catalog/rides/chair-swing', 'art/models/rides/chair-swing', 'art/models/rides/faces', 'art/models/animals/']],
  ['tests/render/rides/lily-boats.test.js', [...RIDE, 'src/render/rides/lily-boats', 'src/shared/catalog/rides/lily-boats', 'src/core/park/boats',
    'src/core/park/pour', 'src/core/park/water', 'art/models/rides/lily-boats', 'art/models/animals/']],
  ['tests/render/giants/elephant.test.js', [...RIDE, 'src/render/rides/elephant', 'src/shared/elephant/',
    'src/shared/catalog/rides/elephant', 'art/models/giants/elephant']],
  ['tests/render/trains/train.test.js', [...BAKE, 'src/core/train/', 'src/render/trains/', 'art/models/train/', 'tools/ride-sheet/']],
  ['tests/tools/bake/bake.test.js', [...BAKE, 'art/models/pip']],
  ['tests/tools/bake/live.test.js', BAKE],
  ['tests/tools/bake/shapes.test.js', [...BAKE, 'art/models/pip']],
  ['tests/tools/pack/pack.test.js', ['tools/bake/', 'tools/pack/', 'art/baked/']],
];

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  quickCli({ root: new URL('../', import.meta.url), base: 'origin/develop', long: LONG });
}
