# WA3 Drawing water

Status: done, but for the film on a real tablet and phone: the film is made in the browser of the build machine.

## What is there

- **The row** Path, Water, Grass on the Path tab, from day 9 and always on the free island (`app/building-find.js`, `ui/play/dock.js`,
  `shared/first-days.js`). No button more on the screen. It works as the row for rails: what was taken goes into the hand.
- **Drawing** (`app/water-line.js`, `app/water-light.js`): the white line, the tiles that would fill or go dry lit under it, a cross on the
  first tile of a line that gives nothing, Pip's words and light for a refusal.
- **A round closes kindly** (`closedKindly` in `shared/water.js`): a line of 8 tiles or more whose end comes within 1.5 tiles of its
  beginning closes, short of it or past it. The preview shows the same as letting go does.
- **No water under the hill of a tunnel** (`core/park/grid.js`): the line goes up to the hill and on behind it, as with a thing.
- **Sound:** `water` in `audio/sounds/build.js`, longer for a lake; a soft lapping by drawn water (`audio/round/nature.js`,
  `app/around.js`).
- **Keys and screen reader:** arrows and Enter lay tiles; "water" and "bridge" are said.
- **The hand** of the coach draws a round once, on a day after the train, when the coaster's own lessons are done (`app/coach*.js`).

## The "Done when" lines

1. **Real touches at 375x667 and 1024x768:** `tests/e2e/water.e2e.mjs`: a round, a second stroke beside it, an island with grass, a bridge
   with a path, grass along a shore, Undo, and a line by keys.
2. **Shaky fingers:** `tests/shared/water-close.test.js`: 200 rounds that miss their beginning by up to 1.5 tiles close, 200 open lines stay
   as they are.
3. **No button more, no day with two new things:** the row is in the tray of Path; water comes on day 9, the train on day 8, and the hand
   waits a day when the train came late. The water hand also waits for the coaster's own hand.
4. **e2e green.**
5. **The film:** shown in the thread.

## Lessons

- What is shown before letting go is what letting go does: the light asks the park with the same closed line.
- Small fingers do not aim: a round need not meet its beginning, and water goes round what stands there.
- The hand comes back after a tap on nothing: the lesson is one of the coach's, as the others.
- Keys: a browser test lays water by keys.
- Sounds have callers: `water-line.js` plays `water`, `around.js` tells how much water is near.

## Not checked

- Sounds are measured for loudness, not judged by ear.
- A real tablet or phone, and a real child.
- Speed on the old iPad (WA2's line, still open).

## Changes in files of others

Made here, one or a few lines each: `shared/first-days.js` (water and grass on day 9), `ui/play/coach*.js`, `ui/names/index.js`,
`audio/sounds/build.js`, `audio/round/nature.js`, `app/around.js`, `tools/sound-levels.mjs`, `docs/onboarding.md`, `docs/screen.md`.

`app/coach-dress.js`: Build wiggled without end while the tray of a new thing stayed closed (the train on day 8, water on day 9). It
wiggles once now, as onboarding.md says.

## For the other Pip games

The kindly closed round (`closedKindly`) suits any game in which a child draws a loop.
