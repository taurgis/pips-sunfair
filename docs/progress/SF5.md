# SF5: the platform and app parts from the engine

## 1. Status: done

Sunfair takes from [pips-engine](https://github.com/taurgis/pips-engine) (the pin it has since SF6, which holds D1) the back button, installing, the shared parts of the update, the crash reports, the play limit and play time, the frame loop and its pace, the lost picture, the start that fails, the sounds of the buttons, the guard, the test hook and the seam for a later app (`platform/shell.js`). `docs/architecture.md` section 9 says which file does what. No new ride, park or screen. The save is not touched: `store.js`, `state.js` and `merge-saves.js` are as they were.

`preferences.js`, `warm-up.js`, `pictures.js`, the way the page keeps from zooming and `daysSince` stay Sunfair's own, as the plan says. `app/place-ahead.js` and `app/on-new-size.js` were not in Sunfair to begin with.

## 2. "Done when"

Held against `ceb8520`, the commit before.

| Line | How it was checked | Result |
| --- | --- | --- |
| The tests are green | `npm run verify` and `npm run e2e` | Both green |
| No file of Sentry without a DSN | The files of `dist/` | None. `tests/platform/crash-reports-build.test.js` stays |
| With a DSN, loaded only after the yes | `tests/platform/crash-reports.test.js`, with this game's copy of Sentry | Nothing leaves before the yes |
| The screens | `compare:screens` of the engine | 0 of 340 screens differ |
| The first download | The files of `dist/` and their sizes | `index.js` grew 61 bytes (0.06 kB). The style sheet and the other scripts did not grow |

**What happened to the tests.** 1394 became 1339. What left are tests of code that is the engine's now and is tested there: the back button, installing, the worker's update, the crash reports, the play limit, the lost picture, the loop and the pace. Kept here is what only Sunfair has: its judge of a slow device and the held beat, counting in park days, more time from a grown-up, that nothing leaves with its copy of Sentry, and its two notices. New: `tests/app/notices.test.js`, since a notice without Pip would not be seen by any other test.

## 3. Lessons

No line of `docs/lessons.md` is for SF5.

## 4. Not checked

- No build with the condition `app` was made of Sunfair. The seam is the engine's and tested there.
- Nothing was tried on a real phone or iPad. Install, offline, update and the back button were only tried as far as the browser tests go, not on the version that GitHub publishes from `develop`.

## 5. Changes needed in files of others

None.

## 6. For the other Pip games

The five puzzle games have these parts already. The one trap: a game that draws something above its notices hands its own `showNotice` to `watchContext` and `showStartupError`.
