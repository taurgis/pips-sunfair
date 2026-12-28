# SF2: the checks from the shared engine

## 1. Status: done

The licence check, the check of the Safari/iOS 15 floor, the type check and the two lint rules of all Pip games come from [pips-engine](https://github.com/taurgis/pips-engine) (`tools/check/`), as in the other Pip games. `docs/architecture.md` section 9 says which files. The game is the same: no file of `src/` or `art/` changed.

On top of the plan, Sunfair takes the engine's screen check as the other games do (`tools/screens.mjs`, a job `screens` in the workflow): the start screen, the settings and the park in Chromium and WebKit.

## 2. "Done when"

The plan asks that nothing looks or checks differently.

| Line | How it was checked | Result |
| --- | --- | --- |
| The checks say what they said | `lint`, `typecheck`, `lint:compat`, `lint:licenses` before and after | The same lines: 249 files type checked, 432 packages and 13 exceptions |
| Nothing is let through | By hand: `structuredClone`, `localStorage` and `indexedDB` in `src/ui/`, `Math.sin` and `**` in `src/core/` | All refused. IndexedDB is allowed in `src/platform/` as before only in `pictures.js` |

One thing is wider than before: the engine's list of licences lets the development tool `axe-core` (MPL-2.0) in, by name. The screen check uses it; it is never shipped.

`tests/screens-known.json` holds what the screen check finds today: the small word on an empty island of the start screen is under 14 px on a phone. It is left as it is: mending it changes what a child sees.

The first run on GitHub failed: the park takes a while to load, and a slow machine was still looking at the start screen. The check now waits until the start screen has gone (`until` in `tools/screens.mjs`, engine 0.27.0). Its WebKit half then failed to load any page: the game was served on a port that browsers refuse (engine 0.28.0).

## 3. Lessons

The line about a lookbehind holds: the shared check refuses it in the sources and in the bundle.

## 4. What I did not check

A real iPad or iPhone. WebKit only runs on GitHub. No file that a child gets has changed by hand.

## 5. Changes needed in files of others

None.

## 6. For the other Pip games

Nothing new: they take the same checks.
