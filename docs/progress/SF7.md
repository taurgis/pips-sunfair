# SF7: the save from the engine

## 1. Status: done

`src/platform/store.js` no longer reads and writes the save itself. It hands [pips-engine](https://github.com/taurgis/pips-engine) (0.34.0, commit `e08ecf4e1015ec10bc272ced34965c8cc539b116`) the key, the name in every copy and what differs for a fair: the photos written small (`pack`, `unpack`), the longest save and what gives way (`longest`, `shorten`), a newer save that is left alone (`keepNewer`) and three texts that are not checked twice (`remember`). `photoIds()` stays here, on `readBoth()`. `save-shape.js` and `save-text.js` are as they were. The key, `VERSION` and the order of the fields did not change. No new ride, park or screen.

## 2. "Done when"

Held against `50c2569`, the commit before.

| Line | How it was checked | Result |
| --- | --- | --- |
| The same bytes as before | `docs/reference/store/compare.mjs` of the engine: this `store.js` and the old one, 100,000 steps, with damaged, half-written, too long and newer saves, seeds 7, 11 and 1234 | Every answer and every byte the same |
| `tests/app/saves/first-parks.json` is read and written back | By the old and by the new code | Both write the text of the file |
| Sunfair's own `store.test.js` and `save-kept.test.js`, unchanged | `npm run verify` | Green |
| Old and new on the same storage, in turn, both directions | Both builds in Chromium, at 375x667, on an empty save and on `first-parks.json`: old, new, new, old, old, new | Parks and photos are read by the other one, opening writes nothing, photos of both stay in the album, no picture is thrown away |
| The first download | The files of the two builds | `index.js` grew 515 bytes (0.5 kB). Nothing else grew |

## 3. Lessons

No line of `docs/lessons.md` is for SF7.

## 4. Not checked

- Nothing was tried on a real phone or iPad, nor on the version that GitHub publishes from `develop`.
- The old and the new build were only run in turn in Chromium. `tests/e2e/save.e2e.mjs` runs the new one in Chromium and, on GitHub, in WebKit.

## 5. Changes needed in files of others

None.

## 6. For the other Pip games

The five puzzle games take the same engine file. A game with its own storage should compare the old and the new file with `compare.mjs` before it moves.
