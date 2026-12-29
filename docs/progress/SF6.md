# SF6: the test kit, the page and the pictures from the engine

## 1. Status: done

Sunfair takes from [pips-engine](https://github.com/taurgis/pips-engine) 0.33.0 the stand-ins and rules of the tests (`testing/`), what the build makes of the page (`page/`), the making of icons, launch images and pictures (`brand/`), the sound meter (`sound/levels.mjs`) and `blob` and `tube` for the baked animals (`look/geo.js`). `docs/architecture.md` section 9 says which file does what. No new ride, park or screen.

The privacy page and its test wait until the game goes live, as the plan says.

`tools/sounds.html` stays Sunfair's own page, not the engine's sound board: it plays a day and a park with sliders, which the board cannot.

## 2. "Done when"

The plan asks that a player notices nothing and that no check is weaker. Each was held against the build of `22e5d67`, the commit before.

| Line | How it was checked | Result |
| --- | --- | --- |
| The page and the worker | `index.html`, `manifest.webmanifest`, `unsupported.js` and the list of files that the service worker keeps | The same but for hashes in names. The worker's small loader differs in the names its variables got |
| The first download | The files of `dist/` and their sizes | `index.js` grew 8 bytes (0.01 kB), from a change of the engine's `today()` that the new pin brings |
| Icons, launch images, pictures | `npm run images` before and after | The same but for the noise of drawing: launch images differ by at most 12 of 255 on an edge, the pictures of the park by the visitors who walk |
| The screens | `compare:screens`, which knows a park since engine 0.33.0 | 0 of 340 screens differ |
| Sound | `node tools/sound-levels.mjs` before and after | Every figure the same, all targets met. The park's table now comes last |
| The baked models | `npm run bake -- --check` | All 287 the same |
| No check is weaker | The names of all tests before and after | 1458 became 1394. See below |

**What happened to the tests.**

- The tests of code that is in the engine left: the settings and their sum, the parental gate, the prompts, taps, the languages and Pip's voice. Kept here is what only Sunfair has: the balloon switch, its picture qualities, breaks in park days, the warning about a newer save, the words of the cards, that the game starts both guards on taps, and that no message is missing.
- The rules for code, names, sizes, translation, the old-browser script and songs are the engine's, given Sunfair's tables. 46 tests of modules are now called "exports" where they said "offers".
- The browser tests for a phone on its side are the engine's (`ownSize: false`, as the canvas is always the whole window), with Sunfair's own test of the start screen. The tests for a new version and for the worker did not exist here and are new.

## 3. Lessons

No line of `docs/lessons.md` names this package.

## 4. What I did not check

A real iPad or iPhone. WebKit runs on GitHub only. Nobody listened to the sound: the figures say how loud it is.

## 5. Changes needed in files of others

The check in `tests/audio/instruments.test.js` that no note is built while something moves names the sounds `in`, `pop` and `land`, which are Burrow's: Sunfair has none of them. It still checks, as any sound counts as a move. It was so before and is kept as it was. For the package that owns `tests/audio/`.

## 6. For the other Pip games

`compare:screens` now draws without partial redraws, so two runs of the same build give the same screens.
