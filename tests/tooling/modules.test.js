/** Every module of docs/architecture.md section 2 is there and offers what its interface names. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { root } from '../helpers/files.mjs';

const MODULES = {
  'shared/catalog/index.js': ['RIDES', 'THINGS'],
  'shared/iso.js': ['toPixel', 'fromPixel'],
  'shared/clock.js': ['DAY_TICKS', 'hourOf'],
  'shared/palette.js': ['PALETTE'],
  'shared/animals.js': ['ANIMALS'],
  'shared/pace.js': ['createPace'],
  'shared/play-time.js': ['limitReached'],
  'shared/settings.js': ['QUALITY_CHOICES'],
  'core/world/index.js': ['worldOf'],
  'core/park/index.js': ['createPark', 'packPark', 'readPark'],
  'core/day/index.js': ['planDay', 'pack', 'unpack'],
  'core/coaster/index.js': ['trackOf', 'trainAt'],
  'core/wishes/index.js': ['GUESTS', 'wishDone'],
  'worker/index.js': ['createDayMaker'],
  'render/gl/index.js': ['createPainter'],
  'render/sky/index.js': ['lightAt'],
  'render/land/index.js': ['createLand'],
  'render/crowd/index.js': ['createCrowd'],
  'render/rides/index.js': ['SHOWS'],
  'render/track/index.js': ['createTrack'],
  'render/giants/index.js': ['createGiants'],
  'render/pip/index.js': ['createPip'],
  'render/park/index.js': ['createParkView'],
  'render/along/index.js': ['createAlong'],
  'input/index.js': ['createFingers'],
  'audio/index.js': ['createAudio'],
  'i18n/index.js': ['t', 'setLocale', 'registerMessages'],
};

for (const [path, names] of Object.entries(MODULES)) {
  test(`${path} offers ${names.join(', ')}`, async () => {
    const module = await import(pathToFileURL(join(root, 'src', path)));
    assert.deepEqual(names.filter((name) => module[name] === undefined), []);
  });
}
