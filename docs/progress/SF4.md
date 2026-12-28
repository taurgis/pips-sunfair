# SF4: the screens from the shared engine

## 1. Status: SF4a done, SF4b not

The languages (`i18n/`), the screen basics (`ui/base/`) and the cards over the start screen (`ui/prompts/`) come from [pips-engine](https://github.com/taurgis/pips-engine) 0.18.2, as in the other Pip games (SF4a of its plan, section 5a). `docs/architecture.md` section 9 says which files and what stays Sunfair's own. Nothing a child sees changed.

SF4b, the settings, stays Sunfair's own: the engine's settings have no arguments yet for the switch for the balloons, the warning about a newer save and Sunfair's picture qualities.

## 2. "Done when"

| Line | How it was checked | Result |
| --- | --- | --- |
| Nothing looks different | `npm run compare:screens` in the engine: the start screen, the settings and every page behind them, the sum, the card for when the time is up, a phone on its side and the notice for a lost picture, in eight languages at 375x667 and 1024x768 | 305 of 308 screens the same. 3 start screens differ by a few pixels; the old game compared with itself differs on 5 such screens |
| The tests | `npm run verify` and the browser tests. Tests of files that moved are the engine's now; the others point at the engine | Green |

## 3. Lessons

No line in `docs/lessons.md` is SF4's.

## 4. What I did not check

A real iPad or iPhone, and no child has used it.

## 5. Changes needed in files of others

None.

## 6. For the other Pip games

The engine's `close()` of a dialog now takes its argument as optional also for a type checker (0.18.1).
