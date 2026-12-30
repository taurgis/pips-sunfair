# PA4: How it is going, in the grown-ups corner

Status: done. The package is in the plan of pips-engine (`docs/parents.md`); the owner chose the version with tiles and details behind a tap.

## Built
- The first part of the grown-ups corner: the minutes of the last seven days, the rides and the stalls of the park that was played last, their names and the green behind a tap, and an invitation to let the child show the park. The page is drawn by pips-engine; `src/app/progress.js` says what it holds.
- The save keeps the days before today, four weeks (`playLog`). Merging and starting again treat it as the other games do.
- The words of the page are in all sixteen languages (`src/app/progress.messages.js`). The names of rides and things are Dutch and English in `ui/names/`; for this page `src/app/progress.names.js` has the other fourteen.
- pips-engine 0.46.0.

## "Done when"
- **One look, details behind a tap, no score.** Looked at in the built game at 320, 375 and 1024 wide, and in German, Arabic and Japanese, with made-up days.
- **Nothing left in English.** `tests/app/progress.test.js` goes through every kind of ride and thing and every word of the page in all sixteen languages. No word is broken in the middle at 320 wide, measured in the built game.
- **The days survive a restart, a second tab and a restore.** `tests/platform/store.test.js`, `tests/app/merge-saves.test.js`.

## Lessons met
- Colour is never the only signal: the bars carry their minutes, and each tile has a drawing and words.
- Nothing is sent anywhere: the days stay in the save on the device.

## Not checked
- No real iPad, phone, Safari or screen reader, and no parent.
- The languages other than Dutch and English were not read by somebody who speaks them (TR).

## Changes in files of others
- TR can move the names of `src/app/progress.names.js` into `ui/names/`, and use them everywhere.
- There is no privacy page yet. When it comes, it names the four weeks of days.

## For the other Pip games
The same page is in all the others, each with its own two numbers.
