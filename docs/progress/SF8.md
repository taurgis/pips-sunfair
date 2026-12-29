# SF8: the save as it is now, two tabs and the menus from the engine

## 1. Status: done

Sunfair takes from [pips-engine](https://github.com/taurgis/pips-engine) 0.35.0 (commit `d88bde9a43b56504cc97abac6cc362545fa91853`) what lies around the save:

| File | What it takes | What stays Sunfair's |
| --- | --- | --- |
| `app/state.js` | `app/state.js`: the save as it is now, another tab's save, `change`, `keep`, `store`, `replace` | `island()`, the pictures that are tidied away once a visit |
| `app/merge-saves.js` | `createMerge` with `counts: 'days'`, `mergeCounts`, `same` | The three islands and how two are laid together, the photos of both |
| `app/menus.js` | `app/around.js`: the cards, more time behind the sum, the settings, the question after a crash | The start screen, the choice of a beginning, a park that comes a moment later, the balloons of the free island, the warning about a newer save |

It has no levels, so it takes neither `app/levels.js` nor `shared/journey.js`. The key, `VERSION` and the order of the fields did not change. No new ride, park or screen.

## 2. "Done when"

Held against `6d5f2d3`, the commit before.

| Line | How it was checked | Result |
| --- | --- | --- |
| Two tabs make the same save as before | The old and the new `merge-saves.js`, side by side, on 200,000 made-up pairs of tabs | Every byte the same, of the whole save and of one island |
| The tests that were here | `npm run verify`, `npm run e2e`, the tests unchanged | Green |
| No screen changed | `npm run compare:screens` of the engine, the build before and after | 0 of 340 screens differ |
| The first download | The files of the two builds | `index.js` grew 1423 bytes (1.4 kB) |

## 3. Lessons

No line of `docs/lessons.md` is for SF8.

## 4. Not checked

- Nothing was tried on a real phone or iPad, nor on the version that GitHub publishes from `develop`.

## 5. Changes needed in files of others

None.

## 6. For the other Pip games

The five puzzle games take the same engine files, each with its own journey and screens.
