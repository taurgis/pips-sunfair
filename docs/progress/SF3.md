# SF3: the sound from the shared engine

## 1. Status: done

The building blocks of the sound come from [pips-engine](https://github.com/taurgis/pips-engine) 0.6.2 (SF3a and SF3b of its plan, section 5a). `docs/architecture.md` section 9 says which files. Nothing a child hears changed. SF3 needs only the engine's sound, so it was done before SF1 (Pip), which is not done.

Two things stayed Sunfair's: `audio/index.js`, because the park round you is not in the engine's `createSound`, and `audio/effects.js`, because every step of an effect takes a voice of the shared budget, which the engine's `playEffect` does not do.

The download grows by about 8 kB (precache 17,313 to 17,320 KiB).

## 2. "Done when"

| Line | How it was checked | Result |
| --- | --- | --- |
| Nothing sounds different | `npm run compare:sound -- <before> <after>` in the engine, with the park of `tools/compare-sound.js`: every theme and effect, each place, the garden's two tunes, the three feasts, the Moonflower's waltz, the park round you and riding along | 751 seconds, each the same as a render of the old code (largest difference 0.000003) |
| The tests | All of `tests/audio/`, unchanged but for `express.test.js`: the box of the zither is named by its own table now | Green |
| The loudness | `node tools/sound-levels.mjs` | All targets met |

## 3. Lessons

No line in `docs/lessons.md` is SF3's. "Measure loudness" (A2, MU) still holds: see the table.

## 4. What I did not check

A real iPad or iPhone, and no ear has judged it: the check is that nothing changed.

## 5. Changes needed in files of others

None.

## 6. What would also suit the other Pip games

`MusicEngine` now takes `beside` and calls `everyStep`, and `compare:sound` plays a game's own `tools/compare-sound.js`.
